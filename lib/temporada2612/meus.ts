// TEMPORADA-2612 (T2) — os pedidos da própria pessoa, como a tela os mostra: em que pé está cada episódio, o vídeo, e o que copiar para publicar. O segredo e o que ainda vai
// acontecer não saem daqui. Nada é filmado nem cobrado; pedir de novo é outra função, com os limites no banco.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { EpisodioMeu, EstadoDoEpisodio, PedidoMeu } from './andamento'
import { CARTS } from './carrinho'
import { foiDevolvido } from './devolucao'
import { ORDERS, RUNS, VIVAS, MAX_TENTATIVAS, pedidoPago2612, type Gravacao } from './pedido'
import { lerEscolhas, lerTemporada, type Historia } from './regras'

type Linha = { id: string; status: 'active' | 'paused' | 'completed' | 'cancelled'; title: string; bible: unknown; choices: unknown; language: string; episodes_total: number; remakes_used: number; remakes_max: number; losses_max: number; created_at: string; stripe_session_id: string | null; pause_reason?: string | null }
const COLUNAS = 'id, status, title, bible, choices, language, episodes_total, remakes_used, remakes_max, losses_max, created_at, stripe_session_id, pause_reason'
type Corrida = Pick<Gravacao, 'order_id' | 'episode' | 'take' | 'status' | 'generation_id' | 'video_id' | 'remake_requested_at'> & { reserve: string | null } & { title: string | null; caption: string | null; hashtags: unknown }
const CORRIDAS = 'order_id, episode, take, status, generation_id, video_id, remake_requested_at, reserve, title, caption, hashtags'
type Video = { id: string; final_video_url: string | null; video_url: string | null; thumbnail_url: string | null }

const DA_HISTORIA: Record<Historia, string> = { adventure: '#adventure', mystery: '#mystery', history: '#history', drama: '#drama', romance: '#romance', scifi: '#scifi', kids: '#kidsstories', scary: '#scarystories' }
/** "Four Minutes" vira #FourMinutes. Só letras e números; nome que não dá uma etiqueta fica de fora. */
export const etiqueta = (nome: string): string | null => { const t = (nome.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).map(p => p[0].toUpperCase() + p.slice(1)).join(''); return t.length >= 3 && t.length <= 30 ? '#' + t : null }
const https = (u: unknown): string | null => typeof u === 'string' && u.startsWith('https://') ? u : null

export function montarPedido(p: Linha, corridas: readonly Corrida[], videos: ReadonlyMap<string, Video>): PedidoMeu {
  // O dinheiro voltou: o que está pronto fica, e nada mais será gravado, nem o refeito que estava na fila.
  const encerrou = p.status === 'paused' && foiDevolvido(p.pause_reason), semRefeito = foiDevolvido(p.pause_reason)
  const t = lerTemporada(p.bible, true), escolhas = lerEscolhas(p.choices),
    // O mesmo limite do banco (season_request_remake_2612): filmes demais cobrados e perdidos, e nenhum episódio aceita refeito. A conta pode ter voltado; a vez, não.
    perdeuDemais = corridas.filter(r => r.status === 'failed' && r.reserve === 'charged').length > p.losses_max, restam = perdeuDemais || semRefeito ? 0 : Math.max(0, p.remakes_max - p.remakes_used), marcas = [etiqueta(p.title), DA_HISTORIA[escolhas.historia], '#shortfilm', '#series'].filter((x): x is string => Boolean(x))
  const episodios = Array.from({ length: p.episodes_total }, (_, i): EpisodioMeu => {
    const n = i + 1, dele = corridas.filter(r => r.episode === n), pronto = dele.find(r => r.status === 'delivered'), viva = dele.some(r => VIVAS.includes(r.status)), v = pronto?.video_id ? videos.get(pronto.video_id) : undefined, texto = t?.episodios[i]
    const estado: EstadoDoEpisodio = pronto ? (viva || (pronto.remake_requested_at && !encerrou) ? 'remaking' : 'ready') : viva ? 'filming' : encerrou ? 'stopped' : p.status === 'paused' ? 'paused' : 'waiting'
    const guardadas = Array.isArray(pronto?.hashtags) ? pronto.hashtags.filter((x): x is string => typeof x === 'string' && x.startsWith('#')) : []
    return { n, estado, titulo: pronto?.title || texto?.titulo || '', linha: texto?.linha ?? '', video: https(v?.final_video_url) ?? https(v?.video_url), capa: https(v?.thumbnail_url),
      legenda: pronto?.caption || [texto?.linha, texto?.pergunta].filter(Boolean).join(' '), hashtags: guardadas.length ? guardadas : marcas,
      // O piloto da história pronta não se refaz: é dele que sai o rosto. Os limites valem de novo no banco.
      refaz: estado === 'ready' && Boolean(pronto?.generation_id) && pronto?.take === 1 && restam > 0 && dele.filter(r => r.take === 2 && r.status === 'failed').length < MAX_TENTATIVAS && p.status !== 'cancelled' && p.status !== 'paused' }
  })
  return { id: p.id, estado: encerrou ? 'stopped' : p.status === 'cancelled' ? 'paused' : p.status, nome: p.title, lingua: p.language, prontos: episodios.filter(e => e.video && (e.estado === 'ready' || e.estado === 'remaking')).length, total: p.episodes_total, restam, episodios }
}

