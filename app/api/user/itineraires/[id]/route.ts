import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";
import { getAuthUser } from "@/app/api/_lib/auth";

type Params = {
  params: Promise<{ id: string }>;
};

export async function DELETE(request: NextRequest, { params }: Params) {
  const authUser = getAuthUser(request);

  if (!authUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const itineraireId = Number(id);

  const itineraire = await prisma.itineraire.findFirst({
    where: {
      id: itineraireId,
      userId: authUser.id,
    },
  });

  if (!itineraire) {
    return NextResponse.json(
      { error: "Itinéraire introuvable" },
      { status: 404 }
    );
  }

  await prisma.itineraire.delete({
    where: { id: itineraireId },
  });

  return NextResponse.json({ success: true });
}