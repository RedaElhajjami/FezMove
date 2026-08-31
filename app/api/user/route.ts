import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";
import { getAuthUser } from "@/app/api/_lib/auth";

export async function GET(request: NextRequest) {
  const authUser = getAuthUser(request);

  if (!authUser) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: {
      id: true,
      nom: true,
      prenom: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ user });
}

export async function PATCH(request: NextRequest) {
  const authUser = getAuthUser(request);

  if (!authUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { nom, prenom } = await request.json();

  if (!nom || !prenom) {
    return NextResponse.json(
      { error: "Le nom et le prénom sont obligatoires" },
      { status: 400 }
    );
  }

  const user = await prisma.user.update({
    where: { id: authUser.id },
    data: { nom, prenom },
    select: {
      id: true,
      nom: true,
      prenom: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ user });
}