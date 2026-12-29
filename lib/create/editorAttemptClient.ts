import { CHECKOUT_EDITOR_RETURN_1112 } from '@/lib/growth/cardEntryResumeDraft'
import { attemptParam, attemptPattern, individual, one, otherFlow } from '@/lib/growth/episodeAttempt1212'
import { readCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { editorAttemptId, editorParam } from './editorAttempt'
import { editorDraftPath } from './editorCheckoutReturn1112'
import { editorForDraft, hasFilmCheckoutDraft, leaveFilmForLibrary, peekFilmDraft } from './libraryFilmDraft'

type Ticket = { id: string; actor: string; surface: 'film' | 'cartoon' | 'clip'; draft: string; at: number }
const key = 'kineo:editor-attempts:1912'
const ttl = 45 * 60_000

function tickets(): Ticket[] {
  const now = Date.now()
  const all = JSON.parse(sessionStorage.getItem(key) ?? '[]')
  if (!Array.isArray(all)) return []
  return all.filter(t => typeof t?.actor === 'string' && t.actor && typeof t.id === 'string' &&
    attemptPattern.test(t.id) && Number.isFinite(t.at) && t.at <= now && now - t.at < ttl &&
    editorDraftPath(t.surface, t.draft))
}

function issue(actor: string, surface: Ticket['surface'], draft: string, retryId?: string) {
  if (!actor || !editorDraftPath(surface, draft)) return ''
  if (surface === 'film' && !hasFilmCheckoutDraft(actor, draft, true)) return ''
  const active = tickets()
  const found = active.find(t => t.actor === actor && t.surface === surface && t.draft === draft)
  if (retryId && found?.id !== retryId) return ''
  // A new checkout gets its full return window, even after comparing plans.
  // Reading the receipt never extends that window.
  const id = found?.id ?? crypto.randomUUID()
  const remaining = active.filter(t => t.id !== id)
  sessionStorage.setItem(key, JSON.stringify([...remaining, { id, actor, surface, draft, at: Date.now() }].slice(-64)))
  return id
}

// A faixa da prévia já está nos planos. Só a referência aleatória da tentativa sai da aba.
export function filmCheckoutAttempt(actor: string, draft: string) {
  return CHECKOUT_EDITOR_RETURN_1112 ? issue(actor, 'film', draft) : ''
}

/** A fresh attempt on each click, including a second visit to the same film. */
export function checkoutForLongFilm(href: string, actor: string | null | undefined, text: string) {
  if (!actor || !text.trim()) return href
  try {
    const draft = crypto.randomUUID()
    if (!leaveFilmForLibrary(actor, { text, duration: 60, engine: 'seedance', language: 'auto',
      aspect: '9:16', verbatim: false, dialogue: null }, draft)) return href
    const id = filmCheckoutAttempt(actor, draft)
    return id ? href + '&' + editorParam + '=' + id : href
  } catch { return href }
}

function lookup(q: URLSearchParams, actor: string) {
  const id = editorAttemptId(q)
  if (!id) return null
  const matches = tickets().filter(t => t.id === id)
  const t = matches.length === 1 && matches[0].actor === actor ? matches[0] : null
  if (t?.surface === 'cartoon' && !readCartoonReturn(t.draft, actor)) return null
  if (t?.surface === 'film' && !hasFilmCheckoutDraft(actor, t.draft)) return null
  return t
}

// Carry an explicit tab-local reference across /pricing. A later visit must not
// change the project tied to an earlier purchase in this same tab.
export function editorPlansHref(href: string, actor: string, surface: Ticket['surface'], draft: string) {
  if (!CHECKOUT_EDITOR_RETURN_1112) return href
  try {
    const u = new URL(href, window.location.origin)
    if (u.origin !== window.location.origin || u.pathname !== '/pricing' || otherFlow(u.searchParams) ||
        u.searchParams.has(attemptParam) || u.searchParams.has('draft')) return href
    const id = issue(actor, surface, draft)
    if (!id) return href
    u.searchParams.set(editorParam, id)
    return u.href
  } catch { return href }
}

export function editorCheckoutLink(href: string, actor: string | null | undefined, plans: URLSearchParams | null) {
  if (!CHECKOUT_EDITOR_RETURN_1112 || !actor || !plans || otherFlow(plans) || plans.has(attemptParam)) return href
  try {
    const url = new URL(href, 'https://kineo.invalid')
    const q = url.searchParams
    if (url.origin !== 'https://kineo.invalid' || url.pathname !== '/api/stripe/checkout' ||
        !individual(one(q, 'tier'), q.has('billing') ? one(q, 'billing') : 'monthly') ||
        otherFlow(q) || q.has(editorParam) || q.has(attemptParam)) return href
    const draft = one(plans, 'draft')
    if (plans.has('draft') && plans.has(editorParam)) return href
    const ticket = lookup(plans, actor)
    const id = draft && one(plans, 'from') === 'cartoon' && readCartoonReturn(draft, actor)
      ? issue(actor, 'cartoon', draft) : ticket ? issue(actor, ticket.surface, ticket.draft) : ''
    if (!id) return href
    q.set(editorParam, id)
    return url.pathname + url.search
  } catch { return href }
}

// Only after an explicit retry was accepted by the launcher. Never mint a new
// key, touch the draft's lifetime, or change the URL or the payment session.
export function refreshCartoonRetry(href: string, actor: string | null | undefined) {
  if (!CHECKOUT_EDITOR_RETURN_1112 || !actor || !href.startsWith('/api/stripe/checkout?')) return
  try {
    const q = new URL(href, 'https://kineo.invalid').searchParams
    if (!individual(one(q, 'tier'), one(q, 'billing'))) return
    const t = lookup(q, actor)
    if (t?.surface === 'cartoon') issue(actor, t.surface, t.draft, t.id)
  } catch { /* A local return marker must never block checkout. */ }
}

export function freeFilmAfterCheckout(q: URLSearchParams, actor: string, seconds: number, base: string) {
  try {
    const ticket = lookup(q, actor)
    if (ticket?.surface !== 'film') return base
    const draft = peekFilmDraft(actor, ticket.draft)
    if (!draft) return base
    // Keep the paid draft intact. Only the free copy follows the trial duration and engine.
    return editorForDraft(actor, { ...draft, engine: 'seedance', duration: seconds,
      hd1080: undefined, sugerida: undefined, dialogue: seconds === 15 ? draft.dialogue : null }, base) ?? base
  } catch { return base }
}

export function purchasedEditorHref(q: URLSearchParams, actor: string | null | undefined) {
  if (!CHECKOUT_EDITOR_RETURN_1112 || !actor) return null
  try {
    const t = lookup(q, actor)
    return t ? editorDraftPath(t.surface, t.draft) : null
  } catch { return null }
}
