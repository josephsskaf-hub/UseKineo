/** Admin reads stop outside a strictly visible tab and never overlap. */
export function startVisiblePolling(
  load: () => void | Promise<unknown>,
  intervalMs: number,
  options: { immediate?: boolean; firstFailureRetryMs?: number } = {},
): () => void {
  const delayMs = Number.isFinite(intervalMs) ? Math.max(60_000, intervalMs) : 60_000
  let timer: number | null = null
  let stopped = false
  let running = false
  let firstRead = true

  const visible = () => document.visibilityState === 'visible'
  const clearTimer = () => {
    if (timer !== null) window.clearTimeout(timer)
    timer = null
  }

  const poll = async () => {
    clearTimer()
    if (stopped || !visible() || running) return
    running = true
    let nextDelay = delayMs
    try {
      await load()
    } catch {
      if (firstRead && options.firstFailureRetryMs !== undefined) nextDelay = options.firstFailureRetryMs
    } finally {
      firstRead = false
      running = false
      if (!stopped && visible()) timer = window.setTimeout(() => void poll(), nextDelay)
    }
  }

  const onVisibility = () => {
    clearTimer()
    if (!stopped && visible()) void poll()
  }
  document.addEventListener('visibilitychange', onVisibility)
  if (options.immediate === false) {
    // SSR-seeded panels already have data. Returning to the tab still refreshes immediately.
    if (visible()) timer = window.setTimeout(() => void poll(), delayMs)
  } else {
    void poll()
  }

  return () => {
    stopped = true
    clearTimer()
    document.removeEventListener('visibilitychange', onVisibility)
  }
}
