import { CHECKOUT_EDITOR_RETURN_1112 } from '@/lib/growth/cardEntryResumeDraft'

const KEY = 'kineo:editor-checkout-return:v1'
const TTL = 45 * 60 * 1000
type Surface = 'film' | 'cartoon' | 'clip'
const draftId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i

export function rememberEditorCheckout(surface: Surface, draft?: string) {
  if (!CHECKOUT_EDITOR_RETURN_1112 || !(draft && draftId.test(draft))) return
  try { sessionStorage.setItem(KEY, JSON.stringify({ surface, draft, at: Date.now() })) } catch { /* Storage is optional. */ }
}

export function editorCheckoutHref(): string | null {
  if (!CHECKOUT_EDITOR_RETURN_1112) return null
  try {
    const entry = JSON.parse(sessionStorage.getItem(KEY) ?? 'null')
    const age = Date.now() - entry?.at
    if (!Number.isFinite(age) || age < 0 || age >= TTL) return null
    return editorDraftPath(entry.surface, entry.draft)
  } catch {
    return null
  }
}

export function editorDraftPath(surface: unknown, draft: unknown): string | null {
  if (typeof draft !== 'string' || !draftId.test(draft)) return null
  if (surface === 'film') return '/create/film?checkout_return=' + draft
  if (surface === 'cartoon') return '/create/cartoon?resume=1&draft=' + draft
  if (surface === 'clip') return '/create/clip?volta=1&draft=' + draft + '&checkout_return=1'
  return null
}

export function clearEditorCheckout() {
  if (!CHECKOUT_EDITOR_RETURN_1112) return
  try { sessionStorage.removeItem(KEY) } catch { /* Storage is optional. */ }
}

export function tagEditorCheckoutHistory(surface: Surface, draft: string) {
  if (!CHECKOUT_EDITOR_RETURN_1112 || !draftId.test(draft)) return
  try {
    const current = new URL(window.location.href)
    if (surface === 'film') current.searchParams.set('checkout_return', draft)
    else {
      current.searchParams.set('draft', draft)
      if (surface === 'cartoon') current.searchParams.delete('volta')
      current.searchParams.set(surface === 'cartoon' ? 'resume' : 'volta', '1')
      if (surface === 'clip') current.searchParams.set('checkout_return', '1')
    }
    window.history.replaceState(window.history.state, '', current)
  } catch { /* Explicit return remains available if history is disabled. */ }
}

export function editorPricingLink(event: MouseEvent): HTMLAnchorElement | null {
  if (!CHECKOUT_EDITOR_RETURN_1112 || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
  return link && link.origin === window.location.origin && link.pathname === '/pricing' && (!link.target || link.target === '_self') ? link : null
}
