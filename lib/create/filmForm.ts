// HTML-only fallback. Share the submitted text with the server component for
// this request only. Never set a cookie, reflect the header or redirect with it.
export const filmFormHeader = 'x-kineo-film-form'

export async function readFilmForm(request: Request) {
  try {
    const origin = request.headers.get('origin')
    if (!origin || new URL(origin).host !== request.headers.get('host')) return null
    if (Number(request.headers.get('content-length')) > 65536) return null
    const data = await request.clone().formData()
    const prompt = data.get('prompt') ?? data.get('ideia') ?? data.get('script')
    if (typeof prompt !== 'string' || !prompt.trim()) return null
    const known: Record<string, string> = { prompt: prompt.replace(/\r\n/g, '\n') }
    if (data.has('script')) known.script_mode = 'verbatim'
    for (const key of ['script_mode', 'duration', 'language', 'look', 'intent_campaign']) {
      const value = data.get(key) ?? (key === 'duration' ? data.get('durationSec') : null)
      if (typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value)) known[key] = value
    }
    const bytes = new TextEncoder().encode(JSON.stringify(known))
    // The internal transport is a header. Keep the user's text visible and
    // copyable if it cannot safely fit, including long multibyte scripts.
    if (bytes.length > 6000) return new Response(
      'Your text is too long to open without JavaScript. Copy it below, then shorten it or enable JavaScript.\n\n' + known.prompt,
      { status: 413, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } },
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