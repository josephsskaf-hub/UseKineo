'use client'

// ═══ KINEO-PROXIMO-EPISODIO-0111 — o clique do botão "Next episode" (vai do fundador 01/11 "vai tudo") ═══
// O mesmo comportamento nas duas telas que mostram filme pronto (tela de pronto do /generate e cartão da biblioteca):
//   1. grava next_episode_button_clicked (o next_episode_clicked é do cartão do episódio escrito);
//   2. pede ao servidor (POST /api/next-episode/studio) a ideia do episódio seguinte com a ficha do personagem e o link do
//      Studio no MESMO motor, duração e língua;
//   3. abre o Studio preenchido. O servidor não respondeu? Abre o link de reserva que a tela já tinha (o de sempre) —
//      o botão nunca vira erro em cima de um filme que deu certo.
// Clique com Ctrl/Cmd/Shift/botão do meio segue o link de reserva do próprio <a> (nova aba), sem interceptar.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { trackEvent } from '@/lib/analytics'
import { EPISODIO_DA_TELA_MAX_CHARS, NEXT_EPISODE_CLICKED_EVENT, NEXT_EPISODE_LINK_READY_EVENT, NEXT_EPISODE_SHOWN_EVENT, filmeDeOrigemDoLink } from '@/lib/proximoEpisodioLink'
import { EPISODE_CREDIT_ENABLED, forgetEpisodeChoice, rememberEpisodeChoice, type CompletedParent } from '@/lib/offers/continuationEpisodeChoice'

/** 'library_card' = cartão do /library (HistoryClient embutido); 'history_card' = o mesmo cartão no /history (My Videos); 'create_studio' = "Continue your stories", na tela de criação. */
export type SuperficieDoEpisodio = 'library_card' | 'history_card' | 'done_screen_top' | 'receipt_return' | 'create_studio'

// Um clique de cada vez: com uma ideia sendo escrita, outro clique (no mesmo filme ou em outro cartão) não dispara outra
// chamada — e a tela MOSTRA isso: KINEO-PROXIMO-EPISODIO-0111 (revisão) — o escritor chama o GPT na hora para o filme de mais
// de 14 dias (o assinante parado, público-alvo) e a espera chega a 12 s; sem indicador o clique parecia engolido.
// `useProximoEpisodioEmVoo` dá à tela o filme em espera: botão desativado + "Writing the next episode…".
const EM_VOO = new Set<string>()
const OUVINTES = new Set<() => void>()
let fotoEmVoo: string | null = null
function mudouEmVoo() {
  fotoEmVoo = EM_VOO.size ? [...EM_VOO][0] : null
  for (const f of OUVINTES) f()
}
function assinarEmVoo(f: () => void) { OUVINTES.add(f); return () => { OUVINTES.delete(f) } }
/** O id do filme cujo próximo episódio está sendo escrito agora (null = nenhum). Re-renderiza a tela ao começar e ao terminar. */
export function useProximoEpisodioEmVoo(): string | null {
  return useSyncExternalStore(assinarEmVoo, () => fotoEmVoo, () => null)
}
/** KINEO-PROXIMO-EPISODIO-0111 (revisão 2) — há uma ideia sendo escrita agora? A biblioteca pergunta ANTES de gravar
 *  series_continue_clicked: o clique ignorado durante a espera não pode inflar a medição. */
export function proximoEpisodioOcupado(): boolean {
  return EM_VOO.size > 0
}
/** Rótulo do botão enquanto espera (o mesmo nas duas telas). */
export const ROTULO_ESPERANDO = 'Writing the next episode…'

export interface PedidoDoEpisodio {
  direction?: import('@/lib/growth/filmDirections').FilmDirection
  directionIdea?: string
  surface: SuperficieDoEpisodio
  videoId: string
  /** Link de reserva (o de sempre da tela) — usado se o servidor falhar. */
  fallbackHref: string
  language?: string | null
  engine?: string | null
  durationSeconds?: number | null
  /** KINEO-PROXIMO-EPISODIO-0111-SEMANTICA — true = durationSeconds é o ALVO escolhido (tela de pronto); sem ele o servidor
   *  procura o alvo que o filme pediu antes de usar a medida do MP4 (a biblioteca). */
  durationIsTarget?: boolean
  /** KINEO-PROXIMO-EPISODIO-0111 (revisão) — o episódio que a tela JÁ mostra (cartão da tela de pronto): vai junto para o
   *  Studio receber o mesmo texto e o servidor não chamar um 2º escritor em paralelo. */
  episodio?: { title?: string | null; script?: string | null } | null
  completedParent?: CompletedParent | null
  /** VOLTA-EPISODIO-2212 — só serve o episódio que a tela mostrou: se o servidor não o aceitar, não navega e devolve ''. */
  somenteEsteEpisodio?: boolean
  /** Como navegar (router.push da tela); sem ele, window.location.assign. */
  navegar?: (href: string) => void
}

