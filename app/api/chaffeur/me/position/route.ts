import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/app/api/_lib/auth'
import { prisma } from '@/app/lib/db'

export async function PATCH(request: NextRequest) {
  try {
    const authUser = getAuthUser(request)

    if (!authUser || authUser.role !== 'CHAUFFEUR') {
      return NextResponse.json({ error: 'Non authentifie' }, { status: 401 })
    }

    const { latitude, longitude } = await request.json()

    if (!Number.isFinite(Number(latitude)) || !Number.isFinite(Number(longitude))) {
      return NextResponse.json({ error: 'Position GPS invalide' }, { status: 400 })
    }

    const chauffeur = await prisma.chauffeur.findUnique({
      where: { userId: authUser.id },
      include: { bus: true },
    })

    if (!chauffeur) {
      return NextResponse.json({ error: 'Chauffeur introuvable' }, { status: 404 })
    }

    const bus = await prisma.bus.update({
      where: { id: chauffeur.busId },
      data: {
        latitude: Number(latitude),
        longitude: Number(longitude),
        statut: chauffeur.enService ? 'EN_MARCHE' : chauffeur.bus.statut,
      },
      include: { ligne: true },
    })

    return NextResponse.json({ bus })
  } catch {
    return NextResponse.json({ error: 'Impossible de mettre a jour la position' }, { status: 500 })
  }
}
