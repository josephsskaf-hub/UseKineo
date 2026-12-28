import type { SupabaseClient } from '@supabase/supabase-js'
import { idDaVez } from '@/lib/cronLease'

// LIMITES-2812 — um recorte por clipe de gesto. A linha em `events` tem id fixo pelo pedido (a chave primária é o juiz: de duas consultas juntas,
// uma envia) e guarda o id do recorte; as consultas seguintes devolvem o mesmo.
export const GESTURE_MATTE_EVENT = 'gesture_matte'
/** A consulta dura até 60 s: passado isso, quem ia enviar não está mais lá e outra consulta assume. */
const CLAIM_MS = 90_000

export type SavedMatte = { id: string; rawUrl: string | null }
const linha = (requestId: string) => idDaVez(`gesture-matte:${requestId}`)
const salvo = (metadata: unknown): SavedMatte | null => {
  const m = (metadata ?? {}) as { matte_request_id?: unknown; raw_video_url?: unknown }
  return typeof m.matte_request_id === 'string' ? { id: m.matte_request_id, rawUrl: typeof m.raw_video_url === 'string' ? m.raw_video_url : null } : null
}

/** O recorte que este clipe já tem. null = ainda não tem (ou não deu para ler). */
export async function savedMatte(db: SupabaseClient, requestId: string): Promise<SavedMatte | null> {
  const { data } = await db.from('events').select('metadata').eq('id', linha(requestId)).maybeSingle()
  return salvo(data?.metadata)
}

/** Envia o recorte uma vez só. 'busy' = outra consulta está enviando (ou o banco não gravou a vez); 'not_sent' = o fornecedor não aceitou. */
export async function matteOnce(db: SupabaseClient, a: { userId: string; requestId: string; rawUrl: string; submit: () => Promise<string | null> }): Promise<SavedMatte | 'busy' | 'not_sent'> {
  const id = linha(a.requestId)
  const metadata = { request_id: a.requestId, claimed_at: new Date().toISOString() }
  const nova = await db.from('events').insert({ id, user_id: a.userId, name: GESTURE_MATTE_EVENT, path: '/api/gesture-clip-status', metadata })
  if (nova.error) {
    if (nova.error.code !== '23505') return 'busy'
    const { data, error } = await db.from('events').select('metadata').eq('id', id).maybeSingle()
    if (error || !data) return 'busy'
    const pronto = salvo(data.metadata)
    if (pronto) return pronto
    const desde = String((data.metadata as { claimed_at?: unknown } | null)?.claimed_at ?? '')
    if (Date.now() - Date.parse(desde) < CLAIM_MS) return 'busy'
    const assumiu = await db.from('events').update({ metadata }).eq('id', id).eq('metadata->>claimed_at', desde).select('id')
    if (assumiu.error || !assumiu.data?.length) return 'busy'
  }
  const matteId = await a.submit()
  if (!matteId) return 'not_sent'
  const { error } = await db.from('events').update({ metadata: { ...metadata, matte_request_id: matteId, raw_video_url: a.rawUrl } }).eq('id', id)
  if (error) console.error(`[gesture-clip-status] matte id not saved request=${a.requestId} matte=${matteId}:`, error.message)
  return { id: matteId, rawUrl: a.rawUrl }
}
