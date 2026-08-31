"use client";

import { useEffect, useMemo, useState } from "react";
import { Calendar, Edit2, Mail, MapPin, Trash2, User, type LucideIcon } from "lucide-react";
import type { Ligne } from "@/types/ligne";
import type { StatutBus } from "@/types/enum";
import MetricGrid from "../components/MetricGrid";
import PageHeader from "../components/PageHeader";
import SearchInput from "../components/SearchInput";
import StatusBadge from "../components/StatusBadge";

type ChauffeurStatus = "active" | "on-leave" | "inactive";

type UserOption = {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  chauffeur?: { id: number } | null;
};

type BusOption = {
  id: number;
  numero: string;
  statut: StatutBus;
  ligneId: number;
  ligne?: Ligne;
  chauffeur?: { id: number } | null;
};

type ChauffeurItem = {
  id: number;
  permis: string;
  userId: number;
  busId: number;
  user: UserOption & { createdAt?: string };
  bus: BusOption;
};

type ChauffeurForm = {
  permis: string;
  userId: string;
  busId: string;
};

const emptyForm: ChauffeurForm = {
  permis: "",
  userId: "",
  busId: "",
};

export default function ChauffeurPage() {
  const [chauffeurs, setChauffeurs] = useState<ChauffeurItem[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [buses, setBuses] = useState<BusOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChauffeur, setSelectedChauffeur] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<ChauffeurForm>(emptyForm);
  const [filterStatus, setFilterStatus] = useState<"all" | ChauffeurStatus>("all");

  const filteredChauffeurs = useMemo(() => {
    const search = searchTerm.toLowerCase();
    return chauffeurs.filter((chauffeur) => {
      const status = getChauffeurStatus(chauffeur);
      const matchesSearch = [
        chauffeur.user.nom,
        chauffeur.user.prenom,
        chauffeur.user.email,
        chauffeur.permis,
        chauffeur.bus.numero,
        chauffeur.bus.ligne?.nom ?? "",
      ].some((value) => value.toLowerCase().includes(search));
      const matchesStatus = filterStatus === "all" || status === filterStatus;
      return matchesSearch && matchesStatus;
    });
  }, [chauffeurs, filterStatus, searchTerm]);

  const availableUsers = users.filter((user) => !user.chauffeur || user.id === Number(formData.userId));
  const availableBuses = buses.filter((bus) => !bus.chauffeur || bus.id === Number(formData.busId));

  async function loadData() {
    setLoading(true);
    try {
      const [chauffeursRes, usersRes, busesRes] = await Promise.all([
        fetch("/api/chaffeur"),
        fetch("/api/admin/users?role=CHAUFFEUR"),
        fetch("/api/bus/buses"),
      ]);
      const [chauffeursData, usersData, busesData] = await Promise.all([
        chauffeursRes.json(),
        usersRes.json(),
        busesRes.json(),
      ]);

      setChauffeurs(Array.isArray(chauffeursData) ? chauffeursData : []);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setBuses(Array.isArray(busesData) ? busesData : []);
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

  async function saveChauffeur() {
    if (!formData.permis.trim() || !formData.userId || !formData.busId) return;

    const payload = {
      permis: formData.permis,
      userId: Number(formData.userId),
      busId: Number(formData.busId),
    };

    const url = editingId ? `/api/chaffeur/${editingId}` : "/api/chaffeur";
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

  function editChauffeur(chauffeur: ChauffeurItem) {
    setEditingId(chauffeur.id);
    setFormData({
      permis: chauffeur.permis,
      userId: String(chauffeur.userId),
      busId: String(chauffeur.busId),
    });
    setShowForm(true);
  }

  async function deleteChauffeur(id: number) {
    setChauffeurs((current) => current.filter((item) => item.id !== id));
    const res = await fetch(`/api/chaffeur/${id}`, { method: "DELETE" });
    if (!res.ok) loadData();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chauffeurs"
        description="Gerer les permis et les affectations des chauffeurs."
        icon={User}
        actionLabel={showForm ? "Fermer" : "Ajouter un chauffeur"}
        onAction={() => {
          if (!showForm) resetForm();
          setShowForm((value) => !value);
        }}
      />

      {showForm && (
        <section className="rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white p-5 md:p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#062350] mb-4">
            {editingId ? "Modifier le chauffeur" : "Nouveau chauffeur"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="Numero de permis"
              value={formData.permis}
              onChange={(event) => setFormData({ ...formData, permis: event.target.value })}
              className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
            />
            <select
              value={formData.userId}
              onChange={(event) => setFormData({ ...formData, userId: event.target.value })}
              className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
            >
              <option value="">Utilisateur chauffeur</option>
              {availableUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.prenom} {user.nom} - {user.email}
                </option>
              ))}
            </select>
            <select
              value={formData.busId}
              onChange={(event) => setFormData({ ...formData, busId: event.target.value })}
              className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
            >
              <option value="">Bus affecte</option>
              {availableBuses.map((bus) => (
                <option key={bus.id} value={bus.id}>
                  {bus.numero} - {bus.ligne ? `Ligne ${bus.ligne.numero}` : "Sans ligne"}
                </option>
              ))}
            </select>
          </div>

          <button onClick={saveChauffeur} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#062350] px-5 py-3 font-bold text-white">
            Enregistrer le chauffeur
          </button>
        </section>
      )}

      <div className="space-y-4">
        <SearchInput
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Rechercher par nom, email, permis ou ligne..."
        />

        <div className="flex flex-wrap gap-2">
          {[
            { label: "Tous", value: "all" },
            { label: "En service", value: "active" },
            { label: "A l'arret", value: "on-leave" },
            { label: "Indisponibles", value: "inactive" },
          ].map((filter) => (
            <button
              key={filter.value}
              onClick={() => setFilterStatus(filter.value as "all" | ChauffeurStatus)}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                filterStatus === filter.value
                  ? "bg-[#062350] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {loading ? (
          <p className="text-slate-500">Chargement des chauffeurs...</p>
        ) : filteredChauffeurs.length === 0 ? (
          <p className="text-slate-500">Aucun chauffeur trouve.</p>
        ) : (
          filteredChauffeurs.map((chauffeur) => {
            const status = getChauffeurStatus(chauffeur);
            const badge = status === "active"
              ? { label: "En service", tone: "success" as const }
              : status === "on-leave"
                ? { label: "A l'arret", tone: "warning" as const }
                : { label: "Indisponible", tone: "muted" as const };

            return (
              <article
                key={chauffeur.id}
                onClick={() => setSelectedChauffeur(chauffeur.id)}
                className={`cursor-pointer rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white p-5 shadow-sm transition hover:shadow-md ${
                  selectedChauffeur === chauffeur.id ? "ring-2 ring-orange-300" : ""
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-[#062350]">
                      {chauffeur.user.prenom} {chauffeur.user.nom}
                    </h2>
                    <p className="text-sm text-slate-500">{chauffeur.permis}</p>
                  </div>
                  <StatusBadge {...badge} />
                </div>

                <div className="my-5 space-y-2 rounded-lg bg-slate-50 p-4">
                  <Contact icon={Mail} text={chauffeur.user.email} />
                  <Contact icon={MapPin} text={chauffeur.bus.ligne ? `Ligne ${chauffeur.bus.ligne.numero} - ${chauffeur.bus.ligne.nom}` : "Sans ligne"} />
                  <Contact icon={MapPin} text={`Bus ${chauffeur.bus.numero}`} />
                </div>

                <div className="mb-5 flex items-center gap-2 rounded-lg bg-blue-50 p-3 text-sm text-slate-700">
                  <Calendar size={18} className="text-[#062350]" />
                  <span>Utilisateur #{chauffeur.userId} - Bus #{chauffeur.busId}</span>
                </div>

                <div className="flex gap-3">
                  <button onClick={(event) => { event.stopPropagation(); editChauffeur(chauffeur); }} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#062350] px-4 py-2 font-bold text-white">
                    <Edit2 size={18} />
                    Modifier
                  </button>
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      deleteChauffeur(chauffeur.id);
                    }}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-red-500 px-4 py-2 font-bold text-red-500 hover:bg-red-50"
                  >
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
        title="Performance de l'equipe"
        metrics={[
          { label: "Total chauffeurs", value: chauffeurs.length, tone: "blue" },
          { label: "En service", value: chauffeurs.filter((item) => getChauffeurStatus(item) === "active").length, tone: "green" },
          { label: "A l'arret", value: chauffeurs.filter((item) => getChauffeurStatus(item) === "on-leave").length, tone: "orange" },
          { label: "Indisponibles", value: chauffeurs.filter((item) => getChauffeurStatus(item) === "inactive").length, tone: "red" },
        ]}
      />
    </div>
  );
}

function getChauffeurStatus(chauffeur: ChauffeurItem): ChauffeurStatus {
  if (chauffeur.bus.statut === "EN_MARCHE") return "active";
  if (chauffeur.bus.statut === "EN_PANNE") return "inactive";
  return "on-leave";
}

function Contact({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <p className="flex items-center gap-3 text-sm text-slate-700">
      <Icon size={18} className="text-[#062350]" />
      {text}
    </p>
  );
}
