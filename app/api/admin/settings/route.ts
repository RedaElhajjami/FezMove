import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/app/api/_lib/auth";
import { getAllSettings, setSetting, type SettingKey } from "@/app/lib/settings";
import { simulationState } from "@/app/lib/simulate";

function requireAdmin(request: NextRequest) {
  const authUser = getAuthUser(request);
  if (!authUser || authUser.role !== "ADMIN") return null;
  return authUser;
}

export async function GET(request: NextRequest) {
  if (!requireAdmin(request)) {
    return NextResponse.json({ error: "Acces reserve aux administrateurs" }, { status: 403 });
  }

  const settings = await getAllSettings();
  return NextResponse.json({
    settings,
    simulationRunning: simulationState.running,
  });
}

export async function PATCH(request: NextRequest) {
  if (!requireAdmin(request)) {
    return NextResponse.json({ error: "Acces reserve aux administrateurs" }, { status: 403 });
  }

  const body = (await request.json()) as Partial<Record<SettingKey, string>>;

  // Validation simple par cle connue
  if (body.retardSeuilMinutes != null) {
    const n = Number(body.retardSeuilMinutes);
    if (!Number.isFinite(n) || n < 1 || n > 120) {
      return NextResponse.json(
        { error: "Le seuil de retard doit etre compris entre 1 et 120 minutes" },
        { status: 400 }
      );
    }
    await setSetting("retardSeuilMinutes", String(Math.round(n)));
  }

  const settings = await getAllSettings();
  return NextResponse.json({ settings, simulationRunning: simulationState.running });
}
