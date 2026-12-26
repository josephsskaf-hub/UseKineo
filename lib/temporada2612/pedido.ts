// TEMPORADA-2612 (T2) — o pedido e os episódios: o que gravar agora, com que texto e com que rosto. Quase tudo puro; só `rostoDoPedido2612` lê o banco.
import type { SupabaseClient } from '@supabase/supabase-js'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { SERIE_AUTO_GENERATION_PREFIX } from '@/lib/filaQuedaFal'
import { nomesDoFilme, type NomesDoFilme } from './doFilme'
import { lerEscolhas, lerTemporada, type Escolhas, type Temporada } from './regras'

export const ORDERS = 'season_orders', RUNS = 'season_runs', STORIES = 'season_stories'
export const SEGUNDOS_DO_EPISODIO = 30
/** O preço do episódio vem da tabela de sempre. */
export const creditosPorEpisodio = (): number => creditCostForDuration('cinematic_ai', true, SEGUNDOS_DO_EPISODIO)
export const DOIS_POR_VEZ = 2, MAX_TENTATIVAS = 3

export type Pedido = { id: string; user_id: string; status: 'active' | 'paused' | 'completed' | 'cancelled'; title: string; bible: unknown; choices: unknown; language: string; duration: number; episodes_total: number; episodes_open: number; episodes_delivered: number
  face_video_id: string | null; face_owner_id: string | null; next_run_at: string | null; /** A sessão da Stripe que pagou. Nulo = ensaio da casa. */ stripe_session_id?: string | null }
/** Pedido pago vai até o fim, com a venda aberta ou fechada: quem fecha a venda fecha para quem ainda não comprou. O ensaio da casa não tem sessão da Stripe. */
export const pedidoPago2612 = (p: { stripe_session_id?: string | null }): boolean => typeof p.stripe_session_id === 'string' && p.stripe_session_id.length > 0
export const PEDIDO_COLUNAS = 'id, user_id, status, title, bible, choices, language, duration, episodes_total, episodes_open, episodes_delivered, face_video_id, face_owner_id, next_run_at, stripe_session_id'
export type EstadoDaGravacao = 'pending' | 'dispatched' | 'parked' | 'stuck' | 'delivered' | 'failed' | 'replaced'
export type Gravacao = { id: string; order_id: string; user_id: string; episode: number; take: number; attempt: number; status: EstadoDaGravacao; generation_id: string | null; resume_generation_id: string | null; reserve: 'none' | 'reserved' | 'charged' | 'released'; credits: number
  script: string | null; render_id: string | null; video_id: string | null; /** A pessoa pediu de novo: este continua valendo até o novo chegar. */ remake_requested_at: string | null; error: string | null; started_at: string; dispatched_at: string | null; parked_at: string | null }
export const GRAVACAO_COLUNAS = 'id, order_id, user_id, episode, take, attempt, status, generation_id, resume_generation_id, reserve, credits, script, render_id, video_id, remake_requested_at, error, started_at, dispatched_at, parked_at'
export const VIVAS: readonly EstadoDaGravacao[] = ['pending', 'dispatched', 'parked', 'stuck']
const viva = (r: Gravacao) => VIVAS.includes(r.status)

/** O id que o banco dá à gravação (season_open_run_2612). O começo diz ao cron que retoma filmes estacionados que isto é episódio de série: nunca é fechado como
 *  pedido repetido da pessoa. */
export const PREFIXO_DA_GRAVACAO = SERIE_AUTO_GENERATION_PREFIX + 'season-'

