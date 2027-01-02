// KINEO-FILME15-PERFEITO-2610: provider adapters and signed CAS persistence.
import { createHmac, timingSafeEqual } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { fal } from '@fal-ai/client'
import { cinematicValueHash, type CinematicClaim } from '@/lib/cinematic/claim'
import { cenasDoPortao2212, uuidFrom, filmSourceMetadata, FILM_SOURCE_EVENT } from '@/lib/freeRedo/core'
import { submitFalQueueOnce } from '@/lib/falQueue'
import { pollCreatomateRender, submitCreatomateRender } from '@/lib/compose'
import { scorePixel } from '@/lib/regua95/pixelScore'
import { fimDasCenas2812 } from '@/lib/free15Gate'
import { refundRenderCredits } from '@/lib/credits/refund'
import { sanitizarObjetos15 } from '@/lib/cinematic/objetosSemTexto15'
import { FREE15_GATE_EVENT, FREE15_GATE_FAILED_EVENT, FREE15_GATE_VERSION, advanceFree15Gate, type GateState, type GateMedia, type GateOutcome } from '@/lib/free15Gate'
import { cenaSemReferencia, referenciaDaCenaNoClaim } from '@/lib/cinematic/elencoTrava' // KINEO-ELENCO-TRAVA-0311 — a cena sem referência e a folha da cena, lidas do claim assinado
import { postarStillComFolha, lerStillComFolha } from '@/lib/cinematic/personagemAjusteServer' // KINEO-ELENCO-TRAVA-0311 — o MESMO edit, formato e moderação do still com folha da rota
import { comFotoNova2712, encurtarPrompt2212, PROMPT_MAX_CONSERTO_2212 } from '@/lib/freeRedo/kling4Scene' // KINEO-CONSERTO-GRATIS-2212 · SO-A-FOTO-QUE-VAI-2712
import { CLASSIC_I2V, KLING_I2V_MODEL, KLING_MODEL } from '@/lib/classicSceneRetry' // KINEO-ELENCO-TRAVA-0311
import { montagemFalada2511 } from '@/lib/cinematic/falaDosPersonagens2511' // KINEO-FALA-PARA-CLIENTE-2611 (3) — o filme falado não é reparado
import { kling4TrialEngineFromClaim } from '@/lib/kling4TrialClaim' // KINEO-GRATIS-REFAZ-CENA-0311 — o marcador do 1º filme grátis (nasce com 0 filmes e 0 débitos)
import { filmeGratisPermitido } from '@/lib/freeFilmPolicy' // KINEO-GRATIS-REFAZ-CENA-0311 — a lista de países do filme grátis (sem lista nova)
import { corrigirPrompt0311, TETO_PROMPT_STILL_0311, type RefazCena0311 } from '@/lib/free15RefazCena0311' // KINEO-GRATIS-REFAZ-CENA-0311
// [TRAVA 8.2 — fundador 03/11: "três sim" — refazer também a imagem da cena no 1º filme grátis] KINEO-GRATIS-REFAZ-IMAGEM-0311 — o still FLUX da cena sem folha (o corpo do gerador da rota)
import { entradaDoStillFlux0311, stillFluxPronto0311, FLUX_STILL_MODEL_0311 } from '@/lib/free15StillFlux0311'

type Context = { db: SupabaseClient; secret: string; userId: string; renderId: string }
const gateId = (a: Context) => uuidFrom(`kineo:free15-gate:v1:${a.userId}:${a.renderId}`)
// Sign the JSON transport value, not optional undefined properties discarded by JSONB.
const sign = (a: Context, state: GateState) => createHmac('sha256', a.secret).update(cinematicValueHash([a.userId, a.renderId, JSON.parse(JSON.stringify(state))])).digest('hex')
type SignedState = { state: GateState; authority: string }
function verified(a: Context, raw: unknown): SignedState | null {
  const m = raw as Partial<SignedState> | null
  if (!m?.state || m.state.version !== FREE15_GATE_VERSION || typeof m.authority !== 'string' || !/^[a-f0-9]{64}$/.test(m.authority)) return null
  return timingSafeEqual(Buffer.from(sign(a, m.state), 'hex'), Buffer.from(m.authority, 'hex')) ? m as SignedState : null
}

