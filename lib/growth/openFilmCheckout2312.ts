import { submitCheckout1012 } from '@/lib/growth/checkoutSubmit1012'

const WAIT_MS = 6_000
let opening: string | null = null
let latest = 0

/** Opens payment for a saved film in one tap. The server saves the film and answers with the checkout address; on any
 *  doubt the original link opens, so the person always reaches a purchase page. A second tap while it opens does nothing. */
export async function openFilmCheckout(href: string, dismissed?: AbortSignal): Promise<void> {
  if (dismissed?.aborted) return
  if (opening === href) return
  opening = href
  const mine = ++latest
  const controller = new AbortController()
  const stop = () => { controller.abort(); if (mine === latest) opening = null }
  dismissed?.addEventListener('abort', stop, { once: true })
  try {
    const timer = window.setTimeout(() => controller.abort(), WAIT_MS)
    let url: unknown = null
    try {
      const response = await fetch(`${href}&respond=json`, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      if (response.ok) url = (await response.json())?.url
    } catch { /* the original link below */ } finally { window.clearTimeout(timer) }
    if (dismissed?.aborted) return
    if (mine !== latest) return // the last choice wins: an earlier answer that arrives late opens nothing
    if (typeof url === 'string' && /^\/(?![/\\])/.test(url)) {
      if (dismissed) {
        if (!submitCheckout1012(url, dismissed)) window.location.assign(url)
      } else if (!submitCheckout1012(url)) window.location.assign(url)
    } else window.location.assign(href)
  } finally {
    window.setTimeout(() => {
      dismissed?.removeEventListener('abort', stop)
      if (mine === latest && opening === href) opening = null
    }, 1_500)
  }
}
