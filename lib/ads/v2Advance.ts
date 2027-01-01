// KINEO-ADS-V2-2026-09-28 — o motor de avanço do anúncio v2 (etapa 2, servidor). Uma função chamada pela TELA
// (GET /api/ads/v2/status) e pelo CRON (/api/cron/ads-v2-advance) — os dois podem rodar AO MESMO TEMPO, então todo
// passo que gasta dinheiro ou muda estado é decidido por UPDATE condicional (só um vence):
//
//   plano     pending ──claim(submit_claimed_at)──▶ POST fal ──▶ submitted | ambiguous | failed
//             (cena criada: image_submit_claimed_at → Nano Banana → image_submitted → image_done → vídeo)
//             submitted ──poll──▶ fal_url ──cópia (renders) + mvhd──▶ done
//             ambiguous/carimbo sem desfecho > 20 min → failed (NUNCA reenvio às cegas antes disso)
//             failed/stuck por culpa do fornecedor → nova tentativa SEM cobrar: 2ª no motor principal, 3ª no H3 de
//             reserva (routeShot); `text` nunca vai à fal em tentativa nenhuma; saldo/acesso da fal = terminal.
//   pedido    generating ──(todos prontos) claim──▶ assembling ──música (Lyria→bucket) + voz MiniMax (medida,
//             bucket) + buildAdV2Source──▶ carimbo assembly_submit_at ──▶ submitCreatomateRender ──▶ grava
//             creatomate_render_id ANTES de qualquer outra coisa ──poll──▶ persistRenderAssets ──▶ insert videos
//             (quality_mode 'ads_v2', render_id = billing_ref) ──▶ UPDATE condicional →delivered ──▶ evento.
//             Falha terminal → failAdsV2Order (UPDATE condicional →failed; só o vencedor estorna).
//   Creatomate ambíguo (carimbo sem id) NUNCA é reenviado: passado o prazo, falha com estorno.
import { randomUUID } from 'node:crypto'
import { qualidadeDoPlanoAdsV2 } from './v2FilmQuality' // KINEO-QUALIDADE-TODOS-MOTORES-2910
import { julgarStillAdsV2 } from './v2FilmQualityJudge' // KINEO-QUALIDADE-TODOS-MOTORES-2910
import { cenaApplyCaptions, cenaUgcFailureAction, cenaUgcAttemptDeadline, cenaUgcAttemptExpired } from '@/lib/ads/v2CenaQuality' // KINEO-ADS-CENA-2110
import { adsV2BusinessName } from '@/lib/ads/v2BolaFix' // KINEO-ADS-BOLA-2110 — o título da Biblioteca sem travessão solto
import type { SupabaseClient } from '@supabase/supabase-js'
import type { ReasonClass } from '@/lib/cinematic/sceneDisposition'
import {
  CreatomateSubmitError,
  estimateMp3DurationSeconds,
  pollCreatomateRender,
  submitCreatomateRender,
  uploadVoiceoverToSupabase,
} from '@/lib/compose'
import { getLyriaMusicUrl } from '@/lib/lyriaMusic'
import { getBackgroundMusicUrl, type MusicMood } from '@/lib/pixabayMusic'
import { synthesizeElevenVoice, synthesizeTtsFallback } from '@/lib/ttsFallback'
import { persistRenderAssets } from '@/lib/renderAssets'
import { renderOutputSpecFor } from '@/lib/renderProfile'
import { captionFontFor, narrationLanguage } from '@/lib/textLanguage'
import { speakableForTts } from '@/lib/ads/speakable'
import { adsV2NarrationForTts, adsV2PronounceOf } from '@/lib/ads/v2Pronounce' // KINEO-ADS-DEMO-UNIVERSO-1410 — a marca dita como a pessoa ensinou (só na voz)
import { writeServerEvent } from '@/lib/serverEvents'
import { writeEscolhaEvent } from '@/lib/ads/cena/escolhaEvents' // KINEO-ADS-ESCOLHA-PUBLICO-2410
import { notifyEscolhaDelivered } from '@/lib/ads/cena/escolhaNotify' // KINEO-ADS-ESCOLHA-PUBLICO-2410
import { isEscolhaSamplePlan } from '@/lib/ads/cena/escolhaSamplePolicy'
import { buildShotInput } from '@/lib/ads/v2Engines'
import { ADS_V2_ENGINES, ADS_V2_FALLBACK_FROM_ATTEMPT, adsV2RetakeCredits, routeShot, type AdsV2Engine, type AdsV2ShotKind, type AdsV2Tier } from '@/lib/ads/v2Tiers'
import { ADS_V2_CARD_SECONDS, isAdsV2PlanStyle, type AdsV2ShotPlan } from '@/lib/ads/v2ShotLists'
import { adsV2IsPackshot } from '@/lib/ads/v2ShotLists' // KINEO-ADS-MELHORIAS-1410 — o packshot (a foto real do produto)
import { adsV2IsPresenterHolds } from '@/lib/ads/v2PresenterHolds' // KINEO-ADS-REFACAO-ATOR-1410 — o ator segurando o produto (insert e rótulo de IA)
import { adsV2PlanFormat, adsV2SeedanceAspect } from '@/lib/ads/v2ShotLists' // KINEO-ADS-MELHORIAS-1410 — o formato gravado no plano (9:16 sem a chave)
import { ADS_V2_SCENE_IMAGE_SLUG } from '@/lib/ads/v2Tiers' // KINEO-ADS-FIEL-1510 — cancelar a imagem abandonada pelo prazo
import { ADS_V2_LOCK_DISPATCH_MIN_MS, ADS_V2_FAST_IMAGE_STUCK_MS, ADS_V2_FAST_VIDEO_STUCK_MS, ADS_V2_PRESENTER_BUDGET_MS, ADS_V2_STILL_REASON, adsV2FallbackStep, adsV2IsLockedImage, adsV2OverdueToStills, adsV2ProductLockFor, adsV2ProductLockMotion, adsV2ProductLockScenePrompt, adsV2StillSource, motionPrompt, type AdsV2ProductLock } from '@/lib/ads/v2ShotLists' // KINEO-ADS-FIEL-1510 — trava do produto (o recorte real no quadro) e o prazo de ~8 min por anúncio (lib pura)
import { ADS_V2_IN_HAND_ENGINE_TYPICAL_MS, ADS_V2_IN_HAND_STILL_AT_MS, ADS_V2_IN_HAND_VIDEO_STUCK_MS, adsV2FallbackStepTimed, adsV2OverdueToStillsAt } from '@/lib/ads/v2ShotLists' // KINEO-ADS-MAO-AJUSTE-1610 — o prazo do plano "produto na mão" (Kling 5 min, anúncio 8 min, H3 rápido); os outros modos intocados
import { adsV2LockSidecarUrl, adsV2ParseLockSidecar, type AdsV2Box } from '@/lib/ads/v2ShotLists' // KINEO-ADS-FIEL-3-1510 — as frases de tela desviam do produto real e dos rostos
import { ADS_V2_LOCK_CLOSEUP_REASON, ADS_V2_LOCK_DUP_REASON, adsV2FitTimeline, adsV2IsLockCloseup, adsV2LockCloseupEligible, adsV2LockDupStep, adsV2LockSceneRefs, adsV2LockedScenePrompt, adsV2NarrationWordBudget, adsV2SettingFromPrompt, adsV2ShortenNarration } from '@/lib/ads/v2ShotLists' // KINEO-ADS-FIEL-2-1510 — cena sem produto, conferência, close real e a duração que cabe no pedido
import { buildAdV2Source, ADS_V2_VOICE_START, adsV2ProductOverlays, type AdV2MontageShot } from '@/lib/ads/adV2Montage'
import { adsV2FallbackTrack, adsV2MusicTrimStart, adsV2MusicUsable, adsV2SwapLibraryTrack } from '@/lib/ads/v2Music'
import { ADS_V2_QUALITY, confirmAdsV2Debit, failAdsV2Order } from '@/lib/ads/v2Billing'
import { isAdsSampleRef } from '@/lib/ads/sample' // KINEO-ADS-AMOSTRA-2026-10-09
import { adsSampleWatermarkSource } from '@/lib/ads/sampleEntry' // KINEO-HOME-3-CARDS-1910 — a marca-d'água da amostra fora do Close real (a com a pessoa)
import { ADS_V2_CLOSE_REAL_WATERMARK, adsV2CloseRealOf, buildAdV2CloseRealSource } from '@/lib/ads/v2CloseReal' // KINEO-CLOSE-REAL-1910 — o Close do produto real (zero IA de vídeo; a amostra grátis com marca-d'água)
import { adsV2CloseRealCardName, adsV2CloseRealCta } from '@/lib/ads/v2CloseReal' // KINEO-CLOSE-REAL-AJUSTE-1910 — o nome e a chamada do cartão próprio do Close real
import { adsV2KitBfOfPlan } from '@/lib/ads/v2KitBf' // KINEO-KIT-BF-1910 — o Kit Black Friday: a oferta gravada no plano do pedido (plan.kitBf)
import { adsV2KitBfApplyMontage } from '@/lib/ads/v2KitBfMontage' // KINEO-KIT-BF-1910 — o selo no gancho e a oferta grande no cartão (camada por cima do source pronto; oferta vazia = o mesmo source)
// KINEO-ATOR-ANUNCIO-2026-10-09 — o ator de IA (lib pura): a linha dele, quando desiste, a voz que cabe e a ordem dos inserts.
import {
  ADS_V2_PRESENTER_GIVEUP_MS,
  ADS_V2_PRESENTER_IDX,
  ADS_V2_PRESENTER_KIND,
  adsV2PresenterGaveUp,
  adsV2PresenterInitialRow,
  adsV2PresenterInsertOrder,
  adsV2PresenterVoiceFits,
  adsV2PresenterVoiceOf, // KINEO-ATORES-IA-2026-10-13 — a voz do apresentador escolhido
  isAdsV2PresenterPlan,
  type AdsV2PresenterKind,
  type AdsV2PresenterPlan,
} from '@/lib/ads/v2Presenter'
import {
  ADS_V2_AMBIGUOUS_MAX_MS,
  ADS_V2_BATCH_SIZE,
  ADS_V2_COPY_MAX_MS,
  ADS_V2_KLING_GAP_MS,
  ADS_V2_SHOT_STUCK_MS,
  persistShotClip,
  pollFalJob,
  submitShotOnce,
} from '@/lib/ads/v2Shots'
import { persistAudioCopy, persistSceneImage, pollSceneImage, submitSceneImage } from '@/lib/ads/v2Images'
import { ADS_V2_SAME_PERSON_LINE, adsV2AnchorDecision, variationTagOf, variationTintOf } from '@/lib/ads/v2Variations'
import { ADS_V2_LOCK_CORNER_REASON, adsV2LockCornerStep, adsV2LockSceneOrdinal, adsV2LockSideFor, adsV2LockedScenePromptAt, adsV2ParseLockSeen, type AdsV2LockSide } from '@/lib/ads/v2ShotLists' // KINEO-ADS-FIEL-4-1510 — o canto reservado decidido em código; a visão só confere
import { adsV2LockBoxRound } from '@/lib/ads/v2ShotLists' // KINEO-ADS-FIEL-5-1510 — o evento registra se a conferência devolveu caixa "redonda"
import { adsV2LockCheckTry } from '@/lib/ads/v2ShotLists' // KINEO-ADS-FIEL-6-1610 — 1ª conferência da cena ou a de depois da refação
import { ajusteReviewOf, type AjusteQualityNote } from '@/lib/ads/cena/ajusteQuality' // KINEO-ADS-CENA-SEGUE-2110
import { adsV2ScriptSafeFonts } from '@/lib/ads/v2FonteTexto' // KINEO-ADS-FONTE-LINK-2810 — a fonte segue a escrita de CADA texto (cartão, botão e marca-d'água latinos num pedido em hindi/árabe saíam □□□□)

/** Tentativas por plano dentro de UMA geração paga: 1ª + refação automática no principal + reserva H3. */
export const ADS_V2_MAX_AUTO_ATTEMPTS = 3
/** Classes que NÃO são refeitas: é a conta da fal (saldo/acesso) ou a nossa própria recusa — refazer só queima tempo. */
export const ADS_V2_NON_RETRY_CLASSES: readonly string[] = ['balance_quota', 'auth_model_access', 'local_policy_gate']
/** Pedido em andamento há mais que isto = falha terminal com estorno (a varredura de 2 h é a rede de trás). */
export const ADS_V2_ORDER_MAX_MS = 90 * 60 * 1000
/** Trava de preparo da montagem (música/voz): outra lambda só retoma depois disto. */
export const ADS_V2_ASSEMBLY_LEASE_MS = 5 * 60 * 1000
/** Carimbo do POST ao Creatomate sem id depois disto = ambíguo vencido → falha (nunca reenvio). */
export const ADS_V2_CREATOMATE_AMBIGUOUS_MS = 15 * 60 * 1000
/** Render do Creatomate que não termina depois disto (a partir do carimbo) = falha. */
export const ADS_V2_CREATOMATE_MAX_MS = 45 * 60 * 1000
/**
 * REVISÃO 28/09 (dinheiro): pedido 'generating' SEM as linhas de plano. A rota (/start ou /retake) grava o status
 * ANTES do débito e das linhas; tela/cron podem cair nessa janela. Dentro da folga, o avanço ESPERA (nunca manda nada
 * à fal antes do débito confirmado); passada a folga, o pedido novo só é recriado com o débito CONFIRMADO no ledger, e a
 * refação (cujas linhas são cópias do pai) nunca é recriada pelo plano — falha com estorno.
 */
export const ADS_V2_ROWS_GRACE_MS = 3 * 60 * 1000
/** O cartão final pode crescer para caber a voz (passar do alvo é bom), até este teto. */
export const ADS_V2_CARD_MAX_SECONDS = ADS_V2_CARD_SECONDS + 4

export const ADS_V2_ORDER_COLS =
  'id, user_id, status, tier, seconds, sector, brief, language, narration, logo_footage_id, card_url, card_footage_id, photos, plan, music_url, voice_url, voice_seconds, billing_ref, credits_charged, generation_id, creatomate_render_id, video_id, error, created_at, updated_at, started_at, delivered_at, failed_at, assembly_lease_at, assembly_submit_at, parent_order_id, retake_idx'
export const ADS_V2_SHOT_COLS =
  'id, order_id, idx, attempt, role, kind, source, source_footage_id, image_url, image_request_id, engine, prompt, gen_seconds, cut_start, cut_seconds, request_id, status, fal_url, stored_url, measured_seconds, usd, reason, reason_class, movement_variant, image_submit_claimed_at, submit_claimed_at, submitted_at, fal_done_at, created_at, updated_at'

export interface AdsV2StoredOverlay { role: string; start: number; end: number; text: string }
// KINEO-ATOR-ANUNCIO-2026-10-09 — `presenter` só existe quando o pedido pediu o ator e havia foto de produto + narração.
export type AdsV2StoredPlan = Omit<AdsV2ShotPlan, 'overlays'> & { overlays: AdsV2StoredOverlay[]; narration: string | null; presenter?: AdsV2PresenterPlan; cena?: import('./cena/pipeline').CenaState; escolhaSampleSource?: string }

export interface AdsV2OrderRow {
  id: string
  user_id: string
  status: 'draft' | 'planned' | 'generating' | 'assembling' | 'delivered' | 'failed' | 'cancelled'
  tier: AdsV2Tier
  seconds: 15 | 20 | 30
  sector: string | null
  brief: Record<string, unknown> | null
  language: string | null
  narration: boolean
  logo_footage_id: string | null
  card_url: string | null
  card_footage_id: string | null
  photos: { footage_id: string; kind: string; url: string }[] | null
  plan: AdsV2StoredPlan | null
  music_url: string | null
  voice_url: string | null
  voice_seconds: number | string | null
  billing_ref: string | null
  credits_charged: number
  generation_id: string | null
  creatomate_render_id: string | null
  video_id: string | null
  error: string | null
  created_at: string
  updated_at: string
  started_at: string | null
  delivered_at: string | null
  failed_at: string | null
  assembly_lease_at: string | null
  assembly_submit_at: string | null
  parent_order_id: string | null
  retake_idx: number | null
}

export interface AdsV2ShotRow {
  id: string
  order_id: string
  idx: number
  attempt: number
  role: string | null
  // KINEO-ATOR-ANUNCIO-2026-10-09 — + 'presenter': a linha do ator (idx ADS_V2_PRESENTER_IDX), fora da lista de planos.
  kind: AdsV2ShotKind | AdsV2PresenterKind
  source: 'client_photo' | 'generated_scene'
  source_footage_id: string | null
  image_url: string | null
  image_request_id: string | null
  engine: AdsV2Engine | null
  prompt: string | null
  gen_seconds: number | string | null
  cut_start: number | string | null
  cut_seconds: number | string | null
  request_id: string | null
  status: 'pending' | 'image_submitted' | 'image_done' | 'submitted' | 'ambiguous' | 'done' | 'failed' | 'stuck' | 'skipped_text'
  fal_url: string | null
  stored_url: string | null
  measured_seconds: number | string | null
  usd: number | string | null
  reason: string | null
  reason_class: string | null
  movement_variant: number
  image_submit_claimed_at: string | null
  submit_claimed_at: string | null
  submitted_at: string | null
  fal_done_at: string | null
  created_at: string
  updated_at: string
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN
  return Number.isFinite(n) ? n : null
}
const ageMs = (iso: string | null | undefined): number => {
  const t = Date.parse(iso ?? '')
  return Number.isFinite(t) ? Date.now() - t : 0
}
const nowIso = () => new Date().toISOString()
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

// ── linhas iniciais ───────────────────────────────────────────────────────────────────────────────────────────────
/**
 * As linhas de plano (tentativa 1) de uma geração paga. REGRA DURA: plano `text` nasce 'skipped_text', sem motor,
 * sem prompt de vídeo e com a própria foto como stored_url — nunca vai à fal (o CHECK ads_v2_shots_text_never_ai
 * repete a regra no banco).
 */
export function buildInitialShotRows(orderId: string, tier: AdsV2Tier, plan: Pick<AdsV2ShotPlan, 'shots'> & { presenter?: unknown }): Record<string, unknown>[] {
  const rows = plan.shots.map((s): Record<string, unknown> => {
    // KINEO-ADS-VIDEO-DO-CLIENTE-2026-09-29 — o vídeo do cliente nasce 'done': sem motor, sem prompt, sem imagem, com o
    // próprio arquivo como stored_url e a duração MEDIDA pelo servidor. Nunca vai à fal (o CHECK
    // ads_v2_shots_user_video_never_ai, migrations_pending/2026-09-29_ads_v2_user_video.sql, repete a regra no banco).
    if (s.kind === 'user_video') {
      return {
        order_id: orderId,
        idx: s.idx,
        attempt: 1,
        role: s.role,
        kind: 'user_video',
        source: 'client_photo',
        source_footage_id: s.sourceFootageId,
        image_url: null,
        engine: null,
        prompt: null,
        gen_seconds: null,
        cut_start: s.cutStart,
        cut_seconds: s.cutSeconds,
        movement_variant: 0,
        status: 'done',
        stored_url: s.videoUrl ?? null,
        measured_seconds: s.videoSeconds ?? null,
        usd: 0,
      }
    }
    const isText = s.kind === 'text'
    // KINEO-ESTILOS-PRODUTO-2026-10-09 — plano-herói com estilo nasce no efeito da PixVerse (sem estilo: a rota de antes).
    const engine = isText ? null : routeShot(s.kind, tier, 1, isAdsV2PlanStyle(s.effect))
    return {
      order_id: orderId,
      idx: s.idx,
      attempt: 1,
      role: s.role,
      kind: s.kind,
      source: s.source,
      source_footage_id: s.sourceFootageId,
      image_url: s.source === 'client_photo' ? s.imageUrl : null,
      engine,
      prompt: isText ? null : s.prompt,
      gen_seconds: engine ? ADS_V2_ENGINES[engine].genSeconds : null,
      cut_start: s.cutStart,
      cut_seconds: s.cutSeconds,
      movement_variant: s.movementVariant,
      status: isText ? 'skipped_text' : 'pending',
      stored_url: isText ? s.imageUrl : null,
    }
  })
  // KINEO-ATOR-ANUNCIO-2026-10-09 — com ator no plano, + UMA linha (a dele) depois dos planos; sem ator, as linhas de antes.
  return isAdsV2PresenterPlan(plan.presenter) ? [...rows, adsV2PresenterInitialRow(orderId, plan.presenter)] : rows
}

/** KINEO-ATOR-ANUNCIO-2026-10-09 — a linha é a do ator (fora da lista de planos do anúncio)? */
export function isAdsV2PresenterRow(r: Pick<AdsV2ShotRow, 'kind'>): boolean {
  return r.kind === ADS_V2_PRESENTER_KIND
}
/** KINEO-ATOR-ANUNCIO-2026-10-09 — a linha é um PLANO do anúncio (tudo menos o ator). */
export function isAdsV2PlanShotRow(r: AdsV2ShotRow): r is AdsV2ShotRow & { kind: AdsV2ShotKind } {
  return r.kind !== ADS_V2_PRESENTER_KIND
}
/** KINEO-ATOR-ANUNCIO-2026-10-09 — o ator gravado no plano do pedido (null = pedido sem ator). */
export function adsV2PresenterPlanOf(plan: { presenter?: unknown } | null | undefined): AdsV2PresenterPlan | null {
  return plan && isAdsV2PresenterPlan(plan.presenter) ? plan.presenter : null
}
/** KINEO-ATOR-ANUNCIO-2026-10-09 — a voz do pedido está pronta e cabe no ator (só então o vídeo falado sai). */
export function adsV2PresenterVoiceReady(order: Pick<AdsV2OrderRow, 'narration' | 'voice_url' | 'voice_seconds' | 'seconds'>): boolean {
  return order.narration === true && typeof order.voice_url === 'string' && /^https:\/\//i.test(order.voice_url) && adsV2PresenterVoiceFits(num(order.voice_seconds), order.seconds)
}

export async function loadAdsV2Order(admin: SupabaseClient, orderId: string, userId?: string): Promise<{ order: AdsV2OrderRow | null; error: { code?: string; message?: string } | null }> {
  let q = admin.from('ads_v2_orders').select(ADS_V2_ORDER_COLS).eq('id', orderId)
  if (userId) q = q.eq('user_id', userId)
  const { data, error } = await q.maybeSingle()
  return { order: (data as AdsV2OrderRow | null) ?? null, error: error ? { code: error.code, message: error.message } : null }
}

export async function loadAdsV2Shots(admin: SupabaseClient, orderId: string): Promise<AdsV2ShotRow[] | null> {
  const { data, error } = await admin.from('ads_v2_shots').select(ADS_V2_SHOT_COLS).eq('order_id', orderId).order('idx', { ascending: true }).order('attempt', { ascending: true })
  if (error) return null
  return (data ?? []) as AdsV2ShotRow[]
}

