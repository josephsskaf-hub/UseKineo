/** Only trust the top-level Auth field, never editable user_metadata. */
export function accountSuspended(user: unknown, now = Date.now()): boolean {
  if (!user || typeof user !== 'object' || !('banned_until' in user)) return false
  const until = user.banned_until
  if (typeof until !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(until)) return false
  const date = new Date(until.slice(0, 10))
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(until.slice(0, 10)) && Date.parse(until) > now
}

export const suspendedError = {
  reason: 'account_suspended',
  error: 'Your account is suspended. Contact support@usekineo.com for help.',
}

/** Only for a secondary check AFTER the caller has authenticated. An Auth
 * outage must not consume a paid job's remaining attempts. */
export async function confirmedSuspension(
  admin: { getUserById(id: string): Promise<{ data: { user: unknown } | null; error: unknown }> },
  id: string,
): Promise<boolean> {
  let timeout: ReturnType<typeof setTimeout> | undefined
  try {
    const result = await Promise.race([
      admin.getUserById(id),
      new Promise<null>(resolve => { timeout = setTimeout(() => resolve(null), 2000) }),
    ])
    return !!result && !result.error && accountSuspended(result.data?.user)
  } catch {
    return false
  } finally {
    clearTimeout(timeout)
  }
}
