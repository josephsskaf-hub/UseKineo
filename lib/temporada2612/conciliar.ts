// TEMPORADA-2612 (T3) — quem sabe se uma página de pagamento foi paga é a Stripe. O aviso dela pode atrasar ou se perder: nestes casos o servidor pergunta, e só então o carrinho
// anda. Paga vira pedido; fechada sem pagamento solta a história; aberta, ou sem resposta, fica como está. Nada aqui decide pelo relógio.
import type Stripe from 'stripe'
import type { SupabaseClient } from '@supabase/supabase-js'
import { writeServerEvent } from '@/lib/serverEvents'
import { entregarAviso } from './aviso'
import { CARRINHO_COLUNAS, CARTS, lerCarrinho, pagarTemporada2612, soltarTemporada2612, type Carrinho } from './carrinho'

export type LerSessao = (id: string) => Promise<Stripe.Checkout.Session>
/** A página com o pagamento junto: é ele que diz se um meio lento (boleto, SEPA, Pix) ainda está a caminho ou falhou. */
export const lerNaStripe = (stripe: Stripe): LerSessao => id => stripe.checkout.sessions.retrieve(id, { expand: ['payment_intent'] })
/** O que se pergunta à Stripe e o que se faz com o aviso que não chegou. */
export type Porta = { ler: LerSessao; avisar: (s: Stripe.Checkout.Session) => Promise<boolean> }
export const portaDaStripe = (stripe: Stripe): Porta => ({ ler: lerNaStripe(stripe), avisar: s => entregarAviso(stripe, s) })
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
/** O que a Stripe diz desta página, já feito no banco. Paga: primeiro pela porta do aviso, que registra tudo. Se o aviso não existe mais ou a porta recusou, o pedido nasce assim
 *  mesmo, porque quem pagou recebe, e fica escrito que o registro da venda precisa de gente. */
export async function assentar(db: SupabaseClient, s: Stripe.Checkout.Session, porta: Pick<Porta, 'avisar'>): Promise<Destino> {
  const f = fimDaPagina(s)
  if (f === 'morta') return await soltarTemporada2612(db, s) ? 'fechada' : 'fica'
  if (f !== 'paga') return 'fica'
  if (await porta.avisar(s).catch(e => { console.error('[temporada] notice:', e instanceof Error ? e.message : String(e)); return false })) return 'paga'
  const p = await pagarTemporada2612(db, s)
  await writeServerEvent({ name: 'season_payment_problem', userId: s.metadata?.supabase_user_id ?? null, path: 'lib/temporada2612/conciliar', sessionId: s.id, dedupeMinutes: 24 * 60, metadata: { stripe_session_id: s.id, season_cart: s.metadata?.season_cart ?? null, order: p.ok, error: p.ok ? 'delivered_without_notice' : p.erro.slice(0, 200) } }).catch(() => false)
  if (!p.ok) console.error('[temporada] settle:', p.erro)
  return p.ok ? 'paga' : 'fica'
}
async function conciliar(db: SupabaseClient, c: Carrinho, porta: Porta): Promise<Destino> {
  if (!c.stripe_session_id) return 'fica'
  try { return await assentar(db, await porta.ler(c.stripe_session_id), porta) } catch (e) { console.error('[temporada] session read:', e instanceof Error ? e.message : String(e)); return 'fica' }
}
/** A história está com outra pessoa. Está mesmo, ou a página dela já fechou e o aviso não chegou? true = algo mudou, e vale tentar de novo. */
export async function desocupar(db: SupabaseClient, historia: string, meu: string | null, porta: Porta): Promise<boolean> {
  const { data, error } = await db.from(CARTS).select(CARRINHO_COLUNAS).eq('story_id', historia).is('order_id', null).is('session_closed_at', null).not('stripe_session_id', 'is', null).limit(5)
  if (error) return false
  let mudou = false
  for (const c of (data ?? []).map(lerCarrinho)) if (c && c.id !== meu) { const d = await conciliar(db, c, porta); mudou = mudou || d === 'paga' || d === 'fechada' }
  return mudou
}
/** Toda página que já devia ter fim e ninguém contou. A Stripe fecha a página em 40 minutos; passou disso, pergunta-se. */
export const ESPERA_O_AVISO_MS = 50 * 60_000
const VENDA = 'payment_success'
const vendaRegistrada = async (db: SupabaseClient, sessao: string): Promise<boolean | null> => { const { data, error } = await db.from('events').select('id').eq('name', VENDA).contains('metadata', { stripe_session_id: sessao }).limit(1); return error ? null : (data ?? []).length > 0 }
/** O pedido foi entregue. A venda entrou nas contas? O aviso responde 200 mesmo quando só o registro falhou. Se falta, ele passa de novo pela mesma porta: o pedido já existe, e nada se
 *  entrega em dobro. Sem jeito, fica escrito para alguém olhar, e a conferência volta na próxima rodada. */
