// TEMPORADA-2612 — temporadas pagas que precisam de gente: paradas por falha, ou com o pagamento contestado. A contestada espera
// resposta mesmo depois de entregue inteira; a que parou porque o dinheiro já voltou não espera ninguém.
import type { SupabaseClient } from '@supabase/supabase-js'
import { ORDERS } from './pedido'

export type TemporadaParada = { conta: string; pedido: string; motivo: string; prontos: number; total: number; desde: string }
const TETO = 50
/** Só ids curtos e contas de episódio: nem o nome da história nem o e-mail saem daqui. */
export async function temporadasParadas(db: SupabaseClient): Promise<TemporadaParada[]> {
  const { data, error } = await db.from(ORDERS).select('id, user_id, pause_reason, episodes_delivered, episodes_total, updated_at').not('stripe_session_id', 'is', null).or('and(status.eq.paused,or(pause_reason.is.null,pause_reason.neq.refunded)),and(status.eq.completed,pause_reason.eq.disputed)').order('updated_at', { ascending: true }).range(0, TETO - 1)
  if (error) throw new Error(error.message)
  return ((data ?? []) as { id: string; user_id: string; pause_reason: string | null; episodes_delivered: number; episodes_total: number; updated_at: string }[])
    .map(p => ({ conta: p.user_id.slice(0, 8), pedido: p.id.slice(0, 8), motivo: p.pause_reason ?? '', prontos: p.episodes_delivered, total: p.episodes_total, desde: p.updated_at }))
}
