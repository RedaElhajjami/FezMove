"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import UserHeader from "../components/UserHeader";
import PushToggle from "../components/PushToggle";
import AccountSettings from "@/app/components/AccountSettings";

export default function UserSettingsPage() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <UserHeader onLogout={handleLogout} />
      <section className="mx-auto max-w-3xl px-4 py-8 space-y-4">
        <Link
          href="/user"
          className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft size={16} />
          Retour
        </Link>
        <h1 className="text-2xl font-bold text-[#062350]">Parametres du compte</h1>
        <AccountSettings pushToggle={<PushToggle />} />
      </section>
    </main>
  );
}
