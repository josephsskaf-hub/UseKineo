import type { SupabaseClient } from '@supabase/supabase-js'
import { assinar0712, conferirAssinatura0712, fonteSemMarca, midiaDuravel0712, COPIA_LIMPA_NA_HORA_0101 } from '@/lib/copiaLimpa0712'
import { mediaUrlsOf, uuidFrom } from '@/lib/freeRedo/core'
import { depoisDaResposta } from '@/lib/posResposta'

const BUCKET = 'fontes-limpas'
const EVENT = 'copia_limpa_fonte_0101'
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY
type Source = Record<string, unknown>
type Archive = { script: string; signature: string; pending: boolean; approved: boolean; attempts?: number; last?: number; backup?: string; original?: string; fallback?: boolean }
const path = '/api/compose'
const durable = (url: string) => midiaDuravel0712(url, {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL, appUrl: process.env.NEXT_PUBLIC_APP_URL || 'https://www.usekineo.com',
})
const temporary = (url: string) => /^https:\/\/([a-z0-9-]+\.)*fal\.(media|run|ai)\//i.test(url)

// Only replace media fields. Keep captions, timing and the original free-redo source intact.
function replace(source: Source, urls: Map<string,string>) {
  const walk = (elements: unknown) => {
    if (!Array.isArray(elements)) return
    for (const e of elements) {
      if (['image','video','audio'].includes(e?.type) && urls.has(e.source)) e.source = urls.get(e.source)
      walk(e?.elements)
    }
  }
  walk(source.elements)
  return source
}

function record(user: string, render: string, source: Source, approved: boolean): Archive {
  const script = JSON.stringify(source)
  const signature = assinar0712(key(), ['source', user, render, script])
  if (!signature) throw Error('archive key')
  return { script, signature, pending: mediaUrlsOf(source).some(u => !durable(u) && !u.startsWith('private:')), approved,
    attempts: 0, backup: assinar0712(key(), ['original', user, render, script]) ?? undefined }
}

function read(user: string, render: string, m: Archive) {
  if (!conferirAssinatura0712(key(), ['source', user, render, m.script], m.signature)) throw Error('archive signature')
  return JSON.parse(m.script) as Source
}

export async function reportCopy(db: SupabaseClient, user: string, render: string, reason: string) {
  await db.from('events').insert({ name: 'copia_limpa_falha_0101', user_id: user, session_id: render, path, metadata: { reason } })
}

async function missingBucket(error: { message?: string } | null) {
  if (!/bucket.*(not found|does not exist|missing)/i.test(error?.message ?? '')) return
  await import('@/lib/founderAlert').then(m => m.alertFounderOnce({
    kind: 'clean_archive_missing', stripeSessionId: BUCKET, path,
    subject: 'Kineo · Arquivo de mídia indisponível', text: 'Verificar o balde privado ' + BUCKET,
  })).catch(() => {})
}

async function mirror(db: SupabaseClient, user: string, render: string, id: string, m: Archive) {
  const source = read(user, render, m)
  const urls = new Map<string,string>()
  const storage = db.storage.from(BUCKET)
  if (mediaUrlsOf(source).some(u => !durable(u) && !temporary(u) && !u.startsWith('private:'))) throw Error('archive external')
  const files = mediaUrlsOf(source).filter(temporary)
  const worker = async () => {
    while (files.length) {
      const url = files.pop()!
      const object = user + '/' + uuidFrom(render + ':' + url)
      const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20000), cache: 'no-store' })
      if (!res.ok || !res.body) throw Error('archive download')
      const contentType = res.headers.get('content-type') || 'application/octet-stream'
      const saved = await storage.upload(object, res.body, { contentType, upsert: false, duplex: 'half' })
      if (saved.error && !/already exists|duplicate/i.test(saved.error.message)) {
        await missingBucket(saved.error)
        throw Error('archive upload')
      }
      urls.set(url, 'private:' + object)
    }
  }
  await Promise.all([worker(), worker()])
  const saved = await db.from('events').update({ metadata: { ...record(user, render, replace(source, urls), m.approved), original: m.script, backup: m.backup } })
    .eq('id', id).eq('metadata->>signature', m.signature)
  if (saved.error) throw Error('archive write')
}

async function fallback(db: SupabaseClient, user: string, render: string, id: string, m: Archive) {
  const { prepareCopy } = await import('@/lib/filaLimpa0101')
  await prepareCopy(db, user, render, true, 0, undefined, true)
  await db.from('events').update({ metadata: { ...m, pending: false, fallback: true } }).eq('id', id).eq('metadata->>signature', m.signature)
}

