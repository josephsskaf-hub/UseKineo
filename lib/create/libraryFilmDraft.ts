import { validEditorFilmDraft, type GuestFilmDraft } from './publicEditor'

// This receipt is local to one tab, bound to the authenticated account and consumed on return.
const key = 'kineo:film-library-return:v1'

export function leaveFilmForLibrary(owner: string, draft: GuestFilmDraft, reason: 'library' | 'checkout' = 'library') {
  try {
    const storage = window.sessionStorage
    const destination = reason === 'library' ? key : key + ':checkout'
    storage.setItem(destination, JSON.stringify({ owner, draft, at: Date.now(), search: window.location.search }))
    return true
  } catch { return false }
}

export function takeLibraryFilmDraft(owner: string, reason: 'library' | 'checkout' = 'library'): GuestFilmDraft | null {
  try {
    const storage = window.sessionStorage
    const destination = reason === 'library' ? key : key + ':checkout'
    const raw = storage.getItem(destination)
    if (!raw) return null
    const receipt = JSON.parse(raw)
    if (receipt?.owner !== owner || !Number.isFinite(receipt.at) || receipt.at > Date.now() ||
        Date.now() - receipt.at >= 2 * 3600_000) {
      if (reason === 'library') storage.removeItem(destination)
      return null
    }
    storage.removeItem(destination)
    if (window.location.hash || (reason === 'library' && window.location.search && window.location.search !== receipt.search)) return null
    return validEditorFilmDraft(receipt.draft) ? receipt.draft : null
  } catch { return null }
}
