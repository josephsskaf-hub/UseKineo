import { homeFilmDraftFromPath, validFilmDraftId } from './homeFilmSignupReceipt'
export { validFilmDraftId } from './homeFilmSignupReceipt'
import { publicEditorSignup } from '@/lib/analytics'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import { duracoesDoMotor } from './motorOpcional'
import { motorDaCaixa } from '@/lib/growth/studioSimples'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { NARRATION_LANGUAGES } from '@/lib/textLanguage'

export { PUBLIC_CREATE_EDITORS } from './publicEditorRelease'

const durations = [15, 35, 60, 90]
const aspects = ['9:16', '16:9', '1:1', '4:5']
const languageAllowed = (value: unknown) => value === 'auto' || NARRATION_LANGUAGES.some(item => item.code === value)
type Query = Record<string, string | string[] | undefined>
export function filmEntry(query: Query, visitor: boolean, confirmedCountry: boolean) {
  const verbatim = query.script_mode === 'verbatim'
  const idea = query.ideia ?? query.prompt
  const requested = typeof query.duration === 'string' && /^\d{1,3}$/.test(query.duration) && Number(query.duration) > 0 ? Number(query.duration) : undefined
  const supported = duracoesDoMotor(motorDaCaixa(query.engine))
  const duration = requested ? supported.find(d => d >= requested) ?? supported[supported.length - 1] : undefined
  const adjustment = requested && requested !== duration ? `Requested ${requested} s. This engine offers ${duration} s for this film.` : ''
  const look: FilmLook | undefined = query.look === 'photoreal' || query.look === 'anime' || query.look === 'animated3d' ? query.look : undefined
  const draftId = query.volta === '1' && validFilmDraftId(query.draft) ? query.draft : undefined
  return {
    visitor, confirmedCountry, draftId, duration, verbatim, look, adjustment,
    text: typeof idea === 'string' && idea.length <= analyzePromptMaxChars(verbatim ? 'verbatim' : 'ai') ? idea : '',
    language: typeof query.language === 'string' && languageAllowed(query.language) ? query.language : 'auto',
    aspect: typeof query.aspect === 'string' && aspects.includes(query.aspect) ? query.aspect : '9:16',
    resumed: Boolean(draftId || duration),
  }
}
export type FilmEntry = ReturnType<typeof filmEntry> & { homeDraftCallbackOwner?: string }
export type GuestFilmDraft = {
  homeHandoff?: true; camera?: string; text: string; duration: number; language: string; aspect: string; verbatim: boolean; engine: string; look?: FilmLook
  dialogue: null | { duration: number; language: string; aspect: string; engine: string; look?: FilmLook }
}
const prefix = 'kineo:guest-film:'
const passwordOriginPrefix = 'kineo:home-film-login:'
const passwordOriginKey = (id: string) => passwordOriginPrefix + id
export function filmSignup(draft: GuestFilmDraft, fromHome = false): string {
  return publicEditorSignup('/create/film', saveGuestFilmDraft(draft, localStorage, fromHome))
}

export function saveGuestFilmDraft(draft: GuestFilmDraft, storage: Storage, fromHome = false): URLSearchParams {
  const id = crypto.randomUUID()
  const at = Date.now()
  const value = JSON.stringify({ draft, at, ...(fromHome ? { home: true } : {}) })
  for (const key of Object.keys(storage)) {
    if (!key.startsWith(prefix)) continue
    try { if (Date.now() - JSON.parse(storage.getItem(key)!).at >= 2 * 3600_000) storage.removeItem(key) } catch { storage.removeItem(key) }
  }
  storage.setItem(prefix + id, value)
  if (storage.getItem(prefix + id) !== value) throw new Error('Draft unavailable')
  if (fromHome) {
    try {
      for (const key of Object.keys(sessionStorage)) {
        if (key.startsWith(passwordOriginPrefix) && at - Number(sessionStorage.getItem(key)) >= 2 * 3600_000) sessionStorage.removeItem(key)
      }
      sessionStorage.setItem(passwordOriginKey(id), String(at))
    } catch { /* Other signup methods can still resume. */ }
  }
  return new URLSearchParams({ draft: id, volta: '1' })
}
function bindHomeFilmDraftOwner(path: string, owner: string, fromPassword: boolean) {
  const id = homeFilmDraftFromPath(path)
  if (!id) return
  try {
    const key = prefix + id
    const raw = localStorage.getItem(key)
    if (!raw) return
    const pending = JSON.parse(raw)
    if (pending.home === true && !pending.homeOwner &&
      (!fromPassword || sessionStorage.getItem(passwordOriginKey(id)) === String(pending.at))) {
      localStorage.setItem(key, JSON.stringify({ ...pending, homeOwner: owner }))
    }
  } catch { /* Draft storage must not block authentication. */ }
}

export function bindHomeFilmEmailSignup(path: string, owner: string) {
  bindHomeFilmDraftOwner(path, owner, false)
}

export function bindHomeFilmPasswordLogin(path: string, owner: string) {
  bindHomeFilmDraftOwner(path, owner, true)
}

export function validEditorFilmDraft(draft: GuestFilmDraft | null): draft is GuestFilmDraft {
  const settingsValid = (s: GuestFilmDraft | NonNullable<GuestFilmDraft['dialogue']>) =>
    s && durations.includes(s.duration) && languageAllowed(s.language) && aspects.includes(s.aspect)
  return Boolean(draft && settingsValid(draft) && typeof draft.engine === 'string' && typeof draft.verbatim === 'boolean' &&
    typeof draft.text === 'string' && draft.text.length <= analyzePromptMaxChars(draft.verbatim ? 'verbatim' : 'ai') &&
    (draft.dialogue === null || (settingsValid(draft.dialogue) && draft.duration === 15 && draft.language === 'en' && draft.aspect === '9:16')))
}

export function restoreFilm(id: string, authenticated = false, owner?: string | null, callbackOwner?: string): GuestFilmDraft | null {
  try {
    if (!validFilmDraftId(id)) return null
    const key = prefix + id
    const raw = localStorage.getItem(key) ?? sessionStorage.getItem(key)
    const { draft, at, home, homeOwner } = JSON.parse(raw ?? 'null')
    if (home && (!authenticated || !owner || (homeOwner ?? callbackOwner) !== owner)) return null
    if (typeof at !== 'number' || at > Date.now() || Date.now() - at > 2 * 3600_000) return null
    if (!validEditorFilmDraft(draft)) return null
    if (authenticated && raw) {
      sessionStorage.setItem(key, home ? JSON.stringify({ draft, at, home, homeOwner: owner }) : raw)
      localStorage.removeItem(key)
      if (home) sessionStorage.removeItem(passwordOriginKey(id))
    }
    return home ? { ...draft, homeHandoff: true } : draft
  } catch { return null }
}
