import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/app/lib/db";

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 heure

/**
 * POST /api/auth/forgot-password  { email }
 *
 * Cree un jeton de reinitialisation valable 1h. Pour ne pas divulguer
 * l'existence d'un compte, la reponse est toujours la meme (200).
 *
 * NB : aucun service SMTP n'est configure dans ce projet. Le lien de
 * reinitialisation est ecrit dans les logs serveur, et renvoye dans la
 * reponse JSON hors production (`resetUrl`) pour permettre la demonstration.
 */
export async function POST(request: NextRequest) {
  const genericResponse = {
    message:
      "Si un compte est associe a cette adresse, un lien de reinitialisation vient d'etre envoye.",
  };

  try {
    const { email } = await request.json();
    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Email requis" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      // On invalide les anciens jetons non utilises
      await prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      });

      const token = crypto.randomBytes(32).toString("hex");
      await prisma.passwordResetToken.create({
        data: {
          token,
          userId: user.id,
          expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
        },
      });

      const origin = request.nextUrl.origin;
      const resetUrl = `${origin}/reset-password?token=${token}`;
      console.log(`[forgot-password] lien de reinitialisation pour ${email} : ${resetUrl}`);

      if (process.env.NODE_ENV !== "production") {
        return NextResponse.json({ ...genericResponse, resetUrl });
      }
    }

    return NextResponse.json(genericResponse);
  } catch (error) {
    console.error("forgot-password error:", error);
    return NextResponse.json({ error: "Une erreur est survenue" }, { status: 500 });
  }
}
