'use client'

import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { DownloadUpsellCard } from '@/components/growth/DownloadUpsell'
import { trackEvent } from '@/lib/analytics'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import { SAME_FILM_EVENTS, SAME_FILM_VERSION, sameFilmCopy, sameFilmPriceMetadata, type SameFilmImpression } from '@/lib/growth/ofertaMesmoFilme0712'
import { savePaidEpisode } from '@/lib/growth/voltaEpisodio2212'
import { CLEAN_COPY_LAYOUT, NEXT_EPISODE_LAYOUT, readyEpisodeCopy } from '@/lib/growth/telaPronta2212'
import { useSameFilmQuote } from './useSameFilmQuote'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612

type Status = SameFilmImpression['kind'] | 'loading' | 'unavailable' | 'error'

function useCleanCopyAvailability(actor?: string | null, film?: string | null) {
  const [reply, setReply] = useState<{ actor: string; film: string; status: Status } | null>(null)
  const [revision, refresh] = useState(0)
  useEffect(() => {
    if (!actor || !film) { setReply(null); return }
    const setStatus = (status: Status) => setReply({ actor, film, status })
    const controller = new AbortController()
    let recheck: number | undefined
    const timer = typeof window === 'undefined' ? null : window.setTimeout(() => {
      controller.abort()
      setStatus('error')
    }, 6000)
    const options = { credentials: 'same-origin', cache: 'no-store', signal: controller.signal } as const
    // Only a positive response for THIS film and this authenticated session can open its checkout.
    void fetch('/api/compose/clean-copy?video_id=' + encodeURIComponent(film), options)
      .then(async response => {
        if (!response.ok) throw new Error('clean_copy_unconfirmed')
        const result = await response.json()
        if (result?.video_id !== film || !['stored', 'reexport', 'unavailable'].includes(result.status)) throw new Error('wrong_film_or_status')
        if (controller.signal.aborted) return
        if (result.checkout_ready && result.recheck_ms > 0 && typeof window !== 'undefined') {
          recheck = window.setTimeout(() => { setReply(null); refresh(n => n + 1) }, result.recheck_ms)
        }
        setStatus(result.checkout_ready === true ? result.status : 'unavailable')
      }).catch(() => { if (!controller.signal.aborted) setStatus('error') })
      .finally(() => { if (timer !== null) window.clearTimeout(timer) })
    return () => {
      controller.abort()
      if (timer !== null) window.clearTimeout(timer)
      if (recheck !== undefined) window.clearTimeout(recheck)
    }
  }, [actor, film, revision])
  const status: Status = reply && reply.actor === actor && reply.film === film ? reply.status : 'loading'
  return { status, retry: () => { setReply(null); refresh(n => n + 1) } }
}

export function useCanOfferCleanCopy(actor?: string | null, film?: string | null) {
  const { status } = useCleanCopyAvailability(actor, film)
  return !!actor && !!film && status !== 'unavailable'
}

export function VerifiedCleanCopy({ actor, film, children }: { actor?: string; film: string; children: ReactNode }) {
  return useCanOfferCleanCopy(actor, film) ? <>{children}</> : null
}