const PRAZO_MS = 12_000

/** Abre o Studio com o próximo episódio. Devolve o link usado (para teste/telemetria da tela). */
export async function abrirProximoEpisodio(p: PedidoDoEpisodio, ev?: { preventDefault(): void; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; button?: number }): Promise<string> {
  if (ev && (ev.metaKey || ev.ctrlKey || ev.shiftKey || (typeof ev.button === 'number' && ev.button !== 0))) return p.fallbackHref
  ev?.preventDefault()
  if (EM_VOO.size) return p.fallbackHref // já há uma ideia sendo escrita: o botão está desativado e diz isso
  EM_VOO.add(p.videoId)
  forgetEpisodeChoice()
  mudouEmVoo()
  void trackEvent(NEXT_EPISODE_CLICKED_EVENT, { surface: p.surface, video_id: p.videoId })
  let href = p.fallbackHref
  let via: 'server' | 'fallback' | 'refused' = 'fallback'
  let extras: Record<string, unknown> = {}
  try {
    const r = await fetch('/api/next-episode/studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromVideoId: p.videoId,
        direction: p.direction,
        directionIdea: p.directionIdea,
        language: p.language ?? undefined,
        engine: p.engine ?? undefined,
        durationSeconds: typeof p.durationSeconds === 'number' && p.durationSeconds > 0 ? p.durationSeconds : undefined,
        durationIsTarget: p.durationIsTarget === true ? true : undefined,
        episode: p.episodio && typeof p.episodio.script === 'string' && p.episodio.script.trim()
          ? { title: String(p.episodio.title ?? '').slice(0, 200), script: p.episodio.script.slice(0, EPISODIO_DA_TELA_MAX_CHARS) }
          : undefined,
      }),
      signal: AbortSignal.timeout(PRAZO_MS),
    })
    if (r.ok) {
      const d = (await r.json()) as { studioHref?: string; fichas?: string[]; wroteEpisode?: boolean; usedEpisode?: boolean; episodeOffTopic?: boolean; engine?: string | null; duration?: string | null; language?: string; characterSource?: string; characterReading?: Record<string, unknown>; durationSource?: string }
      if (p.somenteEsteEpisodio && (d.usedEpisode !== true || d.episodeOffTopic || !d.studioHref?.startsWith?.('/studio?'))) {
        href = ''
        via = 'refused'
        extras = { used_episode: d.usedEpisode === true, episode_off_topic: d.episodeOffTopic === true }
      } else if (typeof d.studioHref === 'string' && d.studioHref.startsWith('/studio?')) {
        href = d.studioHref
        if (EPISODE_CREDIT_ENABLED && d.usedEpisode === true && !d.episodeOffTopic &&
          p.completedParent?.id === p.videoId && p.episodio?.title && p.episodio.script) {
          const target = new URL(href, 'https://www.usekineo.com').searchParams
          if (filmeDeOrigemDoLink(target) === p.videoId) {
            rememberEpisodeChoice(p.completedParent, { title: p.episodio.title, script: p.episodio.script }, target.get('prompt') || '')
          }
        }
        via = 'server'
        extras = { fichas: Array.isArray(d.fichas) ? d.fichas.length : 0, wrote_episode: d.wroteEpisode === true, used_episode: d.usedEpisode === true, episode_off_topic: d.episodeOffTopic === true, engine: d.engine ?? null, duration: d.duration ?? null, language: d.language ?? null, character_source: d.characterSource ?? null, character_reading: d.characterReading ?? null, duration_source: d.durationSource ?? null } // KINEO-PROXIMO-EPISODIO-0111-SEMANTICA — auditoria da leitura da ficha
      }
    } else {
      extras = { status: r.status }
      if (p.somenteEsteEpisodio && r.status < 500) { href = ''; via = 'refused' }
    }
  } catch {
    extras = { status: 'network' }
  }
  void trackEvent(NEXT_EPISODE_LINK_READY_EVENT, { surface: p.surface, video_id: p.videoId, via, ...extras })
  EM_VOO.delete(p.videoId)
  mudouEmVoo()
  if (p.navegar) { if (href) p.navegar(href) }
  else if (href) window.location.assign(href)
  return href
}

/** next_episode_shown — UMA vez por tela montada (por superfície), com quantos botões a pessoa tem na frente. */
export function useProximoEpisodioVisto(surface: SuperficieDoEpisodio, botoes: number, videoId?: string | null) {
  const feito = useRef<string | null>(null)
  useEffect(() => {
    if (botoes <= 0) return
    const chave = `${surface}:${videoId ?? ''}`
    if (feito.current === chave) return
    feito.current = chave
    void trackEvent(NEXT_EPISODE_SHOWN_EVENT, { surface, buttons: botoes, video_id: videoId ?? null })
  }, [surface, botoes, videoId])
}
