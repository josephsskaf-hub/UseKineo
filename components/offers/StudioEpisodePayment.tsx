'use client'

import { starterTerms } from '@/lib/billing/planTerms'
import { useEffect, useState } from 'react'
import { FAILED_FILM_CREDIT_NOTICE, MONTHLY_REFUND_DAYS } from '@/lib/checkoutPricing'
import { annualOfferClock } from '@/lib/billing/annualWelcomeOffer'
import { MONTHLY_FIRST_MONTH_PERCENT_OFF } from '@/lib/billing/monthlyFirstMonthOffer'
import type { EpisodeStarterQuote } from '@/lib/billing/episodeStarterQuote'
import { PAREDE_EPISODIO_0712 } from '@/lib/offers/continuationEpisodeChoice'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { EDITION_EPISODE_CSS } from '@/components/siteNovo/episodeStyle'
import type { ContinuationModalProps } from './ContinuationCreditModal'
import ConversionDialog, { ConversionPayButton, panel } from './ConversionDialog'
import EpisodeFilmPreview from './EpisodeFilmPreview'
import './studioEpisodePayment.css'

export default function StudioEpisodePayment({ choice, refundOnFailure, loading, error, onPay, onClose, onSeePlans }: ContinuationModalProps) {
  const { film, episode } = choice
  const [quote, setQuote] = useState<EpisodeStarterQuote | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const [draftError, setDraftError] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [mediaError, setMediaError] = useState(false)
  const [remaining, setRemaining] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    let clock: number | undefined
    async function readQuote() {
      const sent = performance.now()
      const response = await fetch('/api/library/offer-currency?episode=1', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      const data: EpisodeStarterQuote | null = response.ok ? await response.json() : null
      if (controller.signal.aborted) return
      if (data?.actor !== film.owner || !data.regular || !Number.isFinite(data.firstCredits) || !Number.isFinite(data.renewalCredits)) {
        setUnavailable(true)
        return
      }
      if (data.promo && data.endsAtMs !== null && Number.isFinite(data.endsAtMs) && Number.isFinite(data.nowMs)) {
        // Subtract time in transit. Changing the browser's wall clock cannot extend the offer.
        const deadline = sent + (data.endsAtMs - data.nowMs)
        if (deadline <= performance.now()) { setUnavailable(true); return }
        const tick = () => {
          const left = Math.max(0, deadline - performance.now())
          setRemaining(left)
          if (left === 0) {
            window.clearInterval(clock)
            setQuote(null)
            void readQuote().catch(() => { if (!controller.signal.aborted) setUnavailable(true) })
          }
        }
        clock = window.setInterval(tick, 250)
        tick()
      }
      setQuote(data)
    }
    void readQuote().catch(() => { if (!controller.signal.aborted) setUnavailable(true) })
    return () => { controller.abort(); window.clearInterval(clock) }
  }, [film.owner])

  const siteNovoActive = useSiteNovoActive()
  const promo = remaining > 0 ? quote?.promo : null
  const terms = quote && starterTerms(promo || quote.regular, quote.regular, quote.renewalCredits, choice.cost)
  const usePlans = !quote || Boolean(error) || draftError
  const editionWall = siteNovoActive && !PAREDE_EPISODIO_0712

  return <ConversionDialog onClose={onClose} labelledBy="episode-wall-title" edition={editionWall}>
    {editionWall && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + EDITION_EPISODE_CSS }} />}
    <div className={editionWall ? 'studio-episode-wall edition-episode-wall' : 'studio-episode-wall'}>
      <h2 id="episode-wall-title">Make this episode</h2>
      <p className="ep-subtitle">Your trial has ended. Your episode is saved here.</p>
      <EpisodeFilmPreview film={film} label="Your finished film" />
      <section className="ep-draft" aria-label="Your next episode" style={panel}>
        <span>Your next episode · Draft</span>
        <h3>{episode.title}</h3>
        <p tabIndex={0} aria-label="Selected script">{episode.script}</p>
      </section>
      <section className="ep-offer" aria-label="Starter monthly subscription">
        <h3>{terms?.heading ?? 'Starter plan, monthly'}</h3>
        {terms && <><strong className="ep-terms">{terms.amount}</strong><p>{terms.includes}</p></>}
        {promo && <p className="ep-promo">{quote?.percentOff ?? MONTHLY_FIRST_MONTH_PERCENT_OFF}% off your first month <span key={annualOfferClock(remaining)}>· {annualOfferClock(remaining)} left</span></p>}
        {quote ? <p className="ep-renew">Cancel anytime in Account → Billing.</p>
          : <p role="status">{unavailable ? 'Open plans to check the price for your account.' : 'Checking your billing currency…'}</p>}
        <details><summary>Refund terms</summary><p>Email us within {MONTHLY_REFUND_DAYS} days of your first monthly payment for a full refund. {refundOnFailure && FAILED_FILM_CREDIT_NOTICE}</p></details>
        {error && <p role="alert">Open plans to continue with Starter.</p>}
        {draftError && <p role="alert">Keep this tab open and copy your script before continuing.</p>}
        <form action="/pricing#plans" method="get" target="_blank" rel="noopener noreferrer" onSubmit={event => {
          if (usePlans) { onSeePlans?.(); return }
          event.preventDefault()
          if (onPay() === false) setDraftError(true)
        }}>
          <ConversionPayButton className="ep-primary" type="submit" disabled={loading}>
            {loading ? 'Opening checkout…' : usePlans ? 'View Starter on plans' : `Pay ${promo || quote.regular} today · Continue to Stripe`}
          </ConversionPayButton>
        </form>
        <div className="ep-exits">
          <button type="button" onClick={onClose}>Back to my episode</button>
          <a href="/pricing" target="_blank" rel="noopener noreferrer" onClick={onSeePlans}>See all plans</a>
        </div>
      </section>
    </div>
  </ConversionDialog>
}
