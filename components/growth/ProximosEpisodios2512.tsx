'use client'
// SERIE-NO-PRONTO-2512 — os próximos episódios que o site já escreve para cada filme, logo abaixo da oferta. Eles existiam desde setembro, mas moravam no fim da
// página: em 30 dias, 155 pessoas tiveram a série escrita e 6 a viram. O toque abre o editor com o episódio pronto e o filme de origem; nada é gerado nem cobrado aqui.
import { useEffect, useRef, useState } from 'react'
import { useFluxoCopy } from '@/components/fluxoA/useFluxoCopy'
import { trackEvent } from '@/lib/analytics'
import { linkDoProximoEpisodio } from '@/lib/proximoEpisodioLink'
import './proximosEpisodios.css'

export const EPISODIOS_NA_TELA = 3
export type Episodio = { n: number; title: string; seed: string; language?: string; /** "Episode 2", já na língua da pessoa */ rotulo?: string }
type Resposta = { season?: { episodes?: unknown; language?: string; fromVideoId?: string } | null; affordableEpisodes?: number | null }

const episodiosDe = (r: Resposta | null): Episodio[] => (Array.isArray(r?.season?.episodes) ? r.season.episodes : [])
  .filter((e): e is Episodio => Boolean(e) && Number.isInteger(e.n) && typeof e.title === 'string' && Boolean(e.title.trim()) && typeof e.seed === 'string' && e.seed.trim().length >= 12)
  .slice(0, EPISODIOS_NA_TELA)

/** `soBusca`: a tela já tem o bloco com as fotos do filme; aqui só se busca a série e se entrega a ele por `aoChegar`. */
export default function ProximosEpisodios({ videoId, engine, duration, language, aspect, voiceMode, readOnly = false, soBusca = false, placement = 'ready_offer', aoChegar }: { videoId: string | null; engine: string; duration: number; language?: string | null; aspect?: string | null; voiceMode?: 'characters'; readOnly?: boolean; soBusca?: boolean; placement?: 'ready_offer' | 'library'; aoChegar?: (v: { videoId: string; episodios: Episodio[] }) => void }) {
  const t = useFluxoCopy()
  const [lido, setLido] = useState<{ videoId: string; episodios: Episodio[] } | null>(null)
  const raiz = useRef<HTMLElement>(null)
  const pedido = useRef<{ id: string; result: Promise<Resposta | null> } | null>(null)
  const visto = useRef<string | null>(null), entrega = useRef(aoChegar), rotulo = useRef((n: number) => String(n))
  entrega.current = aoChegar
  rotulo.current = n => t('Episode {n}').replace('{n}', String(n))
  useEffect(() => {
    if (!videoId) return
    let vivo = true
    // POST escreve a série uma vez por filme e depois só a devolve. Não cobra crédito. Falhou: a parte não aparece, nem com ideia genérica.
    if (pedido.current?.id !== videoId) {
      const result = fetch('/api/season?videoId=' + encodeURIComponent(videoId), readOnly
        ? { method: 'GET', credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout?.(12_000) }
        : { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', cache: 'no-store', body: JSON.stringify({ videoId }), signal: AbortSignal.timeout?.(30_000) })
        .then(r => r.ok ? r.json() as Promise<Resposta> : null)
      pedido.current = { id: videoId, result }
    }
    void pedido.current.result.catch(() => null).then(r => {
      if (!vivo) return
      const lista = r?.season?.fromVideoId && r.season.fromVideoId !== videoId ? [] : episodiosDe(r)
      const episodios = lista.length === EPISODIOS_NA_TELA ? lista : []
      if (episodios.length) setLido({ videoId, episodios })
      entrega.current?.({ videoId, episodios: episodios.map(e => ({ ...e, language: r?.season?.language, rotulo: rotulo.current(e.n) })) })
      if (episodios.length) void trackEvent('season_served', { episodes: episodios.length, affordable_episodes: r?.affordableEpisodes ?? null, asked_video_id: videoId, placement })
    })
    return () => { vivo = false }
  }, [videoId, placement])

  const episodios = lido && lido.videoId === videoId ? lido.episodios : []
  useEffect(() => {
    const el = raiz.current
    if (!el || !episodios.length || visto.current === videoId || !('IntersectionObserver' in window)) return
    const olho = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      visto.current = videoId; olho.disconnect()
      void trackEvent('season_shown', { episodes: episodios.length, placement: 'ready_offer' })
    }, { threshold: .35 })
    olho.observe(el)
    return () => olho.disconnect()
  }, [episodios.length, videoId])

  if (soBusca || !episodios.length) return null
  return <section ref={raiz} className="pe-serie" data-proximos-episodios="" aria-labelledby="pe-titulo">
    <h2 id="pe-titulo">{t('What happens next?')}</h2>
    <ol>{episodios.map(e => {
      const href = linkDoProximoEpisodio({ prompt: e.seed, voiceMode, parentVideoId: videoId, engine, duration, language: language ?? undefined, aspect: aspect ?? undefined })
      return href ? <li key={e.n}><a href={href} data-episodio-pronto={e.n} onClick={() => { void trackEvent('season_episode_clicked', { episode: e.n, placement: 'ready_offer' }) }}>
        <small>{t('Episode {n}').replace('{n}', String(e.n))}</small><b dir="auto">{e.title}</b>
      </a></li> : null
    })}</ol>
    <p><a href="/create/film?intent_campaign=ready_new_idea" data-outra-ideia="" onClick={() => { void trackEvent('season_new_idea_clicked', { placement: 'ready_offer' }) }}>{t('Start with another idea')}</a></p>
  </section>
}
