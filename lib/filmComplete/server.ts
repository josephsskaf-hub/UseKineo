// KINEO-UPSELL-FILME15-2610 — durable, owner-bound intent; no new table or price.
import { createHash, randomUUID } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type Stripe from 'stripe'
import { isNonPayingAccount } from '@/lib/growth/filmReady60s'
import { FILM_COMPLETE_CAMPAIGN, FILM_COMPLETE_ENGINE, FILM_COMPLETE_INTENT_EVENT, FILM_COMPLETE_TARGET_SECONDS, FILM_COMPLETE_UUID, FILM_COMPLETE_VERSION, filmCompletePaymentMetadata, type FilmCompleteState } from '@/lib/growth/filmComplete'
import { FILM_COMPLETE_STUCK_EVENT, FILM_COMPLETE_WRITER_REJECTED_EVENT, filmCompleteAfterRejection, filmCompleteWriterRetryNote, filmCompleteWriterVerdict } from '@/lib/growth/filmComplete' // KINEO-VERSAO-COMPLETA-NUNCA-MUDA-1111
import { FILM_COMPLETE_ENTITLED_PLANS, filmCompletePaidTier } from '@/lib/growth/filmComplete' // KINEO-VERSAO-COMPLETA-STARTER-1111
import { COMPOSE_CLAIM_EVENT } from '@/lib/composeClaim'
import { CINEMATIC_CLAIM_EVENT, cinematicClaimId, isPaidPreflightRelease, sealPaidPreflight } from '@/lib/cinematic/claim'
import { mintUserSession } from '@/lib/mcp/studioSession'
import { depoisDaResposta } from '@/lib/posResposta'
import { narrationLanguage, resolveNarrationLanguage } from '@/lib/textLanguage'
import { parseUserScript } from '@/lib/scriptParser'
import { promptComRoteiro } from '@/lib/meta95/ideiaNoEscritor'
import { modoDoRoteiroPago } from '@/lib/filmComplete/faixaDoEstudio2412'
import { readKling4PaidAvailability } from '@/lib/kling4PromoServer' // KINEO-VERSAO-COMPLETA-K4-2910
import { kling4PaidFalExtrasMilliUsd } from '@/lib/kling4PaidPricing' // KINEO-VERSAO-COMPLETA-K4-2910
import { filmQualityFromBirth, filmQualityWriterDirection, readFilmQualitySnapshot, type FilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance' // KINEO-QUALIDADE-TODOS-MOTORES-2910
import { creditCostForDuration } from '@/lib/credits/engineCost' // KINEO-RESERVA-FILME-COMPLETO-1111
import { carimboDaRegra, lerRegraDoCredito, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { cabecalhoDaCasa2912, pedidoDaCasa2912 } from '@/lib/safety/pedidoDaCasa2912'
import { regraDaConta } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612

type Meta = Record<string, unknown>
export interface FilmCompleteIntent {
  id: string
  userId: string
  sourceVideoId: string
  prompt: string
  script: string
  topic: string
  language: string
  generationId: string
  metadata: Meta
}

export function filmCompleteAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (url, init) => fetch(url, { ...init, cache: 'no-store' }) } }) : null
}

