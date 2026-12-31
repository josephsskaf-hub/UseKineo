// The existing compose claim owns the check. Send a clean result on its
// response stream only if it beats submission. Never wait for the verdict.
export const limit3112 = 8_000
type Verdict = { veredito: string; ms: number; usd: number }

export function earlyCheck3112(check: (remaining: () => number) => Promise<Verdict>, publish: (verdict: Verdict) => void) {
  const end = Date.now() + limit3112
  const remaining = () => Math.max(0, end - Date.now())
  let active = true
  const timer = setTimeout(() => { active = false }, limit3112)
  void check(remaining).then(v => {
    if (active && remaining() > 0 && v.veredito === 'limpo' && v.ms >= 0 && v.ms < limit3112) publish(v)
  }).catch(() => {}).finally(() => clearTimeout(timer))
}

export async function stream3112(compose: (send: (url: string) => void) => Promise<Response>) {
  let send!: (url: string) => void
  const approved = new Promise<string>(resolve => { send = resolve })
  const final = compose(send)
  const first = await Promise.race([approved, final])
  if (typeof first !== 'string') return first
  const encoder = new TextEncoder()
  return new Response(new ReadableStream({
    async start(controller) {
      controller.enqueue(encoder.encode(JSON.stringify({ checkedClip: first }) + '\n'))
      try {
        const response = await final
        controller.enqueue(encoder.encode(JSON.stringify({ status: response.status, body: await response.text() })))
        controller.close()
      } catch (error) { controller.error(error) }
    },
  }), { headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'private, no-store' } })
}

export function isNdjson3112(type?: string | null) {
  return type?.split(';', 1)[0].trim().toLowerCase() === 'application/x-ndjson'
}

export async function readCompose3112(response: Response, expected: string, show: (url: string) => void) {
  if (!response.body || !isNdjson3112(response.headers?.get('content-type'))) return response
  const reader = response.body.getReader(), decoder = new TextDecoder()
  let text = '', received = false
  for (;;) {
    const chunk = await reader.read()
    if (chunk.done) break
    text += decoder.decode(chunk.value, { stream: true })
    const cut = text.indexOf('\n')
    if (!received && cut >= 0) {
      const { checkedClip } = JSON.parse(text.slice(0, cut))
      if (checkedClip && checkedClip === expected) show(checkedClip)
      text = text.slice(cut + 1)
      received = true
    }
  }
  const final = JSON.parse(text + decoder.decode())
  return new Response(final.body, { status: final.status, headers: { 'Content-Type': 'application/json' } })
}
