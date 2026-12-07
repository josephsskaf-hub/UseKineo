'use client'

import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import { DownloadUpsellCard } from '@/components/growth/DownloadUpsell'
import { trackEvent } from '@/lib/analytics'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import { coercePriceRegion, type PriceRegion } from '@/lib/checkoutPricing'
import { SAME_FILM_EVENTS, SAME_FILM_VERSION, sameFilmCopy, type SameFilmImpression } from '@/lib/growth/ofertaMesmoFilme0712'

type Status = SameFilmImpression['kind'] | 'loading' | 'unavailable' | 'error'

export function SameFilmDownloadOffer({ actor, film, language, campaign, impression }: {
  actor: string
  film: string
  language: string
  campaign: string | null
  impression: MutableRefObject<SameFilmImpression | null>
}) {
  const root = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [quote, setQuote] = useState<{ usd: boolean; region: PriceRegion }>({ usd: false, region: 'standard' })
  const [attempt, setAttempt] = useState(0)
  const checkout = useCheckoutLaunch('same_film_download')
  const text = sameFilmCopy(language, quote.region, quote.usd)

  useEffect(() => {
    const controller = new AbortController()
    const options = { credentials: 'same-origin', cache: 'no-store', signal: controller.signal } as const
    // Only a positive response for THIS film and this authenticated session can open its checkout.
    void fetch('/api/compose/clean-copy?video_id=' + encodeURIComponent(film), options)
      .then(async response => {
        if (!response.ok) throw new Error('clean_copy_unconfirmed')
        const result = await response.json()
        if (result?.video_id !== film || !['stored', 'reexport', 'unavailable'].includes(result.status)) throw new Error('wrong_film_or_status')
        if (!controller.signal.aborted) setStatus(result.checkout_ready === true ? result.status : 'unavailable')
      }).catch(() => { if (!controller.signal.aborted) setStatus('error') })
    void fetch('/api/library/offer-currency', options)
      .then(async response => {
        if (!response.ok) return
        const data = await response.json()
        if (!controller.signal.aborted) setQuote({ usd: data?.settlement_currency === 'usd', region: coercePriceRegion(data?.region) })
      }).catch(() => { /* The subscription still has a name when the settlement currency is unknown. */ })
    return () => controller.abort()
  }, [actor, film, attempt])

  useEffect(() => {
    const element = root.current
    if (!element || (status !== 'stored' && status !== 'reexport') || typeof IntersectionObserver === 'undefined') return
    const alreadySeen = () => impression.current?.actor === actor && impression.current.film === film
    if (alreadySeen()) return
    const observer = new IntersectionObserver(entries => {
      if (alreadySeen() || document.visibilityState !== 'visible' || !entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5)) return
      observer.disconnect()
      impression.current = { actor, film, kind: status }
      void trackEvent(SAME_FILM_EVENTS.seen, { version: SAME_FILM_VERSION, surface: 'done_screen', video_id: film, clean_copy: status })
    }, { threshold: 0.5 })
    const recheck = () => {
      if (document.visibilityState === 'visible' && !alreadySeen()) { observer.unobserve(element); observer.observe(element) }
    }
    observer.observe(element)
    document.addEventListener('visibilitychange', recheck)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', recheck) }
  }, [actor, film, status, impression])

  if (status === 'loading' || status === 'unavailable') return null
  if (status === 'error') return <p role="status" className="same-film-retry">{text.error}{' '}
    <button type="button" onClick={() => { setStatus('loading'); setAttempt(n => n + 1) }}>{text.retry}</button></p>

  const params = new URLSearchParams({ tier: 'starter', billing: 'monthly', intro: '1', return: 'wm', video_id: film })
  const plans = new URLSearchParams()
  if (campaign) { params.set('intent_campaign', campaign); plans.set('intent_campaign', campaign) }
  const metadata = { version: SAME_FILM_VERSION, surface: 'done_screen', video_id: film, clean_copy: status, tier: 'starter' }
  return <DownloadUpsellCard sameFilm copy={text} surface="done_screen_top" videoId={film}
    showReexportNotice={status === 'reexport'} impressionRef={root}
    pending={checkout.pending !== null} error={checkout.error}
    plansHref={plans.size ? '/pricing?' + plans.toString() + '#plans' : '/pricing#plans'}
    onPlans={() => { void trackEvent(SAME_FILM_EVENTS.plans, metadata) }}
    onBuy={() => {
      if (checkout.launch('starter', '/api/stripe/checkout?' + params.toString(), metadata)) {
        void trackEvent(SAME_FILM_EVENTS.plan, metadata)
      }
    }} />
}

