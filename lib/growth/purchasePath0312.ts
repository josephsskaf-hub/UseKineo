import { CREATE_TRACKING_PARAM } from '../create/arrivalParams'

export const CAMINHO_DA_COMPRA_0312: 'off' | 'on' = 'on'
/** A missing session is expected for a visitor. A failed lookup does not identify a visitor. */
export function confirmedVisitor(user: unknown, error?: { name?: string } | null) {
  return !user && (!error || error.name === 'AuthSessionMissingError')
}

export const HOME_PLANS_HREF = '/pricing?from=home_plans'

export const planAction = (name: string) => `Get ${name}`

/** Count plan decisions on this pricing visit, including the final Get. Never use this for billing. */
export function checkoutTaps(raw: string | null, release: string = CAMINHO_DA_COMPRA_0312): number | null {
  if (release !== 'on' || !raw || !/^[1-9]\d{0,2}$/.test(raw)) return null
  return Number(raw)
}

/** Browser-reported navigation metadata. Neither value participates in tariff or entitlement decisions. */
export function pricingTapMetadata(query: URLSearchParams) {
  const origin = query.get('tap_origin')
  const count = checkoutTaps(query.get('taps_to_checkout'))
  if (count === null || (origin !== 'pricing' && origin !== 'cancelled') || (origin === 'cancelled' && count !== 1)) return null
  return { taps_to_checkout: count, taps_to_checkout_origin: origin }
}

// Ad and search engines append their own tags to a link. A tag never changes which plans page a visitor receives.
const planEntryAttribution = new Set(['intent_campaign', 'gclid', 'msclkid', 'fbclid', 'ttclid', 'ref'])

export function visitorPlanEntry(query: Record<string, string | string[] | undefined>) {
  if (query.from && query.from !== 'home_plans') return undefined
  if (Object.keys(query).some(key => key !== 'from' && key !== 'billing' && !key.startsWith('utm_') && !planEntryAttribution.has(key) && !CREATE_TRACKING_PARAM.test(key))) return undefined
  return query.from === 'home_plans' || query.intent_campaign === 'home_news_bar_k4' ? 'starter' : 'basic'
}
