// KINEO-CREATOMATE-QUOTA-METER-2026-08-10 — o medidor de cota que o
// fornecedor não nos dá.
//
// Cada montagem aceita registra dimensões, taxa de quadros e duração.
// Antes da leitura inicial, estimamos pelo histórico dos vídeos entregues.

import type { SupabaseClient } from '@supabase/supabase-js'
import { creditsForSeconds, renderProfile, creditsPerSecond } from '@/lib/renderProfile'

// Razão medida entre o contador do fornecedor e a soma dos vídeos ENTREGUES.
// Recalcular sempre que houver um número real do painel: é a única constante
// aqui que degrada com o tempo.
const DEFAULT_OVERHEAD_FACTOR = 1.115

// ⚠️ KINEO-CREATOMATE-ALARME-10K-0612 [dono + CEO 06/12/2026] — default volta
// para 10.000 créditos/ciclo (Growth 10K, virada dia 10).
//
// Em 06/12/2026 o fundador agendou a descida de 30.000 para Growth 10K com
// efeito em 10/12 (painel real do fornecedor em 06/12: 3.111 de 30.000 usados
// no ciclo 10/11→09/12; com 3.111 usados o alarme de 70% = 7.000 NÃO dispara
// falso positivo). A gravação de env na Vercel respondeu 403, então o teto
// default vive aqui no código; `KINEO_CREATOMATE_PLAN_CREDITS` e
// `KINEO_CREATOMATE_CYCLE_DAY` continuam prevalecendo se definidas no ambiente.
//
// Histórico: em 11/08/2026 o plano havia subido para 30.000 (virada dia 10)
// após o apagão de 09–11/08; com o perfil 1080×1920@24fps (20/08) e filmes mais
// curtos, a queima caiu de ~12.148 cr (set) para ~3.443 cr (nov/dez).
const DEFAULT_PLAN_CREDITS = 10_000
const DEFAULT_CYCLE_DAY = 10

// 70 = a folga que o fundador pediu depois do segundo apagão (dias para agir,
// não horas) · 80 = agir com folga · 95 = últimas horas · 100 = já parou (o
// alarme ainda vale: distingue "teto" de "fornecedor fora", que têm ações
// opostas).
const THRESHOLDS = [70, 80, 95, 100] as const

const CHECK_THROTTLE_MS = 15 * 60 * 1000
const ALERT_EVENT = 'creatomate_quota_alert'
// KINEO-QUOTA-HWM-2026-08-10 — marca d'água do ciclo. Ver o bloco
// "POR QUE EXISTE UM HIGH-WATER MARK" abaixo: sem ela, seguir a recomendação
// deste próprio alarme (baixar a resolução) CEGA o alarme.
const HWM_EVENT = 'creatomate_quota_hwm'
// Só grava marca nova quando o consumo sobe de verdade — evita uma linha a
// cada 15 min por lambda.
const HWM_MIN_INCREASE = 1.02

function intFromEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name]
  if (!raw || raw.trim() === '') return fallback
  const n = Number(raw.trim())
  if (!Number.isFinite(n) || n < min || n > max) {
    console.warn(`[creatomate-quota] ${name}="${raw}" inválido — usando ${fallback}`)
    return fallback
  }
  return n
}

/** Início do ciclo de faturamento vigente, em UTC. */
export function cycleStart(now: Date = new Date()): Date {
  const day = intFromEnv('KINEO_CREATOMATE_CYCLE_DAY', DEFAULT_CYCLE_DAY, 1, 28)
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), day, 0, 0, 0, 0))
  // Antes do dia de virada, o ciclo vigente começou no mês passado.
  if (d.getTime() > now.getTime()) d.setUTCMonth(d.getUTCMonth() - 1)
  return d
}