export async function storeFree15Gate(a: Context & { state: GateState }): Promise<boolean> {
  const { error } = await a.db.from('events').insert({ id: gateId(a), name: FREE15_GATE_EVENT, user_id: a.userId, path: '/api/compose', session_id: a.renderId, metadata: { state: a.state, authority: sign(a, a.state) } })
  if (!error) return true
  if (error.code !== '23505') return false
  const old = await a.db.from('events').select('metadata').eq('id', gateId(a)).eq('user_id', a.userId).eq('name', FREE15_GATE_EVENT).maybeSingle()
  return !old.error && verified(a, old.data?.metadata) !== null
}

/** KINEO-CONSERTO-GRATIS-2212 — at most this many repaired films per UTC day, all accounts together (US$ 0.35 or 0.70 each). */
export const CONSERTOS_POR_DIA_2212 = 10
export const CONSERTO_VAGA_EVENT_2212 = 'free15_scene_repair_slot'
/**
 * The day has ten numbered places and each one is a row with a fixed id, so the primary key decides who gets the last one.
 * Asking again for the same film returns its own place. Anything unread or refused by the database = no repair, nothing spent.
 */
export async function reservarConserto2212(a: Context, now = Date.now()): Promise<boolean> {
  const day = new Date(now).toISOString().slice(0, 10)
  const ids = Array.from({ length: CONSERTOS_POR_DIA_2212 }, (_, n) => uuidFrom(`kineo:free15-repair-slot:v1:${day}:${n}`))
  const taken = await a.db.from('events').select('id, session_id').in('id', ids)
  if (taken.error || !Array.isArray(taken.data)) return false
  if (taken.data.some(row => row.session_id === a.renderId)) return true
  const busy = new Set(taken.data.map(row => row.id))
  for (const id of ids) {
    if (busy.has(id)) continue
    const { error } = await a.db.from('events').insert({ id, name: CONSERTO_VAGA_EVENT_2212, user_id: a.userId, path: '/api/compose/status', session_id: a.renderId, metadata: { day } })
    if (!error) return true
    if (error.code !== '23505') return false
  }
  return false
}

async function pollScene(model: string, requestId: string) {
  const key = process.env.FAL_KEY
  if (!key) throw new Error('fal_unconfigured')
  fal.config({ credentials: key })
  const st = await fal.queue.status(model, { requestId }) as unknown as { status?: string; request_id?: string; error?: unknown }
  if (st.request_id !== requestId) return { status: 'pending' as const }
  if (st.status === 'FAILED' || st.status === 'COMPLETED' && st.error) return { status: 'failed' as const }
  if (st.status !== 'COMPLETED') return { status: 'pending' as const }
  const result = await fal.queue.result(model, { requestId })
  const data = ((result as { data?: unknown }).data ?? result) as { video?: { url?: string }; output?: { video?: { url?: string } } }
  const url = data.video?.url ?? data.output?.video?.url
  return url?.startsWith('https://') ? { status: 'done' as const, url } : { status: 'failed' as const }
}

/**
 * KINEO-GRATIS-REFAZ-CENA-0311 [TRAVA 8.2 — fundador 03/11: "As 2 sim" — refazer a cena reprovada no 1º filme grátis]
 * A conta é a do 1º filme grátis de país rico? (1) o claim assinado traz o marcador kling4_trial — a rota só o grava quando a conta
 * NÃO paga, foi admitida ao filme grátis (trial/cota/região, todos já filtrados pela lista PAISES_FILME_GRATIS) e tinha 0 filmes e
 * 0 débitos cinematic (kling4TrialEligible); (2) o país do pedido gravado no marcador está na lista (filmeGratisPermitido: país
 * desconhecido = vale a admissão que já liberou o filme); (3) agora, no portão (antes do histórico deste render), a conta continua
 * com 0 vídeos não falhos. Qualquer erro de leitura = false (nunca refaz no escuro).
 */
