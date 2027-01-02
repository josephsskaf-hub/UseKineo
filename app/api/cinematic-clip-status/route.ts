import { lembrarQueda3112, prontosVidu3112 } from '@/lib/cinematic/recuperarLongo3112'
import { longo3112 } from '@/lib/cinematic/longoNaoCai3112'
// Authenticated Fal polling for one signed cinematic generation. Request IDs,
// models and completed URLs are bound to the owner claim before any URL leaves
// the server; the birth route has already debited the deterministic job key.
import { NextRequest, NextResponse } from 'next/server'
import { recusasDaRodada, semDetalheDaQueda } from '@/lib/cinematic/recusaDoMotor2812'
import { writeServerEvent } from '@/lib/serverEvents' // KINEO-RESGATE-RAPIDO-2026-09-19
import { CINEMATIC_CLIENT_POLL_EVENT, CLIENT_POLL_DEDUPE_MINUTES } from '@/lib/strandedRescue'
import { stuckSceneIndexes, stuckClockStart, lastSceneRetryAt, CINEMATIC_SCENE_STUCK_EVENT } from '@/lib/stuckScene' // KINEO-CENA-PRESA-2026-09-22
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { fal } from '@fal-ai/client'
import { encerrarLongo3112 } from '@/lib/cinematic/prazoLongoVidu3112'
import { BLOCO_PERDIDO_EVENTO_2612, filmeEmBlocos2612, reservaDoBloco3112, resultadoVazio3112, saldoNoErro2612 } from '@/lib/cinematic/blocoPerdido2612' // KINEO-BLOCO-PERDIDO-2612
import {
  authorizeCinematicCompletedUrls,
  authorizeCinematicTerminalFailures,
  cinematicJobsAreTerminal,
  loadVerifiedCinematicClaim,
  releaseCinematicClaim,
  validCinematicGenerationId,
} from '@/lib/cinematic/claim'
import { refundRenderCredits } from '@/lib/credits/refund'
import { alertFalExhausted } from '@/lib/falAlert' // KINEO-FAL-SALDO-ALERTA-2026-09-28
import { KLING4_T2V_MODEL, KLING4_I2V_MODEL, KLING4_REFERENCE_MODEL } from '@/lib/kling4Trial'
import { advanceKling4TrialStatus, kling4TrialPollIdsMatch } from '@/lib/kling4TrialAsyncStatus'
import { encerrarFilmeSemFala2412, filmeParadoSemFala2412, respostaDoFilmeSemFala2412 } from '@/lib/cinematic/falaPerdida2412' // KINEO-DIALOGO-VIRA-FALA-2412
import { advanceKling4PaidStatus, kling4PaidMarker, kling4PaidPollIdsMatch } from '@/lib/kling4PaidAsyncStatus'
import { recoverSceneFailures, sceneRetryPollIdsMatch } from '@/lib/cinematic/sceneRecovery' // KINEO-CENA-RETRY-3010 [TRAVA 8.2 — pedido do fundador 30/10]
import { ehModeloGeminiDoGratis } from '@/lib/cinematic/trialOmni0212'
import type { FalhaDeCena } from '@/lib/cinematic/sceneRetryPolicy'
import { finalizeSceneFailure } from '@/lib/cinematic/sceneFailureFinalizer'
import { reservaTardiaDaPorta0212 } from '@/lib/cinematic/filme15sSemH30212' // KINEO-FILME-15S-SEM-H3-0212 etapa 2 — a reserva H3 tardia da porta tem o reenvio de cena do H3 direto
import { portaComSlotNuloAbaixoDoPiso0212 } from '@/lib/cinematic/filme15sSemH30212' // KINEO-FILME-15S-SEM-H3-0212 etapa 4
import { quedaDoMotor2812 } from '@/lib/cinematic/motorCaiu2812'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { esperaAtiva3112, repetiu3112, retryCount3112 } from '@/lib/espera3112'
import { MOTOR_RECUSOU_2912 } from '@/lib/safety/portaDoFilme2912'

export const dynamic = 'force-dynamic'
export const maxDuration = 120 // Queue GETs and at most one durable Seedance fallback dispatch; never wait for a render.
// ═══ KINEO-DATA-CACHE-2026-09-02 (sprint-assinaturas #17) ═══════════════════
// Rota SO-GET no Next 14.2: sem POST no modulo, o store nasce com
// revalidate=false, e `dynamic='force-dynamic'` NAO muda isso (so pula o proxy
// que marcaria a rota como dinamica). Resultado: todo GET do supabase-js (e da
// fal/Creatomate) com URL estavel ia para o Data Cache da Vercel PARA SEMPRE —
// a rota lia o banco como ele estava na PRIMEIRA vez que aquela URL foi pedida.
// Provado em producao 02/09: cron de resgate contando 1 tentativa com 3 no
// banco, marcador stranded_composed invisivel 13 min depois de gravado,
// "claim row missing" logo apos 23505 no MESMO id, e-mail de video pronto
// repetido 15 min depois (be9c6314). Esta linha e o unico interruptor que
// zera o revalidate ANTES do primeiro fetch. Nao remover.
export const fetchCache = 'force-no-store'

