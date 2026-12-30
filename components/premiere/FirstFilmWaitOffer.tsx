'use client'

import { monthlyCredits, starterTerms } from '@/lib/billing/planTerms'
import { useCreditosDosPlanos } from '@/lib/credits/regraNaTela2701'
import { trackEvent } from '@/lib/analytics'
import type { CheckoutCurrency, PriceRegion } from '@/lib/checkoutPricing'
import { useMrrVisible } from '@/lib/growth/useMrrVisible'
import { useMetadeDeJaneiro } from '@/components/pricing/usePrimeiroMes'
import { precoDoMes } from '@/lib/billing/precoDoMes3012'

const RELEASE: 'on' | 'off' = 'on'
const CAMPAIGN = 'first_film_wait_2511'

type WaitOfferEvidence = {
  mode: string
  filmsDelivered: number | null
  confirmedFree: boolean
  activePlan: boolean
}

export function firstFilmWaitOfferVisible(evidence: WaitOfferEvidence, release: 'on' | 'off' = RELEASE) {
  return release === 'on'
    && (evidence.mode === 'cinematic' || evidence.mode === 'cinematic_ai')
    && evidence.filmsDelivered === 0
    && evidence.confirmedFree
    && !evidence.activePlan
}

export default function FirstFilmWaitOffer({ currency, region }: { currency: CheckoutCurrency | null; region: PriceRegion }) {
  const { root } = useMrrVisible('first_film_wait_offer', CAMPAIGN)
  const metade = useMetadeDeJaneiro()
  const price = currency ? precoDoMes('starter', metade, currency, region) : null
  const credits = useCreditosDosPlanos().starter

  return (
    <div ref={root} data-testid="first-film-wait-offer" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5"
      style={{ background: 'var(--accent-soft)', borderColor: 'var(--border)' }}>
      <div>
        <p className="m-0 text-sm font-semibold" style={{ color: 'var(--text)' }}>Make longer films without a watermark</p>
        <p className="m-0 mt-1 text-xs leading-relaxed" style={{ color: 'var(--muted2)' }}>
          Your first film is still rendering.{price?.first ? <span style={{ display: 'block' }}>{starterTerms(price.first, price.full, credits).line}</span> : price ? <> Plans from {price.full}/month. {monthlyCredits(credits)}</> : null}
        </p>
      </div>
      <a href={`/pricing?intent_campaign=${CAMPAIGN}#plans`}
        onClick={() => { void trackEvent('first_film_cta_click', { version: CAMPAIGN, target: 'pricing', surface: 'film_wait' }) }}
        className="inline-flex w-full items-center justify-center rounded-xl px-4 text-sm font-semibold sm:w-auto"
        style={{ background: 'var(--accent)', color: 'var(--on-accent)', textDecoration: 'none', minHeight: 44 }}>
        See plans
      </a>
    </div>
  )
}
