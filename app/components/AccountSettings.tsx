"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, LogOut, Mail, User as UserIcon } from "lucide-react";

const BLEU = "#062350";
const ORANGE = "#FB923C";

type Me = { id: number; nom: string; prenom: string; email: string; role: string };

type Feedback = { type: "ok" | "err"; text: string } | null;

export default function AccountSettings({ pushToggle }: { pushToggle?: React.ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  // profil
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<Feedback>(null);

  // mot de passe
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<Feedback>(null);

  useEffect(() => {
    fetch("/api/user")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setMe(d.user);
          setNom(d.user.nom);
          setPrenom(d.user.prenom);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    if (!nom.trim() || !prenom.trim()) {
      setProfileMsg({ type: "err", text: "Nom et prenom obligatoires." });
      return;
    }
    setSavingProfile(true);
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom, prenom }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg({ type: "err", text: data.error || "Echec de la mise a jour." });
      } else {
        setMe(data.user);
        setProfileMsg({ type: "ok", text: "Profil mis a jour." });
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdMsg(null);
    if (next.length < 6) {
      setPwdMsg({ type: "err", text: "Le nouveau mot de passe doit faire au moins 6 caracteres." });
      return;
    }
    if (next !== confirm) {
      setPwdMsg({ type: "err", text: "La confirmation ne correspond pas." });
      return;
    }
    setSavingPwd(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwdMsg({ type: "err", text: data.error || "Echec du changement." });
      } else {
        setPwdMsg({ type: "ok", text: "Mot de passe mis a jour." });
        setCurrent("");
        setNext("");
        setConfirm("");
      }
    } finally {
      setSavingPwd(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  if (loading) {
    return <p className="text-slate-500">Chargement…</p>;
  }

  return (
    <div className="space-y-6">
      {/* ── Profil ─────────────────────────────────────────── */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold" style={{ color: BLEU }}>
          <UserIcon size={18} />
          Profil
        </h2>

        <form onSubmit={saveProfile} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-semibold text-slate-600">
              Prenom
              <input
                value={prenom}
                onChange={(e) => setPrenom(e.target.value)}
                className="mt-1 w-full rounded-lg border-2 border-slate-200 px-3 py-2.5 text-slate-800 outline-none focus:border-[#FB923C]"
              />
            </label>
            <label className="text-sm font-semibold text-slate-600">
              Nom
              <input
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                className="mt-1 w-full rounded-lg border-2 border-slate-200 px-3 py-2.5 text-slate-800 outline-none focus:border-[#FB923C]"
              />
            </label>
          </div>

          <label className="block text-sm font-semibold text-slate-600">
            Email
            <div className="mt-1 flex items-center gap-2 rounded-lg border-2 border-slate-100 bg-slate-50 px-3 py-2.5 text-slate-500">
              <Mail size={15} />
              {me?.email}
              <span className="ml-auto rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase">
                {me?.role}
              </span>
            </div>
          </label>

          {profileMsg && (
            <p className={`text-sm ${profileMsg.type === "ok" ? "text-green-600" : "text-red-600"}`}>
              {profileMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 font-bold text-white disabled:opacity-50"
            style={{ backgroundColor: BLEU }}
          >
            {savingProfile && <Loader2 size={16} className="animate-spin" />}
            Enregistrer
          </button>
        </form>
      </section>

      {/* ── Mot de passe ───────────────────────────────────── */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold" style={{ color: BLEU }}>
          <KeyRound size={18} />
          Mot de passe
        </h2>

        <form onSubmit={savePassword} className="space-y-4">
          <label className="block text-sm font-semibold text-slate-600">
            Mot de passe actuel
            <input
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
              className="mt-1 w-full rounded-lg border-2 border-slate-200 px-3 py-2.5 text-slate-800 outline-none focus:border-[#FB923C]"
            />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-semibold text-slate-600">
              Nouveau mot de passe
              <input
                type="password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                autoComplete="new-password"
                className="mt-1 w-full rounded-lg border-2 border-slate-200 px-3 py-2.5 text-slate-800 outline-none focus:border-[#FB923C]"
              />
            </label>
            <label className="text-sm font-semibold text-slate-600">
              Confirmer
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                className="mt-1 w-full rounded-lg border-2 border-slate-200 px-3 py-2.5 text-slate-800 outline-none focus:border-[#FB923C]"
              />
            </label>
          </div>

          {pwdMsg && (
            <p className={`text-sm ${pwdMsg.type === "ok" ? "text-green-600" : "text-red-600"}`}>
              {pwdMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={savingPwd}
            className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 font-bold text-white disabled:opacity-50"
            style={{ backgroundColor: BLEU }}
          >
            {savingPwd && <Loader2 size={16} className="animate-spin" />}
            Changer le mot de passe
          </button>
        </form>
      </section>

      {/* ── Notifications + session ────────────────────────── */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold" style={{ color: BLEU }}>
          Notifications &amp; session
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {pushToggle ?? <span className="text-sm text-slate-400">Notifications push non disponibles ici.</span>}
          <button
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-lg border-2 border-red-500 px-4 py-2 text-sm font-bold text-red-500 hover:bg-red-50"
          >
            <LogOut size={16} />
            Se deconnecter
          </button>
        </div>
      </section>
    </div>
  );
}
