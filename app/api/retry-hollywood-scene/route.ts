import { reporMapa0201 } from '@/lib/mapaPrivado0201'
import { noDespacho3112, vincularFila3112 } from '@/lib/cinematic/aviso3112'
import { longo3112 } from '@/lib/cinematic/longoNaoCai3112'
import { accountSuspended, confirmedSuspension, suspendedError } from '@/lib/safety/accountSuspension'
// One failed scene, under the SAME unique compose mutex as the final render.
// Provider ambiguity retains ownership: no blind re-POST or automatic refund.
// KINEO-CENA-CLASSICA-2026-09-28 — EXCEÇÃO na família clássica (Seedance 1.5, Kling 2.5, Veo 3.1): a cena perdida é
// sobrevivível, então a ambiguidade SOLTA o mutex e o filme segue com as cenas prontas (ver o bloco da família clássica).
import { retiredVideoModel } from '@/lib/cinematic/newFilmPolicy'
import { looksLikeModelRefusal, registrarRecusaDoModelo } from '@/lib/modelRefusal' // KINEO-RECUSA-IA-2011 — a recusa do modelo nunca vira prompt de vídeo
import { createHash } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { FalQueueSubmitError, submitFalQueueOnce } from '@/lib/falQueue'
import { alertFalExhausted, looksExhausted } from '@/lib/falAlert' // KINEO-FAL-SALDO-ALERTA-2026-09-28
import { writeServerEvent } from '@/lib/serverEvents' // KINEO-CENA-PRESA-2026-09-22
import { HOLLYWOOD_SCENE_RETRIED_EVENT } from '@/lib/stuckScene' // KINEO-CENA-PRESA-2026-09-22
import { cinematicJobsAreTerminal, loadVerifiedCinematicClaim, retargetCinematicRequestId, validCinematicGenerationId, type CinematicClaim } from '@/lib/cinematic/claim'
import { kling4TrialReplacement } from '@/lib/kling4TrialClaim'
import { acquireSceneRetryMutex, markSceneRetryHold, readVerifiedSceneRetryHold, releaseSceneRetryMutex } from '@/lib/cinematic/sceneRetry'
import { HOLLYWOOD_MODELS, KLING3_I2V_MODEL, H3_MODELS, H3_I2V_MODEL, H3_RESOLUTION, OMNI_I2V_MODEL, S25_I2V_MODEL, S25_T2V_MODEL, S25_RESOLUTION } from '@/lib/hollywood/router'
import { H3MAX_MODELS, H3MAX_I2V_MODEL, H3MAX_RESOLUTION, H3_PROMPT_EXPANSION } from '@/lib/hollywood/router' // KINEO-H3MAX-2026-10-13
import { openai } from '@/lib/openai'
import { normalizeAspect } from '@/lib/aspect' // LOTE2-RESGATE-FIEL-2026-09-23
import { filmeEmBlocos2612, pedidoDoBloco2612 } from '@/lib/cinematic/blocoPerdido2612' // KINEO-BLOCO-PERDIDO-2612
import { BLOCO_GEMINI_2612, CLASSIC, CLASSIC_I2V } from '@/lib/classicSceneRetry' // KINEO-CENA-CLASSICA-2026-09-28
import { reserveSceneRetryBudget, sceneRetryBudgetOpen } from '@/lib/sceneRetryBudget' // KINEO-RETRY-BUDGET-3010
import { reservaTardiaDaPorta0212 } from '@/lib/cinematic/filme15sSemH30212' // KINEO-FILME-15S-SEM-H3-0212 etapa 2 — a reserva H3 tardia da porta tem o reenvio de cena do H3 direto
import { slotNuloDaPortaBarrado0212 } from '@/lib/cinematic/filme15sSemH30212' // KINEO-FILME-15S-SEM-H3-0212 etapa 3

// KINEO-CENA-CLASSICA-2026-09-28 — teto EXPLÍCITO de 60 s (antes a rota herdava o padrão da plataforma). O marcador
// 'submitting' do mutex vale 120 s no compose, no /api/compose/active e aqui: com a OpenAI a 20 s sem retentativa e o POST
// clássico a 25 s, a rota sempre termina (e solta ou anota o mutex) muito antes; 'submitting' com mais de 120 s = lambda morta.
export const maxDuration = 60
const SANITIZE_TIMEOUT_MS = 20_000

