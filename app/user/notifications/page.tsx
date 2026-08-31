"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import UserHeader from "../components/UserHeader";
import NotificationsView from "@/app/components/NotificationsView";
import PushToggle from "../components/PushToggle";

export default function UserNotificationsPage() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <UserHeader onLogout={handleLogout} />

      <section className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <div className="flex items-center justify-between">
          <Link
            href="/user"
            className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-700"
          >
            <ArrowLeft size={16} />
            Retour
          </Link>
          <PushToggle />
        </div>

        <NotificationsView />
      </section>
    </main>
  );
}
