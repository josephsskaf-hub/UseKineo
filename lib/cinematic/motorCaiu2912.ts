import type { SupabaseClient } from '@supabase/supabase-js'
import type { ConsultaDoGemini } from './geminiNaEsteira2511'
import { recusaDeConteudo } from './recusaDoMotor2812'

export const MOTOR_CAIU_2912: 'public' | 'off' = 'public'
export const MOTOR_BOM_DE_NOVO_3012: 'public' | 'off' = 'public'
export const ESPERA_NARRADO_MS = 25_000
export const ESPERA_CORRIDA_MS = 45_000
export const SILENCIO_2912 = 150_000
export type Motor2912 = {
  vidu?: import('./reservaVidu3112').MarcaVidu
  primeiro: string
  conta?: boolean
  semCorrida?: boolean
  porta?: boolean
  reenvio?: 'enviando' | 'aceito' | 'incerto' | 'sem_pedido'
  reenviosFala?: number
  /** Os pedidos que o reenvio da fala já trocou. A aba pode estar com qualquer um deles. */
  anteriores?: string[]
  falhaFala?: { erro: string; apos: number; semSinal?: boolean }
  falhaNarrada?: { erro: string; apos: number }
  erroKling?: string
  erroOmni?: string
  erroTerceiro?: string
  segundaChance?: { apos: number } & (
    | { estado: 'espera' | 'incerto' | 'recusado' | 'falhou' }
    | { estado: 'enviando'; desde?: number }
    | { estado: 'aceito'; id: string; klingFalhou?: boolean }
  )
  desde?: number
  kling?: string
  inicioKling?: number
  entradaKling?: Record<string, unknown>
  semKling?: string
  vencedor?: 'omni' | 'kling4' | 'vidu_q4'
}

// Somente o grátis com reserva de 2355. A porta de assinantes tem orçamento próprio.
// Não tocar nos filmes anteriores à mudança, que já reservaram o custo no nascimento.
export function usaTeto2912(marker: Record<string, unknown>) {
  const m = marker.motor_2912 as Motor2912 | undefined
  return m?.conta === true && !m.porta && typeof marker.porta_0212 !== 'string'
}

export async function acertarTeto2912(
  args: { db: SupabaseClient; userId: string; generationId: string },
  resultado: 'reserve_race' | 'omni' | 'kling4' | 'both' | 'rejected_kling4' | 'cancelled_omni' | 'cancelled_kling4',
): Promise<boolean> {
  try {
    const { data, error } = await args.db.rpc('settle_kling4_trial', {
      p_job_id: args.generationId, p_user_id: args.userId, p_result: resultado,
    })
    // Sem confirmação da reserva, não enviar. Sem acerto, manter o teto cheio.
    return !error && data?.code === 'ok'
  } catch { return false }
}

export function erroFornecedor2912(c: ConsultaDoGemini): string | null {
  // Um 5xx da consulta deixa o pedido em aberto. Só repetir falha do trabalho.
  if (c.status !== 'failed') return null
  const s = c.erro ?? ''
  if (/http_4\d\d|422|recusa|moderation|content.policy|safety|invalid.request/i.test(s)) return null
  const http = /\bhttp_5\d\d\b/i.exec(s)?.[0]
  if (http) return http.toLowerCase()
  return null
}

// Uma resposta do fornecedor pode trazer 5xx no envelope e recusa no detalhe.
export function erroNarrado3012(c: ConsultaDoGemini, gratis = true) {
  // erroDaFal separa HTTP, tipo e mensagem. "downstream_service_unavailable"
  // no tipo não deve esconder a recusa explícita na mensagem.
  if (gratis && c.erro?.split(' · ').some(message => recusaDeConteudo({ message }))) return null
  if (/\b4\d\d\b|modera|content[ _-]?(?:filter|block|reject|checker|violation)|nsfw|unsafe|policy[ _-]violation/i.test(c.erro ?? '')) return null
  return erroFornecedor2912(c)
}

export async function cancelarKling2912(id: string, vidu = false, confirmar = false, ate?: number) {
  const key = process.env.FAL_KEY
  if (!key) return false
  const r = await fetch('https://queue.fal.run/' + (vidu ? 'fal-ai/vidu' : 'kling/v4') + '/requests/' + encodeURIComponent(id) + '/cancel', {
    method: 'PUT', headers: { Authorization: 'Key ' + key }, signal: AbortSignal.timeout(ate ? Math.max(1, Math.min(5000, ate - Date.now())) : 5000), cache: 'no-store',
  })
  if (!confirmar || !r.ok) return r.ok
  // Um aceite do pedido de cancelamento não confirma que o trabalho parou.
  const b = await r.json().catch(() => null)
  return b?.request_id === id && ['CANCELLED','CANCELED'].includes(b.status)
}
