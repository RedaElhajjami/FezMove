import {
  AlertCircle,
  Bus,
  Clock,
  Users,
  type LucideIcon,
} from "lucide-react";

export type DashboardStat = {
  title: string;
  value: string;
  trend: string;
  icon: LucideIcon;
  tone: "blue" | "orange" | "green" | "red";
};

export type DashboardActivity = {
  id: string | number;
  type: string;
  description: string;
  time: string;
  status: "success" | "warning" | "info";
};

export type QuickAction = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  tone: "blue" | "orange" | "green" | "red";
};

export const quickActions: QuickAction[] = [
  {
    title: "Gerer les lignes",
    description: "Modifier les trajets et les arrets",
    href: "/dashboard/lines",
    icon: Bus,
    tone: "blue",
  },
  {
    title: "Gerer les chauffeurs",
    description: "Voir et affecter les chauffeurs",
    href: "/dashboard/chauffeurs",
    icon: Users,
    tone: "green",
  },
  {
    title: "Suivre les bus",
    description: "Controler les statuts et la maintenance",
    href: "/dashboard/buses",
    icon: AlertCircle,
    tone: "red",
  },
  {
    title: "Consulter les horaires",
    description: "Verifier les departs et passages",
    href: "/dashboard/schedules",
    icon: Clock,
    tone: "orange",
  },
];
