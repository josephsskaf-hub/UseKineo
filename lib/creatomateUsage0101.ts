import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { createHash } from 'node:crypto'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { renderProfile } from '@/lib/renderProfile'
import { checkCreatomateQuota, readQuota } from '@/lib/creatomateQuota'
import { depoisDaResposta } from '@/lib/posResposta'

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
}

export async function pauseTest(owner: { email?: string | null; userId?: string; verifiedHouse?: boolean }) {
  if (!owner.verifiedHouse && owner.email && !contaDaCasaExata(owner.email)) return false
  const db = admin()
  if (!db) return false
  if (!owner.verifiedHouse && !owner.email) {
    if (!owner.userId) return false
    const { data } = await db.from('profiles').select('email').eq('id', owner.userId).maybeSingle()
    if (!contaDaCasaExata(data?.email)) return false
  }
  const q = await readQuota(db)
  return !!q && q.percentUsed > 90
}

type Spec = Record<string, unknown>
export function renderFacts(source: Spec, accepted: Spec, seconds?: number | null) {
  const profile = renderProfile()
  const positive = (...values: unknown[]) => values.map(Number).find(v => Number.isFinite(v) && v > 0)
  return {
    width: positive(accepted.width, source.width, profile.width),
    height: positive(accepted.height, source.height, profile.height),
    fps: positive(accepted.frame_rate, source.frame_rate, profile.fps),
    seconds: positive(accepted.duration, source.duration, seconds) ?? null,
  }
}

function usageId(id: string) {
  const h = createHash('sha256').update('creatomate:accepted:' + id).digest('hex')
  return [h.slice(0,8), h.slice(8,12), '4' + h.slice(13,16), '8' + h.slice(17,20), h.slice(20,32)].join('-')
}

/** A clip can inherit its duration from the input file. Update the same event. */
export async function completeDuration(id: string, seconds: number) {
  if (!(seconds > 0)) return
  const db = admin()
  if (!db) return
  const key = usageId(id)
  const { data } = await db.from('events').select('metadata').eq('id', key)
    .eq('name', 'creatomate_accepted_0101').is('metadata->>seconds', null).maybeSingle()
  if (data?.metadata) await db.from('events').update({ metadata: { ...data.metadata, seconds } }).eq('id', key)
}

/** The supplier id is the unit of consumption, including re-exports. */
export async function acceptedRender(id: string, source: Spec, accepted: Spec, seconds?: number | null) {
  const db = admin()
  if (!db) return
  const key = usageId(id)
  const metadata = renderFacts(source, accepted, seconds)
  const row = { id: key, user_id: null, session_id: id, name: 'creatomate_accepted_0101', path: '/api/compose', metadata }
  const write = db.from('events').upsert(row, { onConflict: 'id', ignoreDuplicates: true })
  const { error } = await write.abortSignal(AbortSignal.timeout(2000))
  if (error) throw Error('usage record')
}

export function scheduleUsage(...args: Parameters<typeof acceptedRender>) {
  const record = async () => {
    try { await acceptedRender(...args) }
    catch { console.warn('[creatomate] usage unavailable', args[0]) }
  }
  if (!depoisDaResposta('creatomate-usage', record)) void record()
}

// Read only missing ids from the supplier. Preserve the time of the original submission.
export async function repairUsage(db: SupabaseClient) {
  const key = process.env.CREATOMATE_API_KEY
  if (!key) return
  const since = new Date(Math.max(Date.UTC(2027,0,1,21), Date.now() - 72 * 3600000)).toISOString()
  const [films, copies] = await Promise.all([
    db.from('videos').select('render_id,created_at').gte('created_at', since).order('created_at',{ascending:false}).limit(1000),
    db.from('events').select('metadata,created_at').eq('name','copia_limpa_0712_render').gte('created_at',since).limit(1000),
  ])
  const ids = new Map<string,string>()
  for (const row of films.data ?? []) if (row.render_id) ids.set(row.render_id, row.created_at)
  for (const row of copies.data ?? []) if (row.metadata?.render_limpo) ids.set(row.metadata.render_limpo, row.created_at)
  let budget = 10
  const all = [...ids.keys()].filter(id => /^[0-9a-f-]{36}$/i.test(id))
  // A missing or expired supplier id must not block older entries.
  if (all.length > budget) all.push(...all.splice(0, Math.floor(Date.now() / 60000) * budget % all.length))
  for (let offset = 0; offset < all.length && budget; offset += 80) {
    const group = all.slice(offset, offset + 80)
    const { data, error } = await db.from('events').select('id').in('id', group.map(usageId))
    if (error) break
    const seen = new Set(data?.map(r => r.id))
    for (const id of group) {
      if (seen.has(usageId(id))) continue
      if (!budget) break
      budget--
      try {
        const response = await fetch('https://api.creatomate.com/v1/renders/' + id, {
          headers: { Authorization: 'Bearer ' + key }, cache: 'no-store', signal: AbortSignal.timeout(2000),
        })
        if (!response.ok) continue
        const render = await response.json()
        if (render.id !== id || !render.duration) continue
        const created_at = render.created_at || ids.get(id)
        await db.from('events').upsert({ id: usageId(id), user_id:null, session_id:id, created_at,
          name:'creatomate_accepted_0101', path:'/api/compose', metadata:renderFacts(render.source ?? {}, render) },
          { onConflict:'id', ignoreDuplicates:true })
      } catch { /* Retry on the next sweep. */ }
    }
  }
  await checkCreatomateQuota(db)
}