export async function primeiroFilmeGratis0311(a: { db: SupabaseClient; userId: string; renderId: string; claim: Pick<CinematicClaim, 'response'> }): Promise<boolean> {
  if (kling4TrialEngineFromClaim(a.claim.response) === null) return false
  const marcador = a.claim.response?.kling4_trial as { country?: unknown; porta_0212?: unknown } | undefined
  if (typeof marcador?.porta_0212 === 'string') return false // KINEO-FILME-15S-SEM-H3-0212 — o filme padrão de 15 s na esteira do grátis não é o 1º filme grátis
  if (!filmeGratisPermitido(typeof marcador?.country === 'string' ? marcador.country : null)) return false
  const { count, error } = await a.db.from('videos').select('id', { count: 'exact', head: true }).eq('user_id', a.userId).neq('status', 'failed').neq('render_id', a.renderId)
  return !error && count === 0
}

/**
 * KINEO-GRATIS-REFAZ-IMAGEM-0311 — o still FLUX da cena i2v SEM folha, em 2 tempos (o portão faz UMA ação de fornecedor por chamada):
 * aqui o POST único (o corpo de lib/hollywood/anchors generateAnchorImage, montado em entradaDoStillFlux0311) e, na chamada seguinte,
 * só a leitura. Cena com folha → null (o caminho da folha, KINEO-ELENCO-TRAVA-0311); t2v/Kling 4/sem chave → null (o clipe de sempre).
 */
export async function postarStillSemFolha0311(a: { claim: Pick<CinematicClaim, 'response'> }, scene: { index: number; model: string; input: Record<string, unknown> }, refaz0311: RefazCena0311): Promise<string | null> {
  if (referenciaDaCenaNoClaim(a.claim.response?.elenco_trava, scene.index)) return null
  const input = entradaDoStillFlux0311(scene, refaz0311, a.claim.response?.aspect)
  if (!input || !process.env.FAL_KEY) return null
  return submitFalQueueOnce(FLUX_STILL_MODEL_0311, input)
}
export async function lerStillSemFolha0311(requestId: string): Promise<{ status: 'pending' | 'done' | 'failed'; url?: string | null }> {
  const key = process.env.FAL_KEY
  if (!key) return { status: 'failed' }
  fal.config({ credentials: key })
  const st = await fal.queue.status(FLUX_STILL_MODEL_0311, { requestId }) as unknown as { status?: string; error?: unknown }
  if (st.status === 'FAILED' || st.status === 'COMPLETED' && st.error) return { status: 'failed' }
  if (st.status !== 'COMPLETED') return { status: 'pending' }
  return stillFluxPronto0311(await fal.queue.result(FLUX_STILL_MODEL_0311, { requestId }))
}

/** KINEO-GRATIS-REFAZ-CENA-0311 — a referência do still com a correção de época no prompt (sem relato: a referência de sempre). */
export const comCorrecaoNoStill0311 = (ref: { folhas: string[]; prompt: string } | null, refaz0311?: RefazCena0311) =>
  ref && refaz0311 ? { ...ref, prompt: corrigirPrompt0311(ref.prompt, refaz0311, TETO_PROMPT_STILL_0311) } : ref

/** KINEO-JUIZ-PERGUNTAS-0311 — o prompt completo de cada cena do claim assinado (Kling 4 grátis: o plano; clássico: o payload da fal). */
export function promptsDoClaim0311(response: unknown): string[] | null {
  const r = response && typeof response === 'object' ? response as Record<string, unknown> : null
  if (!r) return null
  const trial = r.kling4_trial && typeof r.kling4_trial === 'object' ? (r.kling4_trial as Record<string, unknown>).scene_plan : null
  const lista = Array.isArray(trial) && trial.length ? trial : Array.isArray(r.scene_fal_inputs) ? r.scene_fal_inputs : null
  if (!lista) return null
  const prompts = lista.map(x => x && typeof x === 'object' && typeof (x as Record<string, unknown>).prompt === 'string' ? (x as Record<string, unknown>).prompt as string : '')
  return prompts.some(Boolean) ? prompts : null
}

