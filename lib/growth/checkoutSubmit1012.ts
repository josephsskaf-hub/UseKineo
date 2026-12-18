import { CHECKOUT_POST_IGUAL_1012 } from './checkoutPostRelease1012'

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
export function submitCheckout1012(raw: string): boolean {
  if (!CHECKOUT_POST_IGUAL_1012) return false
  const destination = checkoutDestination(raw)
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
    controller.abort()
  }
  const attempt = { href: url.href, cancel }
  preparing = attempt
  function finish(verified: boolean) {
    if (preparing !== attempt) return
    cancel()
    if (window.location.pathname !== from) return
    // GET only shows Kineo's confirmation page. A late lock or HEAD can
    // never submit the form after timeout, navigation or a newer choice.
    if (verified) {
      const release = guardSubmittedLink(url.href)
      try { submitForm(url); return } catch { release() }
    }
    try { window.location.assign(url.href) } catch { /* Shared navigation watchdog. */ }
  }
  // Include the cross-tab lock in the deadline, even if the browser never
  // delivers the abort rejection. Only the active attempt can navigate.
  const timeout = window.setTimeout(() => finish(false), PREPARE_MS)
  window.addEventListener('pagehide', cancel)
  const prepare = async () => {
    if (signal.aborted) return false
    const response = await fetch(url.href, { method: 'HEAD', credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal })
    return response.ok
  }
  const handshake = async () => navigator.locks
    ? navigator.locks.request('kineo-checkout-prepare', { signal }, prepare)
    : prepare()
  void handshake().then(finish, () => finish(false))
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
  window.addEventListener('click', onClick)
  return () => window.removeEventListener('click', onClick)
}
