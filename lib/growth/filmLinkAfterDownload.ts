import { buildPublishedVideoSharePath } from '@/lib/videoShare'

export const LINK_DO_FILME_0412 = false
export type FilmLinkGroup = 'control' | 'invite'

// Account UUIDs have a random last nibble. Every film by the same author stays in one arm.
export function filmLinkGroup(authorId: string, publishedAt: string | null, status: string, enabled = LINK_DO_FILME_0412): FilmLinkGroup | null {
  if (!enabled || !publishedAt || status !== 'completed' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(authorId)) return null
  return parseInt(authorId.slice(-1), 16) % 2 === 0 ? 'control' : 'invite'
}

export function downloadedFilmSharePath(videoId: string, referralCode?: string | null) {
  const path = buildPublishedVideoSharePath(videoId, referralCode)
  if (!path) return null
  const url = new URL(path, 'https://www.usekineo.com')
  url.searchParams.set('utm_medium', 'post_download_link')
  return url.pathname + url.search
}
