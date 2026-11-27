/** Native form fallback. The checkout handler keeps the query, cookies and rate
 * limits from the same request. Redirects after a form use GET at the destination. */
import { isDeclaredPrefetch } from './checkoutRobotGate'

const confirmation = 'checkout_confirm=1'
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  const expected = new URL(request.url).origin
  if (origin !== null) return origin === expected
  try { return new URL(request.headers.get('referer') ?? '').origin === expected }
  catch { return false }
}

async function confirmedBody(request: Request): Promise<boolean> {
  const reader = request.body?.getReader()
  if (!reader) return false
  let offset = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return offset === confirmation.length
      for (const byte of value) {
        if (byte !== confirmation.charCodeAt(offset++)) {
          await reader.cancel()
          return false
        }
      }
    }
  } catch { return false }
  finally { reader.releaseLock() }
}

export async function continueCheckoutFromForm<T extends Request>(request: T, checkout: (request: T) => Promise<Response>): Promise<Response> {
  const headers = { 'cache-control': 'no-store' }
  if (isDeclaredPrefetch(request.headers)) return new Response(null, { status: 204, headers })
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/x-www-form-urlencoded')
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } })
  if (!sameOrigin(request)) return new Response('Return to pricing and select your plan again.', { status: 403, headers })
  if (!await confirmedBody(request)) return new Response(null, { status: 400, headers })
  const response = await checkout(request)
  if (response.status >= 300 && response.status < 400 && response.headers.has('location'))
    return new Response(null, { status: 303, headers: response.headers })
  return response
}
