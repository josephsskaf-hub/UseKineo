import { validFilmDraftId, type GuestFilmDraft } from './publicEditor'
import { editorForDraft, peekFilmDraft, forgetCheckoutDraft, leaveFilmForLibrary, updateCheckoutVoice } from './libraryFilmDraft'
import { vincularPedidoDaAba, narradorNaAba } from './ideiaDaAba2512'
import type { EdicaoDeCena } from '@/lib/growth/planoDoFilme'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import type { FilmVoiceMode } from '@/lib/cinematic/filmVoice2511'
import type { NarrationLanguage } from '@/lib/textLanguage'

// Only bounded routing hints reach the Studio server, which still decides
// eligibility for preview and the shorter free film. Never send the script,
// camera direction, account or photo references with these hints.
const hints = ['engine', 'duration', 'look', 'look_source', 'look_changed', 'voice_mode', 'script_mode', 'series_parent', 'series', 'continuation_source']
export const routingKey = (id: string) => 'kineo_route_' + id
const key = (id: string) => 'kineo:film-request:' + id

type FilmReview = {
  kind: 'review'
  script: string
  idea: string
  source: { ideia: string; roteiro: string; segundos?: number; pronta?: boolean; palavras3012?: boolean; postagem?: string; inteira?: string; fora?: string; look?: FilmLook } | null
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
  look_changed?: boolean
  scriptMode: 'ai' | 'verbatim'
  reducedFrom?: string | null
} & (FilmReview | { kind: 'submitted'; generation: string; started: number; topic: string; title?: string; excerpt?: string; ideas?: FilmIdeas })

type RequestPreview = { script: string; scenes: { label: string; text: string; image: string }[]; idea: string; language: string; previewId?: string }
export function saveRequestPreview(owner: string, id: string, preview: RequestPreview | null) {
  saveRequest(owner, id, { preview })
}

const pointer = (id: string) => 'kineo:submitted:' + id
const day = 24 * 60 * 60_000

export function forgetFilmOrder(owner: string, id: string) {
  forgetCheckoutDraft(owner, id)
  try {
    const storage = window.sessionStorage
    for (const name of [pointer(id), key(id)]) {
      if (JSON.parse(storage.getItem(name) ?? 'null')?.owner === owner) storage.removeItem(name)
    }
  } catch { /* optional tab storage */ }
}

function dialogueForReview(review: FilmReturn, draft?: GuestFilmDraft): GuestFilmDraft['dialogue'] {
  if (review.voice !== 'characters') return null
  const { duration, engine, language, look } = review
  return draft?.dialogue ?? { duration, engine, language, look, look_changed: review.look_changed, aspect: '9:16' }
}

export function saveFilmReturn(owner: string, id: string, resume: FilmReturn) {
  if (!owner || !validFilmDraftId(id)) return
  if (resume.kind === 'review') {
    try {
      const storage = window.sessionStorage
      const previous = JSON.parse(storage.getItem(pointer(id)) ?? 'null')
      if (previous?.owner === owner) storage.removeItem(pointer(id))
      const saved = JSON.parse(storage.getItem(key(id)) ?? 'null')
      if (!saved || !peekFilmDraft(owner, id)) {
        // A new edit can start after the original checkout draft has expired.
        if ((saved && saved.owner !== owner) || storage.getItem(pointer(id)) || !resume.idea.trim() ||
            new URLSearchParams(window.location.search).get('pedido') !== id) return
        if (saved?.narratorChosen === true) resume = { ...resume, voice: 'narrator' }
        if (!leaveFilmForLibrary(owner, { text: resume.idea, duration: resume.duration, engine: resume.engine,
          language: resume.language, look: resume.look, look_changed: resume.look_changed, aspect: '9:16', verbatim: resume.scriptMode === 'verbatim', dialogue: dialogueForReview(resume) }, id)) return
        const query = new URLSearchParams({ studio: '1', prompt: resume.idea, voice_mode: resume.voice }).toString()
        storage.setItem(key(id), JSON.stringify({ owner, id, at: Date.now(), query, resume, narratorChosen: saved?.narratorChosen }))
        return
      }
    } catch { return }
  } else {
    // A completed film can outlive its editable draft. Keep only its pointer
    // and playback settings in this tab for up to a day.
    try {
      const { generation, started, duration, engine, language, voice, look, scriptMode } = resume
      window.sessionStorage.setItem(pointer(id), JSON.stringify({
        id, owner, kind: 'submitted', generation, started, duration, engine, language, voice, look, scriptMode, look_changed: resume.look_changed, reducedFrom: resume.reducedFrom,
      }))
    } catch { /* The full receipt below is also usable. */ }
  }
  saveRequest(owner, id, { resume })
}

// Só o recibo completo da aba pode guardar o trecho. O ponteiro duradouro continua sem texto.
export function saveFilmExcerpt(owner: string, id: string, generation: string, excerpt: string) {
  const resume = readFilmRequest(owner, id)?.resume
  if (resume?.kind === 'submitted' && resume.generation === generation && resume.excerpt !== excerpt) {
    saveRequest(owner, id, { resume: { ...resume, excerpt } })
  }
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
    const item = JSON.parse(window.sessionStorage.getItem(pointer(id)) ?? 'null')
    if (item?.owner !== owner || item.id !== id || item.kind !== 'submitted') return
    if (!Number.isFinite(item.started) || Date.now() - item.started > day) {
      window.sessionStorage.removeItem(pointer(id))
      return
    }
    return filmReturn({ ...item, topic: '' })
  } catch { return }
}

