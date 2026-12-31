import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { inicioDoDiaUtc0212, fimDoDiaUtc0212 } from './filme15sSemH30212'
import { KLING4_FAL_MILLIUSD_PER_SECOND } from '../kling4PaidPolicy'

export type Identidade3112 = { db: SupabaseClient; secret: string; userId: string; generationId: string }
const RESERVA = 'kling4_longo_reserva_3112'
export function id3112(a: Identidade3112, bloco: number, fase: string, pedido = '') {
  const h = createHash('sha256').update(JSON.stringify(['longo3112', a.userId, a.generationId, bloco, fase, pedido])).digest('hex')
  return [h.slice(0,8), h.slice(8,12), h.slice(12,16), h.slice(16,20), h.slice(20,32)].join('-')
}

// Insere antes da leitura global. A última reserva aceita precisa ver todas as anteriores.
// A mesma posição reaproveita a reserva se o servidor morreu antes de marcar o POST.
export async function reservarLongo3112(a: Identidade3112, bloco: number, segundos: number, vidu = false) {
  const id = id3112(a, bloco, vidu ? 'vidu' : RESERVA)
  const custo = segundos * (vidu ? 95 : KLING4_FAL_MILLIUSD_PER_SECOND)
  if (!Number.isInteger(segundos) || segundos < 3 || segundos > 15) return false
  try {
    const r = await a.db.from('events').insert({ id, name: RESERVA, user_id: a.userId, session_id: a.generationId,
      path: '/api/cinematic-clip-status', metadata: { bloco, custo } })
    if (r.error && r.error.code !== '23505') return false
    const propria = await a.db.from('events').select('created_at').eq('id', id).eq('name', RESERVA).maybeSingle()
    const dia = Date.parse(propria.data?.created_at)
    if (propria.error || !Number.isFinite(dia) || inicioDoDiaUtc0212(dia) !== inicioDoDiaUtc0212(Date.now())) return false
    // 71 blocos de 3 s já excedem US$ 20. Leitura truncada nunca autoriza.
    const q = await a.db.from('events').select('id,metadata', { count: 'exact' }).eq('name', RESERVA)
      .gte('created_at', inicioDoDiaUtc0212(dia)).lt('created_at', fimDoDiaUtc0212(dia)).limit(72)
    if (!q.error && q.data && q.count === q.data.length && q.data.some(x => x.id === id && x.metadata?.custo === custo) &&
        q.data.every(x => Number.isSafeInteger(x.metadata?.custo) && x.metadata.custo >= 3 * 95) &&
        q.data.reduce((s, x) => s + x.metadata.custo, 0) <= 20_000) return true
    await a.db.from('events').update({ name: 'kling4_longo_negado_3112' }).eq('id', id).eq('name', RESERVA)
  } catch { /* sem prova, sem Kling */ }
  return false
}
