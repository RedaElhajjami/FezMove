"use client";

import { useState } from "react";
import { Loader2, Map as MapIcon } from "lucide-react";
import type { Arret, CreateArretPayload, UpdateArretPayload } from "@/types/arret";
import MapPickerModal from "./MapPickerModal";
import { Ligne } from "@/types/user";

type StopFormProps = {
  arret?: Arret;
  lignes: Ligne[];
  onSuccess: (saved: Arret) => void;
  onCancel: () => void;
};
export default function StopForm({ arret, onSuccess, onCancel, lignes }: StopFormProps) {
  const isEdit = Boolean(arret);
  const [form, setForm] = useState<CreateArretPayload>({
    nom: arret?.nom ?? "",
    latitude: arret?.latitude ?? 0,
    longitude: arret?.longitude ?? 0,
    adresse: arret?.adresse ?? "",
  });
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasCoords = form.latitude !== 0 || form.longitude !== 0;

  function handleMapConfirm(lat: number, lon: number, address: string) {
    setForm((current) => ({
      ...current,
      latitude: lat,
      longitude: lon,
      adresse: address.split(",").slice(0, 3).join(",").trim(),
    }));
    setShowMapPicker(false);
  }

  async function handleSubmit() {
    setError(null);

    if (!form.nom.trim()) {
      setError("Le nom est obligatoire.");
      return;
    }

    if (!hasCoords) {
      setError("Veuillez choisir une position sur la carte.");
      return;
    }
        if (!isEdit) {
      if (!form.ligneId) {
        setError("Veuillez choisir une ligne.");
        return;
      }

      if (!form.ordre || form.ordre <= 0) {
        setError("L'ordre dans la ligne est obligatoire.");
        return;
      }

      if (!form.heurePassage || form.heurePassage.trim() === "") {
        setError("L'heure de passage est obligatoire.");
        return;
      }
    }
    setLoading(true);
    try {
      let res: Response;

      if (isEdit && arret) {
        const payload: UpdateArretPayload = {
          nom: form.nom,
          latitude: form.latitude,
          longitude: form.longitude,
          adresse: form.adresse || undefined,
        };

        res = await fetch(`/api/bus/arrets/${arret.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        const payload: CreateArretPayload = {
          nom: form.nom,
          latitude: form.latitude,
          longitude: form.longitude,
          adresse: form.adresse || undefined,
          ligneId: form.ligneId || undefined,      // ✅
          ordre: form.ordre ?? 0,                  // ✅
          heurePassage: form.heurePassage ?? "00:00", // ✅
        };

        res = await fetch("/api/bus/arrets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Erreur serveur");
      }

      const saved: Arret = await res.json();
      onSuccess(saved);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {showMapPicker && (
        <MapPickerModal
          initial={{ lat: form.latitude, lon: form.longitude }}
          onConfirm={handleMapConfirm}
          onClose={() => setShowMapPicker(false)}
        />
      )}

      <section className="rounded-lg border border-slate-200 border-l-4 border-l-[#FB923C] bg-white p-5 md:p-6 shadow-sm">
        <h2 className="text-xl font-bold text-primary mb-4">
          {isEdit ? "Modifier l'arret" : "Nouvel arret"}
        </h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Nom de l'arret"
            value={form.nom}
            onChange={(event) => setForm({ ...form, nom: event.target.value })}
            className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
          />

          <input
            type="text"
            placeholder="Adresse"
            value={form.adresse ?? ""}
            onChange={(event) => setForm({ ...form, adresse: event.target.value })}
            className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
          />

          <input
            type="number"
            placeholder="Latitude"
            value={form.latitude || ""}
            onChange={(event) => setForm({ ...form, latitude: Number(event.target.value) || 0 })}
            className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
            step="0.00001"
          />

          <input
            type="number"
            placeholder="Longitude"
            value={form.longitude || ""}
            onChange={(event) => setForm({ ...form, longitude: Number(event.target.value) || 0 })}
            className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black outline-none focus:border-[#FB923C]"
            step="0.00001"
          />
        </div>

        <div className="mt-4 flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => setShowMapPicker(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 font-bold text-white"
          >
            <MapIcon size={18} />
            {hasCoords ? "Modifier sur la carte" : "Choisir sur la carte"}
          </button>

          {hasCoords && (
            <p className="flex items-center text-sm font-medium text-green-600">
              Position : {form.latitude.toFixed(5)}, {form.longitude.toFixed(5)}
            </p>
          )}
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black"
            value={form.ligneId ?? ""}
            onChange={(e) => {
              const ligneId = Number(e.target.value);
              // Pre-remplit avec le prochain ordre libre sur cette ligne
              // (dernier ordre existant + 1), pour eviter deux arrets avec
              // le meme numero sur une meme ligne.
              const selected = lignes.find((l) => l.id === ligneId);
              const maxOrdre = (selected?.arrets ?? []).reduce(
                (max, la) => Math.max(max, la.ordre ?? 0),
                0
              );
              setForm({ ...form, ligneId, ordre: maxOrdre + 1 });
            }}
          >
            <option value="">Choisir une ligne</option>
            {lignes.map((l) => (
              <option key={l.id} value={l.id}>
                Ligne {l.numero} - {l.nom}
              </option>
            ))}
          </select>

          <input
            className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black"
            type="number"
            placeholder="Ordre dans la ligne"
            value={form.ordre ?? ""}
            onChange={(e) =>
              setForm({ ...form, ordre: Number(e.target.value) })
            }
          />

          <input
            className="rounded-lg border-2 border-orange-200 px-4 py-3 text-black"
            type="text"
            placeholder="Heure de passage (ex: 08:30)"
            value={form.heurePassage ?? ""}
            onChange={(e) =>
              setForm({ ...form, heurePassage: e.target.value })
            }
          />
        </div>
        
        <div className="mt-5 flex gap-3">
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 font-bold text-white disabled:opacity-60"
          >
            {loading && <Loader2 size={18} className="animate-spin" />}
            {isEdit ? "Mettre a jour" : "Enregistrer"}
          </button>
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 rounded-lg border-2 border-slate-300 px-5 py-3 font-bold text-black hover:bg-slate-50"
          >
            Annuler
          </button>
        </div>
      </section>
    </>
  );
}
