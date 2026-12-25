import type { SupabaseClient } from '@supabase/supabase-js'
import { isInternalEmail } from '@/lib/internalAccounts'
import { readAll } from '@/lib/supabase/readAll'
import { filmesEmVooDasClaims, JANELA_EM_VOO_MS } from '@/lib/renders/emVoo0912'
import { visitPage } from '@/lib/visitPage'
import { readFilmBatches, readReviewerFilmNotes } from './filmNotesRead'
import { temaCurto } from './filmeEmVoo'

type Db = Pick<SupabaseClient, 'from'>
const route = '/api/admin/ao-vivo'
const minute = 60_000
const browserEvents = ['visit_page_seen', 'visit_tab_hidden', 'visit_active_heartbeat']
const cinematic = 'cinematic_submission_claim'
const compose = 'compose_submission_claim'
const opened = 'generation_attempt_opened'
const failed = 'generation_stage_error'
export const jobNames = [compose, cinematic, opened, failed]
export const jobColumns = 'user_id,session_id,created_at,path,name,status:metadata->>status,generation:metadata->>generation_id,render:metadata->>render_id,topic:metadata->>topic,hint:metadata->>topic_hint,duration:metadata->>duration,dry:metadata->>dry_run,rejection:metadata->quality_rejection,retry:metadata->scene_retry,terminal:metadata->>terminal'
type Signal = {
  user_id: string; session_id: string; name: string; path: string; created_at: string
  is_bot: string; doc: string
}
type Profile = { id: string; email: string; signup_country: string | null; last_country: string | null }
export type Job = {
  user_id: string; session_id: string; created_at: string; path: string; name: string
  status?: string; render?: string; generation?: string; topic?: string; hint?: string
  duration?: string; dry?: string; rejection?: boolean; retry?: boolean; terminal?: string
}
type Video = {
  id: string; user_id: string; title: string | null; topic: string | null; duration: number | null
  render_id: string | null; video_url: string | null; final_video_url: string | null; created_at: string
}
type Clip = { title: string; seconds: number | null; at: number }
export type Work = Clip & { stage: 'Cenas' | 'Montagem' }
type Grade = { score: number; source: 'Gemini' | 'Claude' }
export type LivePerson = {
  id: string; email: string; country: string | null; page: string; hidden: boolean; signal: number
  work: Work[]; last: (Clip & { grade: Grade | null; ambiguous: boolean }) | null
}
export type LiveSnapshot = { at: number; people: LivePerson[]; unavailable: { videos: boolean; work: boolean; grades: boolean } }

function presence(rows: Signal[], now: number) {
  // The newest signal belongs to a particular tab, never to the whole account.
  const tabs = new Map<string, Signal>()
  for (const row of rows) {
    const t = Date.parse(row.created_at)
    const path = visitPage(row.path)
    if (!path || !row.user_id || !row.session_id || row.is_bot !== 'false' ||
      !/^[a-f0-9-]{36}$/i.test(row.doc) || !browserEvents.includes(row.name) ||
      !(t >= now - 5 * minute && t <= now)) continue
    const key = JSON.stringify([row.user_id, row.session_id, row.doc])
    const prev = tabs.get(key)
    if (!prev || t > Date.parse(prev.created_at) || (t === Date.parse(prev.created_at) && row.name === 'visit_tab_hidden')) {
      tabs.set(key, { ...row, path })
    }
  }
  const users = new Map<string, Pick<LivePerson, 'signal' | 'page' | 'hidden'>>()
  for (const row of tabs.values()) {
    const old = users.get(row.user_id)
    const hidden = row.name === 'visit_tab_hidden'
    const signal = Date.parse(row.created_at)
    if (!old || (old.hidden && !hidden) || (old.hidden === hidden && signal > old.signal)) {
      users.set(row.user_id, { page: row.path, hidden, signal })
    }
  }
  return users
}

