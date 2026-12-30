// EPISODIO-NA-CAIXA-2612 — lê o episódio que já escrevemos para o último filme da pessoa. Só leitura, sem chamar modelo: o que não está escrito não aparece.
import type { SupabaseClient } from '@supabase/supabase-js'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { assuntoDoFilme } from '@/lib/episodeContinuity'
import { completedFilmRows } from '@/lib/growth/completedFilmRows'
import type { EpisodeSettings } from '@/lib/growth/episodeGuide'
import { readCartoonMemory } from '@/lib/library/cartoonSequelServer'
import { settingsFromDelivery } from '@/lib/library/episodeLookServer'
import { stripScriptMarkersForPreview } from '@/lib/library/libraryCinema0912'
import { EPISODIO_ESCRITO_EVENT, lerGravado, memoriaAindaVale } from '@/lib/nextEpisodeMemoria'
import { NEXT_EPISODE_GENERATE_EVENT, duracaoDoStudio } from '@/lib/proximoEpisodioLink'
import { cortarNaPalavra, episodioFicaNoAssunto, linguaPelaEscrita, nomeDaSerie, numeroDoProximo } from '@/lib/proximoEpisodioStudio'
import { detectNarrationLanguage } from '@/lib/textLanguage'
import type { ProximoNaCaixa } from './proximoNaCaixa2612'

const COLUNAS = 'id,title,topic,script,duration,thumbnail_url,video_url,enhanced_url,render_id,created_at'
type Linha = { id: string; title: string | null; topic: string | null; script: string | null; duration: number | null; thumbnail_url: string | null; video_url: string | null; enhanced_url: string | null; render_id: string | null; created_at: string }
const SERIE_MAX = 60, NOME_MIN = 12, JANELA_DO_PEDIDO_MS = 6 * 3600_000
/** O nome da história em uma linha. Comprido: para na última pausa da frase; sem pausa, termina em reticências. Nunca no meio dela como se fosse o fim. */
export function nomeCurto(nome: string, max = SERIE_MAX): string {
  const t = nome.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  // Vírgula e dois-pontos só valem seguidos de espaço ("10,000" e "3:15" não são pausa). As da escrita chinesa e japonesa não levam espaço.
  const pausas = [...t.slice(0, max + 1).matchAll(/[,;:](?=\s)|\s[–—-](?=\s)|[—，、；：]/gu)].filter(m => m.index >= NOME_MIN), ultima = pausas[pausas.length - 1]
  return ultima ? t.slice(0, ultima.index).trimEnd() : cortarNaPalavra(t, max - 1) + '…'
}
const linguaDe = (t: string) => linguaPelaEscrita(t) ?? detectNarrationLanguage(t).language

/** As fichas que a leitura do filme deixou guardadas junto do episódio. */
function fichasGravadas(metadata: unknown): string[] {
  const f = (metadata as { ficha_semantica?: { formato?: unknown; fichas?: unknown } } | null)?.ficha_semantica
  return f?.formato === 'story' && Array.isArray(f.fichas) ? f.fichas.filter((x): x is string => typeof x === 'string').slice(0, 2) : []
}

/** `db` = a sessão da pessoa (só os filmes dela); `servico` = os eventos e o recibo do filme, sempre filtrados pela mesma pessoa. */
export async function proximoDaPessoa({ db, servico, chave, userId, agora = Date.now() }: { db: SupabaseClient; servico: SupabaseClient; chave: string; userId: string; agora?: number }): Promise<ProximoNaCaixa | null> {
  const { data, error } = await completedFilmRows(db, COLUNAS).eq('user_id', userId).order('created_at', { ascending: false }).limit(1)
  const filme = (error ? null : data?.[0]) as unknown as Linha | null | undefined
  const video = filme?.enhanced_url || filme?.video_url
  if (!filme || !video) return null
  const nascido = new Date(filme.created_at).getTime()
  let recibo: EpisodeSettings | undefined, conferido = false
  const [gravado, pedido] = await Promise.all([
    servico.from('events').select('metadata,created_at').eq('user_id', userId).eq('name', EPISODIO_ESCRITO_EVENT).eq('session_id', filme.id).order('created_at', { ascending: false }).limit(1),
    servico.from('events').select('created_at').eq('user_id', userId).eq('name', NEXT_EPISODE_GENERATE_EVENT).gte('created_at', new Date(nascido - JANELA_DO_PEDIDO_MS).toISOString()).lte('created_at', filme.created_at).limit(1),
    // O recibo assinado diz se o filme é um desenho com personagem, que continua na tela dele. Sem recibo não dá para saber: a caixa fica vazia.
    readCartoonMemory(servico, userId, filme.render_id, chave, false, claim => { conferido = true; recibo = settingsFromDelivery(claim) }),
  ])
  const linha = gravado.error ? null : gravado.data?.[0], escrito = linha && memoriaAindaVale(linha.created_at as string, agora) ? lerGravado(linha.metadata) : null
  if (!escrito || !conferido) return null
  const texto = stripScriptMarkersForPreview(escrito.script), narracao = filme.script?.trim() || filme.topic || ''
  if (texto.length < 40 || texto.length > analyzePromptMaxChars('ai')) return null
  if (!episodioFicaNoAssunto(escrito, { fichas: fichasGravadas(linha!.metadata), assunto: assuntoDoFilme(filme.script, filme.topic, filme.title) })) return null
  // Na língua do filme: se as duas são claras e diferentes, este texto não serve.
  const doFilme = linguaDe(narracao), doTexto = linguaDe(texto)
  if (doFilme && doTexto && doFilme !== doTexto) return null
  const titulo = filme.title?.trim() || filme.topic?.split('\n')[0]?.trim() || ''
  if (!titulo) return null
  const serie = nomeCurto(nomeDaSerie(filme.title, filme.topic).replace(/["“”]/g, ''))
  const naMoldura = numeroDoProximo(filme.topic), engine = recibo?.engine
  const segundos = Number(duracaoDoStudio(engine ?? 'seedance', recibo?.seconds ?? filme.duration))
  return {
    filme: { id: filme.id, titulo: titulo.slice(0, 160), video, poster: filme.thumbnail_url?.trim() || null },
    serie, texto,
    // O nosso texto não leva número: filme que nasceu de um próximo episódio fica sem ele, em vez de repetir "2".
    numero: naMoldura > 2 ? naMoldura : pedido.error || pedido.data?.length ? null : 2,
    ajustes: { ...(recibo?.voiceMode === 'characters' ? { voiceMode: 'characters' } : {}), ...(engine ? { engine } : {}), ...(segundos > 0 ? { seconds: segundos } : {}), ...(recibo?.language ? { language: recibo.language } : {}), ...(recibo?.aspect ? { aspect: recibo.aspect } : {}), ...(recibo?.look ? { look: recibo.look } : {}) },
  }
}