export type QuotaReading = {
  incomplete?: number
  cycleStartIso: string
  videos: number
  seconds: number
  estimatedCredits: number
  planCredits: number
  percentUsed: number
  creditsPerDay: number
  daysElapsed: number
  /** Dias de autonomia restantes no ritmo atual. Infinity se a queima for 0. */
  daysOfRunwayLeft: number
  /** Dias que faltam para o fim do ciclo. */
  daysLeftInCycle: number
}

// O cliente admin que o compose já tem em mãos. Tipado de verdade em vez de
// um `as never` no call site: o cast escondia justamente a classe de erro que
// derrubaria o medidor em produção sem o tsc reclamar.
type QuotaDb = Pick<SupabaseClient, 'from'>

const VIDEO_ROW_LIMIT = 20_000
// Leitura do painel em 01/01 às 18h de Brasília. Não atravessa a renovação.
const INITIAL_READING = Date.UTC(2027, 0, 1, 21)

async function acceptedUsage(db: QuotaDb, start: Date, now: Date) {
  const since = new Date(Math.max(start.getTime(), INITIAL_READING))
  let estimatedCredits = start.getTime() <= INITIAL_READING ? 7500 : 0
  let videos = 0, seconds = 0, incomplete = 0
  const batch = 500
  for (;;) {
    const { data, error } = await db.from('events').select('metadata').eq('name', 'creatomate_accepted_0101')
      .gte('created_at', since.toISOString()).lte('created_at', now.toISOString())
      .order('created_at').order('id').range(videos, videos + batch - 1)
    if (error || !data) throw new Error('usage unavailable')
    for (const row of data) {
      const { width, height, fps, seconds: duration } = row.metadata ?? {}
      videos++
      if (![width, height, fps, duration].every(n => Number.isFinite(n) && n > 0)) { incomplete++; continue }
      seconds += duration
      estimatedCredits += creditsForSeconds(duration, { width, height, fps })
    }
    if (data.length < batch) return { videos, seconds, estimatedCredits, incomplete }
  }
}

/**
 * Lê o consumo do ciclo. Somente leitura, nunca lança — devolve `null` se não
 * conseguir medir (o chamador simplesmente não alerta).
 */
export async function readQuota(db: QuotaDb, now: Date = new Date()): Promise<QuotaReading | null> {
  try {
    const start = cycleStart(now)
    const planCredits = intFromEnv('KINEO_CREATOMATE_PLAN_CREDITS', DEFAULT_PLAN_CREDITS, 100, 10_000_000)
    const usage = now.getTime() >= INITIAL_READING
      ? await acceptedUsage(db, start, now)
      : await historicalUsage(db, start)
    const { estimatedCredits } = usage
    const percentUsed = (estimatedCredits / planCredits) * 100
    const msElapsed = Math.max(now.getTime() - start.getTime(), 60_000)
    const daysElapsed = msElapsed / 86_400_000
    const creditsPerDay = estimatedCredits / daysElapsed
    const nextCycle = new Date(start)
    nextCycle.setUTCMonth(nextCycle.getUTCMonth() + 1)
    const daysLeftInCycle = Math.max((nextCycle.getTime() - now.getTime()) / 86_400_000, 0)
    return {
      cycleStartIso: start.toISOString(), ...usage, planCredits, percentUsed, creditsPerDay, daysElapsed,
      daysOfRunwayLeft: creditsPerDay > 0 ? Math.max(planCredits - estimatedCredits, 0) / creditsPerDay : Infinity,
      daysLeftInCycle,
    }
  } catch {
    console.warn('[creatomate-quota] leitura indisponível')
    return null
  }
}

