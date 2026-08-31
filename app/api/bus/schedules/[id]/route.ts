import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);
    const { heureDepart, jours, ligneId, arretId } = await request.json();

    const horaire = await prisma.horaire.update({
      where: { id },
      data: {
        heureDepart,
        jours,
        ligneId: ligneId == null ? undefined : Number(ligneId),
        arretId: arretId == null ? undefined : Number(arretId),
      },
      include: { ligne: true, arret: true },
    });

    return NextResponse.json(horaire);
  } catch {
    return NextResponse.json({ error: "Failed to update schedule" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;

    await prisma.horaire.delete({ where: { id: Number(rawId) } });

    return NextResponse.json({ message: "Schedule deleted" });
  } catch {
    return NextResponse.json({ error: "Failed to delete schedule" }, { status: 500 });
  }
}
