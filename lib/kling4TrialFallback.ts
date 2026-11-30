import { randomUUID } from 'node:crypto'
import { entradaSemConviteDeLetreiro } from '@/lib/semConviteDeLetreiro' // KINEO-H3-LETREIRO-0611
import type { SupabaseClient } from '@supabase/supabase-js'
import { RESERVA_COM_IMAGEM_2011, RESERVA_COM_IMAGEM_EVENTO, aindaEsperaODono, ambienteDoNossoProjeto, horaDoBanco, reservaComImagemLigada, cenasSemImagem, desenharImagensDaReserva, estiloDoStillDaReserva } from '@/lib/cinematic/reservaComImagem2011' // KINEO-RESERVA-COM-IMAGEM-2011
import { writeServerEvent } from '@/lib/serverEvents' // KINEO-RESERVA-COM-IMAGEM-2011
import { gravarMotorRealDaReserva3011 } from '@/lib/kling4TrialBudget' // KINEO-MOTOR-REAL-DA-RESERVA-3011
import { gravarImagensDaReserva } from '@/lib/cinematic/claim' // KINEO-RESERVA-COM-IMAGEM-2011 [revisor 20/11] — a 2ª CAS (o dono grava as imagens)
import { RESERVA_H3_MODEL, RESERVA_SEEDANCE_MODEL, entradaDaReserva, loadVerifiedCinematicClaim, modeloDaReservaDoTeste, startKling4TrialFallback, switchKling4TrialToSeedanceFallback, type CinematicClaim } from '@/lib/cinematic/claim'

export const KLING4_TRIAL_FALLBACK_MODEL = RESERVA_SEEDANCE_MODEL // KINEO-SEEDANCE-SAI-1111 — H3 Max Turbo t2v; era 'fal-ai/bytedance/seedance/v1.5/pro/text-to-video'
export type Kling4FallbackInput = { prompt: string; duration: number; resolution: '720p'; aspect_ratio: '9:16'; generate_audio: false }
export type Kling4FallbackResult = { ok: boolean; claim: CinematicClaim; pending: boolean; ambiguous: boolean; noAccepted: boolean }
export class Kling4FallbackSubmitError extends Error {
  constructor(readonly ambiguous: boolean) { super('seedance_fallback_submit_failed') }
}

/** One raw POST, no SDK/retry wrapper. An uncertain receipt never authorizes another submission. */
export async function submitKling4TrialSeedanceFallback(input: Kling4FallbackInput): Promise<string> {
  const key = process.env.FAL_KEY
  if (!key) throw new Kling4FallbackSubmitError(false)
  let response: Response
  try {
    response = await fetch(`https://queue.fal.run/${KLING4_TRIAL_FALLBACK_MODEL}`, {
      method: 'POST', headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(entradaSemConviteDeLetreiro(KLING4_TRIAL_FALLBACK_MODEL, entradaDaReserva({ prompt: input.prompt, duration: input.duration }, KLING4_TRIAL_FALLBACK_MODEL))), // KINEO-SEEDANCE-SAI-1111 — o corpo do H3 Turbo t2v (o mesmo que o claim grava); era { ...input, duration: String(input.duration) }
      cache: 'no-store', signal: AbortSignal.timeout(10_000),
    })
  } catch { throw new Kling4FallbackSubmitError(true) }
  if (!response.ok) throw new Kling4FallbackSubmitError(response.status === 408 || response.status >= 500)
  try {
    const body = await response.json() as { request_id?: unknown }
    if (typeof body.request_id === 'string' && body.request_id.trim() && body.request_id.length <= 512) return body.request_id.trim()
  } catch { /* An accepted POST with an unreadable receipt is ambiguous. */ }
  throw new Kling4FallbackSubmitError(true)
}

