import { cancelarReservaUmaVez3112, encerrarNoPrazo3112, prazoVidu3112 } from './cinematic/prazoVidu3112'
import { acompanharVidu3112 } from './cinematic/acompanharVidu3112'
import { RESERVA_VIDU_3112, ehVidu3112, type MarcaVidu } from './cinematic/reservaVidu3112'
import type { SupabaseClient } from '@supabase/supabase-js'
import { acertarTeto2912, usaTeto2912 } from './cinematic/motorCaiu2912'
import type { CinematicClaim } from '@/lib/cinematic/claim'
import { KLING4_T2V_MODEL, KLING4_I2V_MODEL, KLING4_REFERENCE_MODEL, KLING4_TRIAL_TIMEOUT_MS, pollKling4TrialVideo } from '@/lib/kling4Trial'
import { comMotivoDaRecusa2812, textoRecusado3112 } from '@/lib/cinematic/recusaDoMotor2812'
import { consultarReserva3112 } from './cinematic/envioVidu3112'
import { kling4TrialEngineFromClaim, kling4TrialVideoUrlFromClaim } from '@/lib/kling4TrialClaim'
import { ensureKling4TrialFallback } from '@/lib/kling4TrialFallback'
import { K4_ESPERA_QUEM_RODA_1911, decisaoNoPrazoDoKling4 } from '@/lib/kling4TrialReserva1911' // KINEO-RESERVA-GRATIS-1911 (c)
import { avancarGemini2511, filmeNoGemini2511, type DepsDoGemini } from '@/lib/cinematic/geminiNaEsteiraAsync2511' // KINEO-GEMINI-NA-ESTEIRA-2511

export const KLING4_TRIAL_FALLBACK_AFTER_MS = KLING4_TRIAL_TIMEOUT_MS
type Identity = { db: SupabaseClient; secret: string; userId: string; generationId: string; claim: CinematicClaim }
type PollResult = import('@/lib/kling4Trial').Kling4TrialPoll & { motivo?: 'conteudo'; vivo?: boolean }
export type Kling4TrialAdvance = {
  kind: 'ordinary' | 'pending' | 'kling_done' | 'fallback_empty' | 'fala_perdida' // KINEO-DIALOGO-VIRA-FALA-2412
  claim: CinematicClaim
  url?: string
  motivo?: 'conteudo'
  falhaKling?: { requestId: string; model: string }
  motores?: Array<{ motor: string; erro: string }>
}

/** Call only with a verified owner claim. A former Kling ID authorizes only its signed fallback generation. */
export function kling4TrialPollIdsMatch(ids: readonly (string | null)[], claim: CinematicClaim): boolean {
  if (ids.length === claim.falRequestIds.length && ids.every((id, i) => id === claim.falRequestIds[i])) return true
  { const m = claim.response?.kling4_trial as Record<string, unknown> | undefined // KINEO-GEMINI-NA-ESTEIRA-2511: depois da queda, o id antigo do Gemini ainda acha o filme (o navegador recebe o claim novo em `replacement`)
    const vidu = m?.vidu_3112 as MarcaVidu | undefined
    if (vidu?.id && ids.length === 1 && ids[0] === vidu.id && kling4TrialEngineFromClaim(claim.response)) return true
    const motor = m?.motor_2912 as { primeiro?: string; anteriores?: string[] } | undefined
    const primeiro = motor?.primeiro
    if (primeiro && ids.length === 1 && ids[0] === primeiro && kling4TrialEngineFromClaim(claim.response)) return true
    // A fala pode ser reenviada mais de uma vez por outra aba ou pelo robô: o pedido do meio também acha o filme.
    if (ids.length === 1 && ids[0] && Array.isArray(motor?.anteriores) && motor.anteriores.includes(ids[0]) && kling4TrialEngineFromClaim(claim.response)) return true
    if (m && m.reserva_de === 'gemini_omni_flash' && typeof m.gemini_request_id === 'string' && m.gemini_request_id.length > 0 && ids.length === 1 && ids[0] === m.gemini_request_id &&
        kling4TrialEngineFromClaim(claim.response) !== null) return true }
  if (kling4TrialEngineFromClaim(claim.response) !== 'seedance15_fallback') return false
  const marker = claim.response!.kling4_trial as Record<string, unknown>
  return marker.fallback_finalized === true && ids.length === 1 && typeof marker.original_request_id === 'string' &&
    marker.original_request_id.length > 0 && ids[0] === marker.original_request_id
}

