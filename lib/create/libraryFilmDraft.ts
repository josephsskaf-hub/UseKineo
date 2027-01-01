import { ajustarEpisodio, validEditorFilmDraft } from './validEditorFilmDraft'
import { validFilmDraftId } from './homeFilmSignupReceipt'
import type { GuestFilmDraft } from './publicEditor'

// This receipt is local to one tab, bound to the authenticated account and consumed on return.
const key = 'kineo:film-library-return:v1'

/** `search`: the address the draft belongs to, when the caller is on another screen. */
export function leaveFilmForLibrary(owner: string, draft: GuestFilmDraft, checkoutId?: string, search = window.location.search) {
  try {
    const storage = window.sessionStorage
    const destination = validFilmDraftId(checkoutId) ? key + ':checkout:' + checkoutId : key
    const value = JSON.stringify({ owner, draft, at: Date.now(), search })
    storage.setItem(destination, value)
    return storage.getItem(destination) === value
  } catch { return false }
}

/** Leva o texto inteiro ao editor desta conta, sem expô-lo no endereço. */
export function openFilmWithText(owner: string, text: string, search = '') {
  // Ainda não houve escolha de duração. O editor pode ajustá-la para esta conta.
  const draft = { text, engine: 'seedance', duration: 60, sugerida: 60, aspect: '9:16', language: 'auto', verbatim: false, dialogue: null }
  if (!validEditorFilmDraft(draft) || !leaveFilmForLibrary(owner, draft, undefined, search)) return false
  window.location.assign('/create/film' + search)
  return true
}

export function takeLibraryFilmDraft(owner: string, checkoutId?: string): GuestFilmDraft | null {
  return readLibraryFilmDraft(owner, checkoutId, 'consume')
}

/** A reference is tab-local, never proof of payment. Reading does not extend its lifetime. */
export function peekFilmDraft(owner: string, id: string): GuestFilmDraft | null {
  return validFilmDraftId(id) ? readLibraryFilmDraft(owner, id, 'check') : null
}

// O editor só consome o recibo depois de confirmar que a aba já tem a cópia restaurada.
export function checkoutForEditor(owner: string, id: string) {
  return validFilmDraftId(id) ? readLibraryFilmDraft(owner, id, 'restore') : null
}

export function updateCheckoutVoice(owner: string, id: string, dialogue: GuestFilmDraft['dialogue'], style?: Pick<GuestFilmDraft, 'look' | 'look_changed'>) {
  if (!validFilmDraftId(id)) return
  try {
    const storage = window.sessionStorage
    const name = key + ':checkout:' + id
    const receipt = JSON.parse(storage.getItem(name) ?? 'null')
    if (receipt?.owner !== owner || !receipt.draft) return
    receipt.draft.dialogue = dialogue
    if (style?.look) {
      receipt.draft.look = style.look
      if (style.look_changed === true) receipt.draft.look_changed = true
      else delete receipt.draft.look_changed
    }
    storage.setItem(name, JSON.stringify(receipt))
  } catch { /* Não prolonga o prazo nem cria um recibo novo. */ }
}

export function forgetCheckoutDraft(owner: string, id: string) {
  if (!validFilmDraftId(id)) return
  try {
    const storage = window.sessionStorage
    const name = key + ':checkout:' + id
    if (JSON.parse(storage.getItem(name) ?? 'null')?.owner === owner) storage.removeItem(name)
  } catch { /* optional tab storage */ }
}

export function editorForDraft(owner: string, draft: GuestFilmDraft, path = '/create/film') {
  try {
    draft = ajustarEpisodio(draft)
    const id = crypto.randomUUID()
    if (!owner || !validEditorFilmDraft(draft) || !leaveFilmForLibrary(owner, draft, id)) return null
    return path + (path.includes('?') ? '&' : '?') + 'checkout_return=' + id
  } catch { return null }
}

export function hasFilmCheckoutDraft(owner: string, checkoutId: string, renew = false) {
  return validFilmDraftId(checkoutId) && Boolean(readLibraryFilmDraft(owner, checkoutId, renew ? 'renew' : 'check'))
}

function readLibraryFilmDraft(owner: string, checkoutId: string | undefined, mode: 'check' | 'renew' | 'consume' | 'restore'): GuestFilmDraft | null {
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
    receipt.draft = ajustarEpisodio(receipt.draft)
    if (mode === 'check' || mode === 'renew') {
      if (!fromCheckout || !validEditorFilmDraft(receipt.draft)) return null
      if (mode === 'renew') storage.setItem(destination, JSON.stringify({ ...receipt, at: Date.now() }))
      return receipt.draft
    }
    if (mode === 'consume') storage.removeItem(destination)
    if (window.location.hash || (!fromCheckout && window.location.search && window.location.search !== receipt.search)) return null
    const draft = receipt.draft
    const editing = fromCheckout && draft?.retomadaPaga === true && typeof draft.text === 'string'
    return validEditorFilmDraft(editing ? { ...draft, text: '' } : draft) ? draft : null
  } catch { return null }
}
