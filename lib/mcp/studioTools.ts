// ═══ KINEO-MCP-STUDIO-2010 — as dependências REAIS das tools do conector "Kineo Studio" ═══════════════════════
//
// Tudo escopado pelo user_id que o token OAuth identificou (app/api/mcp/studio/route.ts). Leituras pela chave de
// serviço SEMPRE com .eq('user_id', …); a escrita que custa dinheiro (kineo_create_video) NÃO é feita aqui — este
// arquivo cunha a sessão da pessoa (lib/mcp/studioSession.ts) e chama o MESMO /api/generate-video-cinematic que o
// botão Generate chama, com o MESMO corpo que app/(dashboard)/generate/GenerateClient.tsx manda. Quem valida, modera,
// mede a régua, assina o claim e debita é a rota de sempre; aqui só se traduz a resposta dela para o Claude.
//
// O filme termina SEM navegador: o cron finish-stranded-renders (a cada minuto) monta o que a fal entregou quando
// não há aba viva (lib/strandedRescue.ts) — exatamente o caso do Claude. kineo_video_status lê o desfecho onde o site
// lê: claim cinematic (events) → claim do compose (events) → linha em `videos` pelo render_id.
import { createHash, randomUUID } from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { CINEMATIC_CLAIM_EVENT, cinematicClaimId } from '@/lib/cinematic/claim'
import { COMPOSE_CLAIM_EVENT } from '@/lib/composeClaim'
import { PARKED_CLOSED_EVENT, PARKED_EVENT, PARKED_TTL_MS } from '@/lib/filaQuedaFal' // KINEO-CONECTOR-TRAVA-2512 — o filme que espera na fila
import { fetchUserPlan } from '@/lib/plan'
import { isTrialActive } from '@/lib/reverseTrial'
import { regraDaConta } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { writeServerEvent } from '@/lib/serverEvents'
import { mintUserSession } from '@/lib/mcp/studioSession'
import { filmCountryHeaders } from '@/lib/mcp/pluginCountry'
import { PLUGIN_QUOTE_HEADER, pluginQuoteProof } from '@/lib/mcp/pluginDispatch'
import { inPluginFilm, pluginFilmaEnabled } from '@/lib/mcp/pluginFilma'
import { engineOf } from '@/lib/filmEngineUsed'
import { engineLabelFor } from '@/lib/engineLabel' // KINEO-ROTULO-PORTA-15S-0212
import {
  ACTIVE_JOB_WINDOW_MS,
  MAX_ACTIVE_JOBS,
  REPEAT_WINDOW_MINUTES,
  TOOL_CREATE,
  engineCatalog,
  lengthsFor,
  estimateCredits,
  estimatedMinutes,
  studioEngineLabel,
  studioEngineLabelDoPedido, // KINEO-ROTULO-PORTA-15S-0212
  studioEngineLabelDoFilme, // KINEO-ROTULO-PORTA-15S-0212
  portaPublica15s0212, // KINEO-ROTULO-PORTA-15S-0212 — o pedido gravado com a porta
  rotuloDaPorta15s0212, // KINEO-ROTULO-PORTA-15S-0212
  type CreateVideoInput,
  type StudioBalance,
  type StudioCounts,
  type StudioToolResult,
} from '@/lib/mcp/studioMcp'

export const STUDIO_TOOL_EVENT = 'mcp_studio_tool_called'
export const STUDIO_INIT_EVENT = 'mcp_studio_initialized'
export const STUDIO_AUTH_EVENT = 'mcp_studio_authorized'
export const STUDIO_TOKEN_EVENT = 'mcp_studio_token_issued'
export const STUDIO_REFUSED_EVENT = 'mcp_studio_refused'
export const STUDIO_EVENT_PATH = '/api/mcp/studio'
/** A rota do site que o conector chama — a mesma do botão Generate. */
export const STUDIO_GENERATE_PATH = '/api/generate-video-cinematic'
export const STUDIO_USER_AGENT = 'kineo-mcp-studio/1.0'
/** O despacho do site responde em < 90 s na aba; aqui há folga para a fila da fal. */
export const STUDIO_DISPATCH_TIMEOUT_MS = 170_000
/** Depois disto sem desfecho, o sweep do servidor já estornou (CINEMATIC_ABANDON_CUTOFF_MS = 45 min). */
export const STUDIO_JOB_GIVE_UP_MS = 50 * 60 * 1000

export type StudioCtx = { db: SupabaseClient; userId: string; email: string | null; origin: string; publicOrigin: string; channel?: 'chatgpt_plugin'; filmGrant?: string | null; filmCountry?: string }

// ═══ KINEO-MCP-STUDIO-AJUSTE-2010 — o que mudou depois do 1º filme real (Claude fa216362, ChatGPT 6ce0763f) ═══════
// (1) O TÍTULO que a pessoa dá em kineo_create_video chega à biblioteca: o /api/compose/status deriva videos.title da
//     1ª linha do tema, e o caminho "Let AI structure" começa por "[Idea: …]" — a linha inteira é colchete, sai vazia e o
//     título nasce NULL. Em vez de mexer no pipeline compartilhado, o conector preenche videos.title (SÓ quando NULL, SÓ
//     no vídeo DESTA conta) com dispatch.title quando kineo_video_status / kineo_list_videos veem o filme pronto.
// (2) RECONEXÃO = o que a aba do site faz: quando o /api/generate-video-cinematic responde `pending` (409/503) ou cai
//     (sem resposta / 5xx), o débito pode já ter acontecido e o claim fica em 'pending'/'done' — e QUEM resolve esse claim
//     é o PRÓPRIO cliente reenviando a MESMA geração (o refund-sweep só olha claim 'settled'; 'pending'/'done' "are
//     handled by the birth route"). O botão Generate reenvia; o conector não reenviava e não gravava job: o crédito
//     ficava preso e a mesma idempotency_key cobrava de novo. Agora o create reenvia a mesma geração enquanto houver
//     prazo, e se ainda assim não fechar grava o job com o corpo para o kineo_video_status reenviar depois — o claim
//     liquida (o filme segue) ou a rota estorna e libera (status 'refunded').
// I/O injetável para o guardião (scripts/test-mcp-studio-ajuste-2010.mjs) rodar create/status com dublês, sem rede.
export type StudioMinted = Awaited<ReturnType<typeof mintUserSession>>
export type StudioIo = {
  mint: (userId: string, email: string) => Promise<StudioMinted>
  fetch: (url: string, init: RequestInit) => Promise<Response>
  sleep: (ms: number) => Promise<void>
  now: () => number
}
export const STUDIO_REAL_IO: StudioIo = {
  mint: (userId, email) => mintUserSession(userId, email),
  fetch: (url, init) => fetch(url, init),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
}
/** Prazo total do create (a rota do MCP tem maxDuration 300 s): reenvios de `pending` só enquanto couberem. */
export const STUDIO_CREATE_BUDGET_MS = 200_000
/** Quantas vezes o create reenvia a MESMA geração quando a rota responde `pending` (o GenerateClient faz o mesmo). */
export const STUDIO_PENDING_REPLAYS = 6
/** O status só reenvia a geração presa depois disto (dá tempo ao despacho original de terminar sozinho). */
export const STUDIO_STATUS_REPLAY_AFTER_MS = 2 * 60 * 1000
export const STUDIO_STATUS_REPLAY_TIMEOUT_MS = 60_000
/** KINEO-CONECTOR-TRAVA-2512 — sem chave do cliente, o filme pronto ainda responde ao mesmo pedido por isto. Antes de pronto não há prazo. */
export const STUDIO_REPEAT_WINDOW_MS = REPEAT_WINDOW_MINUTES * 60 * 1000
/** Pedido que não se sabe como acabou responde ao mesmo pedido até aqui. O robô da fila desiste antes (PARKED_HARD_STOP_MS, 29 h). */
export const STUDIO_REPEAT_LIMIT_MS = 48 * 60 * 60 * 1000
/** O envio sai até aqui ou não sai: é o que garante o prazo de baixo. */
export const STUDIO_SEND_WITHIN_MS = 30_000
/** Pedido sem registro no site depois disto: nenhum envio dele pode estar vivo (sai em até 30 s e a função do site vive até 300 s), então nada foi cobrado. */
export const STUDIO_RESERVATION_DEAD_MS = 6 * 60 * 1000
/** Etapa do filme que espera na fila e começa sozinho. */
export const STUDIO_STAGE_WAITING = 'waiting_in_line'

type ProfileRow = { created_at?: string | null; video_credits?: number | null; plan?: string | null; has_paid?: boolean | null; trial_status?: unknown; trial_ends_at?: unknown; trial_credits_used?: unknown; email?: string | null }

