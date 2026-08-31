import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/app/lib/db'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params
    const id = Number(rawId)
    const { action } = await req.json()

    if (action !== 'start' && action !== 'stop') {
      return NextResponse.json({ error: 'Action invalide' }, { status: 400 })
    }

    const now = new Date()
    const chauffeur = await prisma.chauffeur.findUnique({
      where: { id },
      include: { bus: { include: { ligne: true } } },
    })

    if (!chauffeur) {
      return NextResponse.json({ error: 'Chauffeur introuvable' }, { status: 404 })
    }

    if (action === 'start') {
      const updated = await prisma.chauffeur.update({
        where: { id },
        data: {
          enService: true,
          debutService: now,
          finService: null,
        },
      })

      await Promise.all([
        prisma.serviceHistory.create({
          data: {
            debut: now,
            chauffeurId: id,
            busId: chauffeur.busId,
            ligneId: chauffeur.bus.ligneId,
          },
        }),
        prisma.bus.update({
          where: { id: chauffeur.busId },
          data: { statut: 'EN_MARCHE' },
        }),
      ])

      return NextResponse.json(updated)
    }

    const updated = await prisma.chauffeur.update({
      where: { id },
      data: {
        enService: false,
        finService: now,
      },
    })

    const openHistory = await prisma.serviceHistory.findFirst({
      where: { chauffeurId: id, fin: null },
      orderBy: { debut: 'desc' },
    })

    await Promise.all([
      openHistory
        ? prisma.serviceHistory.update({ where: { id: openHistory.id }, data: { fin: now } })
        : Promise.resolve(),
      prisma.bus.update({
        where: { id: chauffeur.busId },
        data: { statut: 'ARRETE' },
      }),
    ])

    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Impossible de modifier le service' }, { status: 500 })
  }
}
