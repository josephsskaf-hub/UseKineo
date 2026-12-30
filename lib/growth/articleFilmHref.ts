/** Scope a shared link to the referring article without changing acquisition UTMs. */
export function articleFilmHref(href: string, campaign?: string) {
  if (!campaign || !/^\/create\/film(?:[?#]|$)/.test(href)) return href
  const url = new URL(href, 'https://kineo.local')
  url.searchParams.set('intent_campaign', campaign)
  return url.pathname + url.search + url.hash
}