async function hollywoodAllowed(p: ProfileRow) {
  const { PAID_PLANS, premiumAllowed, decideEngineGate } = await import('@/lib/enginePlanGate')
  const paid = p.has_paid === true || PAID_PLANS.has(p.plan ?? 'free')
  return premiumAllowed(paid, isTrialActive(p)) &&
    decideEngineGate({ engine: 'hollywood', plan: p.plan, profileCreatedAt: p.created_at }).allowed
}

async function readProfile(ctx: StudioCtx): Promise<ProfileRow | null> {
  const { data, error } = await ctx.db
    .from('profiles')
    .select('video_credits, plan, has_paid, trial_status, trial_ends_at, trial_credits_used, email' + (inPluginFilm() ? ', created_at' : ''))
    .eq('id', ctx.userId)
    .maybeSingle()
  return error ? null : ((data as ProfileRow | null) ?? {})
}

export async function studioBalance(ctx: StudioCtx): Promise<(StudioBalance & { hollywoodAllowed?: boolean }) | null> {
  const p = await readProfile(ctx)
  if (!p) return null
  const credits = typeof p.video_credits === 'number' && Number.isFinite(p.video_credits) ? p.video_credits : 0
  const plan = typeof p.plan === 'string' && p.plan ? p.plan.toLowerCase() : 'free'
  const regra = await regraDaConta(ctx.db, ctx.userId) // KINEO-CREDITO-POR-SEGUNDO-2612 — o preço dito e conferido aqui é o que a rota do filme vai cobrar desta conta
  if (!regra) return null
  if (credits <= 0) return { credits, plan, canRender: false, reason: 'This Kineo account has no credits right now.', regra }
  // KINEO-CONECTOR-TRAVA-2512 — a régua de plano pago da rota do filme; importada só aqui porque o módulo traz a Stripe.
  const payingPlan = await import('@/app/api/admin/_shared/mrr').then((m) => m.isPayingPlan(plan), () => undefined)
  return { credits, plan, canRender: true, payingPlan, regra, ...(inPluginFilm() ? { hollywoodAllowed: await hollywoodAllowed(p) } : {}) }
}

export async function studioAccount(ctx: StudioCtx, pausedEngines: readonly string[]): Promise<StudioToolResult> {
  const p = await readProfile(ctx)
  const regra = await regraDaConta(ctx.db, ctx.userId) // KINEO-CREDITO-POR-SEGUNDO-2612
  if (!p || !regra) return { ok: false, error: 'Kineo could not read this account right now. Try again in a minute.' }
  const info = await fetchUserPlan(ctx.db, ctx.userId)
  const credits = typeof p.video_credits === 'number' && Number.isFinite(p.video_credits) ? p.video_credits : 0
  const hideKling = inPluginFilm() && !await hollywoodAllowed(p)
  const engines = engineCatalog(hideKling ? [...pausedEngines, 'hollywood'] : pausedEngines, undefined, regra)
  if (ctx.channel === 'chatgpt_plugin') {
    const paying = await import('@/app/api/admin/_shared/mrr').then(m => m.isPayingPlan(p.plan), () => false)
    for (const engine of engines) {
      const allowed = lengthsFor(engine.engine, '9:16', paying)
      engine.durations = engine.durations.filter(option => allowed.includes(option.seconds))
    }
  }
  const cheapest = engines.flatMap((e) => e.durations.map((d) => d.credits)).reduce((a, b) => Math.min(a, b), Number.POSITIVE_INFINITY)
  const data = {
    plan: typeof p.plan === 'string' && p.plan ? p.plan.toLowerCase() : 'free',
    plan_tier: info.tier,
    has_paid: p.has_paid === true,
    trial_active: isTrialActive(p),
    credits,
    can_render_now: credits > 0 && credits >= cheapest,
    engines,
    plans_url: `${ctx.publicOrigin}/pricing?utm_source=claude_studio_connector`,
    library_url: `${ctx.publicOrigin}/library`,
    // KINEO-CREDITO-POR-SEGUNDO-2612 — a frase é a da conta de quem pergunta.
    note: `${regra === 'segundo' ? 'A Standard film costs one credit per second; every other engine has a set price for each length.' : 'Credits are per film: the engine and the length decide the price.'} A 15-second ${studioEngineLabelDoPedido({ engine: 'seedance', seconds: 15, aspect: '9:16', format: 'film' })} film costs ${estimateCredits('seedance', 15, regra)} credits.`, // KINEO-ROTULO-PORTA-15S-0212 — com a porta 'public', a ordem real dos motores; senão, o rótulo de sempre // KINEO-ROTULO-CONECTOR-H3-1411 — era: Seedance 1.5 (o motor real é o do rótulo)
  }
  return { ok: true, data, summary: `Plan ${data.plan} · ${credits} credits` }
}

export async function studioCounts(ctx: StudioCtx, checkSlots = true): Promise<StudioCounts | null> {
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const activeSince = new Date(Date.now() - ACTIVE_JOB_WINDOW_MS).toISOString()
  const verifyFinished = checkSlots && ctx.channel === 'chatgpt_plugin'
  const [calls, creates, jobs] = await Promise.all([
    ctx.db.from('events').select('id', { count: 'exact', head: true }).eq('user_id', ctx.userId).eq('name', STUDIO_TOOL_EVENT).gte('created_at', hourAgo),
    ctx.db.from('events').select('id', { count: 'exact', head: true }).eq('user_id', ctx.userId).eq('name', STUDIO_TOOL_EVENT).eq('metadata->>tool', TOOL_CREATE).eq('metadata->>charged', 'true').gte('created_at', hourAgo),
    ctx.db.from('mcp_studio_jobs').select(verifyFinished ? 'status, created_at, generation_id, idempotency_key' : 'status, created_at').eq('user_id', ctx.userId).in('status', ['processing', RESERVED]).gte('created_at', activeSince),
  ])
  if (calls.error || creates.error || jobs.error) return null
  // KINEO-CONECTOR-TRAVA-2512 — a reserva só ocupa vaga enquanto o envio dela pode estar vivo.
  const active = ((jobs.data ?? []) as unknown as { status: string; created_at: string; generation_id?: string; idempotency_key?: string | null }[]).filter((j) => j.status !== RESERVED || Date.now() - Date.parse(j.created_at) < STUDIO_RESERVATION_DEAD_MS)
  // O status do plugin é só leitura. Uma tentativa já concluída não deve
  // consumir vaga até o fim da janela só porque ela não atualizou a linha.
  let activeJobs = active.length
  if (verifyFinished && activeJobs >= MAX_ACTIVE_JOBS) {
    for (const job of active) {
      if (!job.generation_id || !job.idempotency_key?.startsWith('chatgpt/') || job.status === RESERVED) continue
      const state = await studioVideoStatus(ctx, job.generation_id)
      if (state.ok && ['completed', 'refunded', 'failed'].includes(String(state.data.status))) activeJobs--
    }
  }
  return { toolCallsLastHour: calls.count ?? 0, createsLastHour: creates.count ?? 0, activeJobs }
}

// ─── kineo_create_video ──────────────────────────────────────────────────────
type JobRow = { id: string; generation_id: string; engine: string; duration: number; credits: number | null; status: string; created_at: string; format: string; dispatch?: unknown; idempotency_key?: string | null } // KINEO-MCP-STUDIO-AJUSTE-2010: + dispatch (título pedido e corpo para reenvio)

// ═══ KINEO-CONECTOR-TRAVA-2512 — UM FILME POR PEDIDO ═════════════════════════════════════════════════════════════
// A linha do job é gravada ANTES da chamada que cobra, com a chave do pedido. O índice único (user_id, idempotency_key) deixa passar um só; a repetição
// recebe o mesmo job_id. Recusa sem cobrança solta a linha. Erro ao ler ou gravar a reserva: para, sem chamar a rota. Se o processo morrer, a linha guarda
// o corpo do pedido e o kineo_video_status lê o registro do site.
// Sem chave do cliente, só o pedido ENCERRADO dá lugar a outro: filme pronto (10 min depois) ou sem filme e sem crédito por devolver (na hora). Em
// produção, na fila, sem desfecho conhecido ou com estorno pendente, o mesmo pedido é o mesmo filme, até 48 h.
const RESERVED = 'reserved'
const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const reservationUnavailable = (): StudioToolResult => ({ ok: false, error: 'Kineo could not save this request right now. Nothing was charged. Try again in a minute.', details: { reason: 'reservation_unavailable' } })

type JobLookup = { ok: true; job: JobRow | null } | { ok: false }
const JOB_COLUMNS = 'id, generation_id, engine, duration, credits, status, created_at, format, dispatch, idempotency_key'

async function findJobByKey(ctx: StudioCtx, key: string): Promise<JobLookup> {
  const { data, error } = await ctx.db.from('mcp_studio_jobs').select(JOB_COLUMNS).eq('user_id', ctx.userId).eq('idempotency_key', key).maybeSingle()
  if (error) console.error('[mcp-studio] job lookup failed:', error.message)
  return error ? { ok: false } : { ok: true, job: (data as JobRow | null) ?? null }
}