async function softenPromptForModeration(prompt: string): Promise<string> {
  try {
    // KINEO-CENA-CLASSICA-2026-09-28 — prazo próprio e maxRetries 0: o padrão do cliente (20 s × 2 tentativas) somava 40 s
    // antes do POST dentro da janela do mutex. Estourou → catch → o prompt assinado segue sem reescrita (como em qualquer erro).
    const r = await openai.chat.completions.create({
      model: 'gpt-4o-mini', temperature: 0.3, max_tokens: 900,
      messages: [
        { role: 'system', content: 'A video-generation provider rejected the following SCENE PROMPT for content-policy reasons. Rewrite it so it passes moderation while staying AS CLOSE AS POSSIBLE to the original scene. Rules: keep the same subject, setting, era, mood, camera directions and cinematography lines VERBATIM where they are not the problem. Soften or replace only what typically trips moderation: graphic violence/injury (imply aftermath instead), weapons pointed at people (holstered/lowered), gore/blood (remove), destruction of people (make it property/landscape), real people/brands (make generic), anything sexual (remove). Never add new story elements. Output ONLY the rewritten prompt, no explanation.' },
        { role: 'user', content: prompt },
      ],
    }, { timeout: SANITIZE_TIMEOUT_MS, maxRetries: 0 })
    const out = (r.choices[0]?.message?.content ?? '').trim()
    if (out.length >= 20 && looksLikeModelRefusal(out)) registrarRecusaDoModelo(writeServerEvent, { guarda: 'retentar_cena', rota: '/api/retry-hollywood-scene', texto: out, refunded: null, userId: null }) // KINEO-RECUSA-IA-2011 VOLTA 4
    return out.length >= 20 && out.length <= Math.min(prompt.length * 1.5, 6000) && !looksLikeModelRefusal(out) ? out : prompt // KINEO-RECUSA-IA-2011 — a recusa do reescritor nunca vai ao motor: segue o prompt assinado, como em qualquer erro
  } catch { return prompt }
}

const H3_SET = new Set<string>([...Object.values(H3_MODELS), H3_I2V_MODEL])
const H3MAX_SET = new Set<string>([...Object.values(H3MAX_MODELS), H3MAX_I2V_MODEL]) // KINEO-H3MAX-2026-10-13 — a cena falhada do H3 Max também ganha a retomada
// ═══ KINEO-CENA-CLASSICA-2026-09-28 — a retomada de cena passa a valer para os motores CLÁSSICOS ═══
// Casos: 3ab8128c (conta externa vinda do TAAFT, Seedance 60 s, 16/09) — 7/7 cenas aceitas, 6 prontas, a 7ª nunca voltou;
// o filme morreu no prazo de 50 min e os 25 cr voltaram por estorno. d6e8e8b3 (fundador, Seedance 60 s, 15/09) saiu com 6
// de 7 cenas, cobrado inteiro, sem nenhuma retentativa. Em 14 dias, claims clássicos com cena perdida: Seedance 5 de 49,
// Veo 1 de 6, Kling 2.5 0 de 5. Causa: esta rota só conhecia Kling 3/H3/Omni/S25 (modelo clássico = 400) e o claim
// clássico não guardava o que foi ao fal (âncora ligada por padrão: as 6 primeiras cenas vão em i2v com still próprio, e o
// retarget proíbe trocar o modelo do slot). Agora: os 6 ids clássicos (CLASSIC/CLASSIC_I2V de lib/classicSceneRetry.ts —
// ESPELHO de app/api/cinematic-clip-status/route.ts, mexeu lá, mexe na lib) — e, para eles, a cena refeita é o PAYLOAD ASSINADO
// que o fal aceitou (response.scene_fal_inputs[i], gravado pela rota de geração): mesmo seed, negative_prompt, still,
// duração e quadro; só o prompt troca, e só na 2ª rodada (sanitize), suavizado. Inerte até a rota de geração gravar
// scene_fal_inputs (commit [TRAVA 8.2]): sem o campo, signedClassic devolve null e a resposta é o 409 de hoje.
const ALLOWED = new Set<string>([...Object.values(HOLLYWOOD_MODELS), KLING3_I2V_MODEL, ...H3_SET, ...H3MAX_SET /* KINEO-H3MAX-2026-10-13 */, OMNI_I2V_MODEL, S25_I2V_MODEL, S25_T2V_MODEL]) // KINEO-S25-STATUS-2026-09-15: a retomada também conhece o Seedance 2.5
for (const model of BLOCO_GEMINI_2612) ALLOWED.add(model) // KINEO-BLOCO-PERDIDO-2612 — só o filme em blocos passa, conferido no claim assinado
for (const model of CLASSIC) ALLOWED.add(model) // KINEO-CENA-CLASSICA-2026-09-28: e os 6 clássicos
type Slot = { index: number; oldRequestId: string | null; model: string }

function retryableSlot(claim: CinematicClaim, slot: Slot): boolean {
  if (claim.status !== 'settled' || slot.index >= claim.falRequestIds.length ||
    claim.falRequestIds[slot.index] !== slot.oldRequestId || claim.falModels[slot.index] !== slot.model ||
    claim.authorizedCompletedUrls[slot.index]) return false
  // KINEO-RETRY-BUDGET-3010 — a whole terminal batch may be retried before refund.
  // No ready sibling permits ONLY real, terminal provider IDs, never an empty or ambiguous slot.
  if (!claim.authorizedCompletedUrls.some(Boolean) &&
      (!slot.oldRequestId || !cinematicJobsAreTerminal(claim))) return false
  // An ambiguous submit can ALSO leave a null id. Only the signed explicit
  // absence-of-uncertainty flag permits this slot; legacy absence is unknown.
  if (slot.oldRequestId === null) return claim.response?.submission_uncertain === false
  const failed = claim.response?.terminal_failed_jobs
  return Array.isArray(failed) && failed.some(job => job && typeof job === 'object' &&
    job.requestId === slot.oldRequestId && job.model === slot.model)
}

