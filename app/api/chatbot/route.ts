import { prisma } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

const NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

// Modele surchargeable via NVIDIA_MODEL dans .env (utile si un modele est retire).
// mistral-nemotron : rapide (~3 s), sans phase de "raisonnement" ; les gros modeles de
// raisonnement (kimi-k3, deepseek...) sont souvent trop lents sur l'offre gratuite.
const MODEL = process.env.NVIDIA_MODEL || "mistralai/mistral-nemotron";
const REQUEST_TIMEOUT_MS = 20_000;

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

/**
 * Mode secours (sans IA) : si le service de langage est indisponible, on repond quand meme
 * a partir de la base — arret cite -> lignes qui le desservent ; ligne citee -> son parcours.
 */
async function fallbackAnswer(message: string): Promise<string> {
  const lignes = await prisma.ligne.findMany({
    include: { arrets: { where: { direction: "ALLER" }, orderBy: { ordre: "asc" }, include: { arret: true } } },
    orderBy: { numero: "asc" },
  });
  const q = normalize(message);
  const intro = "(Mode secours : l'assistant IA est momentanément indisponible.) ";

  const stopNames = [...new Set(lignes.flatMap((l) => l.arrets.map((a) => a.arret.nom)))];
  const stop = stopNames.find((n) => q.includes(normalize(n)));
  if (stop) {
    const ls = lignes.filter((l) => l.arrets.some((a) => a.arret.nom === stop));
    return `${intro}L'arrêt « ${stop} » est desservi par ${ls.map((l) => `la ligne ${l.numero}`).join(", ")}.`;
  }

  const m = q.match(/ligne\s*(\d+)/);
  const ligne = m ? lignes.find((l) => l.numero === m[1]) : undefined;
  if (ligne) {
    return `${intro}Ligne ${ligne.numero} (${ligne.nom}) : ${ligne.arrets.map((a) => a.arret.nom).join(" → ")}.`;
  }

  return `${intro}Le réseau compte ${lignes.length} lignes : ${lignes.map((l) => `${l.numero} (${l.nom})`).join(" ; ")}. Précisez un arrêt ou un numéro de ligne.`;
}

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

    // Jusqu'a 2 essais : une erreur serveur passagere (5xx) merite un nouvel essai.
    // Surcharge (429), modele retire (404/410) ou delai depasse : inutile d'insister.
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const response = await fetch(NVIDIA_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.NVIDIA_API_KEY}`,
            "Accept": "application/json",
          },
          body: JSON.stringify({
            model: MODEL,
            messages,
            max_tokens: 512,
            temperature: 0.7,
            top_p: 0.95,
            stream: false,
          }),
          signal: controller.signal,
        });

        if (response.ok) {
          const data = await response.json();
          const choice = data.choices?.[0]?.message ?? {};
          const reply = (
            choice.content?.trim() ||
            choice.reasoning_content?.trim() ||
            "Je suis désolé, je n'ai pas pu traiter votre demande."
          ).replace(/\*\*/g, ""); // le widget n'affiche pas le Markdown : on retire le gras
          return NextResponse.json({ reply });
        }

        console.error(`NVIDIA (${MODEL}) status:`, response.status, await response.text());
        if (response.status < 500) break;
      } catch (err) {
        console.error(`NVIDIA (${MODEL}) ${(err as Error).name === "AbortError" ? "delai depasse" : "erreur reseau"}:`, err);
        break;
      } finally {
        clearTimeout(timer);
      }
    }

    // Le service de langage n'a pas repondu : on repond quand meme depuis la base (code 200,
    // le widget l'affiche dans la conversation).
    return NextResponse.json({ reply: await fallbackAnswer(message) }, { status: 200 });
  } catch (error) {
    console.error("Chatbot error:", error);
    return NextResponse.json(
      { reply: "Une erreur est survenue. Veuillez réessayer." },
      { status: 500 }
    );
  }
}