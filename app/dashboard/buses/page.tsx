"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Edit2, Gauge, MapPin, Trash2, type LucideIcon } from "lucide-react";
import type { Ligne } from "@/types/ligne";
import type { StatutBus } from "@/types/enum";
import MetricGrid from "../components/MetricGrid";
import PageHeader from "../components/PageHeader";
import SearchInput from "../components/SearchInput";
import StatusBadge from "../components/StatusBadge";

type BusItem = {
  id: number;
  numero: string;
  latitude: number;
  longitude: number;
  statut: StatutBus;
  ligneId: number;
  ligne?: Ligne;
  chauffeur?: {
    user?: {
      nom: string;
      prenom: string;
    };
  } | null;
};

type BusForm = {
  numero: string;
  ligneId: string;
  statut: StatutBus;
  latitude: string;
  longitude: string;
};

const emptyForm: BusForm = {
  numero: "",
  ligneId: "",
  statut: "ARRETE",
  latitude: "0",
  longitude: "0",
};

const statusOptions: { value: StatutBus; label: string }[] = [
  { value: "EN_MARCHE", label: "En service" },
  { value: "ARRETE", label: "A l'arret" },
  { value: "EN_PANNE", label: "En panne" },
];

export default function BusesPage() {
  const [buses, setBuses] = useState<BusItem[]>([]);
  const [lines, setLines] = useState<Ligne[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<BusForm>(emptyForm);

  const filteredBuses = useMemo(() => {
    const search = searchTerm.toLowerCase();
    return buses.filter((bus) =>
      [bus.numero, bus.ligne?.nom ?? "", bus.ligne?.numero ?? "", bus.statut].some((value) =>
        value.toLowerCase().includes(search)
      )
    );
  }, [buses, searchTerm]);

  async function loadData() {
    setLoading(true);
    try {
      const [busesRes, linesRes] = await Promise.all([
        fetch("/api/bus/buses"),
        fetch("/api/bus/lines"),
      ]);
      const [busesData, linesData] = await Promise.all([busesRes.json(), linesRes.json()]);

      setBuses(Array.isArray(busesData) ? busesData : []);
      setLines(Array.isArray(linesData) ? linesData : []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, []);

  function resetForm() {
    setFormData(emptyForm);
    setEditingId(null);
  }

  async function saveBus() {
    if (!formData.numero.trim() || !formData.ligneId) return;

    const payload = {
      numero: formData.numero,
      ligneId: Number(formData.ligneId),
      statut: formData.statut,
      latitude: Number(formData.latitude),
      longitude: Number(formData.longitude),
    };

    const url = editingId ? `/api/bus/buses/${editingId}` : "/api/bus/buses";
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

  function editBus(bus: BusItem) {
    setEditingId(bus.id);
    setFormData({
      numero: bus.numero,
      ligneId: String(bus.ligneId),
      statut: bus.statut,
      latitude: String(bus.latitude),
      longitude: String(bus.longitude),
    });
    setShowForm(true);
  }

  async function deleteBus(id: number) {
    setBuses((current) => current.filter((item) => item.id !== id));
    const res = await fetch(`/api/bus/buses/${id}`, { method: "DELETE" });
    if (!res.ok) loadData();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Flotte de bus"
        description="Suivre les bus, leurs statuts et leurs positions GPS."
        icon={Activity}
        actionLabel={showForm ? "Fermer" : "Ajouter un bus"}
        onAction={() => {
          if (!showForm) resetForm();
          setShowForm((value) => !value);
        }}
      />

      {showForm && (
        <section className="rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white p-5 md:p-6 shadow-sm">
          <h2 className="text-xl font-bold text-primary mb-4">
            {editingId ? "Modifier le bus" : "Nouveau bus"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput label="Numero du bus" value={formData.numero} onChange={(value) => setFormData({ ...formData, numero: value })} />
            <select
              value={formData.ligneId}
              onChange={(event) => setFormData({ ...formData, ligneId: event.target.value })}
              className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
            >
              <option value="">Ligne affectee</option>
              {lines.map((line) => (
                <option key={line.id} value={line.id}>
                  Ligne {line.numero} - {line.nom}
                </option>
              ))}
            </select>
            <select
              value={formData.statut}
              onChange={(event) => setFormData({ ...formData, statut: event.target.value as StatutBus })}
              className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
            >
              {statusOptions.map((status) => (
                <option key={status.value} value={status.value}>{status.label}</option>
              ))}
            </select>
             {/* <FormInput label="status" type="number" value={formData.statut} onChange={(value) => setFormData({ ...formData, statut: value })} /> */}
            {/* <FormInput label="LignId" type="number" value={formData.ligneId} onChange={(value) => setFormData({ ...formData, ligneId: value })} /> */}
          </div>
          <button onClick={saveBus} className="mt-5 rounded-lg bg-primary px-5 py-3 font-bold text-white">
            Enregistrer
          </button>
        </section>
      )}

      <SearchInput value={searchTerm} onChange={setSearchTerm} placeholder="Rechercher un bus..." />

      <section className="space-y-4">
        {loading ? (
          <p className="text-slate-500">Chargement des bus...</p>
        ) : filteredBuses.length === 0 ? (
          <p className="text-slate-500">Aucun bus trouve.</p>
        ) : (
          filteredBuses.map((bus) => {
            const status = bus.statut === "EN_MARCHE"
              ? { label: "En service", tone: "success" as const }
              : bus.statut === "EN_PANNE"
                ? { label: "En panne", tone: "warning" as const }
                : { label: "A l'arret", tone: "muted" as const };

            return (
              <article key={bus.id} className="rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white p-5 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-primary">{bus.numero}</h2>
                    <p className="text-sm font-semibold text-slate-500">
                      {bus.ligne ? `Ligne ${bus.ligne.numero} - ${bus.ligne.nom}` : "Sans ligne"}
                    </p>
                  </div>
                  <StatusBadge {...status} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 my-5 rounded-lg bg-slate-50 p-4">
                  <Info icon={MapPin} label="Latitude" value={bus.latitude.toFixed(5)} />
                  <Info icon={MapPin} label="Longitude" value={bus.longitude.toFixed(5)} />
                  <Info icon={Gauge} label="Statut" value={status.label} />
                  <Info
                    label="Chauffeur"
                    value={bus.chauffeur?.user ? `${bus.chauffeur.user.prenom} ${bus.chauffeur.user.nom}` : "-"}
                    accent
                  />
                </div>

                <div className="flex gap-3">
                  <button onClick={() => editBus(bus)} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 font-bold text-white">
                    <Edit2 size={18} />
                    Modifier
                  </button>
                  <button onClick={() => deleteBus(bus.id)} className="flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-red-500 px-4 py-2 font-bold text-red-500 hover:bg-red-50">
                    <Trash2 size={18} />
                    Supprimer
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>

      <MetricGrid
        title="Statistiques de la flotte"
        metrics={[
          { label: "Total bus", value: buses.length, tone: "blue" },
          { label: "En service", value: buses.filter((bus) => bus.statut === "EN_MARCHE").length, tone: "green" },
          { label: "A l'arret", value: buses.filter((bus) => bus.statut === "ARRETE").length, tone: "orange" },
          { label: "En panne", value: buses.filter((bus) => bus.statut === "EN_PANNE").length, tone: "red" },
        ]}
      />
    </div>
  );
}

function FormInput({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <input
      type={type}
      placeholder={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
    />
  );
}

function Info({ icon: Icon, label, value, accent = false }: { icon?: LucideIcon; label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-sm text-slate-500">
        {Icon && <Icon size={16} />}
        {label}
      </p>
      <p className={`font-bold ${accent ? "text-[#FB923C]" : "text-primary"}`}>{value}</p>
    </div>
  );
}
