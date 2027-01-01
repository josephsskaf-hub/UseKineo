import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
// KINEO-COPIA-LIMPA-0712 · ajuste de encaixe (CEO 07/12 14:15) — o contrato da TELA (OFERTA_MESMO_FILME_0712,
// SameFilmDownloadOffer), por video_id. Chave COPIA_LIMPA_NO_RENDER_0712 em 'off' = sempre "unavailable", sem ler nada.
//
//   GET  ?video_id=<id>     → 200 { video_id, status: 'stored' | 'reexport' | 'unavailable', checkout_ready }
//                             503 { video_id, error } quando uma leitura falha (nunca vira "unavailable" nem "não existe")
//   POST { session_id }     → a volta do pagamento: 200 { video_id, url, expira_em_s } só para o filme do RECIBO desta
//                             sessão Stripe · 202 { status:'awaiting_payment' | 'pending', retry_after_ms } · 404 · 503
// O usuário vem SÓ de auth.getUser(). Pago = recibo gravado pelo webhook (dono + filme + sessão). Sem débito, sem preço.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { writeServerEvent } from '@/lib/serverEvents'
import { COPIA_LIMPA_NA_HORA_0101, EVENTO_ENTREGUE_0712, URL_ASSINADA_SEGUNDOS_0712 } from '@/lib/copiaLimpa0712'
import { ErroDeLeitura0712, adminCopiaLimpa0712, chaveValePara, entregarPorSessao0712, estadoDoFilme0712 } from '@/lib/copiaLimpa0712Server'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const semCache = { 'Cache-Control': 'no-store' }
const SESSAO_STRIPE = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/

async function usuario() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user ?? null
}

export async function GET(req: NextRequest) {
  const videoId = (req.nextUrl.searchParams.get('video_id') ?? '').slice(0, 64)
  const user = await usuario()
  if (!user) return NextResponse.json({ video_id: videoId, error: 'login' }, { status: 401, headers: semCache })
  try {
    const admin = chaveValePara(user.email) ? adminCopiaLimpa0712() : null
    const estado = await estadoDoFilme0712({ admin, userId: user.id, email: user.email, videoId })
    return NextResponse.json(estado, { headers: semCache })
  } catch (e) {
    const motivo = e instanceof ErroDeLeitura0712 ? e.message : 'erro'
    return NextResponse.json({ video_id: videoId, error: 'read_failed', reason: motivo }, { status: 503, headers: semCache })
  }
}

export async function POST(req: NextRequest) {
  const user = await usuario()
  if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
  if (!user) return NextResponse.json({ error: 'login' }, { status: 401, headers: semCache })
  const body = (await req.json().catch(() => null)) as { session_id?: unknown } | null
  const sessionId = typeof body?.session_id === 'string' && SESSAO_STRIPE.test(body.session_id) ? body.session_id : null
  if (!sessionId) return NextResponse.json({ error: 'session' }, { status: 404, headers: semCache })
  try {
    const admin = chaveValePara(user.email) ? adminCopiaLimpa0712() : null
    const r = await entregarPorSessao0712({ admin, userId: user.id, email: user.email, stripeSessionId: sessionId })
    if (r.resultado === 'desligada') return NextResponse.json({ error: 'off' }, { status: 404, headers: semCache })
    if (r.resultado === 'indisponivel') return NextResponse.json({ error: 'unavailable' }, { status: 404, headers: semCache })
    if (r.resultado === 'aguardando_pagamento') return NextResponse.json({ status: 'awaiting_payment', retry_after_ms: 3000 }, { status: 202, headers: semCache })
    if (r.resultado !== 'pronta') return NextResponse.json({ status: 'pending', retry_after_ms: 5000,
      ...(r.resultado === 'atrasada' ? { delayed: true, on_demand: true } : COPIA_LIMPA_NA_HORA_0101 === 'on' ? { on_demand: true } : {}) }, { status: 202, headers: semCache })
    await writeServerEvent({ name: EVENTO_ENTREGUE_0712, userId: user.id, sessionId: r.videoId, path: '/api/compose/clean-copy', metadata: { video_id: r.videoId, via: 'recibo' } })
    return NextResponse.json({ video_id: r.videoId, url: r.url, expira_em_s: URL_ASSINADA_SEGUNDOS_0712 }, { headers: semCache })
  } catch (e) {
    const motivo = e instanceof ErroDeLeitura0712 ? e.message : 'erro'
    return NextResponse.json({ error: 'read_failed', reason: motivo,
      ...(COPIA_LIMPA_NA_HORA_0101 === 'on' ? { retry_after_ms: 3000 } : {}) }, { status: 503, headers: semCache })
  }
}
