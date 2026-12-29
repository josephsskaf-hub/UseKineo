import { homeFilmDraftFromPath, validFilmDraftId } from './homeFilmSignupReceipt'
export { validFilmDraftId } from './homeFilmSignupReceipt'
import { publicEditorSignup } from '@/lib/analytics'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import { duracoesDoMotor } from './motorOpcional'
import { motorDaCaixa } from '@/lib/growth/studioSimples'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { NARRATION_LANGUAGES } from '@/lib/textLanguage'
import { duracaoSugeridaPeloLink, origemDoRascunho, type OrigemDoFilme } from './chegadaNaTelaNova2412'

export { PUBLIC_CREATE_EDITORS } from './publicEditorRelease'

const legacyDurations = [15, 35, 60, 90]
const aspects = ['9:16', '16:9', '1:1', '4:5']
const languageAllowed = (value: unknown) => value === 'auto' || NARRATION_LANGUAGES.some(item => item.code === value)
type Query = Record<string, string | string[] | undefined>
export function filmEntry(query: Query, visitor: boolean, confirmedCountry: boolean) {
  const verbatim = query.script_mode === 'verbatim'
  const idea = query.ideia ?? query.prompt
  const requested = typeof query.duration === 'string' && /^\d{1,3}$/.test(query.duration) && Number(query.duration) > 0 ? Number(query.duration) : undefined
  const supported = duracoesDoMotor(motorDaCaixa(query.engine), query.engine === 'hollywood' && requested === 30)
  const duration = requested ? supported.find(d => d >= requested) ?? supported[supported.length - 1] : undefined
  const adjustment = requested && requested !== duration ? `Requested ${requested} s. This engine offers ${duration} s for this film.` : ''
  const look: FilmLook | undefined = query.look === 'photoreal' || query.look === 'anime' || query.look === 'animated3d' ? query.look : undefined
  const returning = (query.resume === '1' && query.volta === undefined) || (query.volta === '1' && query.resume === undefined)
  const draftId = returning && validFilmDraftId(query.draft) ? query.draft : undefined
  return {
    visitor, confirmedCountry, draftId, duration, verbatim, look, adjustment,
    text: typeof idea === 'string' && idea.length <= analyzePromptMaxChars(verbatim ? 'verbatim' : 'ai') ? idea : '',
    language: typeof query.language === 'string' && languageAllowed(query.language) ? query.language : 'auto',
    aspect: typeof query.aspect === 'string' && aspects.includes(query.aspect) ? query.aspect : '9:16',
    resumed: Boolean(draftId || duration),
  }
}
export type FilmEntry = ReturnType<typeof filmEntry> & { episodioCasa?: string; naCriacao?: { aviso: string; recuperar?: import('react').ReactNode; falhou?: boolean; sugerida?: number; camera?: string; hd: boolean; lingua: boolean }; homeDraftCallbackOwner?: string; origem?: OrigemDoFilme; cartoonTalk?: boolean /* KINEO-DESENHO-FALA-PUBLICO-2412 — a chave vem do servidor: quem ainda não entrou também escolhe o desenho falado */ }
export type GuestFilmDraft = {
  episodioEditado?: true
  retomadaPaga?: true
  /** TELA-ANTIGA-SAI-2412 — de onde a pessoa veio, e a duração que o link sugeriu e ela não mudou. */
  origem?: OrigemDoFilme; sugerida?: number
  /** KINEO-LINGUA-DA-IDEIA-2612 — a língua foi tocada no seletor: inglês escolhido não vira a língua do texto */
  linguaEscolhida?: true
  /** SAIDA-DA-PAREDE-2712 — a imagem em 1080p que a pessoa escolheu volta com o rascunho */
  hd1080?: true
  homeHandoff?: true; camera?: string; text: string; duration: number; language: string; aspect: string; verbatim: boolean; engine: string; look?: FilmLook
  dialogue: null | { duration: number; language: string; aspect: string; engine: string; look?: FilmLook }
}
const prefix = 'kineo:guest-film:'
const passwordOriginPrefix = 'kineo:home-film-login:'
const passwordOriginKey = (id: string) => passwordOriginPrefix + id
export function filmSignup(draft: GuestFilmDraft, fromHome = false): string {
  return publicEditorSignup('/create/film', saveGuestFilmDraft(draft, localStorage, fromHome))
}

export function saveGuestFilmDraft(draft: GuestFilmDraft, storage: Storage, fromHome = false, tabOwner?: string | null): URLSearchParams {
  const id = crypto.randomUUID()
  const at = Date.now()
  const value = JSON.stringify({ draft, at, tabOwner, ...(fromHome ? { home: true } : {}) })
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
  return new URLSearchParams({ draft: id, resume: '1' })
}
/** Há um filme de visitante guardado neste navegador? Só a presença, nunca o texto. */
export function temFilmeDeVisitante(): boolean {
  const recente = (storage: Storage) => Object.keys(storage).some(key => {
    if (!key.startsWith(prefix)) return false
    const { at, homeOwner } = JSON.parse(storage.getItem(key) ?? '{}')
    return homeOwner == null && at <= Date.now() && Date.now() - at < 2 * 3600_000
  })
  try { if (recente(localStorage)) return true } catch { /* try this tab */ }
  try { return recente(sessionStorage) } catch { return false }
}

