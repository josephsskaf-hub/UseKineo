import { CHECKOUT_POST_IGUAL_1012 } from './checkoutPostRelease1012'

let preparing: Promise<void> | undefined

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
  const url = checkoutDestination(raw)
  if (!url) return false
  if (preparing) return true
  const prepare = async () => {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 5000)
    try {
      const response = await fetch(url.href, { method: 'HEAD', credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: controller.signal })
      if (!response.ok) throw new Error('checkout preparation unavailable')
    } finally { window.clearTimeout(timeout) }
  }
  preparing = (navigator.locks ? navigator.locks.request('kineo-checkout-prepare', prepare) : prepare())
    .then(() => submitForm(url)).catch(() => window.location.assign(url.href))
    .finally(() => { preparing = undefined })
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