// Uma correção tem IDs próprios. Só o estado assinado da etapa corrente
// pode vincular um desses avisos ao render original.
export async function reciboDoConserto3112(a: Context, fal: boolean, pedido: string) {
  const { data, error } = await a.db.from('events').select('metadata').eq('id', gateId(a))
    .eq('user_id', a.userId).eq('name', FREE15_GATE_EVENT).maybeSingle()
  const estado = !error && verified(a, data?.metadata)?.state
  if (!estado) return false
  if (!fal) return estado.status === 'render' && estado.repairRenderId === pedido
  return (estado.status === 'scene' && estado.requestId === pedido) ||
    (estado.status === 'still' && estado.stillRequestId === pedido)
}

type ConsultaDoPortao = Context & { claim: CinematicClaim; media: GateMedia; onState?: (state: GateState) => void }
export async function runFree15Gate(a: ConsultaDoPortao & { email3112?: string | null }): Promise<GateOutcome> {
  if (!a.email3112) return consultarPortao(a)
  const { noDespacho3112, vincularFila3112, endereco3112 } = await import('@/lib/cinematic/aviso3112')
  return noDespacho3112(() => {
    vincularFila3112(a.userId, a.claim.generationId, a.email3112)
    return consultarPortao(a, endereco3112('creatomate', a.userId, a.claim.generationId, a.email3112))
  })
}

