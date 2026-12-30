import { validFilmDraftId, type GuestFilmDraft } from './publicEditor'
import { editorForDraft, peekFilmDraft } from './libraryFilmDraft'

// Only bounded routing hints reach the Studio server, which still decides
// eligibility for preview and the shorter free film. Never send the script,
// camera direction, account or photo references with these hints.
const hints = ['engine', 'duration', 'look', 'look_source', 'voice_mode', 'script_mode', 'series_parent', 'series', 'continuation_source']
export const routingKey = (id: string) => 'kineo_route_' + id
const key = (id: string) => 'kineo:film-request:' + id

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

// A escolha no aviso ocorre depois da criação do pedido. Preserve o prazo e confira o dono.
export function rememberNarrator(owner: string, id: string | null) {
  if (!id || !readFilmRequest(owner, id)) return
  try {
    const storage = window.sessionStorage
    const stored = JSON.parse(storage.getItem(key(id))!)
    storage.setItem(key(id), JSON.stringify({ ...stored, narratorChosen: true }))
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
    if (!query.get('prompt')?.trim()) return null
    if (stored.narratorChosen === true) {
      query.set('voice_mode', 'narrator')
      return { query, draft: { ...draft, dialogue: null } }
    }
    return { query, draft }
  } catch { return null }
}