/** A impressão do pedido sem chave: conta, texto e escolhas. A barra não existe em chave de cliente, então as duas nunca se confundem. */
function requestFingerprint(userId: string, input: CreateVideoInput): string {
  const text = input.prompt.normalize('NFC').replace(/\s+/g, ' ').trim()
  return `auto/${createHash('sha256').update(JSON.stringify([userId, input.format, text, input.scriptMode, input.engine, input.language, input.aspect])).digest('hex')}/`
}
/** A chave que a linha guarda. Sem duração pedida entra 'auto': o tamanho sai do saldo, e o saldo muda depois do 1º filme. */
export function studioRequestKey(userId: string, input: CreateVideoInput): string {
  return input.idempotencyKey ?? `${requestFingerprint(userId, input)}${input.autoDuration ? 'auto' : input.duration}`
}

/** Os pedidos iguais, do mais novo ao mais velho: pela chave do cliente ou, sem ela, pela impressão com a mesma duração (sem duração pedida, qualquer uma). */
async function findSameRequests(ctx: StudioCtx, input: CreateVideoInput, io: StudioIo): Promise<{ ok: true; jobs: JobRow[] } | { ok: false }> {
  if (input.idempotencyKey) {
    const found = await findJobByKey(ctx, input.idempotencyKey)
    return found.ok ? { ok: true, jobs: found.job ? [found.job] : [] } : found
  }
  const since = new Date(io.now() - STUDIO_REPEAT_LIMIT_MS).toISOString()
  const { data, error } = await ctx.db.from('mcp_studio_jobs').select(JOB_COLUMNS).eq('user_id', ctx.userId).like('idempotency_key', `${requestFingerprint(ctx.userId, input)}%`).gte('created_at', since).order('created_at', { ascending: false }).limit(20)
  if (error) { console.error('[mcp-studio] job lookup failed:', error.message); return { ok: false } }
  return { ok: true, jobs: ((data ?? []) as JobRow[]).filter((j) => input.autoDuration || j.duration === input.duration) }
}

/** A resposta de um pedido já gravado, com o estado de agora. null = ele não vale mais e um filme novo pode começar. */
async function answerFromJob(ctx: StudioCtx, input: CreateVideoInput, job: JobRow, io: StudioIo): Promise<StudioToolResult | null> {
  const current = await studioVideoStatus(ctx, job.generation_id, io) // antes de qualquer prazo: só o estado diz se o pedido acabou
  // PLUGIN_FILMA_2912 — confirmação usada nunca volta a valer, nem mesmo
  // depois de uma falha, estorno, reserva interrompida ou 48 horas.
  if (ctx.channel === 'chatgpt_plugin') {
    if (!current.ok) return reservationUnavailable()
    const exit = asRecord(asRecord(job.dispatch).editor_exit)
    if (inPluginFilm() && exit.open_in_kineo === true && !current.data.refund_pending) {
      return { ok: false, error: 'Open in Kineo', details: { ...exit, replayed: true } }
    }
    return { ok: true, data: { ...current.data, replayed: true, reused: true }, summary: 'Returning the existing request. Nothing was charged again.' }
  }
  if (!current.ok) return current.details?.job_id ? null : reservationUnavailable() // a linha saiu entre as duas leituras, ou a leitura falhou
  const dispatch = asRecord(job.dispatch)
  const { status, stage } = current.data
  const noClientKey = !input.idempotencyKey
  const refundPending = current.data.refund_pending === true
  const over = (status === 'failed' || status === 'refunded') && !refundPending // sem filme e sem crédito por devolver
  if (noClientKey) {
    // O prazo do filme pronto conta do que for mais tarde, o pedido ou o filme; sem hora legível (NaN), não vence. Pedido em aberto só tem o teto.
    const askedMs = Date.parse(job.created_at)
    const endedMs = status === 'completed' ? Math.max(askedMs, Date.parse(String(current.data.completed_at))) : over ? askedMs : Number.NaN
    if (io.now() - endedMs >= STUDIO_REPEAT_WINDOW_MS || io.now() - askedMs >= STUDIO_REPEAT_LIMIT_MS) return null
  }
  // Sem chave do cliente (ou com a reserva que nunca teve resposta), pedir de novo o que acabou sem filme começa de novo na hora.
  const unanswered = dispatch.outcome === RESERVED
  if (over && current.data.review_required !== true && (noClientKey || unanswered)) return null
  // Mais um, a pedido da pessoa: um de cada vez, para a repetição DESTE pedido também não virar outro filme.
  if (noClientKey && input.makeAnother && !(dispatch.make_another === true && status === 'processing')) return null
  const hint = over ? 'To start it again, send a new idempotency_key.'
    : refundPending ? `The credits of this attempt are still being returned. ${noClientKey ? 'After that, the same request starts again; make_another: true starts one more film now.' : 'To start one more film now, send a new idempotency_key.'}`
    : noClientKey && input.makeAnother ? 'One more film from this request is already being made; make_another starts the next one when it is finished.'
      : `Only if the person asks for one more film from this request, send make_another: true${noClientKey ? '' : ' with a new idempotency_key'}.`
  return {
    ok: true,
    data: {
      ...current.data, reused: true, replayed: true, ...(noClientKey ? {} : { idempotency_key: input.idempotencyKey }),
      ...(unanswered && stage === 'submitting' ? { next_step: 'This request is already being submitted. Call kineo_video_status with this job_id in about a minute. If the job is gone by then, Kineo refused the request before any charge: send it again to see why.' } : {}),
    },
    summary: `Same request already recorded — returning its existing outcome (nothing charged again).${current.data.review_required === true ? '' : ` ${hint}`}`,
  }
}

/** O pedido igual já gravado, para o despachante responder antes dos tetos e do saldo. null = pedido novo. */
export async function studioRepeatedRequest(ctx: StudioCtx, input: CreateVideoInput, io: StudioIo = STUDIO_REAL_IO): Promise<StudioToolResult | null> {
  // Uma chave fornecida pelo cliente do Studio nunca contém barra.
  if (ctx.channel === 'chatgpt_plugin' && !input.idempotencyKey?.startsWith('chatgpt/')) return reservationUnavailable()
  const same = await findSameRequests(ctx, input, io)
  if (!same.ok) return reservationUnavailable()
  for (const job of same.jobs) { // o mais novo pode já ter acabado e um anterior ainda estar em aberto
    const known = await answerFromJob(ctx, input, job, io)
    if (known) return known
  }
  return null
}

/** Grava a reserva. Chave ocupada: devolve o filme de quem a tem ou, se ele já não vale, solta a chave dele e tenta outra vez. */
async function reserveRequest(ctx: StudioCtx, input: CreateVideoInput, generationId: string, dispatch: Record<string, unknown>, io: StudioIo): Promise<StudioToolResult | null> {
  const key = studioRequestKey(ctx.userId, input)
  for (let attempt = 0; attempt < 5; attempt++) {
    const { error } = await ctx.db.from('mcp_studio_jobs').insert({
      user_id: ctx.userId,
      idempotency_key: key,
      generation_id: generationId,
      format: input.format,
      engine: input.engine,
      duration: input.duration,
      credits: null,
      status: RESERVED,
      dispatch: { outcome: RESERVED, ...dispatch },
    })
    if (!error) return null
    if (error.code !== '23505' && !/duplicate key/i.test(error.message)) {
      console.error('[mcp-studio] job row insert failed:', error.message)
      await releaseRequest(ctx, generationId) // a linha pode ter entrado apesar do erro, e esta geração nunca foi enviada
      return reservationUnavailable()
    }
    const holder = await findJobByKey(ctx, key)
    if (!holder.ok) return reservationUnavailable()
    if (!holder.job) continue
    const known = await answerFromJob(ctx, input, holder.job, io)
    if (known) return known
    // Só solta a chave se ela ainda for deste job: de dois ao mesmo tempo, o índice deixa um só ficar com ela. Com make_another o anterior pode estar em
    // aberto: a chave dele muda, mas guarda a impressão, e a repetição ainda o acha.
    const freed = input.idempotencyKey || input.makeAnother ? `${key}/${holder.job.generation_id}` : null
    const { error: freeErr } = await ctx.db.from('mcp_studio_jobs').update({ idempotency_key: freed }).eq('user_id', ctx.userId).eq('idempotency_key', key).eq('generation_id', holder.job.generation_id)
    if (freeErr) { console.error('[mcp-studio] job key release failed:', freeErr.message); return reservationUnavailable() }
  }
  return reservationUnavailable()
}

/** Fecha a reserva com o que a rota respondeu. Se esta gravação falhar, a reserva continua lá e o status acha o filme pelo registro do site. */
async function completeRequest(ctx: StudioCtx, generationId: string, row: { status: string; credits: number | null; dispatch: Record<string, unknown>; idempotency_key?: null }, at: string): Promise<void> {
  const { error } = await ctx.db.from('mcp_studio_jobs').update({ ...row, updated_at: at }).eq('user_id', ctx.userId).eq('generation_id', generationId)
  if (error) console.error('[mcp-studio] job row update failed:', error.message)
}

