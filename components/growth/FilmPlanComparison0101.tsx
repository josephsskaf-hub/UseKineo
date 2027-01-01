'use client'

import { useEffect, useState } from 'react'
import { PayPalButton, PayPalNotice, usePayPalScreen } from '@/components/billing/PayPalButton0101'
import { trackEvent } from '@/lib/analytics'
import { INDIVIDUAL_PLAN_NAMES, type CheckoutTier } from '@/lib/checkoutPricing'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701'
import { filmPlanCopy } from '@/lib/growth/filmPlanCopy0101'
import { takeFilmReturn } from '@/lib/growth/filmReturn0101'
import { portaCopy } from '@/lib/growth/portaCopy2912'
import { portaMoney, portaPlanCheckout, portaPlanNotice, portaPlansHref } from '@/lib/growth/portaCheckout2912'
import { monthlyFilms } from '@/lib/growth/portaOferta2912'
import { precoDaVolta2512, voltaDosPlanosCopy } from '@/lib/growth/voltaDosPlanos2512'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'
import { useSameFilmQuote } from './useSameFilmQuote'

type Props = { actor: string; videoId: string; intentId: string; language: MenuLanguage; second?: boolean }

export default function FilmPlanComparison({ actor, videoId, intentId, language, second }: Props) {
  const quote = useSameFilmQuote(actor)
  const paypal = usePayPalScreen()
  const regra = useRegraDaCompra()
  const [tier, select] = useState<CheckoutTier>('starter')
  const [partner, setPartner] = useState<boolean | null>(null)
  const t = filmPlanCopy(language)
  const terms = portaCopy(language)
  const labels = voltaDosPlanosCopy(language)
  const { currency, region } = quote
  const discount = quote.confirmed && quote.remaining() > 0 ? quote.percentOff : 0
  const doorId = second ? intentId : videoId
  const detail = { source_video_id: doorId, video_id: doorId, door: true, after_checkout: true, photo_count: 0,
    ...(second ? { origin: 'second_film', film_complete_id: intentId } : {}) }
  useEffect(() => {
    const pending = takeFilmReturn(intentId)
    if (!pending) return
    void trackEvent('checkout_cancelled', { ...detail, source_screen: pending.screen })
    void trackEvent('film15_plans_viewed', { ...detail, source_screen: pending.screen })
  }, [intentId, videoId])
  useEffect(() => {
    const controller = new AbortController()
    const read = () => {
      setPartner(null)
      void fetch('/api/affiliate/offer', { cache: 'no-store', credentials: 'same-origin', signal: controller.signal })
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (!controller.signal.aborted && (data?.offer === null || typeof data?.offer?.code === 'string')) setPartner(!!data.offer)
        }).catch(() => { /* Leave unconfirmed choices on the plans page. */ })
    }
    read()
    return () => controller.abort()
  }, [actor])

  const prices = (choice: CheckoutTier) => {
    if (!currency || !quote.confirmed || (choice !== 'starter' && partner === null)) return null
    const value = precoDaVolta2512({ tier: choice, anual: false, region, moeda: currency,
      ofertas: { primeiroMes: discount, parceiro: !!partner, anual: null } })
    const full = value.depois ?? value.hoje
    return { today: portaMoney(currency, value.hoje), renewal: portaMoney(currency, full), first: value.hoje, full }
  }
  const price = prices(tier)
  const checkout = portaPlanCheckout(intentId, tier, 'monthly', language)
  return <section className="pf-compare" data-kineo="film-plan-comparison">
    <h2>{t.compare}</h2>
    <div className="pf-columns"><span>{t.capacity}</span><span>{t.first}</span></div>
    <div role="radiogroup" aria-label={t.compare}>
      {(['starter', 'basic', 'pro'] as const).map(choice => {
        const [short, long] = monthlyFilms(choice, regra)
        return <label key={choice}>
          <input type="radio" name="film-plan" value={choice} checked={tier === choice} onChange={() => select(choice)} />
          <span><strong>{INDIVIDUAL_PLAN_NAMES[choice]}</strong>
            <span><bdi dir="ltr">{short}</bdi> {t.or} <bdi dir="ltr">{long}</bdi></span></span>
          <bdi dir="ltr">{prices(choice)?.today ?? '—'}</bdi>
        </label>
      })}
    </div>
    <p aria-live="polite">{portaPlanNotice(language, !!checkout)}</p>
    {paypal && <PayPalNotice />}
    {checkout && price ? <>
      <a className="pf-continue" href={checkout} onClick={event => {
        if (discount && quote.remaining() <= 0) { event.preventDefault(); quote.retry(); return }
        void trackEvent('film15_door_pay_clicked', { ...detail, offer_tier: tier, first_month: price.today !== price.renewal })
      }}>{labels.ir.replace('{p}', INDIVIDUAL_PLAN_NAMES[tier])} · <bdi dir="ltr">{price.today}</bdi></a>
      {paypal && currency === 'usd' && <PayPalButton audience={paypal} tier={tier} billing="monthly"
        rule={regra} first={price.first} full={price.full} film={intentId} disabled={false} />}
      <p>{terms.then.replace('{price}', price.renewal)} · {terms.keep}</p>
    </> : <a className="pf-continue" href={portaPlansHref(intentId)}>{labels.todos}</a>}
  </section>
}
