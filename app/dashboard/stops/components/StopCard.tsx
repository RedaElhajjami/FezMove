"use client";

import { AlertCircle, CheckCircle, Edit2, Navigation, Trash2 } from "lucide-react";
import type { Arret } from "@/types/arret";

type StopCardProps = {
  arret: Arret;
  onEdit: (arret: Arret) => void;
  onDelete: (id: number) => void;
};

export default function StopCard({ arret, onEdit, onDelete }: StopCardProps) {
  const lignesCount = arret.lignes?.length ?? 0;

  return (
    <article className="rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-primary">{arret.nom}</h2>
          {arret.adresse && (
            <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
              <Navigation size={18} />
              {arret.adresse}
            </p>
          )}
        </div>

        <span
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-white ${
            lignesCount > 0 ? "bg-green-500" : "bg-slate-400"
          }`}
        >
          {lignesCount > 0 ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {lignesCount > 0 ? `${lignesCount} ligne${lignesCount > 1 ? "s" : ""}` : "Sans ligne"}
        </span>
      </div>

      <div className="my-5 grid grid-cols-2 md:grid-cols-3 gap-4 rounded-lg bg-slate-50 p-4">
        <Coord label="Latitude" value={arret.latitude.toFixed(5)} />
        <Coord label="Longitude" value={arret.longitude.toFixed(5)} />
        <Coord label="ID" value={`#${arret.id}`} muted />
      </div>

      {arret.lignes && arret.lignes.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          {arret.lignes.map((ligneArret) => (
            <span
              key={ligneArret.id}
              className="rounded-full px-3 py-1 text-xs font-bold text-white"
              style={{ backgroundColor: ligneArret.ligne?.couleur ?? "#062350" }}
            >
              {ligneArret.ligne?.numero ?? `Ligne ${ligneArret.ligneId}`}
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-3">
        <button
          onClick={() => onEdit(arret)}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 font-bold text-white"
        >
          <Edit2 size={18} />
          Modifier
        </button>
        <button
          onClick={() => onDelete(arret.id)}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-red-500 px-4 py-2 font-bold text-red-500 hover:bg-red-50"
        >
          <Trash2 size={18} />
          Supprimer
        </button>
      </div>
    </article>
  );
}

function Coord({ label, value, muted = false }: { label: string; value: string; muted?: boolean }) {
  return (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`font-mono text-sm font-bold ${muted ? "text-slate-400" : "text-primary"}`}>
        {value}
      </p>
    </div>
  );
}