function signedScene(claim: CinematicClaim, slot: Slot) {
  const response = claim.response
  // KINEO-RETRY-BUDGET-3010 — newly recorded Hollywood inputs are replayed exactly,
  // including seed/duration/negative prompt. Missing legacy input uses the existing reconstruction.
  const inputs = response?.scene_fal_inputs
  const raw = Array.isArray(inputs) ? inputs[slot.index] : null
  if (raw !== null && raw !== undefined) {
    if (typeof raw !== 'object' || Array.isArray(raw)) return null
    const input = raw as Record<string, unknown>, prompt = input.prompt
    const requiresAnchor = [KLING3_I2V_MODEL, H3_I2V_MODEL, H3MAX_I2V_MODEL, OMNI_I2V_MODEL, S25_I2V_MODEL].includes(slot.model)
    if (typeof prompt !== 'string' || prompt.trim().length < 20 || prompt.length > 6000 ||
        (requiresAnchor ? typeof input.image_url !== 'string' || !input.image_url.startsWith('https://') : input.image_url !== undefined)) return null
    return { input, prompt, seconds: 0, anchor: requiresAnchor ? input.image_url as string : null, aspect: normalizeAspect(response?.aspect) }
  }
  const prompt = Array.isArray(response?.scene_prompts) ? response.scene_prompts[slot.index] : null
  const seconds = Array.isArray(response?.scene_seconds) ? response.scene_seconds[slot.index] : null
  const anchor = Array.isArray(response?.scene_anchor_urls) ? response.scene_anchor_urls[slot.index] : null
  if (typeof prompt !== 'string' || prompt.trim().length < 20 || prompt.length > 6000 ||
    typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 3 || seconds > 15) return null
  const requiresAnchor = [KLING3_I2V_MODEL, H3_I2V_MODEL, H3MAX_I2V_MODEL, OMNI_I2V_MODEL, S25_I2V_MODEL].includes(slot.model) // KINEO-H3MAX-2026-10-13
  if (requiresAnchor && (typeof anchor !== 'string' || !anchor.startsWith('https://'))) return null
  // LOTE2-RESGATE-FIEL-2026-09-23 — o formato do filme vem do claim assinado; a cena refeita usa o MESMO que o render original.
  return { input: null, prompt: prompt.trim(), seconds: Math.round(seconds), anchor: requiresAnchor ? anchor as string : null, aspect: normalizeAspect(response?.aspect) }
}

// KINEO-CENA-CLASSICA-2026-09-28 — o payload clássico assinado, conferido antes de qualquer gasto: objeto, prompt de 20 a
// 6000 caracteres; i2v só com image_url https, t2v sem image_url (payload de outro modelo nunca é reenviado). O prompt volta
// EXATO (sem trim): a 1ª rodada reenvia byte a byte o que o fal já aceitou.
function signedClassic(claim: CinematicClaim, slot: Slot): { input: Record<string, unknown>; prompt: string } | null {
  if (BLOCO_GEMINI_2612.has(slot.model)) return pedidoDoBloco2612(claim.response, slot.index, slot.model) // KINEO-BLOCO-PERDIDO-2612 — a mesma conferência feita antes do primeiro reenvio
  const inputs = claim.response?.scene_fal_inputs
  const raw: unknown = Array.isArray(inputs) ? inputs[slot.index] : null
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const input = raw as Record<string, unknown>
  const prompt = input.prompt
  if (typeof prompt !== 'string' || prompt.trim().length < 20 || prompt.length > 6000) return null
  const image = input.image_url
  if (CLASSIC_I2V.has(slot.model) ? typeof image !== 'string' || !image.startsWith('https://') : image !== undefined) return null
  return { input, prompt }
}

