export type PlanCheck = 'active' | 'eligible' | 'sign_in' | 'unverified' | 'aborted'

/** Only the read-only plan lookup is retried. Never repeat a purchase,
 * a login, or a render. Both attempts use the dialog's one 8 s deadline. */
export async function checkCartoonPlan(signal: AbortSignal, get: typeof fetch = fetch): Promise<PlanCheck> {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (signal.aborted) return 'aborted'
    let response: Response
    try {
      response = await get('/api/kids-venda/status', { method: 'GET', cache: 'no-store', credentials: 'same-origin', signal })
    } catch {
      if (signal.aborted) return 'aborted'
      if (attempt === 0) continue
      return 'unverified'
    }
    if (signal.aborted) return 'aborted'
    if (response.status === 401) return 'sign_in'
    if (attempt === 0 && [502, 503, 504].includes(response.status)) continue
    if (!response.ok) return 'unverified'
    const data = await response.json().catch(() => null)
    if (signal.aborted) return 'aborted'
    if (data?.cartoon_plan === true) return 'active'
    if (data?.cartoon_plan === false) return 'eligible'
    return 'unverified'
  }
  return 'unverified'
}
