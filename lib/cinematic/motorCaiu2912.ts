import type { SupabaseClient } from '@supabase/supabase-js'
import type { ConsultaDoGemini } from './geminiNaEsteira2511'

export const MOTOR_CAIU_2912: 'public' | 'off' = 'public'
export const SILENCIO_2912 = 150_000
// Milésimos de dólar. A reserva final usa 3 cenas de 6, 7 ou 8 segundos
// a US$ 0,04/s (freeRedo/core). Não contar com desconto por cancelamento.
export function tetoMotor2912(cenas: readonly { clipSeconds?: number | null }[]) {
  const h3 = cenas.length === 3 ? cenas.reduce((s,c) => s + (c.clipSeconds ?? 6), 0) : 24
  return 4812 + 40 * (Number.isInteger(h3) && h3 >= 18 && h3 <= 24 ? h3 : 24)
}
export type Motor2912 = {
  primeiro: string
  teto?: number
  porta?: boolean
  reenvio?: 'enviando' | 'aceito' | 'incerto'
  desde?: number
  kling?: string
  inicioKling?: number
  entradaKling?: Record<string, unknown>
  semKling?: string
  vencedor?: 'omni' | 'kling4'
}

// O dia já recebeu 2355 da reserva original. O limite por linha do filme é 3140.
// Completar diretamente no contador do MESMO dia sob a trava de despacho. Uma
// disputa com a RPC de reserva ou devolução perde a comparação e relê o total.
// A parcela extra nunca é restituída em caso de envio incerto.
export async function reservarOmni2912(db: SupabaseClient, userId: string, job: string, teto: number): Promise<boolean> {
  if (!Number.isInteger(teto) || teto < 5532 || teto > 5772) return false
  const extra = teto - 2355
  try {
    const filme = await db.from('kling4_trial_films').select('request_day,reserved_milliusd,released_at,engine_used')
      .eq('user_id', userId).eq('job_id', job).maybeSingle()
    const f = filme.data
    if (filme.error || !f?.request_day || f.reserved_milliusd !== 2355 || f.released_at || f.engine_used) return false
    for (let i = 0; i < 3; i++) {
      const dia = await db.from('kling4_trial_days').select('reserved_milliusd').eq('request_day', f.request_day).maybeSingle()
      const n = dia.data?.reserved_milliusd
      if (dia.error || !Number.isInteger(n) || n < 2355 || n + extra > 60000) return false
      const gravou = await db.from('kling4_trial_days').update({ reserved_milliusd: n + extra })
        .eq('request_day', f.request_day).eq('reserved_milliusd', n).select('reserved_milliusd').maybeSingle()
      if (gravou.error) return false
      if (gravou.data?.reserved_milliusd === n + extra) return true
    }
  } catch { /* sem confirmação, não autorizar outro envio */ }
  return false
}

export function erroFornecedor2912(c: ConsultaDoGemini): string | null {
  const s = c.erro ?? ''
  if (/422|recusa|moderation|content.policy|safety|invalid.request/i.test(s)) return null
  const http = /\bhttp_5\d\d\b/i.exec(s)?.[0]
  if (http) return http.toLowerCase()
  if (/downstream_service_unavailable/i.test(s)) return 'downstream_service_unavailable'
  if (/\brede\b|network|fetch failed/i.test(s)) return 'rede'
  return c.apiFora || /api_fora/i.test(s) ? 'api_fora' : null
}

export async function cancelarKling2912(id: string) {
  const key = process.env.FAL_KEY
  if (!key) return false
  const r = await fetch('https://queue.fal.run/kling/v4/requests/' + encodeURIComponent(id) + '/cancel', {
    method: 'PUT', headers: { Authorization: 'Key ' + key }, signal: AbortSignal.timeout(5000), cache: 'no-store',
  })
  return r.ok
}
