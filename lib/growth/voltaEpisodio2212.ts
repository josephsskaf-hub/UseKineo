import { linkDoProximoEpisodio } from '@/lib/proximoEpisodioLink'
import { NEXT_EPISODE_SECONDS } from '@/lib/growth/telaPronta2212'
import { STUDIO_ENGINE_FOR_QUALITY } from '@/lib/navigation/reviewVideoRetry'

// VOLTA-EPISODIO-2212: the episode the ready card showed, kept in this tab while the person pays.
// Same tab only: Stripe returns to it, and the script never travels in the checkout address.
export const VOLTA_EPISODIO_2212_LIVE = true
const KEY = 'kineo:paid-next-episode:1'
const LIFETIME_MS = 2 * 60 * 60 * 1000

export type PaidEpisode = { title: string; script: string }

export function savePaidEpisode(owner: string, film: string, episode: PaidEpisode | null, now = Date.now()) {
  try {
    if (!VOLTA_EPISODIO_2212_LIVE || !episode || !episode.title.trim() || !episode.script.trim()) sessionStorage.removeItem(KEY)
    else sessionStorage.setItem(KEY, JSON.stringify({ owner, film, title: episode.title, script: episode.script, at: now }))
  } catch { /* Without storage the receipt keeps today's screen. */ }
}

/** Only for the same account and the same film, within two hours. */
export function readPaidEpisode(owner: string, film: string, now = Date.now()): PaidEpisode | null {
  if (!VOLTA_EPISODIO_2212_LIVE) return null
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null')
    const age = now - saved?.at
    return saved && saved.owner === owner && saved.film === film && age >= 0 && age <= LIFETIME_MS &&
      typeof saved.title === 'string' && saved.title.trim() && typeof saved.script === 'string' && saved.script.trim()
      ? { title: saved.title, script: saved.script } : null
  } catch { return null }
}

// The engine the card prices the episode in (Standard).
const EPISODE_ENGINE = STUDIO_ENGINE_FOR_QUALITY.cinematic_ai

/** The card promised this length in Standard. The free film was shorter, and may have used another engine. */
export function asTheCardPromised(href: string): string {
  if (!href.startsWith('/studio?')) return href
  const query = new URLSearchParams(href.slice('/studio?'.length))
  query.set('engine', EPISODE_ENGINE)
  query.set('duration', String(NEXT_EPISODE_SECONDS))
  return '/studio?' + query.toString()
}

/** If the server does not answer, the Studio still opens with this same episode. */
export function paidEpisodeFallback(film: string, episode: PaidEpisode, language: string): string {
  return linkDoProximoEpisodio({ prompt: episode.title + '\n' + episode.script, engine: EPISODE_ENGINE, duration: NEXT_EPISODE_SECONDS,
    language: language.toLowerCase().split('-')[0], parentVideoId: film }) ?? '/library'
}