function clip(title: unknown, duration: unknown, at: string): Clip {
  const seconds = Number(duration)
  const short = typeof title === 'string' ? title.replace(/https?:\/\/\S+/gi, '…').replace(/\[Pexels:.*$/i, '').replace(/^\s*(HOOK|PAYOFF):\s*/i, '') : ''
  return { title: temaCurto(short) || 'Sem título', at: Date.parse(at), seconds: seconds > 0 && Number.isFinite(seconds) ? Math.round(seconds) : null }
}

// Use the same generation identities and lifecycle as /api/renders/in-flight.
// Never infer that a failure belongs to an attempt just because the user has one.
export function running(jobs: Job[], finished: Set<string>): Work[] {
  const claims = jobs.filter(j => j.session_id && (!j.generation || j.generation === j.session_id))
  const cuts = claims.filter(j => j.name === compose && j.path === '/api/compose')
  const scenes = claims.filter(j => j.name === cinematic && j.path === '/api/generate-video-cinematic')
  const project = (j: Job) => ({
    session_id: j.session_id, created_at: j.created_at,
    metadata: { status: j.status, render_id: j.render, quality_rejection: j.rejection, scene_retry: j.retry },
  })
  const live = filmesEmVooDasClaims({
    compose: cuts.map(project),
    cinematic: scenes.map(project),
    falhas: jobs.filter(j => j.name === failed && j.terminal !== 'false').map(j => ({
      created_at: j.created_at, metadata: {
        generation_id: j.generation || (j.render && cuts.find(c => c.render === j.render)?.session_id),
      },
    })),
    renderIdsProntos: cuts.flatMap(j => j.render && finished.has(j.user_id + '/' + j.render) ? [j.render] : []),
  })
  const work: Work[] = []
  for (const task of live) {
    const montage = task.stage === 'final_cut'
    const j = (montage ? cuts : scenes).find(x => x.session_id === task.id)
    const start = claims.find(x => x.name === opened && x.session_id === task.id)
    if (!j || j.dry === 'true' || start?.dry === 'true') continue
    work.push({ ...clip(j.topic || start?.hint, j.duration ?? start?.duration, j.created_at),
      stage: montage ? 'Montagem' : 'Cenas' })
  }
  return work
}

function links(film: Video) {
  return [...new Set([film.video_url, film.final_video_url].filter((url): url is string => !!url?.trim()))]
}

async function latest(db: Db, ids: string[], until: string) {
  // A prolific owner cannot crowd anyone out. Remove owners found in each
  // bounded batch and repeat only when the batch was full. No age limit.
  const films = await readFilmBatches(ids, async batch => {
    const found = new Map<string, Video>()
    let missing = batch
    while (missing.length) {
      const { data, error } = await db.from('videos')
        .select('id,user_id,render_id,created_at,title,topic,duration,video_url,final_video_url')
        .in('user_id', missing).eq('status', 'completed').lte('created_at', until)
        .or('video_url.not.is.null,final_video_url.not.is.null')
        .order('created_at', { ascending: false }).order('id', { ascending: true }).limit(40)
      if (error || !data) throw new Error('videos')
      for (const row of data as Video[]) {
        if (!found.has(row.user_id) && links(row).length) found.set(row.user_id, row)
      }
      const rest = missing.filter(id => !found.has(id))
      if (data.length < 40) break
      if (rest.length === missing.length) throw new Error('Invalid video URLs')
      missing = rest
    }
    return [...found.values()]
  })
  return films
}

async function reviewed(db: Db, films: Video[]) {
  const notes = await readReviewerFilmNotes(db, films.flatMap(links), route)
  // A reviewer link can be present on multiple videos, including inactive owners.
  const owners = new Map<string, Set<string>>()
  await Promise.all((['video_url', 'final_video_url'] as const).map(async field => {
    const matches = await readFilmBatches([...notes.keys()], async batch => (await readAll<Pick<Video,'id' | 'user_id' | typeof field>>(
      () => db.from('videos').select('id,user_id,' + field).in(field, batch) as never, { route, table: 'videos' })).data ?? [])
    for (const row of matches) {
      const url = row[field]
      if (!url) continue
      const set = owners.get(url) ?? new Set<string>()
      set.add(row.user_id + '/' + row.id)
      owners.set(url, set)
    }
  }))
  return new Map(films.map(film => {
    let grade: Grade | null = null
    let ambiguous = false
    for (const url of links(film)) {
      const note = notes.get(url)
      if (!note) continue
      const ids = owners.get(url)
      if (ids?.size !== 1 || !ids.has(film.user_id + '/' + film.id)) { ambiguous = true; continue }
      if (note.gemini) { grade = { source: 'Gemini', score: note.gemini.score }; break }
      if (note.claude && !grade) grade = { source: 'Claude', score: note.claude.score }
    }
    return [film.user_id, { grade, ambiguous: !grade && ambiguous }] as const
  }))
}

export async function finishedRenders(db: Db, jobs: Job[], until: string): Promise<Set<string>> {
  const renders = jobs.flatMap(j => j.name === compose && j.render ? [j.render] : [])
  const settled = await readFilmBatches(renders, async batch => (await readAll<{ user_id: string; render_id: string }>(() =>
    db.from('videos').select('user_id,render_id').in('render_id', batch).lte('created_at', until) as never,
  { route, table: 'videos' })).data ?? [])
  return new Set(settled.map(v => v.user_id + '/' + v.render_id))
}

export async function readLivePeople(db: Db, at: number): Promise<LiveSnapshot> {
  const until = new Date(at).toISOString()
  const signals = await readAll<Signal>(() => db.from('events')
    .select('user_id,session_id,name,path,created_at,is_bot:metadata->>is_bot,doc:metadata->>visit_document')
    .in('name', browserEvents).not('user_id', 'is', null).eq('metadata->>is_bot', 'false')
    .gte('created_at', new Date(at - 5 * minute).toISOString()).lte('created_at', until) as never,
  { route, table: 'events' })
  const users = presence(signals.data ?? [], at)
  const rows = await readFilmBatches([...users.keys()], async batch => (await readAll<Profile>(() =>
    db.from('profiles').select('id,email,signup_country,last_country').in('id', batch) as never,
  { route, table: 'profiles' })).data ?? [])
  const profiles = rows.filter(x => x.email && !isInternalEmail(x.email))
  const ids = profiles.map(row => row.id)
  const unavailable = { videos: false, work: false, grades: false }
  // Fail closed for identity. Media failures must not turn a present person
  // into an empty list, nor an unread score into a pending evaluation.
  const [delivered, active] = await Promise.all([
    latest(db, ids, until).then(async videos => {
      const grades = await reviewed(db, videos).catch(() => { unavailable.grades = true; return null })
      return new Map(videos.map(v => [v.user_id, {
        ...clip(v.title?.trim() || v.topic, v.duration, v.created_at),
        ...(grades?.get(v.user_id) ?? { grade: null, ambiguous: false }),
      }]))
    }).catch(() => { unavailable.videos = true; return null }),
    readFilmBatches(ids, async batch => (await readAll<Job>(() => db.from('events')
      .select(jobColumns)
      .in('name', jobNames).in('user_id', batch)
      .gte('created_at', new Date(at - JANELA_EM_VOO_MS).toISOString()).lte('created_at', until)
      .order('created_at', { ascending: false }) as never, { route, table: 'events' })).data ?? []).then(async jobs => {
      // Delivery of A must not cancel a concurrent B from the same account.
      return { jobs, finished: await finishedRenders(db, jobs, until) }
    }).catch(() => { unavailable.work = true; return null }),
  ])
  const people: LivePerson[] = profiles.map(p => {
    return { id: p.id, email: p.email, country: p.last_country || p.signup_country,
      ...users.get(p.id)!, work: active ? running(active.jobs.filter(j => j.user_id === p.id), active.finished) : [],
      last: delivered?.get(p.id) ?? null }
  })
  people.sort((a, b) => Number(a.hidden) - Number(b.hidden) ||
    Number(!!b.work.length) - Number(!!a.work.length) || b.signal - a.signal)
  return { at, people, unavailable }
}
