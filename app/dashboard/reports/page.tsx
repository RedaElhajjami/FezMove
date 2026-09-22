"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Printer } from "lucide-react";
import PageHeader from "../components/PageHeader";
import MetricGrid from "../components/MetricGrid";

type DashboardData = {
  stats?: {
    totalLignes: number;
    totalArrets: number;
    totalBus: number;
    busEnMarche: number;
    busArretes: number;
    busEnPanne: number;
    totalChauffeurs: number;
    totalUsagers: number;
    totalHoraires: number;
    retardsAujourdhui: number;
    retardMoyen: number;
  };
  lignes?: {
    id: number;
    nom: string;
    numero: string;
    couleur: string;
    totalArrets: number;
    totalBus: number;
    totalHoraires: number;
  }[];
  bus?: {
    id: number;
    numero: string;
    statut: string;
    ligne: { numero: string; nom: string; couleur: string };
    chauffeur: { nom: string; prenom: string } | null;
  }[];
  derniersRetards?: {
    id: number;
    retardMinutes: number;
    heure: string;
    date: string;
    bus: { numero: string; ligne: { numero: string } };
    arret: { nom: string };
  }[];
};

type Schedule = {
  heureDepart: string;
  ligneId: number;
};

const STATUT_LABEL: Record<string, string> = {
  EN_MARCHE: "En marche",
  ARRETE: "A l'arret",
  EN_PANNE: "En panne",
};