/** A tentativa mais nova de cada plano. */
export function latestShots(rows: readonly AdsV2ShotRow[]): AdsV2ShotRow[] {
  const by = new Map<number, AdsV2ShotRow>()
  for (const r of rows) {
    const cur = by.get(r.idx)
    if (!cur || r.attempt > cur.attempt) by.set(r.idx, r)
  }
  return [...by.values()].sort((a, b) => a.idx - b.idx)
}

const READY = new Set(['done', 'skipped_text'])

/**
 * KINEO-ESTILOS-PRODUTO-2026-10-09 — a chave do estilo do plano `idx` gravada no plano do pedido (planShots marca o
 * `effect` só no plano-herói do produto). null = plano sem estilo (rota e entrada de antes). Refação e variações copiam o
 * plano do pai, então o estilo vai junto.
 */
export function adsV2ShotEffect(plan: Pick<AdsV2ShotPlan, 'shots'> | null | undefined, idx: number): string | null {
  const s = Array.isArray(plan?.shots) ? plan!.shots.find((x) => x.idx === idx) : undefined
  return s && isAdsV2PlanStyle(s.effect) ? s.effect : null
}

// ── KINEO-ADS-FIEL-1510 — trava do produto e prazo por plano (as decisões puras moram em lib/ads/v2ShotLists.ts) ──────────────
/** KINEO-ADS-FIEL-1510 — a trava deste plano (null = plano sem produto: o caminho de antes). brief.kind 'place' nunca trava. */
export function adsV2LockOf(order: Pick<AdsV2OrderRow, 'brief' | 'plan' | 'photos' | 'sector'>, row: Pick<AdsV2ShotRow, 'idx' | 'kind'>): AdsV2ProductLock | null {
  const kind = order.brief && typeof order.brief.kind === 'string' ? order.brief.kind : null
  const isActor = row.kind === ADS_V2_PRESENTER_KIND
  const actor = isActor ? adsV2PresenterPlanOf(order.plan) : null
  if (isActor && !actor) return null
  const shot = Array.isArray(order.plan?.shots) ? order.plan!.shots.find((s) => s.idx === row.idx) ?? null : null
  if (!isActor && shot && (shot as { inHand?: unknown }).inHand) return null // KINEO-ADS-PRODUTO-NA-MAO-1610 — o plano novo NUNCA passa pela colagem (o modelo vê a foto real e põe o produto na mão)
  return adsV2ProductLockFor({ shot: isActor ? null : shot, photos: order.photos, productOrder: kind === 'product', sector: kind === 'place' ? null : order.sector, actor })
}
/** KINEO-ADS-FIEL-1510 — o lado servidor da trava, carregado só quando há produto a travar (import dinâmico; falha = sem trava). */
function lockServer() {
  return import('@/lib/ads/v2ProductLockServer').catch(() => null)
}
/** KINEO-ADS-FIEL-2-1510 — a conferência de produto na cena (modelo de visão do registro central), import dinâmico; falha = sem conferência. */
function lockVision() { // KINEO-ADS-FIEL-2-1510
  return import('@/lib/ads/v2LockVision').catch(() => null) // KINEO-ADS-FIEL-2-1510
} // KINEO-ADS-FIEL-2-1510
/**
 * KINEO-ADS-FIEL-2-1510 — o CLOSE do Premium com a trava: a vaga vira a FOTO REAL do produto com o zoom de close do montador (o caminho do
 * plano `text`: sem motor, sem fal, sem cobrança, fora do teto de fotos paradas). Só um vence (upsert sem duplicar).
 */
async function closeupStill(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow): Promise<boolean> { // KINEO-ADS-FIEL-2-1510
  const url = (row.image_url ?? '').trim() // KINEO-ADS-FIEL-2-1510
  const next = { // KINEO-ADS-FIEL-2-1510
    order_id: order.id, idx: row.idx, attempt: row.attempt + 1, role: row.role, kind: 'text', source: row.source, source_footage_id: row.source_footage_id, // KINEO-ADS-FIEL-2-1510
    image_url: url, engine: null, prompt: null, gen_seconds: null, cut_start: 0, cut_seconds: row.cut_seconds, movement_variant: row.movement_variant, // KINEO-ADS-FIEL-2-1510
    status: 'skipped_text', stored_url: url, reason: ADS_V2_LOCK_CLOSEUP_REASON, // KINEO-ADS-FIEL-2-1510
  } // KINEO-ADS-FIEL-2-1510
  const ins = await admin.from('ads_v2_shots').upsert(next, { onConflict: 'order_id,idx,attempt', ignoreDuplicates: true }).select('id') // KINEO-ADS-FIEL-2-1510
  const won = !ins.error && Array.isArray(ins.data) && ins.data.length > 0 // KINEO-ADS-FIEL-2-1510
  if (won) await shotFallbackEvent(order, row, { to: 'real_closeup', reason: ADS_V2_LOCK_CLOSEUP_REASON, next_attempt: next.attempt }) // KINEO-ADS-FIEL-2-1510
  return won // KINEO-ADS-FIEL-2-1510
} // KINEO-ADS-FIEL-2-1510
/** KINEO-ADS-FIEL-1510 — evento de toda troca de caminho de um plano (motor de reserva, foto parada, foto real do produto). */
function shotFallbackEvent(order: AdsV2OrderRow, row: AdsV2ShotRow, metadata: Record<string, unknown>): Promise<unknown> {
  return writeServerEvent({ name: 'ads_v2_shot_fallback', userId: order.user_id, path: '/lib/ads/v2Advance', metadata: { order_id: order.id, idx: row.idx, attempt: row.attempt, kind: row.kind, from_engine: row.engine, previous_reason: row.reason, elapsed_s: Math.round(ageMs(order.started_at) / 1000), charged: false, ...metadata } }).catch(() => null)
}
/** KINEO-ADS-FIEL-1510 — a foto real que a vaga mostra se virar foto parada (null = não há). */
function stillSourceOf(order: AdsV2OrderRow, row: AdsV2ShotRow): string | null {
  const planned = order.plan?.shots?.find((s) => s.idx === row.idx)
  return adsV2StillSource({ imageUrl: row.image_url, lockUrl: adsV2LockOf(order, row)?.url ?? null, referenceUrls: planned?.referenceUrls ?? null, presenterHolds: planned?.presenterHolds })
}
/** KINEO-ADS-FIEL-1510 — quantos planos do pedido já viraram foto parada. */
function stillsUsedOf(rows: readonly AdsV2ShotRow[]): number {
  return latestShots(rows).filter((r) => typeof r.reason === 'string' && r.reason.startsWith(ADS_V2_STILL_REASON)).length
}
/**
 * KINEO-ADS-FIEL-1510 — a vaga vira a FOTO parada com o zoom do montador (o caminho do plano `text`: sem motor, sem fal, sem
 * custo, sem cobrança): nova tentativa 'skipped_text' com a foto como stored_url. Só um vence (upsert sem duplicar).
 */
async function stillFallback(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow, url: string, why: string): Promise<boolean> {
  const next = {
    order_id: order.id, idx: row.idx, attempt: row.attempt + 1, role: row.role, kind: 'text', source: row.source, source_footage_id: row.source_footage_id,
    image_url: url, engine: null, prompt: null, gen_seconds: null, cut_start: 0, cut_seconds: row.cut_seconds, movement_variant: row.movement_variant,
    status: 'skipped_text', stored_url: url, reason: `${ADS_V2_STILL_REASON}:${why}`.slice(0, 200),
  }
  const ins = await admin.from('ads_v2_shots').upsert(next, { onConflict: 'order_id,idx,attempt', ignoreDuplicates: true }).select('id')
  const won = !ins.error && Array.isArray(ins.data) && ins.data.length > 0
  if (won) await shotFallbackEvent(order, row, { to: 'still', reason: why.slice(0, 160), next_attempt: next.attempt })
  return won
}
/** KINEO-ADS-FIEL-1510 — o prompt de movimento do vídeo: quadro travado = o produto parado; foto real do produto = movimento de produto. */
function videoPromptOf(order: AdsV2OrderRow, row: AdsV2ShotRow): string {
  if (row.engine === 'kling_avatar' || row.engine === 'pixverse_effect') return row.prompt ?? ''
  const inHand = inHandTagOf(order, row.idx); if (inHand && row.image_url === inHand.fallbackUrl) return motionPrompt('product', row.movement_variant) // KINEO-ADS-PRODUTO-NA-MAO-1610 — o plano novo que caiu na foto real anima como produto
  const lock = adsV2LockOf(order, row)
  if (!lock) return row.prompt ?? ''
  if (adsV2IsLockedImage(row.image_url)) return adsV2ProductLockMotion(lock.mode, row.movement_variant)
  if (row.image_url === lock.url) return motionPrompt('product', row.movement_variant)
  return row.prompt ?? ''
}
/**
 * KINEO-ADS-FIEL-1510 — a cena PNG do Nano Banana com o recorte REAL colado. 'skip' = sem trava (desligada para esta conta, ou o
 * servidor não carregou): o caminho de antes. 'done' = o plano já foi marcado (quadro travado, ou — falhou — a foto real do produto;
 * no ator, que precisa do rosto, a falha volta ao caminho de antes).
 */
async function finishLockedImage(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow, lock: AdsV2ProductLock, sceneUrl: string): Promise<'skip' | 'done'> {
  const srv = await lockServer()
  if (!srv || !(await srv.adsV2ProductLockEnabled(order.user_id).catch(() => false))) return 'skip'
  // KINEO-ADS-FIEL-2-1510 — CONFERÊNCIA: a cena de gente nasce sem produto; se ainda veio um desenhado, refaz UMA vez (nova imagem, mesmo
  // KINEO-ADS-FIEL-2-1510 — pedido) e, de novo, a vaga anima a FOTO REAL do produto. Conferência que falha (null) = a cena segue.
  const dup = lock.mode === 'scene' ? adsV2LockDupStep({ found: await lockVision().then((v) => (v ? v.adsV2SceneHasProduct(sceneUrl) : null)).catch(() => null), previousReason: row.reason }) : 'keep' // KINEO-ADS-FIEL-2-1510
  if (dup === 'retry') { // KINEO-ADS-FIEL-2-1510
    if (await markShot(admin, row, ['image_submitted'], { status: 'pending', image_request_id: null, image_submit_claimed_at: null, reason: ADS_V2_LOCK_DUP_REASON })) await shotFallbackEvent(order, row, { to: 'scene_retry', reason: ADS_V2_LOCK_DUP_REASON }) // KINEO-ADS-FIEL-2-1510
    return 'done' // KINEO-ADS-FIEL-2-1510
  } // KINEO-ADS-FIEL-2-1510
  if (dup === 'product_photo') { // KINEO-ADS-FIEL-2-1510
    if (await markShot(admin, row, ['image_submitted'], { status: 'image_done', image_url: lock.url, reason: null })) await shotFallbackEvent(order, row, { to: 'product_photo', reason: 'lock_duplicate' }) // KINEO-ADS-FIEL-2-1510
    return 'done' // KINEO-ADS-FIEL-2-1510
  } // KINEO-ADS-FIEL-2-1510
  try {
    if (lock.mode === 'scene' && typeof srv.adsV2FinishReservedScene === 'function') return await finishReservedScene(admin, order, row, lock, sceneUrl, srv) // KINEO-ADS-FIEL-4-1510 — o produto vai ao CANTO reservado (servidor antigo sem a função = o caminho da Fiel 3)
    const layout = lock.mode === 'scene' ? await lockVision().then((v) => (v && typeof v.adsV2SceneLayout === 'function' ? v.adsV2SceneLayout(sceneUrl) : null)).catch(() => null) : null // KINEO-ADS-FIEL-3-1510 — a superfície vazia e os rostos (null = a regra fixa: terço de baixo, num dos lados)
    const out = await srv.adsV2FinishLockedScene({ userId: order.user_id, orderId: order.id, idx: row.idx, attempt: row.attempt, lock, format: adsV2PlanFormat(order.plan), sceneUrl, ...(lock.mode === 'scene' ? { layout } : {}) }) // KINEO-ADS-FIEL-3-1510
    if (await markShot(admin, row, ['image_submitted'], { status: 'image_done', image_url: out.url })) {
      await writeServerEvent({ name: 'ads_v2_product_locked', userId: order.user_id, path: '/lib/ads/v2Advance', metadata: { order_id: order.id, idx: row.idx, attempt: row.attempt, mode: lock.mode, rect: out.rect, ...((out as { shade?: unknown }).shade ? { shade: (out as { shade?: unknown }).shade } : {}), ...((out as { placement?: unknown }).placement ? { placement: (out as { placement?: unknown }).placement, faces: layout ? layout.faces.length : null, from_original: !!lock.sourceUrl } : {}) } }).catch(() => null) // KINEO-ADS-FIEL-2-1510 — + o tom e a sombra · KINEO-ADS-FIEL-3-1510 — + onde pousou (superfície/rostos/regra fixa), quantos rostos e se o recorte veio da foto original
    }
    return 'done'
  } catch (e) {
    const why = e instanceof Error ? e.message : String(e)
    if (lock.mode === 'actor') { await shotFallbackEvent(order, row, { to: 'unlocked', reason: `lock_finish:${why}`.slice(0, 160) }); return 'skip' }
    if (await markShot(admin, row, ['image_submitted'], { status: 'image_done', image_url: lock.url })) await shotFallbackEvent(order, row, { to: 'product_photo', reason: `lock_finish:${why}`.slice(0, 160) })
    return 'done'
  }
}
/**
 * KINEO-ADS-FIEL-3-1510 — as caixas (produto + rostos, frações do quadro) que as frases de tela evitam, lidas do JSON gravado ao lado de cada
 * quadro travado (lib/ads/v2ProductLockServer.ts). Sem JSON, fora do ar ou ilegível = a cena fica sem caixas (a regra fixa das frases). Nunca lança.
 */
async function lockAvoidBoxes(rows: readonly AdsV2ShotRow[]): Promise<Map<number, AdsV2Box[]>> { // KINEO-ADS-FIEL-3-1510
  const out = new Map<number, AdsV2Box[]>() // KINEO-ADS-FIEL-3-1510
  await Promise.all(rows.map(async (r) => { // KINEO-ADS-FIEL-3-1510
    const url = adsV2LockSidecarUrl(r.image_url) // KINEO-ADS-FIEL-3-1510
    if (!url) return // KINEO-ADS-FIEL-3-1510
    try { // KINEO-ADS-FIEL-3-1510
      const res = await fetch(url, { signal: AbortSignal.timeout(5_000), cache: 'no-store' }) // KINEO-ADS-FIEL-3-1510
      const boxes = res.ok ? adsV2ParseLockSidecar(await res.text()) : null // KINEO-ADS-FIEL-3-1510
      if (boxes) out.set(r.idx, boxes) // KINEO-ADS-FIEL-3-1510
    } catch { /* KINEO-ADS-FIEL-3-1510 — sem caixas: a regra fixa */ } // KINEO-ADS-FIEL-3-1510
  })) // KINEO-ADS-FIEL-3-1510
  return out // KINEO-ADS-FIEL-3-1510
} // KINEO-ADS-FIEL-3-1510
/** KINEO-ADS-FIEL-1510 — cancela (melhor esforço) o job abandonado pelo prazo: na fila, a fal não cobra. */
function cancelAbandoned(row: AdsV2ShotRow, kind: 'video' | 'image'): void {
  const model = kind === 'image' ? ADS_V2_SCENE_IMAGE_SLUG : row.engine ? ADS_V2_ENGINES[row.engine].slug : null
  const id = kind === 'image' ? row.image_request_id : row.request_id
  if (!model || !id) return
  void lockServer().then((srv) => srv?.adsV2CancelFalJob(model, id)).catch(() => null)
}

// ── KINEO-ADS-PRODUTO-NA-MAO-1610 — "pessoa segurando o produto real" (Comercial, contas internas): sem colagem, juiz do rótulo, Kling com quadro final ──
/** KINEO-ADS-PRODUTO-NA-MAO-1610 — a lib do plano novo (lib/ads/v2ProductInHand.ts, pura) por import DINÂMICO: falha = o plano de antes (a foto real do produto). */
function inHandLib() { // KINEO-ADS-PRODUTO-NA-MAO-1610
  return import('@/lib/ads/v2ProductInHand').then((m) => (typeof m.adsV2InHandJudgeStep === 'function' ? m : null)).catch(() => null) // KINEO-ADS-PRODUTO-NA-MAO-1610
} // KINEO-ADS-PRODUTO-NA-MAO-1610
// ── KINEO-APRESENTADOR-V2-1710 — o apresentador v2 (2 referências, 4 opções, escolha por "frasco e caixa", voz por língua, 15 s): só conta interna ──
/** KINEO-APRESENTADOR-V2-1710 — a lib do apresentador v2 (lib/ads/v2PresenterV2.ts, pura) por import DINÂMICO: falha = o ator de antes. */
/** KINEO-ADS-QUALIDADE-2110 — a camada de qualidade (lib/ads/v2AdsQualidade.ts, pura) por import DINÂMICO: falha = a montagem de antes. */
function qualidadeLib() { return import('@/lib/ads/v2AdsQualidade').then((m) => (typeof m.adsV2EndCardV3Elements === 'function' ? m : null)).catch(() => null) } // KINEO-ADS-QUALIDADE-2110
/** KINEO-ADS-QUALIDADE-2110 — o que o cartão v3 diz, pelo brief do pedido: o nome, a oferta DIGITADA, a chamada na língua e o contato. */
function qualidadeCard(q: NonNullable<Awaited<ReturnType<typeof qualidadeLib>>>, brief: Record<string, unknown> | null, language: string) { const b = brief ?? {}; const ex = (b.extracted && typeof b.extracted === 'object' ? b.extracted : {}) as Record<string, unknown>; return q.adsV2EndCardV3Of({ business: b.business ?? ex.business, offer: (typeof ex.offer === 'string' && ex.offer.trim() ? ex.offer : b.offer), ctaKind: ex.cta ?? b.cta, contact: (typeof b.contact === 'string' && b.contact.trim() ? b.contact : ex.contact), language, buyLabel: adsV2CloseRealCta(language) }) } // KINEO-ADS-QUALIDADE-2110
function presenterV2Lib() { // KINEO-APRESENTADOR-V2-1710
  return import('@/lib/ads/v2PresenterV2').then((m) => (typeof m.adsV2PresenterV2Of === 'function' ? m : null)).catch(() => null) // KINEO-APRESENTADOR-V2-1710
} // KINEO-APRESENTADOR-V2-1710
/** KINEO-APRESENTADOR-V2-1710 — o v2 gravado no pedido, valendo agora (interruptor fora de 'off'); null = o ator de antes. Nunca lança. */
async function presenterV2Of(order: Pick<AdsV2OrderRow, 'plan'>): Promise<{ lib: NonNullable<Awaited<ReturnType<typeof presenterV2Lib>>>; v2: NonNullable<AdsV2PresenterPlan['v2']> } | null> { // KINEO-APRESENTADOR-V2-1710
  const lib = await presenterV2Lib() // KINEO-APRESENTADOR-V2-1710
  const v2 = lib ? lib.adsV2PresenterV2Of(order.plan) : null // KINEO-APRESENTADOR-V2-1710
  return lib && v2 ? { lib, v2 } : null // KINEO-APRESENTADOR-V2-1710
} // KINEO-APRESENTADOR-V2-1710
/**
 * KINEO-APRESENTADOR-V2-1710 — as 4 opções da foto do apresentador voltaram: cópia de cada uma no NOSSO bucket, a checagem "frasco e caixa juntos"
 * KINEO-APRESENTADOR-V2-1710 — (o inventário do juiz; a única que acertou 100% na calibração) em cada uma, a melhor vira a foto do avatar e as 4 ficam
 * KINEO-APRESENTADOR-V2-1710 — gravadas no pedido (plan.presenter.v2.options) para um futuro "Revisar cenas". Checagem fora do ar = a 1ª opção segue.
 */
