"use client";

import { useEffect, useMemo, useState } from "react";
import { Bus, Calendar, CircleUser, TrendingUp, Users } from "lucide-react";
import { quickActions, type DashboardActivity, type DashboardStat } from "./components/dashboardData";
import DashboardHero from "./components/DashboardHero";
import DashboardMapCard from "./components/DashboardMapCard";
import DashboardStats from "./components/DashboardStats";
import QuickActions from "./components/QuickActions";
import RecentActivity from "./components/RecentActivity";

type DashboardApiData = {
  stats?: {
    totalLignes: number;
    totalArrets: number;
    totalBus: number;
    busEnMarche: number;
    busArretes: number;
    busEnPanne: number;
    totalChauffeurs: number;
    totalUtilisateurs: number;
    usagersEnLigne: number;
    totalHoraires: number;
    retardsAujourdhui: number;
    retardMoyen: number;
  };
  activitesRecentes?: {
    id: string;
    type: string;
    description: string;
    date: string;
    statut: "success" | "warning" | "info";
  }[];
};

const emptyStats: NonNullable<DashboardApiData["stats"]> = {
  totalLignes: 0,
  totalArrets: 0,
  totalBus: 0,
  busEnMarche: 0,
  busArretes: 0,
  busEnPanne: 0,
  totalChauffeurs: 0,
  totalUtilisateurs: 0,
  usagersEnLigne: 0,
  totalHoraires: 0,
  retardsAujourdhui: 0,
  retardMoyen: 0,
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardApiData>({ stats: emptyStats, activitesRecentes: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await fetch("/api/admin/dashboard");
        const dashboardData = await res.json();
        setData(res.ok ? dashboardData : { stats: emptyStats, activitesRecentes: [] });
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const stats = useMemo<DashboardStat[]>(() => {
    const values = data.stats ?? emptyStats;

    return [
      {
        title: "Lignes",
        value: String(values.totalLignes),
        icon: Calendar,
        tone: "blue",
        trend: `${values.totalArrets} arrets dans le reseau`,
      },
      {
        title: "Utilisateurs",
        value: String(values.totalUtilisateurs),
        icon: Users,
        tone: "green",
        trend: `${values.usagersEnLigne} en ligne`,
      },
      {
        title: "Chauffeurs",
        value: String(values.totalChauffeurs),
        icon: CircleUser,
        tone: "blue",
        trend: `${values.totalHoraires} horaires planifies`,
      },
      {
        title: "Bus en service",
        value: `${values.busEnMarche}/${values.totalBus}`,
        icon: Bus,
        tone: "orange",
        trend: `${values.busArretes} a l'arret, ${values.busEnPanne} en panne`,
      },
      {
        title: "Retard moyen",
        value: `${values.retardMoyen} min`,
        icon: TrendingUp,
        tone: "red",
        trend: `${values.retardsAujourdhui} retards aujourd'hui`,
      },
    ];
  }, [data.stats]);

  const activities = useMemo<DashboardActivity[]>(() => {
    return (data.activitesRecentes ?? []).map((activity) => ({
      id: activity.id,
      type: activity.type,
      description: activity.description,
      time: formatDate(activity.date),
      status: activity.statut,
    }));
  }, [data.activitesRecentes]);

  return (
    <div className="space-y-6">
      <DashboardHero />
      <DashboardStats stats={stats} />

      {loading && <p className="text-sm text-slate-500">Chargement des donnees du dashboard...</p>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <DashboardMapCard />
        <RecentActivity activities={activities} />
      </div>

      <QuickActions actions={quickActions} />
    </div>
  );
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
