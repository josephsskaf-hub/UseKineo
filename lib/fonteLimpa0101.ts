import type { SupabaseClient } from '@supabase/supabase-js'
import { assinar0712, conferirAssinatura0712, fonteSemMarca, midiaDuravel0712, COPIA_LIMPA_NA_HORA_0101 } from '@/lib/copiaLimpa0712'
import { mediaUrlsOf, uuidFrom } from '@/lib/freeRedo/core'
import { depoisDaResposta } from '@/lib/posResposta'

const BUCKET = 'fontes-limpas'
const EVENT = 'copia_limpa_fonte_0101'
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY
type Source = Record<string, unknown>
type Archive = { script: string; signature: string; pending: boolean; approved: boolean }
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
  return { script, signature, pending: mediaUrlsOf(source).some(temporary), approved }
}

function read(user: string, render: string, m: Archive) {
  if (!conferirAssinatura0712(key(), ['source', user, render, m.script], m.signature)) throw Error('archive signature')
  return JSON.parse(m.script) as Source
}

export async function reportCopy(db: SupabaseClient, user: string, render: string, reason: string) {
  await db.from('events').insert({ name: 'copia_limpa_falha_0101', user_id: user, session_id: render, path, metadata: { reason } })
}

async function mirror(db: SupabaseClient, user: string, render: string, id: string, m: Archive) {
  const source = read(user, render, m)
  const urls = new Map<string,string>()
  const storage = db.storage.from(BUCKET)
  const { error } = await db.storage.createBucket(BUCKET, { public: false })
  if (error && !/already exists|duplicate/i.test(error.message)) throw Error('archive bucket')
  const files = mediaUrlsOf(source).filter(temporary)
  const worker = async () => {
    while (files.length) {
      const url = files.pop()!
      const object = user + '/' + uuidFrom(render + ':' + url)
      const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20000), cache: 'no-store' })
      if (!res.ok || !res.body) throw Error('archive download')
      const contentType = res.headers.get('content-type') || 'application/octet-stream'
      const saved = await storage.upload(object, res.body, { contentType, upsert: false, duplex: 'half' })
      if (saved.error && !/already exists|duplicate/i.test(saved.error.message)) throw Error('archive upload')
      urls.set(url, 'private:' + object)
    }
  }
  await Promise.all([worker(), worker()])
  const saved = await db.from('events').update({ metadata: record(user, render, replace(source, urls), m.approved) })
    .eq('id', id).eq('metadata->>signature', m.signature)
  if (saved.error) throw Error('archive write')
}

export async function archiveFilm(db: SupabaseClient, user: string, render: string, source: Source, approved = false) {
  if (COPIA_LIMPA_NA_HORA_0101 !== 'on' || !fonteSemMarca(source)) return
  const id = uuidFrom(['archive', user, render, approved].join(':'))
  const metadata = record(user, render, source, approved)
  const saved = await db.from('events').insert({ id, name: EVENT, user_id: user, session_id: render, path, metadata })
  if (saved.error?.code === '23505') return
  if (saved.error) throw Error('archive write')
  if (metadata.pending) {
    const task = () => mirror(db, user, render, id, metadata).catch(() => reportCopy(db, user, render, 'archive'))
    if (!depoisDaResposta('archive', task)) await task()
  }
}

async function original(db: SupabaseClient, user: string, render: string) {
  const rows = await db.from('events').select('metadata').eq('user_id', user).eq('session_id', render).eq('name', EVENT).limit(2)
  if (rows.error) throw Error('archive read')
  const records = (rows.data ?? []).map(r => r.metadata as Archive)
  const m = records.find(x => x.approved) ?? records[0]
  return m ? read(user, render, m) : null
}

export async function transferSource(db: SupabaseClient, owner: string, render: string, to: string, gift: string) {
  const source = await original(db, owner, render)
  if (!source) throw Error('gift archive')
  await archiveFilm(db, to, gift, source)
}

export async function archivedSource(db: SupabaseClient, user: string, render: string) {
  const source = await original(db, user, render)
  if (!source) return null
  const urls = new Map<string,string>()
  for (const url of mediaUrlsOf(source)) {
    if (durable(url) || temporary(url)) continue
    if (!url.startsWith('private:')) return null
    const { data } = await db.storage.from(BUCKET).createSignedUrl(url.slice(8), 3600)
    if (!data?.signedUrl) throw Error('archive url')
    urls.set(url, data.signedUrl)
  }
  return fonteSemMarca(replace(source, urls))
}

export async function retryArchives(db: SupabaseClient) {
  const { data } = await db.from('events').select('id,user_id,session_id,metadata').eq('name', EVENT)
    .eq('metadata->>pending', 'true').lt('created_at', new Date(Date.now() - 90000).toISOString())
    .gte('created_at', new Date(Date.now() - 86400000).toISOString()).order('created_at', { ascending: false }).limit(3)
  for (const r of data ?? []) await mirror(db, r.user_id, r.session_id, r.id, r.metadata).catch(() => {})
}
