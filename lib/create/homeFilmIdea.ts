import { SITE_NOVO_SALVIA_0712 } from '@/lib/siteNovoSalvia0712'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'

const key = 'kineo:home-film-idea'
const fragment = '#home-film='
const lifetime = 5 * 60_000

export function stageHomeFilmIdea(
  href: string,
  text: string,
  storage: Storage,
  now = Date.now(),
  owner?: string | null,
  siteNovoActive: boolean = SITE_NOVO_SALVIA_0712,
) {
  const active = SITE_NOVO_SALVIA_0712 || siteNovoActive
  const scoped = active && owner !== undefined
  const maximum = scoped ? analyzePromptMaxChars('ai') : 1000
  if (!/^\/create\/film(?:\?[^#]*)?$/.test(href) || !text.trim() || text.length > maximum) return null
  const query = new URLSearchParams(href.split('?')[1])
  for (const key of query.keys()) if (key !== 'utm_source' && key !== 'intent_campaign') return null
  const id = crypto.randomUUID()
  const receipt = JSON.stringify({ id, text, expires: now + lifetime, ...(scoped ? { owner } : {}) })
  storage.setItem(key, receipt)
  if (scoped && storage.getItem(key) !== receipt) return null
  return href + fragment + id
}

export function takeHomeFilmIdea(
  hash: string,
  visitor: boolean,
  storage: Storage,
  now = Date.now(),
  owner?: string | null,
  siteNovoActive: boolean = SITE_NOVO_SALVIA_0712,
): string | null {
  if (!hash.startsWith(fragment)) return null
  const active = SITE_NOVO_SALVIA_0712 || siteNovoActive
  try {
    const saved = JSON.parse(storage.getItem(key) ?? 'null')
    if (!saved || hash !== fragment + saved.id) return null
    storage.removeItem(key)
    if (active && Object.hasOwn(saved, 'owner')) {
      return saved.owner === owner && saved.expires > now && typeof saved.text === 'string' && saved.text.length <= analyzePromptMaxChars('ai') ? saved.text : null
    }
    return visitor && saved.expires > now && typeof saved.text === 'string' && saved.text.length <= 1000 ? saved.text : null
  } catch { return null }
}
