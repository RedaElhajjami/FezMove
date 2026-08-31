import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);
    const { numero, latitude, longitude, statut, ligneId } = await request.json();

    const bus = await prisma.bus.update({
      where: { id },
      data: {
        numero,
        latitude: latitude == null ? undefined : Number(latitude),
        longitude: longitude == null ? undefined : Number(longitude),
        statut,
        ligneId: ligneId == null ? undefined : Number(ligneId),
      },
      include: { ligne: true },
    });

    return NextResponse.json(bus);
  } catch {
    return NextResponse.json({ error: "Failed to update bus" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;

    await prisma.bus.delete({ where: { id: Number(rawId) } });

    return NextResponse.json({ message: "Bus deleted" });
  } catch {
    return NextResponse.json({ error: "Failed to delete bus" }, { status: 500 });
  }
}
