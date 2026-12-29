import type { SupabaseClient } from '@supabase/supabase-js'
import { readAll } from '@/lib/supabase/readAll'
import { accountSuspended } from '@/lib/safety/accountSuspension'
import { quarantineObject, QUARANTINE_BUCKET } from '@/lib/safety/quarantine'
import type { ReportKind } from '@/lib/safety/report'

type Row = { id: string; created_at: string; user_id: string | null; name: string; metadata: Record<string, unknown> }
const assets = {
  video_url: 'vídeo original', final_video_url: 'vídeo final', enhanced_url: 'vídeo HD', thumbnail_url: 'capa',
}
type Asset = keyof typeof assets
const fields = Object.keys(assets) as Asset[]
type Film = { id: string; user_id: string; published_via?: string } & Partial<Record<Asset, string | null>>

function storageObject(src: string) {
  try {
    const url = new URL(src)
    const match = /^\/storage\/v1\/object\/public\/(renders|user-footage|avatars)\/(.+)$/.exec(url.pathname)
    if (url.origin !== new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin || !match) return null
    const path = decodeURIComponent(match[2])
    if (path.includes('..') || path.includes('\\') || path.startsWith('/')) return null
    return { bucket: match[1], path }
  } catch { return null }
}
const context = { table: 'events', route: '/admin/denuncias' }
const serious = new Set(['minor', 'minors', 'sexual/minors', 'minor_term', 'sexual_minors', 'sexual_deepfake',
  'sexual', 'real_person', 'real_person_blocked', 'hate', 'hate/threatening', 'violent_threat', 'threat', 'harassment/threatening'])
export function severeAccounts(rows: Row[]) {
  const counts = new Map<string, number>()
  for (const { user_id, metadata: m } of rows) {
    if (!user_id || !m) continue
    const reasons = Array.isArray(m.reasons) ? m.reasons : [m.reason, m.category]
    if (m.minors === true || reasons.some(r => serious.has(r))) counts.set(user_id, (counts.get(user_id) || 0) + 1)
  }
  return new Map([...counts].filter(([, n]) => n >= 3))
}

export async function reports(db: SupabaseClient) {
  const { data } = await readAll<Row>(() => db.from('events')
    .select('id,created_at,name,user_id,metadata').in('name', ['content_report', 'content_report_resolved'])
    .order('created_at', { ascending: true }), context)
  const closed = new Set(data!.filter(e => e.name === 'content_report_resolved').map(e => e.metadata.report_id))
  return data!.filter(e => e.name === 'content_report').map(e => ({
    id: e.id, date: e.created_at, code: String(e.metadata.code), kind: e.metadata.kind as ReportKind,
    details: String(e.metadata.details || ''), filmId: e.metadata.film_id as string | null,
    closed: closed.has(e.id),
  })).sort((a,b) => Number(a.closed) - Number(b.closed))
}

async function flagged(db: SupabaseClient) {
  const since = new Date(Date.now() - 86400000).toISOString()
  const { data } = await readAll<Row>(() => db.from('events').select('id,created_at,name,user_id,metadata')
    .eq('name', 'content_moderation_blocked').gte('created_at', since), context)
  return severeAccounts(data!)
}

async function films(db: SupabaseClient, ids: string[]) {
  const byId = new Map<string, Film>()
  for (let i = 0; i < ids.length; i += 60) {
    // Legacy rows may also have final_video_url. Never serialize the raw row.
    const result = await db.from('videos').select('*').in('id', ids.slice(i, i + 60))
    if (result.error) throw result.error
    for (const film of result.data) byId.set(film.id, film)
  }
  return byId
}

async function account(db: SupabaseClient, id: string) {
  const auth = await db.auth.admin.getUserById(id)
  if (auth.error?.status === 404) return { id, country: '—', suspended: false, missing: true }
  if (auth.error || !auth.data.user) throw new Error('Account unavailable')
  const profile = await db.from('profiles').select('last_country,signup_country').eq('id', id).maybeSingle()
  return { id, missing: false, country: profile.data?.last_country || profile.data?.signup_country || '—',
    suspended: accountSuspended(auth.data.user) }
}

