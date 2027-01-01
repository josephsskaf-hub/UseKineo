import { CHECKOUT_GATE_HEADERS, checkoutGateHtml } from './checkoutRobotGate'
import { checkoutGatePlan } from './checkoutGatePlan0312'
import { contaNaConfirmacao } from './checkoutConta2612' // KINEO-CREDITO-POR-SEGUNDO-2612
import { GUEST_CHECKOUT_NONCE_COOKIE, GUEST_CHECKOUT_NONCE_MAX_AGE_SECONDS } from './guestCheckout'

type CheckoutRequest = Request & { cookies: { get(name: string): { value: string } | undefined } }

export function hasCheckoutNonce(request: CheckoutRequest): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(request.cookies.get(GUEST_CHECKOUT_NONCE_COOKIE)?.value ?? '')
}

/** Establish the existing guest credential before creating a provider session.
 * Independent submissions of the same form then share the same buyer key. */
export function prepareCheckoutCookie(request: CheckoutRequest, headers: Headers) {
  if (!hasCheckoutNonce(request)) {
    const bytes = crypto.getRandomValues(new Uint8Array(32))
    const nonce = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    headers.append('Set-Cookie', `${GUEST_CHECKOUT_NONCE_COOKIE}=${nonce}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${GUEST_CHECKOUT_NONCE_MAX_AGE_SECONDS}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`)
  }
}

export function checkoutReadResponse(request: CheckoutRequest, quote?: string | { blocked: string }, reason = 'confirmation'): Response {
  const head = request.method === 'HEAD'
  const query = new URL(request.url).searchParams
  const headers = new Headers(CHECKOUT_GATE_HEADERS)
  if (typeof quote === 'object') {
    headers.set('Location', new URL('/pricing?checkout_error=' + encodeURIComponent(quote.blocked), request.url).href)
    return new Response(null, { status: 303, headers })
  }
  prepareCheckoutCookie(request, headers)
  const plan = checkoutGatePlan(query)
  return new Response(head ? null : checkoutGateHtml(reason, quote && plan ? { ...plan, reference: quote } : plan, contaNaConfirmacao(query)), { status: 200, headers })
}
