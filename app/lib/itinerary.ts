import { prisma } from "@/app/lib/db";
import { haversineMeters } from "@/app/lib/geo";

/**
 * Planificateur d'itineraire sur le reseau de bus.
 *
 * Modele : graphe d'arrets + Dijkstra.
 *  - chaque ligne est parcourable dans les DEUX sens (comportement d'un bus urbain) ;
 *  - correspondances multiples possibles a un arret partage ;
 *  - segments de MARCHE entre deux arrets proches (<= 700 m) quand aucun bus direct ne relie.
 *
 * Le reseau reste petit : une file de priorite naive suffit largement.
 */

export type ItineraryStop = {
  id: number;
  nom: string;
  latitude: number;
  longitude: number;
  ordre: number;
  heurePassage: string;
};

type LigneMeta = { id: number; nom: string; numero: string; couleur: string };

export type ItineraryLeg =
  | { mode: "BUS"; ligne: LigneMeta; stops: ItineraryStop[] }
  | { mode: "WALK"; from: ItineraryStop; to: ItineraryStop; meters: number; minutes: number };

export type Journey = {
  legs: ItineraryLeg[];
  correspondances: { id: number; nom: string }[];
  nombreArrets: number;
  dureeEstimeeMin: number;
  walkMeters: number;
};

const MIN_PER_SEGMENT = 3;       // ~3 min entre deux arrets
const MIN_PER_TRANSFER = 10;     // attente + marche a chaque changement de bus (sauf la 1re montee)
const WALK_MAX_M = 700;          // distance de marche maxi entre deux arrets
const WALK_METERS_PER_MIN = 75;  // ~4,5 km/h
const WALK_LEG_BIAS = 2;         // dissuade la marche si elle n'apporte rien
const PENALTY_FACTOR = 3;        // penalise les lignes deja proposees (alternatives)

// ─────────────────────────────────────────────────────────────
// Graphe
// ─────────────────────────────────────────────────────────────

type ArretMeta = { id: number; nom: string; latitude: number; longitude: number };

type BusEdge = {
  kind: "bus";
  to: number;
  ligne: LigneMeta;
  fromOrdre: number;
  fromHeure: string;
  toOrdre: number;
  toHeure: string;
};
type WalkEdge = { kind: "walk"; to: number; meters: number };
type Edge = BusEdge | WalkEdge;

type Graph = {
  arrets: Map<number, ArretMeta>;
  adj: Map<number, Edge[]>;
};

async function buildGraph(): Promise<Graph> {
  const [lignes, arretsRows] = await Promise.all([
    prisma.ligne.findMany({
      include: {
        arrets: {
          where: { direction: "ALLER" },
          include: { arret: true },
          orderBy: { ordre: "asc" },
        },
      },
      orderBy: { numero: "asc" },
    }),
    prisma.arret.findMany(),
  ]);

  const arrets = new Map<number, ArretMeta>();
  for (const a of arretsRows) {
    arrets.set(a.id, { id: a.id, nom: a.nom, latitude: a.latitude, longitude: a.longitude });
  }

  const adj = new Map<number, Edge[]>();
  const link = (from: number, e: Edge) => {
    const list = adj.get(from);
    if (list) list.push(e);
    else adj.set(from, [e]);
  };

  // Aretes bus : chaque paire d'arrets consecutifs, dans les deux sens
  for (const ligne of lignes) {
    const meta: LigneMeta = { id: ligne.id, nom: ligne.nom, numero: ligne.numero, couleur: ligne.couleur };
    const seq = ligne.arrets.filter((la) => arrets.has(la.arretId));
    for (let i = 0; i < seq.length - 1; i++) {
      const A = seq[i];
      const B = seq[i + 1];
      if (A.arretId === B.arretId) continue;
      link(A.arretId, { kind: "bus", to: B.arretId, ligne: meta, fromOrdre: A.ordre, fromHeure: A.heurePassage, toOrdre: B.ordre, toHeure: B.heurePassage });
      link(B.arretId, { kind: "bus", to: A.arretId, ligne: meta, fromOrdre: B.ordre, fromHeure: B.heurePassage, toOrdre: A.ordre, toHeure: A.heurePassage });
    }
  }

  // Aretes marche : arrets suffisamment proches
  const ids = [...arrets.keys()];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = arrets.get(ids[i])!;
      const b = arrets.get(ids[j])!;
      const d = haversineMeters(a, b);
      if (d <= WALK_MAX_M) {
        link(a.id, { kind: "walk", to: b.id, meters: d });
        link(b.id, { kind: "walk", to: a.id, meters: d });
      }
    }
  }

  return { arrets, adj };
}

