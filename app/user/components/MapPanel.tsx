import { ArrowRight, Bus, Clock, MapPin, X } from "lucide-react";
import MapView from "@/app/components/MapView";
import Badge from "./Badge";
import type { AvailableTrajet, MappedStop } from "@/types/user";

const BLEU = "#062350";
const ORANGE = "#FB923C";

type Props = {
  trajet: AvailableTrajet;
  stops: MappedStop[];
  onClose: () => void;
};

export default function MapPanel({ trajet, stops, onClose }: Props) {
  return (
    <section
      className="bg-white border rounded-xl shadow-sm overflow-hidden"
      style={{ borderColor: BLEU }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-4"
        style={{ backgroundColor: BLEU }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
            style={{ backgroundColor: ORANGE }}
          >
            {trajet.ligne.numero}
          </div>
          <div>
            <p className="font-bold text-white text-sm">{trajet.ligne.nom}</p>
            <div className="flex items-center gap-1.5 text-blue-200 text-xs mt-0.5">
              <span>{trajet.depart}</span>
              <ArrowRight size={12} />
              <span>{trajet.destination}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-wrap gap-2">
            <Badge icon={Clock} text={`${trajet.firstTime} – ${trajet.lastTime}`} dark />
            <Badge icon={MapPin} text={`${trajet.stops.length} arrets`} dark />
            <Badge icon={Bus} text={`${trajet.busCount} bus`} dark />
          </div>
          <button
            onClick={onClose}
            className="text-blue-200 hover:text-white transition p-1 rounded"
            aria-label="Fermer la carte"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Map + stop list grid */}
      <div className="grid md:grid-cols-3">
        {/* Map */}
        <div className="md:col-span-2 h-80 md:h-96 bg-slate-100">
          <MapView routeStops={stops} routeColor={BLEU} />
        </div>

        {/* Stop list */}
        <div className="border-t md:border-t-0 md:border-l border-slate-200 flex flex-col">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2">
            <MapPin size={15} style={{ color: ORANGE }} />
            <span className="font-semibold text-sm" style={{ color: BLEU }}>
              Arrêts de la ligne
            </span>
          </div>

          <div className="overflow-y-auto flex-1 max-h-80 md:max-h-88">
            <div className="relative pl-5 pr-3 py-3 space-y-2">
              {/* Vertical line */}
              <div
                className="absolute left-4.5 top-4 bottom-4 w-px"
                style={{ backgroundColor: BLEU, opacity: 0.15 }}
              />

              {trajet.stops.map((stop, index) => (
                <div key={stop.id} className="relative flex items-start gap-3">
                  <div
                    className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold z-10 mt-0.5"
                    style={{
                      backgroundColor:
                        index === 0 || index === trajet.stops.length - 1
                          ? BLEU
                          : ORANGE,
                    }}
                  >
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0 border border-slate-100 rounded-lg px-3 py-2 bg-white">
                    <p className="font-semibold text-xs text-slate-800 truncate">
                      {stop.arret.nom}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{stop.heurePassage}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}