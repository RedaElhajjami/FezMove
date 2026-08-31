import { prisma } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

const NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1";

type JwtPayload = {
  id: number;
  role: "USAGER" | "CHAUFFEUR" | "ADMIN";
  email: string;
};

const SYSTEM_PROMPT = `Tu es l'assistant virtuel de FezMove, une application de transport en bus intelligente pour la ville de Fès, Maroc.
Tu réponds en français, de manière concise, claire et amicale.
Tu peux aider les utilisateurs avec :
- Les lignes de bus disponibles et leurs itinéraires
- Les horaires et heures de passage
- La localisation des arrêts
- Les informations sur les bus en service
- La navigation dans l'application FezMove
Si tu ne connais pas une information spécifique en temps réel, guide l'utilisateur vers les sections de l'application.
Réponds toujours en 1-3 phrases maximum, sauf si une liste est vraiment nécessaire.`;

function decodeToken(token: string): JwtPayload | null {
  try {
    if (!process.env.JWT_SECRET) return null;
    return jwt.verify(token, process.env.JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { message, history = [] } = await req.json();

    // ── Détection du rôle via JWT (même logique que ton proxy) ──
    const token = req.cookies.get("token")?.value ?? "";
    const payload = decodeToken(token);
    const isAdmin = payload?.role === "ADMIN";

    let context = "";

    if (isAdmin) {
      // ─── Données Admin ────────────────────────────────────────
      const [lignes, busActifs, chauffeursActifs, retardsRecents, notificationsRecentes] =
        await Promise.all([
          prisma.ligne.findMany({
            include: {
              arrets: { orderBy: { ordre: "asc" }, include: { arret: true } },
              bus: { select: { statut: true, numero: true } },
            },
          }),
          prisma.bus.findMany({
            where: { statut: "EN_MARCHE" },
            include: {
              ligne: { select: { nom: true, numero: true } },
              chauffeur: {
                include: { user: { select: { nom: true, prenom: true } } },
              },
            },
          }),
          prisma.chauffeur.findMany({
            where: { enService: true },
            include: {
              user: { select: { nom: true, prenom: true, email: true } },
              bus: { select: { numero: true, statut: true } },
            },
          }),
          prisma.retard.findMany({
            where: { date: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
            orderBy: { date: "desc" },
            take: 10,
            include: {
              bus: { include: { ligne: { select: { nom: true, numero: true } } } },
              arret: { select: { nom: true } },
            },
          }),
          prisma.notification.findMany({
            orderBy: { createdAt: "desc" },
            take: 5,
            include: { user: { select: { nom: true, prenom: true } } },
          }),
        ]);

      const lignesCtx = lignes
        .map((l) => {
          const parcours = l.arrets
            .map((la) => `${la.arret.nom} (${la.heurePassage})`)
            .join(" → ");
          const actifs = l.bus.filter((b) => b.statut === "EN_MARCHE").length;
          return `Ligne ${l.numero} – ${l.nom} : ${parcours} | Bus actifs: ${actifs}`;
        })
        .join("\n");

      const busCtx = busActifs.length
        ? busActifs
            .map(
              (b) =>
                `Bus ${b.numero} → Ligne ${b.ligne.numero} (${b.ligne.nom})` +
                (b.chauffeur
                  ? ` | Chauffeur: ${b.chauffeur.user.prenom} ${b.chauffeur.user.nom}`
                  : " | Sans chauffeur")
            )
            .join("\n")
        : "Aucun bus en marche actuellement.";

      const chauffeursCtx = chauffeursActifs.length
        ? chauffeursActifs
            .map(
              (c) =>
                `${c.user.prenom} ${c.user.nom} (${c.user.email})` +
                ` → Bus ${c.bus.numero} | Statut: ${c.bus.statut}` +
                (c.debutService
                  ? ` | En service depuis: ${new Date(c.debutService).toLocaleTimeString("fr-FR")}`
                  : "")
            )
            .join("\n")
        : "Aucun chauffeur en service.";

      const retardsCtx = retardsRecents.length
        ? retardsRecents
            .map(
              (r) =>
                `${r.date.toLocaleString("fr-FR")} | Bus ${r.bus.numero}` +
                ` Ligne ${r.bus.ligne.numero} | Arrêt: ${r.arret.nom}` +
                ` | Retard: ${r.retardMinutes} min`
            )
            .join("\n")
        : "Aucun retard récent.";

      const notifsCtx = notificationsRecentes.length
        ? notificationsRecentes
            .map(
              (n) =>
                `[${n.type}] ${n.titre} → ${n.user.prenom} ${n.user.nom}` +
                ` | ${n.createdAt.toLocaleString("fr-FR")} | Lu: ${n.lu ? "oui" : "non"}`
            )
            .join("\n")
        : "Aucune notification récente.";

      context = `

Données Admin FezMove en temps réel :

=== LIGNES (${lignes.length} total) ===
${lignesCtx}

=== BUS EN MARCHE (${busActifs.length}) ===
${busCtx}

=== CHAUFFEURS EN SERVICE (${chauffeursActifs.length}) ===
${chauffeursCtx}

=== RETARDS (dernières 24h) ===
${retardsCtx}

=== DERNIÈRES NOTIFICATIONS ===
${notifsCtx}
`;
    } else {
      // ─── Données Usager ───────────────────────────────────────
      const lignes = await prisma.ligne.findMany({
        include: {
          arrets: { orderBy: { ordre: "asc" }, include: { arret: true } },
          horaires: { include: { arret: true } },
        },
      });

      const contextLines = lignes.map((ligne) => {
        const parcours = ligne.arrets
          .map((la) => `${la.arret.nom} (${la.heurePassage})`)
          .join(" → ");
        const horaires = [
          ...new Set(ligne.horaires.map((h) => `${h.heureDepart} (${h.jours})`)),
        ].join(", ");
        return (
          `Ligne ${ligne.numero} – ${ligne.nom} :\n` +
          `  Parcours : ${parcours}\n` +
          `  Horaires : ${horaires || "non renseignés"}`
        );
      });

      context = contextLines.length
        ? `\n\nDonnées FezMove :\n${contextLines.join("\n\n")}`
        : "";
    }

    // ── Appel NVIDIA ──────────────────────────────────────────
    const messages = [
      { role: "system", content: SYSTEM_PROMPT + context },
      ...history,
      { role: "user", content: message },
    ];

    const response = await fetch(NVIDIA_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.NVIDIA_API_KEY}`,
        "Accept": "application/json",
      },
      body: JSON.stringify({
        model: "deepseek-ai/deepseek-v4-pro-0813",
        messages,
        max_tokens: 512,
        temperature: 0.7,
        top_p: 0.95,
        stream: false,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("NVIDIA status:", response.status);
      console.error("NVIDIA body:", err);
      throw new Error(`NVIDIA API returned ${response.status}`);
    }

    const data = await response.json();
    const reply =
      data.choices?.[0]?.message?.content ??
      "Je suis désolé, je n'ai pas pu traiter votre demande.";

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Chatbot error:", error);
    return NextResponse.json(
      { reply: "Une erreur est survenue. Veuillez réessayer." },
      { status: 500 }
    );
  }
}