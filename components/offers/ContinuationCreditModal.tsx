'use client'

import { useEffect, useRef, useState } from 'react'
import { INTRO_CREDITS, TIER_CREDITS, coercePriceRegion, formatCheckoutMoney } from '@/lib/checkoutPricing'
import { formatSettlementMoney, type SettlementCurrency } from '@/lib/settlementCurrency'
import { monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'
import { useWelcomeOffers } from '@/components/pricing/AnnualOfferCountdown'
import { starterMonthlyTerms } from '@/lib/offers/continuationCreditModal'
import type { EpisodeChoice } from '@/lib/offers/continuationEpisodeChoice'
import { studioEpisodeWall } from '@/lib/offers/continuationEpisodeChoice'
import StudioEpisodePayment from './StudioEpisodePayment'
import './continuationCreditModal.css'

export type ContinuationModalProps = {
  choice: EpisodeChoice; reason: string; refundOnFailure: boolean; loading: boolean; error?: string | null
  onPay: () => void | false; onClose: () => void; onSeePlans?: () => void
}

export default function ContinuationCreditModal(props: ContinuationModalProps) {
  return studioEpisodeWall(props.reason)
    ? <StudioEpisodePayment key={props.choice.film.owner + '/' + props.choice.film.id} {...props} />
    : <LegacyEpisodePayment {...props} />
}

function LegacyEpisodePayment({ choice, reason, refundOnFailure, loading, error, onPay, onClose, onSeePlans }: ContinuationModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [watching, setWatching] = useState(false)
  const [quote, setQuote] = useState<{ currency: SettlementCurrency; terms: ReturnType<typeof starterMonthlyTerms> } | null>(null)
  const welcome = useWelcomeOffers()

  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    return () => { node?.close() }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    // This account-scoped quote uses the same settlement decision as monthly checkout.
    void fetch('/api/library/offer-currency', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        const currency = data?.settlement_currency
        if (!controller.signal.aborted && (currency === 'usd' || currency === 'brl')) {
          setQuote({ currency, terms: starterMonthlyTerms(currency, coercePriceRegion(data.region)) })
        }
      }).catch(() => {})
    return () => controller.abort()
  }, [])

  const { film, episode } = choice
  const welcomeOpen = welcome.monthly.deadlineMs !== null && welcome.monthly.deadlineMs > Date.now()
  const promoAmount = quote ? monthlyFirstMonthMinor(quote.terms.amount) : null
  const promo = quote && promoAmount !== null && welcomeOpen
    ? quote.currency === 'brl' ? formatSettlementMoney('brl', promoAmount) : formatCheckoutMoney('usd', promoAmount)
    : null
  const subtitle = reason === 'creator' ? 'Your next episode uses AI scenes.'
    : reason === 'trial_ended' ? 'Your trial has ended.' : 'You need more credits for this film.'

  return <dialog className="episode-credit-modal" ref={dialog} aria-labelledby="episode-credit-heading"
    onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="episode-credit-body">
      <div className="episode-credit-line"><small>Film series</small><button className="episode-credit-close" type="button" aria-label="Close" onClick={onClose}>×</button></div>
      <h2 id="episode-credit-heading">Make the next episode</h2><p>{subtitle}</p>
      <div className="episode-credit-film">
        <button className="episode-credit-preview" type="button" aria-label={watching ? 'Close film player' : `Play ${film.title}`} aria-expanded={watching}
          onClick={() => setWatching(open => !open)}>
          {film.poster ? <img src={film.poster} alt="" /> :
            <video muted playsInline preload="metadata" src={film.video} aria-hidden="true" />}
          <span aria-hidden="true">{watching ? '−' : '▶'}</span>
        </button>
        <div><small>Your completed film</small><strong>{film.title}</strong></div>
      </div>
      {watching && <video className="episode-credit-player" controls playsInline autoPlay src={film.video} aria-label={film.title} />}
      <section className="episode-credit-script" aria-label="Your selected script">
        <small>Your selected script</small><h3>{episode.title}</h3><p>{episode.script}</p>
      </section>
    </div>
    <footer className="episode-credit-footer">
      <div className="episode-credit-line"><strong>Starter · monthly</strong>{quote && <strong>{quote.terms.label}/month</strong>}</div>
      {quote ? <p>{quote.terms.firstCredits} credits this month. {promo ? <>{promo} today if eligible. </> : <>Up to {quote.terms.label} today. </>}
        Renews at {quote.terms.label}/month with {quote.terms.renewalCredits} credits.</p>
        : <p>At least {Math.min(TIER_CREDITS.starter, INTRO_CREDITS.starter)} credits this month. Stripe will confirm the amount in your billing currency.</p>}
      {refundOnFailure && <p className="episode-credit-refund">If this render fails to deliver, its credits are returned.</p>}
      <button type="button" className="episode-credit-pay" onClick={onPay} disabled={loading}>{loading ? 'Opening checkout…' : 'Continue to Stripe →'}</button>
      {error && <p role="alert">{error}</p>}
      <div className="episode-credit-links"><small>Cancel in Account → Billing.</small><a href="/pricing" onClick={onSeePlans}>See all plans</a></div>
    </footer>
  </dialog>
}
