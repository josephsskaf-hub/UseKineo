import { readCardEntryDraft } from '@/lib/growth/cardEntryResumeDraft'
import { WALL_V1_RESUME_PATH } from '@/lib/growth/wallV1'
import { NEXT_EPISODE_SOURCE, SERIES_PARENT_PARAM } from '@/lib/proximoEpisodioLink'
import { SITE_NOVO_SALVIA_0712 } from '@/lib/siteNovoSalvia0712'
import { PAREDE_EPISODIO_0712, type EpisodeChoice } from './continuationEpisodeChoice'

const key = 'kineo:episode-payment-return:1'
const siteNovoRuntime = () =>
  SITE_NOVO_SALVIA_0712 || (typeof document !== 'undefined' && document.documentElement?.dataset?.siteNovo === '1')
export const EPISODE_PAYMENT_CAMPAIGN = 'selected_episode_studio_0712'
export function episodePaymentParent(
  value: string | null | undefined,
  siteNovoActive: boolean = siteNovoRuntime(),
): string | null {
  return (PAREDE_EPISODIO_0712 || SITE_NOVO_SALVIA_0712 || siteNovoActive) && value && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value) ? value : null
}

export function episodeStudioHref(parent: string): string {
  const query = new URLSearchParams({ episode_return: parent, [SERIES_PARENT_PARAM]: parent, continuation_source: NEXT_EPISODE_SOURCE })
  return WALL_V1_RESUME_PATH + '&' + query.toString()
}

export function saveEpisodePaymentReturn(
  choice: EpisodeChoice,
  serialized: string,
  siteNovoActive: boolean = siteNovoRuntime(),
): boolean {
  if (!episodePaymentParent(choice.film.id, siteNovoActive)) return false
  try {
    sessionStorage.setItem(key, JSON.stringify({ choice, serialized }))
    return true
  } catch { return false }
}

export function readEpisodePaymentReturn(
  actor: string | null | undefined,
  parent: string,
  siteNovoActive: boolean = siteNovoRuntime(),
) {
  if (!actor || !episodePaymentParent(parent, siteNovoActive)) return null
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || 'null') as { choice: EpisodeChoice; serialized: string } | null
    if (!saved || saved.choice.film.owner !== actor || saved.choice.film.id !== parent) return null
    const draft = readCardEntryDraft(saved.serialized, Date.now(), actor, true)
    if (!draft?.fresh || draft.prompt !== saved.choice.editorText.trim()) return null
    return { draft: { ...draft, prompt: saved.choice.editorText }, choice: saved.choice }
  } catch { return null }
}
