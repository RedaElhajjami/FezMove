import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/app/api/_lib/auth'
import { prisma } from '@/app/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authUser = getAuthUser(request)

    if (!authUser || authUser.role !== 'CHAUFFEUR') {
      return NextResponse.json({ error: 'Non authentifie' }, { status: 401 })
    }

    const chauffeur = await prisma.chauffeur.findUnique({
      where: { userId: authUser.id },
      include: {
        user: {
          select: { id: true, nom: true, prenom: true, email: true },
        },
        bus: {
          include: { ligne: true },
        },
      },
    })

    if (!chauffeur) {
      return NextResponse.json({ error: 'Chauffeur introuvable' }, { status: 404 })
    }

    const histories = await prisma.serviceHistory.findMany({
      where: { chauffeurId: chauffeur.id },
      orderBy: { debut: 'desc' },
      take: 10,
    })
    const busIds = histories.flatMap((history) => (history.busId ? [history.busId] : []))
    const ligneIds = histories.flatMap((history) => (history.ligneId ? [history.ligneId] : []))
    const [buses, lignes] = await Promise.all([
      prisma.bus.findMany({ where: { id: { in: busIds } }, select: { id: true, numero: true } }),
      prisma.ligne.findMany({ where: { id: { in: ligneIds } }, select: { id: true, nom: true } }),
    ])
    const busById = new Map(buses.map((bus) => [bus.id, bus.numero]))
    const ligneById = new Map(lignes.map((ligne) => [ligne.id, ligne.nom]))

    return NextResponse.json({
      ...chauffeur,
      historique: histories.map((history) => ({
        id: history.id,
        debut: history.debut,
        fin: history.fin,
        dureeMinutes: history.fin
          ? Math.max(0, Math.floor((history.fin.getTime() - history.debut.getTime()) / 60000))
          : null,
        ligneNom: history.ligneId ? ligneById.get(history.ligneId) ?? '' : '',
        busNumero: history.busId ? busById.get(history.busId) ?? '' : '',
      })),
    })
  } catch {
    return NextResponse.json({ error: 'Impossible de charger le profil chauffeur' }, { status: 500 })
  }
}
