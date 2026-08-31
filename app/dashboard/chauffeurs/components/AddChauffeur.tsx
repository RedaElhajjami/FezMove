"use client";

import { Save } from "lucide-react";

export default function AddChauffeur() {
  return (
    <section className="rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white p-5 md:p-6 shadow-sm">
      <h2 className="text-xl font-bold text-[#062350] mb-4">Nouveau chauffeur</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <input
          type="text"
          placeholder="Numero de permis"
          className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
        />
        <input
          type="text"
          placeholder="Utilisateur associe"
          className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
        />
        <input
          type="text"
          placeholder="Bus affecte"
          className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
        />
      </div>

      <button className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#062350] px-5 py-3 font-bold text-white">
        <Save size={18} />
        Enregistrer le chauffeur
      </button>
    </section>
  );
}
