// KINEO-FILME-15S-SEM-H3-0212 — o lado do banco da porta (só o servidor, com o admin de service role). Nada aqui chama a fal nem debita crédito.
import { createHash, randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { FILME_15S_KLING4_EVENTO_0212, FILME_15S_KLING4_TETO_DIA_0212, FILME_15S_MOTOR_EVENTO_0212, FILME_15S_KLING4_DEVOLVIDO_0212, inicioDoDiaUtc0212, kling4DaPortaPassou0212 } from '@/lib/cinematic/filme15sSemH30212' // etapa 2: + o devolvido e a contagem depois do insert

type Db = Pick<SupabaseClient, 'from'>
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu

/** Quantas quedas para o Kling 4.0 a porta já fez hoje (UTC). Erro = null (quem chama trata como teto estourado). */
export async function kling4DaPortaHoje0212(db: Db, agoraMs: number = Date.now()): Promise<number | null> {
  try {
    const r = await db.from('events').select('id', { count: 'exact', head: true }).eq('name', FILME_15S_KLING4_EVENTO_0212).gte('created_at', inicioDoDiaUtc0212(agoraMs))
    return r.error || typeof r.count !== 'number' ? null : r.count
  } catch { return null }
}

/**
 * O Kling 4.0 desta porta pode sair agora? KINEO-FILME-15S-SEM-H3-0212 etapa 2 [revisor 02/12: "conta e depois insere" deixava pedidos simultâneos passarem o
 * teto]: agora INSERE PRIMEIRO e conta DEPOIS (a contagem inclui o próprio evento); passou do teto = desiste e renomeia o próprio evento para
 * FILME_15S_KLING4_DEVOLVIDO_0212 (sai da contagem). Sem migration, só a tabela events. Pior caso: nenhum a mais que o teto no dia UTC do próprio evento —
 * todo pedido que passa já estava gravado antes de contar, então o ÚLTIMO a passar vê todos os que passaram (leitura depois da própria gravação, no mesmo
 * banco). O lado que sobra é o seguro: pedidos simultâneos na beirada podem TODOS desistir (o filme vai à reserva H3) e um renomear que falhou deixa a vaga
 * presa até o fim do dia. A contagem que não vê o próprio evento (0) ou falhou = desiste.
 */
export async function reservarKling4DaPorta0212(db: Db, i: { userId: string; generationId: string; origem: 'nascimento' | 'queda_do_gemini'; teto?: number; agoraMs?: number }): Promise<{ ok: boolean; usados: number | null }> {
  const id = randomUUID()
  const metadata = { generation_id: i.generationId, origem: i.origem, etapa: 2 }
  let criadoMs = NaN
  try {
    const r = await db.from('events').insert({ id, name: FILME_15S_KLING4_EVENTO_0212, user_id: UUID.test(i.userId) ? i.userId : null, path: '/api/generate-video-cinematic', session_id: i.generationId.slice(0, 64), metadata })
      .select('created_at').single()
    if (r.error) return { ok: false, usados: null }
    criadoMs = Date.parse(String((r.data as { created_at?: unknown } | null)?.created_at ?? ''))
  } catch { return { ok: false, usados: null } }
  const contagem = await kling4DaPortaHoje0212(db, Number.isFinite(criadoMs) ? criadoMs : i.agoraMs) // o dia do PRÓPRIO evento (o relógio do banco)
  const usados = typeof contagem === 'number' ? Math.max(0, contagem - 1) : null
  if (kling4DaPortaPassou0212(contagem, i.teto ?? FILME_15S_KLING4_TETO_DIA_0212)) return { ok: true, usados }
  try { await db.from('events').update({ name: FILME_15S_KLING4_DEVOLVIDO_0212, metadata: { ...metadata, devolvido: true, contagem } }).eq('id', id) } catch { /* fica contado: o lado seguro */ }
  return { ok: false, usados }
}

/** O id do evento único por filme (o mesmo desenho do free_film_engine_used: md5 do nome, da conta e do filme). */
export function idDoSeloDoFilme15s0212(userId: string, generationId: string): string {
  const h = createHash('md5').update(`${FILME_15S_MOTOR_EVENTO_0212}:${userId}:${generationId}`).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Grava (ou corrige) o evento único do filme. Repetir é seguro: o id é o mesmo. Melhor esforço: nunca lança. */
export async function gravarSeloDoFilme15s0212(db: Db, i: { userId: string; generationId: string; metadata: Record<string, unknown> | null }): Promise<boolean> {
  if (!i.metadata || !UUID.test(i.userId)) return false
  try {
    const r = await db.from('events').upsert({ id: idDoSeloDoFilme15s0212(i.userId, i.generationId), name: FILME_15S_MOTOR_EVENTO_0212, user_id: i.userId, path: '/api/generate-video-cinematic',
      session_id: i.generationId.slice(0, 64), metadata: i.metadata }, { onConflict: 'id' })
    return !r.error
  } catch { return false }
}
