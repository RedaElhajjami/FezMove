import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/app/api/_lib/auth";
import { simulationState } from "@/app/lib/simulate";

export async function GET() {
  return NextResponse.json({ running: simulationState.running });
}

export async function POST(request: NextRequest) {
  const authUser = getAuthUser(request);
  if (!authUser || authUser.role !== "ADMIN") {
    return NextResponse.json({ error: "Non autorise" }, { status: 401 });
  }

  simulationState.running = !simulationState.running;
  return NextResponse.json({ running: simulationState.running });
}
