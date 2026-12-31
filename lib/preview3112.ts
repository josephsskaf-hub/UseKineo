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

export type SendPreview3112 = (url: string, watermark: boolean, width: number, y: string) => void
export async function stream3112(compose: (send: SendPreview3112, withdraw: () => void) => Promise<Response>) {
  let send!: SendPreview3112
  const approved = new Promise<string>(resolve => {
    send = (checkedClip, watermark, width, y) => resolve(JSON.stringify({ checkedClip, watermark: watermark !== false, width, y }))
  })
  let withdrawn = false
  let notify: (() => void) | undefined
  const final = compose(send, () => {
    withdrawn = true
    notify?.()
  })
  const first = await Promise.race([approved, final])
  if (typeof first !== 'string') return first
  if (withdrawn) return final
  const encoder = new TextEncoder()
  return new Response(new ReadableStream({
    async start(controller) {
      controller.enqueue(encoder.encode(first + '\n'))
      try {
        notify = () => {
          try { controller.enqueue(encoder.encode('{"withdraw":true}\n')) } catch { /* disconnected */ }
        }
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

export async function readCompose3112(response: Response, expected: string, show: SendPreview3112, withdraw?: () => void) {
  if (!response.body || !isNdjson3112(response.headers?.get('content-type'))) return response
  const reader = response.body.getReader(), decoder = new TextDecoder()
  let text = '', received = false, withdrawn = false
  let pending: (() => void) | undefined
  function remove() {
    if (!withdrawn) withdraw?.()
    withdrawn = true
  }
  for (;;) {
    const chunk = await reader.read()
    if (chunk.done) break
    text += decoder.decode(chunk.value, { stream: true })
    while (text.includes('\n')) {
      const cut = text.indexOf('\n')
      const { checkedClip, watermark, width, y, withdraw: stop } = JSON.parse(text.slice(0, cut))
      text = text.slice(cut + 1)
      if (stop) remove()
      if (!received && checkedClip && checkedClip === expected) {
        pending = () => show(checkedClip, watermark !== false, width ?? 1080, y ?? '5%')
      }
      received = true
    }
    if (!text && pending && !withdrawn) { pending(); pending = undefined }
  }
  const final = JSON.parse(text + decoder.decode())
  if (final.status === 422) remove()
  else if (!withdrawn) pending?.()
  return new Response(final.body, { status: final.status, headers: { 'Content-Type': 'application/json' } })
}
