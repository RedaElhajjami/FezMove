"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

type State = "unsupported" | "idle" | "subscribed" | "denied" | "loading";

function initialState(): State {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !VAPID_PUBLIC_KEY
  ) {
    return "unsupported";
  }
  if (Notification.permission === "denied") return "denied";
  return "loading";
}

export default function PushToggle() {
  const [state, setState] = useState<State>(initialState);

  useEffect(() => {
    if (state !== "loading") return;
    // navigator.serviceWorker.ready n'aboutit que si un service worker est
    // deja actif pour cette page. Au tout premier chargement, aucun ne l'est
    // encore (il n'est enregistre que dans subscribe(), au clic) : on restait
    // donc bloque indefiniment sur "loading". On l'enregistre ici d'abord
    // (idempotent : sans effet si deja enregistre) avant d'attendre "ready".
    let done = false;
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        done = true;
        setState(sub ? "subscribed" : "idle");
      })
      .catch(() => {
        done = true;
        setState("idle");
      });
    // Filet de securite : si rien n'a abouti apres 3 s (navigateur lent,
    // souci reseau...), on affiche quand meme le bouton plutot que de rester
    // bloque indefiniment sur "…".
    const timer = setTimeout(() => {
      if (!done) setState("idle");
    }, 3000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function subscribe() {
    setState("loading");
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "idle");
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY!),
      });

      const res = await fetch("/api/user/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });
      setState(res.ok ? "subscribed" : "idle");
    } catch (err) {
      console.error("[push] abonnement echoue", err);
      setState("idle");
    }
  }

  async function unsubscribe() {
    setState("loading");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/user/push", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setState("idle");
    } catch {
      setState("idle");
    }
  }

  if (state === "unsupported") {
    return (
      <p className="flex items-center gap-1.5 text-xs text-slate-400">
        <BellOff size={13} />
        Notifications push non disponibles ici
      </p>
    );
  }

  if (state === "denied") {
    return (
      <p className="flex items-center gap-1.5 text-xs text-slate-400">
        <BellOff size={13} />
        Notifications bloquees par le navigateur
      </p>
    );
  }

  if (state === "subscribed") {
    return (
      <button
        onClick={unsubscribe}
        className="flex items-center gap-1.5 text-xs font-semibold text-green-600 hover:text-green-700"
      >
        <BellRing size={13} />
        Notifications activees
      </button>
    );
  }

  return (
    <button
      onClick={subscribe}
      disabled={state === "loading"}
      className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 disabled:opacity-50"
    >
      <Bell size={13} />
      {state === "loading" ? "…" : "Activer les notifications"}
    </button>
  );
}