// ═══ KINEO-CENA-CLASSICA-2026-09-28 (revisão adversarial) — família clássica: UM POST pago por cena falhada, e nunca prender ═══
// A revisão rodou o POST real num claim clássico assinado (1 de 2 cenas pronta) com a fal respondendo 503: 422
// scene_retry_unresolved e o mutex do compose preso em 'ambiguous' para sempre — compose 422 a cada tentativa, cron lendo
// "a pessoa compôs sozinha", refund-sweep lendo "ambíguo": filme perdido e 25 cr presos (lib/classicSceneRetry.ts tem o
// caso inteiro). Na clássica, então:
//  · antes de qualquer gasto (OpenAI ou fal), um registro de id DETERMINÍSTICO (usuário, geração, cena, request antigo): a
//    2ª chamada para a MESMA cena falhada colide no PK (409, sem gasto). É o que impede a 2ª rodada do cliente de pagar de
//    novo uma cena cujo 1º envio ficou ambíguo. Recusa EXPLÍCITA do fal (nenhum job existe) devolve o registro, e a 2ª
//    rodada, suavizada, continua valendo. Rodada que deu certo troca o request do slot, e o id seguinte é outro.
//  · desfecho ambíguo (408/5xx/transporte/resposta sem id/prazo de 25 s) ou retarget que falha: o registro FICA, o mutex é
//    solto (2 tentativas) e a resposta é 502 — a cena segue falhada no claim e o compose monta com as prontas, como a
//    origin/main fazia. Custo máximo: um job órfão na fal.
//  · se nem a 2ª liberação confirmar, a fase fica anotada e o compose desfaz o hold clássico (e o cron chega nele pelo compose).
const CLASSIC_ATTEMPT_EVENT = 'classic_scene_retry_attempt'
const CLASSIC_UNCONFIRMED_EVENT = 'classic_scene_retry_unconfirmed'
const CLASSIC_SUBMIT_DEADLINE_MS = 25_000
type RetryIdentity = Parameters<typeof releaseSceneRetryMutex>[0]

function classicAttemptId(args: RetryIdentity, slot: Slot): string {
  const hex = createHash('sha256').update(JSON.stringify(['kineo:classic-scene-retry:v1', args.userId, args.generationId, slot.index, slot.oldRequestId]))
    .digest('hex').slice(0, 32)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
}

async function claimClassicAttempt(args: RetryIdentity, slot: Slot, sanitize: boolean): Promise<'claimed' | 'used' | 'unavailable'> {
  try {
    const { error } = await args.db.from('events').insert({ id: classicAttemptId(args, slot), user_id: args.userId, name: CLASSIC_ATTEMPT_EVENT,
      path: '/api/retry-hollywood-scene', session_id: args.generationId,
      metadata: { scene_index: slot.index, old_request_id: slot.oldRequestId, model: slot.model, sanitize } })
    if (!error) return 'claimed'
    return (error as { code?: string }).code === '23505' ? 'used' : 'unavailable'
  } catch { return 'unavailable' }
}

// Só quando NENHUM job pode existir (recusa explícita do fal, ou saída antes do POST). Se falhar, a cena apenas não ganha
// outra rodada — fecha para o lado seguro.
async function returnClassicAttempt(args: RetryIdentity, slot: Slot): Promise<void> {
  try {
    await args.db.from('events').delete().eq('id', classicAttemptId(args, slot)).eq('user_id', args.userId)
      .eq('name', CLASSIC_ATTEMPT_EVENT).eq('session_id', args.generationId)
  } catch { /* registro fica: sem 2ª rodada para esta cena */ }
}

// submitFalQueueOnce não tem prazo; na clássica o POST ganha 25 s e, estourado, é AMBÍGUO (o job pode existir): nunca se
// repete, e o mutex é solto pelo catch. A promessa perdedora continua com handler (Promise.race), sem rejeição solta.
async function submitClassicWithDeadline(model: string, input: Record<string, unknown>, onPost: () => void): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new FalQueueSubmitError('Fal queue submit exceeded the scene retry deadline', { ambiguous: true })), CLASSIC_SUBMIT_DEADLINE_MS)
  })
  try { return await Promise.race([submitFalQueueOnce(model, input, onPost), deadline]) }
  finally { if (timer !== undefined) clearTimeout(timer) }
}

