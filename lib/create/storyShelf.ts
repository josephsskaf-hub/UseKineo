import { cleanCast, type OwnCast } from './ownCast'
import { readSeries, type SeriesPlan } from '@/lib/kidsCartoon/seriesPlan'

// Keep cloud access off until the private store and its per-owner policies have been reviewed.
export const STORY_SYNC = false as boolean
export type ShelfKind = 'character' | 'series'
export type ShelfItem = { id: string; revision: number; payload: OwnCast | SeriesPlan }
export function validKey(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value)
}
export function shelfItem(kind: ShelfKind, input: unknown, coraAllowed = false): ShelfItem | null {
  if (!input || typeof input !== 'object') return null
  const { id, revision, payload } = input as ShelfItem
  if (!validKey(id) || !Number.isSafeInteger(revision) || revision < 0 || revision >= 2147483647) return null
  if (kind === 'character') {
    const safe = cleanCast(payload)
    return safe && { id, revision, payload: safe }
  }
  const plan = readSeries(JSON.stringify(payload), coraAllowed)
  if (!plan || plan.id !== id) return null
  const { name, character, episodes, dates, previousEnding, setup, line } = plan
  // Only copy the known fields. Episode links are navigation hints, never an access token.
  return { id, revision, payload: { id, name, character, episodes, dates, previousEnding,
    setup: setup && { duration: setup.duration, language: setup.language, captions: setup.captions },
    line: line && { root: line.root, parent: line.parent, part: line.part, character: line.character } } }
}