export default function ReportsPage() {
  const [data, setData] = useState<DashboardData>({});
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatedAt] = useState(() => new Date());

  useEffect(() => {
    async function load() {
      try {
        const [dashRes, schedRes] = await Promise.all([
          fetch("/api/admin/dashboard"),
          fetch("/api/bus/schedules"),
        ]);
        const dashData = dashRes.ok ? await dashRes.json() : {};
        const schedData = schedRes.ok ? await schedRes.json() : [];
        setData(dashData);
        setSchedules(Array.isArray(schedData) ? schedData : []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const stats = data.stats;

  // amplitude horaire (premier / dernier depart) par ligne
  const amplitudeByLigne = useMemo(() => {
    const map = new Map<number, { first: string; last: string; count: number }>();
    for (const s of schedules) {
      const cur = map.get(s.ligneId);
      if (!cur) {
        map.set(s.ligneId, { first: s.heureDepart, last: s.heureDepart, count: 1 });
      } else {
        if (s.heureDepart < cur.first) cur.first = s.heureDepart;
        if (s.heureDepart > cur.last) cur.last = s.heureDepart;
        cur.count += 1;
      }
    }
    return map;
  }, [schedules]);

  function exportCsv() {
    const rows: string[][] = [
      ["Ligne", "Nom", "Arrets", "Bus", "Horaires", "Premier depart", "Dernier depart"],
    ];
    for (const l of data.lignes ?? []) {
      const amp = amplitudeByLigne.get(l.id);
      rows.push([
        l.numero,
        l.nom,
        String(l.totalArrets),
        String(l.totalBus),
        String(l.totalHoraires),
        amp?.first ?? "-",
        amp?.last ?? "-",
      ]);
    }
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
      .join("\r\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rapport-febus-${generatedAt.toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="p-4 md:p-0">
        <p className="text-slate-500">Generation du rapport...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-0" id="rapport">
      <PageHeader
        title="Rapport d'activite"
        description="Synthese du reseau, de la flotte et des horaires."
        icon={FileText}
      />

      {/* Barre d'actions (masquee a l'impression) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-sm text-slate-500">
          Genere le{" "}
          <span className="font-semibold text-slate-700">
            {generatedAt.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}
          </span>
        </p>
        <div className="flex gap-2">
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded-lg border-2 border-[#062350] px-4 py-2 text-sm font-bold text-[#062350] hover:bg-slate-50"
          >
            <Download size={16} />
            Exporter CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#062350] px-4 py-2 text-sm font-bold text-white hover:opacity-90"
          >
            <Printer size={16} />
            Imprimer / PDF
          </button>
        </div>
      </div>

      {/* En-tete visible seulement a l'impression */}
      <div className="print-only mb-4">
        <h1 className="text-2xl font-bold text-[#062350]">FezMove - Rapport d&apos;activite</h1>
        <p className="text-sm text-slate-500">
          Genere le {generatedAt.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}
        </p>
      </div>

      {stats && (
        <>
          <MetricGrid
            title="1. Synthese du reseau"
            metrics={[
              { label: "Lignes", value: stats.totalLignes, tone: "blue" },
              { label: "Arrets", value: stats.totalArrets, tone: "orange" },
              { label: "Horaires", value: stats.totalHoraires, tone: "green" },
              { label: "Usagers", value: stats.totalUsagers, tone: "red" },
            ]}
          />

          <MetricGrid
            title="2. Flotte"
            metrics={[
              { label: "Bus au total", value: stats.totalBus, tone: "blue" },
              { label: "En marche", value: stats.busEnMarche, tone: "green" },
              { label: "A l'arret", value: stats.busArretes, tone: "orange" },
              { label: "En panne", value: stats.busEnPanne, tone: "red" },
            ]}
          />
        </>
      )}

      {/* 3. Horaires par ligne */}
      <ReportSection title="3. Horaires par ligne">
        <ReportTable
          head={["Ligne", "Nom", "Arrets", "Bus", "Horaires", "Amplitude"]}
          rows={(data.lignes ?? []).map((l) => {
            const amp = amplitudeByLigne.get(l.id);
            return [
              <span
                key={l.id}
                className="inline-flex items-center rounded px-2 py-0.5 text-xs font-bold text-white"
                style={{ backgroundColor: l.couleur || "#062350" }}
              >
                {l.numero}
              </span>,
              l.nom,
              l.totalArrets,
              l.totalBus,
              l.totalHoraires,
              amp ? `${amp.first} - ${amp.last}` : "-",
            ];
          })}
        />
      </ReportSection>

      {/* 4. Etat de la flotte */}
      <ReportSection title="4. Etat de la flotte">
        <ReportTable
          head={["Bus", "Ligne", "Statut", "Chauffeur"]}
          rows={(data.bus ?? []).map((b) => [
            b.numero,
            `${b.ligne.numero} - ${b.ligne.nom}`,
            STATUT_LABEL[b.statut] ?? b.statut,
            b.chauffeur ? `${b.chauffeur.prenom} ${b.chauffeur.nom}` : "-",
          ])}
        />
      </ReportSection>

      {/* 5. Retards */}
      <ReportSection title="5. Retards">
        <p className="mb-3 text-sm text-slate-600">
          {stats?.retardsAujourdhui ?? 0} retard(s) aujourd&apos;hui · retard moyen{" "}
          {stats?.retardMoyen ?? 0} min
        </p>
        <ReportTable
          head={["Date", "Heure", "Bus", "Ligne", "Arret", "Retard (min)"]}
          rows={(data.derniersRetards ?? []).map((r) => [
            new Date(r.date).toLocaleDateString("fr-FR"),
            r.heure,
            r.bus.numero,
            r.bus.ligne.numero,
            r.arret.nom,
            r.retardMinutes,
          ])}
          emptyLabel="Aucun retard enregistre."
        />
      </ReportSection>
    </div>
  );
}

function ReportSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 md:p-6 shadow-sm">
      <h2 className="mb-4 text-xl font-bold text-[#062350]">{title}</h2>
      {children}
    </section>
  );
}

function ReportTable({
  head,
  rows,
  emptyLabel = "Aucune donnee.",
}: {
  head: string[];
  rows: React.ReactNode[][];
  emptyLabel?: string;
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-slate-500">{emptyLabel}</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-500">
            {head.map((h) => (
              <th key={h} className="px-3 py-2 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-slate-100 last:border-0">
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-2 text-slate-700">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
