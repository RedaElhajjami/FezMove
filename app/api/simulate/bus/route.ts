import { NextResponse } from "next/server";
import { stepSimulation } from "@/app/lib/simulate";

/**
 * Declenchement manuel d'un pas de simulation (utile en dev, ou en secours
 * si le serveur temps reel/Socket.io n'est pas disponible). En production,
 * la simulation tourne en continu cote serveur (voir server.ts) et pousse
 * les positions via Socket.io : ce endpoint n'a plus besoin d'etre poll.
 */
export async function GET() {
  try {
    const updated = await stepSimulation();
    return NextResponse.json({ buses: updated });
  } catch (error) {
    console.error("Simulation error:", error);
    return NextResponse.json({ error: "Simulation failed" }, { status: 500 });
  }
}
