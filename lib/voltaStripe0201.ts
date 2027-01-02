import type { SupabaseClient } from '@supabase/supabase-js'

const telas = new Set(['/pricing', '/studio', '/studio/create', '/studio/film-ready', '/create/film', '/generate', '/film-complete'])
const limiteMs = 1800

// O envio consulta a política antes de preparar as cenas e na reserva atômica.
// Só compartilha a leitura entre essas duas chamadas do mesmo Request.
const pedidos = new WeakMap<Headers, { user: string; prova: Promise<boolean> }>()

export function voltouSemPagar(db: SupabaseClient, user: string, headers: Headers) {
  const anterior = pedidos.get(headers)
  if (anterior?.user === user) return anterior.prova
  const prova = conferir(db, user).catch(() => false)
  pedidos.set(headers, { user, prova })
  return prova
}

async function conferir(db: SupabaseClient, user: string): Promise<boolean> {
  const { data: inicio, error } = await db.from('events').select('created_at,session_id,metadata')
    .eq('user_id', user).eq('name', 'checkout_started').eq('path', '/api/stripe/checkout')
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  const id = inicio?.metadata?.stripe_session_id
  const criado = Date.parse(inicio?.created_at)
  if (error || !inicio?.session_id || typeof id !== 'string' || !/^cs_[a-zA-Z0-9_]+$/.test(id) ||
      !Number.isFinite(criado) || Date.now() - criado < 20_000) return false

  // Uma visita comum aos planos não prova uma saída. A volta explícita pelo
  // cancel_url também funciona quando o navegador perdeu o evento de saída.
  const houveVolta = async () => {
    const { data, error } = await db.from('events').select('name,path,created_at')
      .eq('user_id', user).eq('session_id', inicio.session_id).gt('created_at', inicio.created_at)
      .in('name', ['checkout_cancelled', 'plans_return_shown', 'visit_tab_hidden', 'visit_page_seen'])
      .order('created_at', { ascending: true }).limit(100)
    if (error || !data) return false
    let saida = Infinity
    for (const evento of data) {
      const quando = Date.parse(evento.created_at)
      if (evento.path === '/checkout/cancelled' &&
          (evento.name === 'checkout_cancelled' || evento.name === 'plans_return_shown')) return true
      if (evento.name === 'visit_tab_hidden') saida = quando
      if (evento.name === 'visit_page_seen') {
        if (quando > saida && telas.has(evento.path)) return true
        saida = Infinity
      }
    }
    return false
  }
  if (!await houveVolta()) {
    // O registro da volta e a consulta da oferta podem sair no mesmo instante.
    if (Date.now() - criado > 30 * 60_000) return false
    await new Promise(resolve => setTimeout(resolve, 500))
    if (!await houveVolta()) return false
  }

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
