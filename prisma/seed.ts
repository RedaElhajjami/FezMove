/**
 * Seed de demonstration — reseau de bus (ville de Fes).
 *
 * Idempotent : on vide les tables du domaine puis on recree un jeu de donnees
 * coherent (lignes qui partagent des arrets-hubs pour permettre les
 * correspondances multi-lignes).
 *
 * Lancer :  npm run seed
 */
import { prisma } from "../app/lib/db";
import bcrypt from "bcryptjs";

// ─────────────────────────────────────────────────────────────
// 1. Arrets (coordonnees reelles approximatives de Fes)
// ─────────────────────────────────────────────────────────────
const ARRETS: Record<string, { nom: string; latitude: number; longitude: number; adresse: string }> = {
  gare:        { nom: "Gare de Fes",              latitude: 34.03530, longitude: -5.01130, adresse: "Avenue des Almohades, Fes" },
  florence:    { nom: "Place Florence",           latitude: 34.03780, longitude: -5.00350, adresse: "Avenue Hassan II, Ville Nouvelle" },
  borjfez:     { nom: "Borj Fez",                 latitude: 34.04030, longitude: -5.00750, adresse: "Boulevard Allal Ben Abdellah" },
  atlas:       { nom: "Place Allal El Fassi",     latitude: 34.03224, longitude: -4.99438, adresse: "Hay Atlas, Arrondissement Agdal" },
  agdal:       { nom: "Agdal",                     latitude: 34.03330, longitude: -4.99800, adresse: "Avenue Ibn Khatib, Agdal" },
  boujloud:    { nom: "Bab Boujloud",             latitude: 34.06250, longitude: -4.98200, adresse: "Bab Boujloud, Medina" },
  batha:       { nom: "Batha",                     latitude: 34.06060, longitude: -4.98120, adresse: "Place du Batha, Medina" },
  rcif:        { nom: "Place R'cif",              latitude: 34.06160, longitude: -4.97360, adresse: "Place R'cif, Medina" },
  chu:         { nom: "CHU Hassan II",            latitude: 34.00090, longitude: -4.98660, adresse: "Route Sidi Harazem, Fes" },
  dharmehraz:  { nom: "Dhar El Mahraz",           latitude: 34.00910, longitude: -4.97390, adresse: "Faculte des Sciences, Dhar El Mahraz" },
  narjiss:     { nom: "Narjiss",                   latitude: 34.01700, longitude: -4.97700, adresse: "Quartier Narjiss B, Fes" },
  sidibrahim:  { nom: "Sidi Brahim",              latitude: 34.02400, longitude: -4.98910, adresse: "Boulevard Moulay Rachid, Sidi Brahim" },
  ainchkef:    { nom: "Ain Chkef",                latitude: 33.99500, longitude: -5.02000, adresse: "Route d'Ain Chkef, Saiss" },
  saiss:       { nom: "Saiss",                     latitude: 34.01050, longitude: -5.01000, adresse: "Arrondissement Saiss, Fes" },
  imouzzer:    { nom: "Route d'Imouzzer",         latitude: 34.02200, longitude: -5.00100, adresse: "Route d'Imouzzer, Fes" },
  montfleuri:  { nom: "Montfleuri",                latitude: 34.04500, longitude: -4.99500, adresse: "Quartier Montfleuri, Fes" },
  jnanward:    { nom: "Jnan El Ward",             latitude: 34.04300, longitude: -5.00300, adresse: "Jnan El Ward, Fes" },
  zouagha:     { nom: "Zouagha",                   latitude: 34.04800, longitude: -5.02000, adresse: "Zouagha El Kobra, Fes" },
  bensouda:    { nom: "Bensouda",                  latitude: 34.03000, longitude: -5.05000, adresse: "Quartier Bensouda, Fes" },
  ainsemen:    { nom: "Ain Semen",                latitude: 34.05000, longitude: -4.98000, adresse: "Ain Semen, Fes" },
};

// ─────────────────────────────────────────────────────────────
// 2. Lignes  (les arrets sont donnes dans l'ordre du trajet ALLER)
// ─────────────────────────────────────────────────────────────
type LigneDef = {
  numero: string;
  nom: string;
  couleur: string;
  description: string;
  arrets: string[];
  // heures de depart au terminus (sens ALLER)
  departs: string[];
  jours: string;
  bus: string[]; // numeros de bus affectes
};

