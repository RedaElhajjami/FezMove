"use client";

import Link from "next/link";
import { LogOut, Search, Settings } from "lucide-react";
import NotificationBell from "@/app/components/NotificationBell";

const BLEU = "#062350";
const ORANGE = "#FB923C";

type Props = {
  onLogout: () => void;
};

export default function UserHeader({ onLogout }: Props) {
  return (
    <header className="sticky top-0 z-40 text-white shadow-sm" style={{ backgroundColor: BLEU }}>
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link href="/user" className="text-2xl font-bold">
          Fez<span style={{ color: ORANGE }}>Move</span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/user/search"
            className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-lg font-semibold"
            style={{ backgroundColor: ORANGE }}
          >
            <Search size={17} />
            Explorer les trajets
          </Link>
          <NotificationBell href="/user/notifications" tone="onDark" />
          <Link href="/user/settings" className="p-2 rounded-lg hover:bg-white/10" aria-label="Parametres">
            <Settings size={20} />
          </Link>
          <button
            onClick={onLogout}
            className="p-2 rounded-lg hover:bg-white/10"
            aria-label="Déconnexion"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}