import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

export async function GET() {
  try {
    const buses = await prisma.bus.findMany({
      include: {
        ligne: true,
        chauffeur: {
          include: {
            user: {
              select: { id: true, nom: true, prenom: true, email: true },
            },
          },
        },
      },
      orderBy: { numero: "asc" },
    });

    return NextResponse.json(buses);
  } catch {
    return NextResponse.json({ error: "Failed to fetch buses" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { numero, latitude, longitude, statut, ligneId } = await request.json();

    if (!numero || !ligneId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const bus = await prisma.bus.create({
      data: {
        numero,
        latitude: Number(latitude ?? 0),
        longitude: Number(longitude ?? 0),
        statut: statut ?? "ARRETE",
        ligneId: Number(ligneId),
      },
      include: { ligne: true },
    });

    return NextResponse.json(bus, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create bus" }, { status: 500 });
  }
}
