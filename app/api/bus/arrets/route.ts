import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

// GET ALL STOPS
export async function GET() {
  const arrets = await prisma.arret.findMany({
    include: {
      lignes: {
        include: {
          ligne: true,
        },
      },
    },
    orderBy: { nom: "asc" },
  });

  return NextResponse.json(arrets);
}

// CREATE STOP
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { nom, latitude, longitude, adresse, ligneId,ordre,
  heurePassage, } = body;

    if (!nom || latitude == null || longitude == null) {
      return NextResponse.json(
        { error: "Missing fields" },
        { status: 400 }
      );
    }

    const arret = await prisma.arret.create({
      data: {
        nom,
        latitude,
        longitude,
        adresse,
      },
    });

    if (ligneId) {
      await prisma.ligneArret.create({
        data: {
          ligneId,
          arretId: arret.id,
          ordre: ordre ?? 0,
          heurePassage: heurePassage ?? "00:00",
        },
      });
    }

    return NextResponse.json(arret, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: "Error creating stop" },
      { status: 500 }
    );
  }
}
