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
async function conferirSoma(db: SupabaseClient, pais: string | null, dia: string,
  corrida?: { jobId: string; conferir?: (limite: number) => boolean }, adicionais = 0, avisarGeral?: () => void, envio?: { job: string; piso: number; total: number }) {
  try {
    const lerPerdas = () => paginas3112((de, ate) => {
      const eventos = db.from('events').select('session_id,metadata', { count: 'exact' })
      const q = (typeof eventos.in === 'function'
        ? eventos.in('name', ['reserva_vidu_3112', 'custo_fotos_3112'])
        : eventos.eq('name', 'reserva_vidu_3112')).gte('created_at', dia)
      if (typeof q.lt === 'function') q.lt('created_at', new Date(Date.parse(dia) + 86400000).toISOString())
      return typeof q.range === 'function' ? q.order('id').range(de, ate) : q
    })
    const lerReservas = () => paginas3112((de, ate) => {
      const q = db.from('kling4_trial_films')
        .select('job_id,country,reserved_milliusd,settled_milliusd,released_at,race_reserved,motor_0201,estado_motor_0201,piso_envios_0201', { count: 'exact' })
        .eq('request_day', dia).gt('reserved_milliusd', 0)
      return typeof q.range === 'function' ? q.order('job_id').order('user_id').range(de, ate) : q
    })
    const [perdas, reservas] = envio ? await Promise.all([lerPerdas(), lerReservas()]) : [await lerPerdas(), await lerReservas()]
    if (!perdas || !reservas) return null

    const custos = new Map<string, number>(), inicio = new Map<string, number>(), queda = new Map<string, number>()
    const paisDasFotos = new Map<string, string | null>()
    const pedidos = new Map<string, { filme: string; valor: number }>()
    for (const p of perdas) {
      const valor = p.metadata?.fotos_milliusd
      if (valor != null) {
        if (!Number.isSafeInteger(valor) || valor < 0) return null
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
      if (!Number.isSafeInteger(custo) || custo < 0) return null
      custos.set(p.session_id, Math.max(custos.get(p.session_id) ?? 0, custo / 10))
    }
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
    if (!Number.isFinite(livre) || livre > 60_000) return null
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
  } catch { return null }
}

export async function cabemPerdas3112(...args: Parameters<typeof conferirSoma>): Promise<boolean> {
  // Uma leitura incompleta merece uma segunda consulta. Um limite excedido é definitivo.
  return (await conferirSoma(...args) ?? await conferirSoma(...args)) === true
}

type ContaEnvio = { db: SupabaseClient; userId: string; generationId: string }
type Etapa = 'inicio' | 'reenvio' | 'refilmagem' | 'vidu' | 'kling' | 'kling_apos_vidu' | Direto0201

const LIMITE_COM_FOLGA = 55_000
const TENTATIVAS = 6
const motivo = { leitura: 1, confirmacao: 2, mudou: 3, rede: 4 } as const
const numeroEtapa: Record<Etapa, number> = {
  inicio: 1, reenvio: 2, refilmagem: 3, vidu: 4, kling: 5, kling_apos_vidu: 6,
  muse2: 7, pixverse7: 8, kling45: 9, happywan: 10, magi2: 11,
}

// As reservas discretas cobrem o piso até a liquidação. Não somar duas vezes o mesmo envio.
function pisoDoEnvio(etapa: Etapa, piso: number) {
  switch (etapa) {
    case 'reenvio': return Math.max(piso, 1229) + 1229
    case 'refilmagem': return Math.max(piso, 1040) + 1040
    case 'vidu': return Math.max(piso, 1229) + 1425
    case 'kling': return Math.max(piso, 1229) + 2355
    case 'kling_apos_vidu': return Math.max(piso, 1425) + 2355
    default: return piso
  }
}

async function reservaAtual(a: ContaEnvio) {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await a.db.from('kling4_trial_films')
        .select('request_day,country,reserved_milliusd,race_reserved,piso_envios_0201,motor_0201,estado_motor_0201,released_at,settled_milliusd')
        .eq('user_id', a.userId).eq('job_id', a.generationId).maybeSingle()
      if (!r.error) return r.data
    } catch { /* repetir a leitura */ }
  }
  return null
}

// Quando resta uma única vaga, evitar que dois pedidos locais reservem e
// devolvam juntos. A última soma no banco continua obrigatória entre instâncias.
const ultimaVaga = new Map<string, Promise<void>>()

