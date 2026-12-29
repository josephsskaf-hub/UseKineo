import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { readyFilmId } from './firstFilmReadyGate1012'
import { filmesEmVooDasClaims, JANELA_EM_VOO_MS } from '@/lib/renders/emVoo0912'

type EventRow = { name: string; metadata: Record<string, unknown> | null }
const viewNames = ['video_ready_viewed', 'film15_free_film_watched']
const completionNames = ['video_generation_completed', 'generate_completed']
const token = (v: unknown) => typeof v === 'string' && /^[\w:-]{1,128}$/.test(v) ? v : null
const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => v !== null))]

// Keep the trial gate's narrower definition and its any-film semantics intact.
// For a return, only the last film counts. Project fields, never entire submission payloads.
const cinematic = 'cinematic_submission_claim', compose = 'compose_submission_claim'
const returnSignals = [...viewNames, 'premiere_ready_seen', 'film_reveal_played_5s', 'video_downloaded', 'film_return_shown',
  'film_return_watched', 'film_return_closed', cinematic, compose, 'generation_stage_error']
const reliableSince = Date.parse('2026-12-29T12:00:00Z')
const returnWindow = 14 * 24 * 60 * 60 * 1000

export async function findUnseenFilm(admin: SupabaseClient, actor: string) {
  const now = Date.now(), cutoff = Math.max(reliableSince, now - returnWindow)
  const { data: video, error } = await admin.from('videos').select('id,title,video_url,thumbnail_url,created_at,render_id')
    .eq('user_id', actor).eq('status', 'completed').or('platform.is.null,platform.neq."Studio Ads"')
    .gte('created_at', new Date(cutoff).toISOString())
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (error || !video) return null
  const id = readyFilmId(video.id), ready = Date.parse(video.created_at)
  if (!id || !Number.isFinite(ready) || ready > now || !/^https:\/\//i.test(video.video_url)) return null
  const windowStart = now - JANELA_EM_VOO_MS
  const since = ready - 60_000 // Same tolerance as primeiroPago for notices just before persistence.
  const result = await admin.from('events')
    .select('name,created_at,session_id,path,video_id:metadata->>video_id,source_video_id:metadata->>source_video_id,attempt_id:metadata->>attempt_id,render_id:metadata->>render_id,generation_id:metadata->>generation_id,status:metadata->>status,surface:metadata->>surface,kind:metadata->>kind,quality_rejection:metadata->quality_rejection->>reason,scene_retry:metadata->scene_retry->>phase,scene_failure_finalizer:metadata->scene_failure_finalizer->>started_at')
    .eq('user_id', actor).in('name', returnSignals).gte('created_at', new Date(Math.min(since, windowStart)).toISOString())
    .order('created_at', { ascending: false }).limit(51)
  if (result.error || !result.data || result.data.length > 50) return null
  const recent = result.data.filter(e => Date.parse(e.created_at) >= windowStart)
    .map(e => ({ ...e, metadata: e }))
  const active = filmesEmVooDasClaims({
    cinematic: recent.filter(e => e.name === cinematic && e.path === '/api/generate-video-cinematic'),
    compose: recent.filter(e => e.name === compose && e.path === '/api/compose'),
    falhas: recent.filter(e => e.name === 'generation_stage_error'),
    renderIdsProntos: [video.render_id].filter(Boolean), agoraMs: now,
  })
  if (active.some(f => Date.parse(f.started_at) >= ready)) return null

  const attempts: string[] = []
  for (const e of result.data) {
    if (Date.parse(e.created_at) < since || e.name === cinematic || e.name === compose || e.name === 'generation_stage_error') continue
    // A download of a different asset (or without an ID) cannot stand in for this film.
    if (e.name === 'video_downloaded') {
      if (e.video_id === id) return null
      continue
    }
    const film = readyFilmId(e.video_id ?? e.source_video_id)
    if (film === id) return null
    if (film) continue
    if (e.render_id) {
      if (video.render_id === e.render_id) return null
      continue
    }
    const attempt = token(e.attempt_id)
    if (attempt) { attempts.push(attempt); continue }
    // Older premieres have only a time and surface. An audio or clip premiere isn't this film.
    if (e.name === 'premiere_ready_seen' && ((e.kind && e.kind !== 'video') ||
      (e.surface && !['film', 'cartoon'].includes(e.surface)))) continue
    if (!e.name.startsWith('film_return_')) return null
  }
  if (attempts.length) {
    const completions = await admin.from('events').select('metadata').eq('user_id', actor)
      .in('name', completionNames).in('metadata->>attempt_id', unique(attempts)).limit(51)
    if (completions.error || !completions.data || completions.data.length > 50) return null
    if (completions.data.some(e => token(e.metadata?.render_id) && e.metadata.render_id === video.render_id)) return null
  }
  return { id, title: video.title, src: video.video_url, poster: video.thumbnail_url, readyAt: ready }
}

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
