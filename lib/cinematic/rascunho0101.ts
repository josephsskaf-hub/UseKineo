import { temMenor } from '@/lib/safety/resgate3112'
import type { CinematicClaim } from './claim'
import type { Motor2912 } from './motorCaiu2912'
import type { Kling4TrialAdvance } from '@/lib/kling4TrialAsyncStatus'
import { transicaoMotor2912 } from './claim'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { pollGeminiTrialVideo } from './geminiNaEsteira2511'
import { endereco3112 } from './aviso3112'
import { usaTeto2912 } from './motorCaiu2912'
import { idDaVez } from '@/lib/cronLease'

type Modo = 'off' | 'internal' | 'public'
export const RASCUNHO_0101: Modo = 'public'
export const REGRAVA_0101: Modo = 'internal'
export const PRAZO_0101 = 100_000
const AMPLIAR = 'google/gemini-omni-flash/v1.2/upscale'
export type Args = Parameters<typeof transicaoMotor2912>[0]
export type Estado = {
  roteiro?: string
  revisao?: import('./regrava0101').Revisao
  inicio: number
  corteUsd: number
  pronto?: number
  clipe?: string
  limpo?: boolean
  pedido?: string
  corteMs?: number
  ampliando?: number
  fim?: number
  saiu_do_rascunho?: boolean
}
type Motor = Motor2912 & { rascunho_0101?: Estado }
type Marca = { motor_2912?: Motor; tentativa_0101?: number }

function regravar(email: string | null | undefined, modo: Modo = REGRAVA_0101) {
  return modo === 'public' || (modo === 'internal' && contaDaCasaExata(email))
}

export function preparar0101(email: string | null | undefined, modo: Modo = RASCUNHO_0101, cena?: { lugar: string; pistas: string[] } | null, texto = '', ideia = '') {
  if (modo === 'off' || (modo === 'internal' && !contaDaCasaExata(email))) return
  if (temMenor([texto, ideia, ...(cena?.pistas ?? [])].join(' '))) return
  // A oficina Omni reserva um centavo por corte de até quinze segundos.
  const estado: Estado = { inicio: Date.now(), corteUsd: 0.01 }
  if (cena?.pistas?.length === 3 && regravar(email)) {
    const acoes = cena.pistas.map(p => p.replace(cena.lugar, '').trim().replace(/,$/, ''))
    const roteiro = [cena.lugar, ...acoes].join('\n')
    if (Array.from(roteiro).length <= 1200) estado.roteiro = roteiro
  }
  return {
    entrada: <T extends { resolution: string }>(original: T) => {
      const { resolution: _resolucao, ...resto } = original
      return { ...resto, resolution: '360p' as const }
    },
    marcar(m: Record<string, unknown>) {
      m.tentativa_0101 = estado.inicio
      if (m.motor_do_clipe !== 'gemini_omni_flash' || !m.motor_2912) return
      Object.assign(m.motor_2912, { rascunho_0101: estado })
      m.gemini_est_usd = custo0101(estado)
    },
  }
}

function custo0101(e: Estado) {
  return Math.round((0.41 + 0.62 + e.corteUsd + (e.revisao?.extra ?? 0)) * 1e6) / 1e6
}

export async function ampliar0101(args: Args, etapa: Estado, clipe: string, limite: number) {
  const inicio = Date.now()
  const corte = await enviar('https://fal.run/fal-ai/workflow-utilities/trim-video',
    { video_url: clipe, start_time: 0, end_time: 14.95 }, Math.min(20000, limite - Date.now()))
    .finally(() => { etapa.corteMs = Date.now() - inicio })
  const video = corte?.video?.url ?? corte?.video_url
  if (!daFal(video)) return
  const perfil = await args.db.from('profiles').select('email').eq('id', args.userId).maybeSingle()
  const aviso = endereco3112('fal', args.userId, args.generationId, perfil.data?.email)
  if (!aviso) return
  etapa.ampliando = Date.now()
  const fila = 'https://queue.fal.run/' + AMPLIAR + '?fal_webhook=' + encodeURIComponent(aviso)
  const solicitar = () => enviar(fila, { video_url: video, resolution: '720p' }, Math.min(10000, limite - Date.now()))
  const job = await solicitar().catch(async erro => {
    // Somente uma recusa explícita da fila. Uma resposta perdida pode ocultar um pedido aceito.
    if (!(erro instanceof FilaCheia) || erro.espera > 3000 || limite - Date.now() < erro.espera + 65000) throw erro
    await new Promise(resolve => setTimeout(resolve, erro.espera))
    if (limite - Date.now() < 65000) throw erro
    return solicitar()
  })
  if (typeof job?.request_id === 'string' && job.request_id.length <= 512) etapa.pedido = job.request_id
}

