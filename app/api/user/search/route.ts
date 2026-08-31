import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";
import { findJourneys } from "@/app/lib/itinerary";

/**
 * GET /api/user/search
 *   ?from=<arretId>&to=<arretId>         (recommande)
 *   ?depart=<nom>&destination=<nom>      (recherche par nom, compat.)
 *
 * Renvoie une liste d'itineraires : trajets bus (lignes parcourues dans les deux
 * sens, correspondances multiples) eventuellement completes par de courts
 * segments de marche entre arrets proches. Voir app/lib/itinerary.ts.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  let fromId = Number(searchParams.get("from"));
  let toId = Number(searchParams.get("to"));

  // Recherche par nom d'arret si les ids ne sont pas fournis
  if (!fromId || !toId) {
    const depart = searchParams.get("depart")?.trim().toLowerCase();
    const destination = searchParams.get("destination")?.trim().toLowerCase();

    if (!depart || !destination) {
      return NextResponse.json(
        { error: "Fournir ?from=<id>&to=<id> ou ?depart=<nom>&destination=<nom>" },
        { status: 400 }
      );
    }

    const arrets = await prisma.arret.findMany({ select: { id: true, nom: true } });
    fromId = arrets.find((a) => a.nom.toLowerCase().includes(depart))?.id ?? 0;
    toId = arrets.find((a) => a.nom.toLowerCase().includes(destination))?.id ?? 0;

    if (!fromId || !toId) {
      return NextResponse.json(
        { error: "Arret de depart ou de destination introuvable", resultats: [] },
        { status: 404 }
      );
    }
  }

  const journeys = await findJourneys(fromId, toId);

  return NextResponse.json({
    from: fromId,
    to: toId,
    count: journeys.length,
    resultats: journeys,
  });
}
