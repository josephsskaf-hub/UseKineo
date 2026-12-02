import type { SupabaseClient } from '@supabase/supabase-js'
import { readAll } from '@/lib/supabase/readAll'
import type { FilmEngineEvent } from '@/lib/engineLabel'
import { autoNotesByVideoId, reviewerNotesByLink, FILM_AUTO_NOTE_VERSION, type AutoFilmNote, type FilmNotes, type ReviewerFilmNote } from './filmNotes'

type Db = Pick<SupabaseClient, 'from'>
type FilmKey = { id: string; video_url: string | null }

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

export async function readFilmEngineEvents(db: Db, renderIds: string[], route: string) {
  const claims = await readFilmBatches(renderIds, async batch => (await readAll<{ render: string; generation: string }>(() => db.from('events')
    .select('id,render:metadata->>render_id,generation:metadata->>generation_id')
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
  for (const claim of claims) {
    const event = byGeneration.get(claim.generation)
    if (event && claim.render && !byRender.has(claim.render)) byRender.set(claim.render, event)
  }
  return byRender
}
