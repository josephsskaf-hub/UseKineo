// Pass an explicit reason to Fetch when an effect stops owning its request.
export const NOTICE_CANCELLED = 'kling4-notice-inactive'

export function reportNoticeFailure(kind: 'paid' | 'trial', signal: AbortSignal, error: unknown) {
  // Some browsers reject the body reader with AbortError even when fetch itself
  // uses the supplied reason. A timeout or an unrelated AbortError still matters.
  const failure = error as {name?: string; message?: string} | null
  if (signal.aborted && signal.reason === NOTICE_CANCELLED &&
      (error === NOTICE_CANCELLED || failure?.name === 'AbortError')) return
  // A JSON parser's error message can include part of the response body.
  const message = failure?.message ?? ''
  const detail = /^Availability HTTP \d{3}$/.test(message) || message === 'Availability timed out'
    ? message : failure?.name || 'Unknown error'
  console.warn(`[Kling 4 · ${kind}] Availability check failed`, detail)
}
