import { validFilmDraftId } from '@/lib/create/publicEditor'
import type { KidsCartoonDuration, KidsCartoonLanguage, KidsCharacterId, KidsIdeaId } from './kidsCartoon'

export type CartoonReturnDraft = {
  series?: string
  idea: string; ideaId: KidsIdeaId | null; character: KidsCharacterId
  language: KidsCartoonLanguage; duration: KidsCartoonDuration; captions: boolean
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
    sessionStorage.setItem(storageKey(ref, actor), JSON.stringify({ expires: now + lifetime, draft }))
    return true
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
