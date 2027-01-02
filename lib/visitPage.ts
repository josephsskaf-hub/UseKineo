// Only public route templates leave the browser. Dynamic segments can contain
// customer names, draft identifiers or tokens.
export const PUBLIC_ENTRY_PAGES: ReadonlySet<string> = new Set([
  '/', '/pricing', '/login', '/signup', '/partners',
  '/create/film', '/create/cartoon', '/create/clip', '/create/ads',
])
const known = new Set([
  ...PUBLIC_ENTRY_PAGES, '/create', '/studio', '/images', '/account', '/create/image',
  '/cartoon', '/clips', '/ads', '/recreate', '/library', '/my-videos', '/history',
  '/studio/create', '/studio/film-ready', '/film-complete',
  '/generate', '/dashboard', '/chatgpt', '/free', '/checkout',
  '/checkout/success', '/checkout/cancel', '/examples', '/watch',
])
const sections = new Set(['guides', 'blog', 'v', 'library', 'recreate', 'cartoon', 'ads', 'free-ai-shorts', 'compare'])
export function visitPage(path: string | null): string | null {
  if (!path?.startsWith('/') || path.startsWith('//')) return null
  const clean = path.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/'
  if (/^\/(?:admin|api|auth|reset-password|_next)(?:\/|$)/.test(clean)) return null
  if (known.has(clean)) return clean
  const section = clean.split('/')[1]
  return sections.has(section) ? '/' + section + '/…' : '/…'
}
