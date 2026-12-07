import { formatCheckoutMoney, getTierPrice, INDIVIDUAL_PLAN_NAMES, MONTHLY_REFUND_DAYS, TIER_CREDITS, type PriceRegion } from '@/lib/checkoutPricing'
import { MONTHLY_FIRST_MONTH_MARKER, MONTHLY_FIRST_MONTH_PERCENT_OFF, monthlyFirstMonthMinor, monthlyFirstMonthSubmitLine } from '@/lib/billing/monthlyFirstMonthOffer'
import { annualOfferClock } from '@/lib/billing/annualWelcomeOffer'
import { formatSettlementMoney, planSettlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'

export type SameFilmRelease = 'off' | 'internal' | 'public'
export const OFERTA_MESMO_FILME_0712: SameFilmRelease = 'internal'
export const SAME_FILM_VERSION = 'oferta_mesmo_filme_0712'
export function sameFilmPriceMetadata(discounted: boolean) {
  return { offer: discounted ? MONTHLY_FIRST_MONTH_MARKER : 'regular_monthly', offer_version: 'same_film_starter_3h_0712' }
}
export type CleanCopyKind = 'stored' | 'reexport'

export function sameFilmReleased(internal: boolean, mode: SameFilmRelease = OFERTA_MESMO_FILME_0712) {
  return mode === 'public' || (mode === 'internal' && internal)
}

export const SAME_FILM_EVENTS = {
  seen: 'same_film_offer_viewed',
  plan: 'same_film_offer_plan_clicked',
  plans: 'same_film_offer_all_plans_clicked',
  download: 'same_film_offer_marked_download',
} as const

const copy = {
  en: {
    title: 'This film, without the watermark', detail: 'We’ll re-export the same scenes. Narration, music and timing may change.',
    buy: 'Get {plan}', monthly: '{price}/month', credits: '{credits} credits/month', cancel: 'Cancel anytime',
    first: '{price} first payment', ends: 'Ends in', terms: '',
    guarantee: 'For a redo of your first film, reply to your receipt. For a full refund, email us within {days} days of your first monthly payment.',
    plans: 'See all plans', pending: 'Opening checkout…', retry: 'Check again', error: 'We couldn’t check the clean copy for this film.',
  },
  de: {
    title: 'Dein Film ohne Wasserzeichen', detail: 'Wir exportieren dieselben Szenen erneut. Erzählung, Musik und Timing können sich ändern.',
    buy: '{plan} wählen', monthly: '{price} pro Monat', credits: '{credits} Credits/Monat', cancel: 'Jederzeit kündbar',
    first: 'Erste Zahlung {price}', ends: 'Endet in', terms: '{percent} % Rabatt im ersten Monat, danach {price} pro Monat.',
    guarantee: 'Für eine neue Fassung deines ersten Films antworte auf den Beleg. Für die volle Erstattung schreib uns innerhalb von {days} Tagen nach der ersten Monatszahlung eine E-Mail.',
    plans: 'Alle Tarife ansehen', pending: 'Zahlung wird geöffnet…', retry: 'Erneut prüfen', error: 'Die Verfügbarkeit der Kopie konnte nicht geprüft werden.',
  },
  fr: {
    title: 'Votre film sans filigrane', detail: 'Nous réexportons les mêmes scènes. La narration, la musique et le rythme peuvent changer.',
    buy: 'Choisir {plan}', monthly: '{price}/mois', credits: '{credits} crédits/mois', cancel: 'Résiliable à tout moment',
    first: 'Premier paiement de {price}', ends: 'Se termine dans', terms: '−{percent} % le premier mois, puis {price}/mois.',
    guarantee: 'Pour refaire votre premier film, répondez au reçu. Pour un remboursement intégral, écrivez-nous dans les {days} jours suivant le premier paiement mensuel.',
    plans: 'Voir tous les forfaits', pending: 'Ouverture du paiement…', retry: 'Vérifier à nouveau', error: 'Impossible de vérifier la copie sans filigrane de ce film.',
  },
  es: {
    title: 'Tu película sin marca de agua', detail: 'Volvemos a exportar las mismas escenas. Pueden cambiar la narración, la música y el ritmo.',
    buy: 'Elegir {plan}', monthly: '{price}/mes', credits: '{credits} créditos/mes', cancel: 'Cancela cuando quieras',
    first: 'Primer pago de {price}', ends: 'Termina en', terms: '{percent} % de descuento el primer mes, después {price}/mes.',
    guarantee: 'Para rehacer tu primera película, responde al recibo. Para un reembolso total, escríbenos por correo en los {days} días siguientes al primer pago mensual.',
    plans: 'Ver todos los planes', pending: 'Abriendo el pago…', retry: 'Volver a comprobar', error: 'No se pudo comprobar la copia sin marca de esta película.',
  },
}

export function sameFilmCopy(language: string, region: PriceRegion, currency: SettlementCurrency | null, msLeft = 0) {
  const t = language === 'de' || language === 'fr' || language === 'es' ? copy[language] : copy.en
  let priceLine: string | null = null
  let welcome: { terms: string; ends: string; clock: string } | undefined
  if (currency) {
    const full = planSettlementAmountMinor('starter', 'monthly', currency, getTierPrice('starter', 'usd', region))
    const money = (minor: number) => currency === 'brl' ? formatSettlementMoney('brl', minor) : formatCheckoutMoney('usd', minor)
    priceLine = t.monthly.replace('{price}', money(full))
    if (msLeft > 0) {
      priceLine = t.first.replace('{price}', money(monthlyFirstMonthMinor(full)))
      welcome = {
        terms: t === copy.en ? monthlyFirstMonthSubmitLine(money(full)) : t.terms.replace('{percent}', String(MONTHLY_FIRST_MONTH_PERCENT_OFF)).replace('{price}', money(full)),
        ends: t.ends, clock: annualOfferClock(Math.ceil(msLeft / 1000) * 1000),
      }
    }
  }
  return {
    ...t, button: t.buy.replace('{plan}', INDIVIDUAL_PLAN_NAMES.starter),
    sub: [priceLine, t.credits.replace('{credits}', String(TIER_CREDITS.starter)), t.cancel].filter(Boolean).join(' · '),
    welcome,
    guarantee: t.guarantee.replace('{days}', String(MONTHLY_REFUND_DAYS)),
  }
}

export type SameFilmCopy = ReturnType<typeof sameFilmCopy>
export type SameFilmImpression = { actor: string; film: string; kind: CleanCopyKind; deadline: number | null }

