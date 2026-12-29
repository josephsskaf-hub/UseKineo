import { formatCheckoutMoney } from '@/lib/checkoutPricing'
import { formatSettlementMoney, type SettlementCurrency } from '@/lib/settlementCurrency'
import { preferredInterface } from '@/lib/ui/interfaceLanguage'
import { FILM_COMPLETE_CAMPAIGN, FILM_COMPLETE_UUID, filmCompletePaidTier } from './filmComplete'
import { filmCompleteCheckoutHref } from './filmCompleteCopy'

// The card, the plans page and Checkout speak the same language. The URL carries only
// a reference. Never send the film name, a script, a thumbnail or a quoted price in it.
export function portaCheckoutHref(videoId: string, language: string, plans = false) {
  return `${filmCompleteCheckoutHref(videoId, 'film_ready')}&door=2912&ui_lang=${preferredInterface(language)}${plans ? '&plans=1' : ''}`
}

export function portaPlansHref(intentId: string) {
  return `/pricing?billing=monthly&door=2912&film_complete=${encodeURIComponent(intentId)}`
}

// Only these two monthly Stripe subscriptions can start a complete film. A switch to
// annual billing or another plan keeps the normal pricing flow, without a film promise.
export function portaPlanCheckout(intentId: string | undefined, tier: string, billing: string, language: string) {
  if (!intentId || !FILM_COMPLETE_UUID.test(intentId) || billing !== 'monthly' || !filmCompletePaidTier(tier)) return null
  const query = new URLSearchParams({
    tier, billing, intent_campaign: FILM_COMPLETE_CAMPAIGN, film_complete: intentId,
    door: '2912', ui_lang: preferredInterface(language),
  })
  return `/api/stripe/checkout?${query}`
}

export function portaMoney(currency: SettlementCurrency, minor: number) {
  return currency === 'brl' ? formatSettlementMoney('brl', minor) : formatCheckoutMoney('usd', minor).replace(/^\$/, 'US$ ')
}

const labels = {
  en: ['Your film', 'Only monthly Starter and Creator plans paid through Stripe will automatically finish this film.'],
  es: ['Tu película', 'Solo los planes mensuales Starter y Creator pagados con Stripe completan esta película automáticamente.'],
  de: ['Dein Film', 'Nur bei monatlicher Zahlung für Starter oder Creator über Stripe wird dieser Film automatisch fertiggestellt.'],
  fr: ['Votre film', 'Seuls les forfaits mensuels Starter et Creator payés via Stripe permettent de terminer ce film automatiquement.'],
  it: ['Il tuo film', 'Solo i piani mensili Starter e Creator pagati tramite Stripe completano automaticamente questo film.'],
  ru: ['Ваш фильм', 'Фильм будет завершён автоматически только при оплате месячного плана Starter или Creator через Stripe.'],
  he: ['הסרט שלך', 'השלמת הסרט אוטומטית רק בתשלום חודשי על Starter או Creator דרך Stripe.'],
  nl: ['Je film', 'Alleen met een maandabonnement op Starter of Creator dat via Stripe is betaald, wordt deze film automatisch afgemaakt.'],
  pl: ['Twój film', 'Tylko miesięczne plany Starter i Creator opłacone przez Stripe automatycznie dokończą ten film.'],
}
const label = (language: string) => labels[preferredInterface(language) as keyof typeof labels] ?? labels.en
export const portaPlanNotice = (language: string) => label(language)[1]

/** Same single-line label even without a thumbnail. Only videos.title is accepted.
 * Do not substitute a prompt or a topic when a film has no title. */
export function portaFilmTitle(title: unknown, language: string) {
  const text = typeof title === 'string' ? title.split(/[\r\n]/, 1)[0]
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/g, ' ').replace(/\s+/g, ' ').trim() : ''
  if (!text || /https?:\/\/|www\./i.test(text)) return label(language)[0]
  const chars = Array.from(text)
  return chars.length <= 80 ? text : chars.slice(0, 79).join('').trimEnd() + '…'
}