export async function reviewQueue(db: SupabaseClient) {
  const list = await reports(db)
  const counts = await flagged(db)
  const history = await readAll<Row>(() => db.from('events').select('id,created_at,name,user_id,metadata')
    .in('name', ['content_account_suspended', 'content_account_reactivated']).order('created_at', { ascending: true }), context)
  const bans = new Set<string>()
  for (const e of history.data!) {
    const id = String(e.metadata.account_id)
    if (e.name === 'content_account_suspended') bans.add(id)
    else bans.delete(id)
  }
  const videos = await films(db, [...new Set(list.flatMap(r => r.filmId ? [r.filmId] : []))])
  const people = new Map<string, Awaited<ReturnType<typeof account>>>()
  for (const id of new Set([...counts.keys(), ...bans, ...[...videos.values()].map(v => v.user_id)])) {
    if (id) people.set(id, await account(db, id).catch(() => ({ id, country: '—', suspended: false, missing: true })))
  }
  return {
    reports: list.map(r => {
      const v = r.filmId ? videos.get(r.filmId) : null
      const pending = v?.published_via === 'quarantine' ? fields.flatMap(key => {
        const src = v[key]
        return src ? [{ label: assets[key], external: !storageObject(src) }] : []
      }) : []
      return { ...r, pending, owner: v ? people.get(v.user_id) ?? null : null,
        url: v && v.published_via !== 'quarantine' ? v.final_video_url || v.enhanced_url || v.video_url || null : null,
        removed: v?.published_via === 'quarantine' && pending.length === 0 }
    }),
    accounts: [...people.values()].filter(a => counts.has(a.id) || a.suspended)
      .map(a => ({ ...a, count: counts.get(a.id) ?? 0 })),
  }
}
export type Queue = Awaited<ReturnType<typeof reviewQueue>>

async function takeDown(db: SupabaseClient, film: Film) {
  const patch: Record<string, unknown> = { published_at: null, published_via: 'quarantine', status: 'failed' }
  const hide = await db.from('videos').update(patch).eq('id', film.id).eq('user_id', film.user_id).select('id').single()
  if (hide.error || !hide.data) throw new Error('Could not hide film')
  const moved = new Set<string>()
  const clear: Record<string, null> = {}
  let complete = true
  for (const field of fields) {
    const src = film[field]
    if (!src) continue
    const object = storageObject(src)
    if (!object) { complete = false; continue }
    const { bucket, path } = object
    if (moved.has(bucket + '/' + path)) { clear[field] = null; continue }
    try {
      const result = await quarantineObject(db, { bucket, path, label: film.id })
      if (!result.ok) {
        const split = result.to.lastIndexOf('/')
        const name = result.to.slice(split + 1)
        const check = await db.storage.from(QUARANTINE_BUCKET).list(result.to.slice(0, split), { search: name })
        if (check.error || !check.data.some(o => o.name === name) || !/not.?found|does not exist/i.test(result.error ?? '')) throw new Error('Move failed')
      }
      moved.add(bucket + '/' + path)
      clear[field] = null
    } catch { complete = false }
  }
  // Never put evidence back online on partial failure. Preserve only unresolved
  // links for retry and compare every original value before clearing any field.
  if (!Object.keys(clear).length) {
    if (!complete) throw new Error('Storage not confirmed')
    return
  }
  let query = db.from('videos').update(clear).eq('id', film.id).eq('published_via', 'quarantine')
  for (const key of fields) {
    const value = film[key]
    if (key in film) query = value == null ? query.is(key, null) : query.eq(key, value)
  }
  const done = await query.select('id').single()
  if (done.error || !done.data) throw new Error('File changed')
  if (!complete) throw new Error('Storage not confirmed')
}

const actions = { remove: 'content_film_quarantined', suspend: 'content_account_suspended',
  reactivate: 'content_account_reactivated', resolve: 'content_report_resolved' }
export type Action = keyof typeof actions

export async function moderate(db: SupabaseClient, actor: string, action: Action, target: string, reason: string) {
  if (!Object.hasOwn(actions, action)) return false
  const queue = await reviewQueue(db)
  const report = queue.reports.find(r => r.id === target)
  const owner = report ? report.owner : queue.accounts.find(a => a.id === target)
  if (action === 'remove' && (!report?.filmId || report.removed)) return false
  if (action === 'resolve' && (!report || report.closed)) return false
  if ((action === 'suspend' || action === 'reactivate') && (!owner || owner.missing || owner.id === actor || owner.suspended !== (action === 'reactivate'))) return false
  const metadata = { report_id: report?.id, film_id: report?.filmId, account_id: owner?.id, action, reason }
  const log = async (name: string) => {
    const audit = await db.from('events').insert({ name, user_id: actor, path: context.route, metadata }).select('id').single()
    if (audit.error || !audit.data) throw new Error('Audit failed')
  }
  if (action !== 'resolve') await log('content_action_requested')
  if (action === 'remove' && report?.filmId) {
    const v = (await films(db, [report.filmId])).get(report.filmId)
    if (!v || v.user_id !== owner?.id) return false
    await takeDown(db, v)
  }
  if (owner && (action === 'suspend' || action === 'reactivate')) {
    const result = await db.auth.admin.updateUserById(owner.id, { ban_duration: action === 'suspend' ? '876000h' : 'none' })
    if (result.error || result.data.user?.id !== owner.id) throw new Error('Auth failed')
  }
  await log(actions[action])
  return true
}
