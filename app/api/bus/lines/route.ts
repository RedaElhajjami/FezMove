import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

// GET ALL LIGNES
export async function GET() {
  try {
    const lignes = await prisma.ligne.findMany({
      include: { bus: true, arrets: true },
    });
    return NextResponse.json(lignes);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch lignes" }, { status: 500 });
  }
}

// CREATE LIGNE
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nom, numero, couleur, description } = body;

    if (!nom || !numero || !couleur) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const ligne = await prisma.ligne.create({
      data: { nom, numero, couleur, description },
    });

    return NextResponse.json(ligne, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to create ligne" }, { status: 500 });
  }
}