'use client'

import { monthlyCredits, starterTerms } from '@/lib/billing/planTerms'
import { useCreditosDosPlanos } from '@/lib/credits/regraNaTela2701'
import { trackEvent } from '@/lib/analytics'
import type { CheckoutCurrency, PriceRegion } from '@/lib/checkoutPricing'
import { FILM_COMPLETE_TARGET_SECONDS } from '@/lib/growth/filmComplete'
import { useMrrVisible } from '@/lib/growth/useMrrVisible'
import { useMetadeDeJaneiro } from '@/components/pricing/usePrimeiroMes'
import { precoDoMes } from '@/lib/billing/precoDoMes3012'

const RELEASE: 'on' | 'off' = 'on'
const CAMPAIGN = 'film_delivery_next_2511'

type DeliveryEvidence = {
  delivered: boolean
  confirmedFree: boolean
  activePlan: boolean
  finishedSeconds: number | null
  fullVersionEligible: boolean
}

export function decideFilmDeliveryOffer(evidence: DeliveryEvidence, release: 'on' | 'off' = RELEASE) {
  if (release === 'off') return 'legacy'
  if (!evidence.delivered || !evidence.confirmedFree || evidence.activePlan) return 'no_new_offer'
  const finishedSeconds = Math.round(evidence.finishedSeconds ?? 0)
  return evidence.fullVersionEligible && finishedSeconds > 0 && finishedSeconds < FILM_COMPLETE_TARGET_SECONDS
    ? 'full_version'
    : 'next_film'
}

// Preserve the acquisition campaign all the way to plans, independently of
// the UI variant recorded in analytics. Never copy the editor URL or draft.
function plansPath(campaign: string | null | undefined, fallback: string) {
  return campaign && /^[A-Za-z0-9._~-]{1,100}$/.test(campaign)
    ? `/pricing?from=post_film&intent_campaign=${encodeURIComponent(campaign)}#plans` : fallback
}

const nextFilmCopy = {
  en: ['Continue your series', 'Make another film', 'With a paid plan, your next film has no watermark.', 'See plans'],
  de: ['Serie fortsetzen', 'Weiteren Film erstellen', 'Mit Abo erscheint dein nächster Film ohne Wasserzeichen.', 'Tarife ansehen'],
  es: ['Continúa tu serie', 'Crea otra película', 'Con un plan, tu próxima película sale sin marca de agua.', 'Ver planes'],
  fr: ['Continuez votre série', 'Créez un autre film', 'Avec un abonnement, votre prochain film sera sans filigrane.', 'Voir les offres'],
  it: ['Continua la serie', 'Crea un altro film', 'Con un piano il tuo prossimo film sarà senza filigrana.', 'Vedi piani'],
  ru: ['Продолжите сериал', 'Создайте ещё фильм', 'С платным планом следующий фильм выйдет без водяного знака.', 'Смотреть планы'],
  he: ['להמשיך את הסדרה', 'ליצור עוד סרט', 'עם תוכנית בתשלום, הסרט הבא שלכם יוצא בלי סימן מים.', 'לתוכניות'],
  nl: ['Ga verder met je serie', 'Maak nog een film', 'Met een betaald plan heeft je volgende film geen watermerk.', 'Plannen bekijken'],
  pl: ['Kontynuuj serię', 'Zrób kolejny film', 'Z płatnym planem następny film będzie bez znaku wodnego.', 'Zobacz plany'],
  pt: ['Continue sua série', 'Crie outro filme', 'Com um plano, seu próximo filme sai sem marca d’água.', 'Ver planos'],
} as const

function copyFor(language: string) {
  return Object.prototype.hasOwnProperty.call(nextFilmCopy, language)
    ? nextFilmCopy[language as keyof typeof nextFilmCopy] : nextFilmCopy.en
}

export function NextFilmBenefit({ language, canContinue }: { language: string; canContinue: boolean }) {
  const copy = copyFor(language)
  return <span className="done-plans-benefit">{copy[canContinue ? 0 : 1]}<small>{copy[2]}</small></span>
}

export function ShortPlanLink({ campaign, language, onPlans }: { campaign: string | null; language: string; onPlans?: React.MouseEventHandler<HTMLAnchorElement> }) {
  const { root } = useMrrVisible('film_delivery_next_offer', 'post_film')
  return <div ref={root}>
    <a onClickCapture={onPlans} className="done-result-plans-link" data-cta-primario="" href={plansPath(campaign, '/pricing?from=post_film#plans')}
      onClick={() => { void trackEvent('film_delivery_next_offer_clicked', { version: 'post_film', target: 'pricing', surface: 'film_ready' }) }}>
      {copyFor(language)[3]}
    </a>
  </div>
}

export default function FilmDeliveryPlanOffer({ currency, region, canContinue, compact = false, campaign, language = 'en', onPlans }: {
  currency: CheckoutCurrency | null
  region: PriceRegion
  canContinue: boolean
  compact?: boolean
  campaign?: string | null
  language?: string
  onPlans?: React.MouseEventHandler<HTMLAnchorElement>
}) {
  const { root } = useMrrVisible('film_delivery_next_offer', CAMPAIGN)
  const metade = useMetadeDeJaneiro(currency !== null)
  const price = currency ? precoDoMes('starter', metade, currency, region) : null
  const credits = useCreditosDosPlanos().starter
  const title = canContinue ? 'Make the next episode' : 'Make another film'

  return (
    <div ref={root} data-testid="film-delivery-plan-offer" className={compact ? 'w-full text-center' : 'w-full rounded-2xl border px-5 py-4'}
      style={compact ? undefined : { background: 'var(--accent-soft)', borderColor: 'var(--border)' }}>
      <h3 className={compact ? 'sr-only' : 'm-0 text-base font-semibold leading-snug'} style={{ color: 'var(--text)' }}>{title}</h3>
      <p className={compact ? 'sr-only' : 'm-0 mt-2 text-sm leading-relaxed'} style={{ color: 'var(--muted2)' }}>
        {canContinue ? 'Keep your series going with a paid plan.' : 'Create longer films without a watermark.'}
        {price?.first ? <span style={{ display: 'block' }}>{starterTerms(price.first, price.full, credits).line}</span> : price ? <> Plans from {price.full}/month. {monthlyCredits(credits)}</> : null}
      </p>
      <a onClickCapture={onPlans} href={plansPath(campaign, `/pricing?intent_campaign=${CAMPAIGN}#plans`)} data-cta-primario=""
        onClick={() => { void trackEvent('film_delivery_next_offer_clicked', { version: CAMPAIGN, target: 'pricing', surface: 'film_ready' }) }}
        className={compact ? 'done-result-plans-link' : 'mt-3 flex w-full items-center justify-center rounded-xl px-4 text-center text-sm font-semibold'}
        style={compact ? undefined : { background: 'var(--accent)', color: 'var(--on-accent)', textDecoration: 'none', minHeight: 44 }}>
        {copyFor(language)[3]}
      </a>
    </div>
  )
}
