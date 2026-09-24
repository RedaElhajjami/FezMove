"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Bus, MapPin, Route } from "lucide-react";

// ── Components ──────────────────────────────────────────────


// ── Types ────────────────────────────────────────────────────
import type { AvailableTrajet, NetworkData, Notification, User } from "@/types/user";
import UserHeader from "./components/UserHeader";
import WelcomeBanner from "./components/WelcomeBanner";
import StatCard from "./components/StatCard";
import EmptyState from "./components/EmptyState";
import TrajetCard from "./components/TrajetCard";
import NotificationsPanel from "./components/NotificationsPanel";
import ChatbotWidget from "./components/ChatbotWidget";
import MapPanel from "./components/MapPanel";

const BLEU = "#062350";
const ORANGE = "#FB923C";

export default function UserPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [network, setNetwork] = useState<NetworkData>({ lignes: [], arrets: [], bus: [] });
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrajet, setSelectedTrajet] = useState<AvailableTrajet | null>(null);

  useEffect(() => {
    async function loadPage() {
      try {
        const [userRes, networkRes, notificationsRes] = await Promise.all([
          fetch("/api/user"),
          fetch("/api/user/network"),
          fetch("/api/user/notifications"),
        ]);

        if (userRes.status === 401) {
          router.push("/");
          return;
        }

        const [userData, networkData, notificationsData] = await Promise.all([
          userRes.json(),
          networkRes.json(),
          notificationsRes.json(),
        ]);

        setUser(userData.user);
        setNetwork({
          lignes: networkData.lignes ?? [],
          arrets: networkData.arrets ?? [],
          bus: networkData.bus ?? [],
        });
        setNotifications(notificationsData.notifications ?? []);
      } finally {
        setLoading(false);
      }
    }

    loadPage();
  }, [router]);

  const trajetsDisponibles = useMemo<AvailableTrajet[]>(() => {
    return network.lignes
      .map((ligne) => {
        const stops = [...(ligne.arrets ?? [])].sort((a, b) => a.ordre - b.ordre);
        const firstStop = stops[0];
        const lastStop = stops[stops.length - 1];
        if (!firstStop || !lastStop) return null;

        return {
          ligne,
          stops,
          depart: firstStop.arret.nom,
          destination: lastStop.arret.nom,
          firstTime: firstStop.heurePassage,
          lastTime: lastStop.heurePassage,
          busCount: network.bus.filter((bus) => bus.ligneId === ligne.id).length,
        };
      })
      .filter((t): t is AvailableTrajet => Boolean(t));
  }, [network.bus, network.lignes]);

  const selectedRouteStops = useMemo(
    () =>
      selectedTrajet?.stops.map((stop) => ({
        id: stop.arret.id,
        nom: stop.arret.nom,
        latitude: stop.arret.latitude,
        longitude: stop.arret.longitude,
        heurePassage: stop.heurePassage,
        ordre: stop.ordre,
      })) ?? [],
    [selectedTrajet]
  );

  function toggleTrajet(trajet: AvailableTrajet) {
    setSelectedTrajet((prev) =>
      prev?.ligne.id === trajet.ligne.id ? null : trajet
    );
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  async function markNotificationsAsRead() {
    await fetch("/api/user/notifications", { method: "PATCH" });
    setNotifications((items) => items.map((item) => ({ ...item, lu: true })));
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="font-semibold" style={{ color: BLEU }}>
          Chargement de votre espace…
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <UserHeader onLogout={handleLogout} />

      <section className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        {/* Welcome */}
        {user && <WelcomeBanner user={user} />}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
          <StatCard icon={Bus} label="Bus actifs" value={network.bus.length} />
          <StatCard icon={Route} label="Trajets" value={trajetsDisponibles.length} />
          <StatCard icon={MapPin} label="Arrêts" value={network.arrets.length} />
          <StatCard
            icon={Bell}
            label="Alertes"
            value={notifications.filter((n) => !n.lu).length}
          />
        </div>

        {/* Map panel */}
        {selectedTrajet && (
          <MapPanel
            trajet={selectedTrajet}
            stops={selectedRouteStops}
            onClose={() => setSelectedTrajet(null)}
          />
        )}

        {/* Trajets + Aside */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Trajet list */}
          <section className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-bold text-xl" style={{ color: BLEU }}>
                  Trajets disponibles
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Cliquez sur un trajet pour afficher son parcours sur la carte.
                </p>
              </div>
              <Link href="/user/search" className="text-sm font-semibold" style={{ color: ORANGE }}>
                Explorer
              </Link>
            </div>

            {trajetsDisponibles.length === 0 ? (
              <EmptyState text="Aucun trajet disponible pour le moment." />
            ) : (
              <div className="space-y-3">
                {trajetsDisponibles.slice(0, 6).map((trajet) => (
                  <TrajetCard
                    key={trajet.ligne.id}
                    trajet={trajet}
                    isSelected={selectedTrajet?.ligne.id === trajet.ligne.id}
                    onSelect={() => toggleTrajet(trajet)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Aside */}
          <aside className="space-y-6">
            <NotificationsPanel
              notifications={notifications}
              onMarkRead={markNotificationsAsRead}
            />
            {/* <ProchainsDepartsPanel
              trajets={trajetsDisponibles}
              selectedId={selectedTrajet?.ligne.id}
              onSelect={toggleTrajet}
            /> */}
          </aside>
        </div>
      </section>

      {/* Floating chatbot */}
      <ChatbotWidget />
    </main>
  );
}