async function finishPresenterV2Image(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow, urls: readonly string[], pv: NonNullable<Awaited<ReturnType<typeof presenterV2Of>>>): Promise<void> { // KINEO-APRESENTADOR-V2-1710
  const list = urls.slice(0, pv.lib.ADS_V2_PRESENTER_V2_OPTIONS) // KINEO-APRESENTADOR-V2-1710
  const stored = await Promise.all(list.map((u, k) => persistSceneImage({ userId: order.user_id, orderId: order.id, idx: row.idx, attempt: row.attempt, falUrl: u, suffix: pv.lib.adsV2PresenterV2OptionSuffix(k) }))) // KINEO-APRESENTADOR-V2-1710
  const kept = stored.filter((s): s is string => typeof s === 'string' && !!s) // KINEO-APRESENTADOR-V2-1710
  if (kept.length === 0) { if (ageMs(row.updated_at) > ADS_V2_COPY_MAX_MS) await failShot(admin, row, ['image_submitted'], 'image_copy_failed', 'unknown'); return } // KINEO-APRESENTADOR-V2-1710 — a regra de sempre da cópia
  const vis = await lockVision() // KINEO-APRESENTADOR-V2-1710
  const invs = await Promise.all(kept.map((u) => (vis && typeof vis.adsV2InHandInventoryOf === 'function' ? vis.adsV2InHandInventoryOf(u).catch(() => null) : Promise.resolve(null)))) // KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — o inventário de cada opção fica (o retângulo do produto sai dele, sem chamada nova)
  const both = invs.map((inv) => pv.lib.adsV2PresenterV2BothObjects(inv)) // KINEO-APRESENTADOR-V2-1710 — só "frasco e caixa juntos" decide (null = não leu) · KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — a mesma leitura, do inventário guardado
  const handInv = await Promise.all(kept.map((u) => (vis && typeof vis.adsV2PresenterV2HandsRaw === 'function' ? vis.adsV2PresenterV2HandsRaw(u, pv.lib.ADS_V2_PRESENTER_V2_HANDS_QUESTION).then((raw) => pv.lib.adsV2PresenterV2ParseHands(raw)).catch(() => null) : Promise.resolve(null)))) // KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — UMA chamada por opção: as mãos (contagem; cada uma segura o produto?) e a interface de celular
  const hands = handInv.map((h) => pv.lib.adsV2PresenterV2FreeHandOf(h)) // KINEO-APRESENTADOR-V2-AJUSTE-1710 — a mão livre inteira em cada opção (presença; null = não leu) · KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — só 2 mãos confirmadas (uma no produto, outra vazia)
  const phoneUi = handInv.map((h) => pv.lib.adsV2PresenterV2PhoneUiOf(h)) // KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — interface de câmera desenhada: 'yes' descarta; 'unsure' só no log
  const whole = handInv.map((h) => pv.lib.adsV2PresenterV2ProductWholeOf(h)) // KINEO-ADS-BOLA-2110 — o produto inteiro no quadro (a MESMA chamada das mãos)
  const rects = invs.map((inv) => pv.lib.adsV2PresenterV2ProductRect(inv ?? null)) // KINEO-ADS-BOLA-2110 — o retângulo do produto em cada opção (encostado na borda = cortado)
  const pick = pv.lib.adsV2PresenterV2PickWhole({ both, freeHands: hands, phoneUi, productWhole: whole, handCounts: handInv.map((h) => (h ? (typeof h.count === 'number' ? h.count : h.hands.length) : null)), rects, poses: handInv.map((h) => h?.pose ?? null) }) // KINEO-ADS-QUALIDADE-2110 — + a pose (encostando no rosto, altura, segurado, escala) · KINEO-APRESENTADOR-V2-1710 · KINEO-ADS-BOLA-2110 — era PickClean: o produto INTEIRO decide primeiro, depois as 2 mãos (pedido 618a6680: a bola cortada na borda nas 4)
  const chosen = kept[pick.index] ?? kept[0] // KINEO-APRESENTADOR-V2-1710
  const chosenHand = hands[kept.indexOf(chosen)] ?? null // KINEO-APRESENTADOR-V2-AJUSTE-1710
  if (!(await markShot(admin, row, ['image_submitted'], { status: 'image_done', image_url: chosen, prompt: pv.lib.adsV2PresenterV2Performance(chosenHand) }))) return // KINEO-APRESENTADOR-V2-1710 — só quem vence grava as opções · KINEO-APRESENTADOR-V2-AJUSTE-1710 — + a atuação do v2 pela foto escolhida (mão livre = gesto pequeno; senão mãos paradas), na PRÓPRIA linha
  const presenter = adsV2PresenterPlanOf(order.plan) // KINEO-APRESENTADOR-V2-1710
  const options = kept.map((url, k) => ({ url, bothObjects: both[k] ?? null, freeHand: hands[k] ?? null, phoneUi: phoneUi[k] ?? null, productWhole: whole[k] ?? null })) // KINEO-APRESENTADOR-V2-1710 · KINEO-APRESENTADOR-V2-AJUSTE-1710 — + freeHand · KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — + phoneUi · KINEO-ADS-BOLA-2110 — + productWhole
  const productRect = pv.lib.adsV2PresenterV2ProductRect(invs[kept.indexOf(chosen)] ?? null) // KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — o produto na foto escolhida: a frase de tela vai acima dele
  if (order.plan && presenter) { try { await admin.from('ads_v2_orders').update({ plan: { ...order.plan, presenter: { ...presenter, v2: { ...pv.v2, options, chosen: kept.indexOf(chosen), chosenWhy: pick.why, productRect } } } }).eq('id', order.id).eq('status', 'generating') } catch { /* KINEO-APRESENTADOR-V2-1710 — as opções são para revisão: falhar aqui não para o pedido */ } } // KINEO-APRESENTADOR-V2-1710 · KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — + productRect
  await writeServerEvent({ name: 'ads_v2_product_locked', userId: order.user_id, path: '/lib/ads/v2Advance', metadata: { order_id: order.id, idx: row.idx, attempt: row.attempt, mode: 'presenter_v2', entry: pv.v2.entryId, options: kept.length, chosen: kept.indexOf(chosen), why: pick.why, both_objects: both, free_hands: hands, phone_ui: phoneUi, hand_counts: handInv.map((h) => (h ? h.hands.length : null)), product_rect: productRect, product_whole: whole, product_at_edge: rects.map((r) => pv.lib.adsV2PresenterV2RectAtEdge(r)), poses: handInv.map((h) => h?.pose ?? null), charged: false } }).catch(() => null) // KINEO-APRESENTADOR-V2-1710 — o evento da trava de sempre (lista fechada), com o modo novo · KINEO-APRESENTADOR-V2-AJUSTE-1710 — + free_hands · KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — + phone_ui, hand_counts, product_rect · KINEO-ADS-BOLA-2110 — a foto inteira no close; o produto inteiro no evento · KINEO-ADS-QUALIDADE-2110 — + a pose de cada opção
} // KINEO-APRESENTADOR-V2-1710
/**
 * KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — a voz do pedido com ~0,6 s de silêncio no fim, SÓ para o Kling (o clipe ganha um fim de boca fechada; voice_url e voice_seconds continuam a fala
 * KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — real, que é onde a montagem corta). Baixa a voz do NOSSO bucket, junta os quadros calados (adsV2PresenterV2PadMp3, pura) e sobe uma cópia. Qualquer
 * KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — falha = null: vai a voz de sempre (o corte cai no limite do clipe, como antes) e o log avisa. Nunca lança.
 */
async function presenterV2TailVoice(order: AdsV2OrderRow, pv: NonNullable<Awaited<ReturnType<typeof presenterV2Of>>>): Promise<{ url: string; seconds: number } | null> { // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
  const src = typeof order.voice_url === 'string' ? order.voice_url.trim() : '' // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
  if (!/^https:\/\/\S+$/i.test(src)) return null // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
  try { // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
    const res = await fetch(src, { signal: AbortSignal.timeout(15_000) }) // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
    if (!res.ok) throw new Error(`voice_fetch_${res.status}`) // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
    const padded = pv.lib.adsV2PresenterV2PadMp3(new Uint8Array(await res.arrayBuffer()), pv.lib.ADS_V2_PRESENTER_V2_TAIL_SILENCE_SECONDS) // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
    if (!padded) throw new Error('voice_not_mp3') // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
    return { url: await uploadVoiceoverToSupabase(order.user_id, Buffer.from(padded.bytes)), seconds: padded.addedSeconds } // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
  } catch (e) { // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
    console.warn(`[ads-v2] silêncio do fim da voz do apresentador v2 falhou order=${order.id}:`, e instanceof Error ? e.message : String(e)) // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
    return null // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
  } // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
} // KINEO-APRESENTADOR-V2-AJUSTE-3-1710
/** KINEO-ADS-PRODUTO-NA-MAO-1610 — o interruptor do lado servidor (lib/ads/v2ProductInHandServer.ts, import dinâmico; falha = desligado). */
function inHandEnabled(userId: string): Promise<boolean> { // KINEO-ADS-PRODUTO-NA-MAO-1610
  return import('@/lib/ads/v2ProductInHandServer').then((m) => m.adsV2InHandEnabled(userId)).catch(() => false) // KINEO-ADS-PRODUTO-NA-MAO-1610
} // KINEO-ADS-PRODUTO-NA-MAO-1610
/** KINEO-ADS-PRODUTO-NA-MAO-1610 — a marca do plano novo neste plano gravado (o enquadramento e a foto real do fallback), ou null. Leitura síncrona e mínima. */
function inHandTagOf(order: Pick<AdsV2OrderRow, 'plan'>, idx: number): { frame: string; fallbackUrl: string; object: 'bottle' | 'box' | null } | null { // KINEO-ADS-PRODUTO-NA-MAO-1610 · KINEO-ADS-MAO-AJUSTE-3-1610 — + object (foto com frasco + caixa: o objeto único do plano)
  const s = Array.isArray(order.plan?.shots) ? order.plan!.shots.find((x) => x.idx === idx) : undefined // KINEO-ADS-PRODUTO-NA-MAO-1610
  const tag = s ? (s as { inHand?: { frame?: unknown; fallbackUrl?: unknown; object?: unknown } }).inHand : undefined // KINEO-ADS-PRODUTO-NA-MAO-1610 · KINEO-ADS-MAO-AJUSTE-3-1610 — + object
  return tag && typeof tag.frame === 'string' && typeof tag.fallbackUrl === 'string' && /^https:\/\/\S+$/i.test(tag.fallbackUrl.trim()) ? { frame: tag.frame, fallbackUrl: tag.fallbackUrl.trim(), object: tag.object === 'bottle' || tag.object === 'box' ? tag.object : null } : null // KINEO-ADS-PRODUTO-NA-MAO-1610 · KINEO-ADS-MAO-AJUSTE-3-1610 — + object
} // KINEO-ADS-PRODUTO-NA-MAO-1610
/** KINEO-ADS-MAO-JUIZ-1610 — os recortes do produto na mão (lib/ads/v2ProductInHandCrop.ts, servidor) por import DINÂMICO: falha = sem recorte (as fotos inteiras, como antes). */
function inHandCropLib() { // KINEO-ADS-MAO-JUIZ-1610
  return import('@/lib/ads/v2ProductInHandCrop').then((m) => (typeof m.adsV2InHandCropper === 'function' ? m : null)).catch(() => null) // KINEO-ADS-MAO-JUIZ-1610
} // KINEO-ADS-MAO-JUIZ-1610
/**
 * KINEO-ADS-MAO-JUIZ-1610 — a vaga de packshot deste anúncio já está tomada? Conta os OUTROS planos de gente que já estão no packshot do cliente
 * KINEO-ADS-MAO-JUIZ-1610 — (image_url = a foto real do fallback) MAIS os de idx MENOR ainda decidindo a 3ª foto (reason = sem rótulo, sem foto aceita):
 * KINEO-ADS-MAO-JUIZ-1610 — no T1 a6144352 os 4 planos chegaram juntos à 3ª foto (as consultas correm em paralelo) e todos leriam 0. O de menor idx tem a
 * KINEO-ADS-MAO-JUIZ-1610 — preferência; os outros ficam com a melhor foto. null = a leitura falhou (o passo cai no packshot de antes).
 */
async function inHandPackshotsUsed(admin: SupabaseClient, order: AdsV2OrderRow, idx: number, noLabelReason: string): Promise<number | null> { // KINEO-ADS-MAO-JUIZ-1610
  const r = await admin.from('ads_v2_shots').select('idx, image_url, reason, status').eq('order_id', order.id) // KINEO-ADS-MAO-JUIZ-1610
  if (r.error || !Array.isArray(r.data)) return null // KINEO-ADS-MAO-JUIZ-1610
  const seen = new Set<number>() // KINEO-ADS-MAO-JUIZ-1610
  for (const s of r.data as { idx: number; image_url: string | null; reason: string | null; status: string }[]) { // KINEO-ADS-MAO-JUIZ-1610
    const t = s.idx === idx ? null : inHandTagOf(order, s.idx) // KINEO-ADS-MAO-JUIZ-1610
    if (t && (s.image_url === t.fallbackUrl || (s.idx < idx && s.reason === noLabelReason && !s.image_url && (s.status === 'pending' || s.status === 'image_submitted')))) seen.add(s.idx) // KINEO-ADS-MAO-JUIZ-1610
  } // KINEO-ADS-MAO-JUIZ-1610
  return seen.size // KINEO-ADS-MAO-JUIZ-1610
} // KINEO-ADS-MAO-JUIZ-1610
/** KINEO-ADS-PRODUTO-NA-MAO-1610 — a foto da cena do plano novo voltou: cópia no NOSSO bucket, o juiz compara o produto com a foto real e decide (fica · refaz · sem rótulo · foto real). */
async function finishInHandImage(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow, falUrl: string): Promise<void> { // KINEO-ADS-PRODUTO-NA-MAO-1610
  const tag = inHandTagOf(order, row.idx) // KINEO-ADS-PRODUTO-NA-MAO-1610
  const planned = order.plan?.shots?.find((s) => s.idx === row.idx) // KINEO-ADS-PRODUTO-NA-MAO-1610
  const stored = await persistSceneImage({ userId: order.user_id, orderId: order.id, idx: row.idx, attempt: row.attempt, falUrl }) // KINEO-ADS-PRODUTO-NA-MAO-1610
  if (!stored) { if (ageMs(row.updated_at) > ADS_V2_COPY_MAX_MS) await failShot(admin, row, ['image_submitted'], 'image_copy_failed', 'unknown'); return } // KINEO-ADS-PRODUTO-NA-MAO-1610 — a regra de sempre da cópia
  const ih = await inHandLib() // KINEO-ADS-PRODUTO-NA-MAO-1610
  const productUrl = planned?.referenceUrls?.[0] ?? null // KINEO-ADS-PRODUTO-NA-MAO-1610 — a 1ª referência é a foto REAL (a original, sem o corte do formato)
  const cropFn = ih && productUrl ? await inHandCropLib().then((m) => (m ? m.adsV2InHandCropper({ userId: order.user_id, cacheKey: order.id, productUrl }) : undefined)) : undefined // KINEO-ADS-MAO-JUIZ-1610 — a fidelidade compara os RECORTES (o real só com o objeto do plano × o gerado)
  const verdict = ih && productUrl ? await lockVision().then((v) => (v && typeof v.adsV2InHandLabelJudge === 'function' ? v.adsV2InHandLabelJudge(productUrl, stored, undefined, tag?.object ?? null, undefined, cropFn) : null)).catch(() => null) : null // KINEO-ADS-MAO-JUIZ-1610 — o juiz em 2 etapas (inventário + fidelidade) · KINEO-ADS-PRODUTO-NA-MAO-1610 · KINEO-ADS-MAO-AJUSTE-3-1610 — + o objeto único (os dois juntos = reprova) e a pessoa extra
  let step = ih ? ih.adsV2InHandJudgeStep({ verdict, previousReason: row.reason }) : 'keep' // KINEO-ADS-PRODUTO-NA-MAO-1610 — sem a lib ou sem juiz: a foto segue · KINEO-ADS-MAO-JUIZ-1610 — let (o teto do packshot abaixo)
  const softOnly = !!ih && typeof ih.adsV2InHandSoftOnly === 'function' && ih.adsV2InHandSoftOnly(verdict) // KINEO-ADS-MAO-JUIZ-1610 — reprovou SÓ em "both_objects"/"extra_person" (rótulo e produto certos)
  let packshotsUsed: number | null = null // KINEO-ADS-MAO-JUIZ-1610
  if (ih && step === 'product_photo' && typeof ih.adsV2InHandSoftOnly === 'function') { packshotsUsed = await inHandPackshotsUsed(admin, order, row.idx, ih.ADS_V2_IN_HAND_NO_LABEL_REASON); step = ih.adsV2InHandJudgeStep({ verdict, previousReason: row.reason, packshotsUsed }) } // KINEO-ADS-MAO-JUIZ-1610 — no máximo 1 plano de gente vira packshot por anúncio; leitura que falhou = null (o packshot de antes)
  const judged = () => writeServerEvent({ name: 'ads_v2_product_locked', userId: order.user_id, path: '/lib/ads/v2Advance', metadata: { order_id: order.id, idx: row.idx, attempt: row.attempt, mode: 'in_hand', frame: tag?.frame ?? null, ...(tag?.object ? { object: tag.object } : {}), try: ih ? ih.adsV2InHandTry(row.reason) : null, verdict: verdict ? { ok: verdict.ok, fails: verdict.fails, ...(verdict.unsure?.length ? { unsure: verdict.unsure } : {}), ...(typeof verdict.crop === 'boolean' ? { crop: verdict.crop } : {}) } : null, step, ...(step === 'best' ? { best: softOnly ? 'soft_only' : 'packshot_cap' } : {}), ...(packshotsUsed !== null ? { packshots_used: packshotsUsed } : {}), charged: false } }).catch(() => null) // KINEO-ADS-PRODUTO-NA-MAO-1610 · KINEO-ADS-MAO-AJUSTE-3-1610 — + object no evento · KINEO-ADS-MAO-JUIZ-1610 — + best (por quê) e packshots_used
  if (step === 'keep') { if (await markShot(admin, row, ['image_submitted'], { status: 'image_done', image_url: stored })) await judged(); return } // KINEO-ADS-PRODUTO-NA-MAO-1610
  if (step === 'best') { if (await markShot(admin, row, ['image_submitted'], { status: 'image_done', image_url: stored })) { await judged(); await shotFallbackEvent(order, row, { to: 'best_photo', reason: softOnly ? 'in_hand_soft' : 'in_hand_packshot_cap', fails: verdict ? verdict.fails : [] }) } return } // KINEO-ADS-MAO-JUIZ-1610 — a melhor foto (esta) em vez do packshot
  if (ih && (step === 'retry' || step === 'no_label')) { // KINEO-ADS-PRODUTO-NA-MAO-1610 — nova foto (a régua da refação da trava: pending sem carimbo)
    const reason = step === 'retry' ? ih.ADS_V2_IN_HAND_RETRY_REASON : ih.ADS_V2_IN_HAND_NO_LABEL_REASON // KINEO-ADS-PRODUTO-NA-MAO-1610
    if (await markShot(admin, row, ['image_submitted'], { status: 'pending', image_request_id: null, image_submit_claimed_at: null, reason })) { await judged(); await shotFallbackEvent(order, row, { to: step === 'retry' ? 'scene_retry' : 'no_label', reason }) } // KINEO-ADS-PRODUTO-NA-MAO-1610
    return // KINEO-ADS-PRODUTO-NA-MAO-1610
  } // KINEO-ADS-PRODUTO-NA-MAO-1610
  if (tag && (await markShot(admin, row, ['image_submitted'], { status: 'image_done', image_url: tag.fallbackUrl, reason: null }))) { await judged(); await shotFallbackEvent(order, row, { to: 'product_photo', reason: 'in_hand_label' }) } // KINEO-ADS-PRODUTO-NA-MAO-1610 — a foto real do produto (o fallback de sempre)
} // KINEO-ADS-PRODUTO-NA-MAO-1610

// ── transições de um plano (todas condicionais ao status de origem) ──────────────────────────────────────────────
async function markShot(admin: SupabaseClient, row: AdsV2ShotRow, from: readonly string[], patch: Record<string, unknown>, stillNull?: 'submit_claimed_at' | 'image_submit_claimed_at'): Promise<boolean> {
  let q = admin.from('ads_v2_shots').update(patch).eq('id', row.id).in('status', from as string[])
  // Carimbo de envio: só vence quem o encontra VAZIO (status sozinho não basta: o 1º ainda está esperando a fal).
  if (stillNull) q = q.is(stillNull, null)
  const r = await q.select('id').maybeSingle()
  return !r.error && !!r.data
}
function failShot(admin: SupabaseClient, row: AdsV2ShotRow, from: readonly string[], reason: string, reasonClass: ReasonClass | string): Promise<boolean> {
  return markShot(admin, row, from, { status: 'failed', reason: reason.slice(0, 200), reason_class: reasonClass })
}

// ── envio (tela, cron e /start) ───────────────────────────────────────────────────────────────────────────────────
/** Plano que nunca passa por IA: `text` (foto parada com zoom) e `user_video` (o vídeo do próprio cliente). */
function neverAi(r: Pick<AdsV2ShotRow, 'kind'>): boolean {
  return r.kind === 'text' || r.kind === 'user_video'
}
function needsImage(r: AdsV2ShotRow): boolean {
  return !neverAi(r) && r.source === 'generated_scene' && !r.image_url && r.status === 'pending' && !r.image_submit_claimed_at
}
function needsVideo(r: AdsV2ShotRow): boolean {
  return !neverAi(r) && !!r.engine && !!r.image_url && (r.status === 'pending' || r.status === 'image_done') && !r.submit_claimed_at
}

/**
 * KINEO-ADS-3-VARIACOES-2026-09-30 — o still da MESMA cena (mesmo idx) na variação A: o estado do pedido A e a imagem
 * mais nova já copiada para o nosso bucket. Leitura que falha = 'unknown' (espera, nunca "a A morreu").
 */
async function loadAnchorStill(admin: SupabaseClient, anchorOrderId: string, userId: string, idx: number): Promise<{ status: string | null; imageUrl: string | null }> {
  const o = await admin.from('ads_v2_orders').select('status').eq('id', anchorOrderId).eq('user_id', userId).maybeSingle()
  if (o.error) return { status: 'unknown', imageUrl: null }
  if (!o.data) return { status: null, imageUrl: null }
  const status = String((o.data as { status: string }).status)
  const s = await admin.from('ads_v2_shots').select('image_url, attempt').eq('order_id', anchorOrderId).eq('idx', idx).not('image_url', 'is', null).order('attempt', { ascending: false }).limit(1)
  if (s.error) return { status: 'unknown', imageUrl: null }
  const url = ((s.data ?? []) as { image_url: string | null }[])[0]?.image_url ?? null
  return { status, imageUrl: url }
}

