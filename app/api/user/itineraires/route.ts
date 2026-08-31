import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";
import { getAuthUser } from "@/app/api/_lib/auth";

export async function GET(request: NextRequest) {
  const authUser = getAuthUser(request);

  if (!authUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const itineraires = await prisma.itineraire.findMany({
    where: { userId: authUser.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ itineraires });
}

export async function POST(request: NextRequest) {
  const authUser = getAuthUser(request);

  if (!authUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { depart, destination, duree, distance } = await request.json();

  if (!depart || !destination || duree == null || distance == null) {
    return NextResponse.json(
      { error: "Les informations de l'itinéraire sont incomplètes" },
      { status: 400 }
    );
  }

  const itineraire = await prisma.itineraire.create({
    data: {
      depart,
      destination,
      duree: Number(duree),
      distance: Number(distance),
      userId: authUser.id,
    },
  });

  return NextResponse.json({ itineraire }, { status: 201 });
}