const SEEDANCE_MODEL = 'fal-ai/bytedance/seedance/v1.5/pro/text-to-video'
const KLING_MODEL = 'fal-ai/kling-video/v2.5-turbo/pro/text-to-video'
const VEO_MODEL = 'fal-ai/veo3.1/fast'
const SORA_MODEL = 'fal-ai/sora-2/text-to-video'
const KLING3_MODEL = 'fal-ai/kling-video/v3/pro/text-to-video'
const KLING3_I2V_MODEL = 'fal-ai/kling-video/o3/pro/image-to-video'
const HOST_PRESENTER_MODEL = 'fal-ai/kling-video/ai-avatar/v2/standard'
// KINEO-CINEMATIC-ANCHOR-2026-07-24 (PUSH #89) — classic Kling anchored i2v.
// Gated by KINEO_CINEMATIC_ANCHOR_ENABLED in generate-video-cinematic; when a
// kling scene is anchored its per-scene model is this i2v id, which the signed
// claim records and this poller must accept or anchored generations 503 here.
const KLING_I2V_MODEL = 'fal-ai/kling-video/v2.5-turbo/pro/image-to-video'
// KINEO-ANCORA-3-MOTORES-2026-09-16 — espelho da rota cinematic: Seedance 1.5 e Veo 3.1 também vão em i2v com âncora.
const SEEDANCE_I2V_MODEL = 'fal-ai/bytedance/seedance/v1.5/pro/image-to-video'
const H3_TURBO_I2V_MODEL = 'minimax/h3-max-turbo/image-to-video' // KINEO-H3-TURBO-0511
const H3_TURBO_T2V_MODEL = 'minimax/h3-max-turbo/text-to-video' // KINEO-SEEDANCE-SAI-1111 — espelho de lib/classicSceneRetry.ts
const VEO_I2V_MODEL = 'fal-ai/veo3.1/fast/image-to-video'
// ⚠️ KINEO-H3-POLLER-2026-08-20 — O SEXTO VALOR CRAVADO QUE O H3 EXPÔS.
// Este poller mantém a PRÓPRIA lista de modelos, e o H3 não estava nela:
// todas as 9 cenas do primeiro render válido (fundador, 05:59) subiram pra
// fal normalmente, mas cada consulta de status respondia 503 aqui — foram os
// 375 erros 5xx da madrugada em /api/cinematic-clip-status. O comentário do
// KLING_I2V acima já AVISAVA ("this poller must accept or anchored
// generations 503 here") e mesmo assim a lista ficou para trás de novo.
// Ela deveria importar de lib/hollywood/router; fica anotado — hoje o
// conserto mínimo é adicionar os dois endpoints do H3.
const H3_T2V_MODEL = 'minimax/h3/text-to-video'
const H3_I2V_MODEL = 'minimax/h3/image-to-video'
// KINEO-OMNI-2026-08-25 — o #1 do ranking entra no allowlist assinado (licao #279).
// KINEO-H3MAX-2026-10-13 — MiniMax H3 Max entra no allowlist assinado NO MESMO COMMIT do motor (a lição do H3 em 20/08 e do
// S25 em 15/09: modelo fora desta lista = 503 em toda consulta e filme morto com os clipes pagos). Espelho de lib/hollywood/router. [KINEO-H3MAX-2026-10-13]
const H3MAX_T2V_MODEL = 'minimax/h3-max/text-to-video' // KINEO-H3MAX-2026-10-13
const H3MAX_I2V_MODEL = 'minimax/h3-max/image-to-video' // KINEO-H3MAX-2026-10-13
const OMNI_I2V_MODEL = 'google/gemini-omni-flash/image-to-video'
// KINEO-S25-STATUS-2026-09-15 — render S25 4328b078: 7/7 aceitos no fal e o cliente girou em 503 ("signed claim contains an
// unsupported model") — o Seedance 2.5 (família s25, 01/09) nunca entrou nesta lista; o filme morreria no prazo de 50 min
// com os 7 clipes pagos. Espelho de lib/hollywood/router S25_I2V_MODEL / S25_T2V_MODEL.
const S25_I2V_MODEL = 'fal-ai/seedance-2.5/image-to-video'
const S25_T2V_MODEL = 'fal-ai/seedance-2.5/text-to-video'
const ALLOWED_MODELS = new Set([
  KLING4_REFERENCE_MODEL,
  'fal-ai/vidu/q4/reference-to-video', 'fal-ai/vidu/q4/image-to-video',
  'google/gemini-omni-flash/v1.2/reference-to-video', // KINEO-GEMINI-NA-ESTEIRA-2511 (o filme grátis com foto, só a casa)
  'google/gemini-omni-flash/v1.2/image-to-video', // KINEO-TRIAL-OMNI-0212 [dono 02/12] — o filme grátis sem foto de referência, com a imagem-chave
  'google/gemini-omni-flash/v1.2/text-to-video', // KINEO-TRIAL-OMNI-0212 — o filme grátis sem imagem nenhuma
  KLING4_T2V_MODEL,
  KLING4_I2V_MODEL,
  H3_T2V_MODEL,
  H3_I2V_MODEL,
  H3MAX_T2V_MODEL, // KINEO-H3MAX-2026-10-13
  H3MAX_I2V_MODEL, // KINEO-H3MAX-2026-10-13
  OMNI_I2V_MODEL,
  SEEDANCE_MODEL,
  KLING_MODEL,
  VEO_MODEL,
  SORA_MODEL,
  KLING3_MODEL,
  KLING3_I2V_MODEL,
  KLING_I2V_MODEL,
  SEEDANCE_I2V_MODEL, // KINEO-ANCORA-3-MOTORES-2026-09-16
  H3_TURBO_I2V_MODEL, // KINEO-H3-TURBO-0511
  H3_TURBO_T2V_MODEL, // KINEO-SEEDANCE-SAI-1111
  VEO_I2V_MODEL, // KINEO-ANCORA-3-MOTORES-2026-09-16
  HOST_PRESENTER_MODEL,
  S25_I2V_MODEL, // KINEO-S25-STATUS-2026-09-15
  S25_T2V_MODEL,
])

