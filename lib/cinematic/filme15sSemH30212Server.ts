// KINEO-FILME-15S-SEM-H3-0212 — o lado do banco da porta (só o servidor, com o admin de service role). Nada aqui chama a fal nem debita crédito.
import { createHash, randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { FILME_15S_KLING4_EVENTO_0212, FILME_15S_KLING4_TETO_DIA_0212, FILME_15S_MOTOR_EVENTO_0212, FILME_15S_KLING4_DEVOLVIDO_0212, inicioDoDiaUtc0212, fimDoDiaUtc0212, kling4DaPortaProvou0212 } from '@/lib/cinematic/filme15sSemH30212' // etapa 2: + o devolvido · etapa 3: a prova da própria linha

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
 * etapa 3 [revisor 02/12]: em vez da contagem, a leitura traz os ids do dia do PRÓPRIO evento (created_at do banco, janela [início, fim) do dia UTC, ordem
 * created_at e id, limite teto+1) e só passa quem vê a PRÓPRIA linha e no máximo `teto` linhas. Leitura defasada que não traz a própria linha = desiste
 * (antes, uma contagem de 10 sem a própria linha passava). Sem created_at do banco = desiste.
 */
export async function reservarKling4DaPorta0212(db: Db, i: { userId: string; generationId: string; origem: 'nascimento' | 'queda_do_gemini'; teto?: number; agoraMs?: number; unica?: boolean }): Promise<{ ok: boolean; usados: number | null }> {
  // Dois polls podem consultar a onda antes da disputa do claim. Ambos devem ver a mesma vaga.
  const id = i.unica ? idDoSeloDoFilme15s0212(i.userId, 'onda:' + i.generationId) : randomUUID()
  const metadata = { generation_id: i.generationId, origem: i.origem, etapa: 2 }
  let criadoMs = NaN, jaExistia = false
  try {
    const r = await db.from('events').insert({ id, name: FILME_15S_KLING4_EVENTO_0212, user_id: UUID.test(i.userId) ? i.userId : null, path: '/api/generate-video-cinematic', session_id: i.generationId.slice(0, 64), metadata })
      .select('created_at').single()
    if (i.unica && r.error?.code === '23505') {
      const existente = await db.from('events').select('created_at').eq('id', id)
        .eq('name', FILME_15S_KLING4_EVENTO_0212).eq('user_id', i.userId).maybeSingle()
      if (existente.error || !existente.data) return { ok: false, usados: null }
      criadoMs = Date.parse(existente.data.created_at)
      jaExistia = true
    } else if (r.error) return { ok: false, usados: null }
    else criadoMs = Date.parse(String((r.data as { created_at?: unknown } | null)?.created_at ?? ''))
  } catch { return { ok: false, usados: null } }
  const teto = i.teto ?? FILME_15S_KLING4_TETO_DIA_0212
  const ids = Number.isFinite(criadoMs) ? await idsDoDiaDaPorta0212(db, criadoMs, teto + 1) : null // o dia do PRÓPRIO evento (o relógio do banco) · etapa 3
  const contagem = ids ? ids.length : null
  const usados = ids ? Math.max(0, ids.length - (ids.includes(id) ? 1 : 0)) : null
  if (ids && kling4DaPortaProvou0212(ids, id, teto)) return { ok: true, usados }
  // A vaga que outra consulta gravou pode já ter virado envio: só quem inseriu devolve.
  if (!jaExistia) try { await db.from('events').update({ name: FILME_15S_KLING4_DEVOLVIDO_0212, metadata: { ...metadata, devolvido: true, contagem, viu_a_propria: !!ids?.includes(id) } }).eq('id', id) } catch { /* fica contado: o lado seguro */ }
  return { ok: false, usados }
}

/** etapa 3: os ids do teto do Kling 4 no dia UTC de `diaMs` (ordem created_at e id, até `limite`). Erro = null. */
export async function idsDoDiaDaPorta0212(db: Db, diaMs: number, limite: number): Promise<string[] | null> {
  try {
    const r = await db.from('events').select('id').eq('name', FILME_15S_KLING4_EVENTO_0212).gte('created_at', inicioDoDiaUtc0212(diaMs)).lt('created_at', fimDoDiaUtc0212(diaMs))
      .order('created_at', { ascending: true }).order('id', { ascending: true }).limit(limite)
    return r.error || !Array.isArray(r.data) ? null : (r.data as { id?: unknown }[]).map((x) => String(x?.id ?? ''))
  } catch { return null }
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
