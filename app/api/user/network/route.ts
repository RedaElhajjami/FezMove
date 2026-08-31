import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

export async function GET() {
  const [lignes, arrets, bus] = await Promise.all([
    prisma.ligne.findMany({
      include: {
        arrets: {
          include: { arret: true },
          orderBy: { ordre: "asc" },
        },
      },
      orderBy: { numero: "asc" },
    }),
    prisma.arret.findMany({
      orderBy: { nom: "asc" },
    }),
    prisma.bus.findMany({
      include: {
        ligne: true,
        chauffeur: {
          include: {
            user: {
              select: { nom: true, prenom: true },
            },
          },
        },
      },
    }),
  ]);

  return NextResponse.json({ lignes, arrets, bus });
}