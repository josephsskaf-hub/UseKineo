import { readyFilmId } from '../growth/firstFilmReadyGate1012'
import { REVELACAO_PATH } from '../growth/filmeProntoAviso0912'

export type HomeFilmReturn = { id: string; expires: number }

export function homeFilmReturn(row: {
  id: string; user_id: string; created_at: string; quality_mode: string; status: string; video_url: string | null
} | undefined, owner: string, now: number): HomeFilmReturn | null {
  if (!owner || !row || row.user_id !== owner || row.status !== 'completed' || row.quality_mode !== 'cinematic_ai') return null
  if (!readyFilmId(row.id) || !row.video_url?.startsWith('https://')) return null
  const time = Date.parse(row.created_at)
  const expires = time + 24 * 60 * 60 * 1000
  return time <= now && now < expires ? { id: row.id, expires } : null
}

export function homeFilmReturnHref(id: string) {
  return readyFilmId(id) ? REVELACAO_PATH + '?v=' + encodeURIComponent(id) : null
}