async function historicalUsage(db: QuotaDb, start: Date) {
    const overhead = Number(process.env.KINEO_CREATOMATE_OVERHEAD_FACTOR ?? DEFAULT_OVERHEAD_FACTOR)
    const factor = Number.isFinite(overhead) && overhead >= 1 && overhead <= 3 ? overhead : DEFAULT_OVERHEAD_FACTOR

    const { data, error } = await db
      .from('videos')
      .select('duration, duration_seconds')
      .eq('status', 'completed')
      .gte('created_at', start.toISOString())
      .limit(VIDEO_ROW_LIMIT)

    if (error || !Array.isArray(data)) {
      console.warn('[creatomate-quota] leitura falhou:', error?.message ?? 'sem dados')
      throw new Error('videos unavailable')
    }

    if (data.length >= VIDEO_ROW_LIMIT) {
      // Truncou: a estimativa vira um PISO ainda mais frouxo. Dizer isso em log
      // é melhor que devolver um numero que parece completo e nao e.
      console.warn(
        `[creatomate-quota] leitura truncada em ${VIDEO_ROW_LIMIT} linhas — ` +
          'a estimativa esta SUBcontando o ciclo',
      )
    }

    let seconds = 0
    for (const row of data as Array<{ duration: number | null; duration_seconds: number | null }>) {
      const s = row.duration || row.duration_seconds || 0
      if (Number.isFinite(s) && s > 0) seconds += s
    }

    const estimatedCredits = creditsForSeconds(seconds) * factor
    return { videos: data.length, seconds, estimatedCredits }
}

let LAST_CHECK = 0
// Guarda por instância: se o INSERT de dedupe falhar, isto ainda impede um
// e-mail a cada 15 min pela mesma lambda.
const ALERTED_IN_PROCESS = new Set<string>()

// Teto de tempo do medidor dentro do caminho de request. Ver o comentário do
// call site em app/api/compose/route.ts: as consultas ao Supabase não têm
// AbortSignal próprio, e um Supabase lento acontece JUSTAMENTE durante
// incidente — que é quando este código roda. Sem teto, o instrumento vira
// latência para o usuário no pior momento possível.
const CHECK_DEADLINE_MS = 6000

/**
 * Mede e, se cruzou um patamar novo neste ciclo, alerta UMA vez.
 * Nunca lança e nunca demora mais que CHECK_DEADLINE_MS.
 */
export async function checkCreatomateQuota(db: QuotaDb, now: Date = new Date()): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([
      runCheck(db, now),
      new Promise<void>((resolve) => {
        timer = setTimeout(() => {
          console.warn(`[creatomate-quota] medição passou de ${CHECK_DEADLINE_MS}ms — seguindo sem ela`)
          resolve()
        }, CHECK_DEADLINE_MS)
      }),
    ])
  } catch (e) {
    console.warn('[creatomate-quota] checkCreatomateQuota lançou:', e instanceof Error ? e.message : String(e))
  } finally {
    if (timer) clearTimeout(timer)
  }
}

