import { Bus, Clock, MapPin } from "lucide-react";
import Badge from "./Badge";
import type { AvailableTrajet } from "@/types/user";

const BLEU = "#062350";
const ORANGE = "#FB923C";

type Props = {
  trajet: AvailableTrajet;
  isSelected: boolean;
  onSelect: () => void;
};

export default function TrajetCard({ trajet, isSelected, onSelect }: Props) {
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left border rounded-lg p-4 transition ${
        isSelected
          ? "border-blue-400 bg-blue-50 ring-2 ring-blue-200"
          : "border-slate-200 hover:border-blue-300 hover:bg-blue-50/30"
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-11 h-11 rounded-lg flex items-center justify-center text-white font-bold shrink-0"
          style={{ backgroundColor: trajet.ligne.couleur || ORANGE }}
        >
          {trajet.ligne.numero}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div>
              <p className="font-bold text-slate-800">{trajet.ligne.nom}</p>
              <p className="text-sm text-slate-500">
                {trajet.depart} → {trajet.destination}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge icon={Clock} text={`${trajet.firstTime} – ${trajet.lastTime}`} />
              <Badge icon={MapPin} text={`${trajet.stops.length} arrets`} />
              <Badge icon={Bus} text={`${trajet.busCount} bus`} />
            </div>
          </div>
        </div>
        {isSelected && (
          <div
            className="shrink-0 text-xs font-semibold px-2 py-1 rounded-full text-white"
            style={{ backgroundColor: BLEU }}
          >
            Carte ouverte
          </div>
        )}
      </div>
    </button>
  );
}