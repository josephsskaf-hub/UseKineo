/** Admin reads stop outside a strictly visible tab and never overlap. */
export function startVisiblePolling(
  load: (changed?: boolean) => void | Promise<unknown>,
  intervalMs: number,
  options: { immediate?: boolean; firstFailureRetryMs?: number; everyMs?: number } = {},
): (() => void) & { refresh: () => void } {
  // `everyMs` is an explicit opt-in for one light read (who is on the site now). Everything else keeps the floor.
  const delayMs = options.everyMs ? Math.max(5_000, options.everyMs) : Number.isFinite(intervalMs) ? Math.max(60_000, intervalMs) : 60_000
  let timer: number | null = null
  let stopped = false
  let running = false
  let firstRead = true
  let pending = false
  let lastEnd = options.immediate === false ? Date.now() : 0

  const visible = () => document.visibilityState === 'visible'
  const clearTimer = () => {
    if (timer !== null) window.clearTimeout(timer)
    timer = null
  }

  const poll = async (changed = false) => {
    clearTimer()
    if (stopped || !visible() || running) return
    running = true
    pending = false
    let nextDelay = delayMs
    try {
      await load(changed)
    } catch {
      if (firstRead && options.firstFailureRetryMs !== undefined) nextDelay = options.firstFailureRetryMs
    } finally {
      lastEnd = Date.now()
      firstRead = false
      running = false
      if (!stopped && visible() && pending) refresh()
      else if (!stopped && visible()) timer = window.setTimeout(() => void poll(), nextDelay)
    }
  }

  const onVisibility = () => {
    clearTimer()
    if (pending && !stopped && visible()) refresh()
    else if (!stopped && visible()) void poll()
  }
  document.addEventListener('visibilitychange', onVisibility)
  if (options.immediate === false) {
    // SSR-seeded panels already have data. Returning to the tab still refreshes immediately.
    if (visible()) timer = window.setTimeout(() => void poll(), delayMs)
  } else {
    void poll()
  }

  const stop = () => {
    stopped = true
    clearTimer()
    document.removeEventListener('visibilitychange', onVisibility)
  }

  // One extra read only on a data change. Coalesce signals during a read and
  // never restart a stopped or hidden tab. Regular timers keep their floor.
  function refresh() {
    if (stopped) return
    pending = true
    if (running || !visible()) return
    // Do not lose a second signal inside the short server cache window.
    clearTimer()
    const wait = lastEnd + 15_000 - Date.now()
    if (wait > 0) timer = window.setTimeout(() => void poll(true), wait)
    else void poll(true)
  }
  return Object.assign(stop, { refresh })
}
