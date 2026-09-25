"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import NotificationBell from "@/app/components/NotificationBell";
import {
  AlertCircle,
  Bus,
  Calendar,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  RefreshCw,
  Route,
  Send,
  Settings,
  Timer,
  TriangleAlert,
  Wrench,
} from "lucide-react";

const MapView = dynamic(() => import("@/app/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-950">
      <RefreshCw size={18} className="animate-spin text-white/40" />
    </div>
  ),
});

type ServiceRecord = {
  id: number;
  debut: string;
  fin: string | null;
  dureeMinutes: number | null;
  ligneNom: string;
  busNumero: string;
};

type StopOption = {
  id: number;
  nom: string;
};

type ChauffeurProfile = {
  id: number;
  permis: string;
  enService: boolean;
  debutService: string | null;
  finService: string | null;
  user: { nom: string; prenom: string; email: string };
  bus: {
    id: number;
    numero: string;
    statut: string;
    latitude: number;
    longitude: number;
    ligne: { id: number; numero: string; nom: string; couleur: string } | null;
  } | null;
  historique?: ServiceRecord[];
};

const statusConfig = {
  EN_MARCHE: { label: "En marche", color: "#16a34a", bg: "bg-green-50", text: "text-green-700" },
  ARRETE: { label: "A l'arret", color: "#f59e0b", bg: "bg-orange-50", text: "text-orange-700" },
  EN_PANNE: { label: "En panne", color: "#dc2626", bg: "bg-red-50", text: "text-red-700" },
} as const;

