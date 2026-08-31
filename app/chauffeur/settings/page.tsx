"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogOut } from "lucide-react";
import AccountSettings from "@/app/components/AccountSettings";
import PushToggle from "@/app/user/components/PushToggle";

export default function ChauffeurSettingsPage() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-orange-400">Espace chauffeur</p>
            <h1 className="text-2xl font-black">Parametres</h1>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10"
          >
            <LogOut size={17} />
            Deconnexion
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-4 py-6 space-y-4">
        <Link
          href="/chauffeur"
          className="inline-flex items-center gap-1 text-sm font-semibold text-slate-400 hover:text-slate-200"
        >
          <ArrowLeft size={16} />
          Retour au tableau de bord
        </Link>
        <AccountSettings pushToggle={<PushToggle />} />
      </section>
    </main>
  );
}
