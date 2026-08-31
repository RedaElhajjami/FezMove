import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

// GET ONE LIGNE
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);

    const ligne = await prisma.ligne.findUnique({
      where: { id },
      include: { bus: true, arrets: true },
    });

    if (!ligne) {
      return NextResponse.json({ error: "Ligne not found" }, { status: 404 });
    }

    return NextResponse.json(ligne);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch ligne" }, { status: 500 });
  }
}

// UPDATE LIGNE
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);
    const body = await request.json();

    const updated = await prisma.ligne.update({
      where: { id },
      data: {
        nom: body.nom,
        numero: body.numero,
        couleur: body.couleur,
        description: body.description,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: "Failed to update ligne" }, { status: 500 });
  }
}

// DELETE LIGNE
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);

    await prisma.ligne.delete({ where: { id } });

    return NextResponse.json({ message: "Ligne deleted" });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete ligne" }, { status: 500 });
  }
}