async function submitImageFor(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow): Promise<void> {
  // KINEO-ADS-3-VARIACOES-2026-09-30 — variação B/C com gente: a MESMA gente da A. Espera o still da A (ANTES de
  // carimbar: esperar não gasta nada); pedido comum e variação A nunca entram aqui (tag nula ou slot 'A').
  const tag = variationTagOf(order.brief)
  let anchorUrl: string | null = null
  let anchorOutcome: string | null = null
  if (tag && tag.slot !== 'A' && row.kind === 'people' && row.source === 'generated_scene') {
    const anchor = await loadAnchorStill(admin, tag.anchor_order_id, order.user_id, row.idx)
    const d = adsV2AnchorDecision({ slot: tag.slot, shotKind: row.kind, shotSource: row.source, anchorOrderStatus: anchor.status, anchorImageUrl: anchor.imageUrl, waitedMs: ageMs(order.started_at) })
    if (d.kind === 'wait') return
    if (d.kind === 'use') anchorUrl = d.url
    anchorOutcome = d.kind === 'use' ? 'used' : `skipped:${d.reason}`
  }
  // Trava: só quem grava o carimbo envia (tela e cron juntos nunca mandam a mesma cena duas vezes).
  const claimed = await markShot(admin, row, ['pending'], { image_submit_claimed_at: nowIso() }, 'image_submit_claimed_at')
  if (!claimed) return
  const planned = order.plan?.shots?.find((s) => s.idx === row.idx)
  // KINEO-ATOR-ANUNCIO-2026-10-09 — a foto do ator: o prompt fixo dele e a foto do PRODUTO do cliente como única referência.
  const actor = row.kind === ADS_V2_PRESENTER_KIND ? adsV2PresenterPlanOf(order.plan) : null
  const pv = actor ? await presenterV2Of(order) : null // KINEO-APRESENTADOR-V2-1710 — o apresentador v2: o retrato + a foto real (2 referências), o prompt de boca neutra e 4 opções
  const basePrompt = actor ? (pv ? pv.v2.prompt : actor.actorPrompt) : planned?.scenePrompt ?? null // KINEO-APRESENTADOR-V2-1710
  const baseRefs = actor ? (pv ? pv.lib.adsV2PresenterV2Refs(pv.v2, pv.lib.adsV2PresenterV2ProductSource(actor) ?? actor.productUrl) : [actor.productUrl]) : planned?.referenceUrls ?? [] // KINEO-APRESENTADOR-V2-1710 · KINEO-ADS-BOLA-2110 — o v2 recebe a foto INTEIRA do produto (o recorte 9:16 cortava a bola dos dois lados)
  // O still da A entra como ÚLTIMA referência (as fotos do cliente continuam sendo a referência do lugar e do produto).
  const prompt = basePrompt && anchorUrl ? `${basePrompt} ${ADS_V2_SAME_PERSON_LINE}` : basePrompt
  const refs = anchorUrl && baseRefs.length > 0 ? [...baseRefs, anchorUrl] : baseRefs
  if (anchorOutcome) {
    await writeServerEvent({ name: 'ads_v2_variation_anchor', userId: order.user_id, path: '/lib/ads/v2Advance', metadata: { order_id: order.id, group_id: tag?.group_id ?? null, slot: tag?.slot ?? null, idx: row.idx, outcome: anchorOutcome } })
  }
  if (!prompt || refs.length === 0) {
    await failShot(admin, row, ['pending'], 'scene_without_prompt_or_reference', 'local_policy_gate')
    return
  }
  const inHand = inHandTagOf(order, row.idx) // KINEO-ADS-PRODUTO-NA-MAO-1610 — o plano novo: a foto REAL do produto é a 1ª referência e a pessoa o segura (sem esboço, sem colagem)
  const ihLib = inHand ? await inHandLib() : null // KINEO-ADS-PRODUTO-NA-MAO-1610
  if (inHand && (!ihLib || !(await inHandEnabled(order.user_id)))) { if (await markShot(admin, row, ['pending'], { status: 'image_done', image_url: inHand.fallbackUrl })) await shotFallbackEvent(order, row, { to: 'product_photo', reason: ihLib ? 'in_hand_off' : 'in_hand_lib' }); return } // KINEO-ADS-PRODUTO-NA-MAO-1610 — desligado para a conta = a foto real do produto
  // KINEO-ADS-FIEL-1510 — TRAVA DO PRODUTO: o ESBOÇO (recorte real no lugar, sobre cinza) vira a 1ª referência e a cena volta em PNG
  // KINEO-ADS-FIEL-1510 — para o recorte ser colado de novo sem perda. Falhou o recorte/esboço = o plano anima a FOTO REAL do produto
  // KINEO-ADS-FIEL-1510 — (no ator, que precisa do rosto, o caminho de antes). Sem trava (ou desligada para a conta) = nada muda.
  let sendPrompt = prompt // KINEO-ADS-FIEL-1510
  let sendRefs = refs // KINEO-ADS-FIEL-1510
  const lock = pv ? null : adsV2LockOf(order, row) // KINEO-ADS-FIEL-1510 · KINEO-APRESENTADOR-V2-1710 — o apresentador v2 não passa pela colagem (a foto real é a 2ª referência)
  const srv = lock ? await lockServer() : null // KINEO-ADS-FIEL-1510
  if (lock && srv && (await srv.adsV2ProductLockEnabled(order.user_id).catch(() => false))) { // KINEO-ADS-FIEL-1510
    try { // KINEO-ADS-FIEL-1510
      const layout = await srv.adsV2PrepareLockedScene({ userId: order.user_id, orderId: order.id, idx: row.idx, attempt: row.attempt, lock, format: adsV2PlanFormat(order.plan) }) // KINEO-ADS-FIEL-1510
      sendPrompt = lock.mode === 'scene' ? adsV2LockedScenePrompt({ sceneIdx: row.movement_variant, setting: adsV2SettingFromPrompt(planned?.scenePrompt), format: adsV2PlanFormat(order.plan) }) : adsV2ProductLockScenePrompt(prompt, lock.mode) // KINEO-ADS-FIEL-1510 · KINEO-ADS-FIEL-2-1510 — cena de gente: SEM produto, superfície vazia + a proibição
      sendRefs = lock.mode === 'scene' ? [layout, ...adsV2LockSceneRefs({ refs, ids: planned?.referenceFootageIds ?? null, photos: order.photos, lockUrl: lock.url })] : [layout, ...refs] // KINEO-ADS-FIEL-1510 · KINEO-ADS-FIEL-2-1510 — o modelo nunca vê a foto do produto
    } catch (e) { // KINEO-ADS-FIEL-1510
      const why = `lock_prepare:${e instanceof Error ? e.message : String(e)}`.slice(0, 160) // KINEO-ADS-FIEL-1510
      if (lock.mode === 'actor') await shotFallbackEvent(order, row, { to: 'unlocked', reason: why }) // KINEO-ADS-FIEL-1510
      else { if (await markShot(admin, row, ['pending'], { status: 'image_done', image_url: lock.url })) await shotFallbackEvent(order, row, { to: 'product_photo', reason: why }); return } // KINEO-ADS-FIEL-1510
    } // KINEO-ADS-FIEL-1510
  } // KINEO-ADS-FIEL-1510
  if (lock && lock.mode === 'scene' && sendRefs !== refs) sendPrompt = adsV2LockedScenePromptAt({ sceneIdx: row.movement_variant, setting: adsV2SettingFromPrompt(planned?.scenePrompt), format: adsV2PlanFormat(order.plan), side: lockSideOf(order, row) }) // KINEO-ADS-FIEL-4-1510 — a cena já nasce com o CANTO reservado vazio (o MESMO lado em que o recorte será colado) e a gente na metade oposta
  if (inHand && ihLib && inHand.object && sendRefs.length > 0) { const refUrl = await inHandCropLib().then((m) => (m ? m.adsV2InHandReferenceCrop({ userId: order.user_id, cacheKey: order.id, productUrl: sendRefs[0], object: inHand.object }) : null)).catch(() => null); if (refUrl) sendRefs = [refUrl, ...sendRefs.slice(1)] } // KINEO-ADS-MAO-JUIZ-1610 — o que entra na referência entra na cena: o plano da caixa recebe o recorte SÓ da caixa (o do frasco, só o frasco); falhou = a foto inteira
  let outcome
  if (inHand && ihLib && row.reason === ihLib.ADS_V2_IN_HAND_NO_LABEL_REASON) sendPrompt = `${ihLib.adsV2InHandScenePrompt({ frame: 'no_label', settingLine: ihLib.adsV2InHandSettingFrom(planned?.scenePrompt), format: adsV2PlanFormat(order.plan), extraRefs: (planned?.referenceUrls?.length ?? 0) > 1, singleProduct: typeof planned?.scenePrompt === 'string' && planned.scenePrompt.includes(ihLib.ADS_V2_IN_HAND_SINGLE_PRODUCT), object: inHand.object })}${anchorUrl ? ` ${ADS_V2_SAME_PERSON_LINE}` : ''}` // KINEO-ADS-PRODUTO-NA-MAO-1610 — o juiz reprovou 2 vezes: o enquadramento sem o rótulo de frente · KINEO-ADS-MAO-AJUSTE-1610 — + um produto só (como no pedido gravado) · KINEO-ADS-MAO-AJUSTE-3-1610 — + o objeto único do plano
  try {
    outcome = await submitSceneImage({ prompt: qualidadeDoPlanoAdsV2(order.plan, row.kind, sendPrompt).prompt, referenceUrls: sendRefs, ...(adsV2PlanFormat(order.plan) !== '9:16' ? { aspect: adsV2PlanFormat(order.plan) } : {}), ...(sendRefs !== refs || inHand ? { outputFormat: 'png' as const } : {}), ...(pv ? { numImages: 4 as const } : {}) }, { userId: order.user_id, orderId: order.id }) // KINEO-APRESENTADOR-V2-1710 — + as 4 opções do apresentador // KINEO-ADS-MELHORIAS-1410 — a cena criada no formato do anúncio · KINEO-ADS-FIEL-1510 — com a trava: o esboço + PNG · KINEO-ADS-MAO-JUIZ-1610 — + o produto na mão em PNG (o juiz recorta o produto gerado) // KINEO-QUALIDADE-TODOS-MOTORES-2910
  } catch (e) {
    // buildSceneImageInput recusou (nada saiu daqui): recusa NOSSA, não refazer.
    await failShot(admin, row, ['pending'], `scene_input_invalid:${e instanceof Error ? e.message : String(e)}`, 'local_policy_gate')
    return
  }
  if (outcome.kind === 'accepted') {
    await markShot(admin, row, ['pending'], { status: 'image_submitted', image_request_id: outcome.requestId })
  } else if (outcome.kind === 'ambiguous') {
    await markShot(admin, row, ['pending'], { status: 'ambiguous', reason: 'image_submit_ambiguous', reason_class: outcome.reasonClass })
    // Resposta tardia ainda nesta lambda: grava o id (o job existe; nada é reenviado).
    void outcome.late.then(async (id) => {
      if (id) await admin.from('ads_v2_shots').update({ status: 'image_submitted', image_request_id: id, reason: null }).eq('id', row.id).eq('status', 'ambiguous').is('image_request_id', null)
    }).catch(() => {})
  } else {
    await failShot(admin, row, ['pending'], `image_submit_rejected:${outcome.status ?? 'none'}`, outcome.reasonClass)
  }
}

async function submitVideoFor(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow): Promise<void> {
  // REGRA DURA: texto e o vídeo do cliente nunca passam por IA de vídeo — nem por engano de linha (engine nulo também não sai).
  if (neverAi(row) || !row.engine) return
  const engine = row.engine
  const claimed = await markShot(admin, row, ['pending', 'image_done'], { submit_claimed_at: nowIso() }, 'submit_claimed_at')
  if (!claimed) return
  // KINEO-QUALIDADE-TODOS-MOTORES-2910 — conditional video claim owns one observation; no retry or new fal image.
  if (row.image_url) {
    const expected = order.plan?.shots.find(s => s.idx === row.idx)?.scenePrompt || videoPromptOf(order, row)
    const judged = await julgarStillAdsV2({ plan: order.plan, kind: row.kind, indice: row.idx, url: row.image_url, prompt: expected })
    await writeServerEvent({ name: 'ads_v2_film_quality', userId: order.user_id, path: '/lib/ads/v2Advance', metadata: { order_id: order.id, idx: row.idx, attempt: row.attempt, ...judged.relato } }).catch(() => null)
  }
  const pv = engine === 'kling_avatar' && row.kind === ADS_V2_PRESENTER_KIND ? await presenterV2Of(order) : null // KINEO-APRESENTADOR-V2-AJUSTE-1710 — o apresentador v2: a atuação dele e o motor PRO
  const tail = pv ? await presenterV2TailVoice(order, pv) : null // KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — o áudio do motor com ~0,6 s de silêncio no fim (null = a voz de sempre)
  let input: Record<string, unknown>
  try {
    // KINEO-ESTILOS-PRODUTO-2026-10-09 — o efeito sai da chave gravada no plano do pedido (só o 'pixverse_effect' a usa).
    // KINEO-ATOR-ANUNCIO-2026-10-09 — o ator leva a voz do anúncio (só ele usa audioUrl; sem voz https, recusa local).
    input = buildShotInput(engine, { imageUrl: row.image_url ?? '', prompt: qualidadeDoPlanoAdsV2(order.plan, row.kind, pv ? pv.lib.adsV2PresenterV2PerformanceOf(row.prompt) : videoPromptOf(order, row), true).prompt, audioUrl: tail ? tail.url : order.voice_url ?? '', effect: adsV2ShotEffect(order.plan, row.idx) }) as unknown as Record<string, unknown> // KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — tail = a voz com o silêncio do fim (só o v2) · KINEO-ADS-FIEL-1510 — videoPromptOf: sem trava = row.prompt ?? '' (o de sempre) · KINEO-APRESENTADOR-V2-AJUSTE-1710 — o v2 nunca leva a atuação de 09/10 ("upbeat… visible-hand gestures") // KINEO-QUALIDADE-TODOS-MOTORES-2910
    if (pv) input = pv.lib.adsV2PresenterV2AvatarInput(input) // KINEO-APRESENTADOR-V2-AJUSTE-1710 — negative prompt só se o motor aceitar (hoje não: o mesmo corpo)
    if (engine === 'kling_o3' && inHandTagOf(order, row.idx)) { const ih = await inHandLib(); if (ih) input = ih.adsV2InHandKlingInput({ imageUrl: row.image_url ?? '', prompt: qualidadeDoPlanoAdsV2(order.plan, row.kind, videoPromptOf(order, row), true).prompt, cutStart: num(row.cut_start), cutSeconds: num(row.cut_seconds) }) as unknown as Record<string, unknown> } // KINEO-ADS-PRODUTO-NA-MAO-1610 — plano novo: 3 s · KINEO-ADS-MAO-AJUSTE-1610 — SEM quadro final (o end_image_url congelava a pessoa) · KINEO-ADS-MAO-AJUSTE-3-1610 — a duração pelo trecho (3 s; 4 s nos planos de 3,1 s) // KINEO-QUALIDADE-TODOS-MOTORES-2910
    if (engine === 'seedance_20_fast' && adsV2PlanFormat(order.plan) === '1:1') input = { ...input, aspect_ratio: adsV2SeedanceAspect('1:1') } // KINEO-ADS-MELHORIAS-1410 — o herói do Premium QUADRADO sai em 1:1 (o schema da fal aceita; 4:5 não existe lá e o /plan recusa antes)
  } catch (e) {
    // O efeito recusado AQUI não mata o anúncio: 'invalid_payload' entra na refação automática e, na 3ª tentativa, a
    // reserva H3 anima a mesma foto com o prompt de movimento normal. Nos motores de antes, a recusa local segue terminal.
    await failShot(admin, row, ['pending', 'image_done'], `shot_input_invalid:${e instanceof Error ? e.message : String(e)}`, engine === 'pixverse_effect' ? 'invalid_payload' : 'local_policy_gate')
    return
  }
  const spec = ADS_V2_ENGINES[engine]
  // KINEO-ATOR-ANUNCIO-2026-10-09 — o ator gera a duração da VOZ (o custo real dele); os outros motores, a do catálogo.
  const genSeconds = engine === 'kling_avatar' ? Math.round(((num(order.voice_seconds) ?? spec.genSeconds) + (tail ? tail.seconds : 0)) * 1000) / 1000 : spec.genSeconds // KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — + o silêncio do fim (o motor cobra o áudio inteiro)
  const slug = pv ? pv.lib.ADS_V2_PRESENTER_V2_ENGINE_SLUG : spec.slug // KINEO-APRESENTADOR-V2-AJUSTE-1710 — o v2 no Kling AI Avatar v2 PRO (1080p); a fila da fal consulta pelo app (fal-ai/kling-video): o poll de sempre lê
  const usdPerSecond = pv ? pv.lib.ADS_V2_PRESENTER_V2_USD_PER_SECOND : spec.usdPerSecond // KINEO-APRESENTADOR-V2-AJUSTE-1710
  const outcome = await submitShotOnce(slug, input, { userId: order.user_id, orderId: order.id }) // KINEO-APRESENTADOR-V2-AJUSTE-1710 — era spec.slug
  if (outcome.kind === 'accepted') {
    await markShot(admin, row, ['pending', 'image_done'], {
      status: 'submitted',
      request_id: outcome.requestId,
      submitted_at: nowIso(),
      gen_seconds: genSeconds,
      usd: Math.round(usdPerSecond * genSeconds * 10000) / 10000, // KINEO-APRESENTADOR-V2-AJUSTE-1710 — o preço do motor que saiu (o PRO no v2)
    })
  } else if (outcome.kind === 'ambiguous') {
    await markShot(admin, row, ['pending', 'image_done'], { status: 'ambiguous', reason: 'submit_ambiguous', reason_class: outcome.reasonClass, submitted_at: nowIso() })
    void outcome.late.then(async (id) => {
      if (id) await admin.from('ads_v2_shots').update({ status: 'submitted', request_id: id, reason: null }).eq('id', row.id).eq('status', 'ambiguous').is('request_id', null)
    }).catch(() => {})
  } else {
    await failShot(admin, row, ['pending', 'image_done'], `submit_rejected:${outcome.status ?? 'none'}`, outcome.reasonClass)
  }
}

/**
 * Envia o que está pronto para sair: imagens das cenas criadas (antes do vídeo) e vídeos. Concorrência moderada:
 * Kling O3 em série com pausa curta; Seedance/H3/Nano Banana em lotes de 3. Para de abrir envio novo no prazo.
 */
export async function dispatchAdsV2Shots(admin: SupabaseClient, order: AdsV2OrderRow, deadlineMs: number): Promise<number> {
  if ((order.plan as { cena?: { plan?: { marker?: string } } } | null)?.cena?.plan?.marker === 'KINEO-ADS-CENA-2110') return 0 // KINEO-ADS-CENA-2110 — nenhuma cena envia planos pelo motor legado
  // Pedido que já falhou/entregou (outra lambda venceu entre a leitura e aqui) não manda NADA à fal.
  if (order.status !== 'generating') return 0
  const rows = await loadAdsV2Shots(admin, order.id)
  if (!rows) return 0
  const latest = latestShots(rows)
  // KINEO-ATOR-ANUNCIO-2026-10-09 — a foto do ator só sai com a narração ligada; o vídeo dele, só com a voz pronta e
  // dentro do teto (adsV2PresenterVoiceReady). Os planos do anúncio não mudam.
  const images = latest.filter(needsImage).filter((r) => r.kind !== ADS_V2_PRESENTER_KIND || order.narration === true)
    .filter((r) => !adsV2LockOf(order, r) || deadlineMs - Date.now() >= ADS_V2_LOCK_DISPATCH_MIN_MS) // KINEO-ADS-FIEL-1510 — cena com trava (recorte até 45 s) só sai de quem tem fôlego: o /start (60 s) deixa para a tela/cron
  // KINEO-ADS-FIEL-2-1510 — o CLOSE do Premium com a trava ligada para a conta nunca vai ao motor (Seedance/H3 redesenharam tampa, base e
  // KINEO-ADS-FIEL-2-1510 — líquido no QA de 15/10): vira a foto real com zoom de close. Trava desligada / servidor fora = o caminho de antes.
  const closeups = latest.filter((r) => adsV2LockCloseupEligible(r) && !r.submit_claimed_at) // KINEO-ADS-FIEL-2-1510
  const closed = new Set<number>() // KINEO-ADS-FIEL-2-1510
  if (closeups.length > 0) { // KINEO-ADS-FIEL-2-1510
    const srv = await lockServer() // KINEO-ADS-FIEL-2-1510
    if (srv && (await srv.adsV2ProductLockEnabled(order.user_id).catch(() => false))) for (const r of closeups) { await closeupStill(admin, order, r); closed.add(r.idx) } // KINEO-ADS-FIEL-2-1510
  } // KINEO-ADS-FIEL-2-1510
  const videos = latest.filter(needsVideo).filter((r) => r.kind !== ADS_V2_PRESENTER_KIND || adsV2PresenterVoiceReady(order))
    .filter((r) => !closed.has(r.idx)) // KINEO-ADS-FIEL-2-1510 — o close já virou a foto real
  const kling = videos.filter((r) => r.engine === 'kling_o3' || r.engine === 'kling4')
  const others = videos.filter((r) => r.engine !== 'kling_o3' && r.engine !== 'kling4')
  let sent = 0
  const batch = async (list: AdsV2ShotRow[], fn: (r: AdsV2ShotRow) => Promise<void>) => {
    for (let i = 0; i < list.length; i += ADS_V2_BATCH_SIZE) {
      if (Date.now() > deadlineMs) return
      const part = list.slice(i, i + ADS_V2_BATCH_SIZE)
      await Promise.all(part.map((r) => fn(r).catch((e) => console.warn('[ads-v2] envio falhou:', e instanceof Error ? e.message : String(e)))))
      sent += part.length
    }
  }
  await batch(images, (r) => submitImageFor(admin, order, r))
  await batch(others, (r) => submitVideoFor(admin, order, r))
  for (const r of kling) {
    if (Date.now() > deadlineMs) break
    await submitVideoFor(admin, order, r).catch((e) => console.warn('[ads-v2] envio Kling falhou:', e instanceof Error ? e.message : String(e)))
    sent += 1
    await sleep(ADS_V2_KLING_GAP_MS)
  }
  return sent
}
/** KINEO-ADS-FIEL-4-1510 — o lado do canto reservado da cena: pela ORDEM dela entre as cenas travadas do plano (1ª direita, 2ª esquerda…).
 *  A MESMA conta no pedido da imagem e na colagem — é o que faz o recorte cair no canto que a cena deixou vazio. */
function lockSideOf(order: AdsV2OrderRow, row: Pick<AdsV2ShotRow, 'idx'>): AdsV2LockSide { // KINEO-ADS-FIEL-4-1510
  const shots = Array.isArray(order.plan?.shots) ? order.plan!.shots : [] // KINEO-ADS-FIEL-4-1510
  const idxs = shots.filter((s) => adsV2LockOf(order, { idx: s.idx, kind: s.kind })?.mode === 'scene').map((s) => s.idx) // KINEO-ADS-FIEL-4-1510
  return adsV2LockSideFor(adsV2LockSceneOrdinal(idxs, row.idx)) // KINEO-ADS-FIEL-4-1510
} // KINEO-ADS-FIEL-4-1510
/** KINEO-ADS-FIEL-4-1510 — os rostos CRUS que a conferência devolveu nas OUTRAS cenas travadas do pedido (o `seen` do JSON ao lado de cada
 *  quadro): o palpite repetido entre cenas é reconhecido. Melhor esforço: fora do ar = [] (só a regra da caixa redonda vale). Nunca lança. */
async function lockSeenOfSiblings(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow): Promise<AdsV2Box[][]> { // KINEO-ADS-FIEL-4-1510
  try { // KINEO-ADS-FIEL-4-1510
    const r = await admin.from('ads_v2_shots').select('idx,attempt,image_url').eq('order_id', order.id) // KINEO-ADS-FIEL-4-1510
    const urls = ((r.data ?? []) as { idx: number; image_url: string | null }[]).filter((x) => x.idx !== row.idx).map((x) => adsV2LockSidecarUrl(x.image_url)).filter((u): u is string => !!u) // KINEO-ADS-FIEL-4-1510
    const got = await Promise.all(urls.slice(0, 8).map(async (u) => { try { const res = await fetch(u, { signal: AbortSignal.timeout(5_000), cache: 'no-store' }); return res.ok ? adsV2ParseLockSeen(await res.text()) : [] } catch { return [] } })) // KINEO-ADS-FIEL-4-1510
    return got.filter((g) => g.length > 0) // KINEO-ADS-FIEL-4-1510
  } catch { // KINEO-ADS-FIEL-4-1510
    return [] // KINEO-ADS-FIEL-4-1510
  } // KINEO-ADS-FIEL-4-1510
} // KINEO-ADS-FIEL-4-1510
/** KINEO-ADS-FIEL-6-1610 — quantas cenas do plano têm a trava no canto (o denominador do limite global da conferência). */
function lockSceneCount(order: AdsV2OrderRow): number { // KINEO-ADS-FIEL-6-1610
  const shots = Array.isArray(order.plan?.shots) ? order.plan!.shots : [] // KINEO-ADS-FIEL-6-1610
  return shots.filter((s) => adsV2LockOf(order, { idx: s.idx, kind: s.kind })?.mode === 'scene').length // KINEO-ADS-FIEL-6-1610
} // KINEO-ADS-FIEL-6-1610
/** KINEO-ADS-FIEL-6-1610 — as linhas (idx, tentativa) das OUTRAS cenas travadas do pedido; erro = nenhuma. */
async function lockSiblingRows(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow): Promise<{ idx: number; attempt: number }[]> { // KINEO-ADS-FIEL-6-1610
  try { // KINEO-ADS-FIEL-6-1610
    const shots = Array.isArray(order.plan?.shots) ? order.plan!.shots : [] // KINEO-ADS-FIEL-6-1610
    const locked = new Set(shots.filter((s) => adsV2LockOf(order, { idx: s.idx, kind: s.kind })?.mode === 'scene').map((s) => s.idx)) // KINEO-ADS-FIEL-6-1610
    const r = await admin.from('ads_v2_shots').select('idx,attempt').eq('order_id', order.id) // KINEO-ADS-FIEL-6-1610
    return ((r.data ?? []) as { idx: number; attempt: number }[]).filter((x) => x.idx !== row.idx && locked.has(x.idx)).map((x) => ({ idx: x.idx, attempt: x.attempt })) // KINEO-ADS-FIEL-6-1610
  } catch { // KINEO-ADS-FIEL-6-1610
    return [] // KINEO-ADS-FIEL-6-1610
  } // KINEO-ADS-FIEL-6-1610
} // KINEO-ADS-FIEL-6-1610
/**
 * KINEO-ADS-FIEL-4-1510 — a cena de gente com a trava: o recorte REAL vai ao CANTO reservado (lado pela ordem da cena; base no terço de baixo).
 * A conferência ('high') só decide se o canto está ocupado: confiável e com gente no canto = refaz a imagem UMA vez (scene_retry, a mesma régua
 * da Fiel 2) e, de novo, a vaga anima a FOTO REAL do produto. Conferência suspeita ou fora do ar = o canto fica. Falha do servidor = a foto real.
 */
