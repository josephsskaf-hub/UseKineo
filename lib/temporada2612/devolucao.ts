// TEMPORADA-2612 — o dinheiro voltou: a fila daquele pedido para. Duas portas, a mesma conta: o aviso da Stripe, na hora, e a pergunta que o cron faz a ela antes de gravar qualquer
// episódio pago. O aviso pode não estar ligado no painel da Stripe, ou se perder; a pergunta não depende dele. Nada do que já foi entregue é apagado, e o episódio que já foi cobrado do
// fornecedor termina e é entregue. Aqui ninguém devolve dinheiro: isso é de gente, na Stripe.
import type Stripe from 'stripe'
import type { SupabaseClient } from '@supabase/supabase-js'
import { writeServerEvent } from '@/lib/serverEvents'
import { PACOTE_DA_TEMPORADA } from './compra'
import { ORDERS, RUNS, VIVAS } from './pedido'

export const EVENTO_DINHEIRO_VOLTOU = 'season_money_back'
export type MotivoDaVolta = 'refunded' | 'disputed'
export const foiDevolvido = (motivo: string | null | undefined): motivo is MotivoDaVolta => motivo === 'refunded' || motivo === 'disputed'
/** Quanto voltou, na menor unidade da moeda. Devolução de uma parte também para a fila: é o jeito de encerrar pelo caminho. */
export type Volta = { motivo: MotivoDaVolta; valor: number; contestado: boolean }
type Intencao = Pick<Stripe.PaymentIntent, 'latest_charge'>
/** null = o dinheiro está aqui · 'nao_sei' = a resposta não traz a cobrança, e nada se conclui. */
export function dinheiroDeVolta(pi: Intencao | string | null | undefined): Volta | null | 'nao_sei' {
  const c = pi && typeof pi === 'object' ? pi.latest_charge : null
  if (!c || typeof c !== 'object' || !Number.isInteger(c.amount_refunded)) return 'nao_sei'
  const contestado = c.disputed === true
  return c.amount_refunded > 0 || contestado ? { motivo: c.amount_refunded > 0 ? 'refunded' : 'disputed', valor: c.amount_refunded, contestado } : null
}

