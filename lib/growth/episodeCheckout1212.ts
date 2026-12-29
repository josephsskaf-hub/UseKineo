import { CHECKOUT_IDEMPOTENCY_BUCKET_SECONDS } from './checkoutSessionWindow'
import { attemptParam, attemptPattern, episodeCampaign, individual, one, otherFlow } from './episodeAttempt1212'
import {
  EPISODE_REVIEW_1212, EPISODE_REVIEW_PARAM, episodeReviewHref, episodeReviewParent,
  readEpisodeReview, EPISODE_REVIEW_TTL,
} from './episodeReview1212'
import { MRR_CONVERSION_VERSION } from '@/lib/offers/mrrAttribution'
import { CHECKOUT_SESSION_PATTERN } from './verifiedCheckoutPurchase'

type Ticket = { owner: string; parent: string; tier: string; billing: string; at: number; id: string; retry: string; offerKey: string }
const key = 'kineo:episode-attempts:1212'
const bucket = (time: number) => Math.floor(time / (1000 * CHECKOUT_IDEMPOTENCY_BUCKET_SECONDS))

function tickets(now: number): Ticket[] {
  const data = JSON.parse(sessionStorage.getItem(key) || '[]')
  if (!Array.isArray(data)) return []
  return data.filter(t => typeof t?.owner === 'string' && t.owner && episodeReviewParent(t.parent) && attemptPattern.test(t.id) &&
    individual(t.tier, t.billing) && Number.isFinite(t.at) && t.at <= now && now - t.at < EPISODE_REVIEW_TTL)
}

// Called synchronously on the buy click, including a verified cancelled checkout's retry.
// Storage failure must not interrupt an ordinary purchase. No film ID or text goes to Stripe.
export function episodeCheckoutHref(href: string, owner: string | null | undefined, plans: URLSearchParams | null, retry = '') {
  if (!EPISODE_REVIEW_1212 || !owner || !plans || one(plans, 'intent_campaign') !== episodeCampaign) return href
  try {
    const parent = episodeReviewParent(one(plans, EPISODE_REVIEW_PARAM))
    const draft = parent && readEpisodeReview(owner, parent)
    if (!parent || !draft || !draft.choice || !draft.setup || !draft.confirmedEngine || !draft.script.trim()) return href
    const url = new URL(href, 'https://kineo.invalid')
    const q = url.searchParams
    const tier = one(q, 'tier'), billing = one(q, 'billing')
    if (url.origin !== 'https://kineo.invalid' || url.pathname !== '/api/stripe/checkout' ||
        !individual(tier, billing) || otherFlow(q) || q.has(attemptParam) || q.has('mrr_campaign')) return href
    const offer = MRR_CONVERSION_VERSION + '_pricing_' + tier + '_' + billing
    const previous = one(q, 'intent_campaign')
    if (previous !== offer && previous !== episodeCampaign) return href
    const at = Date.now()
    // The cap is shared by the tab. A purchase must keep other accounts' valid tickets.
    const all = tickets(at)
    const offerKey = JSON.stringify([q.get('promo'), q.get('intro')])
    const found = all.find(t => t.owner === owner && t.parent === parent && t.tier === tier && t.billing === billing &&
      t.retry === retry && t.offerKey === offerKey && bucket(t.at) === bucket(at))
    const id = found?.id ?? crypto.randomUUID()
    if (!found) {
      all.push({ id, owner, parent, tier, billing, at, retry, offerKey })
      sessionStorage.setItem(key, JSON.stringify(all.slice(-64)))
    }
    if (previous === offer || retry) q.set('mrr_campaign', offer)
    q.set('intent_campaign', episodeCampaign)
    q.set(attemptParam, id)
    return url.pathname + url.search
  } catch { return href }
}

export async function verifyEpisodeReturn(
  owner: string, query: URLSearchParams, success: boolean, signal: AbortSignal,
) {
  const id = one(query, attemptParam)
  if (!EPISODE_REVIEW_1212 || !owner || !attemptPattern.test(id) || otherFlow(query)) return null
  const ticket = tickets(Date.now()).find(t => t.owner === owner && t.id === id)
  if (!ticket || !readEpisodeReview(owner, ticket.parent)) return null
  const params = new URLSearchParams({ [attemptParam]: id, tier: ticket.tier, billing: ticket.billing })
  if (success) {
    const sid = one(query, 'session_id')
    if (one(query, 'success') !== 'true' || !CHECKOUT_SESSION_PATTERN.test(sid) || query.has('tier')) return null
    params.set('session_id', sid)
  } else if (query.has('success') || query.has('session_id') || one(query, 'tier') !== ticket.tier ||
      one(query, 'billing') !== ticket.billing || one(query, 'intent_campaign') !== episodeCampaign) return null
  const response = await fetch('/api/checkout/episode-return?' + params, { cache: 'no-store', signal })
  if (!response.ok || (await response.json())?.ok !== true || signal.aborted || !readEpisodeReview(owner, ticket.parent)) return null
  return { owner, parent: ticket.parent, id, href: episodeReviewHref(ticket.parent) }
}