async function conferirRegistro(db: SupabaseClient, c: Carrinho, porta: Porta): Promise<boolean> {
  const s = c.stripe_session_id!
  let ha = await vendaRegistrada(db, s)
  if (ha === false) { await porta.ler(s).then(porta.avisar).catch(e => { console.error('[temporada] sale record:', e instanceof Error ? e.message : String(e)); return false }); ha = await vendaRegistrada(db, s) }
  if (ha) { const { error } = await db.rpc('season_cart_recorded_2612', { p_cart: c.id, p_session: s }); if (error) console.error('[temporada] sale mark:', error.message); return !error }
  if (ha === false) await writeServerEvent({ name: 'season_sale_unrecorded', userId: c.user_id, path: 'lib/temporada2612/conciliar', sessionId: s, dedupeMinutes: 24 * 60, metadata: { stripe_session_id: s, season_cart: c.id } }).catch(() => false)
  return false
}
/** A conta foi excluída com uma sessão ainda sem fim, e o carrinho foi junto: só o comprovante lembra dela. A Stripe diz como acabou. Devolve quantas viraram dinheiro a devolver;
 *  null = não deu para ler. */
async function conciliarSemCarrinho(db: SupabaseClient, porta: Porta, antes: string): Promise<number | null> {
  const { data, error } = await db.rpc('season_due_receipts_2612', { p_before: antes, p_limit: 20 })
  if (error) { console.error('[temporada] due receipts:', error.message); return null }
  let devidas = 0
  for (const r of (data ?? []) as { stripe_session_id: string }[]) try {
    const s = await porta.ler(r.stripe_session_id), f = fimDaPagina(s)
    if (f === 'paga') { const p = await pagarTemporada2612(db, s); if (!p.ok && p.semConta === 'refund_due') devidas++ }
    if (f === 'morta') await db.rpc('season_receipt_expired_2612', { p_session: r.stripe_session_id })
  } catch (e) { console.error('[temporada] receipt:', e instanceof Error ? e.message : String(e)) }
  return devidas
}
/** Dinheiro a devolver: fica escrito uma vez por dia, até alguém marcar na tabela que devolveu. Só gente devolve.
 *  A rodada começa depois da última que ficou escrita, segue pela chave e, chegando ao fim, volta ao começo, até 200. A posição vem dos próprios avisos: mesmo que a marca de "já lembrada"
 *  falhe por muitas rodadas, a vez anda e nenhuma fica escondida atrás das outras. Só conta como lembrada a que ficou escrita e marcada. null = não deu para ler, que não é o mesmo que nenhuma. */