/** KINEO-RESERVA-H3-0611 — a mesma disciplina do envio do Seedance: um POST só, sem repetição; recibo incerto nunca autoriza outro envio. */
export async function submitKling4TrialH3Fallback(input: Record<string, unknown>): Promise<string> {
  const key = process.env.FAL_KEY
  if (!key) throw new Kling4FallbackSubmitError(false)
  let response: Response
  try {
    response = await fetch(`https://queue.fal.run/${RESERVA_H3_MODEL}`, {
      method: 'POST', headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(entradaSemConviteDeLetreiro(RESERVA_H3_MODEL, input)), /* KINEO-H3-LETREIRO-0611 */ cache: 'no-store', signal: AbortSignal.timeout(10_000),
    })
  } catch { throw new Kling4FallbackSubmitError(true) }
  if (!response.ok) throw new Kling4FallbackSubmitError(response.status === 408 || response.status >= 500)
  try {
    const body = await response.json() as { request_id?: unknown }
    if (typeof body.request_id === 'string' && body.request_id.trim() && body.request_id.length <= 512) return body.request_id.trim()
  } catch { /* An accepted POST with an unreadable receipt is ambiguous. */ }
  throw new Kling4FallbackSubmitError(true)
}

/** Called only after a server poll proves failure or the signed eight-minute window has elapsed.
 * Fresh claims wait at most 60s after a worker dies; finalized unknown slots are abandoned, never retried.
 * With no accepted receipt, callers refund/release. Exact-once paid POST and guaranteed delivery cannot both
 * be provided when the process dies between the vendor accepting a POST and the receipt reaching our database. */
