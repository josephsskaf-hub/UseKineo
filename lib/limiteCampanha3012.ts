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

function usadoNoGrupo(filmes: readonly Filme[]) {
  return filmes.reduce((soma, f) =>
    f.released_at == null && grupoDoFilme(f.country) === 'outros'
      ? soma + (f.settled_milliusd ?? (f.race_reserved ? 3584 : f.reserved_milliusd)) : soma, 0)
}

export function cabeNoGrupo(filmes: readonly Filme[], reserva: number): boolean {
  const usado = usadoNoGrupo(filmes)
  return usado + reserva <= TETO_OUTROS_MILLIUSD
}

// O razão só aceita três valores fixos. Usar o maior
// entre o custo possível e o valor já retido, uma vez por geração do mesmo dia.
export async function cabemPerdas3112(db: SupabaseClient, pais: string | null, dia: string,
  corrida?: { jobId: string; conferir?: (limite: number) => boolean }, margemMilliusd = 0) {
  try {
    const perdas = await db.from('events').select('session_id,metadata', { count: 'exact' })
      .eq('name', 'reserva_vidu_3112').gte('created_at', dia)
    if (perdas.error || !perdas.data || perdas.data.length !== perdas.count) return false
    if (!perdas.data.length && !corrida && !margemMilliusd) return true
    const custos = new Map<string, number>()
    for (const p of perdas.data) {
      const custo = Math.round(10_000 * Math.max(Number(p.metadata?.custo_perdido_usd ?? 0),
        Number(p.metadata?.cost_usd ?? p.metadata?.custo_perdido_usd)))
      if (!Number.isSafeInteger(custo) || custo < 0) return false
      custos.set(p.session_id, Math.max(custos.get(p.session_id) ?? 0, custo / 10))
    }
    const q = await db.from('kling4_trial_films')
      .select('job_id,country,reserved_milliusd,settled_milliusd,released_at,race_reserved', { count: 'exact' })
      .eq('request_day', dia).gt('reserved_milliusd', 0)
    if (q.error || !q.data || q.data.length !== q.count) return false
    const filmes = q.data.map(f => ({ ...f, released_at: null, settled_milliusd: Math.max(custos.get(f.job_id) ?? 0,
      f.released_at ? 0 : f.settled_milliusd ?? (f.race_reserved ? 3584 : f.reserved_milliusd)) }))
    const livre = 60_000 - filmes.reduce((s, f) => s + f.settled_milliusd, 0)
    const fora = grupoDoFilme(pais) === 'outros'
    if (livre < margemMilliusd) return false
    if (fora && !(margemMilliusd ? cabeNoGrupo(filmes, margemMilliusd) : cabeNoGrupo(filmes, 0))) return false
    if (!corrida) return true
    const i = q.data.findIndex(f => f.job_id === corrida.jobId && !f.released_at && f.race_reserved)
    if (i < 0) return false
    const margem = fora ? Math.min(livre, TETO_OUTROS_MILLIUSD - usadoNoGrupo(filmes)) : livre
    return corrida.conferir?.(filmes[i].settled_milliusd + margem) ?? true
  } catch { return false }
}

// A segunda chance da onda só sai depois de ver a própria reserva de corrida e
// as demais ainda não liquidadas. Uma leitura incompleta deixa o Kling sozinho.
export async function corridaCabe3112(db: SupabaseClient, pais: string | null, jobId: string, enviado: number, vidu = false,
  conferir?: (limite: number) => boolean) {
  if (vidu) return cabemPerdas3112(db, pais, new Date(enviado).toISOString().slice(0, 10), { jobId, conferir })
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
export async function grupoCheio(db: SupabaseClient, pais: string | null, segundos?: number | null, jaReservou = false, vidu = false): Promise<boolean | null> {
  if (vidu && jaReservou && !await cabemPerdas3112(db, pais, new Date().toISOString().slice(0, 10))) return true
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