const LIGNES: LigneDef[] = [
  {
    numero: "1", nom: "Ain Chkef ↔ R'cif", couleur: "#1d4ed8",
    description: "Ain Chkef - Saiss - Gare - Ville Nouvelle - Batha - R'cif",
    arrets: ["ainchkef", "saiss", "imouzzer", "gare", "florence", "boujloud", "batha", "rcif"],
    departs: ["06:00", "06:30", "07:00", "07:30", "08:15", "09:00", "12:00", "13:30", "17:00", "18:30", "20:00"],
    jours: "Lun-Dim", bus: ["101", "102"],
  },
  {
    numero: "2", nom: "Bensouda ↔ Atlas", couleur: "#eab308",
    description: "Bensouda - Zouagha - Jnan El Ward - Borj Fez - Florence - Agdal - Atlas",
    arrets: ["bensouda", "zouagha", "jnanward", "borjfez", "florence", "agdal", "atlas"],
    departs: ["06:15", "07:00", "07:45", "08:30", "12:30", "13:15", "17:30", "18:15", "19:30"],
    jours: "Lun-Sam", bus: ["201", "202"],
  },
  {
    numero: "3", nom: "CHU ↔ Bab Boujloud", couleur: "#16a34a",
    description: "CHU Hassan II - Dhar El Mahraz - Narjiss - Sidi Brahim - Atlas - Batha - Boujloud",
    arrets: ["chu", "dharmehraz", "narjiss", "sidibrahim", "atlas", "batha", "boujloud"],
    departs: ["06:00", "06:40", "07:20", "08:00", "12:00", "14:00", "17:00", "18:00", "19:00"],
    jours: "Lun-Dim", bus: ["301", "302"],
  },
  {
    numero: "4", nom: "Gare ↔ Ain Semen", couleur: "#dc2626",
    description: "Gare - Borj Fez - Jnan El Ward - Montfleuri - Ain Semen",
    arrets: ["gare", "borjfez", "jnanward", "montfleuri", "ainsemen"],
    departs: ["06:30", "07:15", "08:00", "13:00", "17:15", "18:30"],
    jours: "Lun-Sam", bus: ["401"],
  },
  {
    numero: "5", nom: "Saiss ↔ Narjiss", couleur: "#7c3aed",
    description: "Saiss - Route d'Imouzzer - Agdal - Atlas - Sidi Brahim - Narjiss",
    arrets: ["saiss", "imouzzer", "agdal", "atlas", "sidibrahim", "narjiss"],
    departs: ["06:20", "07:10", "08:00", "12:45", "17:00", "18:45"],
    jours: "Lun-Dim", bus: ["501", "502"],
  },
  {
    numero: "6", nom: "Zouagha ↔ R'cif", couleur: "#0891b2",
    description: "Zouagha - Montfleuri - Borj Fez - Florence - Boujloud - Batha - R'cif",
    arrets: ["zouagha", "montfleuri", "borjfez", "florence", "boujloud", "batha", "rcif"],
    departs: ["06:10", "07:00", "07:50", "12:20", "17:20", "18:40"],
    jours: "Lun-Dim", bus: ["601"],
  },
];

// ─────────────────────────────────────────────────────────────
// 3. Comptes de demonstration
// ─────────────────────────────────────────────────────────────
const DEMO_PASSWORD = "password123";

