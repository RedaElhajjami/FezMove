import { prisma } from "@/app/lib/db";

// Vitesse de lissage du deplacement (0.05 = lent/fluide, 0.2 = plus rapide)
const SPEED = 0.15;
const ARRIVAL_THRESHOLD = 0.00005;

/**
 * Etat partage de la simulation (utilisable car le serveur custom
 * server.ts tourne en un seul processus Node persistant : contrairement
 * a un environnement serverless, une variable de module est ici fiable).
 */
export const simulationState = {
  running: true,
};

/**
 * Fait avancer tous les bus "EN_MARCHE" d'un cran vers le prochain arret
 * de leur ligne, et persiste la progression (routeIndex) en base.
 */
export async function stepSimulation() {
  const buses = await prisma.bus.findMany({
    where: { statut: "EN_MARCHE" },
    include: {
      ligne: {
        include: {
          arrets: {
            include: { arret: true },
            orderBy: { ordre: "asc" },
          },
        },
      },
    },
  });

  const updated = [];

  for (const bus of buses) {
    const stops = bus.ligne.arrets.map((la) => la.arret);
    if (stops.length < 2) continue;

    const index = bus.routeIndex % stops.length;
    const target = stops[index];

    const newLat = bus.latitude + (target.latitude - bus.latitude) * SPEED;
    const newLng = bus.longitude + (target.longitude - bus.longitude) * SPEED;

    const isClose =
      Math.abs(newLat - target.latitude) < ARRIVAL_THRESHOLD &&
      Math.abs(newLng - target.longitude) < ARRIVAL_THRESHOLD;

    const nextIndex = isClose ? (index + 1) % stops.length : index;

    const result = await prisma.bus.update({
      where: { id: bus.id },
      data: {
        latitude: newLat,
        longitude: newLng,
        routeIndex: nextIndex,
      },
      include: { ligne: true },
    });

    updated.push(result);
  }

  return updated;
}
