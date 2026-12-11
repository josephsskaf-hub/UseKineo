import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { readyFilmId } from './firstFilmReadyGate1012'

type EventRow = { name: string; metadata: Record<string, unknown> | null }
const viewNames = ['video_ready_viewed', 'film15_free_film_watched']
const completionNames = ['video_generation_completed', 'generate_completed']
const token = (v: unknown) => typeof v === 'string' && /^[\w:-]{1,128}$/.test(v) ? v : null
const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => v !== null))]

/** The caller verified the actor. Every event and video lookup remains owner-scoped. */
export async function findTrialReadyFilm(admin: SupabaseClient, actor: string): Promise<string | null> {
  const views = await admin.from('events').select('name,metadata')
    .eq('user_id', actor).in('name', viewNames).order('created_at', { ascending: false }).limit(100)
  if (views.error) return null
  const events = (views.data ?? []) as EventRow[]
  const ids = unique(events.map(e => readyFilmId(e.metadata?.video_id ?? e.metadata?.source_video_id)))
  if (ids.length) {
    const { data, error } = await admin.from('videos').select('id')
      .eq('user_id', actor).eq('status', 'completed').in('id', ids).limit(1)
    if (error) return null
    const film = readyFilmId(data?.[0]?.id)
    if (film) return film
  }

  // Older ready views carry only the attempt. Match the canonical completion
  // to its render before trusting the viewer's ownership or success status.
  const attempts = unique(events.filter(e => e.name === 'video_ready_viewed' && !readyFilmId(e.metadata?.video_id))
    .map(e => token(e.metadata?.attempt_id)))
  if (!attempts.length) return null
  const completions = await admin.from('events').select('name,metadata')
    .eq('user_id', actor).in('name', completionNames).in('metadata->>attempt_id', attempts).limit(200)
  if (completions.error) return null
  const renderIds = unique(((completions.data ?? []) as EventRow[]).map(e => token(e.metadata?.render_id)))
  if (!renderIds.length) return null
  const { data, error } = await admin.from('videos').select('id')
    .eq('user_id', actor).eq('status', 'completed').in('render_id', renderIds).limit(1)
  return error ? null : readyFilmId(data?.[0]?.id)
}
