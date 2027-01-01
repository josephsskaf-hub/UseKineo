import { createClient } from '@supabase/supabase-js'
import { createHash } from 'node:crypto'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { renderProfile } from '@/lib/renderProfile'
import { checkCreatomateQuota, readQuota } from '@/lib/creatomateQuota'
import { depoisDaResposta } from '@/lib/posResposta'

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
}

export async function pauseTest(owner: { email?: string | null; userId?: string }) {
  if (owner.email && !contaDaCasaExata(owner.email)) return false
  const db = admin()
  if (!db) return false
  const email = owner.email ?? (owner.userId
    ? (await db.from('profiles').select('email').eq('id', owner.userId).maybeSingle()).data?.email : null)
  if (!contaDaCasaExata(email)) return false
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
  for (let n = 0; n < 3; n++) {
    try {
      const { error } = await db.from('events').upsert(row, { onConflict: 'id', ignoreDuplicates: true })
      if (!error) {
        const check = () => checkCreatomateQuota(db)
        if (!depoisDaResposta('creatomate-quota', check)) void check()
        return
      }
    } catch { /* Same key on retry. */ }
  }
  console.error('[creatomate] usage record unavailable', id)
}