async function consultarPortao(a: ConsultaDoPortao, webhook?: string): Promise<GateOutcome> {
  let checked = false
  const outcome = await advanceFree15Gate({
    now: Date.now,
    falado: () => montagemFalada2511((a.claim.response?.kling4_trial ?? null) as Record<string, unknown> | null, a.claim.falModels?.[0]), // KINEO-FALA-PARA-CLIENTE-2611 (3)
    read: async () => {
      const { data, error } = await a.db.from('events').select('metadata').eq('id', gateId(a)).eq('user_id', a.userId).eq('name', FREE15_GATE_EVENT).maybeSingle()
      if (error) throw new Error('gate_read_unavailable')
      const old = verified(a, data?.metadata)
      if (data && !old) throw new Error('gate_signature_invalid')
      if (old) a.onState?.(old.state)
      return old?.state ?? null
    },
    move: async (previous, next) => {
      const { data, error } = await a.db.from('events').update({ metadata: { state: next, authority: sign(a, next) } })
        .eq('id', gateId(a)).eq('user_id', a.userId).eq('name', FREE15_GATE_EVENT).eq('metadata->>authority', sign(a, previous)).select('id').maybeSingle()
      const saved = !error && data?.id === gateId(a)
      if (saved) a.onState?.(next)
      return saved
    },
    judge: (media, state) => {
      checked = true
      const fim = fimDasCenas2812(state.source)
      return scorePixel(media.url, fim ?? media.durationSeconds, {
      product: 'filme', engine: a.claim.engine, asked: state.context?.asked ?? '',
      narration: state.context?.narration ?? '', language: state.context?.language ?? '',
      ...(Array.isArray(state.source.elements) && state.source.elements.some(raw => {
        const el = raw as Record<string, unknown> | null
        return el?.type === 'text' && Number(el.track) === 9 && el.text === 'usekineo.com/free'
      }) ? { expectedKineoWatermark: true } : {}),
      // KINEO-JUIZ-PERGUNTAS-0311 [TRAVA 8.2 — fundador 03/11: "vamos pegar todos esses defeitos que já são conhecidos e arrumar todos, universalizar"]
      // o prompt assinado de cada cena (época, sem gente, estilo) + as perguntas novas na MESMA chamada de visão. Um teto novo (época,
      // pessoa inventada, plano parado) cai em 'other_pixel_cap' do decideFree15Gate (falha honesta, sem refazer cena nova).
      ...(promptsDoClaim0311(a.claim.response) ? { promptByScene: promptsDoClaim0311(a.claim.response) as string[], perguntasHonestas: true } : {}), // sem as cenas assinadas: o contexto de sempre
      // KINEO-PORTAO-FREE15-2910 — causa do 'pixel_evidence_unverified' (22x desde 27/10): com 15 s o extrator de 8 quadros da fal
      // (nth-frame) estourava em vídeo mais pesado (Kling 4.0/1080p, ~20 s); caía na reserva de 3 quadros e o juiz não fechava as
      // 2 leituras (evidência 'incomplete', judged_frames 3/8, valid_readings 0/2, 22-32 s). Os completos levam 12-19 s. 25 s por etapa
      // (extração + juiz = no máximo 50 s) cabe no maxDuration 60 da rota de entrega.
      }, { timeoutMs: 25_000, fps: typeof state.source.frame_rate === 'number' ? state.source.frame_rate : undefined, exactFrameTimes: true, ...(fim ? { endCard: true } : {}) })
    },
    scenes: source => cenasDoPortao2212(a.claim, a.userId, source), // KINEO-CONSERTO-GRATIS-2212 — era: cenasDoFilme
    reserveRepair: async scene => !scene.interval || reservarConserto2212(a), // KINEO-CONSERTO-GRATIS-2212 — the trial film's shots; the older films keep their own rule
    submitScene: async (cena, imageUrl?: string) => { // KINEO-ELENCO-TRAVA-0311 — + o still refeito com a folha
      const scene = comFotoNova2712(cena, imageUrl) // SO-A-FOTO-QUE-VAI-2712
      // Preserve signed I2V reference, scene duration, resolution and voice-free input.
      const instruction = 'Repair this shot: keep the exact reference character and subject. No readable text, letters, signs or captions in the image. '
      const pedido = sanitizarObjetos15(String(scene.input.prompt), true)
      const kling = scene.model === KLING_I2V_MODEL || scene.model === KLING_MODEL
      const input = { ...scene.input, prompt: instruction + (kling ? encurtarPrompt2212(pedido, PROMPT_MAX_CONSERTO_2212 - instruction.length) : pedido.slice(0, 6000 - instruction.length)), ...(imageUrl && CLASSIC_I2V.has(scene.model) ? { image_url: imageUrl } : {}) } // KINEO-ELENCO-TRAVA-0311 — o still refeito com a folha vira o 1º quadro; o resto do payload assinado (e o prompt com a ficha) fica
      return submitFalQueueOnce(scene.model, input)
    },
    semReferencia: () => cenaSemReferencia(a.claim.response?.elenco_trava), // KINEO-ELENCO-TRAVA-0311
    submitStill: async (scene, refaz0311?: RefazCena0311) => { // KINEO-ELENCO-TRAVA-0311 — só cena i2v com folha no claim; sem folha = null (o portão refaz como sempre)
      const ref = comCorrecaoNoStill0311(referenciaDaCenaNoClaim(a.claim.response?.elenco_trava, scene.index), refaz0311) // KINEO-GRATIS-REFAZ-CENA-0311 — sem relato: a referência de sempre
      return ref && (CLASSIC_I2V.has(scene.model) || scene.fotoComFolha) ? postarStillComFolha({ prompt: ref.prompt, imageUrls: ref.folhas, aspect: a.claim.response?.aspect }) : null
    },
    pollStill: async (scene, requestId, refaz0311?: RefazCena0311) => { // KINEO-ELENCO-TRAVA-0311
      const ref = comCorrecaoNoStill0311(referenciaDaCenaNoClaim(a.claim.response?.elenco_trava, scene.index), refaz0311) // KINEO-GRATIS-REFAZ-CENA-0311 — o MESMO prompt do envio
      return ref ? lerStillComFolha({ requestId, prompt: ref.prompt, imageUrls: ref.folhas, aspect: a.claim.response?.aspect, userId: a.userId }) : { status: 'failed' }
    },
    primeiroFilmeGratis0311: () => primeiroFilmeGratis0311(a), // KINEO-GRATIS-REFAZ-CENA-0311 — só chamado quando o juiz deu um teto novo com cena para refazer
    submitStillSemFolha0311: (scene, refaz0311) => postarStillSemFolha0311(a, scene, refaz0311), // KINEO-GRATIS-REFAZ-IMAGEM-0311 — época/pessoa em cena i2v sem folha
    pollStillSemFolha0311: (_scene, requestId) => lerStillSemFolha0311(requestId), // KINEO-GRATIS-REFAZ-IMAGEM-0311
    pollScene: (scene, requestId) => pollScene(scene.model, requestId),
    submitRender: source => submitCreatomateRender(source, webhook, { userId: a.userId }),
    pollRender: async id => {
      const result = await pollCreatomateRender(id)
      return { ...result, durationSeconds: result.exactDurationSeconds ?? null }
    },
  }, a.media)
  // Vision and asset migration each have their own request budget. Read the stored
  // terminal verdict on the NEXT poll instead of spending both budgets in one GET.
  if (checked) return { status: 'pending' }
  if (outcome.status !== 'pending' && outcome.source && outcome.media.url !== a.media.url) {
    const metadata = filmSourceMetadata({ ...a, generationId: a.claim.generationId, quality: a.claim.quality, source: outcome.source })
    if (!metadata) return { status: 'pending' }
    const saved = await a.db.from('events').upsert({
      id: uuidFrom(`kineo:free15-approved-source:v1:${a.userId}:${a.renderId}`), name: FILM_SOURCE_EVENT, user_id: a.userId,
      path: '/api/compose', session_id: a.claim.generationId, metadata,
    }, { onConflict: 'id', ignoreDuplicates: true })
    if (saved.error) return { status: 'pending' }
    const approved = outcome.source
    await import('@/lib/fonteLimpa0101').then(m => m.archiveFilm(a.db, a.userId, a.renderId, approved, true))
      .catch(() => console.warn('[clean-copy] approved archive unavailable', a.renderId))
  }
  return outcome
}