/** Shared by the browser poller and orphan rescue. Never submits or resubmits Kling. */
export async function advanceKling4TrialStatus(
  args: Identity & { now?: number },
  deps: {
    poll?: (requestId: string) => Promise<PollResult>
    fallback?: typeof ensureKling4TrialFallback
    /** KINEO-RESERVA-GRATIS-1911 (c) — só para o guardião: força o interruptor K4_ESPERA_QUEM_RODA_1911. */
    esperaQuemRoda?: boolean
    gemini?: DepsDoGemini // KINEO-GEMINI-NA-ESTEIRA-2511 — só para o guardião
  } = {},
): Promise<Kling4TrialAdvance> {
  const engine = kling4TrialEngineFromClaim(args.claim.response)
  const storedMarker = args.claim.response?.kling4_trial as Record<string, unknown> | undefined
  if (engine === 'seedance15_fallback' && storedMarker?.fallback_finalized === true) {
    // Retry event persistence after a successful fallback CAS; never buy scenes again.
    let current = args.claim
    try {
      const saved = await (deps.fallback ?? ensureKling4TrialFallback)({ ...args,
        reason: storedMarker.fallback_reason === 'timeout' ? 'timeout' : 'provider_failed' })
      if (saved.ok) current = saved.claim
    } catch { /* The signed frozen fallback is already authoritative. */ }
    return { kind: current.falRequestIds.some(Boolean) ? 'ordinary' : 'fallback_empty', claim: current }
  }
  if (storedMarker?.motor_0201 && engine === 'kling4') return (await import('./cinematic/filaMotor0201')).avancar0201(args)
  if (engine !== 'kling4') return { kind: 'ordinary', claim: args.claim }
  const vidu = storedMarker?.vidu_3112 as MarcaVidu | undefined
  if (vidu && !filmeNoGemini2511(args.claim) && (args.now ?? Date.now()) >= prazoVidu3112(args.claim.response)) return encerrarNoPrazo3112(args)
  if (vidu && filmeNoGemini2511(args.claim) && (storedMarker?.motor_2912 as { semKling?: string })?.semKling)
    return avancarGemini2511(args, { fallback: deps.fallback, ...(deps.gemini ?? {}) })
  if (vidu && (ehVidu3112(args.claim.falModels[0]) ||
      !args.claim.authorizedCompletedUrls[0] && !vidu.kling && vidu.fim && vidu.fim !== 'cancelado')) return acompanharVidu3112(args, vidu)
  if (filmeNoGemini2511(args.claim)) return avancarGemini2511(args, { fallback: deps.fallback, ...(deps.gemini ?? {}) }) // KINEO-GEMINI-NA-ESTEIRA-2511: o Gemini; a queda leva ao Kling 4 e daí à lógica abaixo
  const claim = args.claim
  if (claim.falRequestIds.length !== 1 || !claim.falRequestIds[0] ||
      ![KLING4_T2V_MODEL, KLING4_I2V_MODEL, KLING4_REFERENCE_MODEL].includes(claim.falModels[0])) return { kind: 'pending', claim }
  const requestId = claim.falRequestIds[0]
  // Old synchronous births already proved their result and must remain deliverable.
  const completed = claim.authorizedCompletedUrls[0] || kling4TrialVideoUrlFromClaim(claim.response)
  if (completed) return { kind: 'kling_done', claim, url: completed }
  const marker = claim.response!.kling4_trial as Record<string, unknown>
  const pronto = async (url: string): Promise<Kling4TrialAdvance> => {
    if (!vidu && marker.reserva_de === 'gemini_omni_flash' && usaTeto2912(marker)) await acertarTeto2912(args, 'kling4')
    return { kind: 'kling_done', claim, url }
  }
  const submittedAt = typeof marker.submitted_at === 'string' ? Date.parse(marker.submitted_at) : NaN
  if (marker.original_request_id !== requestId || !Number.isFinite(submittedAt)) return { kind: 'pending', claim }
  const now = args.now ?? Date.now()
  const consultar = deps.poll ?? (vidu
    ? (id: string) => consultarReserva3112(id, now - submittedAt, false, true)
    : (id: string) => comMotivoDaRecusa2812(f => pollKling4TrialVideo(id, { apiKey: process.env.FAL_KEY ?? '', fetchImpl: f })))
  let motivo: 'conteudo' | undefined
  let reason: 'provider_failed' | 'timeout' | null = storedMarker?.fallback_started === true
    ? storedMarker.fallback_reason === 'timeout' ? 'timeout' : 'provider_failed'
    : now - submittedAt >= KLING4_TRIAL_FALLBACK_AFTER_MS ? 'timeout' : null
  // KINEO-RESERVA-GRATIS-1911 (c) — no prazo, UMA consulta de status grátis antes de comprar a reserva: pronto = entrega o Kling 4; falhou = reserva
  // por falha; ainda rodando = espera até K4_ESPERA_EXTRA_MS a mais; na fila, sem resposta ou além disso = reserva por tempo, como antes.
  if (reason === 'timeout' && storedMarker?.fallback_started !== true && (deps.esperaQuemRoda ?? K4_ESPERA_QUEM_RODA_1911)) {
    let noPrazo: PollResult | null = null
    try { noPrazo = await consultar(requestId) } catch { noPrazo = null }
    const decisao = noPrazo ? decisaoNoPrazoDoKling4({ status: noPrazo.status, temUrl: typeof noPrazo.url === 'string' && noPrazo.url.startsWith('https://'), idadeMs: now - submittedAt, prazoMs: KLING4_TRIAL_FALLBACK_AFTER_MS }) : 'timeout'
    if (decisao === 'kling_done' && noPrazo?.url) return pronto(noPrazo.url)
    if (decisao === 'esperar') return { kind: 'pending', claim }
    if (vidu && decisao === 'timeout' && (!noPrazo?.vivo ||
        !await cancelarReservaUmaVez3112(args, requestId, false).catch(() => false))) return { kind: 'pending', claim }
    if (vidu && decisao === 'timeout') reason = 'provider_failed'
    if (decisao === 'provider_failed') { reason = 'provider_failed'; motivo = noPrazo?.motivo }
  }
  if (!reason) {
    let result: PollResult
    try { result = await consultar(requestId) }
    catch { return { kind: 'pending', claim } }
    if (result.status === 'done' && typeof result.url === 'string' && result.url.startsWith('https://')) {
      return pronto(result.url)
    }
    if (result.status !== 'failed') return { kind: 'pending', claim }
    reason = 'provider_failed'
    motivo = result.motivo
  }
  let fallback: Awaited<ReturnType<typeof ensureKling4TrialFallback>>
  try { fallback = await (deps.fallback ?? ensureKling4TrialFallback)({ ...args, reason }) }
  catch { return { kind: 'pending', claim } }
  if (!fallback.ok || fallback.pending) return { kind: 'pending', claim: fallback.claim }
  if (fallback.noAccepted && !fallback.claim.authorizedCompletedUrls.some(Boolean)) {
    const atual = fallback.claim
    if (kling4TrialEngineFromClaim(atual.response) !== 'kling4') return { kind: 'fallback_empty', claim: atual }
    // Sem outro reserva, só a consulta desta rodada prova o fim do pedido.
    // A releitura do fallback pode ter encontrado o recibo de outro motor.
    if (reason !== 'provider_failed' || storedMarker?.fallback_started === true || fallback.ambiguous ||
        atual.falRequestIds.length !== 1 || atual.falRequestIds[0] !== requestId || atual.falModels[0] !== claim.falModels[0] ||
        kling4TrialVideoUrlFromClaim(atual.response)) return { kind: 'pending', claim: atual }
    // Sem verba para a corrida, o ID já é do Kling. A queda do Omni continua sendo do fornecedor.
    const queda = marker.gemini_queda as { motivo?: string; erro?: string } | undefined
    const veioDoOmni = marker.reserva_de === 'gemini_omni_flash'
    // Sem Omni e sem Vidu no pedido, o Kling foi o único motor: a recusa dele continua explicando o filme.
    const motivoPublico = RESERVA_VIDU_3112 === 'off' || !veioDoOmni && !vidu ? motivo :
      textoRecusado3112(queda, !!motivo || !!vidu?.recusaVidu) ? 'conteudo' : undefined
    if (vidu?.kling) {
      const motores = []
      if (vidu.omni) motores.push({ motor: 'omni', erro: /^http_\d{3}\b/.exec(queda?.erro ?? '')?.[0] ?? 'falhou' })
      if (vidu.vidu || vidu.motivo === 'recusado') motores.push({ motor: 'vidu_q4', erro: vidu.recusaVidu ? 'content_policy_violation' : vidu.motivo ?? 'falhou' })
      motores.push({ motor: 'kling4', erro: motivo ? 'content_policy_violation' : 'falhou' })
      return { kind: 'fallback_empty', claim: atual, falhaKling: { requestId, model: claim.falModels[0] },
        motores, ...(motivoPublico && { motivo: motivoPublico }) }
    }
    if (veioDoOmni && (queda?.motivo === 'api_fora' || RESERVA_VIDU_3112 !== 'off' && queda?.motivo === 'prazo')) {
      return { kind: 'fallback_empty', claim: atual, falhaKling: { requestId, model: claim.falModels[0] },
        motores: [{ motor: 'omni', erro: /^http_5\d\d\b/.exec(queda?.erro ?? '')?.[0] ?? queda?.motivo ?? 'api_fora' },
          { motor: 'kling4', erro: motivo ? 'content_policy_violation' : 'falhou' }] }
    }
    return { kind: 'fallback_empty', claim: atual, falhaKling: { requestId, model: claim.falModels[0] }, ...(motivoPublico ? { motivo: motivoPublico } : {}) }
  }
  // A simultaneous completed-URL authorization can win the fallback CAS.
  if (kling4TrialEngineFromClaim(fallback.claim.response) === 'kling4') {
    const url = fallback.claim.authorizedCompletedUrls[0] || kling4TrialVideoUrlFromClaim(fallback.claim.response)
    return url ? { kind: 'kling_done', claim: fallback.claim, url } : { kind: 'pending', claim: fallback.claim }
  }
  return { kind: 'ordinary', claim: fallback.claim }
}
