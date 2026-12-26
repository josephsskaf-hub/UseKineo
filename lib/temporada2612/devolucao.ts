// TEMPORADA-2612 — o dinheiro voltou: a fila daquele pedido para. Duas portas, a mesma conta: o aviso da Stripe, na hora, e a pergunta que o cron faz a ela antes de gravar qualquer
// episódio pago. O aviso pode não estar ligado no painel da Stripe, ou se perder; a pergunta não depende dele. Nada do que já foi entregue é apagado, e o episódio que já foi cobrado do
// fornecedor termina e é entregue. Aqui ninguém devolve dinheiro: isso é de gente, na Stripe.
import type Stripe from 'stripe'
import type { SupabaseClient } from '@supabase/supabase-js'
import { writeServerEvent } from '@/lib/serverEvents'
import { PACOTE_DA_TEMPORADA } from './compra'
import { ORDERS } from './pedido'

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
  // Contestada e devolvida só em parte: o banco ainda espera resposta.
  const contestado = c.disputed === true
  return c.amount_refunded > 0 || contestado ? { motivo: contestado && c.refunded !== true ? 'disputed' : 'refunded', valor: c.amount_refunded, contestado } : null
}

export type PedidoPago = { id: string; user_id: string; stripe_session_id: string | null }
/** parado = parou agora · ja = continua parado por isto · religado = isto já foi tratado, e a CEO religou o pedido depois · falhou = não valeu, e tenta-se de novo. */
export type Parada = 'parado' | 'ja' | 'religado' | 'falhou'
const DO_BANCO: Record<string, Parada> = { stopped: 'parado', held: 'ja', released: 'religado' }
/** Uma transação só, com o pedido travado (migrations_pending/2026-12-26_temporada_devolucao_2612): solta o que não foi cobrado, para o pedido, e fecha a porta de cobrança e de refeito.
 *  Em passos separados sobrava brecha entre um e outro. */
export async function pararPedido2612(db: SupabaseClient, p: PedidoPago, v: Volta): Promise<Parada> {
  const { data, error } = await db.rpc('season_money_back_2612', { p_order: p.id, p_kind: v.motivo, p_amount: v.valor, p_disputed: v.contestado }), z = error ? undefined : DO_BANCO[String(data)]
  if (!z) { console.error('[temporada] money back:', p.id, error?.message ?? String(data)); return 'falhou' }
  // Só para quem olha de fora: quem manda é o pedido no banco.
  if (z === 'parado') await writeServerEvent({ name: EVENTO_DINHEIRO_VOLTOU, userId: p.user_id, path: 'lib/temporada2612/devolucao', sessionId: p.id, metadata: { order_id: p.id, stripe_session_id: p.stripe_session_id, kind: v.motivo, amount: v.valor, disputed: v.contestado } }).catch(() => false)
  return z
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

const JUNTOS = 5, ATIVOS = 100, PARADOS = 50, PRONTOS_POR_VEZ = 20, PRONTO_VALE_MS = 60 * 24 * 3600_000
export type Conferencia = { /** Os pedidos pagos cujo dinheiro está aqui, confirmado agora: só estes podem ser gravados nesta passada. */ emDia: ReadonlySet<string>; parados: number; semLer: number }
/** Antes de gravar: o dinheiro de cada pedido pago ainda está aqui? Quem não deu para confirmar espera a próxima hora; nunca é gravado no escuro. */
export async function conferirDevolucoes(db: SupabaseClient, stripe: StripeDaVolta, agora = Date.now()): Promise<Conferencia> {
  const emDia = new Set<string>(), r = { emDia, parados: 0, semLer: 0 }, base = () => db.from(ORDERS).select('id, user_id, stripe_session_id').not('stripe_session_id', 'is', null)
  const [ativos, parados, prontos] = await Promise.all([
    base().eq('status', 'active').order('next_run_at', { ascending: true, nullsFirst: true }).range(0, ATIVOS - 1),
    // Sem os que já pararam por devolução: muitos deles esconderiam os outros.
    base().eq('status', 'paused').or('pause_reason.is.null,pause_reason.neq.refunded').order('updated_at', { ascending: false }).range(0, PARADOS - 1),
    // A temporada pronta só voltaria à fila por um refeito: um pouco de cada vez, a cada hora outra parte.
    base().eq('status', 'completed').gte('updated_at', new Date(agora - PRONTO_VALE_MS).toISOString()).order('id', { ascending: true }).range(0, 999)])
  if (ativos.error) throw new Error(ativos.error.message)
  const fim = (prontos.data ?? []) as PedidoPago[], de = fim.length ? Math.floor(agora / 3600_000) * PRONTOS_POR_VEZ % fim.length : 0
  const l = [...(ativos.data ?? []), ...(parados.data ?? []), ...[...fim, ...fim].slice(de, de + Math.min(PRONTOS_POR_VEZ, fim.length))] as PedidoPago[]
  const um = async (p: PedidoPago) => {
    try {
      const v = dinheiroDeVolta((await stripe.checkout.sessions.retrieve(p.stripe_session_id!, { expand: ['payment_intent.latest_charge'] })).payment_intent)
      if (v === 'nao_sei') { r.semLer++; return }
      if (!v) { emDia.add(p.id); return }
      const z = await pararPedido2612(db, p, v)
      if (z === 'parado') r.parados++; else if (z === 'religado') emDia.add(p.id); else if (z === 'falhou') r.semLer++
    } catch (e) { r.semLer++; console.error('[temporada] money back read:', p.id, e instanceof Error ? e.message : String(e)) }
  }
  for (let i = 0; i < l.length; i += JUNTOS) await Promise.all(l.slice(i, i + JUNTOS).map(um))
  return r
}