async function runCheck(db: QuotaDb, now: Date): Promise<void> {
  try {
    if (now.getTime() - LAST_CHECK < CHECK_THROTTLE_MS) return
    LAST_CHECK = now.getTime()

    const raw = await readQuota(db, now)
    if (!raw) return

    // UMA consulta serve às duas perguntas do ciclo: qual a marca d'água e
    // quais patamares já foram alertados.
    const { data: prior } = await db
      .from('events')
      .select('name, metadata')
      .in('name', [ALERT_EVENT, HWM_EVENT])
      .gte('created_at', now.getTime() >= INITIAL_READING ? new Date(Math.max(INITIAL_READING, Date.parse(raw.cycleStartIso))).toISOString() : raw.cycleStartIso)
      .limit(200)

    type PriorRow = { name: string; metadata: { threshold?: number; estimated_credits?: number } | null }
    const rows = (prior ?? []) as PriorRow[]

    let hwm = 0
    let maxAlerted = 0
    for (const r of rows) {
      const c = Number(r?.metadata?.estimated_credits)
      if (Number.isFinite(c) && c > hwm) hwm = c
      if (r.name === ALERT_EVENT) {
        const t = Number(r?.metadata?.threshold)
        if (Number.isFinite(t) && t > maxAlerted) maxAlerted = t
      }
    }

    // O consumo de um ciclo não decresce. Se a estimativa de agora for menor
    // que a marca, quem mudou foi o perfil de output — não o gasto passado.
    const q: QuotaReading =
      hwm > raw.estimatedCredits
        ? { ...raw, estimatedCredits: hwm, percentUsed: (hwm / raw.planCredits) * 100 }
        : raw
    if (hwm > raw.estimatedCredits) {
      console.log(
        `[creatomate-quota] estimativa (${raw.estimatedCredits.toFixed(0)}) abaixo da marca do ciclo ` +
          `(${hwm.toFixed(0)}) — o perfil de output mudou no meio do ciclo; usando a marca`,
      )
    }

    if (q.estimatedCredits > hwm * HWM_MIN_INCREASE) {
      try {
        await db.from('events').insert({
          user_id: null,
          name: HWM_EVENT,
          path: '/api/compose',
          metadata: {
            cycle_start: q.cycleStartIso,
            estimated_credits: Math.round(q.estimatedCredits),
            percent_used: Number(q.percentUsed.toFixed(1)),
            profile: renderProfile(),
          },
        })
      } catch (e) {
        console.warn('[creatomate-quota] marca d\'água falhou:', e instanceof Error ? e.message : String(e))
      }
    }

    const crossed = THRESHOLDS.filter((t) => q.percentUsed >= t).pop()
    if (!crossed) return

    // Alarme nunca anda para trás: já tendo avisado 95%, não se manda um 80%
    // depois. Sem esta linha, qualquer oscilação para baixo vira um e-mail que
    // soa como boa notícia no meio de uma piora.
    if (crossed <= maxAlerted) return

    const dedupeKey = `${q.cycleStartIso}:${crossed}`
    if (ALERTED_IN_PROCESS.has(dedupeKey)) return
    ALERTED_IN_PROCESS.add(dedupeKey)
    await sendQuotaAlert(q, crossed)

    try {
      await db.from('events').insert({
        user_id: null,
        name: ALERT_EVENT,
        path: '/api/compose',
        metadata: {
          threshold: crossed,
          cycle_start: q.cycleStartIso,
          percent_used: Number(q.percentUsed.toFixed(1)),
          estimated_credits: Math.round(q.estimatedCredits),
          plan_credits: q.planCredits,
          credits_per_day: Math.round(q.creditsPerDay),
          days_of_runway_left: Number(q.daysOfRunwayLeft.toFixed(1)),
          profile: renderProfile(),
        },
      })
    } catch (e) {
      console.warn('[creatomate-quota] marcador de dedupe falhou:', e instanceof Error ? e.message : String(e))
    }
  } catch (e) {
    console.warn('[creatomate-quota] runCheck lançou:', e instanceof Error ? e.message : String(e))
  }
}

