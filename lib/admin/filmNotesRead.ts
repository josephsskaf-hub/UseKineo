import type { SupabaseClient } from '@supabase/supabase-js'
import { readAll } from '@/lib/supabase/readAll'
import type { FilmEngineEvent } from '@/lib/engineLabel'
import { autoNotesByVideoId, reviewerNotesByLink, FILM_AUTO_NOTE_VERSION, type AutoFilmNote, type FilmNotes, type ReviewerFilmNote } from './filmNotes'

type Db = Pick<SupabaseClient, 'from'>
type AuthUserLookup = {
  auth?: {
    admin?: {
      getUserById?: (id: string) => Promise<{
        data?: { user?: { id?: string | null; banned_until?: string | null } | null } | null
        error?: unknown
      }>
    }
  }
}
type FilmKey = { id: string; video_url: string | null }

export function isUserBannedUntil(bannedUntil: unknown, now = Date.now()): boolean {
  if (typeof bannedUntil !== 'string') return false
  const trimmed = bannedUntil.trim()
  if (!trimmed) return false
  const parsed = Date.parse(trimmed)
  return Number.isNaN(parsed) || parsed > now
}

// Só para as leituras de qualidade do admin. Compartilha requisições simultâneas
// e guarda apenas a data de bloqueio, nunca o perfil ou endereço da conta.
const authChecks = new Map<string, { expires:number; result:Promise<string|null> }>()
export async function readBlockedUserIds(db: AuthUserLookup, userIds: readonly string[], now = Date.now(), cached = false): Promise<Set<string>> {
  const getUserById = db.auth?.admin?.getUserById
  if (typeof getUserById !== 'function') return new Set()
  const unique = [...new Set(userIds.filter(Boolean))]
  const blocked = new Set<string>()
  for (let start = 0; start < unique.length; start += 8) {
    const chunk = unique.slice(start, start + 8)
    await Promise.all(chunk.map(async id => {
      try {
        const lookup = async () => {
          const res = await getUserById.call(db.auth?.admin, id)
          if (res?.error || !res?.data?.user) {
            if (cached && (res?.error as {status?:number})?.status === 404) return 'unverified'
            throw Error('Perfil indisponível')
          }
          return res.data.user.banned_until ?? null
        }
        const hit = cached && authChecks.get(id)
        const result = hit && hit.expires > Date.now() ? hit.result : lookup()
        if (cached && (!hit || result !== hit.result)) {
          if (authChecks.size >= 2000) authChecks.clear()
          authChecks.set(id, {expires:Date.now()+120_000, result})
        }
        if (isUserBannedUntil(await result, now)) blocked.add(id)
      } catch {
        authChecks.delete(id)
        if (cached) throw Error('Não foi possível verificar contas bloqueadas')
      }
    }))
  }
  return blocked
}

export async function readFilmBatches<T>(values: readonly string[], load: (batch: string[]) => Promise<T[]>): Promise<T[]> {
  const keys = [...new Set(values)]
  const output: T[] = []
  for (let start = 0; start < keys.length; start += 30) {
    output.push(...await load(keys.slice(start, start + 30)))
  }
  return output
}

export async function readReviewerFilmNotes(db: Db, links: string[], route: string) {
  const rows = await readFilmBatches(links, async batch => (await readAll<ReviewerFilmNote>(() => db.from('film_review_notes')
    .select('link,fonte,nota,updated_at').eq('produto', 'filme').in('link', batch)
    .or('fonte.is.null,fonte.eq.gemini,fonte.eq.revisor').not('nota', 'is', null) as never,
  { route, table: 'film_review_notes', key: ['link', 'fonte', 'updated_at', 'nota'] })).data ?? [])
  return reviewerNotesByLink(rows)
}