export function filmCompleteId(userId: string, videoId: string): string {
  const hex = createHash('sha256').update(`kineo:film-complete:v1:${userId}:${videoId}`).digest('hex').slice(0, 32)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function text(value: unknown): string { return typeof value === 'string' ? value.trim() : '' }

// KINEO-QUALIDADE-TODOS-MOTORES-2910 — private, owner-bound birth data is the only source of inherited identity and image URLs.
export async function qualityFromStoredBirth(db: SupabaseClient, userId: string, sourceGenerationId: string, response: Meta): Promise<FilmQualitySnapshot> {
  const saved = readFilmQualitySnapshot(response.quality_snapshot)
  if (saved && saved.sourceGenerationId === sourceGenerationId) return saved
  const { data, error } = await db.from('events').select('name, metadata').eq('user_id', userId).eq('session_id', sourceGenerationId)
    .in('name', ['cinematic_character_sheet', 'cinematic_still_critic']).order('created_at', { ascending: false }).limit(100)
  if (error) throw new Error('film_complete_source_quality_unavailable')
  const values = (name: string) => (data ?? []).filter(row => row.name === name).map(row => row.metadata && typeof row.metadata === 'object' ? row.metadata as Meta : {})
  return filmQualityFromBirth({ sourceGenerationId, response, sheetEvents: values('cinematic_character_sheet'), criticEvents: values('cinematic_still_critic') })
}

// KINEO-QUALIDADE-TODOS-MOTORES-2910 — old paid intents are recovered from their original owned film, never from caller-supplied sheets/URLs.
async function sourceQualityForIntent(db: SupabaseClient, intent: FilmCompleteIntent): Promise<FilmQualitySnapshot | null> {
  const saved = readFilmQualitySnapshot(intent.metadata.source_quality)
  if (saved && saved.sourceGenerationId === text(intent.metadata.source_generation_id)) return saved
  const { data: video, error: ve } = await db.from('videos').select('id, user_id, render_id, status').eq('id', intent.sourceVideoId).eq('user_id', intent.userId).maybeSingle()
  if (ve) throw new Error('film_complete_source_quality_unavailable')
  if (!video || video.user_id !== intent.userId || video.status !== 'completed' || !text(video.render_id)) return null
  const { data: compose, error: ce } = await db.from('events').select('session_id, metadata').eq('user_id', intent.userId).eq('name', COMPOSE_CLAIM_EVENT)
    .eq('metadata->>render_id', video.render_id).order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (ce) throw new Error('film_complete_source_quality_unavailable')
  const sourceGenerationId = text(compose?.metadata?.generation_id) || text(compose?.session_id)
  if (!sourceGenerationId) return null
  const { data: birth, error: be } = await db.from('events').select('metadata').eq('user_id', intent.userId).eq('name', CINEMATIC_CLAIM_EVENT)
    .eq('id', cinematicClaimId(intent.userId, sourceGenerationId)).maybeSingle()
  if (be) throw new Error('film_complete_source_quality_unavailable')
  const response = birth?.metadata?.response && typeof birth.metadata.response === 'object' ? birth.metadata.response as Meta : {}
  return qualityFromStoredBirth(db, intent.userId, sourceGenerationId, response)
}

// KINEO-QUALIDADE-TODOS-MOTORES-2910 — renderer resolves the paid intent on the server; identity cannot be injected through the request body.
export async function loadFilmCompleteQuality(db: SupabaseClient, userId: string, id: string, generationId: string): Promise<FilmQualitySnapshot | null> {
  const intent = await loadFilmCompleteIntent(db, userId, id)
  if (!intent || intent.generationId !== generationId || !text(intent.metadata.paid_session_id)) return null
  return sourceQualityForIntent(db, intent)
}

const orderIdForGeneration = (generation: string) => generation.slice('filmcomplete-'.length).split('-r')[0]
const generationFor = (id: string, restart: unknown) => typeof restart === 'number' && Number.isSafeInteger(restart) && restart > 0
  ? `filmcomplete-${id}-r${restart}` : `filmcomplete-${id}`

export async function verifiedPaidLaunch(db: SupabaseClient, userId: string, generationId: string, signature: string | null) {
  if (!generationId.startsWith('filmcomplete-') || !pedidoDaCasa2912(signature, userId, generationId)) return false
  const order = await loadFilmCompleteIntent(db, userId, orderIdForGeneration(generationId))
  return order?.generationId === generationId && order.metadata.state === 'starting' &&
    !!text(order.metadata.launch_owner) && !!text(order.metadata.paid_session_id)
}

export async function loadFilmCompleteIntent(db: SupabaseClient, userId: string, id: string): Promise<FilmCompleteIntent | null> {
  if (!FILM_COMPLETE_UUID.test(id)) return null
  const { data, error } = await db.from('events').select('id, user_id, metadata')
    .eq('id', id).eq('user_id', userId).eq('name', FILM_COMPLETE_INTENT_EVENT).maybeSingle()
  if (error) throw new Error('film_complete_read_unavailable')
  const m = data?.metadata && typeof data.metadata === 'object' ? data.metadata as Meta : null
  if (!data || data.user_id !== userId || !m || m.version !== FILM_COMPLETE_VERSION ||
      !FILM_COMPLETE_UUID.test(text(m.source_video_id)) || id !== filmCompleteId(userId, text(m.source_video_id)) ||
      text(m.generation_id) !== generationFor(id, m.restart) || !text(m.prompt) || text(m.prompt).length > 12000) return null
  return { id, userId, sourceVideoId: text(m.source_video_id), prompt: text(m.prompt), script: text(m.source_script), topic: text(m.source_topic), language: text(m.language) || 'en', generationId: text(m.generation_id), metadata: m }
}

// A saved order has no age limit: the film it was made from is kept, so an old
// order must still be payable. Only an explicit expiry closes it. Never apply
// this to fulfillment of a payment already accepted.
const CLOCK_SKEW_MS = 5 * 60_000
export function canCheckoutFilm(intent: FilmCompleteIntent, userId: string, now = Date.now()): boolean {
  const m = intent.metadata
  if (intent.userId !== userId || m.state !== 'awaiting_payment' ||
      m.paid_session_id != null || m.paid_at != null || m.completed_at != null || m.delivered_at != null) return false
  return Date.parse(text(m.created_at)) <= now + CLOCK_SKEW_MS &&
    (m.expires_at == null || now < Date.parse(text(m.expires_at)))
}

/**
 * KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito de um filme que está nascendo. A versão completa fica com a que está gravada no pedido PAGO, lido no servidor e conferido
 * por conta e geração: é a mesma da reserva, então o preço assinado e o reservado são iguais mesmo que a regra da conta mude no meio. Qualquer outro filme pega a da conta.
 * null = não deu para ler: a rota do filme para antes de calcular o preço.
 */
export async function regraDoFilmeNovo(conta: Pick<SupabaseClient, 'from'>, userId: string, generationId: string, filmCompleteId: unknown): Promise<RegraDoCredito | null> {
  // A new screenplay has no cast to inherit, but keeps the reservation's credit rule.
  const second = filmCompleteId == null && generationId?.startsWith('filmcomplete-')
  if (second) filmCompleteId = orderIdForGeneration(generationId)
  if (typeof filmCompleteId === 'string') {
    const db = filmCompleteAdmin()
    if (!db) return null
    try {
      const intent = await loadFilmCompleteIntent(db, userId, filmCompleteId)
      if (second && intent?.metadata.surface !== 'second_film') return regraDaConta(conta, userId)
      if (intent && intent.generationId === generationId && text(intent.metadata.paid_session_id)) return lerRegraDoCredito(intent.metadata.credit_rule)
    } catch { return null }
  }
  return regraDaConta(conta, userId)
}

export function filmCompletePrompt(birthPrompt: string, topic: string, script: string) {
  const originalRequest = birthPrompt || topic
  return originalRequest && script && originalRequest !== script ? `${originalRequest}\n\n${script}` : script || originalRequest
}

/** Only stored text from the delivered, owned film becomes a purchase intent. No title/client prompt fallback. */
export async function createFilmCompleteIntent(db: SupabaseClient, userId: string, videoId: string, surface: string): Promise<FilmCompleteIntent | null> {
  if (!FILM_COMPLETE_UUID.test(videoId)) return null
  const id = filmCompleteId(userId, videoId)
  const saved = await loadFilmCompleteIntent(db, userId, id)
  if (saved) return saved
  const [{ data: video, error: ve }, { data: profile, error: pe }] = await Promise.all([
    db.from('videos').select('id, user_id, status, render_id, script, topic, quality_mode, duration, video_url').eq('id', videoId).eq('user_id', userId).maybeSingle(),
    db.from('profiles').select('plan, has_paid').eq('id', userId).maybeSingle(),
  ])
  if (ve || pe) throw new Error('film_complete_source_unavailable')
  if (!video || video.user_id !== userId || video.status !== 'completed' || !text(video.video_url) ||
      video.quality_mode !== 'cinematic_ai' || !(Number(video.duration) > 0 && Number(video.duration) < FILM_COMPLETE_TARGET_SECONDS) ||
      !isNonPayingAccount({ plan: profile?.plan, hasPaid: profile?.has_paid })) return null
  let language: string = 'en'
  let script = text(video.script)
  let birthPrompt = ''
  let sourceAspect = '9:16'
  let sourceVisualMode = ''
  let sourceQuality: FilmQualitySnapshot | null = null // KINEO-QUALIDADE-TODOS-MOTORES-2910
  if (text(video.render_id)) {
    const { data: claim, error } = await db.from('events').select('session_id, metadata').eq('user_id', userId).eq('name', COMPOSE_CLAIM_EVENT)
      .eq('metadata->>render_id', video.render_id).order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (error) throw new Error('film_complete_source_unavailable')
    const m = claim?.metadata && typeof claim.metadata === 'object' ? claim.metadata as Meta : {}
    language = narrationLanguage(m.language) ?? 'en'
    if (!script) script = text(m.narration)
    const sourceGenerationId = text(m.generation_id) || text(claim?.session_id)
    if (sourceGenerationId) {
      // Modern compose claims do not store language. The original signed birth response does.
      const { data: birth, error: be } = await db.from('events').select('metadata').eq('user_id', userId).eq('name', CINEMATIC_CLAIM_EVENT)
        .eq('id', cinematicClaimId(userId, sourceGenerationId)).maybeSingle()
      if (be) throw new Error('film_complete_source_unavailable')
      const response = birth?.metadata?.response && typeof birth.metadata.response === 'object' ? birth.metadata.response as Meta : {}
      language = narrationLanguage(response.language) ?? language
      birthPrompt = text(response.prompt)
      sourceAspect = ['9:16', '16:9', '1:1', '4:5'].includes(text(response.aspect)) ? text(response.aspect) : '9:16'
      sourceVisualMode = text(response.visual_mode)
      sourceQuality = await qualityFromStoredBirth(db, userId, sourceGenerationId, response) // KINEO-QUALIDADE-TODOS-MOTORES-2910
    }
  }
  language = resolveNarrationLanguage(narrationLanguage(language) ?? 'en', script).language
  const topic = text(video.topic)
  // The original request retains visual direction; the actual narration anchors its story.
  const prompt = filmCompletePrompt(birthPrompt, topic, script)
  if (!prompt || prompt.length > 12000) return null
  const metadata = {
    version: FILM_COMPLETE_VERSION, source_video_id: videoId, source_script: script, source_topic: topic,
    prompt, language, generation_id: `filmcomplete-${id}`, target_seconds: FILM_COMPLETE_TARGET_SECONDS,
    source_aspect: sourceAspect, source_visual_mode: sourceVisualMode,
    source_generation_id: sourceQuality?.sourceGenerationId ?? null, source_quality: sourceQuality, // KINEO-QUALIDADE-TODOS-MOTORES-2910 — frozen before checkout
    engine: FILM_COMPLETE_ENGINE, script_mode: 'ai', surface: surface === 'email' ? 'email' : 'film_ready', source_video_url: text(video.video_url),
    state: 'awaiting_payment', paid_session_id: null, created_at: new Date().toISOString(),
  }
  const { error } = await db.from('events').insert({ id, name: FILM_COMPLETE_INTENT_EVENT, user_id: userId, path: '/api/film-complete/checkout', metadata })
  if (error && error.code !== '23505') throw new Error('film_complete_save_unavailable')
  return loadFilmCompleteIntent(db, userId, id)
}

export function filmCompleteCheckoutMetadata(intent: FilmCompleteIntent): Record<string, string> {
  return { film_complete_id: intent.id, film_complete_source_video_id: intent.sourceVideoId, film_complete_version: FILM_COMPLETE_VERSION,
    ...(intent.metadata?.surface === 'second_film' ? { origin: 'second_film' } : {}) }
}

export async function filmCompleteStatus(db: SupabaseClient, intent: FilmCompleteIntent): Promise<Record<string, unknown>> {
  const base = { intentId: intent.id, sourceVideoId: intent.sourceVideoId, sourceVideoUrl: /^https:\/\//.test(text(intent.metadata.source_video_url)) ? text(intent.metadata.source_video_url) : null, generationId: intent.generationId, targetSeconds: FILM_COMPLETE_TARGET_SECONDS, retryHref: `/api/film-complete/checkout?intent=${intent.id}` }
  if (!text(intent.metadata.paid_session_id)) return { ...base, state: canCheckoutFilm(intent, intent.userId) ? 'awaiting_payment' : 'unavailable' }
  if (intent.metadata.state === 'closing') return { ...base, state: 'starting', waiting: true }
  if (intent.metadata.timeout_closed === intent.generationId) {
    return { ...base, state: 'failed', restartId: intent.generationId, refunded: intent.metadata.credits_reserve === 'released' }
  }
  const [composeResult, birthResult] = await Promise.all([
    db.from('events').select('metadata').eq('user_id', intent.userId).eq('name', COMPOSE_CLAIM_EVENT)
      .eq('session_id', intent.generationId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    db.from('events').select('metadata').eq('id', cinematicClaimId(intent.userId, intent.generationId))
      .eq('user_id', intent.userId).eq('name', CINEMATIC_CLAIM_EVENT).maybeSingle(),
  ])
  if (composeResult.error || birthResult.error) throw new Error('film_complete_status_unavailable')
  const compose = composeResult.data
  const claim = birthResult.data
  const renderId = text(compose?.metadata?.render_id)
  if (renderId) {
    const { data: video, error } = await db.from('videos').select('id, status, video_url').eq('user_id', intent.userId).eq('render_id', renderId).maybeSingle()
    if (error) throw new Error('film_complete_status_unavailable')
    if (video?.status === 'completed' && text(video.video_url)) return { ...base, state: 'completed', videoId: video.id, videoUrl: video.video_url }
    if (video?.status === 'failed' || claim?.metadata?.status === 'released') return { ...base, state: 'failed' }
    const { data: debit, error: de } = await db.from('credit_debits').select('refunded_at').eq('user_id', intent.userId)
      .eq('render_id', `cinematic-${cinematicClaimId(intent.userId, intent.generationId)}`).maybeSingle()
    if (de) throw new Error('film_complete_status_unavailable')
    if (text(debit?.refunded_at)) return { ...base, state: 'failed' }
    return { ...base, state: 'processing' }
  }
  if (claim?.metadata?.status === 'released') {
    const neverSubmitted = !compose && isPaidPreflightRelease(claim.metadata, filmCompleteReserveCredits(intent))
    return { ...base, state: 'failed', neverSubmitted }
  }
  if (claim?.metadata?.status === 'settled' || claim?.metadata?.status === 'done') {
    // A rescue that exhausted compose attempts is an explicit delivery failure, not an endless spinner.
    const { data: outcome, error: oe } = await db.from('events').select('metadata').eq('user_id', intent.userId).eq('session_id', intent.generationId)
      .eq('name', 'stranded_outcome').order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (oe) throw new Error('film_complete_status_unavailable')
    const result = text(outcome?.metadata?.outcome)
    if (['compose_gave_up', 'rescue_email_sent', 'rescue_already_sent_direct', 'pending_stale', 'no_request_ids'].includes(result) || result.startsWith('pending_stale:')) return { ...base, state: 'failed' }
  }
  if (claim?.metadata?.status === 'settled') return { ...base, state: 'processing' }
  // 'done' still needs deterministic debit settlement; the rescue cron only takes 'settled'.
  if (claim?.metadata?.status === 'done') return { ...base, state: 'starting', submitted: true }
  const state: FilmCompleteState = intent.metadata.state === 'failed' ? 'failed' : intent.metadata.state === 'waiting_entitlement' ? 'waiting_entitlement' : 'starting'
  const submitted = !!compose || !!claim && claim.metadata?.resolution_reason !== 'paid_preflight_wait'
  return { ...base, state, ...(submitted ? { submitted: true } : state === 'failed' ? { neverSubmitted: true } : { waiting: true }) }
}

export interface FilmCompleteIo {
  now: () => number
  mint: typeof mintUserSession
  fetch: typeof fetch
  /** KINEO-VERSAO-COMPLETA-K4-2910 — true só com a promo do Kling 4.0 confirmada no servidor para este usuário. Ausente = Seedance. */
  kling4Free?: (db: SupabaseClient, userId: string) => Promise<boolean>
  /** KINEO-VERSAO-COMPLETA-NUNCA-MUDA-1111 — avisa a casa (alertFounderOnce). Ausente = só o evento de servidor. Nunca lança. */
  alert?: (input: { key: string; subject: string; text: string }) => Promise<void>
  /** KINEO-RESERVA-FILME-COMPLETO-1111 — debita o filme pela CHAVE DA PRÓPRIA ROTA (idempotente por chave). Ausente = sem reserva. */
  reserve?: (db: SupabaseClient, input: { userId: string; billingReference: string; cost: number }) => Promise<FilmCompleteReserve>
  /** KINEO-RESERVA-FILME-COMPLETO-1111 — devolve a reserva pela mesma chave (idempotente: só o 1º estorno devolve). Ausente = nada. */
  release?: (billingReference: string) => Promise<number>
  seal?: (db: SupabaseClient, intent: FilmCompleteIntent) => Promise<boolean>
  notify?: (db: SupabaseClient, intent: FilmCompleteIntent, refunded: boolean) => Promise<void>
}

// ═══ KINEO-RESERVA-FILME-COMPLETO-1111 [CEO 11/11] ═════════════════════════════════════════════════════════════════════
// Quem pagou a versão completa recebe o filme mesmo se gastar créditos entre pagar e o filme começar. Antes: o filme debitava
// só dentro de /api/generate-video-cinematic, até ~1 min depois do pagamento (escritor + sessão); com o Starter (40 cr) e o
// filme de 21 cr, 20 cr gastos nesse meio deixavam 402 → 'waiting_entitlement' e o filme não saía (só avisava a casa).
// Agora o filme é debitado NO PAGAMENTO, pela mesma chave que a rota usa (`cinematic-${cinematicClaimId(user, geração)}`):
//   · o RPC debit_video_credits_service é idempotente por chave → o débito da rota vira replay e não cobra de novo;
//   · a rota já pula o portão de saldo quando a geração tem débito vivo (geracaoJaDebitada, KINEO-RECONEXAO-MESMO-FILME-2026-10-13);
//   · filme que falha depois do despacho: a rota/varredura estornam pela MESMA chave (a reserva volta pelo caminho de sempre);
//   · falha ANTES do despacho (escritor, prompt, recusa 4xx): este módulo estorna (refund_render_credits, idempotente);
//   · a varredura de abandono não toca reserva sem claim do filme (refund.ts: sem claim irmão = `continue`, fail closed).
// Kling 4.0 da promo custa 0: sem reserva. O motor reservado fica gravado no pedido, para o início não trocar para um motor de 0 cr.
export type FilmCompleteReserve = 'reserved' | 'insufficient' | 'unavailable'
export const FILM_COMPLETE_RESERVE_CREDITS = creditCostForDuration('cinematic_ai', true, FILM_COMPLETE_TARGET_SECONDS)
/** KINEO-CREDITO-POR-SEGUNDO-2612 — a reserva sai pela regra da compra, gravada no pedido quando o pagamento entrou. A rota do filme lê a mesma marca
 *  (regraDoFilmeNovo). Pedido sem a marca = o valor de cima. */
export function filmCompleteReserveCredits(intent: Pick<FilmCompleteIntent, 'metadata'>): number {
  return creditCostForDuration('cinematic_ai', true, FILM_COMPLETE_TARGET_SECONDS, lerRegraDoCredito(intent.metadata.credit_rule))
}
export function filmCompleteBillingReference(userId: string, generationId: string): string {
  return `cinematic-${cinematicClaimId(userId, generationId)}`
}
async function reservaDoFilme(db: SupabaseClient, intent: FilmCompleteIntent, io: FilmCompleteIo): Promise<FilmCompleteReserve | 'not_wired'> {
  if (!io.reserve) return 'not_wired'
  try {
    return await io.reserve(db, { userId: intent.userId, billingReference: filmCompleteBillingReference(intent.userId, intent.generationId), cost: filmCompleteReserveCredits(intent) })
  } catch { return 'unavailable' }
}
async function devolverReserva(intent: FilmCompleteIntent, io: FilmCompleteIo): Promise<number> {
  if (!io.release) return 0
  try { return await io.release(filmCompleteBillingReference(intent.userId, intent.generationId)) } catch { return 0 }
}
// KINEO-VERSAO-COMPLETA-K4-2910 — a versão completa sai em Kling 4.0 quando o servidor confirma a promo do assinante (0 crédito).
// Medido 29/10: o 1º comprador vindo do filme grátis em Kling 4.0 recebeu a versão completa em Seedance, pagou 35 cr e viu o estilo
// mudar. O Kling 4.0 pago só aceita 15/30/60 s: a versão completa vira 30 s nele. Sem promo confirmada, segue Seedance 35 s.
export const FILM_COMPLETE_KLING4_ENGINE = 'hollywood' as const
export const FILM_COMPLETE_KLING4_SECONDS = 30
const REAL_IO: FilmCompleteIo = { now: () => Date.now(), mint: mintUserSession, fetch: (...args) => fetch(...args),
  seal: (db, intent) => sealPaidPreflight(db, process.env.SUPABASE_SERVICE_ROLE_KEY ?? '', intent.userId, intent.generationId, filmCompleteReserveCredits(intent)),
  notify: async (...args) => (await import('./startFailureEmail')).sendStartFailure(...args),
  // KINEO-RESERVA-FILME-COMPLETO-1111 — o mesmo ponto único de débito (variante de serviço) e o mesmo estorno da casa.
  // Carregados só na hora, como o alerta: o débito e o estorno não entram no caminho de quem só lê o pedido.
  reserve: async (db, { userId, billingReference, cost }) => {
    const { debitVideoCredits } = await import('@/lib/credits/debit')
    const { data, error } = await debitVideoCredits(db, { userId, renderId: billingReference, cost, service: true })
    if (!error && typeof data === 'number') return 'reserved'
    return /balance|credit|insufficient/i.test(error?.message ?? '') ? 'insufficient' : 'unavailable'
  },
  release: async (billingReference) => { const { refundRenderCredits } = await import('@/lib/credits/refund'); return refundRenderCredits(billingReference) },
  kling4Free: async (db, userId) => { try { const a = await readKling4PaidAvailability(db, { userId, seconds: FILM_COMPLETE_KLING4_SECONDS, falExtrasMilliUsd: kling4PaidFalExtrasMilliUsd(FILM_COMPLETE_KLING4_SECONDS) }); return a.paidLive && a.promoAvailable } catch { return false } },
  // KINEO-VERSAO-COMPLETA-NUNCA-MUDA-1111 — a mesma via dos pedidos pagos (lib/founderAlert.ts → notifyFounder: Resend + webhook),
  // carregada só na hora (o módulo do alerta não entra no caminho de quem não falhou). Uma vez por pedido + estado + motivo.
  alert: async ({ key, subject, text }) => { try { const { alertFounderOnce } = await import('@/lib/founderAlert'); await alertFounderOnce({ kind: 'film_complete_stuck', stripeSessionId: key, subject, text, path: '/api/film-complete/start' }) } catch { /* nunca lança */ } } }

/** KINEO-VERSAO-COMPLETA-NUNCA-MUDA-1111 — pedido PAGO que falhou ou travou por saldo: evento de servidor com o motivo exato (id
 *  determinístico: um por pedido + estado + motivo) e aviso à casa. Nunca lança — o estado do pedido já foi gravado antes. */
async function avisarPedidoPreso(db: SupabaseClient, intent: FilmCompleteIntent, io: FilmCompleteIo, state: 'failed' | 'waiting_entitlement', reason: string, detail: Meta = {}): Promise<void> {
  const key = `${text(intent.metadata.paid_session_id) || intent.id}:${state}:${reason}`
  try {
    const hex = createHash('sha256').update(`${FILM_COMPLETE_STUCK_EVENT}:${intent.id}:${state}:${reason}`).digest('hex').slice(0, 32)
    await db.from('events').insert({
      id: `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`,
      name: FILM_COMPLETE_STUCK_EVENT, user_id: intent.userId, path: '/api/film-complete/start',
      metadata: { version: FILM_COMPLETE_VERSION, film_complete_id: intent.id, source_video_id: intent.sourceVideoId, generation_id: intent.generationId, state, reason, ...detail },
    })
  } catch { /* o evento é rastro; o aviso abaixo sai mesmo assim */ }
  if (!io.alert) return
  const subject = reason.startsWith('reserve_review_') ? 'Kineo: conferir reserva e entrega antes de intervir'
    : state === 'failed' ? '🚨 Kineo: filme completo PAGO falhou — a pessoa não recebeu' : '⚠️ Kineo: filme completo PAGO parado por saldo'
  const body = `Pedido ${intent.id} (usuário ${intent.userId}, filme de origem ${intent.sourceVideoId}).\nEstado: ${state} · motivo: ${reason}\n${Object.entries(detail).map(([k, v]) => `${k}: ${String(v)}`).join('\n')}\n\nA pessoa pagou pela versão completa. Ver film15_full_intent e film_complete_stuck no banco.`
  try { await io.alert({ key, subject, text: body }) } catch { /* nunca lança */ }
}

const START_WINDOW = 30 * 60_000
// Earlier payments may have been settled manually without a matching ledger entry.
const RECONCILE_FROM = '2027-01-01T13:00:00.000Z'
function coveredPayment(m: Meta) {
  return Date.parse(text(m.paid_at)) >= Date.parse(RECONCILE_FROM)
}
function startExpired(m: Meta, now: number) {
  const since = Math.max(Date.parse(text(m.paid_at)), Date.parse(text(m.first_refusal_at)) || 0, Date.parse(text(m.restart_at)) || 0)
  return now >= since + START_WINDOW
}

function temporaryRefusal(m: Meta, now: number, delay: unknown) {
  const wait = Math.min(3 * 60_000, Math.max(60_000, Number(delay) || 60_000))
  return {
    state: 'starting', launch_at: null,
    first_refusal_at: text(m.first_refusal_at) || new Date(now).toISOString(),
    retry_after_at: new Date(now + wait).toISOString(),
  }
}

// A stale browser or cron snapshot cannot replace a newer lease, timeout or restart.
async function replaceOrder(db: SupabaseClient, intent: FilmCompleteIntent, metadata: Meta) {
  const { data, error } = await db.from('events').update({ metadata }).eq('id', intent.id)
    .eq('user_id', intent.userId).eq('name', FILM_COMPLETE_INTENT_EVENT)
    .eq('metadata', JSON.stringify(intent.metadata)).select('id').maybeSingle()
  if (error) throw new Error('film_complete_transition_unavailable')
  return data?.id === intent.id
}

function reserveBackoff(m: Meta, now: number) {
  const attempts = Number(m.reserve_attempts || 0) + 1
  const minutes = Math.min(60, 2 ** (attempts - 1))
  return { reserve_attempts: attempts, reserve_retry_at: new Date(now + minutes * 60_000).toISOString(), reserve_checked_at: null }
}

async function readReserve(db: SupabaseClient, intent: FilmCompleteIntent) {
  const { data, error } = await db.from('credit_debits').select('kind,amount,created_at,refunded_at')
    .eq('render_id', filmCompleteBillingReference(intent.userId, intent.generationId)).eq('user_id', intent.userId).maybeSingle()
  if (error) throw new Error('film_timeout_debit_unavailable')
  return data
}

// An adjustment or a separate delivery can leave the original debit open.
// If the evidence conflicts, keep the reservation visible for review.
async function reserveEvidence(db: SupabaseClient, intent: FilmCompleteIntent) {
  const { userId, generationId, metadata: m } = intent
  const observed = await filmCompleteStatus(db, { ...intent, metadata: { ...m, state: 'failed' } })
  if (observed.state === 'completed') return 'delivered'
  if (m.completed_at || m.delivered_at) return 'possible_delivery'
  const debit = await readReserve(db, intent)
  if (debit?.refunded_at) return 'released'
  if (!observed.neverSubmitted) return 'submission_uncertain'
  if (!debit && m.credits_reserve === 'reserved') return 'missing_debit'
  if (debit && (debit.kind !== 'video' || debit.amount !== filmCompleteReserveCredits(intent) ||
      !Number.isFinite(Date.parse(debit.created_at)))) return 'debit_mismatch'
  const since = debit?.created_at || text(m.paid_at)
  const reference = filmCompleteBillingReference(userId, generationId)
  const events = () => db.from('events').select('metadata').eq('user_id', userId)
  const [grant, adjustment, rescue, dispatch, videos] = await Promise.all([
    events().in('name', ['admin_credit_adjustment_intent', 'admin_credits_granted', 'admin_credit_granted', 'admin_courtesy_granted'])
      .gte('created_at', text(m.paid_at)).limit(1),
    events().in('name', ['credits_refunded', 'cinematic_duration_price_adjusted']).eq('metadata->>billing_reference', reference).limit(1),
    events().in('name', ['rescued_film_persisted', 'credits_refunded']).eq('session_id', generationId).limit(1),
    events().eq('name', 'cinematic_dispatch_result').eq('metadata->>generation_id', generationId).limit(100),
    db.from('videos').select('id').eq('user_id', userId).neq('id', intent.sourceVideoId)
      .eq('status', 'completed').gte('created_at', since).limit(1),
  ])
  if ([grant, adjustment, rescue, dispatch, videos].some(r => r.error)) throw new Error('film_reserve_history_unavailable')
  if (grant.data?.length || adjustment.data?.length) return 'possible_adjustment'
  if (rescue.data?.length || videos.data?.length) return 'possible_delivery'
  if (dispatch.data?.length === 100 || dispatch.data?.some(({ metadata: d }) =>
    d.total_posts !== 0 || d.attempted || d.accepted || d.ambiguous || d.provider_spend_possible)) return 'dispatch_uncertain'
  return debit ? 'open' : 'uncharged'
}

async function reconcileReserve(db: SupabaseClient, intent: FilmCompleteIntent, io: FilmCompleteIo) {
  const evidence = await reserveEvidence(db, intent).catch(() => 'history_unavailable' as const)
  if (evidence !== 'open' && evidence !== 'uncharged') return evidence
  const sealed = await io.seal?.(db, intent).catch(() => false)
  if (!sealed) return 'claim_unverified'
  if (evidence === 'uncharged') return evidence
  if (await devolverReserva(intent, io) > 0) return 'returned'
  // Zero can mean a competing refund or an unavailable RPC. Only the winner sends mail.
  const debit = await readReserve(db, intent).catch(() => null)
  return debit?.refunded_at ? 'released' : 'retry'
}

async function alertReserveOnce(db: SupabaseClient, intent: FilmCompleteIntent, io: FilmCompleteIo, evidence?: string) {
  const prior = await db.from('events').select('id').eq('user_id', intent.userId).eq('name', FILM_COMPLETE_STUCK_EVENT)
    .eq('metadata->>generation_id', intent.generationId).eq('metadata->>state', 'failed').limit(1)
  if (prior.data?.length) return
  const reason = evidence ? 'reserve_review_' : 'start_timeout_'
  await avisarPedidoPreso(db, intent, io, 'failed', reason + intent.generationId, evidence ? { evidence } : {})
}

async function finishTimeout(db: SupabaseClient, intent: FilmCompleteIntent, io: FilmCompleteIo) {
  const m = intent.metadata
  if (!coveredPayment(m)) return
  if (Date.parse(text(m.reserve_retry_at)) > io.now()) return
  const notifying = m.state === 'notifying'
  const lease = Date.parse(text(m.launch_at))
  if (io.now() - lease < (notifying || m.state === 'closing' ? 60_000 : 5 * 60_000)) return
  const owned = { ...m, state: notifying ? 'notifying' : 'closing', launch_owner: randomUUID(),
    launch_at: new Date(io.now()).toISOString(), ...(!notifying ? { reserve_checked_at: null, reserve_refunding: 'active' } : {}) }
  if (!await replaceOrder(db, intent, owned)) return
  let current = { ...intent, metadata: owned as Meta }
  if (!notifying) {
    const defer = async (reason?: string) => {
      const next = { ...owned, ...reserveBackoff(m, io.now()), launch_at: null, reserve_refunding: null,
        state: m.credits_reserve === 'reserved' ? 'failed' : 'closing',
        reserve_review: reason || m.reserve_review }
      if (await replaceOrder(db, current, next) && reason && !m.reserve_review) {
        await alertReserveOnce(db, current, io, reason)
      }
    }
    const checked = async (result: 'released' | 'delivered') => {
      await replaceOrder(db, current, { ...owned, state: result === 'delivered' ? 'completed' : 'failed',
        launch_at: null, reserve_refunding: null, credits_reserve: result, reserve_checked_at: new Date(io.now()).toISOString() })
    }
    const evidence = await reconcileReserve(db, intent, io)
    if (evidence === 'delivered' || evidence === 'released') return checked(evidence)
    if (evidence === 'retry') return defer()
    if (evidence !== 'returned' && evidence !== 'uncharged') return defer(evidence)
    const reserved = evidence === 'returned'
    const now = new Date(io.now()).toISOString()
    const closed = { ...owned, state: 'notifying', timeout_closed: intent.generationId, reserve_refunding: null,
      credits_reserve: reserved ? 'released' : 'uncharged', closed_at: now, ...(reserved ? { reserve_checked_at: now } : {}) }
    if (!await replaceOrder(db, current, closed)) return
    current = { ...intent, metadata: closed }
    await alertReserveOnce(db, current, io)
  }
  try { await io.notify?.(db, current, current.metadata.credits_reserve === 'released') }
  catch { return } // The next pass uses the same email idempotency key.
  await replaceOrder(db, current, { ...current.metadata, state: 'failed', launch_at: null })
}

export async function restartFilmComplete(db: SupabaseClient, intent: FilmCompleteIntent, origin: string, restartId: string, io: FilmCompleteIo = REAL_IO) {
  const m = intent.metadata
  if (!text(m.paid_session_id) || !coveredPayment(m) || restartId !== intent.generationId || m.timeout_closed !== restartId ||
      !['failed', 'notifying'].includes(text(m.state))) return filmCompleteStatus(db, intent)
  const restart = Number(m.restart || 0) + 1
  const generationId = generationFor(intent.id, restart)
  const metadata: Meta = { ...m, restart, generation_id: generationId, restart_at: new Date(io.now()).toISOString(),
    state: 'starting', launch_owner: randomUUID(), launch_at: null, credits_reserve: null }
  for (const key of ['first_refusal_at', 'retry_after_at', 'timeout_closed', 'closed_at', 'http_status', 'credits_reserved_at',
    'retry_checked_at', 'reserve_checked_at', 'reserve_retry_at', 'reserve_attempts', 'reserve_review']) delete metadata[key]
  if (await replaceOrder(db, intent, metadata)) return startFilmComplete(db, { ...intent, generationId, metadata }, origin, io)
  const fresh = await loadFilmCompleteIntent(db, intent.userId, intent.id)
  return fresh ? filmCompleteStatus(db, fresh) : { state: 'unavailable' }
}

/** A leased launch, plus the cinematic route's existing signed claim, reuse ONE deterministic generation on every retry. */
export async function startFilmComplete(db: SupabaseClient, intent: FilmCompleteIntent, origin: string, io: FilmCompleteIo = REAL_IO): Promise<Record<string, unknown>> {
  if (!text(intent.metadata.paid_session_id)) return filmCompleteStatus(db, intent)
  const status = await filmCompleteStatus(db, intent)
  if (intent.metadata.paid_at && !coveredPayment(intent.metadata)) return status
  if (intent.metadata.state === 'notifying' || intent.metadata.state === 'closing' ||
      (intent.metadata.state === 'failed' && intent.metadata.credits_reserve === 'reserved') ||
      (status.waiting && startExpired(intent.metadata, io.now()))) {
    await finishTimeout(db, intent, io)
    const fresh = await loadFilmCompleteIntent(db, intent.userId, intent.id)
    return fresh ? filmCompleteStatus(db, fresh) : status
  }
  if (status.state === 'completed' || status.state === 'processing' || status.state === 'failed') return status
  if (Date.parse(text(intent.metadata.retry_after_at)) > io.now()) return { ...status, state: 'starting' }
  const { data: profile, error: pe } = await db.from('profiles').select('email, has_paid, plan').eq('id', intent.userId).maybeSingle()
  if (pe) throw new Error('film_complete_entitlement_unavailable')
  // KINEO-VERSAO-COMPLETA-STARTER-1111 — o Starter (40 cr) paga o filme completo (21 cr): entra na lista que libera o início.
  if (profile?.has_paid !== true || !FILM_COMPLETE_ENTITLED_PLANS.includes(text(profile.plan)) || !text(profile.email)) return { ...status, state: 'waiting_entitlement' }
  const leaseAt = text(intent.metadata.launch_at)
  if (leaseAt && io.now() - Date.parse(leaseAt) < 5 * 60_000) return { ...status, state: 'starting' }
  const owner = randomUUID()
  const next: Meta = { ...intent.metadata, state: 'starting', launch_owner: owner, launch_at: new Date(io.now()).toISOString() }
  delete next.retry_after_at
  let lease = db.from('events').update({ metadata: next }).eq('id', intent.id).eq('user_id', intent.userId).eq('name', FILM_COMPLETE_INTENT_EVENT)
    .eq('metadata->>paid_session_id', text(intent.metadata.paid_session_id))
  lease = leaseAt ? lease.eq('metadata->>launch_at', leaseAt) : lease.is('metadata->>launch_at', null)
  // An attempt that ended frees launch_at but keeps its owner: a copy read before that attempt must not take the lease and undo what it decided.
  const lastOwner = text(intent.metadata.launch_owner)
  lease = lastOwner ? lease.eq('metadata->>launch_owner', lastOwner) : lease.is('metadata->>launch_owner', null)
  const { data: acquired, error: le } = await lease.select('id').maybeSingle()
  if (le) throw new Error('film_complete_launch_unavailable')
  if (!acquired) return { ...status, state: 'starting' }
  const update = async (values: Meta) => {
    const { data, error } = await db.from('events').update({ metadata: { ...next, ...values } }).eq('id', intent.id).eq('user_id', intent.userId)
      .eq('name', FILM_COMPLETE_INTENT_EVENT).eq('metadata->>launch_owner', owner).select('id').maybeSingle()
    if (error || data?.id !== intent.id) throw new Error('film_complete_launch_save_unavailable')
  }
  // Persist the failure before the RPC. An interrupted attempt remains visible to the cron.
  const recordFailure = async (detail: Meta) => {
    const failure = { ...detail, state: 'failed', launch_at: new Date(io.now()).toISOString() }
    await update({ ...failure, reserve_refunding: next.credits_reserve === 'reserved' ? 'active' : null })
    if (next.credits_reserve !== 'reserved') return
    const result = await reconcileReserve(db, { ...intent, metadata: { ...next, ...failure } }, io)
    if (result === 'returned' || result === 'released' || result === 'delivered') {
      await update({ ...detail, state: result === 'delivered' ? 'completed' : 'failed', launch_at: null, reserve_refunding: null,
        credits_reserve: result === 'delivered' ? 'delivered' : 'released', reserve_checked_at: new Date(io.now()).toISOString() })
    } else {
      await update({ ...failure, launch_at: null, reserve_refunding: null, ...reserveBackoff(next, io.now()) })
    }
  }
  let minted: Awaited<ReturnType<typeof mintUserSession>> | null = null
  try {
    // KINEO-QUALIDADE-TODOS-MOTORES-2910 — freeze legacy recovery before screenplay/provider work; both dispatch engines reuse it.
    const second = intent.metadata.surface === 'second_film'
    const sourceQuality = second ? null : await sourceQualityForIntent(db, intent)
    if (sourceQuality && !readFilmQualitySnapshot(next.source_quality)) {
      next.source_quality = sourceQuality
      next.source_generation_id = sourceQuality.sourceGenerationId
      await update({ state: 'starting' })
    }
    minted = await io.mint(intent.userId, text(profile.email))
    if (!minted.ok) { await update({ launch_at: null }); return { ...status, state: 'starting' } }
    let dispatchPrompt = text(intent.metadata.dispatch_prompt)
    // KINEO-VERSAO-COMPLETA-K4-2910 — motor e duração decididos UMA vez, antes do roteiro, e gravados; toda nova tentativa reusa os mesmos.
    const savedEngine = text(intent.metadata.dispatch_engine)
    const useKling4 = savedEngine ? savedEngine === FILM_COMPLETE_KLING4_ENGINE : !dispatchPrompt && io.kling4Free ? await io.kling4Free(db, intent.userId) : false
    const engine = useKling4 ? FILM_COMPLETE_KLING4_ENGINE : FILM_COMPLETE_ENGINE
    const seconds = useKling4 ? FILM_COMPLETE_KLING4_SECONDS : FILM_COMPLETE_TARGET_SECONDS
    // KINEO-RESERVA-FILME-COMPLETO-1111 — Kling 4.0 da promo é 0 cr: uma reserva que tenha ficado sem o motor gravado volta (nunca cobra o que não roda).
    if (useKling4 && text(next.credits_reserve) === 'reserved') { await devolverReserva(intent, io); next.credits_reserve = 'released'; await update({ state: 'starting' }) }
    // KINEO-RESERVA-FILME-COMPLETO-1111 — o filme pago (Seedance, 21 cr) fica debitado ANTES do escritor: o que a pessoa gastar
    // daqui até o despacho não tira mais o filme dela. Já reservado no pagamento = replay sem cobrança. Kling 4.0 da promo: 0 cr.
    if (!useKling4) {
      const reserva = await reservaDoFilme(db, intent, io)
      if (reserva !== 'not_wired' && next.credits_reserve !== reserva && next.credits_reserve !== 'reserved') { next.credits_reserve = reserva; await update({ state: 'starting' }) }
    }
    if (!dispatchPrompt) {
      // The normal cinematic AI writer runs BEFORE its fingerprint. Freeze its expanded screenplay first,
      // otherwise a retry could rewrite the text and conflict with the same generation's original claim.
      const context = `${intent.prompt}\n${filmQualityWriterDirection(sourceQuality)}`.replace(/[[\]]/g, ' ').replace(/\s+/g, ' ').trim() // KINEO-QUALIDADE-TODOS-MOTORES-2910 — keep source style and cast in the existing writer call
      // KINEO-VERSAO-COMPLETA-NUNCA-MUDA-1111 — da 2ª escrita em diante, a recusa anterior e o tamanho exigido vão junto.
      const priorRejections = typeof intent.metadata.writer_rejections === 'number' ? intent.metadata.writer_rejections : 0
      const retryNote = filmCompleteWriterRetryNote({ attempt: priorRejections + 1, reason: intent.metadata.writer_last_reason, seconds, minWords: intent.metadata.writer_min_words, words: intent.metadata.writer_last_words })
      const writer = await io.fetch(`${origin}/api/generate-script`, {
        method: 'POST', headers: { 'content-type': 'application/json', cookie: minted.session.cookie }, cache: 'no-store',
        body: JSON.stringify({ topic: `Expand the same story into a ${seconds}-second film. Preserve its topic, characters, setting, language and ending. Develop the same events.${retryNote} Original story and direction: [${context}]`, language: intent.language, targetSeconds: seconds, engine, forceAuthoring: true }), // KINEO-VERSAO-COMPLETA-K4-2910
        signal: AbortSignal.timeout(60_000),
      })
      const written = await writer.json().catch(() => ({})) as Meta
      const script = text(written.script)
      const parsed = parseUserScript(script)
      const verdict = filmCompleteWriterVerdict({ httpOk: writer.ok, status: writer.status, stillShort: written.stillShort, hasMarkers: parsed.hasMarkers, segments: parsed.segments.length, targetSeconds: written.targetSeconds, expectedSeconds: seconds })
      if (!verdict.ok) {
        if (verdict.transient) {
          await update({ ...temporaryRefusal(next, io.now(), written.retry_after_ms), writer_http_status: writer.status })
          return { ...status, state: 'starting', waiting: true }
        }
        // KINEO-VERSAO-COMPLETA-NUNCA-MUDA-1111 — recusa da régua conta tentativa: 'starting' (a fila escreve de novo) até a 3ª.
        const after = filmCompleteAfterRejection(intent.metadata.writer_rejections)
        const detail = { attempt: after.attempts, writer_http_status: writer.status, words: typeof written.words === 'number' ? written.words : null, min_words: typeof written.minWords === 'number' ? written.minWords : null, target_seconds: Number(written.targetSeconds) || null }
        const rejection = { writer_http_status: writer.status, writer_rejections: after.attempts, writer_last_reason: verdict.reason, writer_last_words: detail.words, writer_min_words: detail.min_words }
        if (after.state === 'failed') await recordFailure(rejection)
        else await update({ ...rejection, state: after.state, launch_at: null })
        try {
          const hex = createHash('sha256').update(`${FILM_COMPLETE_WRITER_REJECTED_EVENT}:${intent.id}:${after.attempts}`).digest('hex').slice(0, 32)
          await db.from('events').insert({ id: `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`, name: FILM_COMPLETE_WRITER_REJECTED_EVENT, user_id: intent.userId, path: '/api/film-complete/start', metadata: { version: FILM_COMPLETE_VERSION, film_complete_id: intent.id, reason: verdict.reason, ...detail } })
        } catch { /* rastro */ }
        if (after.state === 'failed') await avisarPedidoPreso(db, intent, io, 'failed', `writer_${verdict.reason}`, detail)
        return { ...status, state: after.state }
      }
      dispatchPrompt = promptComRoteiro(intent.prompt, script)
      if (dispatchPrompt.length > 12000) {
        await recordFailure({})
        await avisarPedidoPreso(db, intent, io, 'failed', 'prompt_too_long', { length: dispatchPrompt.length })
        return { ...status, state: 'failed' }
      }
      // Persist and confirm the exact bytes before any paid scene can start. Every later launch reuses them.
      next.dispatch_prompt = dispatchPrompt
      next.dispatch_script_mode = engine === FILM_COMPLETE_ENGINE ? modoDoRoteiroPago(dispatchPrompt, narrationLanguage(intent.language) ?? 'en') : 'verbatim'
      next.dispatch_engine = engine // KINEO-VERSAO-COMPLETA-K4-2910
      next.dispatch_seconds = seconds // KINEO-VERSAO-COMPLETA-K4-2910
      await update({ state: 'starting' })
    }
    const response = await io.fetch(`${origin}/api/generate-video-cinematic`, {
      method: 'POST', headers: { ...cabecalhoDaCasa2912(intent.userId, intent.generationId), 'content-type': 'application/json', cookie: minted.session.cookie }, cache: 'no-store',
      body: JSON.stringify({ generationId: intent.generationId, prompt: dispatchPrompt, language: intent.language, engine, duration: seconds, ...(useKling4 ? { kling4_expect_promo: true } : {}), script_mode: text(next.dispatch_script_mode) || 'verbatim', allow_shorter_duration: false, aspect: text(intent.metadata.source_aspect) || '9:16', ...(second ? {} : { film_complete_id: intent.id }) }), // KINEO-QUALIDADE-TODOS-MOTORES-2910 — renderer loads private source_quality by paid, owner-bound intent
      signal: AbortSignal.timeout(240_000),
    })
    const result = await response.json().catch(() => ({})) as Meta
    // KINEO-VERSAO-COMPLETA-K4-2910 — promo do Kling 4.0 acabou entre a leitura e o envio: a rota recusa com 409 SEM cobrar. A próxima
    // tentativa reescreve o roteiro e sai em Seedance (o roteiro do Kling 4.0 tem outra régua de voz).
    if (useKling4 && response.status === 409 && result.charged === false) {
      await update({ state: 'starting', launch_at: null, dispatch_prompt: '', dispatch_engine: FILM_COMPLETE_ENGINE, dispatch_seconds: FILM_COMPLETE_TARGET_SECONDS, kling4_promo_refused: text(result.reason) || 'promo_unavailable' })
      return { ...status, state: 'starting' }
    }
    if (response.status === 429 || response.status === 503) {
      await update({ ...temporaryRefusal(next, io.now(), result.retry_after_ms), http_status: response.status })
      return { ...status, state: 'starting', waiting: true }
    }
    const state = response.ok ? 'processing' : response.status === 402 ? 'waiting_entitlement' : response.status >= 400 && response.status < 500 && result.pending !== true ? 'failed' : 'starting'
    // The scenes written before payment were refused by the film route without a charge: the usual writer takes over once, so a paid film never dies on them.
    if (state === 'failed' && result.charged === false && text(intent.metadata.preview_version) && !text(intent.metadata.preview_refused)) {
      const refused = text(result.reason) || `http_${response.status}`
      await update({ state: 'starting', http_status: response.status, launch_at: null, dispatch_prompt: '', preview_refused: refused })
      try { await io.alert?.({ key: `${text(intent.metadata.paid_session_id)}:preview_refused`, subject: '⚠️ Kineo: as cenas mostradas na oferta foram recusadas na filmagem', text: `Pedido ${intent.id}. Motivo: ${refused}. O roteirista de sempre escreve de novo; conferir se o filme saiu.` }) } catch { /* nunca lança */ }
      return { ...status, state: 'starting' }
    }
    if (state === 'failed') await recordFailure({ http_status: response.status })
    else await update({ state, http_status: response.status, ...(response.status === 402 ? { launch_at: null } : {}) })
    if (second && response.ok) {
      try {
        await db.from('events').insert({ id: filmCompleteId(intent.userId, 'second:started:' + intent.id),
          user_id: intent.userId, name: 'second_film_started', path: '/api/film-complete/start',
          metadata: { origin: 'second_film', film_complete_id: intent.id } })
      } catch { /* Delivery does not depend on analytics. */ }
    }
    // KINEO-VERSAO-COMPLETA-NUNCA-MUDA-1111 — nunca mudo: recusa do render e saldo abaixo do custo avisam a casa (1 vez por motivo).
    if (state === 'failed') await avisarPedidoPreso(db, intent, io, 'failed', `cinematic_http_${response.status}`, { reason_from_route: text(result.reason) || null })
    if (state === 'waiting_entitlement') await avisarPedidoPreso(db, intent, io, 'waiting_entitlement', 'saldo_insuficiente', { http_status: response.status })
    return { ...status, state }
  } catch {
    // A timeout can have submitted scenes: never generate another id or assert failure/refund.
    return { ...status, state: 'starting' }
  } finally {
    if (minted?.ok) await minted.session.dispose()
  }
}

/** Called only AFTER the existing subscription entitlement grant. A free/trial/unpaid Session cannot arm a render. */
export async function settleFilmComplete(db: SupabaseClient, session: Pick<Stripe.Checkout.Session, 'id' | 'metadata' | 'payment_status' | 'amount_total' | 'mode'>, origin: string, paidAt: number, io: FilmCompleteIo = REAL_IO): Promise<void> {
  const metadata = filmCompletePaymentMetadata(session.metadata)
  if (!metadata.film_complete_id) return
  const userId = text(session.metadata?.supabase_user_id)
  if (!FILM_COMPLETE_UUID.test(userId) || session.payment_status !== 'paid' || session.mode !== 'subscription' ||
      !(typeof session.amount_total === 'number' && session.amount_total > 0) || !filmCompletePaidTier(session.metadata?.tier) || // KINEO-VERSAO-COMPLETA-STARTER-1111 — Starter e Creator (sessões já abertas no Creator não quebram)
      session.metadata?.billing !== 'monthly' || session.metadata?.card_trial === '1' || session.metadata?.intro === '1' ||
      session.metadata?.intent_campaign !== FILM_COMPLETE_CAMPAIGN) return
  let intent = await loadFilmCompleteIntent(db, userId, metadata.film_complete_id)
  if (!intent || intent.sourceVideoId !== metadata.film_complete_source_video_id) throw new Error('film_complete_intent_mismatch')
  const previousSession = text(intent.metadata.paid_session_id)
  if (previousSession ? !coveredPayment(intent.metadata) : !(paidAt >= Date.parse(RECONCILE_FROM))) return
  if (previousSession && previousSession !== session.id) return
  if (!previousSession) {
    // The next scenes may be saved between this read and the write: the payment only lands on the text it has read, else it reads again.
    for (let attempt = 0; attempt < 3 && intent && !text(intent.metadata.paid_session_id); attempt++) {
      const shown = text(intent.metadata.preview_version)
      const write = db.from('events').update({ metadata: { ...intent.metadata, paid_session_id: session.id, paid_at: new Date(paidAt).toISOString(), state: 'starting', ...carimboDaRegra(lerRegraDoCredito(session.metadata?.credit_rule)) /* KINEO-CREDITO-POR-SEGUNDO-2612 */ } })
        .eq('id', intent.id).eq('user_id', userId).eq('name', FILM_COMPLETE_INTENT_EVENT).is('metadata->>paid_session_id', null)
      const { error } = await (shown ? write.eq('metadata->>preview_version', shown) : write.is('metadata->>preview_version', null))
      if (error) throw new Error('film_complete_payment_save_unavailable')
      intent = await loadFilmCompleteIntent(db, userId, intent.id)
    }
    if (intent && !text(intent.metadata.paid_session_id)) throw new Error('film_complete_payment_save_unavailable')
    if (!intent || text(intent.metadata.paid_session_id) !== session.id) return
  }
  // KINEO-RESERVA-FILME-COMPLETO-1111 — o filme é debitado AQUI, no mesmo instante em que o plano foi concedido (o webhook só chama
  // esta função depois da concessão), antes de a pessoa voltar à tela. O motor reservado fica gravado: o início não troca para o
  // Kling 4.0 de 0 cr com o filme já pago em Seedance. Falhou a reserva: o início tenta de novo antes do escritor.
  if (intent.metadata.timeout_closed || intent.metadata.state === 'closing' || startExpired(intent.metadata, io.now())) {
    await startFilmComplete(db, intent, origin, io)
    return
  }
  let paidIntent = intent
  const engineSalvo = text(intent.metadata.dispatch_engine)
  const kling4 = engineSalvo ? engineSalvo === FILM_COMPLETE_KLING4_ENGINE : !text(intent.metadata.dispatch_prompt) && io.kling4Free ? await io.kling4Free(db, userId) : false
  // Once a start has taken the order (the buyer may be back on the page already), that start reserves and records by itself.
  if (!kling4 && text(intent.metadata.credits_reserve) !== 'reserved' && !text(intent.metadata.launch_owner)) {
    const reserva = await reservaDoFilme(db, intent, io)
    if (reserva !== 'not_wired') {
      const metadata = { ...intent.metadata, credits_reserve: reserva, ...(reserva === 'reserved' ? { dispatch_engine: FILM_COMPLETE_ENGINE, credits_reserved_at: new Date(paidAt).toISOString() } : {}) }
      const { data: saved } = await db.from('events').update({ metadata }).eq('id', intent.id).eq('user_id', userId).eq('name', FILM_COMPLETE_INTENT_EVENT)
        .eq('metadata->>paid_session_id', session.id).is('metadata->>launch_owner', null).select('id').maybeSingle()
      if (saved?.id === intent.id) paidIntent = { ...intent, metadata }
      else {
        // A start came in while the credits were being reserved: follow what it recorded, never the copy read before it.
        const fresh = await loadFilmCompleteIntent(db, userId, intent.id)
        if (!fresh || text(fresh.metadata.paid_session_id) !== session.id) return
        if (reserva === 'reserved' && text(fresh.metadata.dispatch_engine) === FILM_COMPLETE_KLING4_ENGINE) await devolverReserva(fresh, io)
        paidIntent = fresh
      }
    }
  }
  const task = async () => { await startFilmComplete(db, paidIntent, origin, io) }
  if (!depoisDaResposta('film-complete-start', task)) await task()
}

/** The minute cron has separate bounded passes for recent payments and older orders. */
export async function retryPaidFilmCompleteIntents(
  db: SupabaseClient, origin: string, now = Date.now(),
  launch: typeof startFilmComplete = startFilmComplete,
): Promise<{ scanned: number; scheduled: number }> {
  const cutoff = new Date(now - START_WINDOW).toISOString()
  const pendingOrders = () => db.from('events').select('id, user_id, metadata')
    .eq('name', FILM_COMPLETE_INTENT_EVENT).eq('metadata->>version', FILM_COMPLETE_VERSION)
    .in('metadata->>state', ['starting', 'waiting_entitlement', 'closing', 'notifying']).not('metadata->>paid_session_id', 'is', null)
    .gte('metadata->>paid_at', RECONCILE_FROM)
    // Unchecked intents go first; repeated entitlement waits cannot monopolize the bounded retry pass.
    .order('metadata->>retry_checked_at', { ascending: true, nullsFirst: true })
    .order('created_at', { ascending: true }).limit(10)
  const recent = await pendingOrders().gte('metadata->>paid_at', cutoff)
  const older = await pendingOrders().lt('metadata->>paid_at', cutoff)
  // Older failures could be saved before an interrupted refund. Only an open
  // debit without a submission is eligible, never a previously delivered film.
  const failed = await db.from('events').select('id,user_id,metadata')
    .eq('name', FILM_COMPLETE_INTENT_EVENT).eq('metadata->>version', FILM_COMPLETE_VERSION)
    .eq('metadata->>state', 'failed').eq('metadata->>credits_reserve', 'reserved')
    .gte('metadata->>paid_at', RECONCILE_FROM)
    .not('metadata->>paid_session_id', 'is', null)
    // Legacy checks could leave an open reservation marked as checked.
    .order('metadata->>reserve_retry_at', { ascending: true, nullsFirst: true }).order('created_at', { ascending: true }).limit(3)
  if (recent.error || older.error || failed.error) throw new Error('film_complete_retry_unavailable')
  let scanned = 0, scheduled = 0, launches = 0
  for (const row of [...(recent.data ?? []), ...(older.data ?? []), ...(failed.data ?? [])]) {
    if (scheduled >= 5) break
    scanned++
    if (!FILM_COMPLETE_UUID.test(text(row.user_id)) || !FILM_COMPLETE_UUID.test(text(row.id))) continue
    const intent = await loadFilmCompleteIntent(db, text(row.user_id), text(row.id))
    if (!intent || !text(intent.metadata.paid_session_id)) continue
    const paidAt = Date.parse(text(intent.metadata.paid_at))
    if (!coveredPayment(intent.metadata) || paidAt > now) continue
    if (Date.parse(text(intent.metadata.reserve_retry_at)) > now) continue
    if (intent.metadata.state === 'failed') {
      if (intent.metadata.credits_reserve !== 'reserved' || now - Date.parse(text(intent.metadata.launch_at)) < 5 * 60_000) continue
      await launch(db, intent, origin)
      scheduled++
      continue
    }
    const observed = await filmCompleteStatus(db, intent)
    const closing = ['closing', 'notifying'].includes(text(intent.metadata.state))
    const due = closing || (observed.waiting && startExpired(intent.metadata, now))
    const retire = !closing && ['processing', 'completed', 'failed'].includes(String(observed.state))
    const leaseAt = Date.parse(text(intent.metadata.launch_at))
    if (!retire && Number.isFinite(leaseAt) && now - leaseAt < (closing ? 60_000 : 5 * 60_000)) continue
    if (!retire && !due && launches >= 1) continue
    const metadata = { ...intent.metadata, retry_checked_at: new Date(now).toISOString(), ...(retire ? { state: observed.state } : {}) }
    // Compare the complete JSON snapshot: a concurrent writer/launcher may have frozen the screenplay
    // since our read. A lost CAS skips this intent instead of overwriting that newly saved text or lease.
    const { data: reconciled, error: re } = await db.from('events').update({ metadata }).eq('id', intent.id)
      .eq('user_id', intent.userId).eq('name', FILM_COMPLETE_INTENT_EVENT)
      .eq('metadata', JSON.stringify(intent.metadata)).select('id').maybeSingle()
    if (re) throw new Error('film_complete_retry_reconcile_unavailable')
    if (!reconciled || retire) continue
    if (!due && Date.parse(text(intent.metadata.retry_after_at)) > now) continue
    const currentIntent = { ...intent, metadata }
    const task = async () => { await launch(db, currentIntent, origin) }
    if (!depoisDaResposta('film-complete-retry', task)) await task()
    scheduled++
    if (!due) launches++
  }
  return { scanned, scheduled }
}
