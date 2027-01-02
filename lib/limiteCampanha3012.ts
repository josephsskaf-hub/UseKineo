import { direto0201, custo0201, type Direto0201 } from './cinematic/motorPadrao0201'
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

async function paginas3112<T>(ler: (de: number, ate: number) => PromiseLike<{
  data: T[] | null; count: number | null; error: unknown
}>): Promise<T[] | null> {
  const linhas: T[] = [], tamanho = 1000
  let total: number | null = null
  do {
    const { data, count, error } = await ler(linhas.length, linhas.length + tamanho - 1)
    if (error || !data || count == null || !Number.isSafeInteger(count)) return null
    total ??= count
    if (count !== total || data.length !== Math.min(tamanho, total - linhas.length)) return null
    linhas.push(...data)
  } while (linhas.length < total)
  return linhas
}

// O razão só aceita três valores fixos. Usar o maior
// entre o custo possível e o valor já retido, uma vez por geração do mesmo dia.
export async function cabemPerdas3112(db: SupabaseClient, pais: string | null, dia: string,
  corrida?: { jobId: string; conferir?: (limite: number) => boolean }, adicionais = 0, avisarGeral?: () => void, envio?: { job: string; piso: number; total: number }) {
  try {
    const perdas = await paginas3112((de, ate) => {
      const eventos = db.from('events').select('session_id,metadata', { count: 'exact' })
      const q = (typeof eventos.in === 'function'
        ? eventos.in('name', ['reserva_vidu_3112', 'custo_fotos_3112'])
        : eventos.eq('name', 'reserva_vidu_3112')).gte('created_at', dia)
      if (typeof q.lt === 'function') q.lt('created_at', new Date(Date.parse(dia) + 86400000).toISOString())
      return typeof q.range === 'function' ? q.order('id').range(de, ate) : q
    })
    if (!perdas) return false

    const custos = new Map<string, number>(), inicio = new Map<string, number>(), queda = new Map<string, number>()
    const paisDasFotos = new Map<string, string | null>()
    const pedidos = new Map<string, { filme: string; valor: number }>()
    for (const p of perdas) {
      const valor = p.metadata?.fotos_milliusd
      if (valor != null) {
        if (!Number.isSafeInteger(valor) || valor < 0) return false
        if (p.metadata.pais_campanha === false) continue
        if (p.metadata.etapa === 'inicio' || p.metadata.etapa === 'queda') {
          paisDasFotos.set(p.session_id, p.metadata.pais_campanha ?? paisDasFotos.get(p.session_id) ?? null)
        }
        const id = p.metadata.request_id
        if (typeof id === 'string' && id) {
          // Um retorno FAILED do edit cancela o pedido mesmo se for lido antes do aceite.
          if (p.metadata.estorno || !pedidos.has(id)) pedidos.set(id, { filme: p.session_id, valor: p.metadata.estorno ? 0 : valor })
          continue
        }
        // Recibos anteriores já trazem a soma por etapa.
        const etapa = p.metadata.etapa === 'inicio' ? inicio : queda
        etapa.set(p.session_id, Math.max(etapa.get(p.session_id) ?? 0, valor))
        continue
      }
      const custo = Math.round(10_000 * Math.max(Number(p.metadata?.custo_perdido_usd ?? 0),
        Number(p.metadata?.cost_usd ?? p.metadata?.custo_perdido_usd)))
      if (!Number.isSafeInteger(custo) || custo < 0) return false
      custos.set(p.session_id, Math.max(custos.get(p.session_id) ?? 0, custo / 10))
    }
    const reservas = await paginas3112((de, ate) => {
      const q = db.from('kling4_trial_films')
        .select('job_id,country,reserved_milliusd,settled_milliusd,released_at,race_reserved,motor_0201,estado_motor_0201,piso_envios_0201', { count: 'exact' })
        .eq('request_day', dia).gt('reserved_milliusd', 0)
      return typeof q.range === 'function' ? q.order('job_id').order('user_id').range(de, ate) : q
    })
    if (!reservas) return false
    const porFilme = new Map<string, number>()
    for (const { filme, valor } of pedidos.values()) porFilme.set(filme, (porFilme.get(filme) ?? 0) + valor)
    const fotos = (id: string) => (inicio.get(id) ?? 0) + (queda.get(id) ?? 0) + (porFilme.get(id) ?? 0)
    const bases = new Map<string, number>()
    const filmes = reservas.map(f => {
      const { motor_0201, estado_motor_0201, piso_envios_0201, ...filme } = f
      const direto = direto0201(motor_0201) ? Math.ceil(custo0201(motor_0201) * 1000) : 0
      // O acerto do Omni/Kling só altera a reserva original. Um envio direto
      // incerto continua à parte, mesmo após a liberação da reserva original.
      const entregue = estado_motor_0201 === 'entregar'
      const adicional = entregue || estado_motor_0201 === 'reservar' ? direto : 0
      const original = f.released_at || entregue ? 0 : f.settled_milliusd ?? (f.race_reserved ? 3584 : f.reserved_milliusd)
      const motores = Math.max(original, custos.get(f.job_id) ?? 0, piso_envios_0201 ?? 0,
        envio && envio.job === f.job_id ? envio.piso : 0)
      bases.set(f.job_id, motores)
      return { ...filme, released_at: null, settled_milliusd: fotos(f.job_id) + adicional + motores }
    })
    // A foto pode ter sido paga antes de o teto impedir a criação da reserva.
    for (const f of reservas) paisDasFotos.delete(f.job_id)
    for (const [job_id, country] of paisDasFotos) {
      filmes.push({ job_id, country, released_at: null, reserved_milliusd: 0, settled_milliusd: fotos(job_id), race_reserved: false })
    }
    const livre = 60_000 - filmes.reduce((s, f) => s + f.settled_milliusd, 0)
    if (envio) envio.total = Math.ceil(60_000 - livre + adicionais)
    const fora = grupoDoFilme(pais) === 'outros'
    if (livre < 0) { avisarGeral?.(); return false }
    if (fora && !cabeNoGrupo(filmes, 0)) return false
    if (adicionais && (livre < adicionais || fora && !cabeNoGrupo(filmes, adicionais))) return false
    if (!corrida) return true
    const i = reservas.findIndex(f => f.job_id === corrida.jobId && !f.released_at && f.race_reserved)
    if (i < 0) return false
    const margem = fora ? Math.min(livre, TETO_OUTROS_MILLIUSD - usadoNoGrupo(filmes)) : livre
    return corrida.conferir?.(bases.get(corrida.jobId)! + margem) ?? true
  } catch { return false }
}