const ENQUADRAMENTO: Record<string, string> = { '9:16': 'Vertical 9:16', '16:9': 'Horizontal 16:9', '1:1': 'Square 1:1', '4:5': 'Vertical 4:5' } // LOTE2-RESGATE-FIEL-2026-09-23
function sceneInput(model: string, scene: NonNullable<ReturnType<typeof signedScene>>, prompt: string): Record<string, unknown> {
  if (model === OMNI_I2V_MODEL) return { image_url: scene.anchor, prompt, aspect_ratio: scene.aspect, duration: Math.max(3, Math.min(10, scene.seconds)) }
  // KINEO-S25-STATUS-2026-09-15 — mesmo schema do buildFalInput (route): duration STRING '4'..'30', 480p, sem áudio nativo.
  if (model === S25_I2V_MODEL) return { image_url: scene.anchor, prompt, duration: String(Math.max(4, Math.min(30, scene.seconds))), resolution: S25_RESOLUTION, generate_audio: false }
  if (model === S25_T2V_MODEL) return { prompt, duration: String(Math.max(4, Math.min(30, scene.seconds))), resolution: S25_RESOLUTION, aspect_ratio: scene.aspect, generate_audio: false }
  // H3 does not expose a generate_audio switch. Match its actual schema;
  // compose owns muting support audio when trusted narration is present.
  if (H3_SET.has(model)) return { ...(scene.anchor ? { image_url: scene.anchor } : { aspect_ratio: scene.aspect }),
    prompt, duration: Math.max(5, Math.min(15, scene.seconds)), resolution: H3_RESOLUTION }
  // KINEO-H3MAX-2026-10-13 — H3 Max: o mesmo payload do H3 (768P, duração inteira 5–15) e o prompt literal ('disabled'), como na geração.
  if (H3MAX_SET.has(model)) return { ...(scene.anchor ? { image_url: scene.anchor } : { aspect_ratio: scene.aspect }), // KINEO-H3MAX-2026-10-13
    prompt, duration: Math.max(5, Math.min(15, scene.seconds)), resolution: H3MAX_RESOLUTION, prompt_expansion_mode: H3_PROMPT_EXPANSION } // KINEO-H3MAX-2026-10-13
  if (model === KLING3_I2V_MODEL) return { image_url: scene.anchor, prompt, duration: String(scene.seconds), generate_audio: true }
  return {
    prompt: prompt.startsWith(ENQUADRAMENTO[scene.aspect]) ? prompt : `${ENQUADRAMENTO[scene.aspect]} composition, camera upright, horizon perfectly LEVEL and horizontal across the frame. ${prompt}`,
    duration: String(scene.seconds), aspect_ratio: scene.aspect, generate_audio: true, cfg_scale: 0.6,
    negative_prompt: 'cartoon, anime, illustration, 3d render, blur, distort, low quality, watermark, text, logo, caption, chinese text, foreign text, on-screen text, readable signs, subtitles, captions, phone screen with text, rotated frame, sideways composition, vertical horizon, tilted horizon, soft focus, out of focus',
  }
}
// KINEO-RETENTAR-CENA-1410 — modo serviço do cron finish-stranded-renders (aba fechada): Bearer CRON_SECRET + x-kineo-service-user,
// KINEO-RETENTAR-CENA-1410 — o mesmo par do compose. Fail-closed: sem CRON_SECRET o modo não existe; header errado cai no cookie.
// KINEO-RETENTAR-CENA-1410 — O segredo troca SÓ o cookie: claim HMAC, slot provado (terminal_failed_jobs), mutex e retarget seguem iguais.
function usuarioDeServico(req: NextRequest): string | null { // KINEO-RETENTAR-CENA-1410
  const segredo = process.env.CRON_SECRET // KINEO-RETENTAR-CENA-1410
  const id = (req.headers?.get?.('x-kineo-service-user') ?? '').trim() // KINEO-RETENTAR-CENA-1410
  return segredo && req.headers?.get?.('authorization') === `Bearer ${segredo}` && /^[0-9a-f-]{36}$/i.test(id) ? id : null // KINEO-RETENTAR-CENA-1410
} // KINEO-RETENTAR-CENA-1410