async function finishReservedScene(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow, lock: AdsV2ProductLock, sceneUrl: string, srv: NonNullable<Awaited<ReturnType<typeof lockServer>>>): Promise<'done'> { // KINEO-ADS-FIEL-4-1510
  const side = lockSideOf(order, row) // KINEO-ADS-FIEL-4-1510
  const format = adsV2PlanFormat(order.plan) // KINEO-ADS-FIEL-4-1510
  try { // KINEO-ADS-FIEL-4-1510
    const check = await lockVision().then((v) => (v && typeof v.adsV2SceneCheck === 'function' ? v.adsV2SceneCheck(sceneUrl, format, side) : null)).catch(() => null) // KINEO-ADS-FIEL-4-1510
    const previous = await lockSeenOfSiblings(admin, order, row) // KINEO-ADS-FIEL-4-1510
    const history = typeof srv.adsV2ReadLockChecks === 'function' ? await srv.adsV2ReadLockChecks({ userId: order.user_id, orderId: order.id, rows: await lockSiblingRows(admin, order, row) }) : [] // KINEO-ADS-FIEL-6-1610 — o que a conferência disse nas OUTRAS cenas travadas (repetição e limite global)
    const out = await srv.adsV2FinishReservedScene({ userId: order.user_id, orderId: order.id, idx: row.idx, attempt: row.attempt, lock, format, sceneUrl, side, check, previous, history, totalScenes: lockSceneCount(order), tryN: adsV2LockCheckTry(row.reason) }) // KINEO-ADS-FIEL-4-1510 · KINEO-ADS-FIEL-6-1610 — + o histórico, o total de cenas travadas e a tentativa (1ª ou depois da refação)
    const checkInfo = { trusted: out.trust.trusted, why: out.trust.why, corner_person: check ? check.cornerPerson : null, corner_surface: check ? check.cornerSurface : null, round: !!check && Array.isArray(check.faces) && check.faces.some(adsV2LockBoxRound), top_edge_raw: check && typeof check.topEdgeY === 'number' ? check.topEdgeY : null, corner: out.corner ?? null, people: check && Array.isArray(check.people) ? check.people.length : null, guess: typeof out.guess === 'number' ? out.guess : null } // KINEO-ADS-FIEL-5-1510 — + check.round (caixa na grade de 0,05) e a borda do tampo crua · KINEO-ADS-FIEL-6-1610 — + por que o canto ficou/saiu e quantos corpos · KINEO-ADS-FIEL-7-1610 — + quantas caixas eram chute
    if (out.busy) { // KINEO-ADS-FIEL-4-1510
      if (adsV2LockCornerStep({ busy: true, previousReason: row.reason }) === 'retry') { // KINEO-ADS-FIEL-4-1510
        if (await markShot(admin, row, ['image_submitted'], { status: 'pending', image_request_id: null, image_submit_claimed_at: null, reason: ADS_V2_LOCK_CORNER_REASON })) await shotFallbackEvent(order, row, { to: 'scene_retry', reason: ADS_V2_LOCK_CORNER_REASON, side, problem: out.problem, check: checkInfo }) // KINEO-ADS-FIEL-4-1510
        return 'done' // KINEO-ADS-FIEL-4-1510
      } // KINEO-ADS-FIEL-4-1510
      if (await markShot(admin, row, ['image_submitted'], { status: 'image_done', image_url: lock.url, reason: null })) await shotFallbackEvent(order, row, { to: 'product_photo', reason: 'lock_corner_busy', side, problem: out.problem, check: checkInfo }) // KINEO-ADS-FIEL-4-1510
      return 'done' // KINEO-ADS-FIEL-4-1510
    } // KINEO-ADS-FIEL-4-1510
    if (await markShot(admin, row, ['image_submitted'], { status: 'image_done', image_url: out.url })) { // KINEO-ADS-FIEL-4-1510
      await writeServerEvent({ name: 'ads_v2_product_locked', userId: order.user_id, path: '/lib/ads/v2Advance', metadata: { order_id: order.id, idx: row.idx, attempt: row.attempt, mode: lock.mode, rect: out.rect, shade: out.shade, placement: out.placement, faces: out.faces, check: checkInfo, from_original: !!lock.sourceUrl } }).catch(() => null) // KINEO-ADS-FIEL-4-1510 — placement.source 'reserved' + o que a conferência disse
    } // KINEO-ADS-FIEL-4-1510
    return 'done' // KINEO-ADS-FIEL-4-1510
  } catch (e) { // KINEO-ADS-FIEL-4-1510
    const why = e instanceof Error ? e.message : String(e) // KINEO-ADS-FIEL-4-1510
    if (await markShot(admin, row, ['image_submitted'], { status: 'image_done', image_url: lock.url })) await shotFallbackEvent(order, row, { to: 'product_photo', reason: `lock_finish:${why}`.slice(0, 160) }) // KINEO-ADS-FIEL-4-1510
    return 'done' // KINEO-ADS-FIEL-4-1510
  } // KINEO-ADS-FIEL-4-1510
} // KINEO-ADS-FIEL-4-1510

// ── acompanhamento de um plano ────────────────────────────────────────────────────────────────────────────────────
async function pollOne(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow): Promise<void> {
  const ctx = { userId: order.user_id, orderId: order.id }
  switch (row.status) {
    case 'pending':
    case 'image_done': {
      // Carimbo de envio sem desfecho (a lambda morreu entre o carimbo e o POST): ambíguo vencido depois de 20 min.
      const claim = row.status === 'pending' && row.source === 'generated_scene' && !row.image_url ? row.image_submit_claimed_at : row.submit_claimed_at
      if (claim && ageMs(claim) > ADS_V2_AMBIGUOUS_MAX_MS) await failShot(admin, row, [row.status], 'claim_without_outcome', 'transport_timeout_5xx')
      return
    }
    case 'ambiguous': {
      if (ageMs(row.updated_at) > ADS_V2_AMBIGUOUS_MAX_MS) await failShot(admin, row, ['ambiguous'], `${row.reason ?? 'ambiguous'}_expired`, 'transport_timeout_5xx')
      return
    }
    case 'image_submitted': {
      if (!row.image_request_id) return
      const p = await pollSceneImage(row.image_request_id, ctx)
      if (p.state === 'done' && p.url) {
        if (inHandTagOf(order, row.idx)) { await finishInHandImage(admin, order, row, p.url); return } // KINEO-ADS-PRODUTO-NA-MAO-1610 — o juiz do rótulo antes de virar vídeo
        const pv = row.kind === ADS_V2_PRESENTER_KIND ? await presenterV2Of(order) : null // KINEO-APRESENTADOR-V2-1710
        if (pv) { await finishPresenterV2Image(admin, order, row, p.urls && p.urls.length > 0 ? p.urls : [p.url], pv); return } // KINEO-APRESENTADOR-V2-1710 — as 4 opções: cópia, "frasco e caixa", a melhor
        const lock = adsV2LockOf(order, row) // KINEO-ADS-FIEL-1510 — cena de produto: o recorte REAL colado antes de virar vídeo
        if (lock && (await finishLockedImage(admin, order, row, lock, p.url)) === 'done') return // KINEO-ADS-FIEL-1510
        const stored = await persistSceneImage({ userId: order.user_id, orderId: order.id, idx: row.idx, attempt: row.attempt, falUrl: p.url })
        if (stored) await markShot(admin, row, ['image_submitted'], { status: 'image_done', image_url: stored })
        else if (ageMs(row.updated_at) > ADS_V2_COPY_MAX_MS) await failShot(admin, row, ['image_submitted'], 'image_copy_failed', 'unknown')
      } else if (p.state === 'failed') {
        await failShot(admin, row, ['image_submitted'], 'image_provider_failed', 'unknown')
      } else if (ageMs(row.image_submit_claimed_at ?? row.updated_at) > (row.kind === ADS_V2_PRESENTER_KIND ? Math.max(ADS_V2_SHOT_STUCK_MS, cenaUgcAttemptDeadline(row)) : ADS_V2_FAST_IMAGE_STUCK_MS)) { // KINEO-ADS-FIEL-1510 — prazo curto da imagem (o ator mantém o de antes) // KINEO-ADS-CENA-2110
        if (await markShot(admin, row, ['image_submitted'], { status: 'stuck', reason: 'image_stuck', reason_class: 'unknown' })) cancelAbandoned(row, 'image') // KINEO-ADS-FIEL-1510 — na fila, a fal não cobra
      }
      return
    }
    case 'submitted': {
      let falUrl = row.fal_url
      if (!falUrl) {
        if (!row.request_id || !row.engine) return
        const p = await pollFalJob(ADS_V2_ENGINES[row.engine].slug, row.request_id, 'video', ctx)
        if (p.state === 'failed') { await failShot(admin, row, ['submitted'], 'provider_failed', 'unknown'); return }
        if (p.state !== 'done' || !p.url) {
          const ihLate = inHandTagOf(order, row.idx) // KINEO-ADS-MAO-AJUSTE-1610 — o plano "produto na mão" tem prazo próprio no Kling
          const late = ageMs(row.submitted_at ?? row.updated_at) > (row.kind === ADS_V2_PRESENTER_KIND ? Math.max(ADS_V2_SHOT_STUCK_MS, cenaUgcAttemptDeadline(row)) : row.engine === 'kling4' ? 8 * 60_000 : ihLate && row.engine === 'kling_o3' ? ADS_V2_IN_HAND_VIDEO_STUCK_MS : ADS_V2_FAST_VIDEO_STUCK_MS) // KINEO-ADS-FIEL-1510 — prazo curto por tentativa (o ator mantém o de antes) · KINEO-ADS-MAO-AJUSTE-1610 — Kling do produto na mão: 5 min // KINEO-ADS-CENA-2110
          const again = late && ihLate ? await pollFalJob(ADS_V2_ENGINES[row.engine].slug, row.request_id, 'video', ctx) : null // KINEO-ADS-MAO-AJUSTE-1610 — ANTES do "travado", a fal de novo: COMPLETED = usa o clipe (no T1 pagamos 5 e usamos 1)
          if (again?.state === 'failed') { await failShot(admin, row, ['submitted'], 'provider_failed', 'unknown'); return } // KINEO-ADS-MAO-AJUSTE-1610
          if (again?.state !== 'done' || !again.url) { // KINEO-ADS-MAO-AJUSTE-1610 — nem pronto na 2ª consulta: o travado de sempre
            if (late && (await markShot(admin, row, ['submitted'], { status: 'stuck', reason: 'shot_stuck', reason_class: 'unknown' }))) cancelAbandoned(row, 'video') // KINEO-ADS-FIEL-1510 — job na fila é cancelado
            return
          } // KINEO-ADS-MAO-AJUSTE-1610
          falUrl = again.url // KINEO-ADS-MAO-AJUSTE-1610 — o clipe que ficou pronto no limite do prazo
        } else falUrl = p.url // KINEO-ADS-MAO-AJUSTE-1610 — era `falUrl = p.url` depois do if
        await markShot(admin, row, ['submitted'], { fal_url: falUrl, fal_done_at: nowIso() })
      }
      // A URL da fal expira: o plano só fica 'done' com a cópia no NOSSO bucket e a duração medida no mvhd.
      const copy = await persistShotClip({ userId: order.user_id, orderId: order.id, idx: row.idx, attempt: row.attempt, falUrl })
      if (copy) {
        const need = (num(row.cut_start) ?? 0) + (num(row.cut_seconds) ?? 0) + 0.25
        if (copy.measuredSeconds + 1e-6 < need) {
          await failShot(admin, row, ['submitted'], `clip_too_short:${copy.measuredSeconds}<${need}`, 'unknown')
          return
        }
        await markShot(admin, row, ['submitted'], { status: 'done', stored_url: copy.storedUrl, measured_seconds: copy.measuredSeconds, reason: null })
      } else if (ageMs(row.fal_done_at ?? nowIso()) > ADS_V2_COPY_MAX_MS) {
        await failShot(admin, row, ['submitted'], 'clip_copy_failed', 'unknown')
      }
      return
    }
    default:
      return
  }
}

/**
 * Plano que falhou por culpa do fornecedor ganha nova tentativa SEM cobrar (2ª no principal, 3ª no H3). Devolve o
 * motivo terminal quando não há mais tentativa (o pedido inteiro falha e estorna).
 */
async function retryOrTerminal(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow, stills: { used: number } = { used: 0 }): Promise<string | null> { // KINEO-ADS-FIEL-1510 — stills: fotos paradas já usadas no pedido
  // KINEO-ADS-CENA-2110 — UGC exige a pessoa: uma refação, depois falha terminal com estorno.
  if (row.kind === ADS_V2_PRESENTER_KIND) return retryPresenter(admin, order, row)
  if (row.kind === 'text') return `text_shot_${row.idx}_${row.status}` // nunca acontece: text nasce skipped_text
  if (row.kind === 'user_video') return `user_video_shot_${row.idx}_${row.status}` // nunca acontece: nasce 'done', sem IA
  // KINEO-ESTILOS-PRODUTO-2026-10-09 — o efeito da PixVerse sem acesso (404/403 de modelo = 'auth_model_access') NÃO mata o
  // anúncio: o plano segue para a próxima tentativa e cai na reserva H3, que é outro modelo. Saldo da fal (balance_quota)
  // continua terminal (a conta é a mesma para todos os motores).
  const effectAccess = row.engine === 'pixverse_effect' && row.reason_class === 'auth_model_access'
  if (row.reason_class && ADS_V2_NON_RETRY_CLASSES.includes(row.reason_class) && !effectAccess) return `shot_${row.idx}_${row.reason_class}`
  // Efeito sem acesso: pula direto para a reserva (repetir o mesmo modelo fechado só queima tempo).
  const nextAttempt = effectAccess ? Math.max(row.attempt + 1, ADS_V2_FALLBACK_FROM_ATTEMPT) : row.attempt + 1 // KINEO-ADS-FIEL-1510 — era `attempt`
  // KINEO-ADS-FIEL-1510 — PRAZO: a régua de antes enquanto couber em ~6,5 min desde o início; não cabendo, pula para a reserva H3;
  // KINEO-ADS-FIEL-1510 — nem ela cabendo (ou esgotada), a FOTO parada (até 2 por pedido). Sem foto parada: a régua de antes, e
  // KINEO-ADS-FIEL-1510 — esgotada = terminal com estorno, a MESMA frase de antes. Nada disto cobra o cliente.
  const styled = adsV2ShotEffect(order.plan, row.idx) !== null // KINEO-ADS-FIEL-1510
  const shotKind = row.kind // KINEO-ADS-FIEL-1510 — o tipo já sem o ator (o callback abaixo perde o estreitamento)
  const stillUrl = stillSourceOf(order, row) // KINEO-ADS-FIEL-1510
  const inHandVideo = !!inHandTagOf(order, row.idx) && row.engine === 'kling_o3' && !!row.image_url // KINEO-ADS-MAO-AJUSTE-1610 — o Kling do produto na mão falhou ou travou (a foto já existe)
  const fallbackIn = { nextAttempt, maxAttempts: ADS_V2_MAX_AUTO_ATTEMPTS, fallbackFrom: ADS_V2_FALLBACK_FROM_ATTEMPT, elapsedMs: ageMs(order.started_at), needsImage: row.source === 'generated_scene' && !row.image_url, stillsUsed: stills.used, canStill: !!stillUrl, skipPrincipal: (row.status === 'stuck' && row.reason === 'shot_stuck') || inHandVideo, route: (a: number) => routeShot(shotKind, order.tier, a, styled) } // KINEO-ADS-FIEL-1510 — vídeo preso no principal = direto à reserva · KINEO-ADS-MAO-AJUSTE-1610 — produto na mão: Kling falhou = plano B no H3 (sem 2º Kling)
  const step = inHandVideo ? adsV2FallbackStepTimed({ ...fallbackIn, typical: ADS_V2_IN_HAND_ENGINE_TYPICAL_MS, stillAtMs: ADS_V2_IN_HAND_STILL_AT_MS }) : adsV2FallbackStep(fallbackIn) // KINEO-ADS-MAO-AJUSTE-1610 — o prazo do produto na mão; os outros modos, a régua de sempre
  if (step.step === 'terminal') return `shot_${row.idx}_exhausted:${row.reason ?? row.status}` // KINEO-ADS-FIEL-1510 — a frase de antes
  if (step.step === 'still') { if (stillUrl && (await stillFallback(admin, order, row, stillUrl, `${row.status}:${row.reason ?? ''}`))) stills.used += 1; return null } // KINEO-ADS-FIEL-1510
  const attempt = step.attempt // KINEO-ADS-FIEL-1510
  const engine = routeShot(row.kind, order.tier, attempt, styled) // KINEO-ADS-FIEL-1510 — o mesmo routeShot de antes
  if (!engine) return `shot_${row.idx}_no_engine`
  // Cena criada cuja IMAGEM já saiu reaproveita a imagem (só o vídeo falhou); falha na imagem recomeça pela imagem.
  const keepImage = row.source === 'client_photo' || !!row.image_url
  const next = {
    order_id: order.id,
    idx: row.idx,
    attempt,
    role: row.role,
    kind: row.kind,
    source: row.source,
    source_footage_id: row.source_footage_id,
    image_url: keepImage ? row.image_url : null,
    engine,
    prompt: row.prompt,
    gen_seconds: ADS_V2_ENGINES[engine].genSeconds,
    cut_start: inHandVideo && engine === 'h3' ? ((await inHandLib())?.adsV2InHandH3CutStart(num(row.cut_seconds) ?? 0) ?? 0) : row.cut_start, // KINEO-ADS-MAO-AJUSTE-1610 — plano B no H3: só o começo, corte ≤ 2,5 s (depois o produto cresce)
    cut_seconds: row.cut_seconds,
    movement_variant: row.movement_variant,
    status: row.source === 'generated_scene' && keepImage ? 'image_done' : 'pending',
  }
  const ins = await admin.from('ads_v2_shots').upsert(next, { onConflict: 'order_id,idx,attempt', ignoreDuplicates: true }).select('id')
  if (!ins.error && Array.isArray(ins.data) && ins.data.length > 0) {
    await writeServerEvent({
      name: 'ads_v2_shot_retried',
      userId: order.user_id,
      path: '/lib/ads/v2Advance',
      metadata: { order_id: order.id, idx: row.idx, attempt, engine, previous_reason: row.reason, previous_class: row.reason_class, charged: false },
    })
    if (engine !== row.engine || step.skipped) await shotFallbackEvent(order, row, { to: engine, reason: step.skipped ? 'time_budget' : 'engine_fallback', next_attempt: attempt }) // KINEO-ADS-FIEL-1510
  }
  return null
}

/**
 * KINEO-ATOR-ANUNCIO-2026-10-09 — o ator que falhou ganha UMA 2ª tentativa sem cobrar (a foto pronta é reaproveitada; sem
 * KINEO-ADS-CENA-2110 — foto, recomeça pela foto). O prazo antigo repete UMA vez, com relógio novo e maior.
 * KINEO-ADS-CENA-2110 — falha terminal devolve motivo ao estorno do pedido; nunca entrega UGC sem pessoa.
 */
async function retryPresenter(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow): Promise<string | null> { // KINEO-ADS-CENA-2110
  const action = cenaUgcFailureAction(row) // KINEO-ADS-CENA-2110
  if (action === 'refund') return `ugc_presenter_failed:${row.reason ?? row.status}` // KINEO-ADS-CENA-2110
  if (action !== 'retry') return null // KINEO-ADS-CENA-2110
  const keepImage = !!row.image_url
  const next = {
    order_id: order.id,
    idx: row.idx,
    attempt: row.attempt + 1,
    role: row.role,
    kind: row.kind,
    source: row.source,
    source_footage_id: row.source_footage_id,
    image_url: keepImage ? row.image_url : null,
    engine: row.engine,
    prompt: row.prompt,
    gen_seconds: null,
    cut_start: row.cut_start,
    cut_seconds: row.cut_seconds,
    movement_variant: row.movement_variant,
    status: keepImage ? 'image_done' : 'pending',
  }
  const ins = await admin.from('ads_v2_shots').upsert(next, { onConflict: 'order_id,idx,attempt', ignoreDuplicates: true }).select('id')
  if (!ins.error && Array.isArray(ins.data) && ins.data.length > 0) {
    await writeServerEvent({
      name: 'ads_v2_shot_retried',
      userId: order.user_id,
      path: '/lib/ads/v2Advance',
      metadata: { order_id: order.id, idx: row.idx, attempt: next.attempt, engine: row.engine, presenter: true, previous_reason: row.reason, previous_class: row.reason_class, charged: false },
    })
    await writeServerEvent({ name: 'ads_v2_ugc_retried', userId: order.user_id, path: '/lib/ads/v2Advance', metadata: { order_id: order.id, attempt: next.attempt, previous_reason: row.reason, deadline_ms: cenaUgcAttemptDeadline({ ...row, attempt: next.attempt }), charged: false } }) // KINEO-ADS-CENA-2110
  }
  return null
}

