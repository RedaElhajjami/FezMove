"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, CalendarDays, Mail, Route, Users } from "lucide-react";
import MetricGrid from "../components/MetricGrid";
import PageHeader from "../components/PageHeader";
import SearchInput from "../components/SearchInput";

type Role = "USAGER" | "CHAUFFEUR" | "ADMIN";

type UserRow = {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: Role;
  createdAt: string;
  lastSeen: string | null;
  enLigne: boolean;
  chauffeur: { id: number } | null;
  _count: { notifications: number; itineraires: number };
};

const BLEU = "#062350";
const ORANGE = "#FB923C";

const ROLE_LABEL: Record<Role, string> = { USAGER: "Usager", CHAUFFEUR: "Chauffeur", ADMIN: "Admin" };
const ROLE_STYLE: Record<Role, string> = {
  USAGER: "bg-blue-100 text-blue-700",
  CHAUFFEUR: "bg-orange-100 text-orange-700",
  ADMIN: "bg-[#062350] text-white",
};

const FILTERS: { key: "ALL" | Role; label: string }[] = [
  { key: "ALL", label: "Tous" },
  { key: "USAGER", label: "Usagers" },
  { key: "CHAUFFEUR", label: "Chauffeurs" },
  { key: "ADMIN", label: "Admins" },
];

function vuIlYa(iso: string | null): string {
  if (!iso) return "Jamais connecte";
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "a l'instant";
  if (min < 60) return `vu il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `vu il y a ${h} h`;
  const d = Math.floor(h / 24);
  return `vu il y a ${d} j`;
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | Role>("ALL");

  useEffect(() => {
    fetch("/api/admin/users")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setUsers(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(
    () => ({
      total: users.length,
      usagers: users.filter((u) => u.role === "USAGER").length,
      chauffeurs: users.filter((u) => u.role === "CHAUFFEUR").length,
      admins: users.filter((u) => u.role === "ADMIN").length,
      enLigne: users.filter((u) => u.enLigne).length,
    }),
    [users]
  );

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => (filter === "ALL" ? true : u.role === filter))
      .filter((u) =>
        !q
          ? true
          : `${u.prenom} ${u.nom}`.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
  }, [users, search, filter]);

  return (
    <div className="space-y-6 p-4 md:p-0">
      <PageHeader
        title="Utilisateurs"
        description="Comptes de la plateforme, roles et activite."
        icon={Users}
      />

      <MetricGrid
        title="Statistiques"
        metrics={[
          { label: "Total", value: stats.total, tone: "blue" },
          { label: "Usagers", value: stats.usagers, tone: "blue" },
          { label: "Chauffeurs", value: stats.chauffeurs, tone: "orange" },
          { label: "Admins", value: stats.admins, tone: "green" },
          { label: "En ligne", value: stats.enLigne, tone: "red" },
        ]}
      />

      <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un nom ou un email..." />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
              filter === f.key ? "bg-[#062350] text-white" : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-slate-500">Chargement des utilisateurs...</p>
      ) : shown.length === 0 ? (
        <p className="text-slate-500">Aucun utilisateur.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {shown.map((u) => (
            <article key={u.id} className="rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-full text-lg font-bold text-white"
                    style={{ backgroundColor: BLEU }}
                  >
                    {u.prenom?.[0]?.toUpperCase() ?? "?"}
                  </div>
                  <div>
                    <p className="text-lg font-bold" style={{ color: BLEU }}>
                      {u.prenom} {u.nom}
                    </p>
                    <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold ${ROLE_STYLE[u.role]}`}>
                      {ROLE_LABEL[u.role]}
                    </span>
                  </div>
                </div>

                {u.enLigne ? (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-green-600">
                    <span className="h-2 w-2 rounded-full bg-green-500" />
                    En ligne
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">{vuIlYa(u.lastSeen)}</span>
                )}
              </div>

              <div className="mt-4 space-y-1.5 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <Mail size={14} style={{ color: ORANGE }} />
                  {u.email}
                </p>
                <p className="flex items-center gap-2">
                  <CalendarDays size={14} style={{ color: ORANGE }} />
                  Inscrit le {new Date(u.createdAt).toLocaleDateString("fr-FR")}
                </p>
              </div>

              <div className="mt-3 flex gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <Bell size={13} />
                  {u._count.notifications} notifications
                </span>
                <span className="flex items-center gap-1">
                  <Route size={13} />
                  {u._count.itineraires} itineraires
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
