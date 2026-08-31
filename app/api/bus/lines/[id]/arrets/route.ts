import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";

// ADD STOP TO LINE
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ligneId = Number(id);
  const body = await req.json();

  const { arretId, ordre, heurePassage } = body;

  const link = await prisma.ligneArret.create({
    data: {
      ligneId,
      arretId,
      ordre,
      heurePassage,
    },
  });

  return NextResponse.json(link);
}