function saveRequest(owner: string, id: string, update: { resume: FilmReturn } | { preview: RequestPreview | null }) {
  try {
    const storage = window.sessionStorage
    const saved = JSON.parse(storage.getItem(key(id)) ?? 'null')
    const draft = peekFilmDraft(owner, id)
    if (!saved || !draft) return
    if ('resume' in update && update.resume.kind === 'review') {
      // Uma gravação atrasada da revisão não desfaz o clique no aviso deste pedido.
      const review = saved.narratorChosen === true ? { ...update.resume, voice: 'narrator' as const } : update.resume
      update = { resume: review }
      const q = new URLSearchParams(saved.query)
      q.set('voice_mode', review.voice)
      saved.query = q.toString()
      const dialogue = dialogueForReview(review, draft)
      if (Boolean(dialogue) !== Boolean(draft.dialogue) || (review.look &&
          (draft.look !== review.look || draft.look_changed !== review.look_changed))) updateCheckoutVoice(owner, id, dialogue, review)
    }
    storage.setItem(key(id), JSON.stringify({ ...saved, owner, id, ...update }))
  } catch { /* The request can still proceed without session storage. */ }
}

export function filmReturn(value: FilmReturn | undefined): FilmReturn | undefined {
  if (!value || ![15, 30, 35, 45, 60, 90].includes(value.duration) || typeof value.engine !== 'string') return
  if (value.kind === 'submitted' && /^[\w-]{8,100}$/.test(value.generation) && Number.isFinite(value.started) &&
      typeof value.topic === 'string' && (!value.title || typeof value.title === 'string')) {
    if (value.excerpt !== undefined && (typeof value.excerpt !== 'string' || value.excerpt.length > 120)) value = { ...value, excerpt: undefined }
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
    const storage = window.sessionStorage
    for (const k of Object.keys(storage)) {
      const submitted = k.startsWith(pointer(''))
      if (!submitted && !k.startsWith(key(''))) continue
      try {
        const item = JSON.parse(storage.getItem(k)!)
        const time = submitted ? item.started : item.at
        if (!Number.isFinite(time) || (submitted ? Date.now() - time > day : Date.now() - time >= 45 * 60_000)) storage.removeItem(k)
      } catch { storage.removeItem(k) }
    }
    const edit = editorForDraft(owner, draft)
    if (!edit) return null
    const id = edit.split('checkout_return=')[1]
    const request = new URLSearchParams(destination.split('?')[1])
    if (request.has('look') && draft.look_changed !== undefined) request.set('look_changed', draft.look_changed ? '1' : '0')
    const text = request.get('prompt')
    if (!text?.trim()) return null
    const routing = new URLSearchParams({ chars: String(text.trim().length) })
    for (const k of hints) {
      const v = request.get(k)
      if (v) routing.set(k, v)
    }
    const raw = JSON.stringify({ owner, id, query: request.toString(), at: Date.now() })
    storage.setItem(key(id), raw)
    if (storage.getItem(key(id)) !== raw) return null
    document.cookie = routingKey(id) + '=' + encodeURIComponent(routing.toString()) +
      '; Max-Age=180; Path=/studio; SameSite=Lax; Secure'
    if (window.location?.pathname === '/create/film') vincularPedidoDaAba(owner, draft.text, id)
    return '/studio/create?studio=1&autoanalyze=1&pedido=' + id
  } catch { return null }
}

// A escolha no aviso ocorre depois da criação do pedido. Preserve o prazo e confira o dono.
export function rememberNarrator(owner: string, id: string | null) {
  if (!id) return
  const request = readFilmRequest(owner, id)
  if (!request) return
  try {
    const storage = window.sessionStorage
    const stored = JSON.parse(storage.getItem(key(id))!)
    request.query.set('voice_mode', 'narrator')
    const resume = request.resume?.kind === 'review' ? { ...request.resume, voice: 'narrator' } : request.resume
    storage.setItem(key(id), JSON.stringify({ ...stored, query: request.query.toString(), narratorChosen: true, resume }))
    updateCheckoutVoice(owner, id, null)
    narradorNaAba(owner, id)
  } catch { /* A voz escolhida continua valendo nesta tela. */ }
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
    if (!query.get('prompt')?.trim()) return null
    // Uma escolha feita na revisão prevalece sobre o cartão inicial da aba.
    const escolha = resume?.look ? resume : draft
    if (escolha.look) {
      query.set('look', escolha.look)
      query.set('look_changed', escolha.look_changed !== false ? '1' : '0')
    } else if (query.has('look') && !query.has('look_changed')) query.set('look_changed', '1')
    // O recibo de um filme enviado descreve o que foi enviado. Uma revisão ainda é editável.
    if (resume?.kind === 'review') {
      const review = stored.narratorChosen === true ? { ...resume, voice: 'narrator' as const } : resume
      query.set('voice_mode', review.voice)
      return { query, draft: { ...draft, dialogue: dialogueForReview(review, draft) }, resume: review, preview }
    }
    if (stored.narratorChosen === true && !resume) {
      query.set('voice_mode', 'narrator')
      return { query, draft: { ...draft, dialogue: null }, resume, preview }
    }
    return { query, draft, resume, preview }
  } catch { return null }
}