export async function ensureKling4TrialFallback(args: {
  db: SupabaseClient; secret: string; userId: string; generationId: string; claim: CinematicClaim
  reason: 'provider_failed' | 'timeout'
  submit?: (input: Kling4FallbackInput) => Promise<string>
  submitH3?: (input: Record<string, unknown>) => Promise<string> // KINEO-RESERVA-H3-0611
  /** KINEO-RESERVA-COM-IMAGEM-2011 — o desenho da imagem-chave 9:16 da cena sem imagem (o guardião injeta um falso; o padrão é o still da rota). */
  desenharImagem?: (prompt: string, indice: number) => Promise<string | null>
  /** KINEO-RESERVA-COM-IMAGEM-2011 — só para o guardião: força o interruptor, o relógio e a 2ª CAS. */
  reservaComImagem?: boolean
  agora?: () => number
  gravarImagens?: typeof gravarImagensDaReserva
  horaDoBanco?: (papel: 'dono' | 'espera') => Promise<number | null>
}): Promise<Kling4FallbackResult> {
  const pending = (claim = args.claim): Kling4FallbackResult => ({ ok: false, claim, pending: true, ambiguous: false, noAccepted: false })
  let loaded: Awaited<ReturnType<typeof loadVerifiedCinematicClaim>>
  try { loaded = await loadVerifiedCinematicClaim(args) } catch { return pending() }
  if (!loaded.ok || !loaded.claim) return pending()
  let claim = loaded.claim
  const marker = claim.response?.kling4_trial as Record<string, unknown> | undefined
  if (!marker || marker.version !== 'kling4_trial_2810' || !['kling4','seedance15_fallback'].includes(String(marker.engine_used)) ||
      claim.quality !== 'cinematic_ai' || claim.response?.duration !== 15 || claim.response.aspect !== '9:16') return pending(claim)
  if (marker.engine_used === 'seedance15_fallback' && marker.fallback_finalized === true) {
    // Repair the canonical event too if an earlier lambda died after its successful authority CAS.
    try { await args.db.rpc('transition_kling4_trial_fallback', { p_job_id: args.generationId, p_user_id: args.userId }) } catch { /* next poll can repair */ }
    try { await gravarMotorRealDaReserva3011(args.db, { jobId: args.generationId, userId: args.userId, modelo: Array.isArray(marker.fallback_scenes) ? modeloDaReservaDoTeste(marker.fallback_scenes as Parameters<typeof modeloDaReservaDoTeste>[0]) : null, motivo: marker.fallback_reason, klingId: marker.original_request_id }) } catch { /* KINEO-MOTOR-REAL-DA-RESERVA-3011 — melhor esforço */ }
    return { ok: true, claim, pending: false, ambiguous: marker.fallback_ambiguous === true, noAccepted: !claim.falRequestIds.some(Boolean) }
  }
  if (claim.authorizedCompletedUrls.some(Boolean)) return { ok: true, claim, pending: false, ambiguous: false, noAccepted: false }
  const original = marker.original_request_id
  let shots = marker.fallback_scenes as Array<{ prompt?: unknown; duration?: unknown; image_url?: unknown }> | undefined
  const fallback = marker.fallback_response as Record<string, unknown> | undefined
  if (typeof original !== 'string' || !original || claim.falRequestIds.length !== 1 || claim.falRequestIds[0] !== original ||
      !Array.isArray(shots) || shots.length !== 3 || !fallback || !Array.isArray(fallback.scenes) || fallback.scenes.length !== 3 ||
      shots.some(s => !s || typeof s.prompt !== 'string' || !s.prompt.trim() || ![6,7,8].includes(Number(s.duration)))) return pending(claim)
  // KINEO-RESERVA-COM-IMAGEM-2011 [revisor 20/11] — UM desenho por filme, sob concorrência: a CAS que começa a reserva também reserva o direito de desenhar
  // para UM dono (só se a reserva ainda não começou e falta imagem). Só o dono desenha (e paga); depois a 2ª CAS grava as imagens ou 'sem_imagem'. Quem
  // chega enquanto o dono desenha espera (pending, nenhum POST); dono sumido além do teto + folga = assume 'sem_imagem' sem desenhar. Como a reserva já
  // começou na 1ª CAS, o Kling que entregar durante o desenho não vale mais: nenhum desenho órfão. Desligado = a CAS de sempre, sem reserva de desenho.
  const ligadoImagem = args.reservaComImagem ?? reservaComImagemLigada(RESERVA_COM_IMAGEM_2011)
  const dono = randomUUID()
  const agora = args.agora ?? (() => Date.now())
  // [revisor 20/11, 2ª volta] a hora é a do BANCO (o relógio de cada servidor pode estar adiantado): sem ela, nenhuma reserva de desenho (o caminho de hoje)
  const hora = args.horaDoBanco ?? ((papel: 'dono' | 'espera') => horaDoBanco(args.db, { userId: args.userId, generationId: args.generationId, papel }))
  let reservaDoDesenho: { dono: string; desde: string } | null = null
  // [revisor 20/11, 3ª volta] só desenha se o ambiente grava no NOSSO projeto (noutro, o desenho seria pago e recusado pela lista positiva)
  if (ligadoImagem && ambienteDoNossoProjeto(process.env.NEXT_PUBLIC_SUPABASE_URL) && marker.fallback_started !== true && cenasSemImagem(shots).length > 0) {
    const t = await hora('dono')
    reservaDoDesenho = t === null ? null : { dono, desde: new Date(t).toISOString() }
  }
  try {
    const started = await startKling4TrialFallback({ ...args, originalRequestId: original, reason: args.reason, reservaDoDesenho })
    if (!started.ok) return pending(claim)
    claim = started.claim
  } catch { return pending(claim) }
  const rci = (claim.response?.kling4_trial as Record<string, unknown> | undefined)?.reserva_com_imagem as Record<string, unknown> | undefined
  if (rci?.estado === 'desenhando') {
    if (rci.dono === dono) {
      // o dono: desenha (paga), grava o gasto SEMPRE, e só então a 2ª CAS
      const desenhar = args.desenharImagem ?? (async (prompt: string) => { const { generateFastSceneStill, fastStillSeed } = await import('@/lib/fastAiScene'); return generateFastSceneStill({ prompt, seed: fastStillSeed(`${args.generationId}:${prompt}`), aspect: '9:16', look: estiloDoStillDaReserva(prompt) }) }) // import tardio: o fastAiScene puxa o SDK da fal só quando desenha
      const r = await desenharImagensDaReserva(shots, desenhar)
      let gravou: Awaited<ReturnType<typeof gravarImagensDaReserva>> | null = null
      try { gravou = await (args.gravarImagens ?? gravarImagensDaReserva)({ ...args, dono, imagens: r.relato.ok ? r.imagens : null, usd: r.relato.usd }) } catch { gravou = null }
      void writeServerEvent({ name: RESERVA_COM_IMAGEM_EVENTO, userId: args.userId, path: '/api/kling4-trial-fallback', sessionId: args.generationId, metadata: { generation_id: args.generationId, ...r.relato, gravadas: !!gravou?.ok && r.relato.ok, reason: args.reason } }).catch(() => false) // o gasto do desenho fica registrado mesmo se a CAS perder; só contagens, nunca URL nem texto
      if (!gravou?.ok) return pending(claim)
      claim = gravou.claim
    } else {
      // outro dono desenhando: espera; sumido além do teto + folga (na hora do BANCO) = assume sem imagem (sem desenhar de novo)
      const desde = typeof rci.desde === 'string' ? Date.parse(rci.desde) : NaN
      if (await aindaEsperaODono(desde, agora(), () => hora('espera'))) return pending(claim)
      let assumiu: Awaited<ReturnType<typeof gravarImagensDaReserva>> | null = null
      try { assumiu = await (args.gravarImagens ?? gravarImagensDaReserva)({ ...args, dono: String(rci.dono), imagens: null, usd: 0 }) } catch { assumiu = null }
      if (!assumiu?.ok) return pending(claim)
      claim = assumiu.claim
    }
  }
  // as cenas ASSINADAS depois das transições (com as imagens, se o dono as gravou): o modelo sai delas
  const assinadas = (claim.response?.kling4_trial as Record<string, unknown> | undefined)?.fallback_scenes
  if (Array.isArray(assinadas) && assinadas.length === 3) shots = assinadas as typeof shots
  if (!shots) return pending(claim)
  const submit = args.submit ?? submitKling4TrialSeedanceFallback
  const submitH3 = args.submitH3 ?? submitKling4TrialH3Fallback // KINEO-RESERVA-H3-0611
  const modeloDaReserva = modeloDaReservaDoTeste(shots) // KINEO-RESERVA-H3-0611 — decidido uma vez, para o filme inteiro
  await Promise.all(shots.map(async (shot, index) => {
    const identity = { p_job_id: args.generationId, p_user_id: args.userId, p_original_request_id: original }
    const token = randomUUID()
    try {
      const reserved = await args.db.rpc('claim_kling4_trial_fallback_scene', { ...identity, p_scene_index: index, p_claim_token: token })
      const row = Array.isArray(reserved.data) ? reserved.data[0] : reserved.data
      if (reserved.error || row?.code !== 'claimed') return
      let state: 'accepted' | 'rejected' | 'ambiguous' = 'ambiguous'
      let requestId: string | null = null
      try {
        const id = modeloDaReserva === RESERVA_H3_MODEL
          ? await submitH3(entradaDaReserva(shot, modeloDaReserva))
          : await submit({ prompt: String(shot.prompt), duration: Number(shot.duration), resolution: '720p', aspect_ratio: '9:16', generate_audio: false })
        if (typeof id !== 'string' || !id.trim() || id.length > 512) throw new Kling4FallbackSubmitError(true)
        requestId = id.trim(); state = 'accepted'
      } catch (error) { state = error instanceof Kling4FallbackSubmitError && !error.ambiguous ? 'rejected' : 'ambiguous' }
      // Persist each receipt immediately, before awaiting any sibling. Repeating this write is safe; repeating the POST is not.
      const result = { ...identity, p_scene_index: index, p_claim_token: token, p_state: state, p_request_id: requestId }
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const saved = await args.db.rpc('finish_kling4_trial_fallback_scene', result)
          if (!saved.error) break
        } catch { /* Retry only persistence of the SAME receipt. */ }
      }
    } catch { /* A fresh durable slot will expire to ambiguous; never reclaim or resubmit it. */ }
  }))
  try {
    const finalized = await args.db.rpc('finalize_kling4_trial_fallback', {
      p_job_id: args.generationId, p_user_id: args.userId, p_original_request_id: original,
    })
    const row = Array.isArray(finalized.data) ? finalized.data[0] : finalized.data
    if (finalized.error || row?.code !== 'finalized' || !Array.isArray(row.request_ids) || row.request_ids.length !== 3) return pending(claim)
    const changed = await switchKling4TrialToSeedanceFallback({ ...args, originalRequestId: original,
      requestIds: row.request_ids, ambiguous: row.ambiguous === true, reason: args.reason })
    if (!changed.ok) return pending(claim)
    await args.db.rpc('transition_kling4_trial_fallback', { p_job_id: args.generationId, p_user_id: args.userId })
    try { await gravarMotorRealDaReserva3011(args.db, { jobId: args.generationId, userId: args.userId, modelo: modeloDaReserva, motivo: args.reason, klingId: original }) } catch { /* KINEO-MOTOR-REAL-DA-RESERVA-3011 — o evento diz o motor real e a falha do Kling; melhor esforço */ }
    return { ok: true, claim: changed.claim, pending: false, ambiguous: row.ambiguous === true, noAccepted: !row.request_ids.some(Boolean) }
  } catch { return pending(claim) }
}
