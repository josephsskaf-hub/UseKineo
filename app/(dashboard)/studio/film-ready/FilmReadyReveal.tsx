'use client'

import Take2 from '@/components/video/Take2'

import SegundoNaVolta0201 from '@/components/checkout/SegundoNaVolta0201'
import { useMensagem } from '@/components/Maestro2912'

// KINEO-FILME-PRONTO-0912 — a tela da revelação aberta pelo e-mail de filme pronto. Ver o cabeçalho de page.tsx.
// O filme toca na estreia de sempre (PremiereResult: player, Download, Share) e a oferta da tela de pronto vem logo abaixo.

import { useEffect, useRef, useState } from 'react'
import type { EpisodeSettings } from '@/lib/growth/episodeGuide'
import FilmDirections from '@/components/library/FilmDirections'
import ProximosEpisodios, { type Episodio } from '@/components/growth/ProximosEpisodios2512'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import QualityRefundNotice2712 from '@/components/billing/QualityRefundNotice2712'
import { SameFilmDownloadOffer } from '@/components/growth/SameFilmDownloadOffer'
import { sameFilmCopy, type SameFilmImpression } from '@/lib/growth/ofertaMesmoFilme0712'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import './film-retry.css'
import '@/components/growth/continuacao.css'
import { marcarStripeAberta0912 } from '@/lib/growth/umaSuperficie0912'
import { trackEvent, trackClosedEvent } from '@/lib/analytics'
import { createCrossTabResultVideoEmitter, createResultVideoValueSampler } from '@/lib/growth/resultVideoValueSample'
import { PremiereResult } from '@/components/premiere/Premiere'
import FilmReadyFullVersionUpsell from '@/components/FilmReadyFullVersionUpsell'
import SecondFilm from '@/components/growth/SecondFilm0101'
import { nativeFilmApp } from '@/lib/growth/filmReturn0101'
import FilmDeliveryPlanOffer from '@/components/premiere/FilmDeliveryPlanOffer'
import { filmReadyEventMeta } from '@/lib/growth/filmeProntoAviso0912'
import type { OfertaDaRevelacao } from '@/lib/growth/ofertaDaRevelacao0912'

export interface FilmeDaRevelacao {
  second?: boolean
  suggestion?: string
  id: string
  url: string
  poster: string | null
  title: string
  seconds: number | null
  settings?: EpisodeSettings
}

export function EmailDirections({ film }: { film: FilmeDaRevelacao }) {
  const [season, setSeason] = useState<{ videoId: string; episodios: Episodio[] }>()
  const settings = film.settings
  if (settings?.voiceMode !== 'characters') return null
  return <>
    <ProximosEpisodios videoId={film.id} engine={settings.engine ?? 'seedance'} duration={settings.seconds ?? film.seconds ?? 0}
      readOnly soBusca aoChegar={setSeason} />
    <FilmDirections videoId={film.id} title={film.title} poster={film.poster} surface="delivery" settings={settings}
      duration={film.seconds} episodios={season?.videoId === film.id ? season.episodios : undefined} />
  </>
}

