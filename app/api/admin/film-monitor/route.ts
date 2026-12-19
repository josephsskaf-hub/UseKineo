import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { isPayingPlan } from '../_shared/mrr'
import { engineLabelFor, isLegacyFreeFilmFallback, recordedFilmEngine, verifiedFilmEngine, type FilmEngineEvent } from '@/lib/engineLabel'
import { readAll } from '@/lib/supabase/readAll'
import { readFilm15Receipts, type Film15Receipt } from '@/lib/admin/film15Receipts0212'
import { isInternalEmail } from '@/lib/internalAccounts'
import {
  FILM_NOTE_HOUR_MS,
  activeDeliveredEngineWindows,
  isH3ReserveEngine,
  reviewerFilmStats,
  reviewerNotesByLink,
  summarizeGeminiOrdinalDuration,
  type ActiveEngineWindow,
  type FilmNotes,
  type FilmNoteWindow,
  type OrdinalDurationSegment,
} from '@/lib/admin/filmNotes'
import { readAutoFilmNotes, readBlockedUserIds, readFilmAccountOrdinals, readFilmBatches, readFilmEngineData, readFilmEngineEvents, readReviewerFilmNotes } from '@/lib/admin/filmNotesRead'
import { createLiveCache } from '@/lib/admin/liveCache'
import { MONITOR_LIMIT, filmNoteRevision, filmEngineProfile, reviewerScore, type FilmMonitorSnapshot, type MonitorFilm } from '@/lib/admin/filmMonitor'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
const headers = { 'Cache-Control': 'private, no-store' }
const cache = createLiveCache<FilmMonitorSnapshot>(5_000)
type StatsBundle = {
  noteStats: FilmNoteWindow[]
  engineWindows: ActiveEngineWindow[]
  ordinalDurationStats: OrdinalDurationSegment[]
}
let statsCache = createLiveCache<StatsBundle>(60_000)
let statsRevision: string | undefined
const route = '/api/admin/film-monitor'
const columns = 'id,user_id,topic,title,created_at,engine_used,video_url,render_id,duration'
const reviewColumns = 'link,nota,quando,motor,defeitos,fonte,updated_at'
type Video = { user_id: string; title: string | null; render_id: string | null; id: string; topic: string | null; created_at: string; engine_used: string | null; video_url: string | null; duration?: number | null }
type OwnerProfile = { id: string; email: string | null; signup_country?: string | null; last_country?: string | null; plan?: string | null }
type Review = { link: string; nota: string | number | null; quando: string; motor: string | null; defeitos: string[] | null; fonte: string | null; updated_at: string | null }

function normalizedCountry(raw: string | null | undefined): string | null {
  const code = (raw ?? '').trim().toUpperCase()
  return /^[A-Z]{2}$/.test(code) ? code : null
}

function positiveSeconds(raw: unknown): number | null {
  const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() ? Number(raw) : NaN
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null
}

function view(
  video: Video | undefined,
  review: Review | undefined,
  event: FilmEngineEvent | undefined,
  notes: FilmNotes,
  extra?: { film15?: Film15Receipt; owner?: OwnerProfile; filmNumber?: number | null; requestedDuration?: number | null },
): MonitorFilm {
  const film15 = extra?.film15
  const owner = extra?.owner
  const url = video?.video_url || review?.link || ''
  const profile = filmEngineProfile(film15?.engine ?? video?.engine_used, film15 ? undefined : event)
  return {
    id: video?.id || createHash('sha256').update(url).digest('hex'),
    title: (video?.title || video?.topic)?.replace(/\s+/g, ' ').trim().slice(0, 140) || 'Filme sem título',
    userId: video?.user_id || null,
    userEmail: owner?.email?.trim() || null,
    country: normalizedCountry(owner?.signup_country || owner?.last_country),
    paying: owner ? isPayingPlan(owner.plan) : null,
    filmNumber: extra?.filmNumber ?? null,
    requestedDuration: extra?.requestedDuration ?? null,
    deliveredDuration: positiveSeconds(video?.duration),
    reserveAlert: isH3ReserveEngine(profile.engine) || isH3ReserveEngine(video?.engine_used) || Boolean(film15?.reserve),
    ...profile,
    ...(film15 ? { film15CostUsd: film15.costUsd, film15Reserve: film15.reserve } : {}),
    reviewEngine: isLegacyFreeFilmFallback(recordedFilmEngine(review?.motor)) ? null : engineLabelFor(null, review?.motor),
    created: video?.created_at || review?.quando || null, reviewed: review?.updated_at || null,
    notes,
    score: reviewerScore(review?.nota), defects: Array.isArray(review?.defeitos) ? review.defeitos.filter(x => typeof x === 'string') : null,
    url: /^https:\/\//i.test(url) ? url : null,
  }
}