/** A rota recusou sem cobrar: a reserva sai, e o mesmo texto pode ser pedido de novo na hora. */
async function releaseRequest(ctx: StudioCtx, generationId: string): Promise<void> {
  const { error } = await ctx.db.from('mcp_studio_jobs').delete().eq('user_id', ctx.userId).eq('generation_id', generationId)
  if (error) console.error('[mcp-studio] job row release failed:', error.message)
}

function readNumber(o: Record<string, unknown>, keys: string[]): number | null {
  for (const k of keys) {
    const v = o[k]
    if (typeof v === 'number' && Number.isFinite(v)) return v
  }
  return null
}

// PEDIDO-MCP-2610: only the explicit, generation-bound scene review is terminal.
// Ordinary timeouts/outages keep their established recovery path.
type StudioReview = {
  generationId: string; reason: 'scene_description_requires_review'; qualityCheckFailed: true;
  review_required: true; retryable: false; refunded: boolean; refundConfirmed: boolean; claimReleased: boolean;
}
function readStudioReview(status: number, data: Record<string, unknown>, generationId: string): StudioReview | null {
  if (status < 400 || data.generationId !== generationId || data.reason !== 'scene_description_requires_review'
    || data.qualityCheckFailed !== true || data.review_required !== true || data.retryable !== false) return null
  const refunded = data.refunded === true && data.refundConfirmed === true
  return { generationId, reason: 'scene_description_requires_review', qualityCheckFailed: true,
    review_required: true, retryable: false, refunded, refundConfirmed: refunded, claimReleased: data.claimReleased === true }
}
function studioReviewOutcome(review: StudioReview) {
  const refundPending = !review.refundConfirmed
  const status = refundPending ? 'failed' : 'refunded'
  const message = refundPending
    ? 'This attempt stopped for review. The credit refund is not confirmed yet. Do not start it again; contact Kineo support if it remains unresolved. Status checks do not restart generation.'
    : review.claimReleased
      ? 'This attempt stopped for review and its credits were returned. Review the scene descriptions before explicitly starting a new attempt.'
      : 'This attempt stopped for review and its credits were returned, but release of the attempt is not confirmed yet. Contact Kineo support before starting it again.'
  return { status, reason: review.reason, review_required: true, retryable: false,
    refund_pending: refundPending, refund_confirmed: review.refundConfirmed, claim_released: review.claimReleased,
    credits_charged: null, message }
}

