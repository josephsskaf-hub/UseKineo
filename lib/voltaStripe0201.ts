import type { SupabaseClient } from '@supabase/supabase-js'
import { createHmac, timingSafeEqual } from 'node:crypto'

const limiteMs = 1800
const evento = 'second_free_returned_0201'
const telas = new Set(['/pricing', '/studio', '/studio/create', '/studio/film-ready', '/create/film', '/generate', '/film-complete', '/library'])

function assinar(chave: string, ...campos: string[]) {
  return createHmac('sha256', chave).update(JSON.stringify(['volta-0201', ...campos])).digest('hex')
}

// Ainda não existe cs_ ao criar a sessão. O cancel_url leva um código estável
// por chave de idempotência. Só após a resposta vinculamos o código ao cs_ real.
export function cancelamento0201(url: string, user: string, key: string) {
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!chave) return url
  const destino = new URL(url)
  destino.searchParams.set('volta0201', assinar(chave, 'cancel', user, key))
  return destino.href
}

export function assinaturas0201(user: string, aba: string | null, id: string, cancel: string | null,
  referer: string | null, clique: string | null) {
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!chave || !aba || !cancel) return {}
  try {
    const destino = new URL(cancel)
    const token = destino.searchParams.get('volta0201')
    if (!token) return {}
    const origem = referer ? new URL(referer) : null
    return {
      cancelamento_0201: assinar(chave, 'cancelamento', user, aba, id, destino.pathname, token),
      ...(origem?.origin === destino.origin && telas.has(origem.pathname) && clique && /^[a-f0-9-]{36}$/.test(clique)
        ? { saida_0201: assinar(chave, 'voltar', user, aba, id, origem.pathname, clique) } : {}),
    }
  } catch { return {} }
}

async function ultimaSessao(db: SupabaseClient, user: string) {
  const { data, error } = await db.from('events').select('created_at,session_id,metadata')
    .eq('user_id', user).eq('name', 'checkout_started').eq('path', '/api/stripe/checkout')
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  const id = data?.metadata?.stripe_session_id
  const criado = Date.parse(data?.created_at)
  if (error || !data?.session_id || typeof id !== 'string' || !/^cs_[a-zA-Z0-9_]+$/.test(id) ||
      !Number.isFinite(criado)) return null
  return { id, criado, inicio: data }
}

// A PK de events arbitra dois POSTs concorrentes, mesmo por caminhos distintos.
function recibo(chave: string, id: string) {
  const h = assinar(chave, evento, id)
  return [h.slice(0,8), h.slice(8,12), h.slice(12,16), h.slice(16,20), h.slice(20,32)].join('-')
}

export async function registrarVolta0201(db: SupabaseClient, user: string, req: import('next/server').NextRequest) {
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  const origem = req.headers.get('origin')
  const pagina = new URL(req.headers.get('referer') || '')
  const token = req.headers.get('x-kineo-volta')
  if (!chave || pagina.origin !== origem || origem !== req.nextUrl.origin || !token || !/^[a-f0-9-]{36,64}$/.test(token)) return null
  const sessao = await ultimaSessao(db, user)
  if (!sessao || req.cookies.get('kineo_checkout_session')?.value !== sessao.id ||
      req.cookies.get('kineo_event_session_id')?.value !== sessao.inicio.session_id) return null
  const { id, inicio } = sessao
  const cancelou = pagina.searchParams.get('volta0201') === token
  const assinatura = cancelou ? inicio.metadata.cancelamento_0201 : inicio.metadata.saida_0201
  const esperada = assinar(chave, cancelou ? 'cancelamento' : 'voltar', user, inicio.session_id, id, pagina.pathname, token)
  if (typeof assinatura !== 'string' || !/^[a-f0-9]{64}$/.test(assinatura) ||
      !timingSafeEqual(Buffer.from(assinatura), Buffer.from(esperada))) return null
  const { error } = await db.from('events').insert({
    id: recibo(chave, id), name: evento, user_id: user, session_id: inicio.session_id,
    path: '/api/second-free', metadata: { via: cancelou ? 'cancel' : 'back' },
  })
  return error ? null : Math.max(0, sessao.criado + 20_000 - Date.now())
}

export async function voltouSemPagar(db: SupabaseClient, user: string) {
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  const sessao = await ultimaSessao(db, user)
  if (!chave || !sessao || Date.now() - sessao.criado < 20_000) return false
  const { id, inicio } = sessao
  const { data, error } = await db.from('events').select('id')
    .eq('id', recibo(chave, id)).eq('user_id', user).eq('session_id', inicio.session_id)
    .eq('name', evento).eq('path', '/api/second-free').gt('created_at', inicio.created_at).maybeSingle()
  if (error || !data) return false

  // Consulta nova inclusive na reserva, mesmo que a pré-verificação tenha passado.
  const { stripe } = await import('@/lib/stripe')
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const session = await Promise.race([
      stripe.checkout.sessions.retrieve(id, {}, { timeout: limiteMs, maxNetworkRetries: 0 }),
      new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), limiteMs) }),
    ])
    return !!session && session.id === id && session.metadata?.supabase_user_id === user &&
      session.created * 1000 <= Date.now() - 20_000 &&
      (session.status === 'open' || session.status === 'expired') && session.payment_status === 'unpaid'
  } finally { clearTimeout(timer) }
}
