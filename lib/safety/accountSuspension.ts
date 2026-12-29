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
