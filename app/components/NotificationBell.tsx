"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";

type Props = {
  href: string;
  /** "onDark" = icone claire (header bleu/sombre) ; "onLight" = icone foncee. */
  tone?: "onDark" | "onLight";
};

export default function NotificationBell({ href, tone = "onDark" }: Props) {
  const [count, setCount] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    let active = true;

    const fetchCount = async () => {
      try {
        const res = await fetch("/api/user/notifications");
        if (!res.ok) return;
        const data = await res.json();
        if (active) setCount(data.nonLues ?? 0);
      } catch {
        /* ignore */
      }
    };

    fetchCount();
    const interval = window.setInterval(fetchCount, 60000);
    const onFocus = () => fetchCount();
    window.addEventListener("focus", onFocus);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
    // relance quand on change de page (ex. retour depuis la page notifications)
  }, [pathname]);

  const iconColor = tone === "onDark" ? "text-white" : "text-blue-700";
  const hover = tone === "onDark" ? "hover:bg-white/10" : "hover:bg-blue-200";

  return (
    <Link
      href={href}
      className={`relative flex items-center justify-center rounded-lg p-2 transition-colors ${hover}`}
      aria-label={`Notifications${count > 0 ? ` (${count} non lues)` : ""}`}
    >
      <Bell size={20} className={iconColor} />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
