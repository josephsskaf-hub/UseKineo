import { validEditorFilmDraft, validFilmDraftId, type GuestFilmDraft } from './publicEditor'

// This receipt is local to one tab, bound to the authenticated account and consumed on return.
const key = 'kineo:film-library-return:v1'

/** `search`: the address the draft belongs to, when the caller is on another screen. */
export function leaveFilmForLibrary(owner: string, draft: GuestFilmDraft, checkoutId?: string, search = window.location.search) {
  try {
    const storage = window.sessionStorage
    const destination = validFilmDraftId(checkoutId) ? key + ':checkout:' + checkoutId : key
    storage.setItem(destination, JSON.stringify({ owner, draft, at: Date.now(), search }))
    return true
  } catch { return false }
}

export function takeLibraryFilmDraft(owner: string, checkoutId?: string): GuestFilmDraft | null {
  return readLibraryFilmDraft(owner, checkoutId, 'consume')
}

export function hasFilmCheckoutDraft(owner: string, checkoutId: string, renew = false) {
  return validFilmDraftId(checkoutId) && Boolean(readLibraryFilmDraft(owner, checkoutId, renew ? 'renew' : 'check'))
}

function readLibraryFilmDraft(owner: string, checkoutId: string | undefined, mode: 'check' | 'renew' | 'consume'): GuestFilmDraft | null {
  try {
    const storage = window.sessionStorage
    const fromCheckout = validFilmDraftId(checkoutId)
    const destination = fromCheckout ? key + ':checkout:' + checkoutId : key
    const raw = storage.getItem(destination)
    if (!raw) return null
    const receipt = JSON.parse(raw)
    if (receipt?.owner !== owner || !Number.isFinite(receipt.at) || receipt.at > Date.now() ||
        Date.now() - receipt.at >= (fromCheckout ? 45 * 60_000 : 2 * 3600_000)) {
      if (!fromCheckout) storage.removeItem(destination)
      return null
    }
    if (mode !== 'consume') {
      if (!fromCheckout || !validEditorFilmDraft(receipt.draft)) return null
      if (mode === 'renew') storage.setItem(destination, JSON.stringify({ ...receipt, at: Date.now() }))
      return receipt.draft
    }
    storage.removeItem(destination)
    if (window.location.hash || (!fromCheckout && window.location.search && window.location.search !== receipt.search)) return null
    return validEditorFilmDraft(receipt.draft) ? receipt.draft : null
  } catch { return null }
}