// Sem a conferência de versão, a reserva do primeiro filme já está no razão.
// Qualquer aumento deve ficar visível aos demais servidores ANTES da última soma.
async function comFolga(a: ContaEnvio, etapa: Etapa, falha: number, pendente?: { anterior: number; piso: number }) {
  const f = await reservaAtual(a)
  if (!f || f.released_at || f.settled_milliusd != null || f.estado_motor_0201 === 'entregar' ||
      !f.request_day || !(f.reserved_milliusd > 0) || !Number.isSafeInteger(f.piso_envios_0201)) return false
  const anterior = f.piso_envios_0201
  const motor = direto0201(etapa) ? etapa : null
  // Se a resposta da confirmação se perdeu, o banco pode já ter gravado este envio.
  const confirmado = pendente && (motor ? f.motor_0201 === motor && f.estado_motor_0201 === 'reservar'
    : anterior === pendente.piso)
  if (pendente && !confirmado && anterior !== pendente.anterior) return false
  const piso = confirmado ? anterior : pisoDoEnvio(etapa, anterior)
  const envio = { job: a.generationId, piso, total: 0 }
  const cabe = async (extra: number) =>
    await cabemPerdas3112(a.db, f.country, f.request_day, undefined, extra, undefined, envio) &&
    envio.total <= LIMITE_COM_FOLGA
  const extra = motor && !confirmado ? Math.ceil(custo0201(motor) * 1000) : 0
  if (!await cabe(extra)) return false

  if (!confirmado && (motor || piso > anterior)) {
    const direto = (p_acao: 'reservar' | 'soltar') => a.db.rpc('motor_filme_0201', {
      p_job_id: a.generationId, p_user_id: a.userId, p_motor: motor, p_acao,
    })
    const atualizar = (de: number, para: number) => a.db.from('kling4_trial_films')
      .update({ piso_envios_0201: para }).eq('user_id', a.userId).eq('job_id', a.generationId)
      .eq('request_day', f.request_day).eq('piso_envios_0201', de).is('released_at', null)
      .is('settled_milliusd', null).select('piso_envios_0201').single()
    const aumento = extra || Math.max(0, piso - Math.max(anterior, f.race_reserved ? 3584 : f.reserved_milliusd))
    const dia = f.request_day
    let liberar: (() => void) | undefined
    if (envio.total + aumento > LIMITE_COM_FOLGA) {
      while (ultimaVaga.has(dia)) {
        await ultimaVaga.get(dia)
        if (!await cabe(extra)) return false
      }
      ultimaVaga.set(dia, new Promise<void>(resolve => { liberar = resolve }))
    }
    try {
      if (motor) {
        const r = await direto('reservar')
        if (r.error || r.data?.code !== 'ok') return false
      } else {
        const r = await atualizar(anterior, piso)
        if (r.error || r.data?.piso_envios_0201 !== piso) return false
      }
      if (!await cabe(0)) {
        if (motor) await direto('soltar')
        else await atualizar(piso, anterior)
        return false
      }
    } finally {
      if (liberar) {
        ultimaVaga.delete(dia)
        liberar()
      }
    }
  }
  try {
    await a.db.from('events').insert({ name: 'teto_envio_falhou_0201',
      metadata: { motivo: falha, etapa: numeroEtapa[etapa], total: envio.total } })
  } catch { /* A telemetria não decide o envio. */ }
  return true
}

export async function reservarEnvio0201(a: ContaEnvio, etapa: Etapa): Promise<boolean> {
  const id = { p_job_id: a.generationId, p_user_id: a.userId }
  const motor = direto0201(etapa) ? etapa : null
  const adicional = motor ? Math.ceil(custo0201(motor) * 1000) : 0
  const simples = (falha: number, pendente?: { anterior: number; piso: number }) =>
    comFolga(a, etapa, falha, pendente).catch(() => false)
  for (let tentativa = 0; tentativa < TENTATIVAS; tentativa++) {
    let pendente: { anterior: number; piso: number } | undefined
    try {
      const { data: v, error } = await a.db.rpc('teto_envio_0201', id)
      if (!error && v?.code === 'unavailable') return false
      if (error || v?.code !== 'ler' || !v.versao || !v.dia || !Number.isSafeInteger(v.piso)) return simples(motivo.leitura)
      const piso = pisoDoEnvio(etapa, v.piso)
      const envio = { job: a.generationId, piso, total: 0 }
      if (!await cabemPerdas3112(a.db, v.pais, v.dia, undefined, adicional, undefined, envio)) return false
      pendente = { anterior: v.piso, piso }
      const r = await a.db.rpc('teto_envio_0201', { ...id, p_versao: v.versao, p_piso: piso, p_total: envio.total, p_motor: motor })
      if (r.error) return simples(motivo.confirmacao, pendente)
      if (r.data?.code === 'ok') return true
      if (r.data?.code === 'cap' || r.data?.code === 'unchanged' || r.data?.code === 'unavailable') return false
      if (r.data?.code !== 'mudou') return simples(motivo.confirmacao, pendente)
    } catch { return simples(motivo.rede, pendente) }
    if (tentativa + 1 < TENTATIVAS) {
      await new Promise(resolve => setTimeout(resolve, 20 + Math.floor(Math.random() * 101)))
    }
  }
  return simples(motivo.mudou)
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
