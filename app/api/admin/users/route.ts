import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/app/api/_lib/auth";
import { prisma } from "@/app/lib/db";

export async function GET(request: NextRequest) {
  const authUser = getAuthUser(request);

  if (!authUser || authUser.role !== "ADMIN") {
    return NextResponse.json({ error: "Acces reserve aux administrateurs" }, { status: 403 });
  }

  const role = request.nextUrl.searchParams.get("role");
  const users = await prisma.user.findMany({
    where: role ? { role: role as "USAGER" | "CHAUFFEUR" | "ADMIN" } : undefined,
    orderBy: [{ nom: "asc" }, { prenom: "asc" }],
    select: {
      id: true,
      nom: true,
      prenom: true,
      email: true,
      role: true,
      createdAt: true,
      chauffeur: {
        select: { id: true },
      },
    },
  });

  return NextResponse.json(users);
}
