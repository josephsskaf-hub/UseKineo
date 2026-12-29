// Presentation/attribution only. Prices and entitlements remain server-owned.
export const MRR_CONVERSION_ENABLED = true
export const MRR_CONVERSION_VERSION = 'mrr0610_v1'
export type ConversionSurface = 'upgrade' | 'pricing'

export function conversionMetadata(surface: ConversionSurface, offer = 'menu') {
  return { offer_version: MRR_CONVERSION_VERSION, offer_id: offer, offer_surface: surface }
}

export const BUY_CREATOR_CAMPAIGN_PREFIX = 'buy_creator_' as const

export function isBuyCreatorIntentCampaign(value: string | null | undefined): boolean {
  const clean = (value ?? '').trim()
  return clean.startsWith(BUY_CREATOR_CAMPAIGN_PREFIX) && /^[A-Za-z0-9._~-]{1,100}$/.test(clean)
}

/** Existing Stripe routes already carry intent_campaign into both canonical events.
 * This bounded token stores the offer version without editing those routes.
 * KINEO-BOTAO-RASTREIO-0812: preserves buy_creator_<page> in intent_campaign and carries
 * the MRR offer token in mrr_campaign so checkout_started and payment_success see both. */
export function conversionCheckoutHref(href: string, surface: ConversionSurface, offer: string) {
  if (!MRR_CONVERSION_ENABLED) return href
  const url = new URL(href, 'https://www.usekineo.com')
  if (url.pathname !== '/api/stripe/checkout' || !/^(pass|starter|basic|pro)(_(monthly|annual))?$/.test(offer)) return href
  const mrrToken = `${MRR_CONVERSION_VERSION}_${surface}_${offer}`
  const campaign = url.searchParams.get('intent_campaign')
  // Preserve reminder attribution separately from the offer version.
  // This is a visit source, never proof of a recovered payment.
  const reminder = surface === 'pricing' && campaign === 'checkout_reminder_24h_2611'
    && /^(starter|basic|pro)_(monthly|annual)$/.test(offer)
  // Comparing individual plans must keep the Cartoon source alongside the
  // pricing selection. Both tags describe navigation only.
  const q = url.searchParams
  const cartoon = surface === 'pricing' && campaign === 'cartoon_series' &&
    ['intent_campaign', 'tier', 'billing'].every(key => q.getAll(key).length === 1) &&
    /^(starter|basic|pro)_(monthly|annual)$/.test(offer) &&
    offer === `${q.get('tier')}_${q.get('billing')}` &&
    !['mrr_campaign', 'pack', 'trial', 'm1_attempt', 'episode_return', 'return', 'video_id',
      'ads_sample_order', 'episode_review', 'film_complete', 'clean_copy_video'].some(key => q.has(key))
  if (isBuyCreatorIntentCampaign(campaign) || reminder || cartoon) {
    url.searchParams.set('mrr_campaign', mrrToken)
  } else {
    url.searchParams.set('intent_campaign', mrrToken)
  }
  return `${url.pathname}${url.search}`
}

export function paidOnlyEntry(profile: { trial_status?: unknown; has_paid?: unknown; plan?: unknown } | null) {
  return profile?.trial_status === 'region_paid_only' && profile.has_paid === false && profile.plan === 'free'
}
