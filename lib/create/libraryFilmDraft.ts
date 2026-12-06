import { validEditorFilmDraft, type GuestFilmDraft } from './publicEditor'

// This receipt is local to one tab, bound to the authenticated account and consumed on return.
const key = 'kineo:film-library-return:v1'

export function leaveFilmForLibrary(owner: string, draft: GuestFilmDraft) {
  try {
    const storage = window.sessionStorage
    storage.removeItem(key)
    if (!draft.text.trim()) return
    storage.setItem(key, JSON.stringify({ owner, draft, at: Date.now(), search: window.location.search }))
  } catch { /* Navigation still works when the browser refuses storage. */ }
}

export function takeLibraryFilmDraft(owner: string): GuestFilmDraft | null {
  try {
    const storage = window.sessionStorage
    const raw = storage.getItem(key)
    if (!raw) return null
    storage.removeItem(key)
    const receipt = JSON.parse(raw)
    if (receipt?.owner !== owner || !Number.isFinite(receipt.at) || receipt.at > Date.now() ||
        Date.now() - receipt.at >= 2 * 3600_000 || window.location.hash ||
        (window.location.search && window.location.search !== receipt.search)) return null
    return validEditorFilmDraft(receipt.draft) ? receipt.draft : null
  } catch { return null }
}
