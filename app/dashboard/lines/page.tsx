"use client";

import { useEffect, useMemo, useState } from "react";
import { Bus, Trash2 } from "lucide-react";
import type { Ligne } from "@/types/ligne";
import MetricGrid from "../components/MetricGrid";
import PageHeader from "../components/PageHeader";
import SearchInput from "../components/SearchInput";

type LigneForm = {
  nom: string;
  numero: string;
  couleur: string;
  description: string;
};

const emptyForm: LigneForm = {
  nom: "",
  numero: "",
  couleur: "#FB923C",
  description: "",
};

export default function BusLinesPage() {
  const [lines, setLines] = useState<Ligne[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [form, setForm] = useState<LigneForm>(emptyForm);

  const filteredLines = useMemo(() => {
    const search = searchTerm.toLowerCase();
    return lines.filter((line) =>
      [line.nom, line.numero, line.description ?? ""].some((value) =>
        value.toLowerCase().includes(search)
      )
    );
  }, [lines, searchTerm]);

  async function fetchLines() {
    setLoading(true);
    try {
      const res = await fetch("/api/bus/lines");
      const data = await res.json();
      setLines(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLines();
  }, []);

  async function createLine() {
    if (!form.nom.trim() || !form.numero.trim() || !form.couleur.trim()) return;

    await fetch("/api/bus/lines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    setForm(emptyForm);
    setShowForm(false);
    fetchLines();
  }

  async function deleteLine(id: number) {
    setLines((current) => current.filter((line) => line.id !== id));
    const res = await fetch(`/api/bus/lines/${id}`, { method: "DELETE" });
    if (!res.ok) fetchLines();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lignes de bus"
        description="Gerer les lignes, les couleurs et les informations du reseau."
        icon={Bus}
        actionLabel={showForm ? "Fermer" : "Ajouter une ligne"}
        onAction={() => setShowForm((value) => !value)}
      />

      {showForm && (
        <section className="rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white p-5 md:p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#062350] mb-4">Nouvelle ligne</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
              placeholder="Nom de la ligne"
              value={form.nom}
              onChange={(event) => setForm({ ...form, nom: event.target.value })}
            />
            <input
              className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
              placeholder="Numero"
              value={form.numero}
              onChange={(event) => setForm({ ...form, numero: event.target.value })}
            />
            <div className="flex items-center gap-3 rounded-lg border-2 border-orange-200 px-4 py-3">
              <span className="text-sm font-semibold text-slate-600">Couleur</span>
              <input
                type="color"
                value={form.couleur}
                onChange={(event) => setForm({ ...form, couleur: event.target.value })}
              />
            </div>
            <input
              className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
              placeholder="Description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </div>
          <button
            onClick={createLine}
            className="mt-5 rounded-lg bg-[#062350] px-5 py-3 font-bold text-white transition hover:opacity-90"
          >
            Enregistrer la ligne
          </button>
        </section>
      )}

      <SearchInput
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder="Rechercher une ligne..."
      />

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-slate-500">Chargement des lignes...</p>
        ) : filteredLines.length === 0 ? (
          <p className="text-slate-500">Aucune ligne trouvee.</p>
        ) : (
          filteredLines.map((line) => (
            <article
              key={line.id}
              className="rounded-lg border border-slate-200 border-l-4 bg-white p-5 shadow-sm"
              style={{ borderLeftColor: line.couleur }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-500">Ligne {line.numero}</p>
                  <h2 className="text-xl font-bold text-[#062350]">{line.nom}</h2>
                  {line.description && (
                    <p className="text-sm text-slate-500 mt-2">{line.description}</p>
                  )}
                </div>
                <button
                  onClick={() => deleteLine(line.id)}
                  className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                  aria-label="Supprimer la ligne"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </article>
          ))
        )}
      </section>

      <MetricGrid
        title="Statistiques des lignes"
        metrics={[
          { label: "Total lignes", value: lines.length, tone: "blue" },
          { label: "Affichees", value: filteredLines.length, tone: "orange" },
          { label: "Avec description", value: lines.filter((line) => line.description).length, tone: "green" },
          { label: "Sans description", value: lines.filter((line) => !line.description).length, tone: "red" },
        ]}
      />
    </div>
  );
}
