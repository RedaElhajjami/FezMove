"use client";

import { useEffect, useState } from "react";
import { Loader2, Pause, Play, SlidersHorizontal } from "lucide-react";

const BLEU = "#062350";

export default function AdminAppSettings() {
  const [loading, setLoading] = useState(true);
  const [simRunning, setSimRunning] = useState<boolean | null>(null);
  const [seuil, setSeuil] = useState("10");
  const [savingSeuil, setSavingSeuil] = useState(false);
  const [togglingSim, setTogglingSim] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) setSeuil(d.settings.retardSeuilMinutes ?? "10");
        if (typeof d.simulationRunning === "boolean") setSimRunning(d.simulationRunning);
      })
      .finally(() => setLoading(false));
  }, []);

  async function toggleSim() {
    setTogglingSim(true);
    try {
      const res = await fetch("/api/simulate/toggle", { method: "POST" });
      const data = await res.json();
      if (res.ok) setSimRunning(data.running);
    } finally {
      setTogglingSim(false);
    }
  }

  async function saveSeuil(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setSavingSeuil(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ retardSeuilMinutes: seuil }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "Echec de l'enregistrement." });
      } else {
        setSeuil(data.settings.retardSeuilMinutes);
        setMsg({ type: "ok", text: "Parametre enregistre." });
      }
    } finally {
      setSavingSeuil(false);
    }
  }

  if (loading) return <p className="text-slate-500">Chargement des parametres…</p>;

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-bold" style={{ color: BLEU }}>
        <SlidersHorizontal size={18} />
        Parametres de l&apos;application
      </h2>

      {/* Simulation GPS */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 p-4">
        <div>
          <p className="font-semibold text-slate-800">Simulation GPS des bus</p>
          <p className="text-sm text-slate-500">
            {simRunning ? "En cours : les bus avancent en temps reel." : "En pause : les positions sont figees."}
          </p>
        </div>
        <button
          onClick={toggleSim}
          disabled={togglingSim}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold text-white disabled:opacity-50 ${
            simRunning ? "bg-red-500 hover:bg-red-600" : "bg-green-600 hover:bg-green-700"
          }`}
        >
          {togglingSim ? (
            <Loader2 size={16} className="animate-spin" />
          ) : simRunning ? (
            <Pause size={16} />
          ) : (
            <Play size={16} />
          )}
          {simRunning ? "Mettre en pause" : "Reprendre"}
        </button>
      </div>

      {/* Seuil d'alerte retard */}
      <form onSubmit={saveSeuil} className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-4">
        <p className="font-semibold text-slate-800">Seuil d&apos;alerte retard</p>
        <p className="mb-3 text-sm text-slate-500">
          Une notification est envoyee aux administrateurs des qu&apos;un retard signale atteint ce
          nombre de minutes.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="number"
            min={1}
            max={120}
            value={seuil}
            onChange={(e) => setSeuil(e.target.value)}
            className="w-24 rounded-lg border-2 border-slate-200 px-3 py-2 text-slate-800 outline-none focus:border-[#FB923C]"
          />
          <span className="text-sm text-slate-500">minutes</span>
          <button
            type="submit"
            disabled={savingSeuil}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            style={{ backgroundColor: BLEU }}
          >
            {savingSeuil && <Loader2 size={16} className="animate-spin" />}
            Enregistrer
          </button>
          {msg && (
            <span className={`text-sm ${msg.type === "ok" ? "text-green-600" : "text-red-600"}`}>
              {msg.text}
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
