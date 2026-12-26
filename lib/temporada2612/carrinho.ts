// TEMPORADA-2612 (T3) — o carrinho da temporada, e o que o aviso da Stripe faz com ele. A história inteira fica guardada aqui antes de a pessoa ir pagar; a sessão da Stripe
// leva só o número do carrinho. Dono, piloto, história já vendida e pedido em dobro são conferidos no banco (migrations_pending/2026-12-26_temporada_compra_2612.sql).
import type Stripe from 'stripe'
import type { SupabaseClient } from '@supabase/supabase-js'
import { settlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'
import { ehCompraDaTemporada, ehNumero, precoDaTemporada2612, type MotivoDaCompra } from './compra'
import { carregarHerancaDoFilme1_0612 } from '@/lib/cinematic/herancaPersonagemServer0612'
import { semFamosoNoTextoDoMotor2511 } from '@/lib/hollywood/realPeople'
import type { Conteudo } from './estoque'
import { creditosPorEpisodio, rostoServe2612, STORIES } from './pedido'

export const CARTS = 'season_carts'
export type Carrinho = { id: string; user_id: string; story_id: string | null; story_version: string | null; face_video_id: string | null; episodes: number; price_minor: number; currency: string; attempt: number; opened_at: string; stripe_session_id: string | null; /** Quando se soube que a página não recebe mais pagamento. */ session_closed_at: string | null; order_id: string | null }
export const CARRINHO_COLUNAS = 'id, user_id, story_id, story_version, face_video_id, episodes, price_minor, currency, attempt, opened_at, stripe_session_id, session_closed_at, order_id'
/** O banco devolve a linha inteira; daqui para fora a história não sai. */
export const lerCarrinho = (x: unknown): Carrinho | null => {
  const c = (Array.isArray(x) ? x[0] : x) as Carrinho | null | undefined
  return c && ehNumero(c.id) && Number.isInteger(c.episodes) && Number.isInteger(c.price_minor) && c.price_minor > 0 && typeof c.currency === 'string' && Number.isInteger(c.attempt)
    ? { id: c.id, user_id: c.user_id, story_id: c.story_id ?? null, story_version: c.story_version ?? null, face_video_id: c.face_video_id ?? null, episodes: c.episodes, price_minor: c.price_minor, currency: c.currency, attempt: c.attempt, opened_at: c.opened_at, stripe_session_id: c.stripe_session_id ?? null, session_closed_at: c.session_closed_at ?? null, order_id: c.order_id ?? null } : null
}
/** Quanto a Stripe cobra, na moeda desta pessoa. Sai da tabela: nada vem do navegador. */
export function cobrancaDaTemporada(episodios: number, moeda: SettlementCurrency): { valor: number; moeda: SettlementCurrency } | null {
  const p = precoDaTemporada2612(episodios)
  return p ? { valor: settlementAmountMinor(p.centavos, moeda), moeda } : null
}

const DO_BANCO: readonly [RegExp, MotivoDaCompra][] = [[/season_story_sold/, 'story_sold'], [/season_story_held/, 'story_held'], [/season_story_changed/, 'story_changed'], [/season_story_unavailable|season_pilot_not_ready/, 'story_unavailable'], [/season_face_not_yours/, 'face'], [/season_cart_episodes|season_carts_content/, 'season']]
/** Antes de cobrar: o piloto de onde sai o rosto tem ficha ou foto de personagem que a fila consiga usar? É a mesma leitura que o episódio faz antes de gravar; sem ela, a pessoa
 *  pagaria e todo episódio seria recusado. Sem piloto, o rosto nasce no episódio 1. null = não deu para ler. */
export async function rostoDaCompra(db: SupabaseClient, conta: string, c: { historia: string | null; piloto: string | null }): Promise<boolean | null> {
  let video = c.piloto, dono = conta
  if (c.historia) {
    const h = await db.from(STORIES).select('pilot_video_id, pilot_owner_id').eq('id', c.historia).maybeSingle(), p = h.data as { pilot_video_id?: string | null; pilot_owner_id?: string | null } | null
    if (h.error) return null
    if (!p?.pilot_video_id || !p.pilot_owner_id) return false
    video = p.pilot_video_id; dono = p.pilot_owner_id
  }
  return video === null || rostoServe2612({ tipo: 'sim', video, dono }, await carregarHerancaDoFilme1_0612(db, dono, video, n => semFamosoNoTextoDoMotor2511(n, { contexto: n })), 2)
}

export type CarrinhoAberto = { ok: true; carrinho: Carrinho } | { ok: false; motivo: MotivoDaCompra }
const respondeu = (data: unknown, error: { message: string } | null, onde: string): CarrinhoAberto => {
  if (error) { console.error(`[temporada] ${onde}:`, error.message); return { ok: false, motivo: DO_BANCO.find(([re]) => re.test(error.message))?.[1] ?? 'database' } }
  const carrinho = lerCarrinho(data)
  return carrinho ? { ok: true, carrinho } : { ok: false, motivo: 'database' }
}
/** Guarda o que vai ser pago. O mesmo conteúdo da mesma pessoa é o mesmo carrinho. `visto` = o preço de tabela que estava na tela quando ela clicou, e `versao` =
 *  a da história pronta no cartão: se um dos dois mudou, ela vê de novo antes de ir pagar. O banco confere a versão com a história travada. O valor cobrado sai só da tabela. */
export async function abrirCarrinho(db: SupabaseClient, conta: string, c: Extract<Conteudo, { ok: true }>, moeda: SettlementCurrency, visto: unknown, versao?: unknown): Promise<CarrinhoAberto> {
  let episodios: number
  if (c.tipo === 'pronta') {
    const h = await db.from(STORIES).select('episodes:bible->episodios').eq('id', c.historia).eq('active', true).maybeSingle()
    if (h.error) return { ok: false, motivo: 'database' }
    const l = (h.data as { episodes?: unknown } | null)?.episodes
    if (!Array.isArray(l)) return { ok: false, motivo: 'story_unavailable' }
    episodios = l.length
  } else episodios = c.episodios
  const q = cobrancaDaTemporada(episodios, moeda), mudou = c.tipo === 'pronta' ? 'story_changed' as const : 'price_changed' as const
  if (!q) return { ok: false, motivo: 'season' }
  if (precoDaTemporada2612(episodios)?.centavos !== visto) return { ok: false, motivo: mudou }
  const { data, error } = await db.rpc('season_open_cart_2612', { p: { user_id: conta, episodes: episodios, credits_per_episode: creditosPorEpisodio(), price_minor: q.valor, currency: q.moeda,
    ...(c.tipo === 'pronta' ? { story_id: c.historia, version: typeof versao === 'string' ? versao : null } : { bible: c.temporada, choices: c.escolhas, language: c.escolhas.lingua, ...(c.piloto ? { face_video_id: c.piloto } : {}) }) } })
  const r = respondeu(data, error, 'cart')
  // A história mudou de tamanho no instante entre a leitura e a trava: é a mesma resposta de quem viu o preço antigo.
  return !r.ok && r.motivo === 'season' ? { ok: false, motivo: mudou } : r
}
/** O carrinho desta pessoa. null = não é dela, ou não existe; 'erro' = não deu para ler. */
export async function carrinhoDaPessoa(db: SupabaseClient, conta: string, id: string): Promise<Carrinho | null | 'erro'> {
  const { data, error } = await db.from(CARTS).select(CARRINHO_COLUNAS).eq('id', id).eq('user_id', conta).maybeSingle()
  return error ? 'erro' : lerCarrinho(data)
}
/** A página que se viu expirou, ou não havia nenhuma: outra tentativa, com o preço de hoje. O banco confere a história de novo: entre uma página e outra ela pode ter sido
 *  vendida. Se outra aba já andou, volta o carrinho como ela o deixou, com a página dela. */
export async function outraTentativa(db: SupabaseClient, c: Carrinho, moeda: SettlementCurrency): Promise<CarrinhoAberto> {
  const q = cobrancaDaTemporada(c.episodes, moeda)
  if (!q) return { ok: false, motivo: 'season' }
  const { data, error } = await db.rpc('season_retry_cart_2612', { p_cart: c.id, p_user: c.user_id, p_attempt: c.attempt, p_seen: c.stripe_session_id, p_episodes: c.episodes, p_price: q.valor, p_currency: q.moeda, p_credits: creditosPorEpisodio() })
  return respondeu(data, error, 'cart retry')
}
/** Anota a página de pagamento, antes de a pessoa receber o endereço. false = o carrinho já anda com outra tentativa, ou a vez da história caiu: esta página não vale. */
export async function guardarSessao(db: SupabaseClient, c: Carrinho, sessao: string): Promise<boolean> {
  const { data, error } = await db.rpc('season_cart_session_2612', { p_cart: c.id, p_user: c.user_id, p_attempt: c.attempt, p_session: sessao })
  if (error) console.error('[temporada] cart session:', error.message)
  return !error && data === true
}

/** Quanto foi pago, na moeda em que a página nasceu. A Stripe pode mostrar e cobrar na moeda do comprador; aí o valor e a moeda da sessão são os dele, e os nossos vêm à parte. */
export const valorDaSessao = (s: Pick<Stripe.Checkout.Session, 'amount_total' | 'currency' | 'currency_conversion'>): { valor: number; moeda: string } => {
  const c = s.currency_conversion
  return c && Number.isInteger(c.amount_total) && c.source_currency ? { valor: c.amount_total, moeda: c.source_currency.toLowerCase() } : { valor: s.amount_total ?? 0, moeda: (s.currency ?? '').toLowerCase() }
}

export type Pago = { ok: true; pedido: string } | { ok: false; erro: string; /** A conta não existe mais, e o comprovante já está guardado: refund_due = alguém devolve o dinheiro · delivered = a venda foi entregue antes da exclusão · refunded = já devolvido. */ semConta?: 'refund_due' | 'delivered' | 'refunded' }
/** O aviso de pagamento: carrinho, pedido e "já pagou" entram juntos no banco. Repetir devolve o mesmo pedido. Quem chama devolve erro à Stripe quando não deu, e ela avisa de novo. */
export async function pagarTemporada2612(db: SupabaseClient, s: Stripe.Checkout.Session): Promise<Pago> {
  const conta = s.metadata?.supabase_user_id, carrinho = s.metadata?.season_cart
  if (!ehCompraDaTemporada(s) || !ehNumero(conta) || !ehNumero(carrinho)) return { ok: false, erro: `season session without owner or cart (${s.id})` }
  const { valor, moeda } = valorDaSessao(s), { data, error } = await db.rpc('season_pay_cart_2612', { p_cart: carrinho, p_user: conta, p_session: s.id, p_amount: valor, p_currency: moeda })
  if (!error && ehNumero(data)) return { ok: true, pedido: data }
  const erro = `season order not recorded (${s.id}): ${error?.message ?? 'empty'}`
  if (!/season_cart_missing/.test(erro)) return { ok: false, erro }
  // O carrinho sumiu. Foi a conta que foi excluída? Quem sabe é o banco, e ele guarda o comprovante antes de responder. Sem essa resposta, a Stripe avisa de novo.
  const o = await db.rpc('season_orphan_payment_2612', { p_session: s.id, p_cart: carrinho, p_user: conta, p_amount: valor, p_currency: moeda })
  return !o.error && (o.data === 'refund_due' || o.data === 'delivered' || o.data === 'refunded') ? { ok: false, erro, semConta: o.data } : { ok: false, erro }
}
/** A página fechou sem pagamento: a história pronta volta para a lista. false = não deu, ou não havia o que soltar. Se isto falhar, a história continua guardada, e a
 *  conferência de hora em hora (lib/temporada2612/conciliar) pergunta de novo à Stripe. */
export async function soltarTemporada2612(db: SupabaseClient, s: Stripe.Checkout.Session): Promise<boolean> {
  if (!ehCompraDaTemporada(s) || !ehNumero(s.metadata?.season_cart)) return false
  try { const { data, error } = await db.rpc('season_release_cart_2612', { p_cart: s.metadata!.season_cart, p_session: s.id }); if (error) console.error('[temporada] cart release:', error.message); return !error && data === true } catch (e) { console.error('[temporada] cart release:', e instanceof Error ? e.message : String(e)); return false }
}