export default function ChauffeurPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ChauffeurProfile | null>(null);
  const [stops, setStops] = useState<StopOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [sharingPosition, setSharingPosition] = useState(false);
  // Position du bus affichee dans l'espace chauffeur : figee (elle ne suit pas la
  // simulation) et mise a jour uniquement par "Partager ma position".
  const [busPosition, setBusPosition] = useState<{ latitude: number; longitude: number } | null>(null);
  const [incidentType, setIncidentType] = useState<"PANNE" | "PERTURBATION">("PERTURBATION");
  const [incidentMessage, setIncidentMessage] = useState("");
  const [incidentStopId, setIncidentStopId] = useState("");
  const [retardMinutes, setRetardMinutes] = useState("5");
  const [feedback, setFeedback] = useState("");
  const [elapsed, setElapsed] = useState("");

  const fetchProfile = useCallback(async () => {
    const res = await fetch("/api/chaffeur/me");

    if (res.status === 401) {
      router.push("/login");
      return;
    }

    const data = await res.json();
    setProfile(res.ok ? data : null);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    // 1er chargement : on fige le bus a sa position du moment.
    if (profile?.bus && !busPosition) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setBusPosition({ latitude: profile.bus.latitude, longitude: profile.bus.longitude });
    }
  }, [profile, busPosition]);

  useEffect(() => {
    async function loadStops() {
      const res = await fetch("/api/bus/arrets");
      const data = await res.json();
      const all = Array.isArray(data) ? data : [];
      // Ne garder que les arrets de la ligne du chauffeur
      const ligneId = profile?.bus?.ligne?.id;
      const filtered = ligneId
        ? all.filter((a: { lignes?: { ligneId: number }[] }) =>
            a.lignes?.some((la) => la.ligneId === ligneId)
          )
        : all;
      setStops(filtered);
    }

    if (profile) loadStops();
  }, [profile]);

  useEffect(() => {
    if (!profile?.enService || !profile.debutService) {
      setElapsed("");
      return;
    }

    const tick = () => setElapsed(formatDuration(profile.debutService));
    tick();
    const interval = window.setInterval(tick, 30000);
    return () => window.clearInterval(interval);
  }, [profile?.enService, profile?.debutService]);


  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  async function handleToggleService() {
    if (!profile) return;

    setToggling(true);
    setFeedback("");

    try {
      const res = await fetch(`/api/chaffeur/${profile.id}/service`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: profile.enService ? "stop" : "start" }),
      });

      setFeedback(res.ok ? "Statut de service mis a jour." : "Impossible de modifier le service.");
      await fetchProfile();
    } finally {
      setToggling(false);
    }
  }

  async function shareCurrentPosition() {
    if (!navigator.geolocation) {
      setFeedback("La geolocalisation n'est pas disponible sur ce navigateur.");
      return;
    }

    setSharingPosition(true);
    setFeedback("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const res = await fetch("/api/chaffeur/me/position", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          }),
        });

        if (res.ok) {
          setBusPosition({ latitude: position.coords.latitude, longitude: position.coords.longitude });
        }
        setFeedback(res.ok ? "Position GPS partagee avec succes." : "Impossible de partager la position.");
        await fetchProfile();
        setSharingPosition(false);
      },
      () => {
        setFeedback("Autorisez la geolocalisation pour partager votre position.");
        setSharingPosition(false);
      },
      { enableHighAccuracy: true }
    );
  }

  async function submitIncident() {
    if (!profile) return;

    const res = await fetch("/api/chaffeur/me/incident", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: incidentType,
        message: incidentMessage,
        arretId: incidentStopId ? Number(incidentStopId) : undefined,
        retardMinutes: incidentType === "PERTURBATION" ? Number(retardMinutes) : undefined,
      }),
    });

    setFeedback(res.ok ? "Signalement envoye a l'administration." : "Impossible d'envoyer le signalement.");
    if (res.ok) {
      setIncidentMessage("");
      await fetchProfile();
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <RefreshCw size={24} className="animate-spin text-orange-400" />
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <p>Profil chauffeur introuvable.</p>
      </main>
    );
  }

  const lineColor = profile.bus?.ligne?.couleur ?? "#FB923C";
  const busStatus = statusConfig[profile.bus?.statut as keyof typeof statusConfig] ?? statusConfig.ARRETE;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-orange-400">Espace chauffeur</p>
            <h1 className="text-2xl font-black">Bonjour, {profile.user.prenom}</h1>
            <p className="text-sm text-slate-400">{profile.user.email}</p>
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell href="/chauffeur/notifications" tone="onDark" />
            <Link
              href="/chauffeur/settings"
              className="rounded-lg border border-white/10 p-2 text-slate-200 hover:bg-white/10"
              aria-label="Parametres"
            >
              <Settings size={17} />
            </Link>
            <button onClick={handleLogout} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10">
              <LogOut size={17} />
              Deconnexion
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl gap-5 px-4 py-6 lg:grid-cols-3">
        <div className="space-y-5">
          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-slate-400">Statut du service</p>
                <p className="mt-1 text-2xl font-black">{profile.enService ? "En service" : "Hors service"}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${profile.enService ? "bg-green-500/15 text-green-300" : "bg-white/10 text-slate-300"}`}>
                {profile.enService ? elapsed || "Actif" : "Inactif"}
              </span>
            </div>

            <button
              onClick={handleToggleService}
              disabled={toggling}
              className={`mt-5 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 font-bold transition disabled:opacity-50 ${
                profile.enService ? "bg-red-500 text-white hover:bg-red-600" : "bg-green-500 text-white hover:bg-green-600"
              }`}
            >
              {toggling ? <RefreshCw size={17} className="animate-spin" /> : profile.enService ? <LogOut size={17} /> : <LogIn size={17} />}
              {profile.enService ? "Terminer le service" : "Commencer le service"}
            </button>
          </Card>

          <Card>
            <p className="text-sm font-semibold text-slate-400">Mon bus</p>
            {profile.bus ? (
              <div className="mt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg" style={{ backgroundColor: `${lineColor}22`, color: lineColor }}>
                      <Bus size={24} />
                    </div>
                    <div>
                      <p className="text-xl font-black">Bus {profile.bus.numero}</p>
                      <p className="text-xs text-slate-400">Permis {profile.permis}</p>
                    </div>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${busStatus.bg} ${busStatus.text}`}>
                    {busStatus.label}
                  </span>
                </div>

                {profile.bus.ligne && (
                  <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <Route size={16} style={{ color: lineColor }} />
                      Ligne {profile.bus.ligne.numero} - {profile.bus.ligne.nom}
                    </p>
                  </div>
                )}

                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <p className="text-xs text-slate-400">Position GPS</p>
                  <p className="mt-1 font-mono text-sm">
                    {(busPosition ?? profile.bus).latitude.toFixed(5)}, {(busPosition ?? profile.bus).longitude.toFixed(5)}
                  </p>
                </div>

                <button
                  onClick={shareCurrentPosition}
                  disabled={sharingPosition}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-3 font-bold text-white hover:bg-orange-600 disabled:opacity-50"
                >
                  {sharingPosition ? <RefreshCw size={17} className="animate-spin" /> : <Navigation size={17} />}
                  Partager ma position
                </button>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-400">Aucun bus affecte.</p>
            )}
          </Card>

          {feedback && (
            <div className="rounded-lg border border-orange-400/20 bg-orange-400/10 p-3 text-sm text-orange-200">
              {feedback}
            </div>
          )}
        </div>

        <div className="space-y-5 lg:col-span-2">
          <Card className="overflow-hidden p-0">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <p className="flex items-center gap-2 font-bold">
                <MapPin size={17} className="text-orange-400" />
                Position en direct
              </p>
              {profile.enService && <span className="text-xs font-bold text-green-300">Live</span>}
            </div>
            <div className="h-96">
              {profile.bus ? (
                <MapView
                  latitude={(busPosition ?? profile.bus).latitude || 34.0245}
                  longitude={(busPosition ?? profile.bus).longitude || -5.0033}
                  zoom={14}
                  routeStops={[]}
                  routeColor={lineColor}
                  onlyBusId={profile.bus.id}
                  fixedBusPosition={busPosition ?? undefined}
                  onlyLigneId={profile.bus.ligne?.id}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-slate-500">Aucune position disponible.</div>
              )}
            </div>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <p className="mb-4 flex items-center gap-2 font-bold">
                <TriangleAlert size={17} className="text-orange-400" />
                Signaler un incident
              </p>

              <div className="space-y-3">
                <select
                  value={incidentType}
                  onChange={(event) => setIncidentType(event.target.value as "PANNE" | "PERTURBATION")}
                  className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-orange-400"
                >
                  <option value="PERTURBATION">Perturbation / retard</option>
                  <option value="PANNE">Panne bus</option>
                </select>

                <select
                  value={incidentStopId}
                  onChange={(event) => setIncidentStopId(event.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-orange-400"
                >
                  <option value="">Arret concerne (optionnel)</option>
                  {stops.map((stop) => (
                    <option key={stop.id} value={stop.id}>{stop.nom}</option>
                  ))}
                </select>

                {incidentType === "PERTURBATION" && (
                  <input
                    type="number"
                    min="0"
                    value={retardMinutes}
                    onChange={(event) => setRetardMinutes(event.target.value)}
                    placeholder="Minutes de retard"
                    className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-orange-400"
                  />
                )}

                <textarea
                  value={incidentMessage}
                  onChange={(event) => setIncidentMessage(event.target.value)}
                  placeholder="Message pour l'administration"
                  rows={3}
                  className="w-full resize-none rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-orange-400"
                />

                <button onClick={submitIncident} className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-100 px-4 py-3 font-bold text-slate-950 hover:bg-white">
                  {incidentType === "PANNE" ? <Wrench size={17} /> : <Send size={17} />}
                  Envoyer le signalement
                </button>
              </div>
            </Card>

            <Card>
              <p className="mb-4 flex items-center gap-2 font-bold">
                <Calendar size={17} className="text-orange-400" />
                Historique des services
              </p>

              {!profile.historique || profile.historique.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-8 text-slate-500">
                  <Clock size={24} />
                  <p className="text-sm">Aucun service enregistre.</p>
                </div>
              ) : (
                <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                  {profile.historique.map((record) => (
                    <div key={record.id} className="rounded-lg border border-white/10 bg-white/5 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="flex items-center gap-2 text-sm font-bold">
                            {record.fin ? <CheckCircle2 size={15} className="text-green-400" /> : <AlertCircle size={15} className="text-orange-400" />}
                            Bus {record.busNumero || "-"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {formatDate(record.debut)} de {formatTime(record.debut)} a {formatTime(record.fin)}
                          </p>
                          {record.ligneNom && <p className="mt-1 text-xs text-slate-500">{record.ligneNom}</p>}
                        </div>
                        <span className="flex items-center gap-1 text-sm font-black text-orange-300">
                          <Timer size={14} />
                          {record.dureeMinutes == null ? "En cours" : formatMinutes(record.dureeMinutes)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </section>
    </main>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-white/10 bg-slate-900 p-5 shadow-sm ${className}`}>
      {children}
    </section>
  );
}

function formatDuration(startIso: string | null) {
  if (!startIso) return "";
  const diff = Math.max(0, Date.now() - new Date(startIso).getTime());
  return formatMinutes(Math.floor(diff / 60000));
}

function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hours > 0 ? `${hours}h ${String(mins).padStart(2, "0")}min` : `${mins}min`;
}

function formatTime(iso: string | null) {
  if (!iso) return "-";
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}
