"use client";

import { useEffect, useState } from "react";
import MapView from "../MapView";

export default function AdminMapView() {
  const [running, setRunning] = useState(true);
  const [pending, setPending] = useState(false);

  // La simulation tourne desormais en continu cote serveur (server.ts) et
  // pousse les positions via Socket.io. Ce bouton ne fait plus que basculer
  // un flag partage cote serveur (pause/reprise), au lieu de re-declencher
  // un fetch toutes les 2s.
  useEffect(() => {
    fetch("/api/simulate/toggle")
      .then((res) => res.json())
      .then((data) => setRunning(Boolean(data.running)))
      .catch(() => {});
  }, []);

  const toggle = async () => {
    setPending(true);
    try {
      const res = await fetch("/api/simulate/toggle", { method: "POST" });
      const data = await res.json();
      setRunning(Boolean(data.running));
    } catch {
      // ignore, l'utilisateur peut reessayer
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="w-full h-full relative">

      {/* Admin Control Panel */}
      <div className="absolute top-3 right-3 z-10 flex gap-2">
        <button
          onClick={toggle}
          disabled={pending}
          className={`px-3 py-1 rounded shadow text-sm text-white disabled:opacity-60 ${
            running ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"
          }`}
        >
          {running ? "Stop Live" : "Start Live"}
        </button>
      </div>

      {/* Map */}
      <MapView />
    </div>
  );
}