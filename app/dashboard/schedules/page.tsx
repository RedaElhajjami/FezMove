"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock, Edit2, LayoutGrid, List, MapPin, Trash2 } from "lucide-react";
import type { Arret } from "@/types/arret";
import type { Ligne } from "@/types/ligne";
import MetricGrid from "../components/MetricGrid";
import PageHeader from "../components/PageHeader";
import SearchInput from "../components/SearchInput";

type Schedule = {
  id: number;
  heureDepart: string;
  jours: string;
  ligneId: number;
  arretId: number;
  ligne: Ligne;
  arret: Arret;
};

type ScheduleForm = {
  ligneId: string;
  arretId: string;
  heureDepart: string;
  jours: string;
};

// Jours et heure de depart pre-remplis par defaut, pour ne pas avoir a les
// retaper a chaque nouvel horaire (modifiables ensuite si besoin).
const emptyForm: ScheduleForm = { ligneId: "", arretId: "", heureDepart: "06:00", jours: "Lun-Dim" };

type ViewMode = "grille" | "liste";

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [lines, setLines] = useState<Ligne[]>([]);
  const [stops, setStops] = useState<Arret[]>([]);
  const [loading, setLoading] = useState(true);

  const [view, setView] = useState<ViewMode>("grille");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterLigneId, setFilterLigneId] = useState<string>("");
  const [filterJours, setFilterJours] = useState<string>("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<ScheduleForm>(emptyForm);

  // valeurs distinctes de "jours" presentes en base (pour le filtre)
  const joursOptions = useMemo(
    () => [...new Set(schedules.map((s) => s.jours))].sort(),
    [schedules]
  );

  // ligne selectionnee par defaut = la premiere disponible
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!filterLigneId && lines.length > 0) setFilterLigneId(String(lines[0].id));
  }, [lines, filterLigneId]);

  const filteredSchedules = useMemo(() => {
    const search = searchTerm.toLowerCase();
    return schedules.filter((s) => {
      if (filterLigneId && String(s.ligneId) !== filterLigneId) return false;
      if (filterJours && s.jours !== filterJours) return false;
      if (!search) return true;
      return [s.ligne.nom, s.ligne.numero, s.arret.nom, s.jours].some((v) =>
        v.toLowerCase().includes(search)
      );
    });
  }, [schedules, searchTerm, filterLigneId, filterJours]);

  // ── Grille horaire : arrets en lignes, departs en colonnes ──────────
  const grille = useMemo(() => {
    const byArret = new Map<number, { nom: string; times: string[] }>();
    for (const s of filteredSchedules) {
      const entry = byArret.get(s.arretId) ?? { nom: s.arret.nom, times: [] };
      entry.times.push(s.heureDepart);
      byArret.set(s.arretId, entry);
    }

    const rows = [...byArret.values()]
      .map((r) => ({ nom: r.nom, times: [...r.times].sort() }))
      .sort((a, b) => (a.times[0] ?? "").localeCompare(b.times[0] ?? "")); // ordre du parcours

    const tripCount = rows.reduce((max, r) => Math.max(max, r.times.length), 0);
    const allTimes = rows.flatMap((r) => r.times).sort();

    return {
      rows,
      tripCount,
      first: allTimes[0] ?? "--:--",
      last: allTimes[allTimes.length - 1] ?? "--:--",
      total: allTimes.length,
    };
  }, [filteredSchedules]);

  const selectedLine = lines.find((l) => String(l.id) === filterLigneId);

  async function loadData() {
    setLoading(true);
    try {
      const [schedulesRes, linesRes, stopsRes] = await Promise.all([
        fetch("/api/bus/schedules"),
        fetch("/api/bus/lines"),
        fetch("/api/bus/arrets"),
      ]);
      const [schedulesData, linesData, stopsData] = await Promise.all([
        schedulesRes.json(),
        linesRes.json(),
        stopsRes.json(),
      ]);
      setSchedules(Array.isArray(schedulesData) ? schedulesData : []);
      setLines(Array.isArray(linesData) ? linesData : []);
      setStops(Array.isArray(stopsData) ? stopsData : []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function resetForm() {
    setFormData(emptyForm);
    setEditingId(null);
  }

  async function saveSchedule() {
    if (!formData.ligneId || !formData.arretId || !formData.heureDepart || !formData.jours.trim()) return;

    const payload = {
      ligneId: Number(formData.ligneId),
      arretId: Number(formData.arretId),
      heureDepart: formData.heureDepart,
      jours: formData.jours,
    };
    const url = editingId ? `/api/bus/schedules/${editingId}` : "/api/bus/schedules";
    const method = editingId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      resetForm();
      setShowForm(false);
      loadData();
    }
  }

  function editSchedule(schedule: Schedule) {
    setEditingId(schedule.id);
    setFormData({
      ligneId: String(schedule.ligneId),
      arretId: String(schedule.arretId),
      heureDepart: schedule.heureDepart,
      jours: schedule.jours,
    });
    setShowForm(true);
    setView("liste");
  }

  async function deleteSchedule(id: number) {
    setSchedules((current) => current.filter((item) => item.id !== id));
    const res = await fetch(`/api/bus/schedules/${id}`, { method: "DELETE" });
    if (!res.ok) loadData();
  }

  return (
    <div className="space-y-6 p-4 md:p-0">
      <PageHeader
        title="Horaires"
        description="Grille des passages par ligne, jours de service et gestion des departs."
        icon={CalendarDays}
        actionLabel={showForm ? "Fermer" : "Ajouter un horaire"}
        onAction={() => {
          if (!showForm) resetForm();
          setShowForm((value) => !value);
          if (!showForm) setView("liste");
        }}
      />

      {showForm && (
        <section className="rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white p-5 md:p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#062350] mb-4">
            {editingId ? "Modifier l'horaire" : "Nouvel horaire"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <select
              value={formData.ligneId}
              onChange={(event) => setFormData({ ...formData, ligneId: event.target.value })}
              className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
            >
              <option value="">Ligne</option>
              {lines.map((line) => (
                <option key={line.id} value={line.id}>Ligne {line.numero} - {line.nom}</option>
              ))}
            </select>
            <select
              value={formData.arretId}
              onChange={(event) => setFormData({ ...formData, arretId: event.target.value })}
              className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
            >
              <option value="">Arret</option>
              {stops.map((stop) => (
                <option key={stop.id} value={stop.id}>{stop.nom}</option>
              ))}
            </select>
            <FormInput
              label="Heure depart"
              type="time"
              value={formData.heureDepart}
              onChange={(value) => setFormData({ ...formData, heureDepart: value })}
              min="06:00"
              max="19:00"
            />
            <FormInput label="Jours (ex: Lun-Sam)" value={formData.jours} onChange={(value) => setFormData({ ...formData, jours: value })} />
          </div>
          <button onClick={saveSchedule} className="mt-5 rounded-lg bg-[#062350] px-5 py-3 font-bold text-white">
            Enregistrer
          </button>
        </section>
      )}

      {/* ── Barre de filtres ─────────────────────────────────────── */}
      <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]">
          <label className="text-sm font-semibold text-slate-600">
            Ligne
            <select
              value={filterLigneId}
              onChange={(e) => setFilterLigneId(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-orange-200 px-3 py-2.5 text-black outline-none focus:border-[#FB923C]"
            >
              <option value="">Toutes les lignes</option>
              {lines.map((line) => (
                <option key={line.id} value={line.id}>Ligne {line.numero} - {line.nom}</option>
              ))}
            </select>
          </label>

          <label className="text-sm font-semibold text-slate-600">
            Jours de circulation
            <select
              value={filterJours}
              onChange={(e) => setFilterJours(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-orange-200 px-3 py-2.5 text-black outline-none focus:border-[#FB923C]"
            >
              <option value="">Tous</option>
              {joursOptions.map((j) => (
                <option key={j} value={j}>{j}</option>
              ))}
            </select>
          </label>

          <div className="flex items-end gap-2">
            <button
              onClick={() => setView("grille")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold ${
                view === "grille" ? "bg-[#062350] text-white" : "border-2 border-slate-200 text-slate-500"
              }`}
            >
              <LayoutGrid size={16} />
              Grille
            </button>
            <button
              onClick={() => setView("liste")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold ${
                view === "liste" ? "bg-[#062350] text-white" : "border-2 border-slate-200 text-slate-500"
              }`}
            >
              <List size={16} />
              Liste
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <p className="text-slate-500">Chargement des horaires...</p>
      ) : view === "grille" ? (
        <GrilleHoraire grille={grille} selectedLine={selectedLine} filterJours={filterJours} />
      ) : (
        <>
          <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Rechercher un horaire..." />
          <ListeHoraires
            schedules={filteredSchedules}
            onEdit={editSchedule}
            onDelete={deleteSchedule}
          />
        </>
      )}

      <MetricGrid
        title="Statistiques des horaires"
        metrics={[
          { label: "Total horaires", value: schedules.length, tone: "blue" },
          { label: "Lignes couvertes", value: new Set(schedules.map((i) => i.ligneId)).size, tone: "orange" },
          { label: "Arrets desservis", value: new Set(schedules.map((i) => i.arretId)).size, tone: "green" },
          { label: "Affiches (filtre)", value: filteredSchedules.length, tone: "red" },
        ]}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────

function GrilleHoraire({
  grille,
  selectedLine,
  filterJours,
}: {
  grille: { rows: { nom: string; times: string[] }[]; tripCount: number; first: string; last: string; total: number };
  selectedLine?: Ligne;
  filterJours: string;
}) {
  if (grille.rows.length === 0) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-10 text-center shadow-sm">
        <Clock size={28} className="mx-auto text-slate-300" />
        <p className="mt-2 text-slate-500">Aucun horaire pour ce filtre.</p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div className="flex items-center gap-3">
          {selectedLine && (
            <span
              className="flex h-10 w-10 items-center justify-center rounded-lg font-bold text-white"
              style={{ backgroundColor: selectedLine.couleur || "#062350" }}
            >
              {selectedLine.numero}
            </span>
          )}
          <div>
            <h2 className="text-lg font-bold text-[#062350]">
              {selectedLine ? `Ligne ${selectedLine.numero} - ${selectedLine.nom}` : "Toutes les lignes"}
            </h2>
            <p className="text-xs text-slate-500">
              {filterJours || "tous les jours"} · {grille.tripCount} departs · {grille.first} → {grille.last}
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-slate-500">
              <th className="sticky left-0 z-10 bg-slate-50 px-4 py-3 font-semibold">Arret</th>
              {Array.from({ length: grille.tripCount }).map((_, i) => (
                <th key={i} className="px-3 py-3 text-center font-semibold whitespace-nowrap">
                  D{i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grille.rows.map((row, ri) => (
              <tr key={row.nom} className={ri % 2 ? "bg-white" : "bg-slate-50/40"}>
                <td className="sticky left-0 z-10 bg-inherit px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                  <span className="flex items-center gap-2">
                    <MapPin size={13} className="text-[#FB923C]" />
                    {row.nom}
                  </span>
                </td>
                {Array.from({ length: grille.tripCount }).map((_, ci) => (
                  <td key={ci} className="px-3 py-2.5 text-center tabular-nums text-slate-700">
                    {row.times[ci] ?? <span className="text-slate-300">–</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ListeHoraires({
  schedules,
  onEdit,
  onDelete,
}: {
  schedules: Schedule[];
  onEdit: (s: Schedule) => void;
  onDelete: (id: number) => void;
}) {
  if (schedules.length === 0) {
    return <p className="text-slate-500">Aucun horaire trouve.</p>;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50 text-left text-slate-500">
            <th className="px-4 py-3 font-semibold">Ligne</th>
            <th className="px-4 py-3 font-semibold">Arret</th>
            <th className="px-4 py-3 font-semibold">Depart</th>
            <th className="px-4 py-3 font-semibold">Jours</th>
            <th className="px-4 py-3 font-semibold text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {schedules.map((s) => (
            <tr key={s.id} className="border-b border-slate-50 last:border-0">
              <td className="px-4 py-3">
                <span
                  className="inline-flex items-center rounded px-2 py-0.5 text-xs font-bold text-white"
                  style={{ backgroundColor: s.ligne.couleur || "#062350" }}
                >
                  {s.ligne.numero}
                </span>
              </td>
              <td className="px-4 py-3 text-slate-700">{s.arret.nom}</td>
              <td className="px-4 py-3 font-bold tabular-nums text-[#062350]">{s.heureDepart}</td>
              <td className="px-4 py-3">
                <span className="rounded bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700">
                  {s.jours}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => onEdit(s)}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#062350]"
                    aria-label="Modifier"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => onDelete(s.id)}
                    className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"
                    aria-label="Supprimer"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FormInput({
  label,
  value,
  onChange,
  type = "text",
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  min?: string;
  max?: string;
}) {
  return (
    <input
      type={type}
      placeholder={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      min={min}
      max={max}
      className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
    />
  );
}
