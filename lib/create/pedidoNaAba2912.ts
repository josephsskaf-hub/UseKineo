import { validFilmDraftId, type GuestFilmDraft } from './publicEditor'
import { editorForDraft, peekFilmDraft } from './libraryFilmDraft'
import type { EdicaoDeCena } from '@/lib/growth/planoDoFilme'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import type { FilmVoiceMode } from '@/lib/cinematic/filmVoice2511'
import type { NarrationLanguage } from '@/lib/textLanguage'

// Only bounded routing hints reach the Studio server, which still decides
// eligibility for preview and the shorter free film. Never send the script,
// camera direction, account or photo references with these hints.
const hints = ['engine', 'duration', 'look', 'look_source', 'voice_mode', 'script_mode', 'series_parent', 'series', 'continuation_source']
export const routingKey = (id: string) => 'kineo_route_' + id
const key = (id: string) => 'kineo:film-request:' + id

type FilmReview = {
  kind: 'review'
  script: string
  idea: string
  source: { ideia: string; roteiro: string; segundos?: number; pronta?: boolean; inteira?: string; fora?: string; look?: FilmLook } | null
  edits: EdicaoDeCena[] | null
  open: number | null
  origin: { language: string; visuals: string[] } | null
  translation: { source: string; language: string; cues: string[] | null } | null
}
type FilmIdeas = { video: string; list: { title: string; prompt: string; angle: string }[] }
export type FilmReturn = {
  duration: 15 | 30 | 35 | 45 | 60 | 90
  engine: string
  language: NarrationLanguage
  voice: FilmVoiceMode
  look?: FilmLook
  scriptMode: 'ai' | 'verbatim'
  reducedFrom?: string | null
} & (FilmReview | { kind: 'submitted'; generation: string; started: number; topic: string; title?: string; ideas?: FilmIdeas })

type RequestPreview = { script: string; scenes: { label: string; text: string; image: string }[]; idea: string; language: string; previewId?: string }
export function saveRequestPreview(owner: string, id: string, preview: RequestPreview | null) {
  saveRequest(owner, id, { preview })
}

export function saveFilmReturn(owner: string, id: string, resume: FilmReturn) {
  if (resume.kind === 'submitted') {
    // A completed film can outlive its editable draft. Keep only its pointer
    // and playback settings for the lifetime of this tab.
    try {
      const { generation, started, duration, engine, language, voice, look, scriptMode } = resume
      window.sessionStorage.setItem('kineo:submitted:' + id, JSON.stringify({
        id, owner, kind: 'submitted', generation, started, duration, engine, language, voice, look, scriptMode,
      }))
    } catch { /* The full receipt below is also usable. */ }
  }
  saveRequest(owner, id, { resume })
}

export function saveFilmIdeas(owner: string, id: string, generation: string, ideas: FilmIdeas) {
  const resume = readFilmRequest(owner, id)?.resume
  if (resume?.kind === 'submitted' && resume.generation === generation && ideas.list.length) {
    saveRequest(owner, id, { resume: { ...resume, ideas } })
  }
}

export function submittedRequest(owner: string, id: string) {
  try {
    if (!validFilmDraftId(id)) return
    const item = JSON.parse(window.sessionStorage.getItem('kineo:submitted:' + id) ?? 'null')
    if (item?.owner !== owner || item.id !== id || item.kind !== 'submitted') return
    return filmReturn({ ...item, topic: '' })
  } catch { return }
}

function saveRequest(owner: string, id: string, update: { resume: FilmReturn } | { preview: RequestPreview | null }) {
  try {
    const storage = window.sessionStorage
    const saved = JSON.parse(storage.getItem(key(id)) ?? 'null')
    if (!saved || !peekFilmDraft(owner, id)) return
    storage.setItem(key(id), JSON.stringify({ ...saved, owner, id, ...update }))
  } catch { /* The request can still proceed without session storage. */ }
}

function filmReturn(value: FilmReturn | undefined): FilmReturn | undefined {
  if (!value || ![15, 30, 35, 45, 60, 90].includes(value.duration) || typeof value.engine !== 'string') return
  if (value.kind === 'submitted' && /^[\w-]{8,100}$/.test(value.generation) && Number.isFinite(value.started) &&
      typeof value.topic === 'string' && (!value.title || typeof value.title === 'string')) {
    const ideas = value.ideas
    if (ideas && (!Array.isArray(ideas.list) || ideas.list.length > 3 || !ideas.list.every(i =>
      typeof i?.title === 'string' && typeof i.prompt === 'string' && typeof i.angle === 'string'))) {
      return { ...value, ideas: undefined }
    }
    return value
  }
  if (value.kind === 'review' && typeof value.script === 'string' && value.script.trim() && typeof value.idea === 'string' &&
      (!value.edits || (Array.isArray(value.edits) && Array.isArray(value.origin?.visuals) &&
        value.edits.every(e => typeof e?.texto === 'string' && typeof e.visual === 'string')))) return value
}

export function routingOptions(value?: string) {
  try {
    const q = new URLSearchParams(decodeURIComponent(value ?? ''))
    const options: Record<string, string> = {}
    for (const k of [...hints, 'chars']) {
      const v = q.get(k)
      if (v && /^[a-zA-Z0-9_-]{1,64}$/.test(v)) options[k] = v
    }
    return options.engine && options.duration ? options : null
  } catch { return null }
}

export function sendFilmRequest(owner: string, draft: GuestFilmDraft, destination: string) {
  try {
    const edit = editorForDraft(owner, draft)
    if (!edit) return null
    const id = edit.split('checkout_return=')[1]
    const request = new URLSearchParams(destination.split('?')[1])
    const text = request.get('prompt')
    if (!text?.trim()) return null
    const routing = new URLSearchParams({ chars: String(text.trim().length) })
    for (const k of hints) {
      const v = request.get(k)
      if (v) routing.set(k, v)
    }
    // The full request stays in this tab. Remove abandoned copies when the draft expires.
    const storage = window.sessionStorage
    for (const k of Object.keys(storage)) {
      if (!k.startsWith(key(''))) continue
      try {
        if (Date.now() - JSON.parse(storage.getItem(k)!).at >= 45 * 60_000) storage.removeItem(k)
      } catch { storage.removeItem(k) }
    }
    const raw = JSON.stringify({ query: request.toString(), at: Date.now() })
    storage.setItem(key(id), raw)
    if (storage.getItem(key(id)) !== raw) return null
    document.cookie = routingKey(id) + '=' + encodeURIComponent(routing.toString()) +
      '; Max-Age=180; Path=/studio; SameSite=Lax; Secure'
    return '/studio/create?studio=1&autoanalyze=1&pedido=' + id
  } catch { return null }
}

export function readFilmRequest(owner: string, id: string) {
  try {
    if (!validFilmDraftId(id)) return null
    const draft = peekFilmDraft(owner, id)
    if (!draft) return null
    const stored = JSON.parse(window.sessionStorage.getItem(key(id)) ?? 'null')
    if (typeof stored?.query !== 'string') return null
    const query = new URLSearchParams(stored.query)
    const own = stored.owner === owner && stored.id === id
    const resume = own ? filmReturn(stored.resume) : undefined
    const preview: RequestPreview | undefined = own && typeof stored.preview?.script === 'string' &&
      typeof stored.preview.idea === 'string' && Array.isArray(stored.preview.scenes) ? stored.preview : undefined
    return query.get('prompt')?.trim() ? { query, draft, resume, preview } : null
  } catch { return null }
}