// ─────────────────────────────────────────────────────────────
// Dijkstra  (etat = arret + ligne courante)
// ─────────────────────────────────────────────────────────────

function lineKeyOf(e: Edge): string {
  return e.kind === "bus" ? `L${e.ligne.id}` : "walk";
}

function shortestPath(
  graph: Graph,
  from: number,
  to: number,
  penalized: Set<number>
): Edge[] | null {
  const startKey = `${from}:start`;
  const dist = new Map<string, number>([[startKey, 0]]);
  const prev = new Map<string, { key: string; edge: Edge }>();
  const done = new Set<string>();

  type QItem = { key: string; arret: number; line: string; d: number };
  const queue: QItem[] = [{ key: startKey, arret: from, line: "start", d: 0 }];

  while (queue.length) {
    let mi = 0;
    for (let i = 1; i < queue.length; i++) if (queue[i].d < queue[mi].d) mi = i;
    const cur = queue.splice(mi, 1)[0];
    if (done.has(cur.key)) continue;
    done.add(cur.key);

    for (const e of graph.adj.get(cur.arret) ?? []) {
      if (e.kind === "walk" && cur.line === "walk") continue; // pas de marche consecutive

      const nextLine = lineKeyOf(e);
      let cost: number;
      if (e.kind === "bus") {
        const transfer = cur.line === nextLine ? 0 : MIN_PER_TRANSFER;
        cost = (MIN_PER_SEGMENT + transfer) * (penalized.has(e.ligne.id) ? PENALTY_FACTOR : 1);
      } else {
        cost = e.meters / WALK_METERS_PER_MIN + WALK_LEG_BIAS;
      }

      const nextKey = `${e.to}:${nextLine}`;
      const nd = cur.d + cost;
      if (nd < (dist.get(nextKey) ?? Infinity)) {
        dist.set(nextKey, nd);
        prev.set(nextKey, { key: cur.key, edge: e });
        queue.push({ key: nextKey, arret: e.to, line: nextLine, d: nd });
      }
    }
  }

  let bestKey: string | null = null;
  let bestD = Infinity;
  for (const [key, d] of dist) {
    if (key.startsWith(`${to}:`) && d < bestD) {
      bestD = d;
      bestKey = key;
    }
  }
  if (!bestKey) return null;

  const edges: Edge[] = [];
  let k: string | undefined = bestKey;
  while (k && k !== startKey) {
    const p = prev.get(k);
    if (!p) break;
    edges.unshift(p.edge);
    k = p.key;
  }
  return edges.length ? edges : null;
}

// ─────────────────────────────────────────────────────────────
// Reconstruction d'un Journey a partir des aretes
// ─────────────────────────────────────────────────────────────

