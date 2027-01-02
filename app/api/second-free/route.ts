import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { accountSuspended } from '@/lib/safety/accountSuspension'
import { filmCompleteAdmin } from '@/lib/filmComplete/server'
import { segundoAberto, SEGUNDO_NA_VOLTA_0201 } from '@/lib/segundoNaVolta0201'
import { segundoNaVolta } from '@/lib/segundoNaVolta0201Server'

export async function GET(req: NextRequest) {
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!segundoAberto()) return NextResponse.json({}, { status:404, headers })
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    const db = filmCompleteAdmin()
    if (db && user && !error && !accountSuspended(user) && await segundoNaVolta(db,user,req.headers))
      return NextResponse.json({ actor:user.id }, { headers })
  } catch { /* informação incompleta nunca vira oferta */ }
  return NextResponse.json({}, { headers })
}

export async function POST(req: NextRequest) {
  const headers = { 'Cache-Control': 'private, no-store' }
  if (SEGUNDO_NA_VOLTA_0201 !== 'public') return NextResponse.json({}, { status:404, headers })
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    const db = filmCompleteAdmin()
    if (db && user && !error && !accountSuspended(user)) {
      const { registrarVolta0201 } = await import('@/lib/voltaStripe0201')
      const waitMs = await registrarVolta0201(db, user.id, req)
      if (waitMs !== null) return NextResponse.json({ waitMs }, { headers })
    }
  } catch { /* a página de volta continua disponível */ }
  return NextResponse.json({}, { status: 403, headers })
}
