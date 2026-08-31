import webpush from "web-push";
import { prisma } from "@/app/lib/db";

/**
 * Notifications Web Push (protocole VAPID).
 *
 * Les cles VAPID sont lues depuis l'environnement :
 *   VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT
 * Si elles sont absentes, l'envoi push est simplement ignore (les
 * notifications restent stockees en base et consultables via l'API).
 */

let configured = false;

function configure(): boolean {
  if (configured) return true;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:contact@febus.ma", pub, priv);
  configured = true;
  return true;
}

export type PushPayload = {
  title: string;
  body: string;
  type?: string;
  url?: string;
};

/** Envoie une notification push a tous les appareils enregistres d'un utilisateur. */
export async function sendPushToUser(userId: number, payload: PushPayload): Promise<void> {
  if (!configure()) return;

  const subs = await prisma.pushSubscription.findMany({ where: { userId } });

  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(payload)
        );
      } catch (err: unknown) {
        const status = (err as { statusCode?: number }).statusCode;
        // 404 / 410 : abonnement expire -> on le supprime
        if (status === 404 || status === 410) {
          await prisma.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
        } else {
          console.error("[push] envoi echoue:", status ?? err);
        }
      }
    })
  );
}

type NotificationData = { titre: string; message: string; type: string };

/**
 * Cree une notification en base pour chaque utilisateur ET envoie le push.
 * Point d'entree unique pour toute notification applicative.
 */
export async function notifyUsers(userIds: number[], data: NotificationData): Promise<void> {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) return;

  await prisma.notification.createMany({
    data: ids.map((userId) => ({ ...data, userId })),
  });

  await Promise.all(
    ids.map((userId) =>
      sendPushToUser(userId, { title: data.titre, body: data.message, type: data.type })
    )
  );
}
