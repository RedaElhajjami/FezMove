import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

export async function GET() {
  try {
    const horaires = await prisma.horaire.findMany({
      include: {
        ligne: true,
        arret: true,
      },
      orderBy: { heureDepart: "asc" },
    });

    return NextResponse.json(horaires);
  } catch {
    return NextResponse.json({ error: "Failed to fetch schedules" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { heureDepart, jours, ligneId, arretId } = await request.json();

    if (!heureDepart || !jours || !ligneId || !arretId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const horaire = await prisma.horaire.create({
      data: {
        heureDepart,
        jours,
        ligneId: Number(ligneId),
        arretId: Number(arretId),
      },
      include: { ligne: true, arret: true },
    });

    return NextResponse.json(horaire, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create schedule" }, { status: 500 });
  }
}