type ClipStatus = {
  id: string | null
  status: 'pending' | 'processing' | 'done' | 'failed'
  url: string | null
}

// Closed diagnostic fields only: provider bodies can contain prompts, signed
// URLs and credentials. A message signal is evidence, NOT refund authority.
function pollMessageSignal(error: unknown): string {
  const body = (error as { body?: { detail?: unknown; message?: unknown; error?: unknown } } | null)?.body
  const detail = [body?.detail, body?.message, body?.error]
    .filter((value): value is string => typeof value === 'string')
    .map(value => value.slice(0, 2000)).join(' ')
  if (/\breason:\s*exhausted balance\b/i.test(detail)) return 'explicit_exhausted_balance'
  if (/\buser is locked\b/i.test(detail)) return 'mentions_account_locked'
  if (/\bconcurrency\b/i.test(detail)) return 'mentions_concurrency'
  if (/\brequest\b.{0,80}\bnot found\b/i.test(detail)) return 'mentions_request_not_found'
  return 'unclassified'
}

async function checkFalClip(requestId: string, model: string, generationId: string, sceneIndex: number, failures?: FalhaDeCena[], semMotivoTambem = false /* KINEO-BLOCO-PERDIDO-2612 — a falha que o motor confirma sem dizer por quê também conta */, observar?: ReturnType<typeof recusasDaRodada>['observar'], venceu = false, conferirId = false): Promise<ClipStatus> {
  const falKey = process.env.FAL_KEY
  if (!falKey) return { id: requestId, status: 'processing', url: null }

  let pollStage: 'status' | 'result' = 'status'
  let queueIdMatches = false
  let hasQueueError = false
  try {
    fal.config({ credentials: falKey })
    const st = await fal.queue.status(model, { requestId })
    const status = (st as { status?: string }).status
    const finished = st as unknown as { request_id?: unknown; error?: unknown }
    queueIdMatches = finished.request_id === requestId
    if (status === 'IN_QUEUE') return { id: requestId, status: 'pending', url: null }
    if (status === 'IN_PROGRESS') return { id: requestId, status: 'processing', url: null }
    if (status === 'COMPLETED') {
      // Fal documents COMPLETED + error as a finished, FAILED job, not a
      // pending result. SDK 1.10.1 preserves these JSON fields but omits them
      // from its TypeScript type. Match the job ID before trusting that signal.
      // https://fal.ai/docs/documentation/model-apis/inference/queue#check-status
      hasQueueError = typeof finished.error === 'string' && finished.error.trim().length > 0
      if (queueIdMatches && hasQueueError) {
        observar?.(requestId, finished)
        failures?.push({ index: sceneIndex, requestId, model, http: null, message: String(finished.error).slice(0, 400) })
        const messageSignal = pollMessageSignal({ body: { error: finished.error } })
        console.warn('[cinematic-job-terminal]', {
          generation_id: generationId,
          scene_index: sceneIndex,
          reason: 'completed_with_job_error',
          message_signal: messageSignal,
        })
        // KINEO-FAL-SALDO-ALERTA-2026-09-28 — cena ACEITA que morre depois com a conta travada (21/09: "as cenas
        // aceitas rodaram com a conta travada e também morreram"). O poll roda a cada poucos segundos por cena:
        // countRow:false — reserva a janela de 6 h uma vez e não escreve linha de contagem.
        if (messageSignal === 'explicit_exhausted_balance') {
          await alertFalExhausted({ source: 'poll', engine: model, generationId, countRow: false })
        }
        return { id: requestId, status: 'failed', url: null }
      }
      if (!queueIdMatches) return { id: requestId, status: 'processing', url: null }
      pollStage = 'result'
      const result = await fal.queue.result(model, { requestId })
      const data = ((result as { data?: unknown }).data ?? result) as {
        video?: { url?: string }
        output?: { video?: { url?: string } }
      }
      const videoUrl = data?.video?.url ?? data?.output?.video?.url ?? null
      const ids = [(result as { request_id?: string }).request_id, (data as { request_id?: string }).request_id]
      if (conferirId && ids.some(id => id !== undefined && id !== requestId)) return { id: requestId, status: 'processing', url: null }
      if (!videoUrl && venceu) {
        failures?.push({ index: sceneIndex, requestId, model, http: 200, message: 'video unavailable' })
        return { id: requestId, status: 'failed', url: null }
      }
      return videoUrl
        ? { id: requestId, status: 'done', url: videoUrl }
        : { id: requestId, status: 'processing', url: null }
    }
    if (status === 'FAILED' && queueIdMatches) observar?.(requestId, finished)
    if (status === 'FAILED' && queueIdMatches && semMotivoTambem) failures?.push({ index: sceneIndex, requestId, model, http: null, message: typeof finished.error === 'string' ? finished.error.slice(0, 400) : '' })
    if (status === 'FAILED' && queueIdMatches) return { id: requestId, status: 'failed', url: null }
    return { id: requestId, status: 'processing', url: null }
  } catch (error) {
    // RENDER-POLL-11: the old warning hid the exact failure of one accepted
    // clip, making a lookup error indistinguishable from real progress.
    // No provider request ID, message, body, URL or arbitrary Error.name logs.
    const rawStatus = (error as { status?: unknown } | null)?.status
    const diagnostic = {
      generation_id: generationId,
      scene_index: sceneIndex,
      stage: pollStage,
      queue_id_matches: queueIdMatches,
      has_queue_error: hasQueueError,
      provider_http_status: typeof rawStatus === 'number' && Number.isInteger(rawStatus) && rawStatus >= 100 && rawStatus <= 599 ? rawStatus : null,
      message_signal: pollMessageSignal(error),
    }
    console.warn('[cinematic-poll-diagnostic]', diagnostic)
    // KINEO-FAL-SALDO-ALERTA-2026-09-28 — a frase EXATA da fal ("Reason: Exhausted balance") já era reconhecida aqui e
    // só ia para o console. Agora avisa o fundador (uma vez por janela de 6 h; countRow:false porque o poll repete).
    // Só a evidência explícita: "user is locked" sozinho não prova saldo.
    if (diagnostic.message_signal === 'explicit_exhausted_balance') {
      await alertFalExhausted({ source: 'poll', engine: model, generationId, countRow: false })
    }
    // An application-result rejection can close ONLY an identity-confirmed
    // COMPLETED job. Status lookup 400/422, generic exception wording, and
    // account/auth 403 are not evidence that the paid job has finished.
    const status = typeof (error as { status?: unknown })?.status === 'number'
      ? (error as { status: number }).status
      : null
    if (pollStage === 'result' && queueIdMatches && (status === 422 || status === 400)) {
      const conteudo = observar?.(requestId, error, status)
      if (semMotivoTambem) failures?.push({ index: sceneIndex, requestId, model, http: status, ...(conteudo && { errorType: 'content_policy_violation' }), message: saldoNoErro2612(error) }) // KINEO-BLOCO-PERDIDO-2612
      // Never log provider bodies: they can echo customer prompts, signed URLs
      // and paid-job identifiers. Closed fields are enough to operate.
      console.error(
        `[cinematic-status] clip TERMINAL provider error status=${status ?? 'unknown'} model=${model}`,
      )
      return { id: requestId, status: 'failed', url: null }
    }
    // MOTOR-CAIU-2812 — o trabalho terminou (id conferido) e o resultado traz o erro do próprio motor: a cena falhou, e entra na retomada de sempre
    const queda = pollStage === 'result' && queueIdMatches ? await quedaDoMotor2812(error, () => fal.queue.result(model, { requestId })) : null
    if (queda && 'url' in queda) return { id: requestId, status: 'done', url: queda.url }
    if (queda) {
      failures?.push({ index: sceneIndex, requestId, model, http: status, errorType: queda.caiu, message: '' })
      return { id: requestId, status: 'failed', url: null }
    }
    // Poll/network ambiguity is not a terminal provider failure and must never
    // trigger an automatic refund while a clip may still be rendering.
    console.warn(`[cinematic-status] transient poll error model=${model}`)
    return { id: requestId, status: 'processing', url: null }
  }
}