export async function readAutoFilmNotes(db: Db, ids: string[], route: string) {
  const rows = await readFilmBatches(ids, async batch => (await readAll<AutoFilmNote>(() => db.from('events')
    .select('id,session_id,created_at,score:metadata->score,nota:metadata->nota,versao:metadata->>version')
    .eq('name', 'nota_auto').eq('metadata->>version', FILM_AUTO_NOTE_VERSION).in('session_id', batch) as never,
  { route, table: 'events' })).data ?? [])
  return autoNotesByVideoId(rows)
}

export async function readFilmNotes(db: Db, films: readonly FilmKey[], route: string) {
  const [reviewers, automatic] = await Promise.all([
    readReviewerFilmNotes(db, films.flatMap(film => film.video_url ? [film.video_url] : []), route),
    readAutoFilmNotes(db, films.map(film => film.id), route),
  ])
  return new Map(films.map(film => {
    const review = film.video_url ? reviewers.get(film.video_url) : undefined
    const notes: FilmNotes = { gemini: review?.gemini ?? null, claude: review?.claude ?? null, auto: automatic.get(film.id) ?? null }
    return [film.id, notes] as const
  }))
}

function parsePositiveDuration(raw: unknown): number | null {
  const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() ? Number(raw) : NaN
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null
}

export async function readFilmEngineData(db: Db, renderIds: string[], route: string) {
  const claims = await readFilmBatches(renderIds, async batch => (await readAll<{ render: string; generation: string; duration?: unknown }>(() => db.from('events')
    .select('id,render:metadata->>render_id,generation:metadata->>generation_id,duration:metadata->duration')
    .eq('name', 'compose_submission_claim').in('metadata->>render_id', batch) as never,
  { route, table: 'events' })).data ?? [])
  const ids = claims.flatMap(claim => claim.generation ? [claim.generation] : [])
  const events = await readFilmBatches(ids, async batch => (await readAll<FilmEngineEvent & { generation: string }>(() => db.from('events')
    .select('id,generation:metadata->>generation_id,engine_used:metadata->>engine_used,motor_real:metadata->>motor_real,motores:metadata->motores')
    .eq('name', 'free_film_engine_used').in('metadata->>generation_id', batch).order('created_at', { ascending: false }) as never,
  { route, table: 'events' })).data ?? [])

  const byGeneration = new Map<string, FilmEngineEvent>()
  for (const event of events) {
    if (!byGeneration.has(event.generation)) byGeneration.set(event.generation, event)
  }
  const byRender = new Map<string, FilmEngineEvent>()
  const durations = new Map<string, number>()
  for (const claim of claims) {
    if (claim.render) {
      const duration = parsePositiveDuration(claim.duration)
      if (duration !== null && !durations.has(claim.render)) durations.set(claim.render, duration)
    }
    const event = byGeneration.get(claim.generation)
    if (event && claim.render && !byRender.has(claim.render)) byRender.set(claim.render, event)
  }
  return { events: byRender, durations }
}

export async function readFilmEngineEvents(db: Db, renderIds: string[], route: string) {
  return (await readFilmEngineData(db, renderIds, route)).events
}

export async function readFilmAccountOrdinals(db: Db, userIds: string[], route: string): Promise<Map<string, number>> {
  const rows = await readFilmBatches(userIds, async batch => (await readAll<{ id: string; user_id: string; created_at: string }>(() => db.from('videos')
    .select('id,user_id,created_at').like('quality_mode', 'cinematic%').eq('status', 'completed')
    .in('user_id', batch) as never,
  { route, table: 'videos' })).data ?? [])
  const byUser = new Map<string, Array<{ id: string; created_at: string }>>()
  for (const row of rows) {
    if (!row.id || !row.user_id) continue
    const list = byUser.get(row.user_id) ?? []
    list.push({ id: row.id, created_at: row.created_at })
    byUser.set(row.user_id, list)
  }
  const ordinals = new Map<string, number>()
  for (const list of byUser.values()) {
    const seen = new Set<string>()
    const ordered = list
      .filter(item => !seen.has(item.id) && seen.add(item.id))
      .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id))
    ordered.forEach((item, index) => ordinals.set(item.id, index + 1))
  }
  return ordinals
}
