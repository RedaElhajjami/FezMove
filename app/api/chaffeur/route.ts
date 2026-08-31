import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

export async function GET() {
  try {
    const chauffeurs = await prisma.chauffeur.findMany({
      include: {
        user: {
          select: { id: true, nom: true, prenom: true, email: true, createdAt: true },
        },
        bus: {
          include: {
            ligne: true,
          },
        },
      },
      orderBy: { id: "desc" },
    });

    return NextResponse.json(chauffeurs);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch chauffeurs" },
      { status: 500 }
    );
  }
}
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { permis, userId, busId } = body;

    if (!permis || !userId || !busId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const chauffeur = await prisma.chauffeur.create({
      data: {
        permis,
        userId: Number(userId),
        busId: Number(busId),
      },
      include: {
        user: {
          select: { id: true, nom: true, prenom: true, email: true, createdAt: true },
        },
        bus: {
          include: {
            ligne: true,
          },
        },
      },
    });

    return NextResponse.json(chauffeur, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create chauffeur" },
      { status: 500 }
    );
  }
}
