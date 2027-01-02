import type { SupabaseClient } from '@supabase/supabase-js'
import { composeClaimId, COMPOSE_CLAIM_EVENT, COMPOSE_CLAIM_PATH, validComposeGenerationId } from '@/lib/composeClaim'
import { FILME_15S_MOTOR_EVENTO_0212, FILME_15S_SEM_H3_0212_VERSAO } from '@/lib/cinematic/filme15sSemH30212'
import { idDoSeloDoFilme15s0212 } from '@/lib/cinematic/filme15sSemH30212Server'
import { verifiedFilmEngine } from '@/lib/engineLabel'
import { filmEngineUsed } from '@/lib/filmEngineUsed'
import { readAll } from '@/lib/supabase/readAll'
import { readFilmBatches } from './filmNotesRead'

type Db = Pick<SupabaseClient, 'from'>
type Film = { id: string; user_id: string; render_id: string | null; engine_used: string | null }
type Claim = { id: string; user_id: string; path: string; session_id: string; metadata: {
  render_id?: string; generation_id?: string; duration?: number; status?: string; quality?: string
} }
type Event = { id: string; user_id: string; path: string; session_id: string; metadata: Record<string, unknown> | null }
import { direto0201, type Direto0201 } from '@/lib/cinematic/motorPadrao0201'
export type Film15Receipt = { engine: Direto0201 | 'vidu_q4' | 'omni' | 'kling4' | 'h3_max_turbo'; costUsd: number | null; reserve: boolean }

const validDoor = new Set(['pago', 'gratis_repetido', 'casa'])

function readReceipt(row: Event, claim: Claim, film: Film): Film15Receipt | null {
  const generation = claim.session_id
  const md = row.metadata
  if (!md || row.user_id !== film.user_id || row.path !== '/api/generate-video-cinematic' ||
    row.session_id !== generation.slice(0, 64) || md.generation_id !== generation ||
    md.versao !== FILME_15S_SEM_H3_0212_VERSAO || md.seconds !== 15 ||
    typeof md.porta !== 'string' || !validDoor.has(md.porta) || md.cost_basis !== 'assumed_per_second') return null
  const engine = md.engine_used === 'gemini_omni_flash' ? 'omni' : md.engine_used
  if (!direto0201(engine) && engine !== 'vidu_q4' && engine !== 'omni' && engine !== 'kling4' && engine !== 'h3_max_turbo') return null

  // Persisted completed media wins over a birth/attempt event or legacy marker.
  const delivered = verifiedFilmEngine(film.engine_used)
  if (delivered && delivered !== engine) return null
  if (typeof md.modelo === 'string' && md.modelo) {
    const modeled = filmEngineUsed({ falModels: [md.modelo], falRequestIds: ['recorded'], authorizedCompletedUrls: ['recorded'] })
    if (modeled !== engine) return null
  } else if (!delivered || engine !== 'h3_max_turbo' || md.modelo !== null) return null

  const cost = md.cost_usd
  return { engine, costUsd: typeof cost === 'number' && Number.isFinite(cost) && cost >= 0 ? cost : null, reserve: engine === 'h3_max_turbo' }
}

/** Scope receipts to the one confirmed compose generation for each finished video and owner. */
export async function readFilm15Receipts(db: Db, films: readonly Film[], route: string): Promise<Map<string, Film15Receipt>> {
  const claims = await readFilmBatches(films.flatMap(film => film.render_id && film.user_id ? [film.render_id] : []), async batch =>
    (await readAll<Claim>(() => db.from('events').select('id,user_id,path,session_id,metadata')
      .eq('name', COMPOSE_CLAIM_EVENT).eq('metadata->>status', 'done')
      .in('metadata->>render_id', batch) as never, { route, table: 'events' })).data ?? [])
  const byRender = new Map<string, Claim | null>()
  for (const claim of claims) {
    const md = claim.metadata
    if (claim.path !== COMPOSE_CLAIM_PATH || !md?.render_id || md.status !== 'done' ||
      md.quality !== 'cinematic_ai' || md.duration !== 15 || !validComposeGenerationId(md.generation_id) ||
      claim.session_id !== md.generation_id || claim.id !== composeClaimId(claim.user_id, claim.session_id)) continue
    const key = JSON.stringify([claim.user_id, md.render_id])
    const prior = byRender.get(key)
    byRender.set(key, prior === undefined || prior?.id === claim.id ? claim : null)
  }
  const candidates = films.flatMap(film => {
    const claim = byRender.get(JSON.stringify([film.user_id, film.render_id]))
    return claim ? [{ film, claim, eventId: idDoSeloDoFilme15s0212(film.user_id, claim.session_id) }] : []
  })
  const events = await readFilmBatches(candidates.map(candidate => candidate.eventId), async batch =>
    (await readAll<Event>(() => db.from('events').select('id,user_id,path,session_id,metadata')
      .eq('name', FILME_15S_MOTOR_EVENTO_0212).in('id', batch) as never, { route, table: 'events' })).data ?? [])
  const byId = new Map(events.map(row => [row.id, row]))
  const receipts = new Map<string, Film15Receipt>()
  for (const { film, claim, eventId } of candidates) {
    const row = byId.get(eventId)
    const receipt = row && readReceipt(row, claim, film)
    if (receipt) receipts.set(film.id, receipt)
  }
  return receipts
}