/**
 * KINEO-ATORES-IA-2026-10-13 — a voz da narração do pedido. Sem apresentador escolhido, ou apresentador de voz MiniMax =
 * synthesizeTtsFallback(texto, ctx), a chamada de sempre. Apresentador de voz ElevenLabs = a voz DELE (synthesizeElevenVoice,
 * o corpo da rota /audio). `fallbackToDefault`: no passo do ATOR é false (voz de mulher na boca de um homem é pior que esperar:
 * a próxima volta tenta de novo e, no prazo do ator, o anúncio sai sem ele); na MONTAGEM é true (lá o ator já desistiu — senão
 * a voz estaria gravada — e a narração sai na voz de sempre em vez de travar o pedido).
 */
async function adsV2NarrationVoice(order: AdsV2OrderRow, text: string, fallbackToDefault: boolean, speedOverride?: number): Promise<Buffer> { // KINEO-APRESENTADOR-V2-AJUSTE-1710 — + speedOverride (só a voz do v2 com voice id: a voz medida que passou do alvo)
  const ctx = { userId: order.user_id, generationId: order.generation_id }
  if (adsV2CloseRealOf(order.plan)) { // KINEO-CLOSE-REAL-1910 — o Close real fala na voz por língua do apresentador v2 (PT-BR: Portuguese_ConfidentWoman na speech-2.8-hd); falhou = a voz de sempre
    try { // KINEO-CLOSE-REAL-1910
      const lib = await presenterV2Lib() // KINEO-CLOSE-REAL-1910
      const cv = lib ? lib.adsV2PresenterV2VoiceFor(narrationLanguage(order.language) ?? 'en', 'woman') : null // KINEO-CLOSE-REAL-1910
      if (cv && cv.engine === 'minimax') { const vm = await import('@/lib/avatar/voice'); return await vm.synthesizeWithVoice({ voiceId: cv.voiceId, text, model: cv.model, languageBoost: cv.languageBoost, speed: cv.speed }) } // KINEO-CLOSE-REAL-1910
    } catch (e) { console.warn(`[ads-v2] voz do Close real falhou order=${order.id} (segue a de sempre):`, e instanceof Error ? e.message : String(e)) } // KINEO-CLOSE-REAL-1910
    return synthesizeTtsFallback(text, ctx) // KINEO-CLOSE-REAL-1910
  } // KINEO-CLOSE-REAL-1910
  // KINEO-APRESENTADORES-2410 — selected candidates keep their explicit voice in every legacy style, even without a v2 plan.
  const candidateId2410 = adsV2PresenterPlanOf(order.plan)?.presenterId // KINEO-APRESENTADORES-2410
  const candidate2410 = (await import('./presenterCandidates2410')).presenterCandidateById2410(candidateId2410) // KINEO-APRESENTADORES-2410
  if (candidate2410) { // KINEO-APRESENTADORES-2410
    const profile = (await import('./presenterVoice2410')).presenterCandidateVoice2410(candidate2410, narrationLanguage(order.language) ?? 'en') // KINEO-APRESENTADORES-2410
    return (await import('@/lib/avatar/voice')).synthesizeWithVoice({ text, ...profile, speed: speedOverride ?? profile.speed }) // KINEO-APRESENTADORES-2410 — failures propagate; no default-voice substitution
  } // KINEO-APRESENTADORES-2410
  const pv = await presenterV2Of(order) // KINEO-APRESENTADOR-V2-1710 — a voz do apresentador v2 por língua (PT-BR: Portuguese_ConfidentWoman na speech-2.8-hd); 'current' = a de sempre (abaixo)
  const v2Voice = pv ? pv.lib.adsV2PresenterV2VoiceFor(narrationLanguage(order.language) ?? 'en', pv.v2.gender, pv.v2.entryId) /* KINEO-APRESENTADORES-2410 */ : null // KINEO-APRESENTADOR-V2-1710
  if (v2Voice && v2Voice.engine === 'minimax') { // KINEO-APRESENTADOR-V2-1710
    try { // KINEO-APRESENTADOR-V2-1710
      const vm = await import('@/lib/avatar/voice') // KINEO-APRESENTADOR-V2-1710 — a síntese com voice id (o /audio e a TTS da casa não mudam)
      return await vm.synthesizeWithVoice({ voiceId: v2Voice.voiceId, text, model: v2Voice.model, languageBoost: v2Voice.languageBoost, speed: typeof speedOverride === 'number' && speedOverride > 0 ? speedOverride : v2Voice.speed }) // KINEO-APRESENTADOR-V2-1710 · KINEO-APRESENTADOR-V2-AJUSTE-1710 — a aceleração do ajuste (até 1,08) ou a voz de sempre
    } catch (e) { // KINEO-APRESENTADOR-V2-1710
      console.warn(`[ads-v2] voz ${v2Voice.voiceId} do apresentador v2 falhou order=${order.id}:`, e instanceof Error ? e.message : String(e)) // KINEO-APRESENTADOR-V2-1710
      if (!fallbackToDefault) throw e // KINEO-APRESENTADOR-V2-1710 — no passo do ator: tenta de novo na próxima volta; na montagem: a voz de sempre
    } // KINEO-APRESENTADOR-V2-1710
  } // KINEO-APRESENTADOR-V2-1710
  const presenterId = adsV2PresenterPlanOf(order.plan)?.presenterId ?? null
  const voice = presenterId ? adsV2PresenterVoiceOf(presenterId) : null
  if (!voice || voice.engine !== 'eleven') return synthesizeTtsFallback(text, ctx)
  try {
    return await synthesizeElevenVoice(text, voice.voice, ctx)
  } catch (e) {
    console.warn(`[ads-v2] voz ${voice.voice} do apresentador ${presenterId} falhou order=${order.id}:`, e instanceof Error ? e.message : String(e))
    if (!fallbackToDefault) throw e
    return synthesizeTtsFallback(text, ctx)
  }
}
/** KINEO-CLOSE-REAL-V3-1910 — a voz do Close real (a MESMA de adsV2NarrationVoice: por língua do apresentador v2; PT-BR = Portuguese_ConfidentWoman; falhou = a de sempre), para o áudio cedo (lib/ads/v2AudioCedo.ts) não gravar a voz padrão antes da montagem. */
export function adsV2CloseRealNarrationVoice(order: AdsV2OrderRow, text: string): Promise<Buffer> { return adsV2NarrationVoice(order, text, true) } // KINEO-CLOSE-REAL-V3-1910
// KINEO-APRESENTADOR-OLHOS-1910 — o voice_id que a voz do pedido usa (para auditoria no evento da montagem), pela MESMA árvore de adsV2NarrationVoice: Close real = a voz por língua
// KINEO-APRESENTADOR-OLHOS-1910 — (mulher); apresentador v2 = a da tabela por língua+gênero, senão a do retrato; ator de antes = a ElevenLabs dele; resto = a MiniMax padrão. Nunca lança ('unknown').
async function adsV2NarrationVoiceId(order: AdsV2OrderRow): Promise<string> { // KINEO-APRESENTADOR-OLHOS-1910
  try { // KINEO-APRESENTADOR-OLHOS-1910
    const lang = narrationLanguage(order.language) ?? 'en' // KINEO-APRESENTADOR-OLHOS-1910
    if (adsV2CloseRealOf(order.plan)) { const lib = await presenterV2Lib(); return lib ? lib.adsV2PresenterV2VoiceIdOf(lang, 'woman', null) : 'minimax:default' } // KINEO-APRESENTADOR-OLHOS-1910
    const presenterId = adsV2PresenterPlanOf(order.plan)?.presenterId ?? null // KINEO-APRESENTADOR-OLHOS-1910
    const candidate2410 = (await import('./presenterCandidates2410')).presenterCandidateById2410(presenterId) // KINEO-APRESENTADORES-2410
    if (candidate2410) return 'minimax:' + (await import('./presenterVoice2410')).presenterCandidateVoice2410(candidate2410, lang).voiceId // KINEO-APRESENTADORES-2410
    const entryVoice = presenterId ? adsV2PresenterVoiceOf(presenterId) : null // KINEO-APRESENTADOR-OLHOS-1910
    const pv = await presenterV2Of(order) // KINEO-APRESENTADOR-OLHOS-1910
    if (pv) return pv.lib.adsV2PresenterV2VoiceIdOf(lang, pv.v2.gender, entryVoice, pv.v2.entryId) /* KINEO-APRESENTADORES-2410 */ // KINEO-APRESENTADOR-OLHOS-1910
    return entryVoice && entryVoice.engine === 'eleven' ? `eleven:${entryVoice.voice}` : 'minimax:default' // KINEO-APRESENTADOR-OLHOS-1910
  } catch { return 'unknown' } // KINEO-APRESENTADOR-OLHOS-1910
} // KINEO-APRESENTADOR-OLHOS-1910

/**
 * KINEO-APRESENTADOR-V2-AJUSTE-1710 — a voz MEDIDA do apresentador v2 passou do alvo (~10,5 s)? Re-sintetiza UMA vez com a decisão pura (adsV2PresenterV2VoiceFit:
 * KINEO-APRESENTADOR-V2-AJUSTE-1710 — speed até 1,08, ou tirar a frase do meio mais longa e, se precisar, speed). null = coube, não é v2, ou a re-síntese falhou
 * KINEO-APRESENTADOR-V2-AJUSTE-1710 — (fica a voz medida: passar do alvo é melhor que travar o pedido). Nunca lança.
 */
async function presenterV2FitVoice(order: AdsV2OrderRow, narration: string, language: string, voiceSeconds: number): Promise<{ buf: Buffer; voiceSeconds: number; plan: AdsV2StoredPlan } | null> { // KINEO-APRESENTADOR-V2-AJUSTE-1710
  try { // KINEO-APRESENTADOR-V2-AJUSTE-1710
    const pv = await presenterV2Of(order) // KINEO-APRESENTADOR-V2-AJUSTE-1710
    if (!pv || !order.plan) return null // KINEO-APRESENTADOR-V2-AJUSTE-1710
    const voice = pv.lib.adsV2PresenterV2VoiceFor(narrationLanguage(order.language) ?? 'en', pv.v2.gender, pv.v2.entryId) /* KINEO-APRESENTADORES-2410 */ // KINEO-APRESENTADOR-V2-AJUSTE-1710
    const fit = pv.lib.adsV2PresenterV2VoiceFit({ seconds: voiceSeconds, text: narration, canSpeed: voice.engine === 'minimax', language: narrationLanguage(order.language) ?? 'en' }) // KINEO-APRESENTADOR-V2-AJUSTE-1710 — só a voz com voice id aceita speed · KINEO-ADS-BOLA-2110 — + a língua: a voz CURTA ganha a frase a mais na língua do anúncio
    const record = pv.lib.adsV2PresenterV2VoiceFitRecord(fit, { seconds: voiceSeconds, text: narration }) // KINEO-APRESENTADOR-V2-AJUSTE-1710
    if (fit.action === 'ok' || !record) return null // KINEO-APRESENTADOR-V2-AJUSTE-1710
    const buf = await adsV2NarrationVoice(order, speakableForTts(adsV2NarrationForTts(fit.text, adsV2PronounceOf(order.brief)), language), false, fit.speed !== 1 ? fit.speed : undefined) // KINEO-APRESENTADOR-V2-AJUSTE-1710
    const presenter = adsV2PresenterPlanOf(order.plan) // KINEO-APRESENTADOR-V2-AJUSTE-1710
    const plan = { ...order.plan, narration: fit.text, ...(presenter ? { presenter: { ...presenter, v2: { ...pv.v2, voiceFit: record } } } : {}) } as AdsV2StoredPlan // KINEO-APRESENTADOR-V2-AJUSTE-1710
    return { buf, voiceSeconds: Math.round(estimateMp3DurationSeconds(buf) * 1000) / 1000, plan } // KINEO-APRESENTADOR-V2-AJUSTE-1710
  } catch (e) { // KINEO-APRESENTADOR-V2-AJUSTE-1710
    console.warn(`[ads-v2] ajuste da voz do apresentador v2 falhou order=${order.id}:`, e instanceof Error ? e.message : String(e)) // KINEO-APRESENTADOR-V2-AJUSTE-1710
    return null // KINEO-APRESENTADOR-V2-AJUSTE-1710
  } // KINEO-APRESENTADOR-V2-AJUSTE-1710
} // KINEO-APRESENTADOR-V2-AJUSTE-1710

/**
 * KINEO-ATOR-ANUNCIO-2026-10-09 — a voz do anúncio, sintetizada UMA vez por pedido (a mesma da montagem): MiniMax, medida,
 * no bucket voiceovers, gravada no pedido por UPDATE condicional (tela e cron juntos: só um grava; o outro relê a que
 * venceu). null = sem narração, ou a síntese falhou (a próxima volta tenta de novo).
 */
async function ensureAdsV2Voice(admin: SupabaseClient, order: AdsV2OrderRow): Promise<{ voiceUrl: string; voiceSeconds: number } | null> {
  const have = num(order.voice_seconds)
  if (order.voice_url && have) return { voiceUrl: order.voice_url, voiceSeconds: have }
  const plan = order.plan
  const narration = order.narration && plan && typeof plan.narration === 'string' && plan.narration.trim() ? plan.narration.trim() : null
  if (!narration) return null
  const language = narrationLanguage(order.language) ?? 'en'
  try {
    // KINEO-ATORES-IA-2026-10-13 — apresentador escolhido = a voz DELE (sem cair na voz de sempre: boca e voz casadas);
    // sem escolha, a chamada de sempre.
    let buf = await adsV2NarrationVoice(order, speakableForTts(adsV2NarrationForTts(narration, adsV2PronounceOf(order.brief)), language), false) // KINEO-ADS-DEMO-UNIVERSO-1410 — sem pronúncia = o texto de sempre · KINEO-APRESENTADOR-V2-AJUSTE-1710 — let (o ajuste pode re-sintetizar)
    let voiceSeconds = Math.round(estimateMp3DurationSeconds(buf) * 1000) / 1000 // KINEO-APRESENTADOR-V2-AJUSTE-1710 — let
    const fitted = await presenterV2FitVoice(order, narration, language, voiceSeconds) // KINEO-APRESENTADOR-V2-AJUSTE-1710 — o apresentador v2: voz acima de ~10,5 s acelera até 1,08 ou perde uma frase INTEIRA do meio
    if (fitted) { buf = fitted.buf; voiceSeconds = fitted.voiceSeconds } // KINEO-APRESENTADOR-V2-AJUSTE-1710
    const voiceUrl = await uploadVoiceoverToSupabase(order.user_id, buf)
    const w = await admin.from('ads_v2_orders').update({ voice_url: voiceUrl, voice_seconds: voiceSeconds, ...(fitted ? { plan: fitted.plan } : {}) }).eq('id', order.id).is('voice_url', null).select('id').maybeSingle() // KINEO-APRESENTADOR-V2-AJUSTE-1710 — + o roteiro gravado = o que a voz fala, e o registro do ajuste (plan.presenter.v2.voiceFit)
    if (!w.error && w.data) return { voiceUrl, voiceSeconds }
    const again = (await loadAdsV2Order(admin, order.id)).order
    const s = num(again?.voice_seconds)
    return again?.voice_url && s ? { voiceUrl: again.voice_url, voiceSeconds: s } : null
  } catch (e) {
    console.warn(`[ads-v2] voz do ator falhou order=${order.id}:`, e instanceof Error ? e.message : String(e))
    return null
  }
}

/**
 * KINEO-ADS-CENA-2110 — um passo do ator, antes do despacho. Sem voz ou prazo: marca a tentativa como falha.
 * KINEO-ADS-CENA-2110 — a política de refação/estorno decide o pedido; prazo novo na segunda tentativa. Garante a voz e
 * desiste se ela passar do teto do ator. Devolve o pedido com a voz para o despacho mandar o vídeo falado.
 */
async function stepPresenter(admin: SupabaseClient, order: AdsV2OrderRow, row: AdsV2ShotRow | null): Promise<AdsV2OrderRow> {
  if (!row || READY.has(row.status) || row.status === 'failed' || row.status === 'stuck') return order
  const narration = order.narration && typeof order.plan?.narration === 'string' && order.plan.narration.trim() ? order.plan.narration : null
  if (!narration) {
    await failShot(admin, row, [row.status], 'presenter_no_voice', 'local_policy_gate')
    return order
  }
  if (cenaUgcAttemptExpired(row, order.started_at, Date.now())) { // KINEO-ADS-CENA-2110 — a tentativa nova tem prazo próprio e maior.
    if (await failShot(admin, row, [row.status], 'presenter_deadline', 'local_policy_gate')) cancelAbandoned(row, row.status === 'image_submitted' ? 'image' : 'video') // KINEO-ADS-CENA-2110
    return order
  }
  const voice = await ensureAdsV2Voice(admin, order)
  if (!voice) return order
  if (!adsV2PresenterVoiceFits(voice.voiceSeconds, order.seconds)) {
    await failShot(admin, row, [row.status], `presenter_voice_too_long:${voice.voiceSeconds}`, 'local_policy_gate')
    return order
  }
  return { ...order, voice_url: voice.voiceUrl, voice_seconds: voice.voiceSeconds }
}

async function failRequiredUgc(admin: SupabaseClient, order: AdsV2OrderRow, reason: string): Promise<void> { // KINEO-ADS-CENA-2110
  const result = await failAdsV2Order(admin, order, reason, '/lib/ads/v2Advance') // KINEO-ADS-CENA-2110
  if (result.won) await writeServerEvent({ name: 'ads_v2_ugc_failed', userId: order.user_id, path: '/lib/ads/v2Advance', metadata: { order_id: order.id, reason, refund: result.refund, credits_returned: result.amount, charged: false } }) // KINEO-ADS-CENA-2110
} // KINEO-ADS-CENA-2110
// KINEO-ADS-CENA-2110
// ── montagem ──────────────────────────────────────────────────────────────────────────────────────────────────────
const SECTOR_MOOD: Readonly<Record<string, MusicMood>> = {
  restaurant: 'emotional', clinic: 'emotional', real_estate: 'nature', gym: 'hustle',
  salon: 'emotional', store: 'hustle', app_service: 'tech', other: 'emotional',
}

function businessName(order: AdsV2OrderRow): string {
  const b = order.brief && typeof order.brief.business === 'string' ? order.brief.business : ''
  return adsV2BusinessName(b).slice(0, 120) || 'Studio Ads' // KINEO-ADS-BOLA-2110 — era: b.split(/ — /)[0] (não limpava "— bola de futebol" nem "Perfume LUME —"; 48 de 71 títulos)
}