function parseIds(value: string): (string | null)[] | null {
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(value))
    if (!Array.isArray(parsed)) return null
    return parsed.every((id) => id === null || (typeof id === 'string' && id.length > 0))
      ? parsed as (string | null)[]
      : null
  } catch {
    return null
  }
}

function sameArray<T>(left: T[], right: T[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index])
}

import { noDespacho3112, vincularFila3112 } from '@/lib/cinematic/aviso3112'
export async function GET(req: NextRequest) {
  return noDespacho3112(() => consultarCenas3112(req))
}

async function consultarCenas3112(req: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })

    const generationId = req.nextUrl.searchParams.get('generationId')?.trim() ?? ''
    if (!validCinematicGenerationId(generationId)) {
      return NextResponse.json({ error: 'generationId is required.' }, { status: 400 })
    }
    // KINEO-RESGATE-RAPIDO-2026-09-19 — batida de vida da aba: enquanto o navegador consulta as cenas, o resgate
    // sabe que há alguém para montar e não compõe em dobro. Sem batida por CLIENT_ALIVE_MS, a aba morreu e o cron
    // monta assim que as cenas estiverem prontas. 1 linha por minuto por geração (dedupe), nunca bloqueia a resposta.
    // A aba que não acha o filme não segura o robô: a batida vale só depois de conferir o dono e os pedidos.
    vincularFila3112(user.id, generationId, user.email)
    const abaViva = () => void writeServerEvent({ name: CINEMATIC_CLIENT_POLL_EVENT, userId: user.id, path: '/api/cinematic-clip-status', sessionId: generationId, dedupeMinutes: CLIENT_POLL_DEDUPE_MINUTES, metadata: { v: 1 } })
    const idsParam = req.nextUrl.searchParams.get('ids') ?? ''
    const requestedIds = parseIds(idsParam)
    if (!requestedIds) return NextResponse.json({ error: 'Valid ids are required.' }, { status: 400 })

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !secret) {
      return NextResponse.json({ error: 'Clip ownership check is temporarily unavailable.' }, { status: 503 })
    }
    const admin = createAdminClient(url, secret, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const loaded = await loadVerifiedCinematicClaim({
      db: admin,
      secret,
      userId: user.id,
      generationId,
    })
    if (!loaded.ok) {
      console.error('[cinematic-status] claim lookup failed:', loaded.error)
      return NextResponse.json({ error: 'Clip ownership check is temporarily unavailable.' }, { status: 503 })
    }
    let claim = loaded.claim
    if (claim?.status === 'released' && claim.response?.motivo === 'conteudo' &&
        (kling4PaidMarker(claim) ? kling4PaidPollIdsMatch(requestedIds, claim) :
          kling4TrialPollIdsMatch(requestedIds, claim) || sceneRetryPollIdsMatch(requestedIds, claim))) {
      return NextResponse.json({ motivo: 'conteudo', refunded: true, clips: [], ...MOTOR_RECUSOU_2912 }, { status: 502 })
    }
    if (claim && filmeParadoSemFala2412(claim) && kling4TrialPollIdsMatch(requestedIds, claim)) { // KINEO-DIALOGO-VIRA-FALA-2412 — outra consulta ou o resgate já terminou e estornou: a mesma escolha, não um 404
      const parado = respostaDoFilmeSemFala2412(claim, true)
      return NextResponse.json(parado.corpo, { status: parado.status })
    }
    if (!claim || claim.status === 'released') {
      return NextResponse.json({ error: 'Generation not found.' }, { status: 404 })
    }
    if (claim.status !== 'settled') {
      abaViva()
      return NextResponse.json(
        { error: 'This AI generation is still being finalized.', pending: true, retry_after_ms: 2500 },
        { status: 409 },
      )
    }
    const paidMarker = kling4PaidMarker(claim)
    let paidAdvance: Awaited<ReturnType<typeof advanceKling4PaidStatus>> | null = null
    if (paidMarker) {
      if (!kling4PaidPollIdsMatch(requestedIds, claim)) return NextResponse.json({ error: 'Generation not found.' }, { status: 404 })
      abaViva()
      paidAdvance = await advanceKling4PaidStatus({ db: admin, secret, userId: user.id, generationId, claim })
      claim = paidAdvance.claim
      if (paidAdvance.kind === 'pending') return NextResponse.json({ pending: true, clips: [], allDone: false,
        anyDone: false, done: 0, total: claim.falRequestIds.length, failed: 0, retry_after_ms: 3000,
        ...(!sameArray(requestedIds, claim.falRequestIds) ? { replacement: semDetalheDaQueda(claim.response) } : {}) })
    }
    if (!paidMarker && !kling4TrialPollIdsMatch(requestedIds, claim) && !sceneRetryPollIdsMatch(requestedIds, claim)) {
      return NextResponse.json({ error: 'Generation not found.' }, { status: 404 })
    }
    if (!paidMarker) abaViva()
    const trial = await advanceKling4TrialStatus({ db: admin, secret, userId: user.id, generationId, claim })
    claim = trial.claim
    if (trial.kind === 'fala_perdida') { // KINEO-DIALOGO-VIRA-FALA-2412 — o motor falhou depois do aceite: sem narrador no lugar
      const parado = await encerrarFilmeSemFala2412({ db: admin, secret, userId: user.id, generationId, claim, path: '/api/cinematic-clip-status' })
      return NextResponse.json(parado.corpo, { status: parado.status })
    }
    // Na troca de um único clipe Omni por Kling o vetor de cenas é o mesmo. O cliente
    // reconhece a troca de ID, enquanto replacement é exclusivo de uma nova divisão em cenas.
    const reservaUnica = (claim.response?.kling4_trial as { reserva_de?: string; motor_do_clipe?: string } | undefined)
    const waitReceipt = esperaAtiva3112(contaDaCasaExata(user.email)) && reservaUnica?.motor_do_clipe === 'gemini_omni_flash'
      ? { takeRepeated: repetiu3112(reservaUnica), takeRetries: retryCount3112(reservaUnica) } : {}
    const trocouUmClipe = claim.falRequestIds.length === 1 && (
      !!reservaUnica && 'vidu_3112' in reservaUnica ||
      (reservaUnica?.reserva_de === 'gemini_omni_flash' && reservaUnica.motor_do_clipe === 'kling4') ||
      (reservaUnica?.motor_do_clipe === 'gemini_omni_flash' && 'motor_2912' in reservaUnica && trial.kind !== 'ordinary'))
    if (trial.kind === 'pending') {
      return NextResponse.json({ pending: true, clips: [], allDone: false, anyDone: false, done: 0,
        total: claim.falRequestIds.length, failed: 0, retry_after_ms: 3000,
        ...waitReceipt,
        ...((reservaUnica as { motor_2912?: { rascunho_0101?: unknown } })?.motor_2912?.rascunho_0101
          ? (await import('@/lib/cinematic/rascunho0101')).previa0101(claim) : {}),
        ...(!sameArray(requestedIds, claim.falRequestIds) ? trocouUmClipe
          ? { sceneRetryIds: claim.falRequestIds } : { replacement: semDetalheDaQueda(claim.response) } : {}),
      })
    }
    const direto0201 = (claim.response?.kling4_trial as { motor_0201?: { motor?: string } })?.motor_0201
    if (!claim.falModels.every((model) => ALLOWED_MODELS.has(model)) &&
        !(direto0201?.motor && claim.falModels.length === 1 && (trial.kind === 'kling_done' || trial.kind === 'fallback_empty') &&
          (await import('@/lib/cinematic/motorPadrao0201')).peloModelo0201(claim.falModels[0]) === direto0201.motor)) {
      console.error('[cinematic-status] signed claim contains an unsupported model')
      return NextResponse.json({ error: 'Clip model could not be verified.' }, { status: 503 })
    }

    const knownFailures = Array.isArray(claim.response?.terminal_failed_jobs) ? claim.response.terminal_failed_jobs : []
    const recoveryFailures: FalhaDeCena[] = []
    const recusas = recusasDaRodada()
    const clips: ClipStatus[] = paidAdvance?.kind === 'fallback_empty' || trial.kind === 'fallback_empty'
      ? claim.falRequestIds.map(() => ({ id: null, status: 'failed' as const, url: null }))
      : paidAdvance?.kind === 'ready' && paidAdvance.clips
      ? paidAdvance.clips
      : trial.kind === 'kling_done'
      ? [{ id: claim.falRequestIds[0], status: 'done', url: trial.url! }]
      : await Promise.all(
      claim.falRequestIds.map((id, index) => {
        if (!id) return Promise.resolve({ id: null, status: 'failed' as const, url: null })
        const knownUrl = claim.authorizedCompletedUrls[index]
        if (knownUrl) return Promise.resolve({ id, status: 'done' as const, url: knownUrl })
        // Re-read failed jobs to classify a retry after backoff; never resurrect a previously signed terminal failure.
        return checkFalClip(id, claim.falModels[index], generationId, index, recoveryFailures, filmeEmBlocos2612(claim.response), recusas.observar,
          resultadoVazio3112(claim.response, claim.startedAt, index, id, claim.falModels[index]), claim.response?.ativar_vidu_3112 === true).then(clip => {
          if (!knownFailures.some(job => job.requestId === id && job.model === claim.falModels[index])) return clip
          if (!recoveryFailures.some(f => f.index === index) && !(filmeEmBlocos2612(claim.response) && clip.status !== 'failed') /* KINEO-BLOCO-PERDIDO-2612 — bloco que só demorou ainda está no motor: não é falha confirmada, e não ganha outro envio */) recoveryFailures.push({ index, requestId: id, model: claim.falModels[index], http: null })
          return { id, status: 'failed' as const, url: null }
        })
      }),
    )
    // ═══ KINEO-CENA-PRESA-2026-09-22 — a cena que não volta do fornecedor vira `failed` e entra no retry que já existe ═══
    // H3 22/09: 4/5 prontas em 4 min, a 5ª IN_PROGRESS por 50 min; o cliente esperava o teto de 50 min e ninguém
    // ressubmetia. Regra pura em lib/stuckScene: ≥ 12 min com alguma cena pronta (ou ≥ 20 min sem nenhuma) →
    // pendente/processando vira recusada (stuck); o claim registra a recusa como terminal e o cliente re-submete a
    // cena (duas rodadas, /api/retry-hollywood-scene), que reinicia o relógio.
    if (!paidMarker && trial.kind !== 'kling_done') {
      const lastRetry = await lastSceneRetryAt(admin, generationId)
      const clock = stuckClockStart(claim.completedAt, claim.startedAt, lastRetry)
      const elapsedMin = clock > 0 ? (Date.now() - clock) / 60000 : 0
      const presas = stuckSceneIndexes(clips.map((c) => c.status), elapsedMin)
      for (const i of presas) {
        if (claim.response?.ativar_vidu_3112 && filmeEmBlocos2612(claim.response) && reservaDoBloco3112(claim.falModels[i])) continue
        const antes = clips[i]
        clips[i] = { id: antes.id, status: 'failed', url: null }
        console.warn('[cinematic-scene-stuck]', { generation_id: generationId, scene_index: i, elapsed_min: Math.round(elapsedMin), model: claim.falModels[i] })
        void writeServerEvent({ name: CINEMATIC_SCENE_STUCK_EVENT, userId: user.id, path: '/api/cinematic-clip-status', sessionId: generationId, metadata: { scene_index: i, request_id: antes.id, model: claim.falModels[i], elapsed_min: Math.round(elapsedMin), any_done: clips.some((c) => c.status === 'done'), was: antes.status, since_retry: !!lastRetry } })
      }
    }
    if (longo3112(claim.response)) recoveryFailures.push(...await lembrarQueda3112(
      { db: admin, secret, userId: user.id, generationId }, claim, recoveryFailures))
    if (claim.response?.ativar_vidu_3112) {
      const fim = await encerrarLongo3112({ db: admin, secret, userId: user.id, generationId }, claim, 'aba',
        clips.flatMap((c, i) => c.status === 'done' && c.id && c.url ? [{ requestId: c.id, model: claim.falModels[i], url: c.url }] : []))
      if (fim) return fim.closed
        ? NextResponse.json({ error: 'Too few AI clips finished. Your credits were refunded automatically.', clips }, { status: 502 })
        : NextResponse.json({ pending: true, clips, allDone: false, retry_after_ms: 6000 })
    }
    let durableClaim = claim
    const completed = clips
      .filter((clip): clip is ClipStatus & { id: string; url: string } => clip.status === 'done' && !!clip.id && !!clip.url)
      .map((clip) => ({
        requestId: clip.id,
        model: claim.falModels[claim.falRequestIds.findIndex((id) => id === clip.id)],
        url: clip.url,
      }))
    if (completed.length > 0) {
      const authorized = await authorizeCinematicCompletedUrls({
        db: admin,
        secret,
        userId: user.id,
        generationId,
        completed,
      })
      if (!authorized.ok) {
        console.error('[cinematic-status] completed URL binding failed:', authorized.error)
        return NextResponse.json({ error: 'Completed clips could not be verified.' }, { status: 503 })
      }
      durableClaim = authorized.claim
      if (claim.response?.ativar_vidu_3112) await prontosVidu3112({ db: admin, secret, userId: user.id, generationId }, claim, completed)
    }

    const failed = clips.filter((clip): clip is ClipStatus & { id: string } => clip.status === 'failed' && !!clip.id)
      .map(clip => ({ requestId: clip.id, model: claim.falModels[claim.falRequestIds.findIndex(id => id === clip.id)] }))
    if (failed.length > 0) {
      const authorized = await authorizeCinematicTerminalFailures({ db: admin, secret, userId: user.id, generationId, failed })
      if (!authorized.ok) {
        console.error('[cinematic-status] terminal job binding failed')
        return NextResponse.json({ error: 'Finished clips could not be verified.' }, { status: 503 })
      }
      durableClaim = authorized.claim
      // O evento de retry legado só guarda a classe, que inclui até 429. Preservar
      // o HTTP do resultado confirmado sem gravar o corpo ou o texto do cliente.
      const prova = durableClaim.response?.aspect === '16:9' ? undefined : recoveryFailures.find(f => ehModeloGeminiDoGratis(f.model) && f.http != null &&
        Number.isInteger(f.http) && f.http >= 500 && f.http <= 599 && !/policy|safety|filter|nsfw|moderat|billing|balance/i.test(f.errorType ?? ''))
      if (prova) void writeServerEvent({ name: 'omni_cena_http_3112', userId: user.id, sessionId: generationId,
        path: '/api/cinematic-clip-status', dedupeMinutes: 180,
        metadata: { fase: 'observada', classe: 'retentavel', model: prova.model, http: prova.http } }).catch(() => false)
    }
    // KINEO-BLOCO-PERDIDO-2612 — em blocos só se refaz quando TODA falha é confirmada pelo motor; um bloco que passou do tempo sem resposta já encerra o filme
    const refazSemRisco2612 = !filmeEmBlocos2612(durableClaim.response) || clips.every((c, i) => c.status !== 'failed' || recoveryFailures.some((f) => f.index === i))
    if (recoveryFailures.length > 0 && refazSemRisco2612 && !paidMarker && (!durableClaim.response?.kling4_trial || reservaTardiaDaPorta0212(durableClaim.response) /* KINEO-FILME-15S-SEM-H3-0212 etapa 2 */)) {
      const recovery = await recoverSceneFailures({ db: admin, secret, userId: user.id, generationId,
        failures: recoveryFailures, completed, via: 'poll' })
      if (recovery.segurar) {
        return NextResponse.json({ clips: clips.map(c => c.status === 'failed' ? { ...c, status: 'processing', url: null } : c),
          allDone: false, anyDone: completed.length > 0, done: completed.length, total: clips.length, failed: 0,
          ...(longo3112(durableClaim.response) && { recuperandoLongo: true }),
          sceneRetryIds: recovery.claim?.falRequestIds ?? durableClaim.falRequestIds, retry_after_ms: 6000 })
      }
      if (recovery.claim) durableClaim = recovery.claim
    }
    const allDone = paidAdvance?.kind === 'fallback_empty' || trial.kind === 'fallback_empty' || cinematicJobsAreTerminal(durableClaim) &&
      clips.every((clip) => clip.status === 'done' || clip.status === 'failed')
    const failedCount = clips.filter((clip) => clip.status === 'failed').length
    const paidFallbackIncomplete = Boolean(paidMarker && kling4PaidMarker(durableClaim)?.fallback_finalized && failedCount > 0)
    // KINEO-FALA-LONGA-30-2412 — o filme falado de dois trechos só existe inteiro: um que falhou devolve o crédito, pelo mesmo finalizador
    const trechoPerdido2412 = failedCount > 0 && Boolean(durableClaim.response?.fala_longa_2412)
    const blocoPerdido2612 = failedCount > 0 && filmeEmBlocos2612(durableClaim.response) // KINEO-BLOCO-PERDIDO-2612 — refeito uma vez e falhou de novo, ou sem falha confirmada para refazer: o filme não sai com um bloco a menos
    const motivo = trial.motivo ?? paidAdvance?.motivo ?? recusas.motivo(durableClaim.falRequestIds, completed, durableClaim)
    if (allDone && !paidMarker && failedCount < clips.length && (trechoPerdido2412 || blocoPerdido2612 || portaComSlotNuloAbaixoDoPiso0212(durableClaim.response, durableClaim.falRequestIds, completed.length))) { // KINEO-FILME-15S-SEM-H3-0212 etapa 4 — 1 de 3 com slots nulos: estorno do finalizador (mutex), como o cron
      const finalized = await finalizeSceneFailure({ db: admin, secret, userId: user.id, generationId, // KINEO-FILME-15S-SEM-H3-0212 etapa 4
        motivo, ids: durableClaim.falRequestIds, models: durableClaim.falModels, allFailed: false }) // KINEO-FILME-15S-SEM-H3-0212 etapa 4
      if (blocoPerdido2612 && finalized.closed) void writeServerEvent({ name: BLOCO_PERDIDO_EVENTO_2612, userId: user.id, path: '/api/cinematic-clip-status', sessionId: generationId, metadata: { generation_id: generationId, prontos: completed.length, total: clips.length, devolvido: finalized.refunded } }) // KINEO-BLOCO-PERDIDO-2612
      return finalized.closed // KINEO-FILME-15S-SEM-H3-0212 etapa 4
        ? NextResponse.json({ error: 'Too few AI clips finished. Your credits were refunded automatically.', clips, motivo }, { status: 502 }) // KINEO-FILME-15S-SEM-H3-0212 etapa 4
        : NextResponse.json({ pending: true, clips, allDone: false, anyDone: false, done: 0, total: clips.length, failed: failedCount, retry_after_ms: 6000 }) // KINEO-FILME-15S-SEM-H3-0212 etapa 4
    } // KINEO-FILME-15S-SEM-H3-0212 etapa 4
    if (allDone && (failedCount === clips.length || paidFallbackIncomplete)) {
      if (!paidMarker && (trial.falhaKling || !durableClaim.response?.kling4_trial || reservaTardiaDaPorta0212(durableClaim.response) /* KINEO-FILME-15S-SEM-H3-0212 etapa 4: a porta tardia colide no mutex como o H3 direto */)) {
        const finalized = await finalizeSceneFailure({ db: admin, secret, userId: user.id, generationId,
          motivo, ids: durableClaim.falRequestIds, models: durableClaim.falModels, allFailed: true,
          failed: trial.falhaKling ? [trial.falhaKling] : undefined })
        if (trial.motores && finalized.closed && finalized.refunded > 0) await writeServerEvent({
          name: 'credits_refunded', userId: user.id, sessionId: generationId, path: '/api/cinematic-clip-status',
          metadata: { render_id: durableClaim.resolutionReference, amount: finalized.refunded,
            reason: 'provider_all_failed_refunded', why: 'too_few', released: true, motores: trial.motores } })
        if (trial.falhaKling && !finalized.closed) {
          return NextResponse.json({ error: 'All AI clips failed, but the automatic refund is still being confirmed. Please retry.',
            pending: true, retry_after_ms: 6000 }, { status: 503 })
        }
        return finalized.closed
          ? NextResponse.json({ error: 'All AI clips failed. Your credits were refunded automatically.', clips, motivo }, { status: 502 })
          : NextResponse.json({ pending: true, clips, allDone: false, anyDone: false, done: 0, total: clips.length, failed: failedCount, retry_after_ms: 6000 })
      }
      if (trial.kind === 'fallback_empty') console.warn('[kling4-trial]', { generation_id: generationId, reason: 'fallback_no_accepted_scenes' })
      const billingReference = claim.resolutionReference
      const secondFree = claim.creditCost === 0 && claim.engine === 'second-free-0201'
      const paidPromo = paidMarker?.promo === true && claim.creditCost === 0 && claim.engine === 'kling4-promo-v1'
      const refunded = secondFree || paidPromo ? 0 : await refundRenderCredits(billingReference)
      let refundConfirmed = secondFree || paidPromo || refunded > 0
      if (!refundConfirmed) {
        const { data: debit } = await admin
          .from('credit_debits')
          .select('refunded_at')
          .eq('render_id', billingReference)
          .maybeSingle()
        refundConfirmed = typeof debit?.refunded_at === 'string' && debit.refunded_at.length > 0
      }
      if (!refundConfirmed) {
        return NextResponse.json(
          { error: 'All AI clips failed, but the automatic refund is still being confirmed. Please retry.' },
          { status: 503 },
        )
      }
      const released = await releaseCinematicClaim({
        db: admin,
        secret,
        userId: user.id,
        generationId,
        motivo,
        reason: 'provider_all_failed_refunded',
        reference: billingReference,
      })
      if (!released.ok) console.error('[cinematic-status] refunded claim release failed:', released.error)
      return NextResponse.json(
        { error: secondFree || paidPromo ? 'All AI clips failed. No credits were charged.' : 'All AI clips failed. Your credits were refunded automatically.', clips, motivo },
        { status: 502 },
      )
    }

    return NextResponse.json({
      clips,
      ...waitReceipt,
      ...(longo3112(durableClaim.response) && Array.isArray(durableClaim.response?.scene_retry_replacements) && { recuperandoLongo: true }),
      allDone,
      anyDone: clips.some((clip) => clip.status === 'done'),
      done: clips.filter((clip) => clip.status === 'done').length,
      total: clips.length,
      failed: failedCount,
      ...(!sameArray(requestedIds, durableClaim.falRequestIds) ? (!trocouUmClipe && durableClaim.response?.kling4_trial) || paidMarker
        ? { replacement: semDetalheDaQueda(durableClaim.response) } : { sceneRetryIds: durableClaim.falRequestIds } : {}),
    })
  } catch (error) {
    console.error('[cinematic-status] unexpected error:', error instanceof Error ? error.message : String(error))
    return NextResponse.json({ error: 'Status check failed.' }, { status: 500 })
  }
}