export async function GET() {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !isAdminEmail(user.email)) return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers })
  const db = serviceClient()
  if (!db) return NextResponse.json({ error: 'Unavailable' }, { status: 503, headers })
  try {
    const loadStats = async () => {
      const now = Date.now()
      const since = new Date(now - 168 * FILM_NOTE_HOUR_MS).toISOString()
      const { data } = await readAll<Video>(() => db.from('videos').select('id,user_id,created_at,engine_used,video_url,render_id,duration')
        .like('quality_mode', 'cinematic%').eq('status', 'completed').gte('created_at', since)
        .not('video_url', 'is', null) as never, { route, table: 'videos' })
      const videos = data ?? []
      const [owners, blockedUsers] = await Promise.all([
        readFilmBatches(videos.flatMap(film => film.user_id ? [film.user_id] : []), async batch =>
          (await readAll<OwnerProfile>(() => db.from('profiles')
            .select('id,email,plan').in('id', batch) as never, { route, table: 'profiles' })).data ?? []),
        readBlockedUserIds(db, videos.flatMap(film => film.user_id ? [film.user_id] : []), now, true),
      ])
      const ownerById = new Map<string, OwnerProfile>()
      for (const owner of owners) {
        if (owner.email?.trim() && !isInternalEmail(owner.email) && !blockedUsers.has(owner.id)) ownerById.set(owner.id, owner)
      }
      const films = videos.filter(film => film.video_url && ownerById.has(film.user_id))
      const [reviews, receipts15, receipts, ordinals] = await Promise.all([
        readReviewerFilmNotes(db, films.flatMap(film => film.video_url ? [film.video_url] : []), route),
        readFilm15Receipts(db, films.filter(film => !verifiedFilmEngine(film.engine_used)), route).catch(() => new Map<string, Film15Receipt>()),
        readFilmEngineEvents(db, films.flatMap(film => film.render_id && !verifiedFilmEngine(film.engine_used) ? [film.render_id] : []), route),
        readFilmAccountOrdinals(db, [...ownerById.keys()], route),
      ])
      const enriched = films.map(film => {
        const notes = reviews.get(film.video_url ?? '') ?? { gemini: null, claude: null }
        const engine = engineLabelFor(null, receipts15.get(film.id)?.engine ?? verifiedFilmEngine(film.engine_used, film.render_id ? receipts.get(film.render_id) : undefined))
        return {
          id: film.id,
          deliveredAt: film.created_at,
          engine,
          notes,
          score: notes.gemini?.score ?? null,
          paying: isPayingPlan(ownerById.get(film.user_id)?.plan),
          ordinal: ordinals.get(film.id) ?? null,
          durationSeconds: positiveSeconds(film.duration),
        }
      })
      return {
        noteStats: reviewerFilmStats(enriched, now),
        engineWindows: activeDeliveredEngineWindows(enriched, now),
        ordinalDurationStats: summarizeGeminiOrdinalDuration(enriched),
      }
    }

    const snapshot = await cache.get(async () => {
      const films = () => db.from('videos').select(columns).like('quality_mode','cinematic%').eq('status','completed')
      const notes = () => db.from('film_review_notes').select(reviewColumns).eq('produto','filme').or('fonte.is.null,fonte.neq.auto').not('nota','is',null)
      const [v,n] = await Promise.all([
        films().order('created_at',{ascending:false}).order('id').limit(MONITOR_LIMIT),
        notes().order('updated_at',{ascending:false,nullsFirst:false}).order('quando',{ascending:false,nullsFirst:false}).order('link').limit(MONITOR_LIMIT),
      ])
      if (v.error || n.error) throw Error('read failed')
      const videos: Video[] = v.data ?? [], reviews: Review[] = n.data ?? []
      const links = videos.flatMap(f => f.video_url ? [f.video_url] : [])
      const reviewLinks = reviews.map(r => r.link)
      const [matchedNotes, matchedFilms] = await Promise.all([
        links.length || reviewLinks.length ? notes().in('link',[...new Set([...links, ...reviewLinks])]).order('updated_at',{ascending:false,nullsFirst:false}).order('quando',{ascending:false,nullsFirst:false}) : { data: [], error: null },
        reviewLinks.length ? films().in('video_url',reviewLinks) : { data: [], error: null },
      ])
      if (matchedNotes.error || matchedFilms.error) throw Error('match failed')
      const byVideo = new Map((matchedFilms.data || []).map(f => [f.video_url,f]))
      const byReview = new Map((matchedNotes.data || []).slice().reverse().map(r => [r.link,r]))
      const selectedFilms = [...videos, ...(matchedFilms.data ?? [])]
      const ownerIds = selectedFilms.flatMap(film => film.user_id ? [film.user_id] : [])
      const [engineData, automatic, receipts15, ownerRows, ordinals, blockedUsers] = await Promise.all([
        readFilmEngineData(db, selectedFilms.flatMap(film => film.render_id ? [film.render_id] : []), route),
        readAutoFilmNotes(db, selectedFilms.map(film => film.id), route).catch(() => null),
        readFilm15Receipts(db, selectedFilms, route).catch(() => new Map<string, Film15Receipt>()),
        readFilmBatches(ownerIds, async batch => (await readAll<OwnerProfile>(() => db.from('profiles')
          .select('id,email,signup_country,last_country,plan').in('id', batch) as never, { route, table: 'profiles' })).data ?? []),
        readFilmAccountOrdinals(db, ownerIds, route),
        readBlockedUserIds(db, ownerIds),
      ])
      const owners = new Map(ownerRows.map(owner => [owner.id, owner]))
      const reviewers = reviewerNotesByLink([...(matchedNotes.data ?? []), ...reviews])
      const render = (film?: Video, review?: Review) => {
        const row = reviewers.get(film?.video_url ?? review?.link ?? '')
        return view(film, review, film?.render_id ? engineData.events.get(film.render_id) : undefined, {
          gemini: row?.gemini ?? null,
          claude: row?.claude ?? null,
          auto: film ? automatic?.get(film.id) ?? null : null,
          autoUnavailable: automatic === null,
        }, {
          film15: film ? receipts15.get(film.id) : undefined,
          owner: film?.user_id ? owners.get(film.user_id) : undefined,
          filmNumber: film?.id ? ordinals.get(film.id) ?? null : null,
          requestedDuration: film?.render_id ? engineData.durations.get(film.render_id) ?? null : null,
        })
      }
      const reviewedFilms = new Map<string, MonitorFilm>()
      for (const review of reviews) {
        const matchedFilm = byVideo.get(review.link)
        if (matchedFilm?.user_id && blockedUsers.has(matchedFilm.user_id)) continue
        const film = render(matchedFilm, review)
        if (!reviewedFilms.has(film.id)) reviewedFilms.set(film.id, film)
      }
      const visibleRecent = videos.filter(f => !f.user_id || !blockedUsers.has(f.user_id))
      return { recent: visibleRecent.map(f => render(f,byReview.get(f.video_url))), reviews: [...reviewedFilms.values()], checked: new Date().toISOString() }
    })
    // Only a new film or reviewer revision invalidates the one-minute summary.
    // Concurrent readers of the same revision share the same promise.
    const revision = filmNoteRevision(snapshot)
    if (statsRevision !== revision) {
      statsRevision = revision
      statsCache = createLiveCache<StatsBundle>(60_000)
    }
    const resolvedStats = await statsCache.get(loadStats).catch(() => null)
    return NextResponse.json({
      ...snapshot,
      noteStats: resolvedStats?.noteStats ?? null,
      engineWindows: resolvedStats?.engineWindows ?? null,
      ordinalDurationStats: resolvedStats?.ordinalDurationStats ?? null,
    }, { headers })
  } catch { return NextResponse.json({ error: 'Could not read film scores' }, { status: 502, headers }) }
}
