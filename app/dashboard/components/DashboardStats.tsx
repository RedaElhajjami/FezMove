import type { DashboardStat } from "./dashboardData";

type DashboardStatsProps = {
  stats: DashboardStat[];
};

const toneClasses: Record<DashboardStat["tone"], string> = {
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  orange: "border-orange-200 bg-orange-50 text-orange-700",
  green: "border-green-200 bg-green-50 text-green-700",
  red: "border-red-200 bg-red-50 text-red-700",
};

export default function DashboardStats({ stats }: DashboardStatsProps) {
  return (
    <section
      className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${
        stats.length >= 5 ? "xl:grid-cols-5" : "xl:grid-cols-4"
      }`}
    >
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <article
            key={stat.title}
            className={`${toneClasses[stat.tone]} border rounded-lg p-5 shadow-sm transition hover:shadow-md`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold opacity-80">{stat.title}</p>
                <p className="text-3xl font-bold mt-2">{stat.value}</p>
              </div>
              <Icon className="w-10 h-10 opacity-30" />
            </div>
            <p className="text-xs font-medium opacity-70 mt-4">{stat.trend}</p>
          </article>
        );
      })}
    </section>
  );
}