async function prepareAndSubmit(admin: SupabaseClient, order: AdsV2OrderRow, leaseToken: string, shots: AdsV2ShotRow[]): Promise<void> {
  const plan = order.plan
  if (!plan || !order.card_url) {
    await failAdsV2Order(admin, order, 'assembly_missing_plan_or_card', '/lib/ads/v2Advance')
    return
  }
  if (adsV2PresenterPlanOf(plan)) { // KINEO-ADS-CENA-2110
    const actor = latestShots(shots).find(isAdsV2PresenterRow) // KINEO-ADS-CENA-2110
    if (!actor || actor.status !== 'done' || !actor.stored_url || !num(actor.measured_seconds)) { await failRequiredUgc(admin, order, 'ugc_presenter_failed:assembly_missing_person'); return } // KINEO-ADS-CENA-2110
  } // KINEO-ADS-CENA-2110
  const language = narrationLanguage(order.language) ?? 'en'
  const mood = SECTOR_MOOD[order.sector ?? 'other'] ?? 'emotional'
  // 1. Música: Lyria (instrumental) copiada para o NOSSO bucket; sem Lyria, a trilha Pixabay de sempre.
  let musicUrl = order.music_url
  // KINEO-APRESENTADOR-V2-AJUSTE-1710 — DE ONDE veio a trilha, no evento da montagem. No T1 (b6823063) o Lyria foi recusado pelo filtro de conteúdo da fal e a
  // KINEO-APRESENTADOR-V2-AJUSTE-1710 — reserva entrou SOZINHA (a curadoria da casa: hustle-02.mp3, clima 'hustle' do setor loja), mas o evento só dizia music:true.
  let musicSource: 'stored' | 'lyria' | 'library' | 'library_swap' | 'none' = musicUrl ? 'stored' : 'none' // KINEO-APRESENTADOR-V2-AJUSTE-1710
  if (!musicUrl) {
    const lyria = await getLyriaMusicUrl(null, mood)
    musicUrl = lyria ? await persistAudioCopy({ userId: order.user_id, name: `adsv2-${order.id}-music`, sourceUrl: lyria }) : null
    if (musicUrl) musicSource = 'lyria' // KINEO-APRESENTADOR-V2-AJUSTE-1710
    if (!musicUrl) musicUrl = await getBackgroundMusicUrl(order.id, mood).catch(() => null)
    if (musicUrl && musicSource === 'none') musicSource = 'library' // KINEO-APRESENTADOR-V2-AJUSTE-1710 — a reserva automática (Lyria recusado/fora do prazo/sem cópia)
    // KINEO-ADS-V2-MUSICA-2026-09-29 — faixa da biblioteca sem 32 s seguidos de música não serve para anúncio:
    // troca por uma aprovada do mesmo clima (lib/ads/v2Music.ts).
    const beforeSwap = musicUrl // KINEO-APRESENTADOR-V2-AJUSTE-1710
    if (musicUrl && !adsV2MusicUsable(musicUrl)) musicUrl = adsV2SwapLibraryTrack(musicUrl, adsV2FallbackTrack(mood, order.id))
    if (musicUrl && musicUrl !== beforeSwap) musicSource = 'library_swap' // KINEO-APRESENTADOR-V2-AJUSTE-1710 — a faixa da biblioteca trocada por uma aprovada do mesmo clima
    if (musicUrl) await admin.from('ads_v2_orders').update({ music_url: musicUrl }).eq('id', order.id).is('music_url', null)
  }
  // 2. Voz MiniMax (a mesma TTS da casa para MiniMax: synthesizeTtsFallback, fal-ai/minimax/speech-2.8-hd), medida
  //    e enviada ao bucket voiceovers. Telefone/site falados por extenso (speakableForTts), como no v1.
  let voiceUrl = order.voice_url
  let voiceSeconds = num(order.voice_seconds)
  const narration = order.narration && typeof plan.narration === 'string' && plan.narration.trim() ? plan.narration.trim() : null
  if (narration && (!voiceUrl || !voiceSeconds)) {
    // KINEO-ATORES-IA-2026-10-13 — aqui o ator já desistiu (senão a voz estaria gravada): a voz do apresentador escolhido,
    // e se ela falhar, a de sempre (o pedido nunca trava por isso). Sem escolha, a chamada de sempre.
    const buf = await adsV2NarrationVoice(order, speakableForTts(adsV2NarrationForTts(narration, adsV2PronounceOf(order.brief)), language), true) // KINEO-ADS-DEMO-UNIVERSO-1410 — sem pronúncia = o texto de sempre
    voiceSeconds = Math.round(estimateMp3DurationSeconds(buf) * 1000) / 1000
    voiceUrl = await uploadVoiceoverToSupabase(order.user_id, buf)
    await admin.from('ads_v2_orders').update({ voice_url: voiceUrl, voice_seconds: voiceSeconds }).eq('id', order.id)
  }
  if (!narration) { voiceUrl = null; voiceSeconds = null }
  // 3. Linha do tempo: planos na ordem; o cartão cresce se a voz passar do fim (passar do alvo é bom; cortar, nunca).
  // KINEO-ATOR-ANUNCIO-2026-10-09 — a linha do ator fica FORA da lista de planos (ele entra como trilha base, abaixo).
  const presenterRow = latestShots(shots).find(isAdsV2PresenterRow) ?? null
  const latest = latestShots(shots).filter(isAdsV2PlanShotRow)
  const montageShots: AdV2MontageShot[] = latest.map((r) => {
    const base: AdV2MontageShot = {
      url: (r.stored_url ?? '').trim(),
      kind: r.kind,
      cutStart: num(r.cut_start) ?? 0,
      cutSeconds: num(r.cut_seconds) ?? 0,
      measuredSeconds: r.kind === 'text' ? null : num(r.measured_seconds),
    }
    if (r.kind === 'text' && adsV2IsPackshot(plan, r.idx)) return { ...base, packshot: true } // KINEO-ADS-MELHORIAS-1410 — a foto real do produto: fundo suave + foto inteira
    if (r.kind === 'text' && adsV2IsLockCloseup(r.reason)) return { ...base, closeup: true } // KINEO-ADS-FIEL-2-1510 — o close do Premium com a trava: a foto real com zoom de close
    if (r.kind !== 'user_video') return base
    // Vídeo do cliente: o enquadramento (foco e dimensões) mora no plano gravado.
    const p = plan.shots?.find((s) => s.idx === r.idx)
    return { ...base, focusX: p?.focusX ?? 0.5, focusY: p?.focusY ?? 0.5, videoWidth: p?.videoWidth ?? null, videoHeight: p?.videoHeight ?? null }
  })
  const avoid = await lockAvoidBoxes(latest) // KINEO-ADS-FIEL-3-1510 — onde o produto real e os rostos ficaram em cada cena travada: as frases de tela desviam
  latest.forEach((r, k) => { const a = avoid.get(r.idx); if (a) montageShots[k].avoid = a }) // KINEO-ADS-FIEL-3-1510
  let shotsSeconds = montageShots.reduce((s, x) => s + x.cutSeconds, 0) // KINEO-ADS-FIEL-2-1510 — let: o encaixe na duração pedida pode encolher os planos
  // KINEO-ATOR-ANUNCIO-2026-10-09 — ator pronto (no nosso bucket e medido) = ele vira a trilha base, com a voz DELE (a TTS
  // KINEO-ADS-CENA-2110 — separada não entra: duas vozes, nunca). Recusa da montagem com ator = falha com estorno.
  const presenterClip = presenterRow && presenterRow.status === 'done' && presenterRow.stored_url && num(presenterRow.measured_seconds) ? { url: presenterRow.stored_url, measuredSeconds: num(presenterRow.measured_seconds) as number } : null
  let presenterSource: Record<string, unknown> | null = null
  let presenterMiss: string | null = presenterRow ? (presenterClip ? null : `presenter_${presenterRow.status}:${presenterRow.reason ?? ''}`.slice(0, 160)) : null
  const presenterV2 = presenterClip && (await presenterV2Of(order)) ? adsV2PresenterPlanOf(plan) : null // KINEO-APRESENTADOR-V2-1710 — o pedido no apresentador v2 (a foto real do close = a 2ª referência)
  const presenterV2Close = presenterV2 ? ((await presenterV2Lib())?.adsV2PresenterV2ProductSource(presenterV2) ?? presenterV2.productUrl) : null // KINEO-ADS-BOLA-2110 — o close de 2 s = a foto INTEIRA (o montador encaixa em "contain"; o recorte de 126 px ampliado saía borrado e cortado)
  const qLib = await qualidadeLib() // KINEO-ADS-QUALIDADE-2110
  const qCard = qLib ? qualidadeCard(qLib, order.brief, language) : null // KINEO-ADS-QUALIDADE-2110 — null = o cartão do pedido (PNG da tela)
  const qFrame = renderOutputSpecFor('9:16') // KINEO-ADS-QUALIDADE-2110
  const qFont = captionFontFor(language) // KINEO-ADS-QUALIDADE-2110
  const qPresenter = qLib && presenterV2 && typeof presenterV2Close === 'string' && /^https:\/\//i.test(presenterV2Close) ? { video: (i: { url: string; track: number; duration: number; cut: number }) => qLib.adsV2PresenterVideoElements({ ...i, rect: presenterV2.v2?.productRect ?? null }), hookSeconds: qLib.ADS_V2_PRESENTER_HOOK_SECONDS, hook: (time: number, d: number) => qLib.adsV2SoftPackshotElements(presenterV2Close, 10, time, d, { zoomEnd: '104%' }), close: (time: number, d: number) => qLib.adsV2SoftPackshotElements(presenterV2Close, 13, time, d, { extra: { enter_transition: { type: 'fade', duration: 0.35 } } }), ...(qCard ? { card: (time: number, d: number) => qLib.adsV2EndCardV3Elements({ productUrl: presenterV2Close, card: qCard, fontFamily: qFont, width: qFrame.width, height: qFrame.height, time, duration: d, track: 20 }) } : {}) } : null // KINEO-ADS-QUALIDADE-2110 — o UGC: punch-in, gancho do produto, close e cartão v3
  if (presenterClip) {
    try {
      const frame = renderOutputSpecFor('9:16')
      const lines = (plan.overlays ?? []).filter((o) => o && typeof o.text === 'string' && o.text.trim()).map((o) => ({ text: o.text, start: o.start, end: o.end }))
      // Os inserts: posições em montageShots (a mesma ordem de `latest`) na ordem de preferência do ator.
      const byIdx = new Map(latest.map((r, i) => [r.idx, i] as const))
      const planShots = latest.map((r) => ({ idx: r.idx, kind: r.kind as string, source: r.source as string, effect: plan.shots?.find((s) => s.idx === r.idx)?.effect, ...(r.kind === 'text' && adsV2IsPackshot(plan, r.idx) ? { packshot: true } : {}), ...(adsV2IsPresenterHolds(plan, r.idx) ? { presenterHolds: true } : {}) })) // KINEO-ADS-MELHORIAS-1410 — o packshot também é insert do ator · KINEO-ADS-REFACAO-ATOR-1410 — e o ator segurando o produto também
      const insertOrder = adsV2PresenterInsertOrder(planShots).map((idx) => byIdx.get(idx)).filter((i): i is number => typeof i === 'number')
      presenterSource = buildAdV2Source({
        width: frame.width,
        height: frame.height,
        shots: montageShots,
        overlays: lines,
        fontFamily: captionFontFor(language),
        cardUrl: order.card_url,
        cardSeconds: ADS_V2_CARD_SECONDS,
        musicUrl,
        musicTrimStart: adsV2MusicTrimStart(musicUrl),
        // A voz é o som do ator: a TTS separada NÃO entra (o montador também a ignora com ator).
        voiceUrl: null,
        voiceSeconds: null,
        tint: variationTintOf(order.brief) ?? null,
        presenter: { url: presenterClip.url, measuredSeconds: presenterClip.measuredSeconds, insertOrder, ...(presenterV2 ? { v2: { speechSeconds: voiceSeconds ?? 0, closeUrl: presenterV2Close ?? presenterV2.productUrl, productRect: presenterV2.v2?.productRect ?? null, quality: qPresenter } } : {}) }, // KINEO-ADS-QUALIDADE-2110 — + quality · // KINEO-APRESENTADOR-V2-1710 — a estrutura de 15 s: corte no fim real da fala + close da foto real + cartão · KINEO-APRESENTADOR-V2-AJUSTE-3-1710 — + o retângulo do produto (a frase acima dele) · KINEO-ADS-BOLA-2110 — a foto inteira no close; o produto inteiro no evento
      })
    } catch (e) {
      presenterSource = null
      presenterMiss = `presenter_montage:${e instanceof Error ? e.message : String(e)}`.slice(0, 160)
      await failRequiredUgc(admin, order, `ugc_presenter_failed:${presenterMiss}`) // KINEO-ADS-CENA-2110
      return // KINEO-ADS-CENA-2110
    }
  }
  // KINEO-CLOSE-REAL-1910 — o CLOSE DO PRODUTO REAL (lib/ads/v2CloseReal.ts): gancho com o produto recortado sobre o fundo na cor dele (o recorte falhou =
  // KINEO-CLOSE-REAL-1910 — a foto real inteira), as fotos reais com Ken Burns e punch-in, frases na zona segura, a voz, a música com ducking e o cartão.
  // KINEO-CLOSE-REAL-1910 — Nenhum motor de vídeo/imagem: as linhas do pedido são todas 'skipped_text'. A amostra grátis sai com marca-d'água.
  const closeRealPlan = adsV2CloseRealOf(plan) // KINEO-CLOSE-REAL-1910
  let closeRealSource: Record<string, unknown> | null = null // KINEO-CLOSE-REAL-1910
  let closeRealHero: 'cutout' | 'photo' | null = null // KINEO-CLOSE-REAL-1910
  if (closeRealPlan) { // KINEO-CLOSE-REAL-1910
    const crServer = await import('@/lib/ads/v2CloseRealServer').catch(() => null) // KINEO-CLOSE-REAL-1910 — import dinâmico: sem o módulo = a foto real no gancho
    const crBoxesP = crServer ? crServer.adsV2CloseRealPhotoBoxes({ userId: order.user_id, photos: closeRealPlan.photos.map((u) => ({ url: u, footageId: (order.photos ?? []).find((ph) => ph && typeof ph.url === 'string' && ph.url.trim() === u)?.footage_id ?? '' })) }).catch(() => null) : Promise.resolve(null) // KINEO-CLOSE-REAL-V3-1910 — a caixa do produto em cada foto (a legenda desvia dela), em paralelo com o gancho; nunca lança
    const hero = crServer ? await crServer.adsV2CloseRealHero({ userId: order.user_id, orderId: order.id, product: closeRealPlan.product }) : null // KINEO-CLOSE-REAL-1910 — nunca lança
    const crBoxes = await crBoxesP // KINEO-CLOSE-REAL-V3-1910
    const kitBf = adsV2KitBfOfPlan(plan) // KINEO-KIT-BF-1910 — null = pedido sem kit (a montagem de sempre)
    const kitCardUrl = hero && kitBf?.offer ? await import('@/lib/ads/v2KitBfServer').then((m) => m.adsV2KitBfCardUrl({ userId: order.user_id, orderId: order.id, product: closeRealPlan.product })).catch(() => null) : null // KINEO-KIT-BF-1910 — o fundo do cartão com oferta (o recorte do cache); falhou = o cartão de sempre
    closeRealHero = hero ? 'cutout' : 'photo' // KINEO-CLOSE-REAL-1910
    const crFrame = renderOutputSpecFor('9:16') // KINEO-CLOSE-REAL-1910 — o Close real é só vertical
    const crProduct = [closeRealPlan.product?.originalUrl, closeRealPlan.product?.url, closeRealPlan.photos[0]].find((u): u is string => typeof u === 'string' && /^https:\/\//i.test(u.trim())) ?? null // KINEO-ADS-QUALIDADE-2110 — a foto INTEIRA do produto (a original)
    const crQuality = qLib && crProduct ? { hook: (time: number, d: number) => qLib.adsV2SoftPackshotElements(crProduct, 2, time, d, { zoomEnd: '110%', containTrack: 4 }), ...(qCard && !kitCardUrl ? { card: (time: number, d: number) => qLib.adsV2EndCardV3Elements({ productUrl: crProduct, card: qCard, fontFamily: qFont, width: crFrame.width, height: crFrame.height, time, duration: d, track: 20 }) } : {}) } : null // KINEO-ADS-QUALIDADE-2110 — o Product Ads: gancho e cartão v3 (o Kit BF segue com o cartão dele)
    try { // KINEO-CLOSE-REAL-1910
      closeRealSource = buildAdV2CloseRealSource({ width: crFrame.width, height: crFrame.height, heroUrl: hero?.url ?? null, heroFallbackUrl: closeRealPlan.product?.url ?? closeRealPlan.photos[0], photos: closeRealPlan.photos, phrases: (plan.overlays ?? []).map((o) => (o && typeof o.text === 'string' ? o.text : '')), fontFamily: captionFontFor(language), cardUrl: order.card_url, cardSeconds: ADS_V2_CARD_SECONDS, musicUrl, musicTrimStart: adsV2MusicTrimStart(musicUrl), voiceUrl, voiceSeconds, watermark: isAdsSampleRef(order.billing_ref) ? ADS_V2_CLOSE_REAL_WATERMARK : null, narration, closeCard: hero?.cardUrl && adsV2CloseRealCardName(order.brief?.business) ? { url: hero.cardUrl, name: adsV2CloseRealCardName(order.brief?.business), cta: adsV2CloseRealCta(language), ink: hero.ink } : null, photoBoxes: crBoxes, quality: crQuality }) // KINEO-CLOSE-REAL-V3-1910 — + a cor do botão (ink, o tom da embalagem) e a caixa do produto em cada foto (photoBoxes: a legenda nunca cobre o produto) · KINEO-ADS-QUALIDADE-2110 — + quality (gancho e cartão v3)
      if (closeRealSource && kitBf?.offer) closeRealSource = adsV2KitBfApplyMontage(closeRealSource, { offer: kitBf.offer, heroRect: hero?.rect ?? null, kitCardUrl }) // KINEO-KIT-BF-1910 — o selo da oferta no gancho (fora do produto) e a oferta grande no cartão
    } catch (e) { // KINEO-CLOSE-REAL-1910
      await failAdsV2Order(admin, order, `montage_invalid:${e instanceof Error ? e.message : String(e)}`, '/lib/ads/v2Advance') // KINEO-CLOSE-REAL-1910
      return // KINEO-CLOSE-REAL-1910
    } // KINEO-CLOSE-REAL-1910
  } // KINEO-CLOSE-REAL-1910
  let cardSeconds = ADS_V2_CARD_SECONDS
  // KINEO-ADS-FIEL-2-1510 — DURAÇÃO (QA 15/10: 15 s pedidos saíram 17,5 s — o cartão crescia até a voz acabar e o Premium planejava 14 s de
  // KINEO-ADS-FIEL-2-1510 — planos): os planos encolhem para caber em (pedido − cartão), o cartão fica entre 2,5 e 3 s e a voz que não cabe é
  // KINEO-ADS-FIEL-2-1510 — encurtada (frases inteiras do meio saem, nada reescrito) e sintetizada de novo — até 2 vezes. Nem assim = a régua de antes.
  let overlayK = 1 // KINEO-ADS-FIEL-2-1510
  let fitInfo: Record<string, unknown> | null = null // KINEO-ADS-FIEL-2-1510
  if (!presenterSource && !closeRealSource) { // KINEO-ADS-FIEL-2-1510 · KINEO-CLOSE-REAL-1910 — o Close real tem a linha do tempo dele; era: if (!presenterSource) {
    const shotsBefore = shotsSeconds // KINEO-ADS-FIEL-2-1510
    const cuts0 = montageShots.map((s) => s.cutSeconds) // KINEO-ADS-FIEL-2-1510
    let fit = adsV2FitTimeline({ targetSeconds: order.seconds, cuts: cuts0, voiceSeconds: voiceSeconds ?? null, voiceStart: ADS_V2_VOICE_START }) // KINEO-ADS-FIEL-2-1510
    let spokenText = narration // KINEO-ADS-FIEL-2-1510
    let resynth = 0 // KINEO-ADS-FIEL-2-1510
    while (spokenText && voiceSeconds && !fit.voiceFits && resynth < 2) { // KINEO-ADS-FIEL-2-1510
      const words = spokenText.split(/\s+/).filter(Boolean).length // KINEO-ADS-FIEL-2-1510
      const shorter = adsV2ShortenNarration(spokenText, adsV2NarrationWordBudget(words, voiceSeconds, fit.voiceMaxSeconds)) // KINEO-ADS-FIEL-2-1510
      if (shorter === spokenText) break // KINEO-ADS-FIEL-2-1510 — nada mais a tirar sem reescrever
      resynth += 1 // KINEO-ADS-FIEL-2-1510
      const buf = await adsV2NarrationVoice(order, speakableForTts(adsV2NarrationForTts(shorter, adsV2PronounceOf(order.brief)), language), true) // KINEO-ADS-FIEL-2-1510 — a mesma voz, a mesma pronúncia
      voiceSeconds = Math.round(estimateMp3DurationSeconds(buf) * 1000) / 1000 // KINEO-ADS-FIEL-2-1510
      voiceUrl = await uploadVoiceoverToSupabase(order.user_id, buf) // KINEO-ADS-FIEL-2-1510
      spokenText = shorter // KINEO-ADS-FIEL-2-1510
      await admin.from('ads_v2_orders').update({ voice_url: voiceUrl, voice_seconds: voiceSeconds, plan: { ...plan, narration: shorter } }).eq('id', order.id) // KINEO-ADS-FIEL-2-1510 — o roteiro gravado = o que a voz fala
      fit = adsV2FitTimeline({ targetSeconds: order.seconds, cuts: cuts0, voiceSeconds, voiceStart: ADS_V2_VOICE_START }) // KINEO-ADS-FIEL-2-1510
    } // KINEO-ADS-FIEL-2-1510
    if (fit.scaled) { montageShots.forEach((s, k) => { s.cutSeconds = fit.cuts[k] }); shotsSeconds = fit.shotsSeconds; overlayK = shotsBefore > 0 ? fit.shotsSeconds / shotsBefore : 1 } // KINEO-ADS-FIEL-2-1510
    fitInfo = { target: order.seconds, scaled: fit.scaled, voice_fits: fit.voiceFits, resynth, narration_words: spokenText ? spokenText.split(/\s+/).filter(Boolean).length : 0 } // KINEO-ADS-FIEL-2-1510
  } // KINEO-ADS-FIEL-2-1510
  if (voiceSeconds && !presenterSource && !closeRealSource) { // KINEO-CLOSE-REAL-1910 — era: if (voiceSeconds && !presenterSource) {
    const voiceEnd = ADS_V2_VOICE_START + voiceSeconds + 0.2
    cardSeconds = Math.max(cardSeconds, Math.round((voiceEnd - shotsSeconds) * 1000) / 1000)
    if (cardSeconds > ADS_V2_CARD_MAX_SECONDS) {
      await failAdsV2Order(admin, order, `voice_too_long:${voiceSeconds}`, '/lib/ads/v2Advance')
      return
    }
  }
  const out = renderOutputSpecFor(adsV2PlanFormat(plan)) // KINEO-ADS-MELHORIAS-1410 — o quadro do formato (9:16 = o de sempre, com o perfil de custo)
  let source: Record<string, unknown>
  try {
    // KINEO-ATOR-ANUNCIO-2026-10-09 — com o ator pronto, a montagem dele; senão, a de sempre (abaixo, intocada).
    source = closeRealSource ?? presenterSource ?? buildAdV2Source({ // KINEO-CLOSE-REAL-1910 — o Close real primeiro; era: source = presenterSource ?? buildAdV2Source({
      width: out.width,
      height: out.height,
      shots: montageShots,
      overlays: (plan.overlays ?? []).filter((o) => o && typeof o.text === 'string' && o.text.trim()).map((o) => (overlayK === 1 ? { text: o.text, start: o.start, end: o.end } : { text: o.text, start: Math.round(o.start * overlayK * 1000) / 1000, end: Math.min(shotsSeconds, Math.round(o.end * overlayK * 1000) / 1000) })), // KINEO-ADS-FIEL-2-1510 — planos encolhidos = as frases na mesma proporção
      fontFamily: captionFontFor(language),
      cardUrl: order.card_url,
      cardSeconds,
      musicUrl,
      musicTrimStart: adsV2MusicTrimStart(musicUrl),
      voiceUrl,
      voiceSeconds,
      // KINEO-ADS-3VAR-COR-2026-09-30 — a cor do look na montagem (null fora das 3 variações).
      tint: variationTintOf(order.brief),
      // KINEO-ANUNCIO-CONSERTOS-2026-10-12 — anúncio com foto de PRODUTO: frases no terço de baixo (não cobrem o rótulo).
      ...(adsV2ProductOverlays(order.photos) ? { overlayPlacement: 'lower_third' as const } : {}),
    })
  } catch (e) {
    await failAdsV2Order(admin, order, `montage_invalid:${e instanceof Error ? e.message : String(e)}`, '/lib/ads/v2Advance')
    return
  }
  source = cenaApplyCaptions({ source, text: narration, seconds: voiceSeconds, start: presenterSource ? 0 : ADS_V2_VOICE_START, legacyTextTrack: closeRealSource || presenterV2 ? 5 : 4, fontFamily: captionFontFor(language) }) // KINEO-ADS-CENA-2110
  // KINEO-HOME-3-CARDS-1910 — a amostra grátis fora do Close real (a do card UGC, com a pessoa, ou o anúncio de reserva dela se o ator desistir) leva a MESMA
  // KINEO-HOME-3-CARDS-1910 — marca-d'água do Close real (que já a desenha): um texto por cima de tudo, do 0 ao fim. Pago nunca passa aqui (chave 'adsv2').
  if (isAdsSampleRef(order.billing_ref) && !closeRealSource) source = adsSampleWatermarkSource(source, { text: ADS_V2_CLOSE_REAL_WATERMARK, fontFamily: captionFontFor(language), width: Number(source.width) || out.width }) // KINEO-HOME-3-CARDS-1910
  // MUSICA-ADS-2712. O áudio do apresentador pode estar no próprio vídeo.
  // A Cena 95 tem sempre locução ou fala nativa e mantém a montagem original.
  if (musicUrl && order.narration === false && !voiceUrl && !order.voice_url && !presenterRow && !presenterSource && !plan.presenter && !plan.cena) {
    try {
      const { ajustarTrilhaDoAnuncio2712 } = await import('@/lib/ads/musicaNoPonto2712')
      source = await ajustarTrilhaDoAnuncio2712(admin, order, musicUrl, source)
    } catch { /* a trilha original continua disponível */ }
  }
  // 4. Carimbo ANTES do POST (só quem ainda segura a trava): com ele e sem id, o envio é ambíguo e nunca se repete.
  const stamp = await admin
    .from('ads_v2_orders')
    .update({ assembly_submit_at: nowIso() })
    .eq('id', order.id)
    .eq('status', 'assembling')
    .eq('assembly_lease_at', leaseToken)
    .is('creatomate_render_id', null)
    .is('assembly_submit_at', null)
    .select('id')
    .maybeSingle()
  if (stamp.error || !stamp.data) return
  let renderId: string
  try {
    renderId = await submitCreatomateRender(adsV2ScriptSafeFonts(source), undefined, { userId: order.user_id }) // KINEO-ADS-FONTE-LINK-2810
  } catch (e) {
    if (e instanceof CreatomateSubmitError && e.ambiguous) {
      console.warn(`[ads-v2] Creatomate ambíguo order=${order.id} — sem reenvio; o prazo decide`)
      return
    }
    await failAdsV2Order(admin, order, `creatomate_rejected:${e instanceof Error ? e.message.slice(0, 160) : String(e)}`, '/lib/ads/v2Advance')
    return
  }
  // 5. O id do render é a PRIMEIRA coisa gravada depois do POST (uma repetição se a escrita falhar).
  const write = () => admin.from('ads_v2_orders').update({ creatomate_render_id: renderId }).eq('id', order.id).is('creatomate_render_id', null).select('id').maybeSingle()
  let w = await write()
  if (w.error) w = await write()
  if (w.error) console.error(`[ads-v2] creatomate_render_id NÃO gravado order=${order.id} render=${renderId}`)
  const voiceId = await adsV2NarrationVoiceId(order) // KINEO-APRESENTADOR-OLHOS-1910 — a voz que o anúncio usou (auditoria: a amostra da tela tem de bater com ela)
  await writeServerEvent({
    name: 'ads_v2_assembling',
    userId: order.user_id,
    path: '/lib/ads/v2Advance',
    metadata: { order_id: order.id, creatomate_render_id: renderId, voice_id: voiceId, shots: montageShots.length, card_seconds: cardSeconds, voice_seconds: voiceSeconds, music: Boolean(musicUrl), music_source: musicUrl ? musicSource : 'none', ...(presenterV2?.v2?.voiceFit ? { presenter_v2_voice_fit: presenterV2.v2.voiceFit } : {}), total_seconds: presenterSource ? Number(presenterSource.duration) : Math.round((shotsSeconds + cardSeconds) * 1000) / 1000, presenter: Boolean(presenterSource), presenter_fallback: presenterMiss, ...(fitInfo ? { fit: fitInfo } : {}) }, // KINEO-ADS-FIEL-2-1510 — o encaixe na duração // KINEO-APRESENTADOR-V2-AJUSTE-1710 — + music_source (lyria / library = a reserva automática / library_swap / stored) e o ajuste da voz do v2 · KINEO-APRESENTADOR-OLHOS-1910 — + voice_id
  })
  if (closeRealSource) await writeServerEvent({ name: 'ads_v2_close_real_assembled', userId: order.user_id, path: '/lib/ads/v2Advance', metadata: { order_id: order.id, creatomate_render_id: renderId, hero: closeRealHero, sample: isAdsSampleRef(order.billing_ref), watermark: isAdsSampleRef(order.billing_ref), photos: closeRealPlan?.photos.length ?? 0, total_seconds: Number(closeRealSource.duration), voice_seconds: voiceSeconds, voice_id: voiceId, music_source: musicUrl ? musicSource : 'none' } }) // KINEO-CLOSE-REAL-1910 — a medição do formato (gancho recortado ou foto real, amostra com marca, duração real) · KINEO-APRESENTADOR-OLHOS-1910 — + voice_id
}

async function pollAssembly(admin: SupabaseClient, order: AdsV2OrderRow): Promise<void> {
  const renderId = order.creatomate_render_id
  if (!renderId || !order.billing_ref) return
  let st
  try {
    st = await pollCreatomateRender(renderId)
  } catch {
    return // consulta falhou: tenta na próxima volta
  }
  if (st.status === 'failed' || st.status === 'cancelled') {
    await failAdsV2Order(admin, order, `creatomate_${st.status}:${(st.error ?? '').slice(0, 120)}`, '/lib/ads/v2Advance')
    return
  }
  if (st.status !== 'succeeded' || !st.url) {
    if (ageMs(order.assembly_submit_at) > ADS_V2_CREATOMATE_MAX_MS) await failAdsV2Order(admin, order, 'creatomate_stuck', '/lib/ads/v2Advance')
    return
  }
  // Cópia para o nosso bucket com a chave de cobrança como render_id (a mesma do videos.render_id).
  const assets = await persistRenderAssets({ userId: order.user_id, renderId: order.billing_ref, videoUrl: st.url, snapshotUrl: st.snapshotUrl, downloadTimeoutMs: 60_000 })
  const business = businessName(order)
  const seconds = assets.measuredSeconds ?? st.durationSeconds ?? (isEscolhaSamplePlan(order.plan?.cena?.plan) ? 8 : order.plan?.totalSeconds ?? order.seconds)
  const row = {
    user_id: order.user_id,
    status: 'completed',
    video_url: assets.videoUrl,
    thumbnail_url: assets.thumbnailUrl ?? null,
    render_id: order.billing_ref,
    topic: `${business} · Studio Ads`.slice(0, 200),
    title: business,
    platform: 'Studio Ads',
    duration: Math.round(Number(seconds) || order.seconds),
    quality_mode: ADS_V2_QUALITY,
    credits_used: order.credits_charged,
    ...(order.plan?.cena?.route === 'kling4' ? { engine_used: 'kling4' } : {}),
    ...(order.plan?.narration ? { script: order.plan.narration } : {}),
  }
  // REVISÃO 28/09 (dinheiro): o id do vídeo é RESERVADO no pedido ANTES da linha em videos. failAdsV2Order (prazo do
  // pedido, Creatomate preso) e a varredura exigem video_id nulo — com a reserva, ninguém estorna o filme que está
  // entrando na biblioteca do cliente. Linha em videos que não entra: a reserva é SOLTA (o prazo volta a decidir).
  let reserved = order.video_id
  if (!reserved) {
    const fresh = randomUUID()
    const claim = await admin.from('ads_v2_orders').update({ video_id: fresh }).eq('id', order.id).eq('status', 'assembling').is('video_id', null).select('id').maybeSingle()
    if (claim.error || !claim.data) return
    reserved = fresh
  }
  let videoId: string | null = null
  const ins = await admin.from('videos').insert({ id: reserved, ...row }).select('id').maybeSingle()
  if (!ins.error && ins.data) videoId = String((ins.data as { id: string }).id)
  else if ((ins.error as { code?: string } | null)?.code === '23505') {
    const ex = await admin.from('videos').select('id').eq('render_id', order.billing_ref).eq('user_id', order.user_id).maybeSingle()
    videoId = ex.data ? String((ex.data as { id: string }).id) : null
  }
  if (!videoId) {
    console.error(`[ads-v2] insert em videos falhou order=${order.id}:`, ins.error?.message)
    await admin.from('ads_v2_orders').update({ video_id: null }).eq('id', order.id).eq('status', 'assembling').eq('video_id', reserved)
    return
  }
  const won = await admin
    .from('ads_v2_orders')
    .update({ status: 'delivered', video_id: videoId, delivered_at: nowIso(), error: null })
    .eq('id', order.id)
    .eq('status', 'assembling')
    .eq('video_id', reserved)
    .select('id')
    .maybeSingle()
  if (!won.error && won.data) {
    await writeEscolhaEvent('delivered', order.user_id, order.id, order.plan, { video_id: videoId })
    await notifyEscolhaDelivered(admin, { ...order, status: 'delivered', video_id: videoId })
    await writeServerEvent({
      name: 'ads_v2_delivered',
      userId: order.user_id,
      path: '/lib/ads/v2Advance',
      metadata: {
        order_id: order.id,
        video_id: videoId,
        billing_ref: order.billing_ref,
        tier: order.tier,
        seconds: order.seconds,
        credits: order.credits_charged,
        measured_seconds: assets.measuredSeconds,
        copied: assets.videoUrl !== st.url,
        retake: Boolean(order.parent_order_id),
        minutes: Math.round(ageMs(order.started_at) / 6000) / 10,
      },
    })
  }
}

async function stepAssembly(admin: SupabaseClient, order: AdsV2OrderRow, justClaimedToken: string | null, shots: AdsV2ShotRow[]): Promise<void> {
  if (order.creatomate_render_id) return pollAssembly(admin, order)
  if (order.assembly_submit_at) {
    // POST ao Creatomate sem id gravado: AMBÍGUO. Nunca reenviar; passado o prazo, falha com estorno.
    if (ageMs(order.assembly_submit_at) > ADS_V2_CREATOMATE_AMBIGUOUS_MS) await failAdsV2Order(admin, order, 'creatomate_submit_ambiguous', '/lib/ads/v2Advance')
    return
  }
  let token = justClaimedToken
  if (!token) {
    // Trava de preparo vencida (a lambda anterior morreu antes do carimbo): retoma com UPDATE condicional.
    if (order.assembly_lease_at && ageMs(order.assembly_lease_at) < ADS_V2_ASSEMBLY_LEASE_MS) return
    const fresh = nowIso()
    let q = admin.from('ads_v2_orders').update({ assembly_lease_at: fresh }).eq('id', order.id).eq('status', 'assembling').is('creatomate_render_id', null).is('assembly_submit_at', null)
    q = order.assembly_lease_at ? q.eq('assembly_lease_at', order.assembly_lease_at) : q.is('assembly_lease_at', null)
    const r = await q.select('id').maybeSingle()
    if (r.error || !r.data) return
    token = fresh
  }
  try {
    await prepareAndSubmit(admin, order, token, shots)
  } catch (e) {
    // Voz/música falharam (ex.: saldo da fal): a próxima volta retoma depois da trava; o prazo do pedido decide.
    console.warn(`[ads-v2] preparo da montagem falhou order=${order.id}:`, e instanceof Error ? e.message : String(e))
  }
}

// ── avanço do pedido ──────────────────────────────────────────────────────────────────────────────────────────────
export interface AdsV2ShotView {
  engine_used?: string | null
  idx: number
  kind: string
  source: string
  attempt: number
  state: 'ready' | 'working' | 'failed'
  status: string
  url: string | null
  retake_credits: number
  /** KINEO-ADS-MELHORIAS-1410 — o plano é a foto REAL do produto (sem IA). Ausente = plano de sempre. */
  packshot?: true
  /** KINEO-ADS-REFACAO-ATOR-1410 — o plano é uma PESSOA DE IA segurando o produto (a tela diz "Pessoa de IA"). Ausente = plano de sempre. */
  ai_person?: true // KINEO-ADS-REFACAO-ATOR-1410
}
export interface AdsV2OrderView {
  engine_used?: string | null
  narration_used?: string; quality_notes?: AjusteQualityNote[] // KINEO-ADS-CENA-SEGUE-2110 — only the AJUSTE scene engine.
  order_id: string
  status: AdsV2OrderRow['status']
  tier: AdsV2Tier
  seconds: number
  credits: number
  video_id: string | null
  error: string | null
  parent_order_id: string | null
  shots: AdsV2ShotView[]
  /** KINEO-ATOR-ANUNCIO-2026-10-09 — só no pedido com ator: o estado dele (desistiu = 'skipped': o anúncio sai sem ele). */
  presenter?: { state: 'ready' | 'working' | 'skipped'; status: string; attempt: number }
}

export function adsV2View(order: AdsV2OrderRow, shots: readonly AdsV2ShotRow[]): AdsV2OrderView {
  return {
    engine_used: order.plan?.cena?.route ?? null,
    ...ajusteReviewOf(order.plan), // KINEO-ADS-CENA-SEGUE-2110 — status and order GETs share the persisted evidence.
    order_id: order.id,
    status: order.status,
    tier: order.tier,
    seconds: isEscolhaSamplePlan(order.plan?.cena?.plan) ? 8 : order.seconds,
    credits: order.credits_charged,
    video_id: order.video_id,
    error: order.status === 'failed' ? (order.error ?? 'failed') : null,
    parent_order_id: order.parent_order_id,
    ...presenterView(shots),
    shots: latestShots(shots).filter(isAdsV2PlanShotRow).map((r) => ({
      engine_used: r.engine,
      idx: r.idx,
      kind: r.kind,
      source: r.source,
      attempt: r.attempt,
      state: READY.has(r.status) ? 'ready' : r.status === 'failed' || r.status === 'stuck' ? 'failed' : 'working',
      status: r.status,
      url: READY.has(r.status) ? r.stored_url : null,
      retake_credits: r.kind === 'text' || r.kind === 'user_video' ? 0 : adsV2RetakeCredits(r.kind, order.tier),
      ...(r.kind === 'text' && adsV2IsPackshot(order.plan, r.idx) ? { packshot: true as const } : {}), // KINEO-ADS-MELHORIAS-1410 — a tela diz "Sua foto real"
      ...(adsV2IsPresenterHolds(order.plan, r.idx) ? { ai_person: true as const } : {}), // KINEO-ADS-REFACAO-ATOR-1410 — a tela diz "Pessoa de IA"
    })),
  }
}

/** KINEO-ATOR-ANUNCIO-2026-10-09 — a vista do ator (sem ator = nenhuma chave nova: a vista de antes, chave por chave). */
function presenterView(shots: readonly AdsV2ShotRow[]): { presenter?: NonNullable<AdsV2OrderView['presenter']> } {
  const r = latestShots(shots).find(isAdsV2PresenterRow)
  if (!r) return {}
  const state = READY.has(r.status) ? 'ready' : 'working' // KINEO-ADS-CENA-2110
  return { presenter: { state, status: r.status, attempt: r.attempt } }
}

/**
 * Um passo do pedido. Idempotente e seguro em paralelo (tela + cron). Nunca lança; devolve a vista do pedido.
 * `deadlineMs` limita os envios novos (o chamador tem teto de função).
 */
export async function advanceAdsV2Order(admin: SupabaseClient, orderId: string, opts: { deadlineMs: number }): Promise<AdsV2OrderView | null> {
  try {
    let { order } = await loadAdsV2Order(admin, orderId)
    if (!order) return null
    if (order.status === 'generating' || order.status === 'assembling') {
      if (ageMs(order.started_at) > ADS_V2_ORDER_MAX_MS && !order.video_id) {
        await failAdsV2Order(admin, order, 'order_timeout', '/lib/ads/v2Advance')
      } else if (order.status === 'generating') {
        await stepGenerating(admin, order, opts.deadlineMs)
      } else {
        const shots = (await loadAdsV2Shots(admin, order.id)) ?? []
        await stepAssembly(admin, order, null, shots)
      }
    }
    order = (await loadAdsV2Order(admin, orderId)).order
    if (!order) return null
    const shots = (await loadAdsV2Shots(admin, order.id)) ?? []
    return adsV2View(order, shots)
  } catch (e) {
    console.warn(`[ads-v2] avanço falhou order=${orderId}:`, e instanceof Error ? e.message : String(e))
    const { order } = await loadAdsV2Order(admin, orderId).catch(() => ({ order: null }))
    if (!order) return null
    return adsV2View(order, (await loadAdsV2Shots(admin, order.id).catch(() => null)) ?? [])
  }
}

async function stepGenerating(admin: SupabaseClient, order: AdsV2OrderRow, deadlineMs: number): Promise<void> {
  if ((order.plan as { cena?: { plan?: { marker?: string } } } | null)?.cena?.plan?.marker === 'KINEO-ADS-CENA-2110') { await (await import('@/lib/ads/cena/runtime')).advanceCenaOrder(admin, order, deadlineMs); return } // KINEO-ADS-CENA-2110 KINEO-ADS-CENA-95-2110 — prazo propagado ao canário; ausente = o corpo anterior byte a byte
  let rows = await loadAdsV2Shots(admin, order.id)
  if (!rows) return
  // Linhas que faltam (o /start caiu entre o débito e o insert): recria pelo plano gravado, sem duplicar.
  const planned = order.plan?.shots ?? []
  const have = new Set(rows.map((r) => r.idx))
  const missing = planned.filter((s) => !have.has(s.idx))
  // KINEO-ATOR-ANUNCIO-2026-10-09 — a linha do ator também é recriada (só em pedido novo: a refação copia a do pai, se pronta).
  const presenterPlan = order.parent_order_id ? null : adsV2PresenterPlanOf(order.plan)
  const presenterMissing = !!presenterPlan && !have.has(ADS_V2_PRESENTER_IDX)
  if (missing.length > 0 || presenterMissing) {
    const young = ageMs(order.started_at) < ADS_V2_ROWS_GRACE_MS
    if (order.parent_order_id) {
      // Refação: as linhas são CÓPIAS do pai + 1 plano refeito. Recriar pelo plano mandaria o anúncio INTEIRO à fal.
      if (!young) await failAdsV2Order(admin, order, 'retake_rows_missing', '/lib/ads/v2Advance')
      return
    }
    // KINEO-ADS-AMOSTRA-2026-10-09 — a amostra grátis não tem débito para conferir: a chave 'adssample-…' gravada pela
    // trava do /start (credits_charged 0) é a prova de que o início foi autorizado; recria as linhas como o pago.
    const debit = isAdsSampleRef(order.billing_ref) && order.credits_charged === 0
      ? ({ ok: true, refunded: false, amount: 0 } as const)
      : order.billing_ref
      ? await confirmAdsV2Debit(admin, { userId: order.user_id, billingRef: order.billing_ref, cost: order.credits_charged })
      : ({ ok: false, reason: 'missing' } as const)
    if (!debit.ok || debit.refunded) {
      if (!young) await failAdsV2Order(admin, order, 'rows_missing_debit_unconfirmed', '/lib/ads/v2Advance')
      return
    }
    await admin.from('ads_v2_shots').upsert(buildInitialShotRows(order.id, order.tier, { shots: missing, ...(presenterMissing && presenterPlan ? { presenter: presenterPlan } : {}) }), { onConflict: 'order_id,idx,attempt', ignoreDuplicates: true })
    rows = (await loadAdsV2Shots(admin, order.id)) ?? rows
  }
  // 1. Consulta/copia/marca cada plano em andamento (em lotes, para não estourar o prazo).
  const active = latestShots(rows).filter((r) => !READY.has(r.status) && r.status !== 'failed' && r.status !== 'stuck')
  for (let i = 0; i < active.length; i += ADS_V2_BATCH_SIZE) {
    await Promise.all(active.slice(i, i + ADS_V2_BATCH_SIZE).map((r) => pollOne(admin, order, r).catch((e) => console.warn('[ads-v2] poll falhou:', e instanceof Error ? e.message : String(e)))))
  }
  // 2. Falhas: nova tentativa sem cobrar, ou falha terminal do pedido (estorno pelo vencedor).
  rows = (await loadAdsV2Shots(admin, order.id)) ?? rows
  const stills = { used: stillsUsedOf(rows) } // KINEO-ADS-FIEL-1510
  for (const r of latestShots(rows).filter((x) => x.status === 'failed' || x.status === 'stuck')) {
    const terminal = await retryOrTerminal(admin, order, r, stills) // KINEO-ADS-FIEL-1510
    if (terminal) {
      if (terminal.startsWith('ugc_presenter_failed:')) await failRequiredUgc(admin, order, terminal); else await failAdsV2Order(admin, order, terminal, '/lib/ads/v2Advance') // KINEO-ADS-CENA-2110
      return
    }
  }
  // KINEO-ADS-FIEL-1510 — PRAZO DO ANÚNCIO: passados ~6,5 min, os planos ainda trabalhando viram a foto parada — só se TODOS couberem
  // KINEO-ADS-FIEL-1510 — no teto de 2 por pedido e todos tiverem foto (senão esperam, como antes). O job abandonado é cancelado.
  rows = (await loadAdsV2Shots(admin, order.id)) ?? rows // KINEO-ADS-FIEL-1510
  const overdue = latestShots(rows).filter(isAdsV2PlanShotRow).filter((r) => !READY.has(r.status) && !neverAi(r)).map((r) => ({ r, url: stillSourceOf(order, r) })) // KINEO-ADS-FIEL-1510
  const inHandPlan = !!order.plan && (order.plan as { productInHand?: unknown }).productInHand === true // KINEO-ADS-MAO-AJUSTE-1610 — a marca do plano novo (gravada pelo /plan)
  if (overdue.every((x) => !!x.url) && (inHandPlan ? adsV2OverdueToStillsAt({ elapsedMs: ageMs(order.started_at), working: overdue.length, stillsUsed: stillsUsedOf(rows), stillAtMs: ADS_V2_IN_HAND_STILL_AT_MS }) : adsV2OverdueToStills({ elapsedMs: ageMs(order.started_at), working: overdue.length, stillsUsed: stillsUsedOf(rows) }))) { // KINEO-ADS-FIEL-1510 · KINEO-ADS-MAO-AJUSTE-1610 — produto na mão: o prazo de 8 min
    for (const x of overdue) { if (await stillFallback(admin, order, x.r, x.url as string, `overdue:${x.r.status}`)) cancelAbandoned(x.r, x.r.status === 'image_submitted' ? 'image' : 'video') } // KINEO-ADS-FIEL-1510
  } // KINEO-ADS-FIEL-1510
  // KINEO-ADS-CENA-2110 — sem voz/prazo: falha da tentativa; UGC nunca vira anúncio de produto em silêncio.
  rows = (await loadAdsV2Shots(admin, order.id)) ?? rows
  const withVoice = await stepPresenter(admin, order, latestShots(rows).find(isAdsV2PresenterRow) ?? null)
  // 3. Envia o que ficou pronto para sair (imagens das cenas antes do vídeo).
  await dispatchAdsV2Shots(admin, withVoice, deadlineMs)
  // 4. Todos prontos → montagem (só um vence o generating→assembling).
  rows = (await loadAdsV2Shots(admin, order.id)) ?? rows
  const latest = latestShots(rows).filter(isAdsV2PlanShotRow)
  if (latest.length === 0 || latest.length < planned.length || !latest.every((r) => READY.has(r.status))) return
  // KINEO-ADS-CENA-2110 — só o ator pronto libera a montagem UGC; falha terminal exige estorno.
  const actor = latestShots(rows).find(isAdsV2PresenterRow)
  if (adsV2PresenterPlanOf(order.plan) && !actor) { await failRequiredUgc(admin, order, 'ugc_presenter_failed:missing_person'); return } // KINEO-ADS-CENA-2110
  if (actor && !READY.has(actor.status)) { // KINEO-ADS-CENA-2110
    if (cenaUgcFailureAction(actor) === 'refund') await failRequiredUgc(admin, order, `ugc_presenter_failed:${actor.reason ?? actor.status}`) // KINEO-ADS-CENA-2110
    return // KINEO-ADS-CENA-2110
  } // KINEO-ADS-CENA-2110
  const token = nowIso()
  const claim = await admin
    .from('ads_v2_orders')
    .update({ status: 'assembling', assembly_lease_at: token })
    .eq('id', order.id)
    .eq('status', 'generating')
    .select(ADS_V2_ORDER_COLS)
    .maybeSingle()
  if (claim.error || !claim.data) return
  await stepAssembly(admin, claim.data as AdsV2OrderRow, token, rows)
}
