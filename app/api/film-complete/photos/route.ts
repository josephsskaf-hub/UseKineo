import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { portaDoFilmeAtiva } from '@/lib/growth/portaDoFilme2912'
import { continuacaoVisivel, CONTINUACAO_RELEASE_2412 } from '@/lib/growth/continuacaoRelease2412'
import { filmCompleteAdmin } from '@/lib/filmComplete/server'
import { fotosDaPorta, SEM_FOTOS } from '@/lib/filmComplete/fotosDaPorta2912'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 60

export async function POST(req: NextRequest) {
  const reply = (body = SEM_FOTOS, status = 200) =>
    NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
  try {
    const origin = req.headers.get('origin')
    if ((origin && origin !== req.nextUrl.origin) || req.headers.get('sec-fetch-site') === 'cross-site') return reply(SEM_FOTOS, 403)
    const { data: { user }, error } = await createClient().auth.getUser()
    if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
    if (error || !user) return reply(SEM_FOTOS, 401)
    const casa = contaDaCasaExata(user.email)
    if (!portaDoFilmeAtiva(casa) || !continuacaoVisivel(CONTINUACAO_RELEASE_2412, casa)) return reply()
    const body = await req.json().catch(() => null)
    if (typeof body?.videoId !== 'string' || (body.readOnly !== undefined && typeof body.readOnly !== 'boolean')) return reply()
    const db = filmCompleteAdmin()
    return db ? reply(await fotosDaPorta(db, user.id, body.videoId.toLowerCase(), body.readOnly === true)) : reply()
  } catch { return reply() }
}
