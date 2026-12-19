import { attemptParam, attemptPattern, individual, one, otherFlow } from '@/lib/growth/episodeAttempt1212'

export const editorParam = 'editor_attempt'

// Only a random navigation key. Never send a draft ID, account ID or story to Stripe.
// It grants no access. The editor still checks the owner of its own local draft.
export function editorAttemptId(q: URLSearchParams) {
  const id = one(q, editorParam)
  return attemptPattern.test(id) && !q.has(attemptParam) && !otherFlow(q) ? id : ''
}

export function linkEditorAttempt(
  q: URLSearchParams, tier: string, billing: string, origin: string,
  urls: { success_url?: string | null; cancel_url?: string | null },
) {
  const id = editorAttemptId(q)
  if (!id || !individual(tier, billing) || !urls.success_url || !urls.cancel_url) return
  try {
    const success = new URL(urls.success_url), cancel = new URL(urls.cancel_url)
    if (success.pathname !== '/checkout/success' || cancel.pathname !== '/checkout/cancelled' ||
        [success, cancel].some(u => u.origin !== new URL(origin).origin || u.hash ||
          otherFlow(u.searchParams) || u.searchParams.has(attemptParam) || u.searchParams.has(editorParam)) ||
        one(cancel.searchParams, 'tier') !== tier || one(cancel.searchParams, 'billing') !== billing) return
    // Preserve Stripe's literal {CHECKOUT_SESSION_ID} placeholder for substitution.
    const suffix = '&' + editorParam + '=' + id
    urls.success_url += suffix
    urls.cancel_url += suffix
  } catch { /* A malformed URL cannot authorize an editor redirect. */ }
}
