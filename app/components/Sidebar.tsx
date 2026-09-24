"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Home,
  Users,
  Settings,
  LogOut,
  ChevronDown,
  FileText,
  BotIcon,
  BusFront,
  MapPin,
  Clock,
  Activity,
  CircleUser,
  LogIn,
  Bell,
  type LucideIcon,
} from "lucide-react";
import { User } from "@/types/user";

interface SidebarProps {
  isOpen: boolean;
}

type MenuItem = {
  icon: LucideIcon;
  label: string;
  href: string;
  badge: string | null;
  submenu?: { label: string; href: string }[];
};

export default function Sidebar({ isOpen }: SidebarProps) {
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);
  const [logout, setLogout] = useState(false);
  const [user, setUser] = useState<User>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/user');
        const data = await res.json();
        setUser(data.user);
      } catch (err) {
        setUser(undefined);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);
  const handleLogout = async () => {
    setLogout(true);
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          "Content-Type": 'application/json',
        },

      })
      if (response.ok) {
        // Rechargement complet (et non router.push) : garantit que la page
        // d'accueil est redemandee avec le cookie fraichement supprime, sans
        // tomber sur une version mise en cache par Next.js d'avant la
        // deconnexion (meme raison que pour la page de connexion).
        window.location.href = "/";
      } else {
        console.error('Logout failed');
      }
    } catch (error) {
      console.error("Error during logout", error)
    } finally {
      setLogout(false);
    }
  }
  const menuItems: MenuItem[] = [
    {
      icon: Home,
      label: "Dashboard",
      href: "/dashboard",
      badge: null,
    },
    {
      icon: Bell,
      label: "Notifications",
      href: "/dashboard/notifications",
      badge: null,
    },
    {
      icon: Users,
      label: "Utilisateurs",
      href: "/dashboard/users",
      badge: null,
    },
    {
      icon: BusFront,
      label: "Bus Lines",
      href: "/dashboard/lines",
      badge: null,
    },
    {
      icon: MapPin,
      label: "Bus Stops",
      href: "/dashboard/stops",
      badge: null,
    },
    {
      icon: Activity,
      label: "Bus Fleet",
      href: "/dashboard/buses",
      badge: "12",
    },
    {
      icon: Clock,
      label: "Schedules",
      href: "/dashboard/schedules",
      badge: null,
    },
    {
      icon: CircleUser,
      label: "Drivers",
      href: "/dashboard/chauffeurs",
      badge: "5",
    },
    {
      icon: BotIcon,
      label: "AI Chatbot",
      href: "/dashboard/chatbot",
      badge: null,
    },
    {
      icon: FileText,
      label: "Rapport",
      href: "/dashboard/reports",
      badge: null,
    },
  ];

  const toggleSubmenu = (label: string) => {
    setExpandedMenu(expandedMenu === label ? null : label);
  };

  return (
    <aside
      className={`fixed left-0 top-16 h-[calc(100vh-64px)] bg-linear-to-b from-blue-50 to-blue-100 border-r border-blue-200 transition-all duration-300 z-30 overflow-y-auto ${isOpen ? "w-64" : "w-14"
        }`}
    >
      <div className="p-2 md:p-4 space-y-2">
        {/* Menu items */}
        {menuItems.map((item) => {
          const IconComponent = item.icon;
          const hasSubmenu = item.submenu && item.submenu.length > 0;
          const isExpanded = expandedMenu === item.label;
          const isExternal = item.href === "#";

          return (
            <div key={item.label}>
              {isExternal ? (
                <button
                  onClick={() => hasSubmenu && toggleSubmenu(item.label)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isOpen
                    ? "justify-between"
                    : "justify-center"
                    } hover:bg-blue-200 text-blue-700 font-medium group`}
                  title={!isOpen ? item.label : ""}
                >
                  <div className="flex items-center gap-3 flex-1">
                    <IconComponent className="w-5 h-5 shrink-0 group-hover:text-blue-900 transition-colors" />
                    {isOpen && <span>{item.label}</span>}
                  </div>
                  {isOpen && (
                    <div className="flex items-center gap-2">
                      {item.badge && (
                        <span className="px-2 py-1 bg-red-500 text-white text-xs font-bold rounded-full">
                          {item.badge}
                        </span>
                      )}
                      {hasSubmenu && (
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""
                            }`}
                        />
                      )}
                    </div>
                  )}
                </button>
              ) : (
                <Link
                  href={item.href}
                  onClick={() => hasSubmenu && toggleSubmenu(item.label)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isOpen
                    ? "justify-between"
                    : "justify-center"
                    } hover:bg-blue-200 text-blue-700 font-medium group inline-flex`}
                  title={!isOpen ? item.label : ""}
                >
                  <div className="flex items-center gap-3 flex-1">
                    <IconComponent className="w-5 h-5 flex-shrink-0 group-hover:text-blue-900 transition-colors" />
                    {isOpen && <span>{item.label}</span>}
                  </div>
                  {isOpen && (
                    <div className="flex items-center gap-2">
                      {item.badge && (
                        <span className="px-2 py-1 bg-red-500 text-white text-xs font-bold rounded-full">
                          {item.badge}
                        </span>
                      )}
                      {hasSubmenu && (
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""
                            }`}
                        />
                      )}
                    </div>
                  )}
                </Link>
              )}

              {/* Submenu */}
              {hasSubmenu && isOpen && isExpanded && (
                <div className="ml-4 mt-1 space-y-1 border-l-2 border-blue-300">
                  {item.submenu!.map((subitem) => (
                    <a
                      key={subitem.label}
                      href={subitem.href}
                      className="block px-4 py-2 text-blue-600 hover:bg-blue-200 rounded transition-colors duration-200 text-sm font-medium"
                    >
                      {subitem.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Divider */}
      {isOpen && (
        <div className="my-4 border-t border-blue-200"></div>
      )}

      {/* Bottom section */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-blue-200 bg-linear-to-t from-blue-50 to-transparent space-y-2">
        <Link
          href="/dashboard/settings"
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isOpen
            ? "justify-start"
            : "justify-center"
            } hover:bg-blue-200 text-blue-700 font-medium group`}
          title={!isOpen ? "Parametres" : ""}
        >
          <Settings className="w-5 h-5 shrink-0 group-hover:text-blue-900 transition-colors" />
          {isOpen && <span>Parametres</span>}
        </Link>

        {loading ? (
          <p className="text-gray-500 text-sm">Loading...</p>
        ) : user ? (
          <>

            <button
              onClick={handleLogout}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isOpen
                ? "justify-start"
                : "justify-center"
                } hover:bg-red-100 text-red-600 font-medium group`}
              title={!isOpen ? "Logout" : ""}
            >
              <LogOut className="w-5 h-5 shrink-0 group-hover:text-red-700 transition-colors" />
              {isOpen && <span>Logout</span>}
            </button>
          </>
        ) : (
          <>
            <span className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isOpen
              ? "justify-start"
              : "justify-center"
              } hover:bg-blue-100 text-blue-600 font-medium group`}
              title={!isOpen ? "Login" : ""}>
              <LogIn className="w-5 h-5 shrink-0 group-hover:text-blue-700 transition-colors" />
              {isOpen && <span>Login</span>}

            </span>
          </>
        )}
        {/* <button
          onClick={handleLogout}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isOpen
              ? "justify-start"
              : "justify-center"
            } hover:bg-red-100 text-red-600 font-medium group`}
          title={!isOpen ? "Logout" : ""}
        >
          <LogOut className="w-5 h-5 shrink-0 group-hover:text-red-700 transition-colors" />
          {isOpen && <span>Logout</span>}
        </button> */}
      </div>
    </aside>
  );
}