async function sendQuotaAlert(q: QuotaReading, threshold: number): Promise<void> {
  try {
    const key = process.env.RESEND_API_KEY
    if (!key || key === 'your_resend_api_key_here') throw new Error('quota alert unavailable')
    const from = process.env.RESEND_FROM_EMAIL || 'Kineo <support@usekineo.com>'

    const p = renderProfile()
    const perSecond = creditsPerSecond(p)
    const runway = q.daysOfRunwayLeft === Infinity ? '∞' : q.daysOfRunwayLeft.toFixed(1)
    const vaiEstourar = q.daysOfRunwayLeft < q.daysLeftInCycle

    const subject =
      threshold >= 100
        ? '🚨 Kineo: cota do Creatomate ESTOURADA — nenhum vídeo vai renderizar'
        : threshold >= 95
          ? `🚨 Kineo: ${q.percentUsed.toFixed(0)}% da cota do Creatomate — horas até parar`
          : `⚠️ Kineo: ${q.percentUsed.toFixed(0)}% da cota do Creatomate consumida`

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(5000),
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `creatomate-${q.cycleStartIso}-${threshold}` },
      body: JSON.stringify({
        from,
        to: ['josephsskaf@gmail.com'],
        subject,
        text:
          `Cota do Creatomate no ciclo iniciado em ${q.cycleStartIso.slice(0, 10)}:\n\n` +
          `  consumido (estimado) .... ${Math.round(q.estimatedCredits).toLocaleString('pt-BR')} de ${q.planCredits.toLocaleString('pt-BR')} créditos (${q.percentUsed.toFixed(1)}%)\n` +
          `  montagens medidas ....... ${q.videos} (${Math.round(q.seconds).toLocaleString('pt-BR')} s)\n` +
          `  queima .................. ${Math.round(q.creditsPerDay).toLocaleString('pt-BR')} créditos/dia\n` +
          `  autonomia restante ...... ${runway} dias\n` +
          `  faltam no ciclo ......... ${q.daysLeftInCycle.toFixed(1)} dias\n` +
          `  perfil de output ........ ${p.width}×${p.height}@${p.fps} (${perSecond.toFixed(5)} cr/s)\n\n` +
          (vaiEstourar
            ? `PROJEÇÃO: no ritmo atual a cota acaba ANTES do fim do ciclo — faltam ${q.daysLeftInCycle.toFixed(1)} dias e há ${runway} de autonomia.\n\n`
            : `PROJEÇÃO: no ritmo atual a cota cobre o resto do ciclo.\n\n`) +
          'DUAS AÇÕES POSSÍVEIS (a primeira custa dinheiro, a segunda não):\n' +
          '  1. Subir o plano em creatomate.com → Credit Usage → Subscription.\n' +
          '  2. Baixar o perfil de output pelas envs KINEO_RENDER_WIDTH / _HEIGHT / _FPS\n' +
          '     na Vercel. Não precisa de commit — só redeploy. Redução de custo por\n' +
          '     segundo em relação ao perfil atual de 1080×1920@30 (a tabela em dias\n' +
          '     está no cabeçalho de lib/renderProfile.ts e vale para o plano de 10.000;\n' +
          `     no plano atual de ${q.planCredits.toLocaleString('pt-BR')} créditos os DIAS escalam junto, os % não):\n` +
          '       1080×1920@24 → −20%\n' +
          '        720×1280@30 → −56%\n' +
          '        720×1280@24 → −64%\n' +
          '        480× 854@24 → −84%\n' +
          `     No ritmo atual (${Math.round(q.creditsPerDay).toLocaleString('pt-BR')} cr/dia) isso significa,\n` +
          `     respectivamente, ~${(q.daysOfRunwayLeft === Infinity ? 0 : q.daysOfRunwayLeft / 0.8).toFixed(0)}, ` +
          `~${(q.daysOfRunwayLeft === Infinity ? 0 : q.daysOfRunwayLeft / 0.44).toFixed(0)}, ` +
          `~${(q.daysOfRunwayLeft === Infinity ? 0 : q.daysOfRunwayLeft / 0.36).toFixed(0)} e ` +
          `~${(q.daysOfRunwayLeft === Infinity ? 0 : q.daysOfRunwayLeft / 0.16).toFixed(0)} dias de autonomia.\n` +
          '     Atenção: baixar o perfil NÃO devolve crédito já gasto. Com a cota em\n' +
          '     100% nenhum perfil renderiza; aí a única saída é subir o plano.\n\n' +
          'Cada envio aceito usa as dimensões, a duração e a taxa de quadros da montagem.\n' +
          'Um alarme por patamar por ciclo (70% / 80% / 95% / 100%).',
      }),
    })
    if (!response.ok) throw new Error('quota alert rejected')
    console.error(`[creatomate-quota] ALERTA ${threshold}% enviado — ${q.percentUsed.toFixed(1)}% consumido`)
  } catch (e) {
    console.error('[creatomate-quota] envio do alerta falhou:', e instanceof Error ? e.message : String(e))
    ALERTED_IN_PROCESS.delete(`${q.cycleStartIso}:${threshold}`)
    throw e
  }
}
