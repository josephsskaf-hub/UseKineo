const key = 'kineo:home-film-idea'
const fragment = '#home-film='
const lifetime = 5 * 60_000

export function stageHomeFilmIdea(href: string, text: string, storage: Storage, now = Date.now()) {
  if (!/^\/create\/film(?:\?[^#]*)?$/.test(href) || !text.trim() || text.length > 1000) return null
  const query = new URLSearchParams(href.split('?')[1])
  for (const key of query.keys()) if (key !== 'utm_source' && key !== 'intent_campaign') return null
  const id = crypto.randomUUID()
  storage.setItem(key, JSON.stringify({ id, text, expires: now + lifetime }))
  return href + fragment + id
}

export function takeHomeFilmIdea(hash: string, visitor: boolean, storage: Storage, now = Date.now()): string | null {
  if (!hash.startsWith(fragment)) return null
  try {
    const saved = JSON.parse(storage.getItem(key) ?? 'null')
    if (!saved || hash !== fragment + saved.id) return null
    storage.removeItem(key)
    return visitor && saved.expires > now && typeof saved.text === 'string' && saved.text.length <= 1000 ? saved.text : null
  } catch { return null }
}
