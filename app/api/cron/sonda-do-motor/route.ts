import { NextRequest, NextResponse } from 'next/server'
import { serviceClient } from '@/app/api/admin/_shared/db'
import { sondar3112 } from '@/lib/cinematic/sondaDoMotor3112'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store' // sem isto o Next devolve para sempre a primeira resposta do banco a uma leitura de endereço igual
export const maxDuration = 55

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== 'Bearer ' + secret) return NextResponse.json({ ok: false }, { status: 401 })
  const db = serviceClient()
  const estado = db ? await sondar3112(db, process.env.FAL_KEY ?? '').catch(() => 'indisponivel') : 'indisponivel'
  return NextResponse.json({ estado }, { status: estado === 'indisponivel' ? 503 : 200 })
}