/** Confirm the idempotent refund in the ledger before exposing a failed film.
 * The birth claim stays attached to this compose: release would make retries look unpaid.
 */
export async function refundFailedFree15Gate(a: Context & { claim: CinematicClaim; reason: string }): Promise<number | null> {
  const reference = a.claim.resolutionReference
  if (!reference?.startsWith('cinematic-')) return null
  let amount = 0
  if (a.claim.creditCost === 0 && a.claim.engine === 'second-free-0201') {
    const { releaseCinematicClaim } = await import('@/lib/cinematic/claim')
    const closed = await releaseCinematicClaim({ ...a, generationId: a.claim.generationId, reason: 'provider_failed_refunded', reference })
    if (!closed.ok) return null
  } else {
    await refundRenderCredits(reference)
    const ledger = await a.db.from('credit_debits').select('amount, refunded_at').eq('render_id', reference).eq('user_id', a.userId).maybeSingle()
    if (ledger.error || !ledger.data?.refunded_at) return null
    amount = Number(ledger.data.amount)
    if (!Number.isFinite(amount) || amount < 0) return null
  }
  const event = await a.db.from('events').upsert({
    id: uuidFrom(`kineo:free15-gate-failed:v1:${a.userId}:${a.renderId}`), name: FREE15_GATE_FAILED_EVENT,
    user_id: a.userId, path: '/api/compose/status', session_id: a.renderId,
    metadata: { render_id: a.renderId, generation_id: a.claim.generationId, reason: a.reason, credits_refunded: amount, date: new Date().toISOString() },
  }, { onConflict: 'id', ignoreDuplicates: true })
  return event.error ? null : amount
}