export type PedidoPago = { id: string; user_id: string; stripe_session_id: string | null }
/** parado = parou agora · ja = esta volta já tinha sido tratada; se a CEO religou o pedido depois dela, continua ligado · falhou = alguma parte não gravou, e tenta-se de novo. */
export type Parada = 'parado' | 'ja' | 'falhou'
export async function pararPedido2612(db: SupabaseClient, p: PedidoPago, v: Volta): Promise<Parada> {
  const falhou = (onde: string, m: string): Parada => { console.error('[temporada] money back:', onde, p.id, m); return 'falhou' }
  const antes = await db.from('events').select('metadata').eq('name', EVENTO_DINHEIRO_VOLTOU).eq('session_id', p.id).order('created_at', { ascending: false }).limit(1)
  if (antes.error) return falhou('read', antes.error.message)
  const m = (antes.data?.[0] as { metadata?: { amount?: unknown; disputed?: unknown } | null } | undefined)?.metadata
  if (m && v.valor <= Number(m.amount ?? 0) && (!v.contestado || m.disputed === true)) return 'ja'
  // 1. O pedido, primeiro: dele em diante nenhum episódio nasce (season_open_run_2612 só abre pedido ativo). O que já acabou continua acabado.
  const parou = await db.from(ORDERS).update({ status: 'paused', pause_reason: v.motivo, next_run_at: null, updated_at: new Date().toISOString() }).eq('id', p.id).in('status', ['active', 'paused']).select('id')
  if (parou.error) return falhou('pause', parou.error.message)
  // 2. O que nasceu e ainda não foi cobrado do fornecedor: sem a reserva, a rota do filme não consegue cobrar, e nada é gravado. Vale também para o filme guardado à espera de saldo. A
  //    cobrança que chega no mesmo instante é resolvida no banco: pedido parado por dinheiro devolvido não aceita débito novo (migrations_pending/2026-12-26_temporada_devolucao_2612).
  const soltos = () => db.from(RUNS).select('id').eq('order_id', p.id).in('status', VIVAS as string[]).eq('reserve', 'reserved')
  const l = await soltos()
  if (l.error) return falhou('runs', l.error.message)
  for (const r of (l.data ?? []) as { id: string }[]) { const f = await db.rpc('season_close_run_2612', { p_run: r.id, p_error: 'order_' + v.motivo, p_lost: false }); if (f.error) console.error('[temporada] money back: close', r.id, f.error.message) }
  // Resposta perdida ou recusa: o que decide é o que ficou no banco.
  const sobra = await soltos()
  if (sobra.error || (sobra.data ?? []).length) return falhou('left', sobra.error?.message ?? String((sobra.data ?? []).length))
  // 3. Nenhum refeito de graça: a temporada já entregue não volta para a fila. Só depois de fechar: fechar um refeito devolve a vez dele.
  const o = await db.from(ORDERS).select('remakes_used, remakes_max, episodes_delivered').eq('id', p.id).maybeSingle(), x = o.data as { remakes_used: number; remakes_max: number; episodes_delivered: number } | null
  if (o.error || !x) return falhou('order', o.error?.message ?? 'missing')
  if (x.remakes_max > x.remakes_used) {
    const t = await db.from(ORDERS).update({ remakes_max: x.remakes_used }).eq('id', p.id).eq('remakes_used', x.remakes_used).select('id')
    if (t.error || !(t.data ?? []).length) return falhou('remakes', t.error?.message ?? 'moved')
  }
  // 4. Só fica escrito quando tudo valeu: é isto que diz "já tratada".
  const escrito = await writeServerEvent({ name: EVENTO_DINHEIRO_VOLTOU, userId: p.user_id, path: 'lib/temporada2612/devolucao', sessionId: p.id, metadata: { order_id: p.id, stripe_session_id: p.stripe_session_id, kind: v.motivo, amount: v.valor, disputed: v.contestado, delivered: x.episodes_delivered } }).catch(() => false)
  return escrito ? 'parado' : falhou('event', 'not written')
}

/** Só o que se usa da Stripe. */
export type StripeDaVolta = { checkout: { sessions: { retrieve: (id: string, o: { expand: string[] }) => Promise<Pick<Stripe.Checkout.Session, 'payment_intent'>> } }; paymentIntents: { retrieve: (id: string, o: { expand: string[] }) => Promise<Pick<Stripe.PaymentIntent, 'latest_charge' | 'metadata'>> } }
export type StripeDoAviso = StripeDaVolta & { checkout: { sessions: { list: (o: { payment_intent: string; limit: number }) => Promise<{ data: Pick<Stripe.Checkout.Session, 'id'>[] }> } } }
/** O aviso da Stripe: devolução ou contestação de uma cobrança. nao_e = não é de temporada · sem_pedido = o pedido ainda não nasceu, e a pergunta do cron o encontra antes de gravar. */
export async function avisoDeVolta2612(db: SupabaseClient, stripe: StripeDoAviso, objeto: { payment_intent?: unknown }): Promise<Parada | 'nao_e' | 'sem_pedido'> {
  const pi = objeto.payment_intent, id = typeof pi === 'string' ? pi : (pi as { id?: unknown } | null | undefined)?.id
  if (typeof id !== 'string' || !id) return 'nao_e'
  // O que vale é o estado de agora na Stripe, não o que o aviso dizia quando saiu.
  const i = await stripe.paymentIntents.retrieve(id, { expand: ['latest_charge'] })
  if (i.metadata?.pack !== PACOTE_DA_TEMPORADA) return 'nao_e'
  const v = dinheiroDeVolta(i)
  if (v === 'nao_sei') return 'falhou'
  if (!v) return 'ja'
  // O pedido é o desta cobrança, pela página em que ela foi paga. O carrinho não serve: comprado de novo depois de um cancelamento, ele já aponta para a compra nova.
  const sessao = (await stripe.checkout.sessions.list({ payment_intent: id, limit: 1 })).data[0]?.id
  if (!sessao) return 'falhou'
  const o = await db.from(ORDERS).select('id, user_id, stripe_session_id').eq('stripe_session_id', sessao).maybeSingle()
  if (o.error) return 'falhou'
  return o.data ? pararPedido2612(db, o.data as PedidoPago, v) : 'sem_pedido'
}

