'use client'

// KINEO-FILME-PRONTO-0912 — a tela da revelação aberta pelo e-mail de filme pronto. Ver o cabeçalho de page.tsx.
// O filme toca na estreia de sempre (PremiereResult: player, Download, Share) e a oferta da tela de pronto vem logo abaixo.

import { useEffect, useRef } from 'react'
import { trackEvent } from '@/lib/analytics'
import { PremiereResult } from '@/components/premiere/Premiere'
import FilmReadyFullVersionUpsell from '@/components/FilmReadyFullVersionUpsell'
import FilmDeliveryPlanOffer from '@/components/premiere/FilmDeliveryPlanOffer'
import { filmReadyEventMeta } from '@/lib/growth/filmeProntoAviso0912'
import type { OfertaDaRevelacao } from '@/lib/growth/ofertaDaRevelacao0912'

export interface FilmeDaRevelacao {
  id: string
  url: string
  poster: string | null
  title: string
  seconds: number | null
}

export default function FilmReadyReveal({ film, requestedId, oferta, from }: {
  film: FilmeDaRevelacao | null
  requestedId: string | null
  oferta: OfertaDaRevelacao
  /** de qual e-mail veio: 'delivery' (entrega imediata), 'nudge' (lembrete do cron) ou null (aberto sem e-mail). */
  from: 'delivery' | 'nudge' | null
}) {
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

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6 sm:py-10" data-film-ready-reveal="ok">
      <PremiereResult
        surface="film"
        kind="video"
        url={film.url}
        posterUrl={film.poster}
        title={film.title}
        meta={film.seconds ? `Ready · ${Math.round(film.seconds)} s` : 'Ready'}
        downloadHref={film.url}
        next={{ label: 'Next', title: 'Make another film', cta: 'Make another film', href: '/studio/create' }}
      >
        {oferta === 'full_version' ? (
          <FilmReadyFullVersionUpsell videoId={film.id} umaOferta freeFilmSeconds={film.seconds} />
        ) : oferta === 'next_film' ? (
          <FilmDeliveryPlanOffer currency={null} region="standard" canContinue={false} />
        ) : null}
      </PremiereResult>
      <p className="mt-4 text-center text-xs" style={{ color: 'var(--muted2)' }}>
        <a href="/library" style={{ color: 'var(--muted2)' }}>All my films</a>
      </p>
    </main>
  )
}