type ContaEnvio = { db: SupabaseClient; userId: string; generationId: string }
type Etapa = 'inicio' | 'reenvio' | 'refilmagem' | 'vidu' | 'kling' | 'kling_apos_vidu' | Direto0201

// O piso acompanha os pedidos possivelmente cobrados. As reservas discretas
// cobrem esse piso até a liquidação, sem somar uma segunda vez o mesmo envio.
export async function reservarEnvio0201(a: ContaEnvio, etapa: Etapa): Promise<boolean> {
  const id = { p_job_id: a.generationId, p_user_id: a.userId }
  try {
    for (let tentativa = 0; tentativa < 3; tentativa++) {
      const { data: v, error } = await a.db.rpc('teto_envio_0201', id)
      if (error || v?.code !== 'ler' || !v.versao || !Number.isSafeInteger(v.piso)) return false
      const motor = direto0201(etapa) ? etapa : null
      const adicional = motor ? Math.ceil(custo0201(motor) * 1000) : 0
      const piso = etapa === 'reenvio' ? Math.max(v.piso, 1229) + 1229
        : etapa === 'refilmagem' ? Math.max(v.piso, 1040) + 1040
        : etapa === 'vidu' ? Math.max(v.piso, 1229) + 1425
        : etapa === 'kling' ? Math.max(v.piso, 1229) + 2355
        : etapa === 'kling_apos_vidu' ? Math.max(v.piso, 1425) + 2355 : v.piso
      const envio = { job: a.generationId, piso, total: 0 }
      if (!await cabemPerdas3112(a.db, v.pais, v.dia, undefined, adicional, undefined, envio)) return false
      const r = await a.db.rpc('teto_envio_0201', { ...id, p_versao: v.versao, p_piso: piso, p_total: envio.total, p_motor: motor })
      if (r.error || r.data?.code !== 'mudou') return !r.error && r.data?.code === 'ok'
    }
  } catch { return false }
  return false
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
export async function grupoCheio(db: SupabaseClient, pais: string | null, segundos?: number | null, jaReservou = false, _vidu = false, avisarGeral?: () => void): Promise<boolean | null> {
  if (jaReservou && !await cabemPerdas3112(db, pais, new Date().toISOString().slice(0, 10), undefined, 0, avisarGeral)) return true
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
