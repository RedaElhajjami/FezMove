import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/app/api/_lib/auth'
import { prisma } from '@/app/lib/db'
import { notifyUsers } from '@/app/lib/push'
import { getSettingNumber } from '@/app/lib/settings'

type IncidentType = 'PANNE' | 'PERTURBATION'

export async function POST(request: NextRequest) {
  try {
    const authUser = getAuthUser(request)

    if (!authUser || authUser.role !== 'CHAUFFEUR') {
      return NextResponse.json({ error: 'Non authentifie' }, { status: 401 })
    }

    const { type, message, arretId, retardMinutes } = await request.json() as {
      type?: IncidentType
      message?: string
      arretId?: number
      retardMinutes?: number
    }

    if (type !== 'PANNE' && type !== 'PERTURBATION') {
      return NextResponse.json({ error: 'Type de signalement invalide' }, { status: 400 })
    }

    const chauffeur = await prisma.chauffeur.findUnique({
      where: { userId: authUser.id },
      include: {
        user: { select: { nom: true, prenom: true } },
        bus: { include: { ligne: true } },
      },
    })

    if (!chauffeur) {
      return NextResponse.json({ error: 'Chauffeur introuvable' }, { status: 404 })
    }

    const now = new Date()
    const heure = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true },
    })

    const operations: Promise<unknown>[] = []

    if (admins.length > 0) {
      operations.push(
        notifyUsers(
          admins.map((admin) => admin.id),
          {
            titre: type === 'PANNE' ? 'Panne signalee' : 'Perturbation signalee',
            message:
              message?.trim() ||
              `${chauffeur.user.prenom} ${chauffeur.user.nom} a signale ${type === 'PANNE' ? 'une panne' : 'une perturbation'} sur le bus ${chauffeur.bus.numero}, ligne ${chauffeur.bus.ligne.numero}.`,
            type,
          }
        )
      )
    }

    if (type === 'PANNE') {
      operations.push(
        prisma.bus.update({
          where: { id: chauffeur.busId },
          data: { statut: 'EN_PANNE' },
        })
      )
    }

    if (arretId && retardMinutes != null) {
      const minutes = Number(retardMinutes)

      operations.push(
        prisma.retard.create({
          data: {
            busId: chauffeur.busId,
            arretId: Number(arretId),
            retardMinutes: minutes,
            heure,
          },
        })
      )

      // Alerte automatique si le retard depasse le seuil configure (Parametres)
      const seuil = await getSettingNumber('retardSeuilMinutes')
      if (minutes >= seuil && admins.length > 0) {
        operations.push(
          notifyUsers(
            admins.map((admin) => admin.id),
            {
              titre: 'Alerte retard important',
              message: `Bus ${chauffeur.bus.numero} (ligne ${chauffeur.bus.ligne.numero}) : ${minutes} min de retard signalees (seuil ${seuil} min).`,
              type: 'RETARD',
            }
          )
        )
      }
    }

    await Promise.all(operations)

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Impossible d enregistrer le signalement' }, { status: 500 })
  }
}