export async function studioCreateVideo(ctx: StudioCtx, input: CreateVideoInput, estimate: number, io: StudioIo = STUDIO_REAL_IO): Promise<StudioToolResult> {
  const known = await studioRepeatedRequest(ctx, input, io)
  if (known) return known
  if (!ctx.email) return { ok: false, error: 'This account has no e-mail on file, so the connector cannot sign in for it. Nothing was charged.', details: { reason: 'no_email' } }

  const startedAt = io.now()
  const plugin = ctx.channel === 'chatgpt_plugin'
  const generationId = plugin ? 'gptfilm-' + randomUUID() : randomUUID()
  const proof = plugin ? pluginQuoteProof(ctx.userId, generationId, input.duration, estimate) : null
  if (plugin && (!pluginFilmaEnabled() || !proof)) return reservationUnavailable()
  const body: Record<string, unknown> = {
    generationId,
    prompt: input.prompt,
    duration: input.duration,
    language: input.language,
    ...(input.aspect !== '9:16' ? { aspect: input.aspect } : {}),
    script_mode: input.scriptMode,
    engine: input.engine,
  }
  // O que o job guarda em qualquer desfecho: o título e se foi pedido como mais um filme do mesmo pedido.
  const note = { title: input.title, ...(plugin ? { channel: ctx.channel, quoted_credits: estimate } : {}),
    ...(input.makeAnother ? { make_another: true } : {}) }
  const taken = await reserveRequest(ctx, input, generationId, { replay: body, ...portaDoPedidoNoJob0212(input), ...note }, io)
  if (taken) return taken
  const minted = await io.mint(ctx.userId, ctx.email).catch((e: unknown) => ({ ok: false as const, error: e instanceof Error ? e.message : String(e) })) // KINEO-MCP-STUDIO-AJUSTE-2010: mintUserSession(ctx.userId, ctx.email) pelo I/O injetável
  if (!minted.ok || io.now() - startedAt > STUDIO_SEND_WITHIN_MS) {
    console.error('[mcp-studio] session mint failed:', minted.ok ? 'too slow' : minted.error)
    if (minted.ok) await minted.session.dispose()
    await releaseRequest(ctx, generationId)
    return { ok: false, error: 'Kineo could not sign in to this account for the render. Try again in a minute; nothing was charged.', details: { reason: 'session_mint_failed' } }
  }
  let res: Response | null = null
  let data: Record<string, unknown> = {}
  try {
    // KINEO-MCP-STUDIO-AJUSTE-2010 — `pending` = a MESMA geração ainda fechando: reenvia o MESMO corpo (o claim casa pela
    // impressão digital) enquanto houver prazo, como a aba do site faz. Nada novo é cobrado: a chave do débito é a geração.
    for (let attempt = 0; attempt <= STUDIO_PENDING_REPLAYS; attempt++) {
      const left = STUDIO_CREATE_BUDGET_MS - (io.now() - startedAt)
      if (attempt > 0 && left < 15_000) break
      res = null
      data = {}
      try {
        res = await io.fetch(`${ctx.origin}${STUDIO_GENERATE_PATH}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', cookie: minted.session.cookie, 'user-agent': STUDIO_USER_AGENT, 'x-kineo-mcp-studio': '1',
            ...(proof ? { 'x-kineo-film-owner': ctx.userId, [PLUGIN_QUOTE_HEADER]: proof, ...filmCountryHeaders(ctx.userId, generationId, ctx.filmCountry) } : {}) },
          body: JSON.stringify(body),
          ...(plugin ? { redirect: 'error' as const } : {}),
          cache: 'no-store',
          signal: AbortSignal.timeout(Math.max(10_000, Math.min(STUDIO_DISPATCH_TIMEOUT_MS, left))),
        })
        data = (await res.json().catch(() => ({}))) as Record<string, unknown>
        if (plugin) data = asRecord(data)
      } catch (e) {
        console.error('[mcp-studio] dispatch failed:', e instanceof Error ? e.message : String(e))
        res = null
        break
      }
      if (readStudioReview(res.status, data, generationId)) break // PEDIDO-MCP-2610: explicit review is never an outage replay.
      if (!isPendingAnswer(res.status, data)) break
      const wait = typeof data.retry_after_ms === 'number' && Number.isFinite(data.retry_after_ms) ? data.retry_after_ms : 2500
      await io.sleep(Math.min(Math.max(wait, 1000), 5000))
    }
  } finally {
    await minted.session.dispose()
  }
  const answeredAt = new Date(io.now()).toISOString()
  /** O job guarda o código, a hora e se quem respondeu foi a própria rota (e não a rede no caminho). */
  const complete = (status: string, credits: number | null, dispatch: Record<string, unknown>, freeKey = false) => completeRequest(ctx, generationId, {
    status, credits, dispatch: { http_status: res?.status ?? null, answered_at: answeredAt, route_answer: res?.ok === true || typeof data.error === 'string', ...dispatch, ...note }, ...(freeKey && !plugin ? { idempotency_key: null } : {}),
  }, answeredAt)
  // Sem recibo confiável, não apresentar o valor estimado como crédito debitado.
  const pendingPlugin = async (reason: string): Promise<StudioToolResult> => {
    await complete('processing', null, { outcome: reason, replay: body, ...portaDoPedidoNoJob0212(input) })
    return { ok: false, error: 'The submission is not confirmed. Check kineo_video_status before making another request.',
      details: { reason, job_id: generationId, http_status: res?.status ?? null, poll_after_seconds: 60 } }
  }
  if (plugin && res && ((data.generationId !== undefined && data.generationId !== generationId) ||
    (res.ok && data.parked !== true && data.credits_charged !== estimate))) return pendingPlugin('dispatch_unverified')
  const review = res ? readStudioReview(res.status, data, generationId) : null
  if (review) {
    const outcome = studioReviewOutcome(review)
    // Só no Studio a revisão resolvida libera a chave. No plugin permanece o recibo.
    await complete(outcome.status, null, { outcome: 'review_required', review }, review.refundConfirmed && review.claimReleased)
    return { ok: false, error: outcome.message, details: { ...outcome, job_id: generationId, http_status: res!.status } }
  }
  // O site guardou o pedido na fila: nada foi cobrado e o filme começa sozinho. Não é erro nem estorno.
  if (res && data.parked === true) {
    await complete('processing', null, { outcome: 'parked', parked: true, ...portaDoPedidoNoJob0212(input) })
    const waiting = waitingInLine({ job_id: generationId, engine: input.engine, engine_label: studioEngineLabelDoPedido({ engine: input.engine, seconds: input.duration, aspect: input.aspect, format: input.format }), duration_seconds: input.duration, library_url: `${ctx.publicOrigin}/library` })
    return { ok: true, data: { ...waiting, aspect: input.aspect }, summary: waiting.message }
  }
  // O site pode devolver 4xx depois de ter cobrado e estornado, ou confirmar
  // o estorno já no 5xx. Uma repetição dessa confirmação não é um novo filme.
  if (plugin && res && !res.ok && !isPendingAnswer(res.status, data) &&
    (data.refundConfirmed === true || (res.status < 500 && data.resume_same_generation !== true && data.charged !== true && data.refundConfirmed !== false))) {
    const refunded = data.refundConfirmed === true && data.refunded === true
    const status = refunded ? 'refunded' : 'failed'
    if (inPluginFilm() && (res.status === 402 || (res.status === 422 && data.freeAttemptUnavailable === true))) {
      const needed = readNumber(data, ['needed'])
      const balance = readNumber(data, ['balance'])
      // A concurrent debit can leave only the two amounts on the 402.
      const fallback = needed !== null && balance !== null && needed > balance ? 'insufficient_credits' : 'account_unavailable'
      const reason = data.region === 'region_paid_only' ? data.region :
        data.freeAttemptUnavailable === true ? 'free_attempt_unavailable' :
        typeof data.reason === 'string' && /^[a-z0-9_]{1,64}$/.test(data.reason) && !/price|buy|upgrade|subscribe|checkout/.test(data.reason)
          ? data.reason : fallback
      const exit = { open_in_kineo: true, reason, refunded, uncharged: data.charged === false, needed, balance }
      await complete(status, null, { outcome: 'plugin_refused', refunded, editor_exit: exit })
      return { ok: false, error: 'Open in Kineo', details: { ...exit, job_id: generationId, http_status: res.status } }
    }
    await complete(status, null, { outcome: 'plugin_refused', refunded })
    const reason = res.status === 402 ? 'no_balance' : typeof data.reason === 'string' ? data.reason : `http_${res.status}`
    return { ok: false, error: refunded ? 'The film could not be made. Kineo returned the credits.' : 'The film could not be made. Check the request before starting a new one.',
      details: { reason, status, job_id: generationId, http_status: res.status, ...(refunded ? { refund_confirmed: true } : {}) } }
  }
  const plans = `${ctx.publicOrigin}/pricing?utm_source=claude_studio_connector`
  // Sem resposta, `pending` até o fim do prazo, ou 5xx: o débito PODE ter acontecido. Grava o job (com o corpo, para o
  // kineo_video_status reenviar a mesma geração) — a mesma idempotency_key passa a devolver ESTE job, nunca cobra de novo.
  if (!res || isPendingAnswer(res.status, data) || res.status >= 500) {
    const reason = !res ? 'dispatch_timeout' : isPendingAnswer(res.status, data) ? 'pending' : `http_${res.status}`
    if (plugin) return pendingPlugin(reason)
    await complete('processing', estimate, { outcome: reason, replay: body, ...portaDoPedidoNoJob0212(input) }) // KINEO-ROTULO-PORTA-15S-0212
    const where = `Call kineo_video_status with job_id ${generationId} in a minute`
    const msg = !res
      ? `Kineo did not answer the render request in time. ${where}: it shows whether the film started; if it did not, nothing stays charged — any credits taken for this attempt are returned automatically.`
      : isPendingAnswer(res.status, data)
        ? `Kineo is still confirming this render. ${where}: it finishes the confirmation; if the render cannot start, the credits are returned automatically.`
        : `${typeof data.error === 'string' && data.error ? data.error : 'Kineo could not start this render.'} ${where}: if any credits were taken for this attempt, they are returned automatically.`
    return { ok: false, error: msg, details: { reason, job_id: generationId, http_status: res?.status ?? null, charged: data.charged === true, poll_after_seconds: 60 } }
  }
  const message = typeof data.error === 'string' && data.error ? data.error : null
  // Recusa com a cobrança ainda em aberto (cenas já enviadas, ou estorno sem confirmação): a linha fica com o corpo, e o status reconecta a mesma geração.
  if (!res.ok && (data.resume_same_generation === true || data.charged === true || data.refundConfirmed === false)) {
    await complete('processing', null, { outcome: `http_${res.status}`, replay: body, ...portaDoPedidoNoJob0212(input) })
    if (plugin) return { ok: false, error: 'This request is still being resolved. Check kineo_video_status before making another request.',
      details: { reason: 'pending', job_id: generationId, http_status: res.status, poll_after_seconds: 60 } }
    return { ok: false, error: `${message ?? 'Kineo could not finish this request.'} Do not send it again: call kineo_video_status with job_id ${generationId}, which reconnects this same film. Plans: ${plans}`, details: { reason: typeof data.reason === 'string' ? data.reason : `http_${res.status}`, job_id: generationId, http_status: res.status, plans_url: plans, balance: readNumber(data, ['balance']) } }
  }
  if (!res.ok) await releaseRequest(ctx, generationId)
  if (res.status === 400 && data.reason === 'sexual_content_refused' && message && data.charged === false) {
    return { ok: false, error: message, details: { reason: data.reason, http_status: res.status, charged: false } }
  }
  if (res.status === 402) {
    return { ok: false, error: `${message ?? 'This engine or length needs a plan the account does not have.'} Nothing was charged. Plans: ${plans}`, details: { reason: typeof data.reason === 'string' ? data.reason : 'plan_required', plans_url: plans, balance: readNumber(data, ['balance']) } }
  }
  if (!res.ok) {
    return { ok: false, error: `${message ?? 'Kineo refused this request.'} Nothing was charged.`, details: { reason: typeof data.reason === 'string' ? data.reason : `http_${res.status}`, http_status: res.status, charged: data.charged === true } }
  }
  const charged = plugin ? estimate : readNumber(data, ['cost', 'creditCost', 'credits_charged', 'credits']) ?? estimate
  await complete('processing', charged, { ...portaDoPedidoNoJob0212(input) /* KINEO-ROTULO-PORTA-15S-0212 */, scenes: Array.isArray(data.falRequestIds) ? data.falRequestIds.length : null, quality: typeof data.quality === 'string' ? data.quality : null })
  const minutes = estimatedMinutes(input.engine, input.duration)
  return {
    ok: true,
    data: {
      job_id: generationId,
      status: 'processing',
      engine: input.engine,
      engine_label: studioEngineLabelDoPedido({ engine: input.engine, seconds: input.duration, aspect: input.aspect, format: input.format }), // KINEO-ROTULO-PORTA-15S-0212
      duration_seconds: input.duration,
      language: typeof data.language === 'string' && data.language ? data.language : input.language, // KINEO-VOZ-NATIVA-HOLLYWOOD-0211 — a língua que a rota RESOLVEU (texto > pedido), não o eco do pedido
      aspect: input.aspect,
      credits_charged: charged,
      estimated_minutes: minutes,
      poll_after_seconds: 60,
      library_url: `${ctx.publicOrigin}/library`,
      next_step: `The film is rendering. Call ${'kineo_video_status'} with this job_id about once a minute until it is completed.`,
    },
    summary: `Render started (${studioEngineLabelDoPedido({ engine: input.engine, seconds: input.duration, aspect: input.aspect, format: input.format })}, ${input.duration}s, ${charged} credits). Check kineo_video_status with job_id ${generationId} in about a minute.`,
  }
}

/** KINEO-MCP-STUDIO-AJUSTE-2010 — a rota respondeu "a mesma geração ainda está fechando; reenvie". */
export function isPendingAnswer(status: number, data: Record<string, unknown>): boolean {
  return (status === 409 || status === 503) && data.pending === true
}

/** KINEO-CONECTOR-TRAVA-2512 — a resposta do filme que espera na fila: a mesma no create e no status. */
function waitingInLine<T extends { job_id: string }>(job: T) {
  return { ...job, status: 'processing', stage: STUDIO_STAGE_WAITING, parked: true, credits_charged: 0, poll_after_seconds: 600,
    message: 'The video engine is paused right now. This film is saved in line and starts by itself; the person gets an email when it is ready. Nothing is charged while it waits: the credits are used only when it starts. Do not send it again.' }
}

type QueueState = { ok: false } | { ok: true; waiting: boolean; closed: string | null; resumedAs: string | null; closedMs: number }
/** O que aconteceu com o filme na fila: ainda espera, começou com outra geração, ou foi fechado sem começar. */
async function readQueue(ctx: StudioCtx, generationId: string, knownParked: boolean): Promise<QueueState> {
  const { data, error } = await ctx.db.from('events').select('name, metadata, created_at').eq('user_id', ctx.userId).eq('session_id', generationId).in('name', [PARKED_EVENT, PARKED_CLOSED_EVENT]).limit(10)
  if (error) return { ok: false }
  const rows = (data ?? []) as { name: string; metadata: unknown; created_at: string }[]
  const closing = rows.find((r) => r.name === PARKED_CLOSED_EVENT)
  if (!closing) return { ok: true, waiting: knownParked || rows.some((r) => r.name === PARKED_EVENT), closed: null, resumedAs: null, closedMs: Number.NaN }
  const meta = asRecord(closing.metadata)
  const outcome = typeof meta.outcome === 'string' ? meta.outcome : 'unknown'
  const resumedAs = outcome === 'resumed' && typeof meta.resume_generation_id === 'string' && meta.resume_generation_id ? meta.resume_generation_id : null
  return { ok: true, waiting: false, closed: outcome, resumedAs, closedMs: Date.parse(closing.created_at) }
}
/** Não há crédito tirado por esta geração (nunca houve, ou já voltou). Sem conseguir ler, false: na dúvida, há cobrança. */
async function nothingDebited(ctx: StudioCtx, generationId: string): Promise<boolean> {
  const { data, error } = await ctx.db.from('credit_debits').select('refunded_at').eq('user_id', ctx.userId).eq('render_id', `cinematic-${cinematicClaimId(ctx.userId, generationId)}`).maybeSingle()
  return !error && (!data || typeof data.refunded_at === 'string')
}

// O site e o varredor são os únicos responsáveis pelo estorno. O plugin só
// informa o que o razão da geração desta conta confirma, inclusive na retomada.
async function pluginFailedFilm(ctx: StudioCtx, generationId: string, base: Record<string, unknown>): Promise<StudioToolResult> {
  const { data, error } = await ctx.db.from('credit_debits').select('refunded_at')
    .eq('user_id', ctx.userId).eq('render_id', `cinematic-${cinematicClaimId(ctx.userId, generationId)}`).maybeSingle()
  const refunded = !error && typeof data?.refunded_at === 'string' && Number.isFinite(Date.parse(data.refunded_at))
  const pending = !!error || (!!data && !refunded)
  const message = refunded ? 'The film could not be made. Kineo returned the credits.'
    : pending ? 'The film could not be made. The credit return is not confirmed yet. Check again later.'
      : 'The film could not be made. There is no credit charge recorded for it.'
  return { ok: true, data: { ...base, status: refunded ? 'refunded' : 'failed', refund_confirmed: refunded, refund_pending: pending, message }, summary: message }
}
/** Fechamentos em que o robô da fila confirmou que nada foi cobrado. */
const QUEUE_ENDED: Readonly<Record<string, string>> = {
  superseded: 'This film was waiting in line and a newer film from this account took its place. Nothing was charged for it.',
  expired: 'This film waited in line for a day and could not start. Nothing was charged.',
  failed: 'This film was waiting in line and could not start. Nothing was charged.',
  invalid_request: 'This film was waiting in line and could not start. Nothing was charged.',
}

// ─── kineo_video_status ──────────────────────────────────────────────────────
type VideoRow = { id: string; title: string | null; status: string | null; video_url: string | null; final_video_url: string | null; duration: number | null; quality_mode: string | null; created_at: string; published_at: string | null; render_id?: string | null; engine_used?: string | null }
const VIDEO_COLUMNS = 'id, title, status, video_url, final_video_url, duration, quality_mode, created_at, published_at, render_id'
// KINEO-ROTULO-PORTA-15S-0212 — o filme pronto lê também o motor que o fez; a leitura que falhar volta às colunas de antes (o status nunca fica pior que hoje)
const VIDEO_COLUMNS_COM_MOTOR = `${VIDEO_COLUMNS}, engine_used`
async function lerVideos0212<T>(ler: (colunas: string) => PromiseLike<{ data: T | null; error: unknown }>): Promise<{ data: T | null; error: unknown }> {
  const comMotor = await ler(VIDEO_COLUMNS_COM_MOTOR)
  return comMotor.error ? ler(VIDEO_COLUMNS) : comMotor
}

function videoLinks(ctx: StudioCtx, v: VideoRow): { video_url: string | null; watch_url: string | null } {
  const url = v.final_video_url || v.video_url || null
  return { video_url: url, watch_url: v.published_at ? `${ctx.publicOrigin}/v/${v.id}` : null }
}

/** KINEO-MCP-STUDIO-AJUSTE-2010 — o título pedido em kineo_create_video (dispatch.title), saneado. */
export function studioJobTitle(dispatch: unknown): string | null {
  const t = dispatch && typeof dispatch === 'object' ? (dispatch as Record<string, unknown>).title : null
  return typeof t === 'string' && t.trim() ? t.trim().slice(0, 120) : null
}

/** KINEO-MCP-STUDIO-AJUSTE-2010 — grava o título na biblioteca: SÓ se videos.title for NULL e SÓ no vídeo desta conta. */
export async function fillStudioVideoTitle(ctx: StudioCtx, videoId: string, title: string | null): Promise<boolean> {
  if (!title) return false
  const { error } = await ctx.db.from('videos').update({ title }).eq('id', videoId).eq('user_id', ctx.userId).is('title', null)
  if (error) console.error('[mcp-studio] title fill failed:', error.message)
  return !error
}

/** KINEO-MCP-STUDIO-AJUSTE-2010 — reenvia a MESMA geração presa (claim 'pending'/'done'), como a aba do site faz. */
async function replayStuckGeneration(ctx: StudioCtx, replay: Record<string, unknown>, io: StudioIo, dispatch: Record<string, unknown>): Promise<{ status: number; review: StudioReview | null } | null> {
  if (!ctx.email || replay.generationId === undefined) return null
  // Mesmo uma reconexão pelo Studio conserva o teto que a pessoa confirmou.
  let proof: string | null = null
  if (dispatch.channel === 'chatgpt_plugin') {
    if (!pluginFilmaEnabled()) return null
    if (typeof replay.generationId !== 'string' || typeof replay.duration !== 'number' || typeof dispatch.quoted_credits !== 'number') return null
    proof = pluginQuoteProof(ctx.userId, replay.generationId, replay.duration, dispatch.quoted_credits)
    if (!proof) return null
  }
  const minted = await io.mint(ctx.userId, ctx.email)
  if (!minted.ok) return null
  try {
    const res = await io.fetch(`${ctx.origin}${STUDIO_GENERATE_PATH}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: minted.session.cookie, 'user-agent': STUDIO_USER_AGENT, 'x-kineo-mcp-studio': '1',
        ...(proof ? { 'x-kineo-film-owner': ctx.userId, [PLUGIN_QUOTE_HEADER]: proof } : {}) },
      body: JSON.stringify(replay),
      ...(proof ? { redirect: 'error' as const } : {}),
      cache: 'no-store',
      signal: AbortSignal.timeout(STUDIO_STATUS_REPLAY_TIMEOUT_MS),
    })
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
    return { status: res.status, review: typeof replay.generationId === 'string' ? readStudioReview(res.status, data, replay.generationId) : null }
  } catch (e) {
    console.error('[mcp-studio] replay failed:', e instanceof Error ? e.message : String(e))
    return null
  } finally {
    await minted.session.dispose()
  }
}

