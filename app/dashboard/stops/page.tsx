"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import type { Arret } from "@/types/arret";
import MetricGrid from "../components/MetricGrid";
import PageHeader from "../components/PageHeader";
import SearchInput from "../components/SearchInput";
import StopForm from "./components/StopForm";
import StopsList from "./components/StopsList";
import { Ligne } from "@/types/user";

export default function StopsPage() {
  const [arrets, setArrets] = useState<Arret[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingArret, setEditingArret] = useState<Arret | undefined>(undefined);
  const [lignes, setLignes] = useState<Ligne[]>([]);
  const fetchArrets = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/bus/arrets");
      const data: Arret[] = await res.json();
      setArrets(Array.isArray(data) ? data : []);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    fetchArrets();
  }, [fetchArrets]);
  const fetchData = useCallback(async () => {
  setLoadingList(true);

  try {
    const [arretsRes, lignesRes] = await Promise.all([
      fetch("/api/bus/arrets"),
      fetch("/api/bus/lines"),
    ]);

    const arretsData: Arret[] = await arretsRes.json();
    const lignesData: Ligne[] = await lignesRes.json();

    setArrets(Array.isArray(arretsData) ? arretsData : []);
    setLignes(Array.isArray(lignesData) ? lignesData : []);
  } finally {
    setLoadingList(false);
  }
}, []);
useEffect(() => {
  fetchData();
}, [fetchData]);
  const filteredArrets = useMemo(() => {
    const search = searchTerm.toLowerCase();
    return arrets.filter((arret) =>
      [arret.nom, arret.adresse ?? ""].some((value) => value.toLowerCase().includes(search))
    );
  }, [arrets, searchTerm]);

  const totalLignes = arrets.reduce((sum, arret) => sum + (arret.lignes?.length ?? 0), 0);

  function openCreateForm() {
    setEditingArret(undefined);
    setShowForm(true);
  }

  function openEditForm(arret: Arret) {
    setEditingArret(arret);
    setShowForm(true);
  }

  async function deleteArret(id: number) {
    setArrets((current) => current.filter((arret) => arret.id !== id));
    const res = await fetch(`/api/bus/arrets/${id}`, { method: "DELETE" });
    if (!res.ok) fetchArrets();
  }

  function handleSaveSuccess(saved: Arret) {
    setArrets((current) => {
      const exists = current.some((arret) => arret.id === saved.id);
      return exists
        ? current.map((arret) => (arret.id === saved.id ? saved : arret))
        : [...current, saved];
    });
    setShowForm(false);
    setEditingArret(undefined);
    fetchArrets();
  }

  function closeForm() {
    setShowForm(false);
    setEditingArret(undefined);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Arrets de bus"
        description="Gerer les arrets, leurs positions et les lignes associees."
        icon={MapPin}
        actionLabel={showForm ? "Fermer" : "Ajouter un arret"}
        onAction={showForm ? closeForm : openCreateForm}
      />

      {showForm && (
        <StopForm
          arret={editingArret}
          onSuccess={handleSaveSuccess}
          onCancel={closeForm}
          lignes={lignes}
        />
      )}

      <SearchInput
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder="Rechercher un arret..."
      />

      {loadingList ? (
        <div className="flex items-center justify-center gap-3 rounded-lg border border-slate-200 bg-white py-16 text-slate-500">
          <Loader2 size={24} className="animate-spin text-[#FB923C]" />
          <span>Chargement des arrets...</span>
        </div>
      ) : (
        <StopsList arrets={filteredArrets} onEdit={openEditForm} onDelete={deleteArret} />
      )}

      <MetricGrid
        title="Statistiques des arrets"
        metrics={[
          { label: "Total arrets", value: arrets.length, tone: "blue" },
          { label: "Avec lignes", value: arrets.filter((arret) => (arret.lignes?.length ?? 0) > 0).length, tone: "green" },
          { label: "Dessertes", value: totalLignes, tone: "orange" },
          { label: "Affiches", value: filteredArrets.length, tone: "red" },
        ]}
      />
    </div>
  );
}
