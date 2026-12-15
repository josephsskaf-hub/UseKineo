import { stageHomeFilmIdea } from './homeFilmIdea'
import { readSeries, type SeriesPlan } from '@/lib/kidsCartoon/seriesPlan'

export type OwnCast = { name: string; look: string; anchor: string; story: string }
export const castLimits = { name: 48, look: 180, anchor: 120, story: 400 } as const

// Files are untrusted, even if they came from another installation of Kineo.
export function cleanCast(data: unknown): OwnCast | null {
  if (!data || typeof data !== 'object') return null
  const value = data as Record<string, unknown>
  const fields = {} as OwnCast
  for (const key of Object.keys(castLimits) as (keyof OwnCast)[]) {
    const text = value[key]
    if (typeof text !== 'string' || text.length > castLimits[key]) return null
    fields[key] = text.replace(/\s+/g, ' ').trim()
  }
  return fields.name && fields.look ? fields : null
}

export function characterBrief(data: OwnCast) {
  const lead = cleanCast(data)
  if (!lead || !lead.story) return null
  return [lead.story, '3D cartoon. Keep ' + lead.name + ' identical in every shot: ' + lead.look + '.',
    lead.anchor && 'Keep this setting and prop consistent: ' + lead.anchor + '.'].filter(Boolean).join('\n')
}

export function ownCastLink(data: OwnCast, owner: string | null, storage: Storage) {
  const brief = characterBrief(data)
  if (!brief) return null
  const ready = stageHomeFilmIdea('/create/film', brief, storage, Date.now(), owner, true)
  return ready?.replace('#home-film=', '?look=animated3d#own-cast=') ?? null
}

// Only story fields. Account, video, payment and previous parent ids never travel.
export function portablePlan(p: SeriesPlan) {
  return { name: p.name, character: p.character, episodes: p.episodes, ...(p.setup && {setup: {duration:p.setup.duration, language:p.setup.language, captions:p.setup.captions}}), dates: p.dates, previousEnding: p.previousEnding }
}
export function importPlan(value: unknown, coraAllowed: boolean) {
  if (!value || typeof value !== 'object') return null
  return readSeries(JSON.stringify({ ...portablePlan(value as SeriesPlan), id: crypto.randomUUID() }), coraAllowed)
}
