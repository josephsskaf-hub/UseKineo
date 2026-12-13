// A tab can come back with its timer still suspended. Only wake the already
// scheduled read, never start a parallel one or shorten failure backoff.
export function scheduleProgressCheck(run: () => void, delay: number, healthy: boolean) {
  let finished = false
  const earliest = Date.now() + (healthy ? Math.min(2500, delay) : delay)
  function resume() {
    if (!document.hidden && Date.now() >= earliest) fire()
  }
  function cancel() {
    finished = true
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', resume)
    window.removeEventListener('pageshow', resume)
  }
  function fire() {
    if (finished) return
    cancel()
    run()
  }
  const timer = setTimeout(fire, delay)
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('pageshow', resume)
  return { timer, cancel }
}
