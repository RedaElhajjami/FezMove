"use client";

import { useCallback, useRef, useState } from "react";
import Map, { Marker, NavigationControl, Popup } from "react-map-gl/maplibre";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Crosshair, Search, X } from "lucide-react";

type MapPickerModalProps = {
  initial: { lat: number; lon: number };
  onConfirm: (lat: number, lon: number, address: string) => void;
  onClose: () => void;
};

type GeocodeResult = {
  lat: string;
  lon: string;
  display_name: string;
};

async function geocodeSearch(query: string): Promise<GeocodeResult[]> {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&viewbox=-5.15,34.00,-4.90,34.12&bounded=1&countrycodes=ma`;
  const res = await fetch(url, { headers: { "Accept-Language": "fr" } });
  return res.json();
}

async function reverseGeocode(lat: number, lon: number): Promise<string> {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`;
  const res = await fetch(url, { headers: { "Accept-Language": "fr" } });
  const data = await res.json();
  return data.display_name ?? `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}

export default function MapPickerModal({ initial, onConfirm, onClose }: MapPickerModalProps) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [pin, setPin] = useState<{ lat: number; lon: number } | null>(
    initial.lat !== 0 ? { lat: initial.lat, lon: initial.lon } : null
  );
  const [address, setAddress] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);

  const initialViewState = {
    latitude: initial.lat !== 0 ? initial.lat : 34.0245,
    longitude: initial.lon !== 0 ? initial.lon : -5.0033,
    zoom: 13,
  };

  const handleMapClick = useCallback(async (event: maplibregl.MapMouseEvent) => {
    const { lat, lng } = event.lngLat;
    setPin({ lat, lon: lng });
    setAddress(await reverseGeocode(lat, lng));
  }, []);

  async function handleSearch() {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      setSearchResults(await geocodeSearch(searchQuery));
    } finally {
      setSearching(false);
    }
  }

  function handleSelectResult(result: GeocodeResult) {
    const lat = parseFloat(result.lat);
    const lon = parseFloat(result.lon);
    setPin({ lat, lon });
    setAddress(result.display_name);
    setSearchResults([]);
    setSearchQuery("");
    mapRef.current?.flyTo({ center: [lon, lat], zoom: 16, duration: 800 });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b bg-[#062350] px-6 py-4">
          <div className="flex items-center gap-3 text-white">
            <Crosshair size={22} className="text-[#FB923C]" />
            <span className="text-lg font-bold">Choisir l'emplacement sur la carte</span>
          </div>
          <button onClick={onClose} className="text-white/70 transition hover:text-white">
            <X size={22} />
          </button>
        </div>

        <div className="relative px-4 pb-2 pt-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Rechercher un lieu a Fes..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && handleSearch()}
                className="w-full rounded-lg border-2 border-orange-200 py-2.5 pl-10 pr-4 text-sm text-black outline-none focus:border-[#FB923C]"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={searching}
              className="rounded-lg bg-[#062350] px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {searching ? "..." : "Chercher"}
            </button>
          </div>

          {searchResults.length > 0 && (
            <div className="absolute left-4 right-4 top-full z-10 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
              {searchResults.map((result) => (
                <button
                  key={`${result.lat}-${result.lon}`}
                  onClick={() => handleSelectResult(result)}
                  className="w-full border-b px-4 py-3 text-left text-sm transition last:border-b-0 hover:bg-blue-50"
                >
                  <span className="line-clamp-1 font-medium text-slate-800">{result.display_name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <p className="px-4 pb-2 text-xs text-slate-400">
          Cliquez sur la carte pour placer l'arret, ou utilisez la recherche ci-dessus.
        </p>

        <div className="relative h-[400px] min-h-[400px]">
          <Map
            initialViewState={initialViewState}
            onLoad={(event) => {
              mapRef.current = event.target;
            }}
            mapLib={maplibregl}
            mapStyle="https://tiles.openfreemap.org/styles/liberty"
            style={{ width: "100%", height: "100%" }}
            onClick={handleMapClick}
            cursor="crosshair"
            attributionControl={false}
          >
            <NavigationControl position="top-right" />
            {pin && (
              <>
                <Marker longitude={pin.lon} latitude={pin.lat}>
                  <div className="flex -translate-y-full flex-col items-center">
                    <div className="h-10 w-10 rounded-[50%_50%_50%_0] -rotate-45 border-2 border-white bg-[#FB923C] shadow-xl" />
                    <div className="mt-0.5 h-2 w-2 rounded-full bg-[#FB923C]" />
                  </div>
                </Marker>
                {address && (
                  <Popup longitude={pin.lon} latitude={pin.lat} closeButton={false} offset={20}>
                    <p className="max-w-[200px] text-xs leading-relaxed text-slate-700">{address}</p>
                  </Popup>
                )}
              </>
            )}
          </Map>
        </div>

        <div className="flex items-center gap-4 border-t bg-slate-50 px-6 py-4">
          <div className="flex-1 truncate text-sm text-slate-600">
            {pin ? (
              <span>
                <span className="font-bold text-[#062350]">
                  {pin.lat.toFixed(5)}, {pin.lon.toFixed(5)}
                </span>
                {address && (
                  <span className="ml-2 hidden truncate text-slate-400 sm:inline">
                    - {address.split(",").slice(0, 2).join(",")}
                  </span>
                )}
              </span>
            ) : (
              <span className="italic text-slate-400">Aucun point selectionne</span>
            )}
          </div>
          <button onClick={onClose} className="rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold text-black transition hover:bg-slate-100">
            Annuler
          </button>
          <button
            onClick={() => pin && onConfirm(pin.lat, pin.lon, address)}
            disabled={!pin}
            className="rounded-lg bg-[#062350] px-5 py-2 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Confirmer
          </button>
        </div>
      </div>
    </div>
  );
}