const PAGINA = 100, partes = <T,>(l: readonly T[], n: number): T[][] => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n))
/** Os pedidos desta conta: todos, um, ou o da sessão que acabou de ser paga. 'erro' = não deu para ler, e a tela tenta de novo em vez de dizer que não há nada. */
export async function meusPedidos(db: SupabaseClient, conta: string, qual: { pedido?: string | null; sessao?: string | null; /** Com a venda fechada, só o que foi pago aparece. */ pagos?: boolean } = {}): Promise<PedidoMeu[] | 'erro'> {
  // Um pedido, ou o de uma sessão, se busca direto. A lista vem inteira, de página em página: nenhuma temporada paga some por ser a vigésima primeira.
  const pedidos: Linha[] = [], um = Boolean(qual.pedido || qual.sessao)
  for (let de = 0; ; de += PAGINA) {
    let q = db.from(ORDERS).select(COLUNAS).eq('user_id', conta).neq('status', 'cancelled')
    if (qual.pedido) q = q.eq('id', qual.pedido)
    if (qual.sessao) q = q.eq('stripe_session_id', qual.sessao)
    if (qual.pagos) q = q.not('stripe_session_id', 'is', null)
    const o = await q.order('created_at', { ascending: false }).order('id', { ascending: true }).range(de, de + PAGINA - 1)
    if (o.error) return 'erro'
    const l = (o.data ?? []) as Linha[]
    pedidos.push(...l.filter(p => !qual.pagos || pedidoPago2612(p)))
    if (um || l.length < PAGINA) break
  }
  if (!pedidos.length) return []
  // O banco devolve até mil linhas por vez: oito pedidos, com todas as tentativas de cada um, cabem com folga.
  const corridas: Corrida[] = [], videos = new Map<string, Video>()
  for (const parte of partes(pedidos.map(p => p.id), 8)) {
    const r = await db.from(RUNS).select(CORRIDAS).eq('user_id', conta).in('order_id', parte).order('episode', { ascending: true }).range(0, 999)
    if (r.error) return 'erro'
    corridas.push(...(r.data ?? []) as Corrida[])
  }
  // O piloto é um filme da casa: chega-se a ele pelo episódio entregue à pessoa, nunca por um id que ela mande.
  for (const parte of partes([...new Set(corridas.flatMap(x => x.status === 'delivered' && x.video_id ? [x.video_id] : []))], 100)) {
    const v = await db.from('videos').select('id, final_video_url, video_url, thumbnail_url').in('id', parte).range(0, 299)
    if (v.error) return 'erro'
    for (const x of (v.data ?? []) as Video[]) videos.set(x.id, x)
  }
  return pedidos.map(p => montarPedido(p, corridas.filter(x => x.order_id === p.id), videos))
}

/** Esta sessão da Stripe é de um carrinho desta pessoa? Acabou de pagar, a venda fechou no meio, e o pedido ainda não nasceu: ela espera na tela, não encontra uma porta fechada. */
export async function carrinhoDaSessao(db: SupabaseClient, conta: string, sessao: string): Promise<boolean | 'erro'> {
  const { data, error } = await db.from(CARTS).select('id').eq('user_id', conta).eq('stripe_session_id', sessao).range(0, 0)
  return error ? 'erro' : (data ?? []).length > 0
}

export type Refeito = { ok: true; restam: number } | { ok: false; motivo: 'none_left' | 'not_this_one' | 'database' }
export async function pedirRefeito(db: SupabaseClient, conta: string, pedido: string, episodio: number): Promise<Refeito> {
  const { data, error } = await db.rpc('season_request_remake_2612', { p_user: conta, p_order: pedido, p_episode: episodio })
  if (!error && typeof data === 'number') return { ok: true, restam: data }
  const m = error?.message ?? ''
  if (/season_remakes_exhausted/.test(m)) {
    // O banco diz o mesmo para "acabaram" e para "este já está sendo refeito". Pedir de novo o que já foi aceito é a resposta que se perdeu: vale a primeira.
    const l = await meusPedidos(db, conta, { pedido })
    if (l === 'erro') return { ok: false, motivo: 'database' }
    return l[0]?.episodios.find(e => e.n === episodio)?.estado === 'remaking' ? { ok: true, restam: l[0].restam } : { ok: false, motivo: 'none_left' }
  }
  if (/season_(order_missing|order_not_active|episode_not_remakeable)/.test(m)) return { ok: false, motivo: 'not_this_one' }
  console.error('[temporada] remake:', m)
  return { ok: false, motivo: 'database' }
}