/** KINEO-ROTULO-PORTA-15S-0212 [revisão 03/12, achado 2] — o que o job grava do pedido: o formato e se ele entrou na porta do filme de 15 s (o rótulo que o
 *  kineo_create_video anunciou). Gravado nos jobs do render iniciado e do despacho sem resposta; o pedido barrado na revisão (nunca renderizou) não leva. */
export function portaDoPedidoNoJob0212(input: Pick<CreateVideoInput, 'engine' | 'duration' | 'aspect' | 'format'>): { aspect: string; porta_15s_0212: boolean } {
  return { aspect: input.aspect, porta_15s_0212: portaPublica15s0212({ engine: input.engine, seconds: input.duration, aspect: input.aspect, format: input.format }) }
}
/** KINEO-ROTULO-PORTA-15S-0212 — o job foi pedido na porta do filme de 15 s (gravado no dispatch na criação; job de antes desta marca: false, a regra de antes). */
export function jobNaPorta15s0212(dispatch: unknown): boolean {
  return !!dispatch && typeof dispatch === 'object' && (dispatch as Record<string, unknown>).porta_15s_0212 === true
}
/** KINEO-ROTULO-PORTA-15S-0212 — o rótulo do filme PRONTO: o motor que o fez; pedido da porta sem engine_used legível = null (omitir); senão, a regra de antes. */
export function rotuloDoPronto0212(job: { engine: string; created_at: string }, portaDoJob: boolean, engineUsed: string | null | undefined): string | null {
  const code = typeof engineUsed === 'string' ? engineUsed.trim().toLowerCase() : ''
  const legivel = code === 'seedance15_fallback' || code === 'seedance15_cap' || !!engineLabelFor(null, code || null)
  if (!legivel && (portaDoJob || job.engine === 'seedance')) return null
  return studioEngineLabelDoFilme(job.engine as never, job.created_at, engineUsed)
}

