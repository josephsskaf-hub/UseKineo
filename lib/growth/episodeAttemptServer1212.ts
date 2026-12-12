import { createHash } from 'node:crypto'
import { attemptParam, attemptPattern, episodeCampaign, individual, one, otherFlow } from './episodeAttempt1212'
import { EPISODE_REVIEW_1212 } from './episodeReview1212'

export function episodeDigest(id: string) {
  return createHash('sha256').update(id).digest('hex')
}

// Finalize the two existing URLs BEFORE the checkout idempotency signature is calculated.
// Preserve the Stripe session placeholder verbatim. No changes to line items or entitlement.
export function linkEpisodeAttempt(
  query: URLSearchParams, tier: string, billing: string, appUrl: string,
  params: { success_url?: string | null; cancel_url?: string | null },
) {
  if (!EPISODE_REVIEW_1212 || !query.has(attemptParam)) return null
  const id = one(query, attemptParam)
  if (!attemptPattern.test(id) || one(query, 'intent_campaign') !== episodeCampaign || otherFlow(query) ||
    !individual(tier, billing) || one(query, 'tier') !== tier || one(query, 'billing') !== billing ||
    !params.success_url?.startsWith(appUrl + '/checkout/success?') ||
    !params.cancel_url?.startsWith(appUrl + '/checkout/cancelled?') ||
    !params.success_url.includes('session_id={CHECKOUT_SESSION_ID}')) return null
  const success = new URL(params.success_url).searchParams
  const cancel = new URL(params.cancel_url).searchParams
  if (otherFlow(success) || otherFlow(cancel) || success.has(attemptParam) || cancel.has(attemptParam) ||
      one(cancel, 'intent_campaign') !== episodeCampaign || one(cancel, 'tier') !== tier || one(cancel, 'billing') !== billing) return null
  const suffix = '&' + attemptParam + '=' + id
  params.success_url += suffix
  params.cancel_url += suffix
  return episodeDigest(id)
}
