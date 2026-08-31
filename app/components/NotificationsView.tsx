"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCheck,
  Clock,
  Info,
  Trash2,
  TriangleAlert,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Notification } from "@/types/user";

const BLEU = "#062350";
const ORANGE = "#FB923C";

type TypeStyle = { icon: LucideIcon; dot: string; badge: string; label: string };

const TYPE_STYLES: Record<string, TypeStyle> = {
  PANNE: { icon: Wrench, dot: "bg-red-500", badge: "bg-red-100 text-red-700", label: "Panne" },
  PERTURBATION: {
    icon: TriangleAlert,
    dot: "bg-amber-500",
    badge: "bg-amber-100 text-amber-700",
    label: "Perturbation",
  },
  RETARD: { icon: Clock, dot: "bg-orange-500", badge: "bg-orange-100 text-orange-700", label: "Retard" },
  INFO: { icon: Info, dot: "bg-blue-500", badge: "bg-blue-100 text-blue-700", label: "Info" },
};

function styleFor(type: string): TypeStyle {
  return TYPE_STYLES[type?.toUpperCase()] ?? TYPE_STYLES.INFO;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `il y a ${d} j`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

type Filter = "all" | "unread";

export default function NotificationsView() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/user/notifications");
      const data = await res.json();
      setNotifications(data.notifications ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const unread = useMemo(() => notifications.filter((n) => !n.lu).length, [notifications]);

  const shown = useMemo(
    () => (filter === "unread" ? notifications.filter((n) => !n.lu) : notifications),
    [filter, notifications]
  );

  async function markOne(id: number) {
    setNotifications((list) => list.map((n) => (n.id === id ? { ...n, lu: true } : n)));
    await fetch("/api/user/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  }

  async function markAll() {
    setNotifications((list) => list.map((n) => ({ ...n, lu: true })));
    await fetch("/api/user/notifications", { method: "PATCH" });
  }

  async function remove(id: number) {
    setNotifications((list) => list.filter((n) => n.id !== id));
    await fetch("/api/user/notifications", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
      {/* En-tete */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${BLEU}14` }}
          >
            <Bell size={20} style={{ color: BLEU }} />
          </span>
          <div>
            <h2 className="font-bold text-lg" style={{ color: BLEU }}>
              Notifications
            </h2>
            <p className="text-xs text-slate-500">
              {unread > 0 ? `${unread} non lue${unread > 1 ? "s" : ""}` : "Tout est à jour"}
            </p>
          </div>
        </div>

        <button
          onClick={markAll}
          disabled={unread === 0}
          className="inline-flex items-center gap-1.5 text-sm font-semibold disabled:opacity-40"
          style={{ color: ORANGE }}
        >
          <CheckCheck size={16} />
          Tout marquer comme lu
        </button>
      </div>

      {/* Filtres */}
      <div className="flex gap-2 px-5 pt-4">
        {(["all", "unread"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              filter === f ? "text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
            style={filter === f ? { backgroundColor: BLEU } : undefined}
          >
            {f === "all" ? "Toutes" : "Non lues"}
            {f === "unread" && unread > 0 ? ` (${unread})` : ""}
          </button>
        ))}
      </div>

      {/* Liste */}
      <div className="p-3 sm:p-4">
        {loading ? (
          <p className="p-6 text-center text-sm text-slate-400">Chargement…</p>
        ) : shown.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center">
            <Bell size={28} className="text-slate-300" />
            <p className="text-sm text-slate-500">
              {filter === "unread" ? "Aucune notification non lue." : "Aucune notification."}
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {shown.map((n) => {
              const s = styleFor(n.type);
              const Icon = s.icon;
              return (
                <li
                  key={n.id}
                  onClick={() => !n.lu && markOne(n.id)}
                  className={`group flex gap-3 rounded-lg border p-3 transition ${
                    n.lu
                      ? "border-slate-200 bg-white"
                      : "border-orange-200 bg-orange-50 cursor-pointer hover:bg-orange-100"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${s.badge}`}
                  >
                    <Icon size={15} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {!n.lu && <span className={`h-2 w-2 shrink-0 rounded-full ${s.dot}`} />}
                      <p className="truncate text-sm font-semibold text-slate-800">{n.titre}</p>
                      <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${s.badge}`}>
                        {s.label}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                    <p className="mt-1 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      remove(n.id);
                    }}
                    className="self-start rounded p-1 text-slate-300 opacity-0 transition hover:bg-slate-100 hover:text-red-500 group-hover:opacity-100"
                    aria-label="Supprimer"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
