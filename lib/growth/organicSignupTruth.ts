export const ORGANIC_SIGNUP_TRUTH_VERSION = 'organic_signup_truth_v1' as const

const ANSWER_ENGINE_HOOK_ATTRIBUTION = {
  source: 'answer_engine',
  medium: 'organic',
  campaign: 'aeo_hook_workbench_v1',
} as const

// Explicit public landing handoffs identify the page, never the visitor's acquisition source.
const PUBLIC_LANDING_CAMPAIGNS = new Set([
  'for_creators_1611',
  'conv3012_how-much-do-youtube-shorts-pay',
  'conv3012_how-much-do-instagram-reels-pay',
  'conv3012_youtube-shorts-rpm-by-niche',
  'conv3012_kineo-in-claude',
  'conv3012_best-ai-shorts-generators',
  'conv3012_seedance-vs-veo-vs-kling',
])

// Campaigns emitted by public search pages. They prove the product handoff even
// when acquisition source is ChatGPT or another referral. Keep source/medium
// separate so this cohort does not erase the real first touch.
const LEGACY_ORGANIC_CAMPAIGN_PREFIXES = [
  'push22_',
  'push32_',
  'push39_',
  'push48_',
  'push60_',
  'push63_',
  'push66_',
  'push69_',
  'push70_',
  'push77_',
  'push96_',
  'seo_',
  'starter_',
] as const

function token(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase().slice(0, 100)
}

export function isOrganicSignupAttribution(input: {
  source?: string | null
  medium?: string | null
  campaign?: string | null
}): boolean {
  const source = token(input.source)
  const medium = token(input.medium)
  const campaign = token(input.campaign)
  if (source === 'seo' && medium === 'organic') return true
  if (source === ANSWER_ENGINE_HOOK_ATTRIBUTION.source &&
    medium === ANSWER_ENGINE_HOOK_ATTRIBUTION.medium &&
    campaign === ANSWER_ENGINE_HOOK_ATTRIBUTION.campaign) return true
  return PUBLIC_LANDING_CAMPAIGNS.has(campaign) || LEGACY_ORGANIC_CAMPAIGN_PREFIXES.some((prefix) => campaign.startsWith(prefix))
}

export type OrganicSignupHandoffContext = {
  version: typeof ORGANIC_SIGNUP_TRUTH_VERSION
  campaign: string
  source: string
  medium: string
  createIntent: string | null
}

/** No prompt, email or full URL enters analytics. */
export function organicSignupHandoffContext(params: URLSearchParams): OrganicSignupHandoffContext | null {
  const campaign = token(params.get('intent_campaign') || params.get('utm_campaign'))
  const source = token(params.get('utm_source'))
  const medium = token(params.get('utm_medium'))
  if (!isOrganicSignupAttribution({ source, medium, campaign })) return null

  const rawIntent = token(params.get('create_intent'))
  const createIntent = /^(?:fast|trial_best|example_remix)$/.test(rawIntent) ? rawIntent : null
  return {
    version: ORGANIC_SIGNUP_TRUTH_VERSION,
    campaign,
    source: source || (PUBLIC_LANDING_CAMPAIGNS.has(campaign) ? 'unknown' : 'legacy_campaign'),
    medium: medium || (PUBLIC_LANDING_CAMPAIGNS.has(campaign) ? 'unknown' : 'legacy_campaign'),
    createIntent,
  }
}
