"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Clock, Footprints, Home, Layers, MapPin, Repeat } from "lucide-react";
import MapView from "../../components/MapView";
import { Arret } from "@/types/arret";

type ItineraryStop = {
  id: number;
  nom: string;
  latitude: number;
  longitude: number;
  ordre: number;
  heurePassage: string;
};

type LigneMeta = { id: number; nom: string; numero: string; couleur: string };

type ItineraryLeg =
  | { mode: "BUS"; ligne: LigneMeta; stops: ItineraryStop[] }
  | { mode: "WALK"; from: ItineraryStop; to: ItineraryStop; meters: number; minutes: number };

type Journey = {
  legs: ItineraryLeg[];
  correspondances: { id: number; nom: string }[];
  nombreArrets: number;
  dureeEstimeeMin: number;
  walkMeters: number;
};

const BLEU = "#062350";
const ORANGE = "#FB923C";
const WALK_COLOR = "#64748b";

export default function SearchPage() {
  const [arrets, setArrets] = useState<Arret[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromStop, setFromStop] = useState<number | null>(null);
  const [toStop, setToStop] = useState<number | null>(null);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [selected, setSelected] = useState<Journey | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false); // false = la carte n'affiche que le trajet choisi

  useEffect(() => {
    async function loadNetwork() {
      try {
        const res = await fetch("/api/user/network");
        const data = await res.json();
        setArrets(data.arrets ?? []);
      } finally {
        setLoading(false);
      }
    }
    loadNetwork();
  }, []);

  // Recherche d'itineraire des que depart + destination sont choisis
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (!fromStop || !toStop || fromStop === toStop) {
      setJourneys([]);
      setSelected(null);
      setError(fromStop && toStop ? "Choisissez deux arrets differents." : null);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    setError(null);
    /* eslint-enable react-hooks/set-state-in-effect */

    fetch(`/api/user/search?from=${fromStop}&to=${toStop}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        const results: Journey[] = data.resultats ?? [];
        setJourneys(results);
        setSelected(results[0] ?? null);
        if (results.length === 0) setError("Aucun itineraire trouve entre ces deux arrets.");
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Erreur lors de la recherche.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setSearching(false);
      });

    return () => controller.abort();
  }, [fromStop, toStop]);

  const legEndpoints = (leg: ItineraryLeg): ItineraryStop[] =>
    leg.mode === "BUS" ? leg.stops : [leg.from, leg.to];

  // Tous les arrets du trajet selectionne (legs concatenes) pour les marqueurs / cadrage
  const routeStops = useMemo(() => {
    if (!selected) return [];
    const flat: { s: ItineraryStop; color: string }[] = [];
    // arrets ou l'on change de vehicule (fin d'un tronçon suivi d'un autre / debut d'un tronçon precede d'un autre)
    const transferIds = new Set<number>();
    selected.legs.forEach((leg, i) => {
      const pts = legEndpoints(leg);
      const color = leg.mode === "BUS" ? leg.ligne.couleur || ORANGE : WALK_COLOR;
      if (i > 0) transferIds.add(pts[0].id);
      if (i < selected.legs.length - 1) transferIds.add(pts[pts.length - 1].id);
      pts.forEach((s, j) => {
        if (i > 0 && j === 0) return; // ne pas dupliquer l'arret de jonction
        flat.push({ s, color });
      });
    });
    return flat.map(({ s, color }, idx) => ({
      id: s.id,
      nom: s.nom,
      latitude: s.latitude,
      longitude: s.longitude,
      heurePassage: s.heurePassage,
      ordre: s.ordre,
      color,
      kind:
        idx === 0
          ? ("start" as const)
          : idx === flat.length - 1
            ? ("end" as const)
            : transferIds.has(s.id)
              ? ("transfer" as const)
              : ("via" as const),
    }));
  }, [selected]);

  // Lignes de bus empruntees : seuls leurs bus sont mis en avant sur la carte
  const focusLigneIds = useMemo(() => {
    if (!selected) return [];
    return [...new Set(selected.legs.flatMap((l) => (l.mode === "BUS" ? [l.ligne.id] : [])))];
  }, [selected]);

  // Un segment colore par leg pour la carte
  const routeLegs = useMemo(() => {
    if (!selected) return undefined;
    return selected.legs.map((leg) => ({
      stops: legEndpoints(leg).map((s) => ({ latitude: s.latitude, longitude: s.longitude })),
      color: leg.mode === "BUS" ? leg.ligne.couleur || ORANGE : WALK_COLOR,
      mode: leg.mode,
    }));
  }, [selected]);

  const busLegCount = (j: Journey) => j.legs.filter((l) => l.mode === "BUS").length;

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 text-white shadow-sm" style={{ backgroundColor: BLEU }}>
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/user" className="text-2xl font-bold">
            Fez<span style={{ color: ORANGE }}>Move</span>
          </Link>
          <Link href="/user" className="flex items-center gap-2 text-sm font-semibold text-blue-100 hover:text-white">
            <Home size={17} />
            Accueil
          </Link>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 py-8 grid lg:grid-cols-3 gap-6">
        {/* Colonne principale : carte + selecteurs */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
            {selected && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                {/* Legende : ce que signifient les marqueurs */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-600 text-[11px] font-black text-white">A</span>
                    Depart
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[11px] font-black text-white">B</span>
                    Arrivee
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-orange-500 bg-white">
                      <Repeat size={10} className="text-orange-600" />
                    </span>
                    Changement
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-0 w-6 border-t-2 border-dashed" style={{ borderColor: WALK_COLOR }} />
                    A pied
                  </span>
                </div>

                <button
                  onClick={() => setShowAll((v) => !v)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-orange-300 hover:text-orange-600"
                >
                  <Layers size={14} />
                  {showAll ? "Trajet seul" : "Tout le reseau"}
                </button>
              </div>
            )}

            <div className="h-[420px]">
              <MapView
                routeStops={routeStops}
                routeLegs={routeLegs}
                focusRoute={!showAll}
                focusLigneIds={focusLigneIds}
                showBuses={showAll || !!selected}
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <label className="text-sm font-semibold text-slate-600">
              Depart
              <select
                className="mt-1 w-full border rounded-lg p-3 text-slate-800"
                value={fromStop ?? ""}
                onChange={(e) => setFromStop(e.target.value ? Number(e.target.value) : null)}
                disabled={loading}
              >
                <option value="">Choisir un arret…</option>
                {arrets.map((stop) => (
                  <option key={stop.id} value={stop.id}>{stop.nom}</option>
                ))}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-600">
              Destination
              <select
                className="mt-1 w-full border rounded-lg p-3 text-slate-800"
                value={toStop ?? ""}
                onChange={(e) => setToStop(e.target.value ? Number(e.target.value) : null)}
                disabled={loading}
              >
                <option value="">Choisir un arret…</option>
                {arrets.map((stop) => (
                  <option key={stop.id} value={stop.id}>{stop.nom}</option>
                ))}
              </select>
            </label>
          </div>

          <p className="text-xs text-slate-400">{arrets.length} arrets dans le reseau</p>
        </div>

        {/* Colonne laterale : resultats */}
        <aside className="space-y-4">
          <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <h2 className="text-lg font-bold mb-3" style={{ color: BLEU }}>
              Itineraires
            </h2>

            {searching && <p className="text-sm text-slate-500">Recherche en cours…</p>}
            {error && !searching && <p className="text-sm text-slate-500">{error}</p>}
            {!searching && !error && journeys.length === 0 && (
              <p className="text-sm text-slate-500">Choisissez un depart et une destination.</p>
            )}

            <div className="space-y-2">
              {journeys.map((journey, i) => {
                const isSelected = journey === selected;
                const buses = busLegCount(journey);
                return (
                  <button
                    key={i}
                    onClick={() => setSelected(journey)}
                    className={`w-full text-left border rounded-lg p-3 transition ${
                      isSelected ? "border-orange-400 ring-2 ring-orange-100" : "border-slate-200 hover:border-orange-300"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {journey.legs.map((leg, j) => (
                        <span key={j} className="flex items-center gap-1.5">
                          {j > 0 && <Repeat size={12} className="text-slate-400" />}
                          {leg.mode === "BUS" ? (
                            <span
                              className="px-2 py-0.5 rounded text-white text-xs font-bold"
                              style={{ backgroundColor: leg.ligne.couleur || ORANGE }}
                            >
                              {leg.ligne.numero}
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-bold">
                              <Footprints size={12} />
                              {leg.meters} m
                            </span>
                          )}
                        </span>
                      ))}
                      {buses <= 1 && journey.legs.length === buses ? (
                        <span className="text-xs font-semibold text-green-600 ml-1">Direct</span>
                      ) : (
                        <span className="text-xs font-semibold text-slate-500 ml-1">
                          {journey.correspondances.length} changement{journey.correspondances.length > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-3 mt-2 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Clock size={12} />~{journey.dureeEstimeeMin} min</span>
                      <span className="flex items-center gap-1"><MapPin size={12} />{journey.nombreArrets} arrets</span>
                      {journey.walkMeters > 0 && (
                        <span className="flex items-center gap-1"><Footprints size={12} />{journey.walkMeters} m</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {selected && (
            <section className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
              <h2 className="text-lg font-bold mb-4" style={{ color: BLEU }}>
                Detail du trajet
              </h2>
              <div className="space-y-5">
                {selected.legs.map((leg, i) =>
                  leg.mode === "WALK" ? (
                    <div key={i} className="flex items-start gap-2">
                      <span className="w-9 h-9 rounded-lg flex items-center justify-center bg-slate-100 text-slate-500">
                        <Footprints size={17} />
                      </span>
                      <div className="text-sm">
                        <p className="font-bold text-slate-800">Marche ~{leg.meters} m (~{leg.minutes} min)</p>
                        <p className="text-xs text-slate-500">
                          de {leg.from.nom} jusqu&apos;a {leg.to.nom}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div key={i}>
                      <div className="flex items-center gap-2 mb-2">
                        <span
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold"
                          style={{ backgroundColor: leg.ligne.couleur || ORANGE }}
                        >
                          {leg.ligne.numero}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-slate-800">Ligne {leg.ligne.numero}</p>
                          <p className="text-xs text-slate-500">{leg.ligne.nom}</p>
                        </div>
                      </div>
                      <div className="relative pl-5 space-y-1.5">
                        <div className="absolute left-1.5 top-2 bottom-2 w-px" style={{ backgroundColor: leg.ligne.couleur || ORANGE }} />
                        {leg.stops.map((stop, j) => (
                          <div key={`${stop.id}-${j}`} className="relative text-sm">
                            <span
                              className="absolute -left-4 top-1.5 w-2.5 h-2.5 rounded-full border-2 border-white"
                              style={{ backgroundColor: leg.ligne.couleur || ORANGE }}
                            />
                            <span className={j === 0 || j === leg.stops.length - 1 ? "font-semibold text-slate-800" : "text-slate-500"}>
                              {stop.nom}
                            </span>
                            {stop.heurePassage && <span className="text-xs text-slate-400 ml-2">{stop.heurePassage}</span>}
                          </div>
                        ))}
                      </div>
                      {i < selected.legs.length - 1 && (() => {
                        const next = selected.legs[i + 1];
                        const jonction = next.mode === "BUS" ? next.stops[0].nom : next.from.nom;
                        return (
                          <p className="flex items-center gap-1 text-xs font-semibold text-orange-600 mt-2 pl-5">
                            <ArrowRight size={12} />
                            Changement a {jonction}
                          </p>
                        );
                      })()}
                    </div>
                  )
                )}
              </div>
            </section>
          )}
        </aside>
      </section>
    </main>
  );
}
