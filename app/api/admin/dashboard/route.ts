import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { prisma } from "@/app/lib/db";
import { onlineSince } from "@/app/lib/presence";

type JwtUser = {
  id: number;
  email: string;
  nom: string;
  prenom: string;
  role: "USAGER" | "CHAUFFEUR" | "ADMIN";
};

function getAuthUser(request: NextRequest): JwtUser | null {
  const token = request.cookies.get("token")?.value;

  if (!token || !process.env.JWT_SECRET) {
    return null;
  }

  try {
    return jwt.verify(token, process.env.JWT_SECRET) as JwtUser;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);

    if (!authUser) {
      return NextResponse.json(
        { error: "Non authentifié" },
        { status: 401 }
      );
    }

    if (authUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Accès réservé aux administrateurs" },
        { status: 403 }
      );
    }

    const debutJournee = new Date();
    debutJournee.setHours(0, 0, 0, 0);

    const [
      totalLignes,
      totalArrets,
      totalBus,
      busEnMarche,
      busArretes,
      busEnPanne,
      totalChauffeurs,
      totalUsagers,
      totalUtilisateurs,
      usagersEnLigne,
      totalHoraires,
      retardsAujourdhui,
      moyenneRetards,
      lignes,
      bus,
      derniersRetards,
      derniersUsagers,
      dernieresNotifications,
    ] = await Promise.all([
      prisma.ligne.count(),
      prisma.arret.count(),
      prisma.bus.count(),
      prisma.bus.count({ where: { statut: "EN_MARCHE" } }),
      prisma.bus.count({ where: { statut: "ARRETE" } }),
      prisma.bus.count({ where: { statut: "EN_PANNE" } }),
      prisma.chauffeur.count(),
      prisma.user.count({ where: { role: "USAGER" } }),
      prisma.user.count(),
      prisma.user.count({ where: { lastSeen: { gte: onlineSince() } } }),
      prisma.horaire.count(),
      prisma.retard.count({
        where: {
          date: {
            gte: debutJournee,
          },
        },
      }),
      prisma.retard.aggregate({
        _avg: {
          retardMinutes: true,
        },
      }),
      prisma.ligne.findMany({
        include: {
          _count: {
            select: {
              arrets: true,
              bus: true,
              horaires: true,
            },
          },
        },
        orderBy: {
          numero: "asc",
        },
      }),
      prisma.bus.findMany({
        include: {
          ligne: true,
          chauffeur: {
            include: {
              user: {
                select: {
                  id: true,
                  nom: true,
                  prenom: true,
                  email: true,
                },
              },
            },
          },
        },
        orderBy: {
          numero: "asc",
        },
      }),
      prisma.retard.findMany({
        take: 5,
        orderBy: {
          date: "desc",
        },
        include: {
          bus: {
            include: {
              ligne: true,
            },
          },
          arret: true,
        },
      }),
      prisma.user.findMany({
        take: 5,
        where: {
          role: "USAGER",
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          createdAt: true,
        },
      }),
      prisma.notification.findMany({
        take: 5,
        orderBy: {
          createdAt: "desc",
        },
        include: {
          user: {
            select: {
              id: true,
              nom: true,
              prenom: true,
            },
          },
        },
      }),
    ]);

    const activitesRecentes = [
      ...derniersRetards.map((retard) => ({
        id: `retard-${retard.id}`,
        type: "Retard signalé",
        description: `Bus ${retard.bus.numero} - Ligne ${retard.bus.ligne.numero} avec ${retard.retardMinutes} min de retard à ${retard.arret.nom}`,
        date: retard.date,
        statut: "warning",
      })),
      ...derniersUsagers.map((user) => ({
        id: `user-${user.id}`,
        type: "Nouvel usager",
        description: `${user.prenom} ${user.nom} a créé un compte`,
        date: user.createdAt,
        statut: "info",
      })),
      ...dernieresNotifications.map((notification) => ({
        id: `notification-${notification.id}`,
        type: "Notification",
        description: `${notification.titre} pour ${notification.user.prenom} ${notification.user.nom}`,
        date: notification.createdAt,
        statut: notification.lu ? "success" : "info",
      })),
    ]
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .slice(0, 8);

    return NextResponse.json({
      stats: {
        totalLignes,
        totalArrets,
        totalBus,
        busEnMarche,
        busArretes,
        busEnPanne,
        totalChauffeurs,
        totalUsagers,
        totalUtilisateurs,
        usagersEnLigne,
        totalHoraires,
        retardsAujourdhui,
        retardMoyen: Number((moyenneRetards._avg.retardMinutes ?? 0).toFixed(1)),
      },
      lignes: lignes.map((ligne) => ({
        id: ligne.id,
        nom: ligne.nom,
        numero: ligne.numero,
        couleur: ligne.couleur,
        description: ligne.description,
        totalArrets: ligne._count.arrets,
        totalBus: ligne._count.bus,
        totalHoraires: ligne._count.horaires,
      })),
      bus: bus.map((item) => ({
        id: item.id,
        numero: item.numero,
        latitude: item.latitude,
        longitude: item.longitude,
        statut: item.statut,
        ligne: {
          id: item.ligne.id,
          nom: item.ligne.nom,
          numero: item.ligne.numero,
          couleur: item.ligne.couleur,
        },
        chauffeur: item.chauffeur
          ? {
              id: item.chauffeur.id,
              permis: item.chauffeur.permis,
              nom: item.chauffeur.user.nom,
              prenom: item.chauffeur.user.prenom,
              email: item.chauffeur.user.email,
            }
          : null,
      })),
      derniersRetards,
      activitesRecentes,
    });
  } catch (error) {
    console.error("Erreur dashboard admin:", error);

    return NextResponse.json(
      { error: "Impossible de charger les données du tableau de bord" },
      { status: 500 }
    );
  }
}