async function main() {
  console.log("→ Nettoyage des tables du domaine...");
  await prisma.$transaction([
    prisma.retard.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.itineraire.deleteMany(),
    prisma.horaire.deleteMany(),
    prisma.ligneArret.deleteMany(),
    prisma.serviceHistory.deleteMany(),
    prisma.chauffeur.deleteMany(),
    prisma.bus.deleteMany(),
    prisma.arret.deleteMany(),
    prisma.ligne.deleteMany(),
  ]);

  // ── Arrets ──────────────────────────────────────────────────
  console.log("→ Creation des arrets...");
  const arretId: Record<string, number> = {};
  for (const [key, a] of Object.entries(ARRETS)) {
    const created = await prisma.arret.create({ data: a });
    arretId[key] = created.id;
  }

  // ── Lignes + LigneArret + Horaires + Bus ─────────────────────
  console.log("→ Creation des lignes, arrets de ligne, horaires et bus...");
  const busByNumero: Record<string, number> = {};

  for (const l of LIGNES) {
    const ligne = await prisma.ligne.create({
      data: { numero: l.numero, nom: l.nom, couleur: l.couleur, description: l.description },
    });

    // Arrets de la ligne (sens ALLER) + horaires de passage estimes (5 min / arret)
    for (let i = 0; i < l.arrets.length; i++) {
      const heurePassage = minutesToHHMM(6 * 60 + i * 5); // premier passage de reference
      const ligneArret = await prisma.ligneArret.create({
        data: {
          ligneId: ligne.id,
          arretId: arretId[l.arrets[i]],
          ordre: i,
          direction: "ALLER",
          heurePassage,
        },
      });

      // Horaires : pour chaque depart au terminus, on decale de 5 min par arret
      for (const dep of l.departs) {
        const [h, m] = dep.split(":").map(Number);
        const passage = minutesToHHMM(h * 60 + m + i * 5);
        await prisma.horaire.create({
          data: {
            ligneId: ligne.id,
            arretId: arretId[l.arrets[i]],
            ligneArretId: ligneArret.id,
            heureDepart: passage,
            jours: l.jours,
          },
        });
      }
    }

    // Bus de la ligne : positionnes au terminus de depart, en marche
    const first = ARRETS[l.arrets[0]];
    for (const numero of l.bus) {
      const bus = await prisma.bus.create({
        data: {
          numero,
          ligneId: ligne.id,
          latitude: first.latitude,
          longitude: first.longitude,
          statut: "EN_MARCHE",
          routeIndex: 1,
        },
      });
      busByNumero[numero] = bus.id;
    }
  }

  // ── Utilisateurs de demonstration ───────────────────────────
  console.log("→ Comptes de demonstration...");
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@febus.ma" },
    update: { role: "ADMIN", password: hash },
    create: { nom: "Admin", prenom: "FeBus", email: "admin@febus.ma", password: hash, role: "ADMIN" },
  });

  const usager = await prisma.user.upsert({
    where: { email: "usager@febus.ma" },
    update: { role: "USAGER", password: hash },
    create: { nom: "Alaoui", prenom: "Sara", email: "usager@febus.ma", password: hash, role: "USAGER" },
  });

  // Deux chauffeurs rattaches a deux bus
  const chauffeurDefs = [
    { email: "chauffeur1@febus.ma", nom: "Bennani", prenom: "Youssef", permis: "B-100234", busNumero: "101" },
    { email: "chauffeur2@febus.ma", nom: "Cherkaoui", prenom: "Hamza", permis: "B-100987", busNumero: "301" },
  ];

  for (const c of chauffeurDefs) {
    const user = await prisma.user.upsert({
      where: { email: c.email },
      update: { role: "CHAUFFEUR", password: hash },
      create: { nom: c.nom, prenom: c.prenom, email: c.email, password: hash, role: "CHAUFFEUR" },
    });
    await prisma.chauffeur.upsert({
      where: { userId: user.id },
      update: { busId: busByNumero[c.busNumero], permis: c.permis, enService: false },
      create: { userId: user.id, busId: busByNumero[c.busNumero], permis: c.permis, enService: false },
    });
  }

  // Promotion de l'utilisateur proprietaire du projet en ADMIN (acces dashboard)
  await prisma.user.updateMany({
    where: { email: "reda.elhajjami@gmail.com" },
    data: { role: "ADMIN" },
  });

  // ── Notifications de demonstration ──────────────────────────
  console.log("→ Notifications de demonstration...");
  await prisma.notification.createMany({
    data: [
      { userId: usager.id, titre: "Bienvenue sur FeBus", message: "Suivez vos bus en temps reel et planifiez vos trajets.", type: "INFO" },
      { userId: usager.id, titre: "Perturbation ligne 2", message: "Travaux avenue Hassan II : leger retard possible ce matin.", type: "PERTURBATION" },
      { userId: admin.id, titre: "Rapport journalier", message: "6 lignes actives, 10 bus en service.", type: "INFO" },
    ],
  });

  // ── Quelques retards historiques (pour le dashboard) ────────
  const anyBus = await prisma.bus.findFirst({ where: { numero: "201" } });
  const anyArret = await prisma.arret.findFirst({ where: { nom: "Place Florence" } });
  if (anyBus && anyArret) {
    await prisma.retard.createMany({
      data: [
        { busId: anyBus.id, arretId: anyArret.id, retardMinutes: 6, heure: "08:12", meteo: 1 },
        { busId: anyBus.id, arretId: anyArret.id, retardMinutes: 12, heure: "17:45", meteo: 2 },
      ],
    });
  }

  const counts = {
    lignes: await prisma.ligne.count(),
    arrets: await prisma.arret.count(),
    ligneArrets: await prisma.ligneArret.count(),
    horaires: await prisma.horaire.count(),
    bus: await prisma.bus.count(),
    chauffeurs: await prisma.chauffeur.count(),
    users: await prisma.user.count(),
  };
  console.log("✔ Seed termine :", counts);
  console.log(`\nComptes de demonstration (mot de passe : ${DEMO_PASSWORD}) :`);
  console.log("  ADMIN     → admin@febus.ma");
  console.log("  USAGER    → usager@febus.ma");
  console.log("  CHAUFFEUR → chauffeur1@febus.ma / chauffeur2@febus.ma");
}

function minutesToHHMM(total: number): string {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
