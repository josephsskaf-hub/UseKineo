import type { SupabaseClient } from '@supabase/supabase-js'
import { paisQueCompra } from '@/lib/admin/painel/paisQueCompra'
import { kling4TrialReserveMilliusd } from '@/lib/kling4TrialBudget'

export const LIMITE_POR_GRUPO_3012 = true
const TETO_OUTROS_MILLIUSD = 20_000
type Filme = {
  country: string | null
  reserved_milliusd: number
  settled_milliusd: number | null
  race_reserved?: boolean
  released_at: string | null
}

export function grupoDoFilme(pais: string | null | undefined) {
  const iso = pais?.trim().toUpperCase()
  return !iso || !/^[A-Z]{2}$/.test(iso) || iso === 'XX' || paisQueCompra(iso) ? 'comprador' : 'outros'
}

export function cabeNoGrupo(filmes: readonly Filme[], reserva: number): boolean {
  const usado = filmes.reduce((soma, f) =>
    f.released_at == null && grupoDoFilme(f.country) === 'outros'
      ? soma + (f.settled_milliusd ?? (f.race_reserved ? 3584 : f.reserved_milliusd)) : soma, 0)
  return usado + reserva <= TETO_OUTROS_MILLIUSD
}

// A segunda chance da onda só sai depois de ver a própria reserva de corrida e
// as demais ainda não liquidadas. Uma leitura incompleta deixa o Kling sozinho.
export async function corridaCabe3112(db: SupabaseClient, pais: string | null, jobId: string, enviado: number) {
  if (!LIMITE_POR_GRUPO_3012 || grupoDoFilme(pais) === 'comprador') return true
  try {
    const { data, error, count } = await db.from('kling4_trial_films')
      .select('job_id,country,reserved_milliusd,settled_milliusd,released_at,race_reserved', { count: 'exact' })
      .eq('request_day', new Date(enviado).toISOString().slice(0, 10)).is('released_at', null).gt('reserved_milliusd', 0)
    return !error && Array.isArray(data) && data.length === count &&
      data.some(f => f.job_id === jobId && f.race_reserved === true) && cabeNoGrupo(data, 0)
  } catch { return false }
}

// A leitura não trava reservas concorrentes. A RPC continua sendo a autoridade do teto global.
export async function grupoCheio(db: SupabaseClient, pais: string | null, segundos?: number | null, jaReservou = false): Promise<boolean | null> {
  if (!LIMITE_POR_GRUPO_3012 || grupoDoFilme(pais) === 'comprador') return false
  // Depois da RPC, a própria linha já entra na soma. Não somar o mesmo valor duas vezes.
  const reserva = jaReservou ? 0 : kling4TrialReserveMilliusd(segundos)
  if (reserva === null) return false
  try {
    const { data, error } = await db.from('kling4_trial_films')
      .select('country,reserved_milliusd,settled_milliusd,released_at,race_reserved')
      .eq('request_day', new Date().toISOString().slice(0, 10))
      .is('released_at', null)
      .gt('reserved_milliusd', 0)
    return error || !Array.isArray(data) ? null : !cabeNoGrupo(data, reserva)
  } catch { return null }
}