export async function POST(req: NextRequest) {
  const servico = usuarioDeServico(req) // KINEO-RETENTAR-CENA-1410
  const { data: { user } } = servico ? { data: { user: { id: servico } } } : await createClient().auth.getUser() // KINEO-RETENTAR-CENA-1410
  if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: Record<string, unknown>
  try { body = await req.json(); if (!body || typeof body !== 'object' || Array.isArray(body)) throw Error() }
  catch { return NextResponse.json({ error: 'Invalid body' }, { status: 400 }) }
  if (!validCinematicGenerationId(body.generationId) || !Number.isInteger(body.sceneIndex) || (body.sceneIndex as number) < 0 ||
    typeof body.model !== 'string' || !ALLOWED.has(body.model) || !Object.prototype.hasOwnProperty.call(body, 'oldRequestId') ||
    !(body.oldRequestId === null || (typeof body.oldRequestId === 'string' && body.oldRequestId.length > 0 && body.oldRequestId.length <= 512))) {
    return NextResponse.json({ error: 'A signed generation and exact scene slot are required.', retryable: false }, { status: 400 })
  }
  const adminUrl = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!adminUrl || !secret || !process.env.FAL_KEY) return NextResponse.json({ error: 'Retry unavailable', retryable: false }, { status: 503 })
  const args = { db: createAdminClient(adminUrl, secret, { auth: { autoRefreshToken: false, persistSession: false } }),
    secret, userId: user.id, generationId: body.generationId }
  if (servico) {
    if (await confirmedSuspension(args.db.auth.admin, servico)) return NextResponse.json(suspendedError, { status: 403 })
  }
  const slot: Slot = { index: body.sceneIndex as number, oldRequestId: body.oldRequestId as string | null, model: body.model }
  if (retiredVideoModel(slot.model)) return NextResponse.json({ error: 'Scene engine retired.', retryable: false }, { status: 410 })
  const support = () => NextResponse.json({ error: 'Scene retry requires confirmation. Do not start another attempt.',
    generationId: args.generationId, sceneRetryPending: true, supportPending: true, reason: 'scene_retry_unresolved',
    retryable: false, refunded: false, refundConfirmed: false, claimReleased: false }, { status: 422 })
  const refused = () => NextResponse.json({ error: 'This scene is not authorized for retry.', retryable: false }, { status: 409 })
  const existingHold = await readVerifiedSceneRetryHold(args)
  if (existingHold) {
    const elapsed = Date.now() - Date.parse(existingHold.startedAt)
    if (existingHold.phase !== 'submitting' || elapsed < 0 || elapsed >= 120_000) return support()
    return NextResponse.json({ pending: true, generationId: args.generationId, retryable: false }, { status: 409 })
  }
  let loaded
  try { loaded = await loadVerifiedCinematicClaim(args) }
  catch { return NextResponse.json({ error: 'Generation verification unavailable', retryable: false }, { status: 503 }) }
  if (!loaded.ok || !loaded.claim || !retryableSlot(loaded.claim, slot)) return refused()
  // The async trial coordinator already froze all three Seedance attempts. This route cannot spend on a fourth.
  if (kling4TrialReplacement(loaded.claim.response, args.generationId) && !reservaTardiaDaPorta0212(loaded.claim.response) /* KINEO-FILME-15S-SEM-H3-0212 etapa 2 */) return refused()
  if (slotNuloDaPortaBarrado0212(loaded.claim.response, slot.oldRequestId)) return refused() // KINEO-FILME-15S-SEM-H3-0212 etapa 3 — slot nulo da reserva da porta (ambíguo ou não) nunca é reenviado: a invariante de claim.ts
  // Paid Kling4 owns its once-only backup in the signed paid queue ledger.
  // Browser retries must never buy a second, unbudgeted inference request.
  if ((loaded.claim.response?.kling4_paid as { version?: unknown } | undefined)?.version === 'kling4_paid_2810') return refused()
  // KINEO-CENA-CLASSICA-2026-09-28 — motor clássico: o payload assinado; família hollywood: a cena assinada, como sempre.
  if (BLOCO_GEMINI_2612.has(slot.model) && !filmeEmBlocos2612(loaded.claim.response)) return refused() // KINEO-BLOCO-PERDIDO-2612
  if (!servico && longo3112(loaded.claim.response)) return refused() // só o servidor decide a espera e o motor
  const classic = CLASSIC.has(slot.model) || BLOCO_GEMINI_2612.has(slot.model)
  // KINEO-RETENTAR-CENA-1410 — em modo serviço a família hollywood segue a regra da clássica na DÚVIDA: registro antes do gasto,
  // KINEO-RETENTAR-CENA-1410 — POST com prazo de 25 s e, ambíguo, o mutex é SOLTO (o filme vai com as prontas). Sem ninguém na aba
  // KINEO-RETENTAR-CENA-1410 — para confirmar, prender o filme esperando suporte seria pior que a cena perdida. Aba = comportamento de sempre.
  const soltaNaDuvida = classic || servico !== null // KINEO-RETENTAR-CENA-1410
  const signedNow = (claim: CinematicClaim) => classic ? signedClassic(claim, slot) : signedScene(claim, slot)
  const birth = loaded.claim, scene = classic ? null : signedScene(birth, slot), classicScene = classic ? signedClassic(birth, slot) : null
  if (!scene && !classicScene) return refused()
  if (!sceneRetryBudgetOpen(birth.startedAt, Date.now())) return NextResponse.json({ error: 'Scene retry time limit reached.', reason: 'scene_retry_expired', retryable: false }, { status: 409 }) // KINEO-RETRY-BUDGET-3010
  const signedAtBirth = JSON.stringify(signedNow(birth))
  const acquired = await acquireSceneRetryMutex({ ...args, quality: birth.quality, cost: birth.creditCost,
    sceneIndex: slot.index, oldRequestId: slot.oldRequestId, model: slot.model })
  if (acquired.kind !== 'acquired') {
    const hold = await readVerifiedSceneRetryHold(args)
    if (hold && (hold.phase !== 'submitting' || Date.now() - Date.parse(hold.startedAt) >= 120_000)) return support()
    return NextResponse.json({ error: 'Generation is already being processed or could not be locked.',
      pending: true, generationId: args.generationId, retryable: false }, { status: acquired.kind === 'collision' ? 409 : 503 })
  }
  const mutex = acquired.mutex
  let falPosted = false, accepted = false, acceptedRequestId: string | null = null, classicClaimed = false
  let retryBudgetSlot: number | null = null // KINEO-RETRY-BUDGET-3010
  const revalidate = async () => {
    const current = await loadVerifiedCinematicClaim(args)
    return current.ok && current.claim && retryableSlot(current.claim, slot) &&
      current.claim.quality === birth.quality && current.claim.creditCost === birth.creditCost &&
      current.claim.fingerprint === birth.fingerprint && JSON.stringify(signedNow(current.claim)) === signedAtBirth
  }
  // KINEO-CENA-CLASSICA-2026-09-28 — família clássica: SOLTAR o mutex, nunca prender (2 tentativas de liberação). Só se as
  // duas falharem a fase fica anotada — e esse hold clássico o compose desfaz sozinho (lib/classicSceneRetry.ts).
  const soltaClassica = async (resposta: () => NextResponse | Promise<NextResponse>, phase: 'ambiguous' | 'retarget_failed', requestId: string | null) => {
    if (await releaseSceneRetryMutex(args, mutex) || await releaseSceneRetryMutex(args, mutex)) return await resposta()
    await markSceneRetryHold(args, mutex, phase, requestId)
    return support()
  }
  const notSubmitted = () => NextResponse.json({ error: 'Scene retry was not submitted.', retryable: false }, { status: 502 })
  // O job PODE existir (ambíguo) ou existe sem retarget: a cena segue falhada no claim e o filme vai com as prontas. O
  // evento é o único rastro do job órfão (e mede quantas vezes isto acontece); ESPERADO antes da resposta.
  const unconfirmed = async (phase: 'ambiguous' | 'retarget_failed', requestId: string | null) => {
    await writeServerEvent({ name: CLASSIC_UNCONFIRMED_EVENT, userId: birth.userId, path: '/api/retry-hollywood-scene', sessionId: args.generationId, metadata: { scene_index: slot.index, old_request_id: slot.oldRequestId, new_request_id: requestId, model: slot.model, phase, sanitize: body.sanitize === true } })
    return NextResponse.json({ error: 'This scene could not be confirmed. The film continues with the scenes that are ready.',
      sceneSkipped: true, retryable: false }, { status: 502 })
  }
  try {
    // Close stale pre-lock reads before either paid service. Recheck after the
    // optional rewrite too: it yields long enough for a birth to change.
    if (!await revalidate()) return soltaNaDuvida ? await soltaClassica(refused, 'ambiguous', null) : await releaseSceneRetryMutex(args, mutex) ? refused() : support() // KINEO-RETENTAR-CENA-1410
    if (soltaNaDuvida) { // KINEO-RETENTAR-CENA-1410
      // KINEO-CENA-CLASSICA-2026-09-28 — o registro da tentativa nasce ANTES de qualquer gasto (OpenAI ou fal).
      const tentativa = await claimClassicAttempt(args, slot, body.sanitize === true)
      if (tentativa !== 'claimed') return await soltaClassica(tentativa === 'used' ? refused : notSubmitted, 'ambiguous', null)
      classicClaimed = true
    }
    // KINEO-RETRY-BUDGET-3010 — reserve BEFORE either paid service, independent of
    // oldRequestId and best-effort success analytics. Never return a consumed slot.
    const budget = await reserveSceneRetryBudget({ ...args, sceneIndex: slot.index, oldRequestId: slot.oldRequestId,
      model: slot.model, startedAt: birth.startedAt, now: Date.now() })
    if (budget.kind !== 'reserved') {
      if (classicClaimed) await returnClassicAttempt(args, slot)
      const reply = () => NextResponse.json({ error: 'Scene retry limit reached or unavailable.', reason: `scene_retry_${budget.kind}`, retryable: false }, { status: budget.kind === 'unavailable' ? 503 : 409 })
      return soltaNaDuvida ? await soltaClassica(reply, 'ambiguous', null) : await releaseSceneRetryMutex(args, mutex) ? reply() : support()
    }
    retryBudgetSlot = budget.slot
    const { prompt: sourcePrompt } = await reporMapa0201(user.id, { prompt: classicScene ? classicScene.prompt : scene!.prompt })
    const prompt = body.sanitize === true ? await softenPromptForModeration(sourcePrompt) : sourcePrompt
    if (!await revalidate()) {
      if (soltaNaDuvida) { await returnClassicAttempt(args, slot); return await soltaClassica(refused, 'ambiguous', null) } // KINEO-RETENTAR-CENA-1410
      return await releaseSceneRetryMutex(args, mutex) ? refused() : support()
    }
    const input = classicScene ? { ...classicScene.input, prompt } : scene!.input ? { ...scene!.input, prompt } : sceneInput(slot.model, scene!, prompt) // KINEO-RETRY-BUDGET-3010
    if (!sceneRetryBudgetOpen(birth.startedAt, Date.now())) { // KINEO-RETRY-BUDGET-3010 — rewriting must not cross the time cap
      if (classicClaimed) await returnClassicAttempt(args, slot)
      return await releaseSceneRetryMutex(args, mutex) ? refused() : support()
    }
    const enviar = () => soltaNaDuvida // KINEO-RETENTAR-CENA-1410
      ? submitClassicWithDeadline(slot.model, input, () => { falPosted = true })
      : submitFalQueueOnce(slot.model, input, () => { falPosted = true })
    // O cron e a consulta de cenas já trazem o contexto. O POST direto da aba também precisa dele.
    const email = 'email' in user && typeof user.email === 'string' ? user.email : undefined
    const requestId = servico ? await enviar() : await noDespacho3112(() => {
      vincularFila3112(args.userId, args.generationId, email)
      return enviar()
    })
    accepted = true
    acceptedRequestId = requestId
    const retargeted = await retargetCinematicRequestId({ ...args, index: slot.index, oldRequestId: slot.oldRequestId, newRequestId: requestId, model: slot.model })
    if (!retargeted.ok) {
      if (!soltaNaDuvida) { await markSceneRetryHold(args, mutex, 'retarget_failed', requestId); return support() } // KINEO-RETENTAR-CENA-1410
      // KINEO-CENA-CLASSICA-2026-09-28 — clássica: o retarget é idempotente (id novo já no claim = ok), então a 2ª chamada
      // confirma uma 1ª que gravou sem responder, ou grava agora. Falhou de novo: o claim segue com a cena falhada e o job
      // novo vira órfão — o filme não.
      const deNovo = await retargetCinematicRequestId({ ...args, index: slot.index, oldRequestId: slot.oldRequestId, newRequestId: requestId, model: slot.model })
      if (!deNovo.ok) return await soltaClassica(() => unconfirmed('retarget_failed', requestId), 'retarget_failed', requestId)
    }
    if (!await releaseSceneRetryMutex(args, mutex)) {
      // KINEO-CENA-CLASSICA-2026-09-28 — clássica: o claim JÁ aponta para o job novo. 2ª tentativa de soltar; se falhar, a
      // fase fica anotada e a resposta segue de SUCESSO — o cliente acompanha a cena nova e o compose desfaz o hold clássico.
      if (!soltaNaDuvida || !await releaseSceneRetryMutex(args, mutex)) { // KINEO-RETENTAR-CENA-1410
        await markSceneRetryHold(args, mutex, 'release_unconfirmed', requestId)
        if (!soltaNaDuvida) return support() // KINEO-RETENTAR-CENA-1410
      }
    }
    // KINEO-CENA-PRESA-2026-09-22 — carimbo da ressubmissão: o relógio da "cena presa" (/api/cinematic-clip-status)
    // reinicia aqui, senão a cena nova seria declarada presa no poll seguinte. ESPERADO (void antes do return morre na Vercel).
    await writeServerEvent({ name: HOLLYWOOD_SCENE_RETRIED_EVENT, userId: birth.userId, path: '/api/retry-hollywood-scene', sessionId: args.generationId, metadata: { scene_index: slot.index, old_request_id: slot.oldRequestId, new_request_id: requestId, model: slot.model, sanitize: body.sanitize === true, family: classic ? 'classic' : 'hollywood', retry_budget_slot: retryBudgetSlot } }) // KINEO-RETRY-BUDGET-3010
    return NextResponse.json({ requestId, model: slot.model })
  } catch (error) {
    // Generic exceptions after the POST, 408, 5xx, transport failures and a
    // successful response without an id never prove that the paid job is absent.
    const explicitRejection = !accepted && error instanceof FalQueueSubmitError && !error.ambiguous
    // KINEO-FAL-SALDO-ALERTA-2026-09-28 — a retentativa de cena recusada por saldo era mais um 502 mudo. Mesma classe
    // de sceneDisposition (403 de acesso NÃO é saldo); o alarme nunca lança e tem teto de 3 s.
    if (explicitRejection && looksExhausted(error as FalQueueSubmitError)) await alertFalExhausted({ source: 'retry_scene', engine: slot.model, userId: args.userId, generationId: args.generationId })
    if (soltaNaDuvida) { // KINEO-RETENTAR-CENA-1410
      // KINEO-CENA-CLASSICA-2026-09-28 — nenhum job (recusa explícita, ou saída antes do POST): o registro volta e a 2ª
      // rodada (suavizada) segue possível. Job possível (ambíguo) ou aceito sem retarget: o registro FICA — nenhum 2º POST
      // para esta cena falhada — e o mutex é solto; o filme segue com as cenas prontas.
      const semJob = !falPosted || explicitRejection
      if (semJob && classicClaimed) await returnClassicAttempt(args, slot)
      const phase = accepted ? 'retarget_failed' : 'ambiguous'
      return await soltaClassica(semJob ? notSubmitted : () => unconfirmed(phase, acceptedRequestId), phase, acceptedRequestId)
    }
    if (!falPosted || explicitRejection) {
      if (await releaseSceneRetryMutex(args, mutex)) return NextResponse.json({ error: 'Scene retry was not submitted.', retryable: false }, { status: 502 })
    }
    await markSceneRetryHold(args, mutex, accepted ? 'retarget_failed' : 'ambiguous', acceptedRequestId)
    return support()
  }
}