/** KINEO-ROTULO-PORTA-15S-0212 — os dados do filme pronto com o rótulo do motor real; sem rótulo legível num pedido da porta, a chave sai (mesma ordem de campos). */
function comRotuloDoPronto0212<T extends { engine_label: string }>(base: T, job: { engine: string; created_at: string }, portaDoJob: boolean, engineUsed: string | null | undefined): Omit<T, 'engine_label'> & { engine_label?: string } {
  const rotulo = rotuloDoPronto0212(job, portaDoJob, engineUsed)
  if (rotulo !== null) return { ...base, engine_label: rotulo }
  const { engine_label: _semRotulo, ...resto } = base
  return resto
}

export async function studioVideoStatus(ctx: StudioCtx, jobId: string, io: StudioIo = STUDIO_REAL_IO): Promise<StudioToolResult> {
  const readOnly = ctx.channel === 'chatgpt_plugin'
  const { data: jobData, error: jobErr } = await ctx.db.from('mcp_studio_jobs').select('id, generation_id, engine, duration, credits, status, created_at, format, dispatch').eq('user_id', ctx.userId).eq('generation_id', jobId).maybeSingle()
  if (jobErr) return { ok: false, error: 'Kineo could not read this job right now. Try again in a minute.' }
  const job = jobData as JobRow | null
  if (!job) return { ok: false, error: 'No video job with this job_id in this Kineo account.', details: { job_id: jobId } }
  const startedMs = Date.parse(job.created_at)
  const elapsedMs = Number.isFinite(startedMs) ? Math.max(0, io.now() - startedMs) : null
  const elapsedMin = elapsedMs === null ? null : Math.round(elapsedMs / 60000)
  // KINEO-CONECTOR-TRAVA-2512 — o tempo mostrado conta do pedido; os prazos abaixo contam da resposta da rota ou, sem ela, da reserva.
  const dispatch = asRecord(job.dispatch)
  const unanswered = dispatch.outcome === RESERVED
  const answeredMs = typeof dispatch.answered_at === 'string' ? Date.parse(dispatch.answered_at) : Number.NaN
  let waitMs = elapsedMs !== null && Number.isFinite(answeredMs) ? Math.max(0, io.now() - answeredMs) : elapsedMs
  const jobTitle = studioJobTitle(job.dispatch)
  const portaDoJob = jobNaPorta15s0212(job.dispatch) // KINEO-ROTULO-PORTA-15S-0212 [revisão 03/12, achado 2] — em andamento, falha e estorno: o rótulo que o kineo_create_video anunciou
  const base = { ...(readOnly && dispatch.channel === ctx.channel ? { channel: ctx.channel } : {}),
    job_id: job.generation_id, engine: job.engine, engine_label: portaDoJob ? rotuloDaPorta15s0212() : studioEngineLabel(job.engine as never, job.created_at) /* KINEO-ROTULO-CONECTOR-H3-1411 — filme antigo mantém o motor que o fez */, duration_seconds: job.duration, credits_charged: job.credits, started_at: job.created_at, elapsed_minutes: elapsedMin, library_url: `${ctx.publicOrigin}/library` }
  if (dispatch.outcome === 'plugin_refused') {
    if (dispatch.refunded !== true) return pluginFailedFilm(ctx, job.generation_id, base)
    const message = 'The film could not be made. Kineo returned the credits.'
    return { ok: true, data: { ...base, status: 'refunded', refund_confirmed: true, refund_pending: false, message }, summary: message }
  }

  const readFilm = async (generationId: string) => {
    const [claim, compose] = await Promise.all([
      ctx.db.from('events').select('metadata').eq('id', cinematicClaimId(ctx.userId, generationId)).eq('user_id', ctx.userId).eq('name', CINEMATIC_CLAIM_EVENT).maybeSingle(),
      ctx.db.from('events').select('metadata').eq('user_id', ctx.userId).eq('name', COMPOSE_CLAIM_EVENT).eq('session_id', generationId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    ])
    const claimMeta = asRecord(claim.data?.metadata)
    const modelos = claimMeta.fal_models
    if (Array.isArray(modelos) && modelos.length === 1 && typeof modelos[0] === 'string') {
      const ativo = engineOf(modelos[0])
      if (ativo) base.engine_label = studioEngineLabelDoFilme(job.engine as never, job.created_at, ativo)
    }
    const composeMeta = asRecord(compose.data?.metadata)
    const renderId = typeof composeMeta.render_id === 'string' ? composeMeta.render_id : null
    let video: VideoRow | null = null
    if (renderId) {
      const { data } = await lerVideos0212((colunas) => ctx.db.from('videos').select(colunas).eq('user_id', ctx.userId).eq('render_id', renderId).maybeSingle()) // KINEO-ROTULO-PORTA-15S-0212
      video = (data as VideoRow | null) ?? null
    }
    // Quanto saiu da conta, quando o job não chegou a guardar: o registro do site tem o valor.
    if (base.credits_charged === null && claimMeta.status === 'settled' && typeof claimMeta.credit_cost === 'number') base.credits_charged = claimMeta.credit_cost
    return { claim, claimMeta, renderId, video }
  }
  let { claim, claimMeta, renderId, video } = await readFilm(job.generation_id)
  const finish = async (status: string) => {
    if (readOnly) return
    if (job.status !== status) await ctx.db.from('mcp_studio_jobs').update({ status, updated_at: new Date().toISOString() }).eq('id', job.id).eq('user_id', ctx.userId)
  }

  // PEDIDO-MCP-2610: reconcile financial evidence by reading only. A review
  // must never flow into replayStuckGeneration, even if a stale replay exists.
  const savedReview = job.dispatch && typeof job.dispatch === 'object' ? (job.dispatch as Record<string, unknown>).review : null
  const review = savedReview && typeof savedReview === 'object' && !Array.isArray(savedReview)
    ? readStudioReview(503, savedReview as Record<string, unknown>, job.generation_id) : null
  if (review) {
    const { data: debit, error: debitError } = await ctx.db.from('credit_debits').select('refunded_at')
      .eq('user_id', ctx.userId).eq('render_id', `cinematic-${cinematicClaimId(ctx.userId, job.generation_id)}`).maybeSingle()
    const refundConfirmed = review.refundConfirmed || job.status === 'refunded' || (!debitError && typeof debit?.refunded_at === 'string' && Number.isFinite(Date.parse(debit.refunded_at)))
    const claimReleased = review.claimReleased || (!claim.error && claimMeta.status === 'released')
    const outcome = studioReviewOutcome({ ...review, refunded: refundConfirmed, refundConfirmed, claimReleased })
    await finish(outcome.status)
    return { ok: true, data: { ...base, ...outcome }, summary: outcome.message }
  }

  // KINEO-CONECTOR-TRAVA-2512 — o filme na fila: a geração original fica "released", mas ele não foi devolvido; o robô o começa com outra geração.
  let resumed = false
  let filmGeneration = job.generation_id
  if (dispatch.parked === true || claimMeta.status === 'released') {
    const queue = await readQueue(ctx, job.generation_id, dispatch.parked === true)
    if (!queue.ok) return { ok: false, error: 'Kineo could not read this job right now. Try again in a minute.' }
    if (queue.waiting && (elapsedMs === null || elapsedMs < PARKED_TTL_MS + 60 * 60 * 1000)) {
      const waiting = waitingInLine(base)
      return { ok: true, data: waiting, summary: waiting.message }
    }
    if (queue.resumedAs) {
      filmGeneration = queue.resumedAs
      ;({ claim, claimMeta, renderId, video } = await readFilm(filmGeneration))
      resumed = true
      if (Number.isFinite(queue.closedMs)) waitMs = Math.max(0, io.now() - queue.closedMs)
    } else if (queue.waiting || queue.closed !== null) {
      const ended = queue.closed !== null && Object.hasOwn(QUEUE_ENDED, queue.closed) ? QUEUE_ENDED[queue.closed] : null
      const message = ended ?? 'This film waited in line and Kineo could not confirm how it ended. Check the library, and contact Kineo support if the credits look wrong.'
      await finish(ended ? 'failed' : 'stalled')
      return { ok: true, data: { ...base, status: ended ? 'failed' : 'stalled', message }, summary: message }
    }
  }

  if (video && (video.status ?? '') === 'completed' && (video.final_video_url || video.video_url)) {
    await finish('completed')
    const links = videoLinks(ctx, video)
    const title = video.title || (readOnly ? jobTitle : (await fillStudioVideoTitle(ctx, video.id, jobTitle)) ? jobTitle : null)
    return {
      ok: true,
      data: { ...comRotuloDoPronto0212(base, job, portaDoJob, video.engine_used) /* KINEO-ROTULO-PORTA-15S-0212 — o motor que fez o filme; pedido da porta sem motor legível: sem rótulo (nunca afirma H3) */, status: 'completed', completed_at: video.created_at, video_id: video.id, title, ...links, download_hint: 'The video_url is the MP4; the library_url shows it in the person\'s Kineo library (download, share and publish live there).' },
      summary: `Completed: ${links.video_url}`,
    }
  }
  if (video && (video.status ?? '') === 'failed') {
    if (readOnly) return pluginFailedFilm(ctx, filmGeneration, base)
    await finish('failed')
    const refundPending = !(await nothingDebited(ctx, filmGeneration)) // o pedido só acaba quando o crédito volta
    return { ok: true, data: { ...base, status: 'failed', refund_pending: refundPending, message: 'The render failed; Kineo returns the credits automatically.' }, summary: refundPending ? 'Failed (credits on their way back).' : 'Failed (credits returned).' }
  }
  const claimStatus = typeof claimMeta.status === 'string' ? claimMeta.status : null
  if (claimStatus === 'released') {
    if (readOnly) return pluginFailedFilm(ctx, filmGeneration, base)
    await finish('refunded')
    // O registro termina em "_refunded" quando houve cobrança devolvida; com outro motivo, nada chegou a ser cobrado.
    const why = typeof claimMeta.resolution_reason === 'string' ? claimMeta.resolution_reason : ''
    const message = !why || why.endsWith('_refunded') ? 'This render did not complete and the credits were returned to the account.' : 'This request ended without a film and no credits are held for it.'
    return { ok: true, data: { ...base, status: 'refunded', message }, summary: 'Refunded.' }
  }
  // Nada foi cobrado quando o site não tem registro do pedido, ou quando o registro ficou aberto sem crédito tirado. É definitivo quando a própria rota
  // respondeu com falha, ou quando nenhum despacho deste pedido pode mais estar vivo.
  const routeFailed = !resumed && dispatch.route_answer === true && typeof dispatch.http_status === 'number' && dispatch.http_status >= 500
  const nothingAlive = elapsedMs !== null && elapsedMs >= STUDIO_RESERVATION_DEAD_MS && waitMs !== null && Math.round(waitMs / 60000) >= 5
  const leftOpen = claimStatus === 'pending' && nothingAlive && !resumed
  if (!claim.error && ((!claimStatus && (routeFailed || nothingAlive)) || (leftOpen && (await nothingDebited(ctx, job.generation_id))))) {
    if (readOnly) return pluginFailedFilm(ctx, filmGeneration, base)
    await finish('failed')
    return { ok: true, data: { ...base, status: 'failed', message: 'The submission did not settle on the server; nothing is being rendered and nothing stays charged.' }, summary: 'Failed before rendering.' }
  }
  // KINEO-MCP-STUDIO-AJUSTE-2010 — claim preso em 'pending'/'done' (o despacho caiu ou respondeu `pending`): reenvia a
  // MESMA geração. A rota liquida (o filme segue) ou, vencido o prazo, estorna e libera — a próxima consulta vê 'released'.
  const replay = resumed ? null : dispatch.replay // o corpo é da geração original
  let replayed: number | null = null
  if ((claimStatus === 'pending' || claimStatus === 'done') && replay && !readOnly && typeof replay === 'object' && waitMs !== null && waitMs >= (unanswered ? STUDIO_RESERVATION_DEAD_MS : STUDIO_STATUS_REPLAY_AFTER_MS)) {
    const replayResult = await replayStuckGeneration(ctx, replay as Record<string, unknown>, io, dispatch)
    replayed = replayResult?.status ?? null
    if (replayResult?.review) {
      // A legitimate timeout recovery can itself reach a terminal review.
      // Persist that outcome and discard the old body before any later poll.
      const outcome = studioReviewOutcome(replayResult.review)
      const { replay: _oldBody, ...kept } = dispatch
      await ctx.db.from('mcp_studio_jobs').update({ status: outcome.status, credits: null,
        dispatch: { ...kept, http_status: replayResult.status, outcome: 'review_required', review: replayResult.review },
        updated_at: new Date().toISOString() }).eq('id', job.id).eq('user_id', ctx.userId)
      return { ok: true, data: { ...base, ...outcome }, summary: outcome.message }
    }
  }
  if (waitMs !== null && waitMs > STUDIO_JOB_GIVE_UP_MS) {
    await finish('stalled')
    return { ok: true, data: { ...base, status: 'stalled', message: 'This render is taking far longer than normal. Kineo\'s recovery returns the credits if it cannot finish; check the library later.' }, summary: 'Stalled.' }
  }
  const stage = renderId ? 'assembling' : claimStatus === 'settled' ? 'generating_scenes' : 'submitting'
  const message = leftOpen ? 'This film has not started yet. If it cannot start, Kineo returns the credits of this attempt automatically. Check again later.' : `Still rendering (${stage}). Check again in about a minute.`
  return {
    ok: true,
    data: { ...base, status: 'processing', stage, poll_after_seconds: 60, ...(replayed !== null ? { reconnected: true } : {}), message },
    summary: leftOpen ? message : `Processing (${stage}, ${elapsedMin ?? '?'} min elapsed). Check again in a minute.`,
  }
}

// ─── kineo_list_videos ───────────────────────────────────────────────────────
export async function studioListVideos(ctx: StudioCtx, limit: number): Promise<StudioToolResult> {
  const { data, error } = await lerVideos0212((colunas) => ctx.db.from('videos').select(colunas).eq('user_id', ctx.userId).order('created_at', { ascending: false }).limit(limit)) // KINEO-ROTULO-PORTA-15S-0212
  if (error) return { ok: false, error: 'Kineo could not list the videos right now. Try again in a minute.' }
  const rows = (data ?? []) as unknown as VideoRow[]
  if (ctx.channel !== 'chatgpt_plugin') await fillTitlesFromJobs(ctx, rows)
  const videos = rows.map((v) => ({ id: v.id, title: v.title, status: v.status, duration_seconds: v.duration, engine: v.quality_mode, ...(engineLabelFor(null, v.engine_used) ? { engine_label: studioEngineLabelDoFilme('seedance', v.created_at, v.engine_used) } : {}) /* KINEO-ROTULO-PORTA-15S-0212 — só com o motor real legível */, created_at: v.created_at, ...videoLinks(ctx, v) }))
  return { ok: true, data: { count: videos.length, videos, library_url: `${ctx.publicOrigin}/library` }, summary: `${videos.length} video(s).` }
}

/** KINEO-MCP-STUDIO-AJUSTE-2010 — vídeo pronto sem título que veio de um job do conector: ganha o título pedido (só se NULL). */
async function fillTitlesFromJobs(ctx: StudioCtx, rows: VideoRow[]): Promise<void> {
  const untitled = rows.filter((v) => !v.title && typeof v.render_id === 'string' && v.render_id && (v.status ?? '') === 'completed')
  if (!untitled.length) return
  const { data: jobs, error: jobsErr } = await ctx.db.from('mcp_studio_jobs').select('generation_id, dispatch').eq('user_id', ctx.userId).order('created_at', { ascending: false }).limit(50)
  if (jobsErr || !jobs?.length) return
  const titleByGen = new Map<string, string>()
  for (const j of jobs as { generation_id: string; dispatch: unknown }[]) {
    const t = studioJobTitle(j.dispatch)
    if (t) titleByGen.set(j.generation_id, t)
  }
  if (!titleByGen.size) return
  const { data: claims, error: claimsErr } = await ctx.db.from('events').select('session_id, metadata').eq('user_id', ctx.userId).eq('name', COMPOSE_CLAIM_EVENT).in('session_id', Array.from(titleByGen.keys())).limit(100)
  if (claimsErr || !claims?.length) return
  const titleByRender = new Map<string, string>()
  for (const c of claims as { session_id: string | null; metadata: unknown }[]) {
    const rid = c.metadata && typeof c.metadata === 'object' ? (c.metadata as Record<string, unknown>).render_id : null
    const t = c.session_id ? titleByGen.get(c.session_id) : undefined
    if (typeof rid === 'string' && rid && t) titleByRender.set(rid, t)
  }
  for (const v of untitled) {
    const t = titleByRender.get(v.render_id as string)
    if (t && (await fillStudioVideoTitle(ctx, v.id, t))) v.title = t
  }
}

/** Medição: um evento por tools/call (tool, desfecho, créditos) e por initialize. */
export async function recordStudioEvent(name: string, userId: string | null, metadata: Record<string, unknown>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([
      writeServerEvent({ name, userId, path: STUDIO_EVENT_PATH, metadata }),
      new Promise<void>((resolve) => { timer = setTimeout(resolve, 1500) }),
    ])
  } catch {
    /* a medição nunca derruba a resposta */
  } finally {
    if (timer) clearTimeout(timer)
  }
}
