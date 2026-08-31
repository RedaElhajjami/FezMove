import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db";
import { getAuthUser } from "@/app/api/_lib/auth";

export async function GET(request: NextRequest) {
  const authUser = getAuthUser(request);

  if (!authUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  // Trace de presence : NotificationBell interroge cette route toutes les 60 s
  // sur toutes les pages authentifiees -> sert de heartbeat "utilisateur actif".
  prisma.user
    .update({ where: { id: authUser.id }, data: { lastSeen: new Date() } })
    .catch(() => {});

  const notifications = await prisma.notification.findMany({
    where: { userId: authUser.id },
    orderBy: { createdAt: "desc" },
  });

  const nonLues = notifications.filter((n) => !n.lu).length;

  return NextResponse.json({ notifications, nonLues });
}

/**
 * PATCH /api/user/notifications
 *   body { id }  -> marque cette notification comme lue
 *   body vide    -> marque toutes les notifications non lues comme lues
 */
export async function PATCH(request: NextRequest) {
  const authUser = getAuthUser(request);

  if (!authUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  let id: number | undefined;
  try {
    const body = await request.json();
    id = body?.id;
  } catch {
    id = undefined;
  }

  if (id) {
    await prisma.notification.updateMany({
      where: { id: Number(id), userId: authUser.id },
      data: { lu: true },
    });
  } else {
    await prisma.notification.updateMany({
      where: { userId: authUser.id, lu: false },
      data: { lu: true },
    });
  }

  return NextResponse.json({ success: true });
}

/** DELETE /api/user/notifications  body { id }  -> supprime la notification */
export async function DELETE(request: NextRequest) {
  const authUser = getAuthUser(request);

  if (!authUser) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "id requis" }, { status: 400 });
  }

  await prisma.notification.deleteMany({
    where: { id: Number(id), userId: authUser.id },
  });

  return NextResponse.json({ success: true });
}
