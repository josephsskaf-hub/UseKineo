// TEMPORADA-2612 (T3) — quem sabe se uma página de pagamento foi paga é a Stripe. O aviso dela pode atrasar ou se perder: nestes casos o servidor pergunta, e só então o carrinho
// anda. Paga vira pedido; fechada sem pagamento solta a história; aberta, ou sem resposta, fica como está. Nada aqui decide pelo relógio.
import type Stripe from 'stripe'
import type { SupabaseClient } from '@supabase/supabase-js'
import { CARRINHO_COLUNAS, CARTS, lerCarrinho, pagarTemporada2612, soltarTemporada2612, type Carrinho } from './carrinho'

export type LerSessao = (id: string) => Promise<Stripe.Checkout.Session>
/** A página com o pagamento junto: é ele que diz se um meio lento (boleto, SEPA, Pix) ainda está a caminho ou falhou. */
export const lerNaStripe = (stripe: Stripe): LerSessao => id => stripe.checkout.sessions.retrieve(id, { expand: ['payment_intent'] })
/** aberta = ainda dá para pagar · paga · esperando = pagou por um meio lento, e o dinheiro não chegou · morta = expirou, ou o pagamento lento falhou · nao_sei = nada se decide. */
export type Fim = 'aberta' | 'paga' | 'esperando' | 'morta' | 'nao_sei'
export function fimDaPagina(s: Pick<Stripe.Checkout.Session, 'status' | 'payment_status' | 'payment_intent'>): Fim {
  if (s.status === 'open') return 'aberta'
  if (s.status === 'expired') return 'morta'
  if (s.status !== 'complete') return 'nao_sei'
  if (s.payment_status === 'paid') return 'paga'
  const p = s.payment_intent && typeof s.payment_intent === 'object' ? s.payment_intent.status : null
  return p === 'requires_payment_method' || p === 'canceled' ? 'morta' : p === null ? 'nao_sei' : 'esperando'
}
export type Destino = 'paga' | 'fechada' | 'fica'
/** O que a Stripe diz desta página, já feito no banco. */
export async function assentar(db: SupabaseClient, s: Stripe.Checkout.Session): Promise<Destino> {
  const f = fimDaPagina(s)
  if (f === 'morta') return await soltarTemporada2612(db, s) ? 'fechada' : 'fica'
  if (f === 'paga') { const p = await pagarTemporada2612(db, s); if (!p.ok) console.error('[temporada] settle:', p.erro); return p.ok ? 'paga' : 'fica' }
  return 'fica'
}
async function conciliar(db: SupabaseClient, c: Carrinho, ler: LerSessao): Promise<Destino> {
  if (!c.stripe_session_id) return 'fica'
  try { return await assentar(db, await ler(c.stripe_session_id)) } catch (e) { console.error('[temporada] session read:', e instanceof Error ? e.message : String(e)); return 'fica' }
}
/** A história está com outra pessoa. Está mesmo, ou a página dela já fechou e o aviso não chegou? true = algo mudou, e vale tentar de novo. */
export async function desocupar(db: SupabaseClient, historia: string, meu: string | null, ler: LerSessao): Promise<boolean> {
  const { data, error } = await db.from(CARTS).select(CARRINHO_COLUNAS).eq('story_id', historia).is('order_id', null).is('session_closed_at', null).not('stripe_session_id', 'is', null).limit(5)
  if (error) return false
  let mudou = false
  for (const c of (data ?? []).map(lerCarrinho)) if (c && c.id !== meu) { const d = await conciliar(db, c, ler); mudou = mudou || d === 'paga' || d === 'fechada' }
  return mudou
}
/** Toda página que já devia ter fim e ninguém contou. A Stripe fecha a página em 40 minutos; passou disso, pergunta-se. */
export const ESPERA_O_AVISO_MS = 50 * 60_000
export async function conciliarPendentes(db: SupabaseClient, ler: LerSessao, agora = Date.now()): Promise<{ vistas: number; pagas: number; fechadas: number }> {
  const r = { vistas: 0, pagas: 0, fechadas: 0 }, { data, error } = await db.from(CARTS).select(CARRINHO_COLUNAS).is('order_id', null).is('session_closed_at', null).not('stripe_session_id', 'is', null).lte('opened_at', new Date(agora - ESPERA_O_AVISO_MS).toISOString()).order('opened_at', { ascending: true }).limit(20)
  if (error) return r // sem a tabela, ou sem leitura: na próxima hora
  for (const c of (data ?? []).map(lerCarrinho)) if (c) { r.vistas++; const d = await conciliar(db, c, ler); if (d === 'paga') r.pagas++; if (d === 'fechada') r.fechadas++ }
  return r
}
