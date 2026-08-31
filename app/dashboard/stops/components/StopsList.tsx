"use client";

import type { Arret } from "@/types/arret";
import StopCard from "./StopCard";

type StopsListProps = {
  arrets: Arret[];
  onEdit: (arret: Arret) => void;
  onDelete: (id: number) => void;
};

export default function StopsList({ arrets, onEdit, onDelete }: StopsListProps) {
  if (arrets.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white py-16 text-center text-slate-500 shadow-sm">
        <p className="text-lg font-semibold">Aucun arret trouve.</p>
        <p className="mt-1 text-sm">Ajoutez un arret pour commencer.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {arrets.map((arret) => (
        <StopCard key={arret.id} arret={arret} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </div>
  );
}
