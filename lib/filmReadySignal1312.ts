// A hint only. Each tab rechecks its own authenticated state.
const CHANNEL = 'kineo-film-status-v1'

export function signalFilmReady() {
  try {
    const channel = new BroadcastChannel(CHANNEL)
    try { channel.postMessage('refresh') } finally { channel.close() }
  } catch { /* Normal polling is still active. */ }
}

export function listenForFilmReady(refresh: () => void) {
  try {
    const channel = new BroadcastChannel(CHANNEL)
    let last = -Infinity
    channel.onmessage = event => {
      if (event.data !== 'refresh' || document.visibilityState !== 'visible') return
      const now = performance.now()
      if (now - last < 2000) return
      last = now
      refresh()
    }
    return () => channel.close()
  } catch { return () => {} }
}
