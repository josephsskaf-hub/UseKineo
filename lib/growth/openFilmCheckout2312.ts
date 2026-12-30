import { submitCheckout1012 } from '@/lib/growth/checkoutSubmit1012'

const WAIT_MS = 6_000
let opening: string | null = null
let latest = 0

/** A failed film save stays on the card. Other callers have their own HTML fallback. */
export async function openFilmCheckout(href: string, dismissed?: AbortSignal): Promise<'failed' | void> {
  if (dismissed?.aborted) return
  if (opening === href) return
  opening = href
  const mine = ++latest
  const film = href.startsWith('/api/film-complete/checkout?')
  const controller = new AbortController()
  const stop = () => { controller.abort(); if (mine === latest) opening = null }
  dismissed?.addEventListener('abort', stop, { once: true })
  try {
    const timer = window.setTimeout(() => controller.abort(), WAIT_MS)
    let url: unknown = null
    let login: unknown = null
    try {
      const response = await fetch(`${href}&respond=json`, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      if (response.ok) url = (await response.json())?.url
      else if (film && response.status === 401) login = (await response.json())?.url
    } catch { /* No confirmed destination. */ } finally { window.clearTimeout(timer) }
    if (dismissed?.aborted) return
    if (mine !== latest) return // the last choice wins: an earlier answer that arrives late opens nothing
    if (film) {
      if (typeof login === 'string' && login.startsWith('/login?redirect=' + encodeURIComponent('/api/film-complete/checkout?'))) window.location.assign(login)
      else if (typeof url === 'string' && url.startsWith('/film-complete?intent=')) window.location.assign(url)
      else if (typeof url === 'string' && url.startsWith('/api/stripe/checkout?')) {
        if (!submitCheckout1012(url, dismissed)) window.location.assign(url)
      } else {
        opening = null
        return 'failed'
      }
    } else if (typeof url === 'string' && /^\/(?![/\\])/.test(url)) {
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