function buildJourney(graph: Graph, from: number, edges: Edge[]): Journey {
  const stop = (id: number, ordre: number, heure: string): ItineraryStop => ({
    ...graph.arrets.get(id)!,
    ordre,
    heurePassage: heure,
  });

  const legs: ItineraryLeg[] = [];
  let curArret = from;

  for (const e of edges) {
    if (e.kind === "bus") {
      const last = legs[legs.length - 1];
      if (last && last.mode === "BUS" && last.ligne.id === e.ligne.id && curArret === last.stops[last.stops.length - 1].id) {
        last.stops.push(stop(e.to, e.toOrdre, e.toHeure));
      } else {
        legs.push({
          mode: "BUS",
          ligne: e.ligne,
          stops: [stop(curArret, e.fromOrdre, e.fromHeure), stop(e.to, e.toOrdre, e.toHeure)],
        });
      }
    } else {
      const minutes = Math.max(1, Math.round(e.meters / WALK_METERS_PER_MIN));
      legs.push({
        mode: "WALK",
        from: stop(curArret, 0, ""),
        to: stop(e.to, 0, ""),
        meters: Math.round(e.meters),
        minutes,
      });
    }
    curArret = e.to;
  }

  const walkMeters = legs.reduce((n, l) => n + (l.mode === "WALK" ? l.meters : 0), 0);

  const dureeEstimeeMin = Math.round(
    legs.reduce((n, l, i) => {
      if (l.mode === "WALK") return n + l.minutes;
      const boarding = i === 0 ? 0 : MIN_PER_TRANSFER;
      return n + (l.stops.length - 1) * MIN_PER_SEGMENT + boarding;
    }, 0)
  );

  const correspondances = legs.slice(1).map((l) => {
    const s = l.mode === "BUS" ? l.stops[0] : l.from;
    return { id: s.id, nom: s.nom };
  });

  const arretIds = new Set<number>([from]);
  for (const e of edges) arretIds.add(e.to);

  return { legs, correspondances, nombreArrets: arretIds.size, dureeEstimeeMin, walkMeters };
}

function signature(j: Journey): string {
  return j.legs
    .map((l) =>
      l.mode === "BUS"
        ? `B${l.ligne.id}:${l.stops[0].id}-${l.stops[l.stops.length - 1].id}`
        : `W${l.from.id}-${l.to.id}`
    )
    .join("|");
}

// ─────────────────────────────────────────────────────────────
// API publique
// ─────────────────────────────────────────────────────────────

/**
 * Cherche des itineraires entre deux arrets (par id).
 * Renvoie le meilleur trajet puis quelques alternatives distinctes.
 */
export async function findJourneys(
  fromArretId: number,
  toArretId: number,
  maxResults = 4
): Promise<Journey[]> {
  if (!fromArretId || !toArretId || fromArretId === toArretId) return [];

  const graph = await buildGraph();
  if (!graph.arrets.has(fromArretId) || !graph.arrets.has(toArretId)) return [];

  const journeys: Journey[] = [];
  const seen = new Set<string>();
  const penalized = new Set<number>();

  for (let run = 0; run < 4 && journeys.length < maxResults; run++) {
    const edges = shortestPath(graph, fromArretId, toArretId, penalized);
    if (!edges) break;

    const journey = buildJourney(graph, fromArretId, edges);
    const sig = signature(journey);
    if (seen.has(sig)) break; // plus d'alternative nouvelle
    seen.add(sig);
    journeys.push(journey);

    const usedLines = journey.legs.flatMap((l) => (l.mode === "BUS" ? [l.ligne.id] : []));
    if (usedLines.length === 0) break; // trajet 100 % marche
    usedLines.forEach((id) => penalized.add(id));
  }

  const busLegs = (j: Journey) => j.legs.filter((l) => l.mode === "BUS").length;
  journeys.sort(
    (a, b) =>
      a.dureeEstimeeMin - b.dureeEstimeeMin ||
      busLegs(a) - busLegs(b) ||
      a.walkMeters - b.walkMeters
  );

  // ecarte les alternatives nettement pires que le meilleur trajet
  if (journeys.length > 1) {
    const best = journeys[0];
    return journeys
      .filter(
        (j, i) =>
          i === 0 ||
          (j.dureeEstimeeMin <= best.dureeEstimeeMin * 1.6 && busLegs(j) <= busLegs(best) + 1)
      )
      .slice(0, maxResults);
  }

  return journeys.slice(0, maxResults);
}
