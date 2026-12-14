// Only the authenticated dashboard probe writes here, while /library is open.
// The hint never supplies a URL or changes ownership. The server reloads the user's own films.
let latest: string | null = null
const listeners = new Set<() => void>()

export const libraryReadyStore = {
  read: () => latest,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  },
}

export function announceLibraryReady(id: string) {
  latest = id
  listeners.forEach(notify => notify())
  return () => {
    if (latest !== id) return
    latest = null
    listeners.forEach(notify => notify())
  }
}

type Row = { id: string; status?: string | null; enhanced_url?: string | null; video_url?: string | null }

export function needsLibraryRefresh(films: readonly Row[], id: string, refreshed: string | null) {
  return id !== refreshed && !films.some(f =>
    f.id === id && f.status === 'completed' && (f.enhanced_url || f.video_url))
}
