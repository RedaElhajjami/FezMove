import { Activity } from "lucide-react";

export default function DashboardHero() {
  return (
    <section className="rounded-lg p-5 md:p-8 text-white shadow-sm bg-[#062350]">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-100">Tableau de bord FezMove</p>
          <h1 className="text-2xl md:text-4xl font-bold mt-1">Bonjour, Admin</h1>
          <p className="text-blue-100 mt-2">
            Suivez les lignes, les chauffeurs, les bus et les retards en temps reel.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-3 text-sm font-semibold">
          <Activity size={18} className="text-[#FB923C]" />
          Systeme operationnel
        </div>
      </div>
    </section>
  );
}