export type Passo = { tipo: 'gravar'; episodio: number; roteiro: string | null } | { tipo: 'esperar' } | { tipo: 'pronto' } | { tipo: 'parar'; motivo: string }
/** O que fazer agora com este pedido. O rosto vem primeiro: sem piloto, só o episódio 1 é gravado, e os outros esperam por ele. */
export function proximosPassos(p: Pick<Pedido, 'episodes_total' | 'episodes_open' | 'face_video_id'>, runs: readonly Gravacao[]): Passo[] {
  const prontos = runs.filter(r => r.status === 'delivered'), refazer = new Set(prontos.filter(r => r.remake_requested_at).map(r => r.episode)), entregue = new Set(prontos.map(r => r.episode)), emCurso = runs.filter(viva)
  if (entregue.size >= p.episodes_total && !refazer.size) return [{ tipo: 'pronto' }]
  const passos: Passo[] = []
  for (let n = 1; n <= Math.min(p.episodes_open, p.episodes_total) && emCurso.length + passos.length < DOIS_POR_VEZ; n++) {
    if ((entregue.has(n) && !refazer.has(n)) || emCurso.some(r => r.episode === n)) { if (n === 1 && !p.face_video_id && !entregue.has(1)) break; continue }
    // As tentativas são do original ou do refeito, cada um com as suas. O banco confere de novo.
    const antes = runs.filter(r => r.episode === n), versao = refazer.has(n) ? 2 : 1, falhas = antes.filter(r => r.status === 'failed' && r.take === versao).length
    // Refeito que falhou três vezes: o banco já desistiu dele e o original fica. Não é motivo para parar a temporada.
    if (falhas >= MAX_TENTATIVAS && versao === 2) continue
    if (falhas >= MAX_TENTATIVAS) return [{ tipo: 'parar', motivo: 'attempts_exhausted_episode_' + n }]
    // O roteiro que já foi escrito serve de novo: a falha foi do filme, não do texto. Refeito a pedido escreve outro.
    const ultima = antes.filter(r => r.take === versao).sort((a, b) => b.attempt - a.attempt)[0]
    passos.push({ tipo: 'gravar', episodio: n, roteiro: ultima?.status === 'failed' ? ultima.script : null })
    if (n === 1 && !p.face_video_id) break
  }
  return passos.length ? passos : [{ tipo: 'esperar' }]
}