export function daFal(url: unknown): url is string {
  if (typeof url !== 'string' || url.length > 4096) return false
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && !u.username && !u.password && !u.port &&
      (u.hostname === 'fal.media' || u.hostname.endsWith('.fal.media'))
  } catch { return false }
}

class FilaCheia extends Error {
  constructor(readonly espera: number) { super('rate limited') }
}

async function enviar(url: string, input: object, limite: number) {
  const key = process.env.FAL_KEY
  if (!key || limite <= 0) throw Error('unavailable')
  const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Key ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(input), signal: AbortSignal.timeout(limite), cache: 'no-store' })
  if (r.status === 429) {
    const segundos = r.headers.get('retry-after') ?? '1'
    if (/^\d+$/.test(segundos)) throw new FilaCheia(Math.max(1, Number(segundos)) * 1000)
  }
  if (!r.ok) throw Error('refused')
  return r.json()
}

export function estado0101(claim: CinematicClaim) {
  return (claim.response?.kling4_trial as Marca | undefined)?.motor_2912?.rascunho_0101
}

export function previa0101(claim: CinematicClaim) {
  const e = estado0101(claim)
  return e?.limpo && daFal(e.clipe) ? { rascunho_0101: e.clipe, ...(e.revisao?.refazendo && !e.fim && { regrava_0101: true }) } : {}
}

// A autoridade anterior só pode ser consumida uma vez, inclusive entre aba, aviso e vigia.
export async function avancar0101(args: Args, clipe?: string): Promise<Kling4TrialAdvance> {
  const { claim } = args
  const marca = claim.response?.kling4_trial as Marca & Record<string, unknown>
  const motor = marca.motor_2912!
  const e = motor.rascunho_0101!
  const esperar = (c = claim): Kling4TrialAdvance => ({ kind: 'pending', claim: c })
  const gravar = (c: CinematicClaim, estado: Estado, url?: string) => {
    const proximo: Motor = { ...motor, rascunho_0101: estado, ...(url && { vencedor: 'omni' as const }) }
    return transicaoMotor2912({ ...args, claim: c }, proximo, { url, ...(estado.revisao && { custoRascunho: custo0101(estado) }) }).catch(() => null)
  }
  async function finalizar(c: CinematicClaim, estado: Estado, ampliado?: string) {
    const fim = Date.now()
    const final = daFal(ampliado) && (!!estado.revisao || fim < estado.pronto! + PRAZO_0101)
    const url = final ? ampliado : estado.revisao?.escolhida === 'segunda' ? estado.revisao.segunda! : estado.clipe!
    const salvo = await gravar(c, { ...estado, fim, saiu_do_rascunho: !final }, url)
    if (!salvo?.ok) return esperar(c)
    if (estado.revisao) await (await import('./regrava0101')).registrar(args, estado, fim, custo0101(estado)).catch(() => {})
    if (usaTeto2912(marca)) {
      // Até o banco aceitar a nova liquidação, conservar a cobertura do Omni.
      const acertar = (p_result: string) => args.db.rpc('settle_kling4_trial', {
        p_user_id: args.userId, p_job_id: args.generationId, p_result,
      })
      try {
        // O teto aceita valores discretos. A reserva inicial (2355) cobre inclusive as duas ampliações.
        const r = await acertar(!estado.revisao ? 'omni_0101' : custo0101(estado) <= 1.229 ? 'omni' : 'kling4')
        if (!estado.revisao && !r.error && r.data?.code === 'unavailable') await acertar('omni')
      } catch { /* a reserva permanece, a entrega não depende da medição */ }
      const { gravarSeloDoFilmeGratis2511 } = await import('@/lib/kling4TrialBudget')
      await gravarSeloDoFilmeGratis2511(args.db, { userId: args.userId, jobId: args.generationId, marker: salvo.claim.response?.kling4_trial })
    }
    return { kind: 'kling_done' as const, claim: salvo.claim, url }
  }
  if (e.roteiro && !motor.reenvio && !motor.kling && !marca.fallback_started && !marca.gemini_queda &&
      claim.status === 'settled' && motor.primeiro === claim.falRequestIds[0] && (e.pronto || daFal(clipe))) {
    return (await import('./regrava0101')).avancar(args, e, clipe, gravar, finalizar)
  }
  if (e.pronto && e.clipe) {
    const restante = e.pronto + PRAZO_0101 - Date.now()
    if (restante <= 0) return finalizar(claim, e)
    if (!e.pedido) return esperar()
    const r = await pollGeminiTrialVideo(e.pedido, { apiKey: process.env.FAL_KEY ?? '',
      fetchImpl: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(Math.max(1, Math.min(8000, e.pronto! + PRAZO_0101 - Date.now()))) }),
    }).catch(() => null)
    if (r?.status === 'done') return finalizar(claim, e, r.url ?? undefined)
    if (r?.status === 'failed' || Date.now() >= e.pronto + PRAZO_0101) return finalizar(claim, e)
    return esperar()
  }
  if (!clipe || claim.status !== 'settled' || motor.primeiro !== claim.falRequestIds[0]) return esperar()
  const pronto = Date.now()
  const etapa: Estado = { ...e, pronto, clipe }
  const dono = await gravar(claim, etapa)
  if (!dono?.ok) return esperar()
  if (!daFal(clipe)) return finalizar(dono.claim, etapa)
  // A prévia limpa pode sair antes de a fila devolver o recibo da ampliação.
  const publicar = async () => {
    const { conferirNudezDoVideo } = await import('@/lib/safety/videoNudity')
    if ((await conferirNudezDoVideo(clipe, 15)).veredito !== 'limpo') return dono.claim
    const limpo = await gravar(dono.claim, { ...e, pronto, clipe, limpo: true })
    if (!limpo?.ok) return dono.claim
    etapa.limpo = true
    return limpo.claim
  }
  const ampliar = () => ampliar0101(args, etapa, clipe, pronto + PRAZO_0101)
  const [atual] = await Promise.all([publicar().catch(() => dono.claim), ampliar().catch(() => undefined)])
  if (!etapa.pedido || Date.now() >= pronto + PRAZO_0101) return finalizar(atual, etapa)
  const salvo = await gravar(atual, etapa)
  return esperar(salvo?.ok ? salvo.claim : atual)
}

