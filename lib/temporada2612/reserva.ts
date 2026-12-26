import type { SupabaseClient } from '@supabase/supabase-js'

/** Só estes começos podem ser episódio de temporada: o id que o banco dá ao episódio, ou a retomada de um filme guardado. Conta sem nenhum deles não faz consulta nova. */
const PODE_SER = /^(?:serie-season-|parked-)/
/** TEMPORADA-2612 — das gerações dadas, quais são episódio de temporada desta conta. O crédito delas é da reserva do episódio: não conta como crédito preso da pessoa, e não
 *  pode barrar um filme avulso. Sem a tabela, ou sem leitura, nenhuma: a conta fica como sempre foi. */
export async function geracoesDaTemporada2612(db: SupabaseClient, conta: string, geracoes: readonly string[]): Promise<Set<string>> {
  const ids = [...new Set(geracoes.filter(g => PODE_SER.test(g)))].slice(0, 100), achadas = new Set<string>()
  if (!ids.length) return achadas
  for (const campo of ['generation_id', 'holding_generation'] as const) try {
    const { data, error } = await db.from('season_runs').select(campo).eq('user_id', conta).in(campo, ids)
    if (!error) for (const r of (data ?? []) as Record<string, string | null>[]) if (r[campo]) achadas.add(r[campo]!)
  } catch { /* fica como sempre foi */ }
  return achadas
}
/** Os débitos que saíram do saldo da pessoa: sem os de temporada. */
export async function debitosDoSaldo2612<T extends { render_id?: string | null }>(db: SupabaseClient, debitos: readonly T[]): Promise<T[]> {
  const ids = debitos.flatMap(d => d.render_id ?? [])
  if (!ids.length) return [...debitos]
  try {
    const { data, error } = await db.from('season_charges').select('render_id').in('render_id', ids)
    const deTemporada = new Set(error ? [] : ((data ?? []) as { render_id: string }[]).map(x => x.render_id))
    return debitos.filter(d => !d.render_id || !deTemporada.has(d.render_id))
  } catch { return [...debitos] }
}
