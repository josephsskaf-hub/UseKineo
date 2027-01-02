import { marcarSaida0201 } from './voltaPagamento0201'
import { CHECKOUT_POST_IGUAL_1012 } from './checkoutPostRelease1012'
import { rememberFilmCheckout } from './filmReturn0101'

let preparing: { href: string; cancel: () => void } | undefined
const PREPARE_MS = 5_000
const POST_TAP_GUARD_MS = 1200

// A plain checkout link has no disabled state. Keep the exact destination
// until pagehide or the end of a double tap, even if HEAD was very fast.
// A different explicit choice can still replace this local guard.
function guardSubmittedLink(href: string) {
  const guard = { href, cancel }
  const timeout = window.setTimeout(cancel, POST_TAP_GUARD_MS)
  function cancel() {
    if (preparing === guard) preparing = undefined
    window.clearTimeout(timeout)
    window.removeEventListener('pagehide', cancel)
  }
  preparing = guard
  window.addEventListener('pagehide', cancel)
  return cancel
}

// KINEO-CREDITO-POR-SEGUNDO-2612 — a conta de créditos que ESTA página mostrou vai sempre no endereço do plano. Quem diz é a marca que o servidor pôs no <html>, nunca o
// relógio do navegador: página sem a marca mostrou a conta de antes. Pacote e temporada não mudam com a conta, e o endereço deles sai igual.
const CAIXAS_DE_PLANO = new Set(['/api/stripe/checkout', '/api/dodo/checkout', '/api/paypal/checkout'])
export function comAContaDaPagina(raw: string): string {
  try {
    const url = new URL(raw, window.location.href)
    if (url.origin !== window.location.origin || !CAIXAS_DE_PLANO.has(url.pathname) || url.searchParams.get('pack')) return raw
    url.searchParams.set('cr', document.documentElement?.dataset?.creditRule === 'segundo' ? 'segundo' : 'filme')
    return url.href
  } catch { return raw }
}

function checkoutDestination(raw: string): URL | null {
  try {
    const url = new URL(raw, window.location.href)
    return url.origin === window.location.origin && !url.username && !url.password && url.pathname === '/api/stripe/checkout' ? url : null
  } catch { return null }
}

function submitForm(url: URL): void {
  const form = document.createElement('form')
  form.method = 'post'
  form.action = url.href
  form.hidden = true
  const confirmation = document.createElement('input')
  confirmation.type = 'hidden'
  confirmation.name = 'checkout_confirm'
  confirmation.value = '1'
  form.append(confirmation)
  document.body.append(form)
  try { form.submit() } finally { form.remove() }
}

/** Prepare the HttpOnly cookie on purchase. Concurrent clicks share the same
 * preparation and tabs supporting Web Locks serialize the initial handshake. */
export function submitCheckout1012(raw: string, dismissed?: AbortSignal): boolean {
  if (dismissed?.aborted) return true
  if (!CHECKOUT_POST_IGUAL_1012) return false
  const destination = checkoutDestination(comAContaDaPagina(raw))
  if (!destination) return false
  const url: URL = destination
  if (preparing?.href === url.href) return true
  // A different explicit choice supersedes a pending HEAD, never an issued POST.
  preparing?.cancel()
  const from = window.location.pathname
  const controller = new AbortController()
  const { signal } = controller
  function cancel() {
    if (preparing !== attempt) return
    preparing = undefined
    window.clearTimeout(timeout)
    window.removeEventListener('pagehide', cancel)
    dismissed?.removeEventListener('abort', cancel)
    controller.abort()
  }
  const attempt = { href: url.href, cancel }
  preparing = attempt
  function finish() {
    if (preparing !== attempt) return
    cancel()
    if (window.location.pathname !== from) return
    // The server also checks the HttpOnly cookie on POST. A failed HEAD
    // need not add a confirmation when the page already prepared it.
    const release = guardSubmittedLink(url.href)
    const forget = url.searchParams.has('film_complete') && rememberFilmCheckout(url)
    try { marcarSaida0201(url) } catch { /* falha da oferta nunca impede o pagamento */ }
    try { submitForm(url); return } catch { release() }
    try { window.location.assign(url.href) } catch { if (forget) forget() }
  }
  // Include the cross-tab lock in the deadline, even if the browser never
  // delivers the abort rejection. Only the active attempt can navigate.
  const timeout = window.setTimeout(finish, PREPARE_MS)
  window.addEventListener('pagehide', cancel)
  dismissed?.addEventListener('abort', cancel, { once: true })
  const prepare = async () => {
    if (signal.aborted) return false
    await fetch(url.href, { method: 'HEAD', credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal })
  }
  const handshake = async () => navigator.locks
    ? navigator.locks.request('kineo-checkout-prepare', { signal }, prepare)
    : prepare()
  void handshake().then(finish, finish)
  return true
}

export function attachCheckoutLinks1012(): (() => void) | undefined {
  if (!CHECKOUT_POST_IGUAL_1012) return
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
    if (!anchor || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return
    if (submitCheckout1012(anchor.href)) event.preventDefault()
  }
  // KINEO-CREDITO-POR-SEGUNDO-2612 — o link que o navegador abre sozinho (outra aba, UPI) também leva a conta desta página. Vem antes dos ouvintes de cada botão, que
  // podem parar o clique.
  const onOpen = (event: MouseEvent) => {
    const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
    if (!anchor) return
    const href = comAContaDaPagina(anchor.href)
    if (href !== anchor.href) anchor.href = href
  }
  window.addEventListener('click', onOpen, true)
  window.addEventListener('auxclick', onOpen, true)
  window.addEventListener('click', onClick)
  return () => {
    window.removeEventListener('click', onOpen, true)
    window.removeEventListener('auxclick', onOpen, true)
    window.removeEventListener('click', onClick)
  }
}