export default function FilmReadyReveal({ film, actor, requestedId, oferta, from, retryOwner, campaign }: {
  actor: string
  retryOwner?: string | null
  campaign?: string | null
  film: FilmeDaRevelacao | null
  requestedId: string | null
  oferta: OfertaDaRevelacao
  /** de qual e-mail veio: 'delivery' (entrega imediata), 'nudge' (lembrete do cron) ou null (aberto sem e-mail). */
  from: 'delivery' | 'nudge' | null
}) {
  const reveal = useRef<HTMLElement>(null)
  const videoId = film?.id
  const language = useInterfaceLanguage('avisos')
  const labels = sameFilmCopy(language, 'standard', null, 0, useRegraDaCompra())
  const impression = useRef<SameFilmImpression | null>(null)
  const returned = useRef<string | null>(null)
  useEffect(() => {
    if (!retryOwner || !videoId || returned.current === videoId) return
    returned.current = videoId
    marcarStripeAberta0912()
    void trackEvent('checkout_cancelled', { tier: 'starter', billing: 'monthly', return_to_watermark: true,
      video_id: videoId, intent_campaign: campaign ?? null })
  }, [videoId, retryOwner, campaign])
  // Measure actual visible playback separately from both opening the link and editor autoplay.
  useEffect(() => {
    const el = reveal.current?.querySelector('video')
    if (!videoId || !el || !navigator.locks) return
    const attemptId = 'reveal.' + videoId
    const emit = createCrossTabResultVideoEmitter({
      attemptId,
      requestLock: async (name, run) => (await navigator.locks.request(name, () => run())) === true,
      readLatch: key => localStorage.getItem(key),
      writeLatch: (key, value) => localStorage.setItem(key, value),
      removeLatch: key => localStorage.removeItem(key),
      emit: meta => trackClosedEvent('film_reveal_played_5s', {
        video_id: videoId, entry: from ?? 'direct', threshold_seconds: meta.threshold_seconds,
      }, '/studio/film-ready'),
    })
    const sampler = createResultVideoValueSampler({
      attemptId, initialVisible: !document.hidden,
      context: () => ({ attemptId, quality: null, durationSeconds: film?.seconds, firstDeliveryStatus: 'unresolved' }),
      emit,
    })
    const play = () => {
      if (!el.paused && !el.ended && !el.seeking && el.readyState >= 3) sampler.playing(el.currentTime)
    }
    const abort = new AbortController()
    const opts = { signal: abort.signal }
    for (const event of ['playing', 'seeked']) el.addEventListener(event, play, opts)
    for (const event of ['pause', 'waiting', 'seeking', 'stalled', 'ended']) el.addEventListener(event, sampler.pause, opts)
    el.addEventListener('timeupdate', () => sampler.progress(el.currentTime), opts)
    document.addEventListener('visibilitychange', () => sampler.visibility(!document.hidden, el.currentTime), opts)
    play()
    return () => { abort.abort(); sampler.destroy() }
  }, [videoId, film?.seconds, from])

  const medido = useRef(false)
  useEffect(() => {
    if (medido.current || !from) return
    medido.current = true
    // revisor 09/12 — recarregar a aba (ou voltar pelo histórico) não é abrir o e-mail de novo: uma medida por aba e filme.
    const chave = `kineo_film_ready_reveal_opened:${film?.id ?? requestedId ?? 'none'}:${from}`
    try { if (sessionStorage.getItem(chave) === '1') return; sessionStorage.setItem(chave, '1') } catch { /* sem storage: mede como antes */ }
    void trackEvent('film_ready_email_opened_reveal', filmReadyEventMeta('emailOpenedReveal', {
      video_id: film?.id ?? requestedId,
      found: Boolean(film),
      offer: film ? oferta : 'none',
      from,
    }))
  }, [film, requestedId, oferta, from])

  // O servidor validou a volta do checkout deste filme. Uma produção em
  // outra aba não deve tirar da pessoa a opção de concluir a compra.
  const retomada = !!retryOwner && retryOwner === actor
  // Resolve the native bridge after hydration, before choosing either offer.
  const [native, setNative] = useState<boolean | null>(null)
  useEffect(() => { setNative(nativeFilmApp()) }, [])
  const mostrar = useMensagem(retomada ? 'dinheiro' : 'completo', !!film && (!retryOwner || retomada)) &&
    (!film?.second || native !== null)
  if (!film) {
    return (
      <main className="mx-auto w-full max-w-xl px-4 py-10" data-film-ready-reveal="missing">
        <section className="rounded-2xl px-5 py-6" style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--text)' }}>
          <h1 className="m-0 text-lg font-bold">We couldn&apos;t open this film</h1>
          <p className="mt-2 mb-4 text-sm" style={{ color: 'var(--muted2)' }}>
            It may still be finishing, or it belongs to another account. All your finished films are in your Library.
          </p>
          <a href="/library" className="inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold"
            style={{ background: 'var(--accent)', color: 'var(--on-accent)', textDecoration: 'none' }}>Open my Library</a>
        </section>
      </main>
    )
  }

  const second = film.second && native === false
  return (
    <main ref={reveal} className="mx-auto w-full max-w-xl px-4 py-6 sm:py-10" data-film-ready-reveal="ok">
      <PremiereResult
        surface="film"
        kind="video"
        url={film.url}
        posterUrl={film.poster}
        title={film.title}
        meta={film.seconds ? `${labels.ready} · ${Math.round(film.seconds)} s` : labels.ready}
        downloadLabel={labels.download} shareLabel={labels.share}
        premiereLabel={labels.premiere} copiedLabel={labels.copied}
        downloadHref={film.url} quietDownload={!retryOwner && (oferta === 'full_version' || oferta === 'next_film')}
        next={retryOwner || !mostrar || second || oferta !== 'none' ? null : { label: 'Next', title: 'Make another film', cta: 'Make another film', href: '/studio/create' }}
      >
        {!mostrar ? null : retryOwner ? (
          <div className="film-retry">
            <p role="status">{labels.resumed}</p>
            <SameFilmDownloadOffer key={`${retryOwner}:${film.id}`} actor={retryOwner} film={film.id}
              campaign={campaign ?? null} language={language} impression={impression} placement="checkout_return"
              confirmPlan />
          </div>
        ) : second ? (
          <SecondFilm actor={actor} video={film.id} language={language} suggestion={film.suggestion || `What happens next in “${film.title}”?`}>
            {oferta === 'full_version' ? link => <FilmReadyFullVersionUpsell
              videoId={film.id} actor={actor} umaOferta freeFilmSeconds={film.seconds} differentFilm={link} /> : undefined}
          </SecondFilm>
        ) : oferta === 'full_version' ? (
          <FilmReadyFullVersionUpsell videoId={film.id} actor={actor} umaOferta freeFilmSeconds={film.seconds} />
        ) : oferta === 'next_film' ? (
          <FilmDeliveryPlanOffer currency={null} region="standard" canContinue={false} />
        ) : <Take2 video={film.id} />}
      </PremiereResult>
      {mostrar && <SegundoNaVolta0201 surface="ready" />}
      {mostrar && !retryOwner && !second && film.settings && <EmailDirections key={film.id} film={film} />}
      <QualityRefundNotice2712 ownerId={actor} videoId={film.id} />
      <p className="mt-4 text-center text-xs" style={{ color: 'var(--muted2)' }}>
        <a href="/library" style={{ color: 'var(--muted2)' }}>{labels.films}</a>
        {retryOwner && <a href="/studio/create" style={{ color: 'var(--muted2)', marginInlineStart: 16 }}>{labels.another}</a>}
      </p>
    </main>
  )
}