export function SameFilmDownloadOffer({ actor, film, language, campaign, impression, confirmPlan, fallback, placement = 'download', episodeTitle = null, episodeScript = null }: {
  actor: string
  film: string
  language: string
  campaign: string | null
  impression: MutableRefObject<SameFilmImpression | null>
  confirmPlan?: boolean
  fallback?: ReactNode
  placement?: 'ready' | 'download' | 'checkout_return'
  /** The episode already written for this film. Only the ready slot opens with it. */
  episodeTitle?: string | null
  episodeScript?: string | null
}) {
  const root = useRef<HTMLDivElement>(null)
  const { status, retry } = useCleanCopyAvailability(actor, film)
  const quote = useSameFilmQuote(actor)
  const checkout = useCheckoutLaunch('same_film_download')
  const msLeft = quote.remaining()
  const regra = useRegraDaCompra() // KINEO-CREDITO-POR-SEGUNDO-2612
  const text = sameFilmCopy(language, quote.region, quote.currency, msLeft, regra, quote)
  const episode = placement === 'ready' ? readyEpisodeCopy(language, episodeTitle, undefined, undefined, undefined, regra) : null
  const layout = episode ? NEXT_EPISODE_LAYOUT : CLEAN_COPY_LAYOUT
  // Never leave a confirmation for a different currency or first payment open.
  const priceKey = text.sub + (text.welcome?.terms ?? '')

  useEffect(() => {
    const element = root.current
    if (!element || !quote.ready || (status !== 'stored' && status !== 'reexport') || typeof IntersectionObserver === 'undefined') return
    // One impression per film, place and layout: the episode may arrive after the card is already on screen.
    const view = placement + ':' + layout
    const sameFilm = () => impression.current?.actor === actor && impression.current.film === film ? impression.current : null
    const alreadySeen = () => sameFilm()?.seen?.includes(view) === true
    if (impression.current && alreadySeen()) {
      impression.current.deadline = quote.deadline
      return
    }
    const observer = new IntersectionObserver(entries => {
      if (alreadySeen() || document.visibilityState !== 'visible' || !entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5)) return
      observer.disconnect()
      impression.current = { actor, film, kind: status, deadline: quote.deadline, seen: [...(sameFilm()?.seen ?? []), view] }
      void trackEvent(SAME_FILM_EVENTS.seen, { version: SAME_FILM_VERSION, surface: 'done_screen', placement, layout, video_id: film, clean_copy: status,
        ...sameFilmPriceMetadata(quote.deadline !== null && quote.deadline > performance.now()) })
    }, { threshold: 0.5 })
    const recheck = () => {
      if (document.visibilityState === 'visible' && !alreadySeen()) { observer.unobserve(element); observer.observe(element) }
    }
    observer.observe(element)
    document.addEventListener('visibilitychange', recheck)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', recheck) }
  }, [actor, film, status, impression, quote.ready, quote.deadline, priceKey, placement, layout])

  if (status === 'loading') return null
  if (status === 'unavailable') return fallback ?? null
  if (status === 'error') return fallback ?? <p role="status" className="same-film-retry">{text.error}{' '}
    <button type="button" onClick={retry}>{text.retry}</button></p>
  if (!quote.ready) return null
  if (!quote.currency) return fallback ?? <p role="status">{text.error}</p>

  const params = new URLSearchParams({ tier: 'starter', billing: 'monthly', intro: '1', return: 'wm', video_id: film })
  const plans = new URLSearchParams()
  if (campaign) { params.set('intent_campaign', campaign); plans.set('intent_campaign', campaign) }
  const metadata = () => ({ version: SAME_FILM_VERSION, surface: 'done_screen', placement, layout, video_id: film, clean_copy: status, tier: 'starter',
    ...sameFilmPriceMetadata(quote.remaining() > 0) })
  return <DownloadUpsellCard key={priceKey} sameFilm copy={text} placement={placement} surface="done_screen_top" videoId={film}
    confirmPlan={confirmPlan} episode={episode} layout={layout}
    expired={quote.deadline !== null && msLeft <= 0}
    showReexportNotice={status === 'reexport'} impressionRef={root}
    pending={checkout.pending !== null} error={checkout.error}
    plansHref={plans.size ? '/pricing?' + plans.toString() + '#plans' : '/pricing#plans'}
    onPlans={() => { void trackEvent(SAME_FILM_EVENTS.plans, metadata()) }}
    onBuy={() => {
      if (text.welcome && quote.remaining() <= 0) return
      const clicked = metadata()
      savePaidEpisode(actor, film, episode && episodeTitle && episodeScript ? { title: episodeTitle, script: episodeScript } : null)
      if (checkout.launch('starter', '/api/stripe/checkout?' + params.toString(), clicked)) {
        void trackEvent(SAME_FILM_EVENTS.plan, clicked)
      }
    }} />
}