async function attempt(db: SupabaseClient, user: string, render: string, id: string, m: Archive, born: number) {
  const now = Date.now()
  if (m.fallback || (m.last && now - m.last < 60000 && now - born < 1800000)) return
  if ((m.attempts ?? 0) >= 3 || now - born >= 1800000) return fallback(db, user, render, id, m)
  const next = { ...m, attempts: (m.attempts ?? 0) + 1, last: now }
  const claim = db.from('events').update({ metadata: next }).eq('id', id).eq('metadata->>signature', m.signature).eq('metadata->>pending','true')
  const { data } = await (m.attempts == null ? claim.is('metadata->>attempts', null) : claim.eq('metadata->>attempts', String(m.attempts))).select('id').maybeSingle()
  if (!data) return
  try { await mirror(db, user, render, id, next) }
  catch {
    await reportCopy(db, user, render, 'archive').catch(() => {})
    if (next.attempts >= 3 || !conferirAssinatura0712(key(), ['source', user, render, m.script], m.signature)) await fallback(db, user, render, id, next)
  }
}

export async function archiveFilm(db: SupabaseClient, user: string, render: string, source: Source, approved = false, transfer = false) {
  if ((!transfer && COPIA_LIMPA_NA_HORA_0101 !== 'on') || !fonteSemMarca(source)) return
  const id = uuidFrom(['archive', user, render, approved].join(':'))
  const metadata = record(user, render, source, approved)
  const saved = await db.from('events').insert({ id, name: EVENT, user_id: user, session_id: render, path, metadata })
  if (saved.error?.code === '23505') return
  if (saved.error) throw Error('archive write')
  if (metadata.pending) {
    const born = Date.now()
    const task = () => attempt(db, user, render, id, metadata, born)
    if (!depoisDaResposta('archive', task)) await task()
  }
}

async function original(db: SupabaseClient, user: string, render: string, live = false, timing?: { remaining?: number }) {
  const rows = await db.from('events').select('id,metadata,created_at').eq('user_id', user).eq('session_id', render).eq('name', EVENT).limit(2)
  if (rows.error) throw Error('archive read')
  const row = rows.data?.find(x => x.metadata.approved) ?? rows.data?.[0]
  if (!row) return null
  const m = row.metadata as Archive
  try {
    const source = read(user, render, m)
    const remaining = Date.parse(row.created_at) + 1800000 - Date.now()
    if (timing && (m.pending || m.fallback) && remaining > 0) timing.remaining = remaining
    return source
  }
  catch {
    if (!live && !m.fallback) await fallback(db, user, render, row.id, m)
    const script = m.original ?? m.script
    if (live && conferirAssinatura0712(key(), ['original', user, render, script], m.backup)) return JSON.parse(script) as Source
    return null
  }
}

export async function transferSource(db: SupabaseClient, owner: string, render: string, to: string, gift: string) {
  const source = await original(db, owner, render)
  if (!source) throw Error('gift archive')
  await archiveFilm(db, to, gift, source, false, true)
}

export async function archivedSource(db: SupabaseClient, user: string, render: string, live = false, timing?: { remaining?: number }) {
  const source = await original(db, user, render, live, timing)
  if (!source) return null
  const urls = new Map<string,string>()
  for (const url of mediaUrlsOf(source)) {
    if (durable(url) || ((live || timing?.remaining) && temporary(url))) continue
    if (!url.startsWith('private:')) return null
    const { data, error } = await db.storage.from(BUCKET).createSignedUrl(url.slice(8), 3600)
    if (!data?.signedUrl) {
      await missingBucket(error)
      const rows = await db.from('events').select('id,metadata').eq('user_id', user).eq('session_id', render).eq('name', EVENT).limit(2)
      const row = rows.data?.find(x => x.metadata.approved) ?? rows.data?.[0]
      const m = row?.metadata as Archive
      if (!live && m && !m.fallback) await fallback(db, user, render, row!.id, m)
      if (live && m?.original && conferirAssinatura0712(key(), ['original', user, render, m.original], m.backup)) {
        return fonteSemMarca(JSON.parse(m.original))
      }
      return null
    }
    urls.set(url, data.signedUrl)
  }
  return fonteSemMarca(replace(source, urls))
}

export async function retryArchives(db: SupabaseClient) {
  const { data } = await db.from('events').select('id,user_id,session_id,metadata,created_at').eq('name', EVENT)
    .eq('metadata->>pending', 'true').lt('created_at', new Date(Date.now() - 60000).toISOString())
    .order('created_at').limit(12)
  await Promise.all((data ?? []).map(r => attempt(db, r.user_id, r.session_id, r.id, r.metadata, Date.parse(r.created_at)).catch(() => {})))
}
