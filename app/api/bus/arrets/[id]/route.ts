import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);
    const { nom, latitude, longitude, adresse } = await req.json();

    const updated = await prisma.arret.update({
      where: { id },
      data: { nom, latitude, longitude, adresse },
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Erreur mise à jour" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);

    // Supprimer les relations d'abord
    await prisma.ligneArret.deleteMany({ where: { arretId: id } });
    await prisma.horaire.deleteMany({ where: { arretId: id } });
    await prisma.retard.deleteMany({ where: { arretId: id } });

    await prisma.arret.delete({ where: { id } });

    return NextResponse.json({ message: "Deleted" });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Erreur suppression" }, { status: 500 });
  }
}