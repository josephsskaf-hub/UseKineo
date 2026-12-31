import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { CINEMATIC_CLAIM_EVENT, cinematicClaimId } from '@/lib/cinematic/claim'
import { isNonPayingAccount } from '@/lib/growth/filmReady60s'
import { kling4TetoEhRobo } from '@/lib/kling4GratisTeto'
import { CONTINUACAO_VERSION } from './continuacao2412'
import { FILM_COMPLETE_TARGET_SECONDS } from '@/lib/growth/filmComplete'

type Meta = Record<string, unknown>
const DRAFT = 'film15_continuation_draft', SLOT = 'film15_continuation_slot'
const PATH = '/api/film-complete/preview'
export const CEDO_POR_DIA = 40
export const ESCRITA_MS = 70_000
const hash = (s: string) => createHash('sha256').update(s).digest('hex')
function chave(s: string) {
  const h = hash('kineo:continuacao:2912:' + s)
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20, 32)].join('-')
}
const idDoFilme = (user: string, gen: string) => chave(JSON.stringify([user, gen]))
const dia = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export function impressao(script: string, pedido: object) {
  return { narration_hash: hash(script), request_hash: hash(JSON.stringify([CONTINUACAO_VERSION, FILM_COMPLETE_TARGET_SECONDS, pedido])) }
}

/** 'livre' may have the scenes written ahead. 'outra' keeps the writing on the screen, as before. */
export async function situacaoDaConta(db: SupabaseClient, user: string): Promise<'livre' | 'outra' | 'paga'> {
  const { data, error } = await db.from('profiles').select('plan,has_paid,trial_status').eq('id', user).maybeSingle()
  if (error || !data) return 'outra'
  if (!isNonPayingAccount({ plan: data.plan, hasPaid: data.has_paid })) return 'paga'
  return ['blocked', 'region_paid_only', 'card_required', 'on_request'].includes(data.trial_status) ? 'outra' : 'livre'
}
export const contaLivre = async (db: SupabaseClient, user: string) => await situacaoDaConta(db, user) === 'livre'

export async function nascimentoAtivo(db: SupabaseClient, user: string, gen: string) {
  if (!gen || kling4TetoEhRobo({ modoServico: false, generationId: gen })) return false
  const { data, error } = await db.from('events').select('id').eq('id', cinematicClaimId(user, gen))
    .eq('user_id', user).eq('name', CINEMATIC_CLAIM_EVENT).eq('metadata->>status', 'settled').maybeSingle()
  return !error && !!data
}

// Same transaction for the film and a global UTC slot. A collision consumes neither.
// Ambiguous result = no speculative call. A crashed worker cannot renew its own lease.
export async function reservarCedo(db: SupabaseClient, user: string, gen: string, now: () => number, fingerprint: ReturnType<typeof impressao>) {
  const id = idDoFilme(user, gen), day = dia(now())
  const slots = Array.from({ length: CEDO_POR_DIA }, (_, i) => chave(`slot:${day}:${i}`))
  const shift = parseInt(id.slice(0, 7), 16) % slots.length
  for (let i = 0; i < slots.length; i++) {
    const { data, error } = await db.from('events').select('id').in('id', [id, ...slots])
    if (error || !data) return null
    const used = new Set(data.map(x => x.id))
    const slot = slots.slice(shift).concat(slots.slice(0, shift)).find(k => !used.has(k))
    const start = now()
    if (!slot || used.has(id) || day !== dia(start)) return null
    const metadata = { generation_id: gen, ...fingerprint, start, state: 'writing' }
    const rows = [
      { id, user_id: user, path: PATH, name: DRAFT, metadata },
      { id: slot, user_id: user, path: PATH, name: SLOT, metadata: { day } },
    ]
    const saved = await db.from('events').insert(rows).select('id')
    if (saved.error?.code === '23505') continue
    if (saved.error || !rows.every(r => saved.data?.some(item => item.id === r.id))) return null
    return async (result: Meta) => {
      await db.from('events').update({ metadata: { ...metadata, ...result } }).eq('id', id)
        .eq('name', DRAFT).eq('user_id', user).eq('metadata->>state', 'writing')
    }
  }
  return null
}

// Seal the generation even when preview arrives BEFORE waitUntil's insert. Only the
// winning video may use the draft. Ordinary preview writes still use the intent CAS.
export async function abrirNaTela(db: SupabaseClient, user: string, gen: string, video: string, now: () => number) {
  const id = idDoFilme(user, gen)
  const row = () => db.from('events').select('metadata').eq('name', DRAFT).eq('user_id', user).eq('id', id)
  let { data, error } = await row().maybeSingle()
  if (!error && !data) {
    const saved = await db.from('events').insert({ id, user_id: user, path: PATH, name: DRAFT, metadata: { generation_id: gen, video, state: 'screen' } })
    if (!saved.error) return null
    if (saved.error.code !== '23505') throw new Error('continuation_lock_unavailable')
    ;({ data, error } = await row().maybeSingle())
  }
  const m = data?.metadata as Meta | undefined
  if (error || !m || m.generation_id !== gen) throw new Error('continuation_lock_unavailable')
  if (m.state === 'writing' && now() - Number(m.start) < ESCRITA_MS) return 'writing'
  if (m.video) return m.video === video ? m : null
  const next = { ...m, video, ...(m.state === 'writing' ? { state: 'expired' } : {}) }
  const bound = await db.from('events').update({ metadata: next }).eq('name', DRAFT).eq('user_id', user)
    .eq('id', id).eq('metadata->>state', m.state).is('metadata->>video', null).select('id').maybeSingle()
  if (bound.error) throw new Error('continuation_lock_unavailable')
  return bound.data ? next : 'writing'
}
