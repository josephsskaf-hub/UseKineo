import type { SupabaseClient } from '@supabase/supabase-js'
import { normalizeAspect } from '@/lib/aspect'
import { cinematicClaimId, CINEMATIC_CLAIM_EVENT } from '@/lib/cinematic/claim'
import { folhaDoEpisodio3112 } from '@/lib/cinematic/folhaDoEpisodio3112'
import { COMPOSE_CLAIM_EVENT } from '@/lib/composeClaim'
import { uuidFrom } from '@/lib/freeRedo/core'

export const FOTO_DO_MESMO_FILME_3112: 'off' | 'public' = 'public'

// Only the immutable copies made for the owner. This path cannot extract frames or write to storage.
export async function quadroDaOferta(db: SupabaseClient, user: string, render: string, generation: unknown) {
  if (!render) return null
  const signal = AbortSignal.timeout(4_000)
  return Promise.race([lerQuadro(db, user, render, generation, signal),
    new Promise<null>(resolve => signal.addEventListener('abort', () => resolve(null), { once: true }))])
}

async function lerQuadro(db: SupabaseClient, user: string, render: string, generation: unknown, signal: AbortSignal) {
  try {
    const name = 'quadros_do_filme_3112'
    const { data, error } = await db.from('events').select('metadata')
      .eq('id', uuidFrom(name + ':' + user + ':' + render)).eq('user_id', user).eq('name', name).maybeSingle()
    const m = data?.metadata
    if (error || m?.render_id !== render || !m.generation_id || (generation && generation !== m.generation_id) ||
        !Array.isArray(m.quadros)) return null
    const base = db.storage.from('renders').getPublicUrl('images/' + user + '/episodes/').data.publicUrl
    const frames: { url: string; t: number | null }[] = m.quadros.slice(0, 6)
    // Equal timestamps in different blocks favour the last block.
    const time = (t: number | null) => typeof t === 'number' && Number.isFinite(t) ? t : -1
    for (const frame of frames.reverse().sort((a,b) => time(b?.t) - time(a?.t))) {
      if (signal.aborted) return null
      if (typeof frame?.url !== 'string' || !frame.url.startsWith(base) || !/^[a-f0-9]{64}$/.test(frame.url.slice(base.length))) continue
      const image = await folhaDoEpisodio3112(db, user, frame.url, true)
      if (image?.copia === 'existente') return image.url
    }
  } catch { /* The text preview remains available. */ }
  return null
}

// Samples have no checkout intent. Read the same original aspect as the offer.
export async function origemDaAmostra(db: SupabaseClient, user: string, render: string) {
  const { data, error } = await db.from('events').select('session_id,metadata').eq('user_id', user)
    .eq('name', COMPOSE_CLAIM_EVENT).eq('metadata->>render_id', render)
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  const generation = data?.metadata?.generation_id || data?.session_id
  if (error || typeof generation !== 'string' || !generation) return null
  const birth = await db.from('events').select('metadata').eq('user_id', user).eq('name', CINEMATIC_CLAIM_EVENT)
    .eq('id', cinematicClaimId(user, generation)).maybeSingle()
  const response = birth.data?.metadata?.response
  return birth.error || !response ? null : { generation, aspect: normalizeAspect(response.aspect) }
}