// Only the original guest tab can go back to its own pending home story.
// This does not claim the handoff or change the authenticated restore contract.
export function pendingHomeFilm(id: string): GuestFilmDraft | null {
  try {
    if (!validFilmDraftId(id)) return null
    const raw = localStorage.getItem(prefix + id)
    if (!raw) return null
    const { home, homeOwner, draft, at } = JSON.parse(raw)
    if (home !== true || homeOwner != null || typeof at !== 'number' || !Number.isFinite(at) ||
      at > Date.now() || Date.now() - at >= 2 * 3600_000 ||
      sessionStorage.getItem(passwordOriginKey(id)) !== String(at) || !validEditorFilmDraft(draft)) return null
    return { ...draft, homeHandoff:true }
  } catch { return null }
}

// On Back, use the same opaque draft id as the signup handoff. Never put text
// in history and never navigate to an arbitrary redirect supplied by a caller.
export function editorBackRef(signup:string, surface:'film'|'cartoon'|'image') {
  try {
    const dest = new URLSearchParams(signup.split('?')[1]).get('redirect')
    if (!dest?.startsWith('/create/'+surface+'?')) return null
    if (surface === 'film') return homeFilmDraftFromPath(dest) ?? null
    const query = new URLSearchParams(dest.split('?')[1])
    const ref = query.get('draft')
    const flags = surface === 'cartoon' ? [...query.getAll('resume'), ...query.getAll('volta')] : query.getAll('volta')
    return flags.length === 1 && flags[0] === '1' && query.getAll('draft').length === 1 && validFilmDraftId(ref) ? ref : null
  } catch { return null }
}

export function tagGuestEditor(surface:'film'|'cartoon'|'image',ref:string) {
  try {
    if (!validFilmDraftId(ref) || window.location.pathname !== '/create/'+surface) return
    const q = new URLSearchParams(window.location.search)
    // Keep attribution and settings, but not a stale public seed competing with the user's edit.
    for (const key of ['ideia','prompt','example','checkout_return']) q.delete(key)
    q.set('draft',ref)
    if (surface !== 'image') q.delete('volta')
    q.set(surface === 'image' ? 'volta' : 'resume','1')
    window.history.replaceState(window.history.state, '', window.location.pathname+'?'+q)
  } catch { /* Storage handoff remains available if history is disabled. */ }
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
    s && (legacyDurations.includes(s.duration) || ((s.duration === 30 || s.duration === 45) && duracoesDoMotor(s.engine, s.engine === 'hollywood').includes(s.duration))) && languageAllowed(s.language) && aspects.includes(s.aspect)
  return Boolean(draft && settingsValid(draft) && typeof draft.engine === 'string' && typeof draft.verbatim === 'boolean' &&
    typeof draft.text === 'string' && draft.text.length <= analyzePromptMaxChars(draft.verbatim ? 'verbatim' : 'ai') &&
    (draft.dialogue === null || (settingsValid(draft.dialogue) && draft.duration === 15 && draft.language === 'en' && draft.aspect === '9:16')))
}

export function restoreFilm(id: string, authenticated = false, owner?: string | null, callbackOwner?: string): GuestFilmDraft | null {
  try {
    if (!validFilmDraftId(id)) return null
    const key = prefix + id
    // Landing pages save directly to this tab. Access to persistent storage
    // can fail independently, and a tab-only draft needs no migration.
    let persisted: string | null = null
    try { persisted = localStorage.getItem(key) } catch { /* try this tab */ }
    const raw = persisted ?? sessionStorage.getItem(key)
    if (!raw) return null
    const { draft, at, home, homeOwner, tabOwner } = JSON.parse(raw)
    if (tabOwner !== undefined && tabOwner !== (authenticated ? owner : null)) return null
    if (home && (!authenticated || !owner || (homeOwner ?? (persisted ? callbackOwner : undefined)) !== owner)) return null
    if (typeof at !== 'number' || at > Date.now() || Date.now() - at > 2 * 3600_000) return null
    if (!validEditorFilmDraft(draft)) return null
    if (authenticated && persisted !== null) {
      sessionStorage.setItem(key, home ? JSON.stringify({ draft, at, home, homeOwner: owner }) : raw)
      localStorage.removeItem(key)
      if (home) sessionStorage.removeItem(passwordOriginKey(id))
    }
    const { origem: guardada, sugerida, ...resto } = draft
    const origem = origemDoRascunho(guardada)
    const limpo: GuestFilmDraft = { ...resto, ...(origem ? { origem } : {}), ...(typeof sugerida === 'number' && [...legacyDurations, 30, 45].includes(sugerida) && duracaoSugeridaPeloLink(origem, sugerida) ? { sugerida } : {}) }
    return home ? { ...limpo, homeHandoff: true } : limpo
  } catch { return null }
}
