import { prisma } from "@/app/lib/db";

/**
 * Planificateur d'itineraire sur le reseau de bus.
 *
 * Gere les trajets directs ET les trajets avec 1 correspondance
 * (changement de ligne a un arret commun). Le reseau etant petit,
 * on procede par recherche exhaustive plutot que par un graphe/Dijkstra.
 */

export type ItineraryStop = {
  id: number;
  nom: string;
  latitude: number;
  longitude: number;
  ordre: number;
  heurePassage: string;
};

export type ItineraryLeg = {
  ligne: { id: number; nom: string; numero: string; couleur: string };
  stops: ItineraryStop[]; // de l'arret de montee a l'arret de descente (inclus)
};

export type Journey = {
  legs: ItineraryLeg[];
  correspondances: { id: number; nom: string }[];
  nombreArrets: number;
  dureeEstimeeMin: number;
};

// minutes : ~3 min par inter-arret + 5 min de battement par correspondance
const MIN_PER_SEGMENT = 3;
const MIN_PER_TRANSFER = 5;

type LigneWithStops = {
  id: number;
  nom: string;
  numero: string;
  couleur: string;
  arrets: {
    ordre: number;
    heurePassage: string;
    arret: { id: number; nom: string; latitude: number; longitude: number };
  }[];
};

function toStops(
  ligne: LigneWithStops,
  fromIdx: number,
  toIdx: number
): ItineraryStop[] {
  return ligne.arrets.slice(fromIdx, toIdx + 1).map((la) => ({
    id: la.arret.id,
    nom: la.arret.nom,
    latitude: la.arret.latitude,
    longitude: la.arret.longitude,
    ordre: la.ordre,
    heurePassage: la.heurePassage,
  }));
}

function legFrom(ligne: LigneWithStops, fromIdx: number, toIdx: number): ItineraryLeg {
  return {
    ligne: { id: ligne.id, nom: ligne.nom, numero: ligne.numero, couleur: ligne.couleur },
    stops: toStops(ligne, fromIdx, toIdx),
  };
}

function journeyDuration(legs: ItineraryLeg[]): number {
  const segments = legs.reduce((n, leg) => n + (leg.stops.length - 1), 0);
  const transfers = legs.length - 1;
  return segments * MIN_PER_SEGMENT + transfers * MIN_PER_TRANSFER;
}

function journeyStops(legs: ItineraryLeg[]): number {
  // arrets distincts traverses (on ne compte pas deux fois l'arret de correspondance)
  return legs.reduce((n, leg, i) => n + leg.stops.length - (i > 0 ? 1 : 0), 0);
}

/**
 * Cherche les itineraires entre deux arrets (par id).
 * @param maxResults nombre maxi de propositions
 */
export async function findJourneys(
  fromArretId: number,
  toArretId: number,
  maxResults = 6
): Promise<Journey[]> {
  if (fromArretId === toArretId) return [];

  const lignes = (await prisma.ligne.findMany({
    include: {
      arrets: {
        where: { direction: "ALLER" },
        include: { arret: true },
        orderBy: { ordre: "asc" },
      },
    },
    orderBy: { numero: "asc" },
  })) as unknown as LigneWithStops[];

  const journeys: Journey[] = [];
  const seen = new Set<string>();

  const pushJourney = (legs: ItineraryLeg[]) => {
    const key = legs
      .map((l) => `${l.ligne.id}:${l.stops[0].id}-${l.stops[l.stops.length - 1].id}`)
      .join("|");
    if (seen.has(key)) return;
    seen.add(key);
    journeys.push({
      legs,
      correspondances: legs.slice(1).map((l) => ({ id: l.stops[0].id, nom: l.stops[0].nom })),
      nombreArrets: journeyStops(legs),
      dureeEstimeeMin: journeyDuration(legs),
    });
  };

  // index de l'arret sur chaque ligne
  const idxOf = (ligne: LigneWithStops, arretId: number) =>
    ligne.arrets.findIndex((la) => la.arret.id === arretId);

  // ── 1. Trajets directs ────────────────────────────────────────
  for (const ligne of lignes) {
    const a = idxOf(ligne, fromArretId);
    const b = idxOf(ligne, toArretId);
    if (a !== -1 && b !== -1 && a < b) {
      pushJourney([legFrom(ligne, a, b)]);
    }
  }

  // ── 2. Trajets avec 1 correspondance ─────────────────────────
  for (const ligneA of lignes) {
    const a = idxOf(ligneA, fromArretId);
    if (a === -1) continue;

    for (let x = a + 1; x < ligneA.arrets.length; x++) {
      const transferArretId = ligneA.arrets[x].arret.id;
      if (transferArretId === toArretId) continue; // ce serait un trajet direct

      for (const ligneB of lignes) {
        if (ligneB.id === ligneA.id) continue;
        const bx = idxOf(ligneB, transferArretId);
        const bTo = idxOf(ligneB, toArretId);
        if (bx !== -1 && bTo !== -1 && bx < bTo) {
          pushJourney([legFrom(ligneA, a, x), legFrom(ligneB, bx, bTo)]);
        }
      }
    }
  }

  // tri : moins de correspondances, puis moins d'arrets, puis plus court
  journeys.sort(
    (j1, j2) =>
      j1.legs.length - j2.legs.length ||
      j1.nombreArrets - j2.nombreArrets ||
      j1.dureeEstimeeMin - j2.dureeEstimeeMin
  );

  return journeys.slice(0, maxResults);
}
