import Link from "next/link";
import type { QuickAction } from "./dashboardData";

type QuickActionsProps = {
  actions: QuickAction[];
};

const toneClasses: Record<QuickAction["tone"], string> = {
  blue: "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100",
  orange: "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100",
  green: "border-green-200 bg-green-50 text-green-700 hover:bg-green-100",
  red: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
};

export default function QuickActions({ actions }: QuickActionsProps) {
  return (
    <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {actions.map((action) => {
        const Icon = action.icon;

        return (
          <Link
            key={action.title}
            href={action.href}
            className={`${toneClasses[action.tone]} border rounded-lg p-4 shadow-sm transition hover:shadow-md`}
          >
            <Icon size={28} className="mb-3" />
            <p className="font-semibold">{action.title}</p>
            <p className="text-xs opacity-80 mt-1">{action.description}</p>
          </Link>
        );
      })}
    </section>
  );
}
