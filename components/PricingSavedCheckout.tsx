'use client'

import { useMensagem } from '@/components/Maestro2912'

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { trackEvent } from '@/lib/analytics'
import { useUiCopy } from '@/components/InterfaceLanguage'
import CheckoutTerms from './checkout/CheckoutTerms'
import styles from './PricingSavedCheckout.module.css'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import {
  formatCheckoutResumeMoney,
  formatCheckoutResumePlanFitGoal,
  matchesPricingSelection,
  onSavedCheckoutRestore,
  timelyCheckoutOffer,
  type CheckoutResumeOffer,
} from '@/lib/checkoutResumeSurface'

function offerKey(offer: CheckoutResumeOffer): string {
  return [
    offer.tier,
    offer.billing,
    offer.currency,
    offer.firstChargeAmount,
    offer.renewalAmount,
    offer.destinationKind,
    offer.planFit?.engine ?? 'standard',
    offer.planFit?.monthlyVideos ?? '',
    offer.planFit?.seconds ?? '',
    offer.planFit?.selectedTierMatches ?? '',
  ].join(':')
}

function eventMetadata(offer: CheckoutResumeOffer): Record<string, unknown> {
  return {
    surface: 'pricing',
    tier: offer.tier,
    billing: offer.billing,
    currency: offer.currency,
    first_charge_amount: offer.firstChargeAmount,
    renewal_amount: offer.renewalAmount,
    destination_kind: offer.destinationKind,
    checkout_origin: offer.planFit ? 'plan_fit_first_delivery' : 'standard',
    plan_fit_engine: offer.planFit?.engine ?? null,
    plan_fit_monthly_videos: offer.planFit?.monthlyVideos ?? null,
    plan_fit_seconds: offer.planFit?.seconds ?? null,
    plan_fit_selected_tier_matches: offer.planFit?.selectedTierMatches ?? null,
  }
}

export default function PricingSavedCheckout({ film: latestFilm }: { film?: { title: string; url: string } | null }) {
  const t = useUiCopy()
  const [offer, setOffer] = useState<CheckoutResumeOffer | null>(null)
  const viewedKey = useRef<string | null>(null)
  const checkout = useCheckoutLaunch('pricing_saved_checkout')
  const search = useSearchParams()?.toString() ?? ''
  const [checked, check] = useState(false)
  const visible = useMensagem('retomada', checked ? !!offer && matchesPricingSelection(search, offer) : 'aguarde')
  const [returns, setReturns] = useState(0)

  useEffect(() => {
    if (!offer) return
    return onSavedCheckoutRestore(() => {
      setOffer(null)
      setReturns(n => n + 1)
    }, offer.quoteLifetimeMs)
  }, [offer])

  useEffect(() => {
    setOffer(null)
    if (new URLSearchParams(search).has('checkout_resume')) { check(true); return }
    check(false)
    const controller = new AbortController()
    const requestedAt = performance.now()

    void fetch('/api/stripe/checkout/resume?surface=pricing', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return null
        return response.json() as Promise<CheckoutResumeOffer | { available: false }>
      })
      .then((result) => {
        if (controller.signal.aborted || !result || result.available !== true || !matchesPricingSelection(search, result)) return
        const current = timelyCheckoutOffer(result, performance.now() - requestedAt)
        if (!current) return
        setOffer(current)

      })
      .catch(() => {
        // Recovery is optional. Pricing and normal checkout remain usable.
      })

      .finally(() => { if (!controller.signal.aborted) check(true) })
    return () => controller.abort()
  }, [search, returns])

  useEffect(() => {
    if (!visible || !offer) return
    const key = offerKey(offer)
    if (viewedKey.current === key) return
    viewedKey.current = key
    void trackEvent('pricing_saved_checkout_viewed', eventMetadata(offer))
  }, [visible, offer])

  if (!visible || !offer || !matchesPricingSelection(search, offer)) return null

  const review = offer.destinationKind === 'internal_retry'
  // The most recent delivery need not be the film attached to this checkout.
  const film = offer.reviewFilm || returns > 0 ? null : latestFilm
  const firstCharge = offer.firstChargeAmount == null ? null : formatCheckoutResumeMoney(offer.firstChargeAmount, offer.currency)
  const renewal = offer.renewalAmount == null ? null : formatCheckoutResumeMoney(offer.renewalAmount, offer.currency)
  const renewalUnit = offer.billing === 'annual' ? 'year' : 'month'
  const savedGoal = offer.planFit ? formatCheckoutResumePlanFitGoal(offer.planFit) : null

  return (
    <section
      aria-labelledby="pricing-saved-checkout-title"
      className={styles.resume}
      data-checkout-stage={film ? 'delivered' : 'plan'}
    >
      <div className={styles.layout}>
        {film && <video key={film.url} className={styles.preview} src={film.url} preload="metadata"
          playsInline muted autoPlay loop aria-label={film.title} />}
        <div className={styles.body}>
          <div className={styles.label}>{offer.planName} · {t('Saved checkout')}</div>
          <h2 id="pricing-saved-checkout-title" className={styles.heading}>
            {t(offer.reviewFilm ? 'Your film' : film ? 'Your next films without a watermark' : 'Create a narrated film from an idea')}
          </h2>
          {film && <bdi className={styles.title} translate="no">{film.title}</bdi>}
          {savedGoal && <div className={styles.goal}>
            {offer.planFit?.selectedTierMatches
              ? `Your saved goal is ${savedGoal}`
              : t('Check plan fit for your goal') + ' · ' + savedGoal}
          </div>}
          {review || !firstCharge || !renewal ? t(offer.billing === 'annual' ? 'Annual' : 'Monthly')
            : <CheckoutTerms first={firstCharge} renewal={renewal} unit={renewalUnit} />}
          {checkout.error && (
            <p role="alert" className="mt-2 text-[12px] font-bold text-[#ff8f8f]">
              {checkout.error}
            </p>
          )}
        </div>

        <a
          href={offer.resumeUrl}
          aria-disabled={checkout.pending !== null}
          onClick={(event) => {
            if (review) {
              void trackEvent('pricing_saved_checkout_clicked', eventMetadata(offer))
              return
            }
            event.preventDefault()
            const started = checkout.launch('resume', offer.resumeUrl, {
              destination_kind: offer.destinationKind,
              tier: offer.tier,
              billing: offer.billing,
            })
            if (!started) return
            void trackEvent('pricing_saved_checkout_clicked', { ...eventMetadata(offer), has_personal_film: !!film })
          }}
          className={styles.action}
          style={{
            opacity: checkout.pending !== null ? 0.68 : 1,
            cursor: checkout.pending !== null ? 'wait' : 'pointer',
          }}
        >
          {review ? t(offer.reviewFilm ? 'Watch film' : 'Review plan') + ' →' : checkout.pending !== null ? t('Opening…') : savedGoal
            ? t('Continue this video plan →') : t('Continue to payment') + ' →'}
        </a>
      </div>
    </section>
  )
}
