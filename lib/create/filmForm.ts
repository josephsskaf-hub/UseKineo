// HTML-only fallback. Share the submitted text with the server component for
// this request only. Never set a cookie, reflect the header or redirect with it.
export const filmFormHeader = 'x-kineo-film-form'

const maxBytes = 65536

function plain(text: string, status: number) {
  return new Response(text, { status, headers: {
    'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex',
  } })
}

// A chunked body may have no declared size. Enforce the same limit either way.
async function boundedForm(request: Request) {
  const type = request.headers.get('content-type')
  if (!type || type.length > 256 || !/^multipart\/form-data\s*;/i.test(type)) return null
  const size = Number(request.headers.get('content-length'))
  if (!Number.isSafeInteger(size) || size < 0 || size > maxBytes) return null
  const reader = request.body?.getReader()
  if (!reader) return null
  const buffer = new Uint8Array(maxBytes)
  let length = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      // The framework owns the body. Release the lock without cancelling a
      // multipart producer that may still be enqueuing its final boundary.
      if (length + value.length > maxBytes) return null
      buffer.set(value, length)
      length += value.length
    }
  } finally { reader.releaseLock() }
  return new Response(buffer.subarray(0, length), { headers: { 'content-type': type } }).formData()
}

// Next 14.2.5 classifies any multipart POST as a potential Server Action.
// Once parsed, only the private header supplies input to this dynamic page.
export async function acceptFilmPost(request: Request) {
  const invalid = () => plain('Open /create/film and submit your text again.', 400)
  if (request.headers.has('next-action') || new URL(request.url).search) return invalid()
  const value = await readFilmForm(request)
  if (!value) return invalid()
  if (typeof value !== 'string') return value
  request.headers.set('content-type', 'application/octet-stream')
  request.headers.set(filmFormHeader, value)
  return null
}

export async function readFilmForm(request: Request) {
  try {
    const origin = request.headers.get('origin')
    if (origin && origin !== 'null' && new URL(origin).host !== request.headers.get('host')) return null
    const data = await boundedForm(request)
    if (!data) return null
    let fields = 0
    for (const [key, value] of data) {
      if (++fields > 32 || key.startsWith('$ACTION_') || typeof value !== 'string') return null
    }
    const prompt = data.get('prompt') ?? data.get('ideia') ?? data.get('script')
    if (typeof prompt !== 'string' || !prompt.trim()) return null
    const campaign = data.get('intent_campaign')
    if (typeof campaign === 'string' && campaign.startsWith('conv3012_') && prompt.trim().length < 3) return null
    const known: Record<string, string> = { prompt: prompt.replace(/\r\n/g, '\n') }
    // Some webviews omit Origin. Never attach such a request to an account.
    if (!origin || origin === 'null') return plain(known.prompt, 200)
    if (data.has('script')) known.script_mode = 'verbatim'
    const aspect = data.get('aspect'), engine = data.get('engine')
    if (typeof aspect === 'string' && ['9:16', '16:9', '1:1', '4:5'].includes(aspect) && data.getAll('aspect').length === 1) known.aspect = aspect
    if ((engine === 'seedance' || engine === 'hollywood') && data.getAll('engine').length === 1) known.engine = engine
    for (const key of ['script_mode', 'duration', 'language', 'look', 'look_changed', 'intent_campaign', 'utm_source']) {
      const value = data.get(key) ?? (key === 'duration' ? data.get('durationSec') : null)
      if (typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value)) known[key] = value
    }
    const bytes = new TextEncoder().encode(JSON.stringify(known))
    // The internal transport is a header. Keep the user's text visible and
    // copyable if it cannot safely fit, including long multibyte scripts.
    if (bytes.length > 6000) return plain(
      'Your text is too long to open without JavaScript. Copy it below, then shorten it or enable JavaScript.\n\n' + known.prompt, 413,
    )
    return btoa(String.fromCharCode(...bytes))
  } catch { return null }
}

export function postedFilm(requestHeaders: Pick<Headers, 'get'>): Record<string, string> | null {
  try {
    const raw = requestHeaders.get(filmFormHeader)
    if (!raw) return null
    const bytes = Uint8Array.from(atob(raw), c => c.charCodeAt(0))
    const value = JSON.parse(new TextDecoder().decode(bytes))
    return typeof value?.prompt === 'string' ? value : null
  } catch { return null }
}
