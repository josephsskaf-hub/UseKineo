import type { SupabaseClient } from '@supabase/supabase-js'
import { monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'
import { resolveCheckoutFilmProof0912 } from '@/lib/growth/checkoutFilmProof0912'
import { portaFilmTitle, portaLanguage, portaMoney } from '@/lib/growth/portaCheckout2912'
import { portaCopy } from '@/lib/growth/portaCopy2912'
import type { SettlementCurrency } from '@/lib/settlementCurrency'
import { interfaceLanguageIsRtl } from '@/lib/ui/interfaceLanguage'

// Checkout's native form has no 'he' locale in this Stripe SDK. Keep the
// browser default there, but still send the film and billing terms in Hebrew.
const locales = { en: 'en', es: 'es', de: 'de', fr: 'fr', it: 'it', ru: 'ru', he: 'auto', nl: 'nl', pl: 'pl' } as const

/** No fallback to a newer film. A missing or private image does not remove the title. */
export async function portaStripeFilm(db: Pick<SupabaseClient, 'from'>, ownerId: string, videoId: string,
  uiLanguage: unknown, storageUrl: string | undefined) {
  const language = portaLanguage(uiLanguage)
  const read = async () => {
    const { data, error } = await db.from('videos').select('id, user_id, title, thumbnail_url')
      .eq('id', videoId).eq('user_id', ownerId).eq('status', 'completed').maybeSingle()
    return !error && data?.id === videoId && data.user_id === ownerId ? data : null
  }
  let timeout: ReturnType<typeof setTimeout> | undefined
  const row = await Promise.race([
    read(), new Promise<null>(resolve => { timeout = setTimeout(() => resolve(null), 1500) }),
  ]).catch(() => null).finally(() => clearTimeout(timeout))
  const proof = row ? resolveCheckoutFilmProof0912([row], storageUrl) : null
  const locale = locales[language as keyof typeof locales] ?? 'auto'
  return { language, locale, title: portaFilmTitle(row?.title, language), proof }
}

/** Receives only the final, server-side decision. A failed/expired coupon cannot
 * leave the first-month price on Checkout. An unfamiliar promotion keeps Stripe's own total. */
export function portaStripeCopy(film: { language: string; title: string }, charge: {
  currency: SettlementCurrency; amount: number; firstMonthPercentOff: number
  promoFirst: unknown; discounted: boolean
}) {
  const t = portaCopy(film.language)
  const first = charge.firstMonthPercentOff > 0 ? monthlyFirstMonthMinor(charge.amount, charge.firstMonthPercentOff)
    : typeof charge.promoFirst === 'number' && Number.isSafeInteger(charge.promoFirst) && charge.promoFirst >= 0
      ? charge.promoFirst : charge.discounted ? null : charge.amount
  const price = (minor: number) => {
    const money = portaMoney(charge.currency, minor)
    return interfaceLanguageIsRtl(portaLanguage(film.language)) ? '\u2066' + money + '\u2069' : money
  }
  const today = first === null ? '' : t.today.replace('{price}', price(first))
  const renewal = t.then.replace('{price}', price(charge.amount))
  return {
    description: `${film.title} · ${t.film}`,
    submit: today ? `${today}, ${renewal}. ${t.keep} ${t.refund}` : null,
  }
}