const DEVOLVER = 'season_refund_due', LEMBRA_DE_NOVO_MS = 20 * 60 * 60_000, POR_PAGINA = 20, POR_RODADA = 200
type ADevolver = { stripe_session_id: string; cart_id: string; amount_minor: number; currency: string }
async function lembrarDevolucoes(db: SupabaseClient, agora: number): Promise<{ lembradas: number; /** Escritas que o banco não marcou: a rodada seguinte passa por elas de novo. */ semMarca: number } | null> {
  const velho = new Date(agora - LEMBRA_DE_NOVO_MS).toISOString(), r = { lembradas: 0, semMarca: 0 }
  const falhou = (m: string) => { console.error('[temporada] refunds due:', m); return null }
  const ultimo = await db.from('events').select('metadata').eq('name', DEVOLVER).order('created_at', { ascending: false }).limit(1)
  if (ultimo.error) return falhou(ultimo.error.message)
  const inicio = String((ultimo.data?.[0] as { metadata?: { stripe_session_id?: unknown } | null } | undefined)?.metadata?.stripe_session_id ?? '')
  let depois = inicio, voltou = inicio === ''
  for (let vistas = 0; vistas < POR_RODADA;) {
    const cabem = Math.min(POR_PAGINA, POR_RODADA - vistas)
    let q = db.from('season_receipts').select('stripe_session_id, cart_id, amount_minor, currency').eq('outcome', 'refund_due').or(`checked_at.is.null,checked_at.lt.${velho}`).gt('stripe_session_id', depois)
    if (voltou && inicio) q = q.lte('stripe_session_id', inicio)
    const { data, error } = await q.order('stripe_session_id', { ascending: true }).limit(cabem)
    if (error) return falhou(error.message)
    const l = (data ?? []) as ADevolver[]
    vistas += l.length
    for (const x of l) {
      const escrito = await writeServerEvent({ name: DEVOLVER, userId: null, path: 'lib/temporada2612/conciliar', sessionId: x.stripe_session_id, dedupeMinutes: LEMBRA_DE_NOVO_MS / 60_000, metadata: { stripe_session_id: x.stripe_session_id, season_cart: x.cart_id, amount: x.amount_minor, currency: x.currency } }).catch(() => false)
      if (!escrito) continue
      const m = await db.rpc('season_refund_reminded_2612', { p_session: x.stripe_session_id })
      if (!m.error && m.data === true) r.lembradas++; else r.semMarca++
    }
    if (l.length === cabem) { depois = l[l.length - 1].stripe_session_id; continue }
    if (voltou) break
    voltou = true; depois = ''
  }
  if (r.semMarca) console.error('[temporada] refunds written but not marked:', r.semMarca)
  return r
}
/** De hora em hora. As três leituras são separadas: uma que falha não esconde as outras, e null diz que ela não foi feita. */
export type Conferidas = { vistas: number | null; pagas: number; fechadas: number; registradas: number; semCarrinho: number | null; /** Quantas devoluções foram lembradas agora. */ aDevolver: number | null; /** Quantos avisos ficaram escritos sem a marca do banco: rodada incompleta. */ semMarca: number }
export async function conciliarPendentes(db: SupabaseClient, porta: Porta, agora = Date.now()): Promise<Conferidas> {
  // O banco escolhe e anota quem foi perguntado: na próxima hora, a vez é de quem ficou de fora.
  const r: Conferidas = { vistas: 0, pagas: 0, fechadas: 0, registradas: 0, semCarrinho: 0, aDevolver: 0, semMarca: 0 }, antes = new Date(agora - ESPERA_O_AVISO_MS).toISOString(), { data, error } = await db.rpc('season_due_carts_2612', { p_before: antes, p_limit: 20 })
  if (error) { console.error('[temporada] due carts:', error.message); r.vistas = null }
  else {
    const l = ((data ?? []) as unknown[]).map(lerCarrinho).filter((c): c is Carrinho => c !== null)
    r.vistas = l.length
    for (const c of l) {
      if (c.order_id) { if (c.stripe_session_id && await conferirRegistro(db, c, porta)) r.registradas++; continue }
      const d = await conciliar(db, c, porta)
      if (d === 'paga') r.pagas++
      if (d === 'fechada') r.fechadas++
    }
  }
  r.semCarrinho = await conciliarSemCarrinho(db, porta, antes)
  const d = await lembrarDevolucoes(db, agora)
  r.aDevolver = d?.lembradas ?? null; r.semMarca = d?.semMarca ?? 0
  return r
}
