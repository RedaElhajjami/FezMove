import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  const body = await req.json();

  const updated = await prisma.chauffeur.update({
    where: { id },
    data: {
      permis: body.permis,
      userId: body.userId == null ? undefined : Number(body.userId),
      busId: body.busId == null ? undefined : Number(body.busId),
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

  return NextResponse.json(updated);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params;
  
  await prisma.chauffeur.delete({
    where: { id: Number(rawId) },
  });

  return NextResponse.json({ message: 'Deleted' });
}
