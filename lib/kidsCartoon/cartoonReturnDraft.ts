import { validFilmDraftId } from '@/lib/create/homeFilmSignupReceipt'
import type { KidsCartoonDuration, KidsCartoonLanguage, KidsCharacterId, KidsIdeaId } from './kidsCartoon'

export type CartoonReturnDraft = {
  activeGeneration?: string
  deliveredVideo?: string | null
  series?: string
  idea: string; ideaId: KidsIdeaId | null; character: KidsCharacterId
  language: KidsCartoonLanguage; duration: KidsCartoonDuration; captions: boolean
  /** The home has no duration picker. Existing editor drafts keep their chosen duration. */
  homeDefaultDuration?: boolean
  stage: 'idle' | 'review'; script: string; caption: string
}

const prefix = 'kineo:cartoon:return:'
const lifetime = 2 * 60 * 60 * 1000
type Actor = string | null | undefined

function storageKey(ref: string, actor: Actor) {
  return prefix + JSON.stringify([actor, ref])
}

export function forgetGuestCartoon(ref: string) {
  try { sessionStorage.removeItem(storageKey(ref, null)) } catch { /* storage unavailable */ }
}

/** Há um cartoon de visitante guardado nesta aba? Só a presença, nunca o texto. */
export function temCartoonDeVisitante(): boolean {
  try {
    return Object.keys(sessionStorage).some(key => key.startsWith(prefix + '[null,')
      && JSON.parse(sessionStorage.getItem(key) ?? 'null')?.expires > Date.now())
  } catch { return false }
}

export function saveCartoonReturn(ref: string, actor: Actor, draft: CartoonReturnDraft) {
  if (actor === undefined || !validFilmDraftId(ref)) return false
  try {
    const now = Date.now()
    for (const key of Object.keys(sessionStorage)) {
      if (!key.startsWith(prefix)) continue
      const stored = sessionStorage.getItem(key)
      try {
        if (!stored || !(JSON.parse(stored).expires > now)) sessionStorage.removeItem(key)
      } catch { sessionStorage.removeItem(key) }
    }
    const value = JSON.stringify({ expires: now + lifetime, draft })
    sessionStorage.setItem(storageKey(ref, actor), value)
    return sessionStorage.getItem(storageKey(ref, actor)) === value
  } catch { return false }
}

export function readCartoonReturn(ref: unknown, actor: Actor): CartoonReturnDraft | null {
  if (actor === undefined || !validFilmDraftId(ref)) return null
  try {
    const record = JSON.parse(sessionStorage.getItem(storageKey(ref, actor)) ?? 'null')
    const draft = record?.draft
    if (!(record?.expires > Date.now()) || typeof draft?.idea !== 'string' || typeof draft.script !== 'string'
      || typeof draft.caption !== 'string' || typeof draft.captions !== 'boolean'
      || (draft.stage !== 'idle' && draft.stage !== 'review')) return null
    return draft
  } catch { return null }
}

// Re-authentication is an editor return, never a checkout or permission to resubmit.
export function cartoonLoginHref(ref: string, actor: Actor, draft: CartoonReturnDraft): string | null {
  if (!actor || !saveCartoonReturn(ref, actor, draft)) return null
  return '/login?redirect=' + encodeURIComponent('/create/cartoon?resume=1&draft=' + ref)
}

type PendingCartoon = {
  draftRef?: string; ownerId?: string; generationId: string; character: KidsCharacterId
  boundDraft?: boolean; line?: unknown
}

// Only an accepted job may resume. A fresh tab can lose its session copy, but
// must still present the exact reference and own the live job on this device.
export function matchesCartoonReturn(ref: unknown, actor: Actor, job: PendingCartoon) {
  if (!actor || job.ownerId !== actor || !validFilmDraftId(ref) || job.draftRef !== ref || !job.generationId) return false
  const draft = readCartoonReturn(ref, actor)
  if (draft) {
    if (draft.deliveredVideo !== undefined || draft.character !== job.character) return false
    if (draft.activeGeneration !== undefined) return draft.activeGeneration === job.generationId
    return !job.boundDraft && Boolean(job.line) // older in-flight sequels
  }
  try {
    // Do not override an expired or unreadable draft.
    return job.boundDraft === true && sessionStorage.getItem(storageKey(ref, actor)) === null
  } catch { return false }
}

// Replace the in-flight marker, never a different draft. Null means that the
// order finished without a usable ID: offer the Library, never another order.
export function markCartoonDelivered(actor: Actor, job: PendingCartoon & {
  language: KidsCartoonLanguage; duration: KidsCartoonDuration; captionChoice?: boolean
}, video: unknown) {
  const ref = job.draftRef
  if (!actor || !job.boundDraft || !ref || !matchesCartoonReturn(ref, actor, job)) return false
  const draft = readCartoonReturn(ref, actor)
  return saveCartoonReturn(ref, actor, {
    character: job.character, language: job.language, duration: job.duration,
    captions: job.captionChoice ?? true, idea: draft?.idea ?? '', ideaId: draft?.ideaId ?? null,
    series: draft?.series, caption: draft?.caption ?? '', script: '', stage: 'idle',
    deliveredVideo: validFilmDraftId(video) ? video : null,
  })
}
