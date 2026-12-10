import type { VisitEvent } from './visitJourney'
import { ehPousoFrioCadastro } from '@/lib/pousoFrioCadastro' // KINEO-VISITA-REAL-1012 (módulo puro)

const MINUTE = 60_000
const ARRIVAL_WINDOW = 2 * MINUTE

export function countsForOnline(row: Pick<VisitEvent,'user_id'|'session_id'|'path'|'name'|'is_bot'>) {
  if (!row.user_id || !row.session_id) return false
  const path = row.path ?? ''
  if (path.startsWith('/api/cron') || path.startsWith('/admin')) return false
  return row.name === 'cinematic_client_poll' || (row.is_bot != null && row.is_bot !== 'true')
}

export type LiveArrival = { minutesAgo: number; account: 'new' | 'returning' | 'unknown' }
type SessionStart = { at: number; userId: string | null; actors: Set<string> }

function isBrowser(row: VisitEvent) {
  return row.is_bot === 'false' && Boolean(row.session_id) &&
    !row.path?.startsWith('/api/cron') && !row.path?.startsWith('/admin')
}

// Foreground events and render polls show activity. Only a landing proves the session started.
export function liveSessionStarts(rows: readonly VisitEvent[], now: number) {
  const starts = new Map<string, SessionStart>()
  for (const row of rows) {
    if (row.name !== 'landing_session_started' || !isBrowser(row) || !row.session_id) continue
    // KINEO-VISITA-REAL-1012 — o pouso frio no cadastro (robô sem origem em /signup ou /login) não é chegada de gente.
    if (ehPousoFrioCadastro(row.path, row.metadata as Record<string, unknown> | null | undefined)) continue
    const at = Date.parse(row.created_at)
    if (!Number.isFinite(at) || at > now) continue
    const current = starts.get(row.session_id)
    if (!current || at < current.at) {
      starts.set(row.session_id, { at, userId: row.user_id, actors: new Set() })
    }
  }
  for (const row of rows) {
    if (!row.user_id || !row.session_id || !isBrowser(row)) continue
    starts.get(row.session_id)?.actors.add(row.user_id)
  }
  return starts
}

export function liveArrivalFor(rows: readonly VisitEvent[], starts: ReadonlyMap<string, SessionStart>, userId: string, createdAt: string | undefined, now: number): LiveArrival | null {
  const current = rows.find(row => row.user_id === userId && isBrowser(row) && row.name !== 'visit_tab_hidden')
  const start = current?.session_id ? starts.get(current.session_id) : undefined
  if (!current || !start || (start.userId && start.userId !== userId)) return null
  if (start.actors.size !== 1 || !start.actors.has(userId)) return null
  const last = Date.parse(current.created_at)
  if (!Number.isFinite(last) || last < start.at || last > now || now - start.at > ARRIVAL_WINDOW) return null

  const age = createdAt ? now - Date.parse(createdAt) : NaN
  return {
    minutesAgo: Math.floor((now - start.at) / MINUTE),
    account: !Number.isFinite(age) || age < 0 ? 'unknown' : age < 60 * MINUTE ? 'new' : 'returning',
  }
}