const ESTILO: Record<Escolhas['visual'], string> = { photoreal: 'photorealistic live action', animated3d: '3D animated cartoon', anime: 'anime', illustration: 'storybook illustration style, painterly', noir: 'film noir, black and white' }
const curto = (t: string, n: number) => { const x = t.replace(/[\[\]\n"“”]+/g, ' ').replace(/\s+/g, ' ').trim(); if (x.length <= n) return x; const c = x.slice(0, n), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf(' ')); return c.slice(0, i > n * 0.6 ? i : n).trim() }
const frase = (t: string) => { const x = t.trim(); return !x || /[.!?…]$/.test(x) ? x : x + '.' }
/** O pedido do episódio ao escritor de roteiros. Começa como um pedido de produção: texto longo sem isso seria lido como roteiro colado da pessoa. */
export function pedidoDoEpisodio(t: Temporada, e: Escolhas, episodio: number, contados: readonly string[] = []): string {
  const x = t.episodios[episodio - 1], ultimo = episodio === t.episodios.length
  if (!x) throw new Error('episódio fora da temporada: ' + episodio)
  const gente = t.elenco.filter(p => x.quem.includes(p.nome)), lugar = t.lugares.find(l => l.nome === x.lugar), citado = [x.linha, x.acontece, x.fim].join(' ').toLowerCase(), coisas = t.objetos.filter(o => citado.includes(o.nome.toLowerCase()))
  const antes = t.episodios.slice(0, episodio - 1).map(y => frase(y.linha)).join(' ')
  return [
    `Create a ${SEGUNDOS_DO_EPISODIO}-second narrated vertical film. It is episode ${episodio} of ${t.episodios.length} of the series ${curto(t.nome, 80)}, titled ${curto(x.titulo, 60)}.`,
    `What happens: ${frase(curto(x.acontece, 420))} It ends on this image: ${frase(curto(x.fim, 160))}`,
    `Who appears: ${gente.map(p => `${p.nome}, ${p.papel}, ${p.idade}: ${curto(p.aparencia, 170)}; wears ${curto(p.roupa, 140)}`).join('. ')}.`,
    lugar ? `Where: ${lugar.nome}, ${curto(lugar.descricao, 120)}.` : '', coisas.length ? `Objects: ${coisas.map(o => `${o.nome}, ${curto(o.descricao, 90)}`).join('; ')}.` : '',
    antes ? `Already told: ${curto(antes, 420)}` : '', contados.length ? `The last episode ended like this: ${frase(curto(contados[contados.length - 1].slice(-260), 240))}` : '',
    t.segredo ? `${ultimo ? 'The truth this episode reveals' : 'Known only to the writer, never said in this episode'}: ${frase(curto(t.segredo, 420))}` : '',
    `Someone who sees only this episode must understand it: name ${gente[0]?.nome ?? 'the hero'} before any he or she. ${e.final === 'gancho' ? 'Leave the last moment open; do not explain it.' : 'Give it a complete ending.'} Never say episode, season or next time. Invent nothing that contradicts the above.`,
    `Visual style: ${ESTILO[e.visual]}.`,
  ].filter(Boolean).join(' ')
}
/** Só o que a voz diz, para o próximo episódio saber como este acabou. */
export const falaDoRoteiro = (roteiro: string): string => roteiro.replace(/\[[^\]]*\]/g, ' ').replace(/^\s*[A-Z][A-Z ]+(?:\d+)?\s*(?:\([^)]*\))?\s*:/gm, ' ').replace(/\s+/g, ' ').trim()

export type LidaDoPedido = { temporada: Temporada; escolhas: Escolhas }
export function lerPedido(p: Pick<Pedido, 'bible' | 'choices' | 'episodes_total'>): LidaDoPedido | null {
  const temporada = lerTemporada(p.bible, true)
  return temporada && temporada.episodios.length === p.episodes_total && temporada.episodios.every(x => x.titulo && x.acontece) ? { temporada, escolhas: lerEscolhas(p.choices) } : null
}

/** O corpo que a rota do filme recebe. O rosto não vai aqui: só o número do pedido, e o servidor lê de quem é. */
export function corpoDoFilme(a: { pedido: string; geracao: string; roteiro: string; lingua: string; escolhas: Escolhas; ideia: string }): Record<string, unknown> {
  const look = a.escolhas.visual === 'photoreal' || a.escolhas.visual === 'animated3d' || a.escolhas.visual === 'anime' ? { look: a.escolhas.visual, look_source: 'create_film' } : {}
  return { generationId: a.geracao, prompt: a.roteiro, original_idea: a.ideia, duration: SEGUNDOS_DO_EPISODIO, language: a.lingua, aspect: '9:16', script_mode: 'verbatim', engine: 'seedance', season_order: a.pedido, intent_campaign: 'season', ...look }
}

/** Os corpos que a rota aceita com `season_order`: só o que a fila manda. Outro motor, duração ou roteiro não entra na conta da temporada. */
export type EpisodioAdmitido = { tipo: 'nao_e' } | { tipo: 'recusa'; motivo: string } | { tipo: 'sim'; run: string; pedido: string; episodio: number; creditos: number }
/** Nada disto a fila manda: outro personagem, outro rosto, outra qualidade ou outro pedido não entra na conta da temporada. */
const ESTRANHOS = ['estrela', 'characterId', 'kids_cartoon', 'kids_order', 'film_complete_id', 'series_parent_video_id', 'series_text_parent', 'hd_1080'] as const
/** O corpo diz que é episódio de temporada. É mesmo? Se não for, é recusa: nunca cai no saldo da pessoa. */
export async function episodioDaTemporada2612(db: SupabaseClient | null, conta: string, corpo: { season_order?: unknown; prompt?: unknown; engine?: unknown; duration?: unknown }, geracao: string, retomada: (g: string, n: number) => string): Promise<EpisodioAdmitido> {
  if (corpo.season_order === undefined || corpo.season_order === null) return { tipo: 'nao_e' }
  const nao = (motivo: string): EpisodioAdmitido => ({ tipo: 'recusa', motivo })
  if (!db || typeof corpo.season_order !== 'string' || !/^[0-9a-f-]{36}$/i.test(corpo.season_order)) return nao('order')
  try {
    const { data, error } = await db.from(RUNS).select(GRAVACAO_COLUNAS).eq('order_id', corpo.season_order).eq('user_id', conta).in('status', VIVAS as string[])
    if (error) return nao('unreadable')
    // O id é o da gravação, ou o que o cron da retomada tira dele quando a rota guardou o pedido.
    const r = ((data ?? []) as Gravacao[]).find(x => x.generation_id && (x.generation_id === geracao || x.resume_generation_id === geracao || (geracao.startsWith('parked-') && Array.from({ length: 400 }, (_, i) => retomada(x.generation_id!, i + 1)).includes(geracao))))
    if (!r) return nao('run')
    if (corpo.engine !== 'seedance' || Number(corpo.duration) !== SEGUNDOS_DO_EPISODIO || typeof corpo.prompt !== 'string' || corpo.prompt.trim() !== (r.script ?? '').trim()) return nao('content')
    if (ESTRANHOS.some(k => { const v = (corpo as Record<string, unknown>)[k]; return v !== undefined && v !== null && v !== false && v !== '' })) return nao('content')
    if (r.reserve !== 'reserved' && r.reserve !== 'charged') return nao('reserve')
    // A retomada nasce com id próprio: fica anotada antes de o filme ser aberto, para não contar como crédito preso da pessoa até o débito nascer.
    if (r.generation_id !== geracao) { const m = await db.from(RUNS).update({ holding_generation: geracao }).eq('id', r.id).eq('user_id', conta).select('id'); if (m.error || !(m.data ?? []).length) return nao('unreadable') }
    return { tipo: 'sim', run: r.id, pedido: r.order_id, episodio: r.episode, creditos: r.credits }
  } catch { return nao('unreadable') }
}

export type RostoDoPedido = { tipo: 'sim'; video: string; dono: string; /** Como quem veio do filme se chama na temporada. Vazio = os nomes são os do filme. */ nomes?: NomesDoFilme } | { tipo: 'sem' } | { tipo: 'erro' }
/** De onde sai o rosto deste pedido. 'sem' = ainda não há piloto, e só o episódio 1 pode nascer assim. 'erro' = não deu para saber: o episódio não é filmado com outra cara. */
export async function rostoDoPedido2612(db: SupabaseClient | null, conta: string, pedido: unknown): Promise<RostoDoPedido> {
  if (!db || typeof pedido !== 'string' || !/^[0-9a-f-]{36}$/i.test(pedido)) return { tipo: 'erro' }
  try {
    const { data, error } = await db.from(ORDERS).select('user_id, status, face_video_id, face_owner_id, bible').eq('id', pedido).eq('user_id', conta).maybeSingle()
    const p = data as { user_id: string; status: string; face_video_id: string | null; face_owner_id: string | null; bible?: unknown } | null
    if (error || !p || p.user_id !== conta || p.status === 'cancelled') return { tipo: 'erro' }
    if (!p.face_video_id) return { tipo: 'sem' }
    if (!p.face_owner_id) return { tipo: 'erro' }
    const nomes = nomesDoFilme(p.bible)
    return { tipo: 'sim', video: p.face_video_id, dono: p.face_owner_id, ...(nomes.length ? { nomes } : {}) }
  } catch { return { tipo: 'erro' } }
}
/** Dá para filmar este episódio com o que se leu? Herança sem ficha e sem foto é o mesmo que nenhuma. */
export function rostoServe2612(rosto: RostoDoPedido | null, heranca: { fichas: readonly unknown[]; referencias: readonly unknown[] } | null, episodio: number): boolean {
  if (rosto?.tipo === 'sim') return heranca !== null && heranca.fichas.length + heranca.referencias.length > 0
  return rosto?.tipo === 'sem' && episodio === 1
}