const JUNTOS = 5, ATIVOS = 100, PARADOS = 50, DEVOLVIDOS = 20, PRONTOS_POR_VEZ = 20, PRONTO_VALE_MS = 60 * 24 * 3600_000
export type Conferencia = { /** Os pedidos pagos cujo dinheiro está aqui, confirmado agora: só estes podem ser gravados nesta passada. */ emDia: ReadonlySet<string>; parados: number; semLer: number }
/** Antes de gravar: o dinheiro de cada pedido pago ainda está aqui? Quem não deu para confirmar espera a próxima hora; nunca é gravado no escuro. */
export async function conferirDevolucoes(db: SupabaseClient, stripe: StripeDaVolta, agora = Date.now()): Promise<Conferencia> {
  const emDia = new Set<string>(), r = { emDia, parados: 0, semLer: 0 }, base = () => db.from(ORDERS).select('id, user_id, stripe_session_id').not('stripe_session_id', 'is', null)
  const [ativos, parados, devolvidos, prontos] = await Promise.all([
    base().eq('status', 'active').order('next_run_at', { ascending: true, nullsFirst: true }).range(0, ATIVOS - 1),
    // Os que esperam gente, e à parte os que já pararam por devolução: muitos destes não escondem aqueles, e os recentes voltam aqui para terminar o que faltou.
    base().eq('status', 'paused').or('pause_reason.is.null,pause_reason.not.in.(refunded,disputed)').order('updated_at', { ascending: false }).range(0, PARADOS - 1),
    base().eq('status', 'paused').in('pause_reason', ['refunded', 'disputed']).order('updated_at', { ascending: false }).range(0, DEVOLVIDOS - 1),
    // A temporada pronta só voltaria à fila por um refeito: um pouco de cada vez, a cada hora outra parte.
    base().eq('status', 'completed').gte('updated_at', new Date(agora - PRONTO_VALE_MS).toISOString()).order('id', { ascending: true }).range(0, 999)])
  if (ativos.error) throw new Error(ativos.error.message)
  const fim = (prontos.data ?? []) as PedidoPago[], de = fim.length ? Math.floor(agora / 3600_000) * PRONTOS_POR_VEZ % fim.length : 0
  const l = [...(ativos.data ?? []), ...(parados.data ?? []), ...(devolvidos.data ?? []), ...[...fim, ...fim].slice(de, de + Math.min(PRONTOS_POR_VEZ, fim.length))] as PedidoPago[]
  const um = async (p: PedidoPago) => {
    try {
      const v = dinheiroDeVolta((await stripe.checkout.sessions.retrieve(p.stripe_session_id!, { expand: ['payment_intent.latest_charge'] })).payment_intent)
      if (v === 'nao_sei') { r.semLer++; return }
      if (!v) { emDia.add(p.id); return }
      const z = await pararPedido2612(db, p, v)
      if (z === 'parado') r.parados++; else if (z === 'ja') emDia.add(p.id); else r.semLer++
    } catch (e) { r.semLer++; console.error('[temporada] money back read:', p.id, e instanceof Error ? e.message : String(e)) }
  }
  for (let i = 0; i < l.length; i += JUNTOS) await Promise.all(l.slice(i, i + JUNTOS).map(um))
  return r
}
