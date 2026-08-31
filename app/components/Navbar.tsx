"use client";

import { useEffect, useState } from "react";
import { Menu, X, BarChart3 } from "lucide-react";
import { User } from "@/types/user";
import Link from "next/link";
import Image from "next/image";
import NotificationBell from "./NotificationBell";

interface NavbarProps {
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
}

export default function Navbar({ onToggleSidebar, sidebarOpen }: NavbarProps) {
  const [user, setUser] = useState<User>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/user");
        const data = await res.json();
        setUser(data.user);
      } catch {
        setUser(undefined);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  const avatarLetter = user?.nom?.[0]?.toUpperCase() || "U";

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-linear-to-r from-blue-50 to-blue-100 border-b border-blue-200 shadow-sm">
      <div className="flex h-16 items-center justify-between gap-3 px-3 sm:px-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleSidebar}
            className="flex items-center justify-center rounded-lg p-2 transition-colors duration-200 hover:bg-blue-200"
            aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          >
            {sidebarOpen ? (
              <X className="h-5 w-5 text-blue-700" />
            ) : (
              <Menu className="h-5 w-5 text-blue-700" />
            )}
          </button>

          <Link href="/" className="flex items-center gap-2 min-w-0">
            <Image
              src="/logo1.png"
              alt="FezMove"
              width={40}
              height={40}
              className="rounded-2xl"
            />
            <span className="hidden text-xl font-bold text-primary sm:inline">
              FezMove
            </span>
          </Link>
        </div>

        <div className="hidden flex-1 justify-center px-4 lg:flex">
          <input
            type="text"
            placeholder="Search..."
            className="w-full max-w-md rounded-lg border border-blue-200 bg-white px-4 py-2 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <button
            className="hidden items-center justify-center rounded-lg p-2 transition-colors duration-200 hover:bg-blue-200 sm:flex"
            aria-label="Analytics"
          >
            <BarChart3 className="h-5 w-5 text-blue-700" />
          </button>

          <NotificationBell href="/dashboard/notifications" tone="onLight" />

          {loading ? (
            <span className="hidden text-sm text-gray-500 sm:inline">
              Loading...
            </span>
          ) : user ? (
            <div className="flex items-center gap-2 sm:border-l sm:border-blue-200 sm:pl-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-br from-blue-400 to-blue-600">
                <span className="text-sm font-semibold text-white">
                  {avatarLetter}
                </span>
              </div>

              <span className="hidden max-w-40 truncate text-sm font-semibold text-primary md:inline">
                {user.nom} {user.prenom}
              </span>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login" className="px-3 py-2 text-sm font-semibold text-gray-700">
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#FB923C] px-3 py-2 text-sm font-semibold text-white"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}