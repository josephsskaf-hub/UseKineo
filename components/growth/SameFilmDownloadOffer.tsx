'use client'

import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { DownloadUpsellCard } from '@/components/growth/DownloadUpsell'
import { trackEvent } from '@/lib/analytics'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import { SAME_FILM_EVENTS, SAME_FILM_VERSION, sameFilmCopy, sameFilmPriceMetadata, type SameFilmImpression } from '@/lib/growth/ofertaMesmoFilme0712'
import { useSameFilmQuote } from './useSameFilmQuote'

type Status = SameFilmImpression['kind'] | 'loading' | 'unavailable' | 'error'

export function SameFilmDownloadOffer({ actor, film, language, campaign, impression, confirmPlan, fallback, placement = 'download' }: {
  actor: string
  film: string
  language: string
  campaign: string | null
  impression: MutableRefObject<SameFilmImpression | null>
  confirmPlan?: boolean
  fallback?: ReactNode
  placement?: 'ready' | 'download' | 'checkout_return'
}) {
  const root = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<Status>('loading')
  const quote = useSameFilmQuote(actor)
  const [attempt, setAttempt] = useState(0)
  const checkout = useCheckoutLaunch('same_film_download')
  const msLeft = quote.remaining()
  const text = sameFilmCopy(language, quote.region, quote.currency, msLeft)
  // Never leave a confirmation for a different currency or first payment open.
  const priceKey = text.sub + (text.welcome?.terms ?? '')

  useEffect(() => {
    const controller = new AbortController()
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
        if (!controller.signal.aborted) setStatus(result.checkout_ready === true ? result.status : 'unavailable')
      }).catch(() => { if (!controller.signal.aborted) setStatus('error') })
      .finally(() => { if (timer !== null) window.clearTimeout(timer) })
    return () => { controller.abort(); if (timer !== null) window.clearTimeout(timer) }
  }, [actor, film, attempt])

  useEffect(() => {
    const element = root.current
    if (!element || !quote.ready || (status !== 'stored' && status !== 'reexport') || typeof IntersectionObserver === 'undefined') return
    const alreadySeen = () => impression.current?.actor === actor && impression.current.film === film
    if (impression.current?.actor === actor && impression.current.film === film) {
      impression.current.deadline = quote.deadline
      return
    }
    const observer = new IntersectionObserver(entries => {
      if (alreadySeen() || document.visibilityState !== 'visible' || !entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5)) return
      observer.disconnect()
      impression.current = { actor, film, kind: status, deadline: quote.deadline }
      void trackEvent(SAME_FILM_EVENTS.seen, { version: SAME_FILM_VERSION, surface: 'done_screen', placement, video_id: film, clean_copy: status,
        ...sameFilmPriceMetadata(quote.deadline !== null && quote.deadline > performance.now()) })
    }, { threshold: 0.5 })
    const recheck = () => {
      if (document.visibilityState === 'visible' && !alreadySeen()) { observer.unobserve(element); observer.observe(element) }
    }
    observer.observe(element)
    document.addEventListener('visibilitychange', recheck)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', recheck) }
  }, [actor, film, status, impression, quote.ready, quote.deadline, priceKey, placement])

  if (status === 'loading') return null
  if (status === 'unavailable') return fallback ?? null
  if (status === 'error' && fallback) return fallback
  if (status === 'error') return <p role="status" className="same-film-retry">{text.error}{' '}
    <button type="button" onClick={() => { setStatus('loading'); setAttempt(n => n + 1) }}>{text.retry}</button></p>
  if (!quote.ready) return null
  if (!quote.currency) return fallback ?? <p role="status">{text.error}</p>

  const params = new URLSearchParams({ tier: 'starter', billing: 'monthly', intro: '1', return: 'wm', video_id: film })
  const plans = new URLSearchParams()
  if (campaign) { params.set('intent_campaign', campaign); plans.set('intent_campaign', campaign) }
  const metadata = () => ({ version: SAME_FILM_VERSION, surface: 'done_screen', placement, video_id: film, clean_copy: status, tier: 'starter',
    ...sameFilmPriceMetadata(quote.remaining() > 0) })
  return <DownloadUpsellCard key={priceKey} sameFilm copy={text} placement={placement} surface="done_screen_top" videoId={film}
    confirmPlan={confirmPlan}
    expired={quote.deadline !== null && msLeft <= 0}
    showReexportNotice={status === 'reexport'} impressionRef={root}
    pending={checkout.pending !== null} error={checkout.error}
    plansHref={plans.size ? '/pricing?' + plans.toString() + '#plans' : '/pricing#plans'}
    onPlans={() => { void trackEvent(SAME_FILM_EVENTS.plans, metadata()) }}
    onBuy={() => {
      if (text.welcome && quote.remaining() <= 0) return
      const clicked = metadata()
      if (checkout.launch('starter', '/api/stripe/checkout?' + params.toString(), clicked)) {
        void trackEvent(SAME_FILM_EVENTS.plan, clicked)
      }
    }} />
}

