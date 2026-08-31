import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";
import { getAuthUser } from "@/app/api/_lib/auth";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, { params }: Params) {
  const authUser = getAuthUser(request);

  if (!authUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const notificationId = Number(id);

  const notification = await prisma.notification.findFirst({
    where: {
      id: notificationId,
      userId: authUser.id,
    },
  });

  if (!notification) {
    return NextResponse.json(
      { error: "Notification introuvable" },
      { status: 404 }
    );
  }

  const updatedNotification = await prisma.notification.update({
    where: { id: notificationId },
    data: { lu: true },
  });

  return NextResponse.json({ notification: updatedNotification });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const authUser = getAuthUser(request);

  if (!authUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const notificationId = Number(id);

  const notification = await prisma.notification.findFirst({
    where: {
      id: notificationId,
      userId: authUser.id,
    },
  });

  if (!notification) {
    return NextResponse.json(
      { error: "Notification introuvable" },
      { status: 404 }
    );
  }

  await prisma.notification.delete({
    where: { id: notificationId },
  });

  return NextResponse.json({ success: true });
}