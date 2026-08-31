import type { DashboardActivity } from "./dashboardData";

type RecentActivityProps = {
  activities: DashboardActivity[];
};

const statusClasses: Record<DashboardActivity["status"], string> = {
  success: "bg-green-500",
  warning: "bg-orange-500",
  info: "bg-blue-500",
};

export default function RecentActivity({ activities }: RecentActivityProps) {
  return (
    <section className="bg-white rounded-lg shadow-sm p-4 md:p-6 border border-slate-200 border-l-4 border-l-[#FB923C]">
      <h2 className="text-xl md:text-2xl font-bold mb-4 text-[#062350]">Activite recente</h2>

      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
        {activities.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune activite recente.</p>
        ) : activities.map((activity) => (
          <article key={activity.id} className="pb-3 border-b border-gray-200 last:border-b-0">
            <div className="flex items-start gap-3">
              <span className={`w-2 h-2 rounded-full mt-2 shrink-0 ${statusClasses[activity.status]}`} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-[#062350]">{activity.type}</p>
                <p className="text-xs text-gray-600 line-clamp-2">{activity.description}</p>
                <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