// O vigia já acompanha o motor. Acorda a mesma montagem se a aba saiu e o aviso não chegou.
export async function retomar0101(args: Omit<Args, 'claim'>) {
  const cron = process.env.CRON_SECRET
  if (!cron) return
  const { acordar3112, alvos3112 } = await import('./resgate3112')
  await acordar3112(args.db, args.secret, args, { quem: 'robo' }, async alvo => {
    const { NextRequest } = await import('next/server')
    const { GET } = await import('@/app/api/cron/finish-stranded-renders/route')
    const req = new NextRequest('https://www.usekineo.com/api/cron/finish-stranded-renders', {
      headers: { authorization: 'Bearer ' + cron, 'x-kineo-um-filme': '1' },
    })
    alvos3112.set(req, alvo)
    await GET(req)
  })
}

export async function medir0101(db: Args['db'], c: CinematicClaim, montagem: string) {
  const m = c.response?.kling4_trial as Marca
  if (!m?.tentativa_0101) return
  const e = estado0101(c)
  const inicio = Date.parse(montagem)
  if (!Number.isFinite(inicio)) return
  await db.from('events').insert({ id: idDaVez('rascunho0101:' + c.id), user_id: c.userId,
    session_id: c.generationId, name: 'rascunho_0101', path: '/api/compose/status',
    metadata: { caminho: !e?.fim ? 'reserva' : e.saiu_do_rascunho ? 'rascunho' : 'final',
      motor_ms: Math.max(0, (e?.pronto ?? inicio) - m.tentativa_0101),
      corte_ms: e?.corteMs ?? 0, ampliacao_ms: e?.ampliando && e.fim ? e.fim - e.ampliando : 0,
      montagem_ms: Math.max(0, Date.now() - inicio), ...(e?.fim && { custo_usd: custo0101(e), corte_usd: e.corteUsd }) } })
}
