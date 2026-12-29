import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
// AI Avatar (feature/ai-avatar) — orchestrator for the premium talking-avatar
// pipeline. Flow:
//   1. Narration: parse the user's script (verbatim [Pexels:] markers honored,
//      same as Fast/AI Gen) or scale the idea to the duration's word target.
//   2. TTS via the existing engine (lib/compose.generateTTS) → upload the mp3
//      to the public voiceovers bucket. The SAME mp3 is (a) lip-synced by VEED
//      and (b) the final video's narration track, so lips and audio can never
//      drift.
//   3. Submit photo+audio to VEED Fabric 1.0 (720p) on the fal queue. The
//      client polls /api/avatar-status, then kicks /api/compose with
//      avatar_url + voiceover_url (compose skips TTS in avatar mode).
//   4. B-roll cutaways: best-effort Pixabay/stock-library clips so the
//      composition can cut away from the talking head (never blocks).
//
// Billing is fully wired: the AVATAR_CREDIT_COST is held at admission and
// atomically debited via debit_video_credits before the first paid provider
// POST; terminal provider failure refunds the deterministic birth key.
//
// Protection rules live where they belong:
//   • Provider failure → the upfront debit is refunded (live via
//     /api/avatar-status, or in-route when the paid submit/claim cannot finish;
//     submitAvatarJob retries once before surfacing the error to the client).
//   • Rate limit: max 3 avatar renders in flight per account (in-memory,
//     best-effort on serverless — checkpoint 2 moves this to a DB counter
//     alongside avatar_credits).
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  estimateMp3DurationSeconds,
  generateTTS,
  scaleVoiceoverScript,
  targetWordCount,
  uploadVoiceoverToSupabase,
} from '@/lib/compose'
import { parseUserScript, stripScriptMarkers } from '@/lib/scriptParser'
import { writeServerEvent } from '@/lib/serverEvents'
// KINEO-REVERSE-TRIAL-P1-2026-08-06 — todo débito passa pelo wrapper único
// (mesmo RPC; com a flag OFF é byte-idêntico ao rpc direto).
import { debitVideoCredits } from '@/lib/credits/debit'
import {
  AvatarSubmitError,
  submitAvatarJob,
  VEED_720P_USD_PER_SECOND,
  OMNIHUMAN_720P_USD_PER_SECOND,
  PRESENTER_PRO_USD_PER_SECOND,
  PRESENTER_USD_PER_SECOND,
  performancePromptFor,
  type AvatarEngine,
  type PerformanceStyle,
} from '@/lib/avatar/veed'
import {
  AVATAR_CLAIM_EVENT,
  AVATAR_CLAIM_PATH,
  avatarClaimId,
  avatarReservationId,
  avatarValueHash,
  signAvatarClaim,
  validAvatarGenerationId,
  verifyAvatarClaim,
} from '@/lib/avatar/claim'
import { synthesizeWithVoice } from '@/lib/avatar/voice'
import { PRODUCAO_VOICE_IDS, producaoVoice } from '@/lib/ads/producao' // KINEO-PRODUCAO-VOZ-2026-10-01
import { getPixabayVideoForQueries } from '@/lib/pixabay'
import { pickLibraryClips } from '@/lib/stockLibrary'
// Avatar B-roll fix (13/06) — reuse the Phase-1 B-roll Intelligence engine so
// cutaways come from per-scene queries instead of prompt.slice(0,80) garbage
// (the "menina dançando" bug Joseph hit on 12/06).
import { brollEngine } from '@/lib/broll/broll-engine'
import { inspectActiveComposeCreditHolds } from '@/lib/credits/composeHold'
import {
  avatarBillingReference,
  markAvatarClaimPrepaid,
  refundAvatarBirthDebit,
} from '@/lib/avatar/reservation'
// KINEO-MODERACAO-2026-09-25 — o avatar anima a foto e fala o roteiro, e passava por fora da régua. Agora a foto (e o
// vídeo de origem) só valem da pasta do PRÓPRIO usuário, e roteiro + foto são conferidos numa submissão NOVA (depois da
// reivindicação, para o reenvio de quem reconecta não reler), antes do GPT/TTS e antes do débito. Falha fechada.
import { moderateContent } from '@/lib/safety/contentModeration'
import { moderationRefusalMessage, moderationRefusalStatus } from '@/lib/safety/moderationPolicy'
import { KIDS_REFUSAL_MESSAGE, kidsContentRefusal } from '@/lib/kidsCartoon/kidsCartoon' // KINEO-BEBE-QUE-FALA-2010 [TRAVA 8.2 — vai do fundador 20/10 "começa hoje"] — a regra infantil sobre os retratos do bebê-podcast
import { isBabyPodcastAvatarUrl } from '@/lib/kidsCartoon/babyPodcast' // KINEO-BEBE-QUE-FALA-2010
import { VOICE_PREVIEW_SPOKEN_MAX, voicePreviewRefusal, voicePreviewTooLong } from '@/lib/avatar/voicePreview' // LIMITES-2812

// A origem tem de estar na pasta do PRÓPRIO usuário (avatars/<uid>/). URL normalizada: `..`/`%2e` não escapam da pasta.
function isOwnAvatarUrl(url: string, userId: string, supabaseUrl: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.origin === new URL(supabaseUrl).origin &&
      parsed.pathname.startsWith(`/storage/v1/object/public/avatars/${userId}/`)
  } catch {
    return false
  }
}

export const maxDuration = 120
export const dynamic = 'force-dynamic'

// Product rule: avatar videos are locked to the 45–60s band.
const MIN_DURATION = 45
const MAX_DURATION = 60

// A provider job normally finishes in minutes. Keep its signed credit hold for
// up to two hours so parallel generation ids cannot spend more provider money
// than the user's available credits. Successful compose settles the hold.
const ACTIVE_RESERVATION_TTL_MS = 2 * 60 * 60 * 1000
const RATE_MAX = 3

/** Best-effort b-roll cutaway clips. Never throws, may return [].
 *  Hook mode passes a higher max — b-roll carries ~85% of the timeline there,
 *  so 3 clips would visibly recycle. */
async function fetchCutawayClips(queries: string[], topic: string, max = 3): Promise<string[]> {
  const urls: string[] = []
  try {
    for (const q of queries.slice(0, max)) {
      const url = await getPixabayVideoForQueries([q], false, topic.slice(0, 50))
      if (url && !urls.includes(url)) urls.push(url)
      if (urls.length >= max) break
    }
    if (urls.length < max) {
      // FALLBACK-B — curated library, same hierarchy as Fast Mode.
      for (const clip of pickLibraryClips(topic, max)) {
        if (!urls.includes(clip.url)) urls.push(clip.url)
        if (urls.length >= max) break
      }
    }
  } catch (err) {
    console.warn('[generate-avatar] b-roll fetch failed (continuing avatar-only):', err instanceof Error ? err.message : String(err))
  }
  return urls.slice(0, max)
}

// Face-app wave 1 (12/06) — Hook Avatar mode: the face speaks only the first
// ~8s. The mp3 sent to VEED is a byte-sliced copy of the FULL narration mp3
// (CBR, so a proportional slice lands within a frame of the target second) —
// the lip-synced hook therefore matches the final narration track EXACTLY,
// with zero drift, and VEED only bills ~8s instead of ~52s (≈85% cost cut).
const HOOK_SECONDS = 8

function sliceMp3Head(buffer: Buffer, totalSeconds: number, headSeconds: number): Buffer {
  if (!(totalSeconds > headSeconds + 2)) return buffer // too short — keep full
  const bytes = Math.floor(buffer.length * (headSeconds / totalSeconds))
  return buffer.subarray(0, Math.max(bytes, 1024))
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.FAL_KEY) {
      return NextResponse.json({ error: 'Avatar engine is not configured. Please contact support.' }, { status: 500 })
    }
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'AI service is not configured.' }, { status: 500 })
    }
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return NextResponse.json({ error: 'Storage backend is not configured.' }, { status: 500 })
    }

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
    if (!user) {
      return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
    }
    const userId = user.id

    let body: {
      generationId?: string
      prompt?: string
      duration?: number
      language?: string
      avatarImageUrl?: string
      // Joseph feedback 10/06 ("voz acelerou no final"): content vertical from
      // analyze-idea. Enables the Narration Engine persona + Phase 2 section
      // pacing (hook fast, PAYOFF slowed) instead of one flat TTS speed.
      vertical?: string
      // Voice dry run — generate + store ONLY the narration mp3 and return its
      // URL, skipping VEED ($) and b-roll entirely. Lets us approve pacing for
      // ~$0.02 of TTS instead of a ~$6 talking-head render. Doesn't count
      // against the avatar rate limit.
      dryRun?: boolean
      // Face-app wave 1 — avatar engine: 'fabric' (talking head, default) or
      // 'omnihuman' (full-figure body & gestures, "Pro" tier).
      engine?: string
      // Face-app wave 1 — 'hook' = face speaks only the first ~8s, b-roll
      // carries the rest (same 1 credit, ~85% lower VEED cost). 'full' = legacy.
      avatarMode?: string
      // Avatar Studio (12/06) — source VIDEO mode: a short clip of the person
      // (our storage URL) that the lipsync engine re-voices with the narration.
      // When present it takes precedence over avatarImageUrl.
      avatarSourceVideoUrl?: string
      // Verbatim fix (13/06) — 'verbatim': speak EXACTLY the user's text (no
      // GPT expansion, no 45s-minimum padding). Joseph wrote a 10s greeting
      // and the scaler invented a 52s script around it. 'expand' = legacy
      // behavior (scale to the duration's word target), now explicit.
      scriptMode?: string
      // Voice cloning (16/06) — when present, the narration is spoken in the
      // user's CLONED voice (MiniMax) instead of the default TTS engine.
      voiceId?: string
      // Scene mode (16/06) — when the source is a generated scene (e.g. the
      // person already IN a stadium wearing the jersey), the avatar must FILL
      // the whole video: no stock b-roll cutaways, length = the narration.
      noBroll?: boolean
      // Trusted performance preset. The route maps this enum to server-owned
      // prompts; arbitrary client prompt text is never forwarded to fal.
      performanceStyle?: 'natural' | 'energetic'
      // KINEO-PRODUCAO-VOZ-2026-10-01 — voz escolhida pela pessoa ('female' → nova, 'male' → onyx, OpenAI tts-1-hd). Sem o
      // campo, nada muda: verbatim sem marcadores segue onyx e o motor de persona segue com o [Pexels:] + vertical.
      voiceGender?: string
    }
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
    }

    const prompt = (body.prompt ?? '').trim()
    if (!prompt) {
      return NextResponse.json({ error: 'Your script or idea is required.' }, { status: 400 })
    }

    const dryRun = body.dryRun === true
    const noBroll = body.noBroll === true
    // A hook render is only valid when b-roll exists to carry the remaining
    // timeline. Otherwise the composer would stretch an ~8s avatar over the
    // full narration and produce a frozen/black tail.
    const hookMode = body.avatarMode === 'hook' && !noBroll

    // Source must be OUR storage URL (uploaded via /api/avatar/upload) —
    // never an arbitrary external URL (no SSRF / hot-linking surface).
    // Dry runs don't need a source (voice-only).
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const storagePrefix = `${supabaseUrl}/storage/v1/object/public/avatars/`
    const avatarImageUrl = (body.avatarImageUrl ?? '').trim()
    // Avatar Studio — video source takes precedence and forces the lipsync engine.
    const avatarSourceVideoUrl = (body.avatarSourceVideoUrl ?? '').trim()
    const videoMode = avatarSourceVideoUrl.length > 0
    // KINEO-PRESENTER-2026-07-10 — Kling AI Avatar v2 Standard + Pro accepted.
    const engine: AvatarEngine = videoMode
      ? 'lipsync'
      : body.engine === 'omnihuman' ? 'omnihuman'
      : body.engine === 'presenter_pro' ? 'presenter_pro'
      : body.engine === 'presenter' ? 'presenter'
      : 'fabric'
    const performanceStyle: PerformanceStyle =
      body.performanceStyle === 'energetic' ? 'energetic' : 'natural'
    if (!dryRun && videoMode && (!avatarSourceVideoUrl.startsWith(storagePrefix) || !isOwnAvatarUrl(avatarSourceVideoUrl, userId, supabaseUrl as string))) {
      return NextResponse.json({ error: 'Please upload your video first.' }, { status: 400 })
    }
    if (!dryRun && !videoMode && (!avatarImageUrl.startsWith(storagePrefix) || !isOwnAvatarUrl(avatarImageUrl, userId, supabaseUrl as string))) {
      return NextResponse.json({ error: 'Please upload your photo first.' }, { status: 400 })
    }

    // KINEO-AVATAR-120-2026-07-06 — avatar videos use UNIVERSAL video_credits
    // (not the retired separate avatar_credits add-on). The balance is held at
    // admission and atomically debited before the first paid provider POST;
    // terminal provider rejection/failure refunds the deterministic birth key.
    // The 402 matches the universal out-of-credits shape used by Fast/compose
    // (upsell:'credits' → the $4.90 pack / plan upgrade modal), NOT the retired
    // avatar_pack. Voice dry runs (internal, cents of TTS) skip the gate.
    // KINEO-REBASE-2026-07-10 — 220 → 110 (2:1 credit rebase). This gate was
    // missed in the rebase push and stayed at 220 while compose/status debits
    // 110 — users with 110-219 credits were wrongly blocked. Fixed here.
    // KINEO-PRESENTER-2026-07-10 — per-engine cost: 'presenter' (Kling AI
    // Avatar v2 Standard, $0.0562/s → ~$3.37/60s real cost) charges 70
    // credits (~71% margin on Creator $/cr; Joseph subiu 60→70 em 10/07); the
    // Kling Presenter Pro, VEED, and OmniHuman stay at 110. Keep in sync with
    // creditCostFor() in compose/status ('presenter' → 70, 'avatar' → 110).
    const AVATAR_CREDIT_COST = engine === 'presenter' ? 70 : 110
    const forceVerbatim = body.scriptMode === 'verbatim'
    const requested = Number(body.duration) || MIN_DURATION
    // Verbatim fix (13/06) — the 45–60s lock exists so EXPANDED scripts fit
    // the Shorts format. In verbatim mode the user's text IS the video, so a
    // 10s greeting renders as ~10s (sanity-clamped 3–90s) instead of being
    // padded with invented content.
    const duration = forceVerbatim
      ? Math.max(3, Math.min(90, Math.round(requested)))
      : Math.max(MIN_DURATION, Math.min(MAX_DURATION, Math.round(requested)))
    const language = body.language === 'pt' ? 'pt' : body.language === 'es' ? 'es' : 'en'
    const vertical = typeof body.vertical === 'string' && body.vertical.trim()
      ? body.vertical.trim().toLowerCase()
      : undefined
    const chosenVoice = producaoVoice(body.voiceGender) // KINEO-PRODUCAO-VOZ-2026-10-01 — null = o caminho de sempre

    // ── 1. Narration text ────────────────────────────────────────────────
    // A browser-created id is persisted before this request starts. The events
    // row is the cross-instance idempotency claim; avatar_jobs is a reservation
    // acquired before any paid provider submission, never an after-the-fact lock.
    const generationId = typeof body.generationId === 'string' ? body.generationId.trim() : ''
    if (!dryRun && !validAvatarGenerationId(generationId)) {
      return NextResponse.json(
        { error: 'This avatar is missing its safety id. Please start it again.' },
        { status: 400 },
      )
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
    const supabaseAdminUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
    let avatarAdmin: SupabaseClient | null = null
    let ownsAvatarClaim = false
    let ownsAvatarReservation = false
    let reservationId = ''
    let claimId = ''
    let requestFingerprint = ''
    let avatarDebitConfirmed = false
    let avatarDebitBalance: number | null = null
    let avatarPrepaidAt = ''
    const claimStartedAt = new Date().toISOString()

    const safetyUnavailable = () => NextResponse.json(
      { error: 'Avatar safety check is temporarily unavailable. Nothing new was submitted. Please retry.' },
      { status: 503 },
    )

    async function releaseAvatarSubmission(): Promise<boolean> {
      if (avatarDebitConfirmed && generationId) {
        const refunded = await refundAvatarBirthDebit({
          userId,
          generationId,
          creditCost: AVATAR_CREDIT_COST,
        })
        if (!refunded.ok) {
          console.error('[generate-avatar] refusing to release before refund confirmation:', refunded.error)
          return false
        }
        avatarDebitConfirmed = false
      }
      if (!avatarAdmin) return true
      if (ownsAvatarReservation && reservationId) {
        const { error } = await avatarAdmin
          .from('avatar_jobs')
          .delete()
          .eq('request_id', reservationId)
          .eq('user_id', userId)
        if (error) console.error('[generate-avatar] reservation release failed:', error.message)
        else ownsAvatarReservation = false
      }
      if (ownsAvatarClaim && claimId) {
        const { error } = await avatarAdmin
          .from('events')
          .delete()
          .eq('id', claimId)
          .eq('user_id', userId)
          .eq('name', AVATAR_CLAIM_EVENT)
          .is('metadata->>abandoned_refund_claimed_at', null) // KINEO-AVATAR-ESTORNO-2010 — cleanup tardio não remove a revogação de entrega reservada pelo sweep
        if (error) console.error('[generate-avatar] claim release failed:', error.message)
        else ownsAvatarClaim = false
      }
      return !ownsAvatarClaim && !ownsAvatarReservation
    }

    async function responseForClaimRow(row: unknown): Promise<NextResponse> {
      const claim = row as {
        id?: unknown
        name?: unknown
        user_id?: unknown
        path?: unknown
        session_id?: unknown
        metadata?: unknown
        created_at?: unknown
      } | null
      if (
        !avatarAdmin || !claim || claim.id !== claimId || claim.name !== AVATAR_CLAIM_EVENT ||
        claim.user_id !== userId || claim.path !== AVATAR_CLAIM_PATH || claim.session_id !== generationId
      ) {
        console.error(`[generate-avatar] deterministic claim collision id=${claimId}`)
        return safetyUnavailable()
      }
      const metadata = claim.metadata && typeof claim.metadata === 'object'
        ? claim.metadata as Record<string, unknown>
        : {}
      const status = metadata.status === 'settled'
        ? 'settled'
        : metadata.status === 'done'
          ? 'done'
          : metadata.status === 'pending'
            ? 'pending'
            : null
      const fingerprint = typeof metadata.fingerprint === 'string' ? metadata.fingerprint : ''
      const claimCreditCost = typeof metadata.credit_cost === 'number' && Number.isInteger(metadata.credit_cost)
        ? metadata.credit_cost
        : null
      const responseHash = typeof metadata.response_hash === 'string' ? metadata.response_hash : ''
      const response = metadata.response && typeof metadata.response === 'object' && !Array.isArray(metadata.response)
        ? metadata.response as Record<string, unknown>
        : null
      if (
        !status || !fingerprint || fingerprint !== requestFingerprint || claimCreditCost !== AVATAR_CREDIT_COST ||
        !verifyAvatarClaim(serviceRoleKey, {
          claimId,
          userId,
          generationId,
          status,
          fingerprint,
          creditCost: claimCreditCost,
          ...(responseHash ? { responseHash } : {}),
        }, metadata.authority)
      ) {
        console.error(`[generate-avatar] rejected invalid/conflicting claim id=${claimId}`)
        return NextResponse.json(
          { error: 'This avatar safety id belongs to a different request. Please start again.' },
          { status: 409 },
        )
      }
      if (metadata.abandoned_refund_claimed_at) return safetyUnavailable() // KINEO-AVATAR-ESTORNO-2010 — claim reservado para estorno nunca expõe resposta por replay
      if (status === 'done' || status === 'settled') {
        if (!response || !responseHash || avatarValueHash(response) !== responseHash) {
          console.error(`[generate-avatar] rejected corrupt replay response id=${claimId}`)
          return safetyUnavailable()
        }
        return NextResponse.json({ ...response, resumed: true })
      }
      const createdAtMs = typeof claim.created_at === 'string' ? Date.parse(claim.created_at) : Number.NaN
      if (Number.isFinite(createdAtMs) && Date.now() - createdAtMs > ACTIVE_RESERVATION_TTL_MS) {
        // A pending claim older than the provider request window cannot ever
        // expose a request id to this user. Close it deterministically so a
        // transport-ambiguous POST or crashed worker cannot lock their credits
        // forever. Refund is confirmed before the signed claim is removed.
        const refunded = await refundAvatarBirthDebit({
          userId,
          generationId,
          creditCost: AVATAR_CREDIT_COST,
        })
        if (!refunded.ok) {
          console.error('[generate-avatar] stale pending refund not confirmed:', refunded.error)
          return NextResponse.json(
            { error: 'Your previous avatar attempt is being reconciled. Please retry shortly.', pending: true, retry_after_ms: 5000 },
            { status: 503 },
          )
        }
        const { data: deleted, error: deleteError } = await avatarAdmin
          .from('events')
          .delete()
          .eq('id', claimId)
          .eq('user_id', userId)
          .eq('name', AVATAR_CLAIM_EVENT)
          .eq('metadata->>status', 'pending')
          .eq('metadata->>authority', metadata.authority as string)
          .is('metadata->>abandoned_refund_claimed_at', null) // KINEO-AVATAR-ESTORNO-2010 — replay pending iniciado antes do sweep não apaga o claim marcado enquanto o refund aguardava
          .select('id')
          .maybeSingle()
        if (deleteError || deleted?.id !== claimId) {
          console.error('[generate-avatar] stale pending claim close failed:', deleteError?.message ?? 'claim changed')
          return safetyUnavailable()
        }
        await avatarAdmin
          .from('avatar_jobs')
          .delete()
          .eq('request_id', reservationId)
          .eq('user_id', userId)
        return NextResponse.json(
          {
            error: refunded.credits > 0
              ? `Your previous avatar attempt expired and ${refunded.credits} credits were refunded automatically. Retrying is safe.`
              : 'Your previous avatar attempt expired before charging. Retrying is safe.',
            retry_same_generation: true,
            creditsRefunded: refunded.credits,
          },
          { status: 409 },
        )
      }
      return NextResponse.json(
        { error: 'This avatar is already being submitted.', pending: true, retry_after_ms: 3000 },
        { status: 409 },
      )
    }

    async function completeAvatarClaim(response: Record<string, unknown>): Promise<boolean> {
      if (!avatarAdmin || !ownsAvatarClaim) return false
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        const { data: currentRow, error: currentError } = await avatarAdmin
          .from('events')
          .select('metadata')
          .eq('id', claimId)
          .eq('user_id', userId)
          .eq('name', AVATAR_CLAIM_EVENT)
          .maybeSingle()
        if (currentError || !currentRow) {
          console.error('[generate-avatar] could not load claim before completion:', currentError?.message ?? 'row missing')
          return false
        }
        const currentMetadata = currentRow.metadata && typeof currentRow.metadata === 'object'
          ? currentRow.metadata as Record<string, unknown>
          : {}
        if (currentMetadata.abandoned_refund_claimed_at) return false // KINEO-AVATAR-ESTORNO-2010 — o submit/enriquecimento tardio não pode reabrir entrega depois da reserva do sweep
        if (currentMetadata.status === 'settled') return true
        if (currentMetadata.status !== 'pending' && currentMetadata.status !== 'done') {
          console.error('[generate-avatar] claim has invalid completion status:', currentMetadata.status)
          return false
        }
        const currentAuthority = typeof currentMetadata.authority === 'string'
          ? currentMetadata.authority
          : ''
        const currentResponse = currentMetadata.response && typeof currentMetadata.response === 'object' && !Array.isArray(currentMetadata.response)
          ? currentMetadata.response as Record<string, unknown>
          : {}
        // avatar-status may bind the completed Fal URL while optional B-roll is
        // still resolving. Re-read on every CAS retry and preserve that URL.
        const completedVideoUrl = typeof currentResponse.completed_video_url === 'string'
          ? currentResponse.completed_video_url
          : ''
        const safeResponse = completedVideoUrl
          ? { ...response, completed_video_url: completedVideoUrl }
          : response
        const responseHash = avatarValueHash(safeResponse)
        const metadata = {
          ...currentMetadata,
          generation_id: generationId,
          status: 'done',
          fingerprint: requestFingerprint,
          credit_cost: AVATAR_CREDIT_COST,
          response: safeResponse,
          response_hash: responseHash,
          started_at: claimStartedAt,
          completed_at: new Date().toISOString(),
          ...(avatarDebitConfirmed ? {
            prepaid_billing_reference: avatarBillingReference(userId, generationId),
            prepaid_debited_at: avatarPrepaidAt || new Date().toISOString(),
          } : {}),
          authority: signAvatarClaim(serviceRoleKey, {
            claimId,
            userId,
            generationId,
            status: 'done',
            fingerprint: requestFingerprint,
            creditCost: AVATAR_CREDIT_COST,
            responseHash,
          }),
        }
        const { data, error } = await avatarAdmin
          .from('events')
          .update({ metadata })
          .eq('id', claimId)
          .eq('user_id', userId)
          .eq('name', AVATAR_CLAIM_EVENT)
          .eq('metadata->>authority', currentAuthority)
          .is('metadata->>abandoned_refund_claimed_at', null) // KINEO-AVATAR-ESTORNO-2010 — CAS contra a reserva concorrente, inclusive se o worker leu antes dela
          // Optional B-roll enrichment can finish after the client has already
          // composed and paid. Never downgrade that concurrently-settled hold
          // back to `done`.
          .neq('metadata->>status', 'settled')
          .select('id')
          .maybeSingle()
        if (!error && data?.id === claimId) return true
        console.warn(`[generate-avatar] claim completion attempt ${attempt} raced:`, error?.message ?? 'claim changed')
      }
      return false
    }

    if (!dryRun) {
      if (!serviceRoleKey || !supabaseAdminUrl) {
        console.error('[generate-avatar] durable claim unavailable: service-role env missing')
        return safetyUnavailable()
      }
      avatarAdmin = createAdminClient(supabaseAdminUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
      claimId = avatarClaimId(user.id, generationId)
      reservationId = avatarReservationId(user.id, generationId)
      requestFingerprint = avatarValueHash({
        prompt,
        duration,
        language,
        avatarImageUrl,
        avatarSourceVideoUrl,
        engine,
        performanceStyle,
        hookMode,
        noBroll,
        forceVerbatim,
        voiceId: typeof body.voiceId === 'string' ? body.voiceId.trim() : '',
        vertical: vertical ?? '',
        // KINEO-PRODUCAO-VOZ-2026-10-01 — só entra quando escolhida: sem voz, a impressão digital é a de sempre (mesmo hash).
        ...(chosenVoice ? { voiceGender: chosenVoice } : {}),
      })
      const pendingMetadata = {
        generation_id: generationId,
        status: 'pending',
        fingerprint: requestFingerprint,
        credit_cost: AVATAR_CREDIT_COST,
        started_at: claimStartedAt,
        authority: signAvatarClaim(serviceRoleKey, {
          claimId,
          userId: user.id,
          generationId,
          status: 'pending',
          fingerprint: requestFingerprint,
          creditCost: AVATAR_CREDIT_COST,
        }),
      }
      const { error: claimError } = await avatarAdmin.from('events').insert({
        id: claimId,
        user_id: user.id,
        name: AVATAR_CLAIM_EVENT,
        path: AVATAR_CLAIM_PATH,
        session_id: generationId,
        metadata: pendingMetadata,
      })
      if (claimError) {
        if ((claimError as { code?: string }).code !== '23505') {
          console.error('[generate-avatar] durable claim failed:', claimError.message)
          return safetyUnavailable()
        }
        const { data: existing, error: existingError } = await avatarAdmin
          .from('events')
          .select('id,name,user_id,path,session_id,metadata,created_at')
          .eq('id', claimId)
          .maybeSingle()
        if (existingError || !existing) {
          console.error('[generate-avatar] claim replay read failed:', existingError?.message ?? 'row missing')
          return safetyUnavailable()
        }
        return await responseForClaimRow(existing)
      }
      ownsAvatarClaim = true

      // Admission is based on signed, still-active claims rather than a naked
      // balance read. This is a real credit hold: concurrent generation ids are
      // ordered deterministically and their prefix cost may never exceed the
      // current balance. The same claim becomes `settled` after successful
      // compose, while abandoned holds expire after two hours.
      const activeSince = new Date(Date.now() - ACTIVE_RESERVATION_TTL_MS).toISOString()
      const { data: claimRows, error: activeClaimsError } = await avatarAdmin
        .from('events')
        .select('id,user_id,path,session_id,metadata,created_at')
        .eq('name', AVATAR_CLAIM_EVENT)
        .eq('user_id', user.id)
        .gte('created_at', activeSince)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
        .limit(50)
      if (activeClaimsError) {
        console.error('[generate-avatar] active credit holds lookup failed:', activeClaimsError.message)
        await releaseAvatarSubmission()
        return safetyUnavailable()
      }

      let activeHoldCount = 0
      let currentClaimSeen = false
      for (const row of claimRows ?? []) {
        const metadata = row.metadata && typeof row.metadata === 'object'
          ? row.metadata as Record<string, unknown>
          : {}
        const status = metadata.status === 'done'
          ? 'done'
          : metadata.status === 'pending'
            ? 'pending'
            : null
        if (!status) continue
        const rowGenerationId = typeof row.session_id === 'string' ? row.session_id : ''
        const rowFingerprint = typeof metadata.fingerprint === 'string' ? metadata.fingerprint : ''
        const rowResponseHash = typeof metadata.response_hash === 'string' ? metadata.response_hash : ''
        const rowCreditCost = typeof metadata.credit_cost === 'number' && Number.isInteger(metadata.credit_cost)
          ? metadata.credit_cost
          : null
        const valid = Boolean(
          rowGenerationId && rowFingerprint && rowCreditCost !== null && rowCreditCost > 0 && rowCreditCost <= 1000 &&
          row.id === avatarClaimId(user.id, rowGenerationId) &&
          row.user_id === user.id && row.path === AVATAR_CLAIM_PATH &&
          verifyAvatarClaim(serviceRoleKey, {
            claimId: row.id as string,
            userId: user.id,
            generationId: rowGenerationId,
            status,
            fingerprint: rowFingerprint,
            creditCost: rowCreditCost,
            ...(rowResponseHash ? { responseHash: rowResponseHash } : {}),
          }, metadata.authority)
        )
        if (!valid) {
          console.error('[generate-avatar] ignored invalid active credit hold:', row.id)
          continue
        }
        activeHoldCount += 1
        if (row.id === claimId) {
          currentClaimSeen = true
        }
      }
      if (!currentClaimSeen) {
        console.error('[generate-avatar] newly inserted credit hold could not be verified')
        await releaseAvatarSubmission()
        return safetyUnavailable()
      }

      // Cross-engine admission: Fast/AI compose jobs and Avatar jobs share the
      // same credit balance. Count both signed claim types, deduped by the
      // Avatar->Compose generation id, before any provider submission.
      const providerHolds = await inspectActiveComposeCreditHolds({
        db: avatarAdmin,
        secret: serviceRoleKey,
        userId: user.id,
        currentClaimId: claimId,
      })
      if (!providerHolds.ok || !providerHolds.currentSeen) {
        console.error('[generate-avatar] cross-engine hold audit failed:', providerHolds.ok ? 'current claim missing' : providerHolds.error)
        await releaseAvatarSubmission()
        return safetyUnavailable()
      }
      const allProviderCreditsHeld = providerHolds.totalHeld

      const { data: avProfile, error: profileError } = await avatarAdmin
        .from('profiles')
        .select('video_credits')
        .eq('id', user.id)
        .single()
      if (profileError || typeof avProfile?.video_credits !== 'number') {
        console.error('[generate-avatar] credit balance lookup failed:', profileError?.message ?? 'invalid balance')
        await releaseAvatarSubmission()
        return safetyUnavailable()
      }
      const videoCreditBalance = avProfile.video_credits
      if (activeHoldCount > RATE_MAX) {
        await releaseAvatarSubmission()
        return NextResponse.json(
          { error: 'You have 3 avatar videos rendering already — please wait for one to finish.' },
          { status: 429 },
        )
      }
      if (allProviderCreditsHeld > videoCreditBalance) {
        await releaseAvatarSubmission()
        const creditsHeldByOtherJobs = Math.max(0, allProviderCreditsHeld - AVATAR_CREDIT_COST)
        const availableBalance = Math.max(0, videoCreditBalance - creditsHeldByOtherJobs)
        return NextResponse.json(
          {
            error: `Avatar videos cost ${AVATAR_CREDIT_COST} credits. ${creditsHeldByOtherJobs > 0 ? 'Your active avatar renders already reserve part of your balance. ' : ''}You have ${availableBalance} credits available.`,
            upsell: 'credits',
            outOfCredits: true,
            balance: availableBalance,
            upgrade: '/pricing',
          },
          { status: 402 },
        )
      }

      // Keep the provider request id mapped to its authenticated owner for
      // status polling. The placeholder is replaced after the single submit.
      const { error: reservationError } = await avatarAdmin.from('avatar_jobs').insert({
        request_id: reservationId,
        user_id: user.id,
        engine,
      })
      if (reservationError) {
        console.error('[generate-avatar] reservation insert failed:', reservationError.message)
        await releaseAvatarSubmission()
        return safetyUnavailable()
      }
      ownsAvatarReservation = true
    }

    const previaLonga = dryRun ? voicePreviewTooLong(prompt, forceVerbatim) : null // LIMITES-2812 — "ouvir a voz" tem tamanho máximo
    if (previaLonga) return NextResponse.json({ error: previaLonga }, { status: 400 })

    // Porta de moderação: nada foi cobrado nem enviado a fornecedor ainda (GPT/TTS vêm logo abaixo, o débito bem depois).
    // Barrado = solta a reivindicação e a reserva pelo caminho de sempre. Dry run confere só o texto (não valida foto);
    // vídeo de origem idem (o servidor não extrai quadro).
    const avatarSafety = await moderateContent({
      surface: 'avatar',
      stage: 'input',
      userId,
      text: prompt,
      imageUrls: !dryRun && !videoMode ? [avatarImageUrl] : [],
      meta: { engine, dry_run: dryRun, video_mode: videoMode, generation_id: generationId || null },
    })
    if (!avatarSafety.ok) {
      await releaseAvatarSubmission()
      return NextResponse.json(
        { error: moderationRefusalMessage(avatarSafety.reason), code: avatarSafety.reason === 'blocked' ? 'moderation' : `moderation_${avatarSafety.reason}` },
        { status: moderationRefusalStatus(avatarSafety.reason) },
      )
    }

    // KINEO-BEBE-QUE-FALA-2010 — retrato do bebê-podcast (avatars/<uid>/baby-podcast-*, copiado pelo /api/baby-podcast/prepare): o roteiro passa também pela regra
    // KINEO-BEBE-QUE-FALA-2010 — infantil (sem romance, violência, zombaria, produto adulto) — vale fora da tela também. Antes do TTS e do débito; barrado = solta tudo.
    if (!dryRun && !videoMode && isBabyPodcastAvatarUrl(avatarImageUrl, userId) && kidsContentRefusal(prompt)) { await releaseAvatarSubmission(); return NextResponse.json({ error: KIDS_REFUSAL_MESSAGE.en, code: 'kids_rule' }, { status: 422 }) } // KINEO-BEBE-QUE-FALA-2010
    const recusaDaPrevia = dryRun ? await voicePreviewRefusal(supabase, userId, body.voiceId) : null // LIMITES-2812 — voz da casa ou a da própria conta, e teto por dia
    if (recusaDaPrevia) return NextResponse.json({ error: recusaDaPrevia.error }, { status: recusaDaPrevia.status })
    const parsed = parseUserScript(prompt)
    const verbatim = parsed.hasMarkers && parsed.segments.length > 0
    let narration: string
    if (verbatim) {
      narration = parsed.narration
    } else if (forceVerbatim) {
      // Verbatim fix (13/06) — speak EXACTLY what the user typed. No GPT
      // rewrite, no padding to a word target. What you write is what plays.
      narration = stripScriptMarkers(prompt)
    } else {
      const clean = stripScriptMarkers(prompt)
      try {
        narration = (await scaleVoiceoverScript(clean, targetWordCount(duration))) || clean
      } catch {
        narration = clean
      }
    }
    if (dryRun) narration = narration.slice(0, VOICE_PREVIEW_SPOKEN_MAX) // LIMITES-2812 — vale também quando o texto não foi encurtado
    const speed = verbatim ? parsed.speed : 1.0

    // ── 2. TTS (the exact audio VEED will lip-sync) ──────────────────────
    // Joseph feedback 10/06 — the flat single-speed TTS rushed the PAYOFF
    // ("TITO SAH" gritado rápido demais). Passing the MARKED script + vertical
    // turns on the Narration Engine: persona voice + Phase 2 per-section
    // pacing (hook punchy, payoff slowed for drama). generateTTS strips the
    // markers itself, so nothing leaks into the narration. Tier 'cinematic' =
    // the avatar is the flagship product. Falls back to the flat pass when
    // the script has no markers or no vertical was sent (legacy behavior).
    const cloneVoiceId = typeof body.voiceId === 'string' && body.voiceId.trim() ? body.voiceId.trim() : null
    const ttsSource = verbatim ? prompt : narration
    let audioBuffer: Buffer
    try {
      if (cloneVoiceId) {
        // Cloned voice — speak the clean narration in the user's OWN voice
        // (MiniMax). On ANY failure, fall back to the default TTS so the render
        // never dies just because voice cloning hiccuped.
        try {
          audioBuffer = await synthesizeWithVoice({ voiceId: cloneVoiceId, text: narration, language })
        } catch (cloneErr) {
          console.warn('[generate-avatar] cloned voice failed, falling back to default TTS:', cloneErr instanceof Error ? cloneErr.message : String(cloneErr))
          audioBuffer = await generateTTS(ttsSource, speed ?? 1.0, vertical, 'cinematic', language, null, { prazoMs: 35_000 /* VOZ-GEMINI-2212 */ })
        }
      } else if (chosenVoice) {
        // KINEO-PRODUCAO-VOZ-2026-10-01 — a voz que a pessoa escolheu (Produção do Ads), sem o truque do [Pexels:] +
        // vertical. OpenAI tts-1-hd direto, como o /api/ads/voice: fala EXATAMENTE o texto limpo, ritmo 1,0, sem pausas
        // dramáticas — o mp3 acaba quando as palavras acabam (a mesma razão do passe plano do verbatim).
        const { openai } = await import('@/lib/openai')
        const speech = await openai.audio.speech.create(
          { model: 'tts-1-hd', voice: PRODUCAO_VOICE_IDS[chosenVoice], input: stripScriptMarkers(narration).slice(0, 4000), speed: 1 },
          { timeout: 55_000, maxRetries: 0 },
        )
        audioBuffer = Buffer.from(await speech.arrayBuffer())
      } else {
        // Verbatim tail fix (13/06) — the 'cinematic' Narration Engine adds
        // dramatic pauses/padding, which inflates the mp3 past the actual
        // speech on short word-for-word lines (Joseph's 5s greeting rendered
        // as a 9s video with a dead tail). Verbatim uses the FLAT pass: the
        // audio ends when the words end.
        audioBuffer = forceVerbatim && !verbatim
          ? await generateTTS(ttsSource, 1.0, undefined, 'free', language, null, { prazoMs: 35_000 /* VOZ-GEMINI-2212 */ })
          : await generateTTS(ttsSource, speed ?? 1.0, vertical, 'cinematic', language, null, { prazoMs: 35_000 /* VOZ-GEMINI-2212 */ })
      }
    } catch (err) {
      console.error('[generate-avatar] TTS failed:', err instanceof Error ? err.message : String(err))
      await releaseAvatarSubmission()
      return NextResponse.json({ error: 'Voiceover generation failed. Please try again.' }, { status: 502 })
    }
    if (!audioBuffer || audioBuffer.length === 0) {
      await releaseAvatarSubmission()
      return NextResponse.json({ error: 'Voiceover generation returned no audio.' }, { status: 502 })
    }
    const realAudioDuration = estimateMp3DurationSeconds(audioBuffer)

    // ═══ KINEO-AVATAR-R1-2026-09-09 — O AVATAR NUNCA TEVE RASTRO NEM PISO ═══
    // Relatório dos motores (09/09): os 3 únicos filmes de Avatar da história
    // têm 3 segundos — o compose usa a duração REAL da narração e o roteiro de
    // teste era uma frase. 70–110 créditos por 3 s é um defeito de produto, não
    // do fornecedor. E o fluxo inteiro não gravava um único evento de servidor.
    // (1) piso de narração: menos de 12 s de fala não vira render pago;
    // (2) evento de despacho com a duração real, para o placar enxergar o motor.
    const AVATAR_MIN_NARRATION_SECONDS = 12
    void writeServerEvent({
      name: 'avatar_dispatch_received',
      userId: user.id,
      path: '/api/generate-avatar',
      metadata: { engine, dry_run: dryRun, requested_duration: duration, real_audio_duration: Number(realAudioDuration.toFixed(1)), verbatim, prompt_length: prompt.length },
    })
    if (!dryRun && realAudioDuration < AVATAR_MIN_NARRATION_SECONDS) {
      await releaseAvatarSubmission()
      void writeServerEvent({
        name: 'avatar_narration_too_short',
        userId: user.id,
        path: '/api/generate-avatar',
        metadata: { engine, real_audio_duration: Number(realAudioDuration.toFixed(1)), min_seconds: AVATAR_MIN_NARRATION_SECONDS, verbatim },
      })
      return NextResponse.json(
        {
          error: `Your narration is ${realAudioDuration.toFixed(1)} seconds. An avatar film needs at least ${AVATAR_MIN_NARRATION_SECONDS} seconds of speech (about 30 words) — add to your script, or switch off "use my script as is" to let Kineo expand it. You were not charged.`,
          narration_too_short: true,
          real_audio_duration: Number(realAudioDuration.toFixed(1)),
          min_seconds: AVATAR_MIN_NARRATION_SECONDS,
        },
        { status: 422 },
      )
    }

    // OmniHuman 1.5 at 720p hard-caps audio at 60 seconds. Reject before any
    // upload/provider submit so the user gets a clear message and spends no
    // credits. Voice-only dry runs remain available for longer scripts.
    if (!dryRun && engine === 'omnihuman' && realAudioDuration > 60) {
      await releaseAvatarSubmission()
      return NextResponse.json(
        {
          error: `Pro body & gestures supports up to 60 seconds. Your narration is ${realAudioDuration.toFixed(1)} seconds — shorten the script and try again.`,
        },
        { status: 422 },
      )
    }

    // fabric (VEED), presenter_pro (Kling Pro), and lipsync bill the provider
    // PER SECOND up to ~90s against a FLAT credit charge, so a long narration
    // can run the real provider cost past what we charged. Cap them at 60s
    // (the same limit omnihuman already enforces) BEFORE the paid submit — the
    // charge has not happened yet, so the user spends nothing. LIMITES-2812 — Presenter
    // (Kling Standard) also bills per second against a flat charge: the page offers up to
    // 90 s, and the final film with a presenter ends at 90 s, so a longer voice would lose its ending.
    const engineMaxSeconds = engine === 'presenter' ? 90 : engine === 'fabric' || engine === 'presenter_pro' || engine === 'lipsync' ? 60 : null
    if (!dryRun && engineMaxSeconds !== null && realAudioDuration > engineMaxSeconds) {
      await releaseAvatarSubmission()
      return NextResponse.json(
        {
          error: `Narration too long for this engine, max ${engineMaxSeconds}s. Your narration is ${realAudioDuration.toFixed(1)} seconds — shorten the script and try again.`,
        },
        { status: 400 },
      )
    }

    let voiceoverUrl: string
    try {
      voiceoverUrl = await uploadVoiceoverToSupabase(user.id, audioBuffer)
    } catch (err) {
      console.error('[generate-avatar] voiceover upload failed:', err instanceof Error ? err.message : String(err))
      await releaseAvatarSubmission()
      return NextResponse.json({ error: 'Could not store the voiceover. Please try again.' }, { status: 502 })
    }

    // ── Voice dry run: stop here — mp3 stored, zero fal spend ────────────
    if (dryRun) {
      console.log(`[generate-avatar] DRY RUN voice-only user=${user.id.slice(0, 8)} audio=${realAudioDuration.toFixed(1)}s vertical=${vertical ?? '-'}`)
      return NextResponse.json({
        mode: 'avatar_dry_run',
        voiceover_url: voiceoverUrl,
        voiceover_script: narration,
        real_audio_duration: realAudioDuration,
        speed: speed ?? 1.0,
        verbatim,
      })
    }

    // ── 3. Submit to the avatar engine (720p) on the fal queue ──────────
    // 'fabric' = VEED talking head; 'omnihuman' = full-figure body & gestures.
    // Hook mode lip-syncs ONLY the head slice of the narration mp3 — the slice
    // is byte-identical to the start of the full track, so lips stay locked.
    let avatarAudioUrl = voiceoverUrl
    let avatarHookSeconds: number | null = null
    if (hookMode && realAudioDuration > HOOK_SECONDS + 2) {
      const hookBuffer = sliceMp3Head(audioBuffer, realAudioDuration, HOOK_SECONDS)
      if (hookBuffer.length < audioBuffer.length) {
        try {
          avatarAudioUrl = await uploadVoiceoverToSupabase(user.id, Buffer.from(hookBuffer))
          const measured = estimateMp3DurationSeconds(Buffer.from(hookBuffer))
          avatarHookSeconds = measured > 2 && measured < realAudioDuration ? measured : HOOK_SECONDS
        } catch (err) {
          // Fall back to a full-length avatar rather than failing the render.
          console.warn('[generate-avatar] hook slice upload failed — falling back to full avatar:', err instanceof Error ? err.message : String(err))
          avatarAudioUrl = voiceoverUrl
          avatarHookSeconds = null
        }
      }
    }

    // Atomically debit the signed birth job before the first paid Fal POST.
    // This closes the gap where another endpoint could spend the same balance
    // while the raw avatar MP4 was already rendering.
    const billingReference = avatarBillingReference(userId, generationId)
    const { data: debitedBalance, error: debitError } = await debitVideoCredits(supabase, {
      userId,
      renderId: billingReference,
      cost: AVATAR_CREDIT_COST,
    })
    if (debitError || typeof debitedBalance !== 'number') {
      console.error('[generate-avatar] upfront debit failed:', debitError?.message ?? 'no balance returned')
      await releaseAvatarSubmission()
      const insufficient = /balance|credit|insufficient/i.test(debitError?.message ?? '')
      return NextResponse.json(
        {
          error: insufficient
            ? `Avatar generation needs ${AVATAR_CREDIT_COST} credits. Your available balance changed before it could start.`
            : 'Your credit charge could not be confirmed. Nothing was submitted.',
          needed: AVATAR_CREDIT_COST,
          balance: typeof debitedBalance === 'number' ? debitedBalance : 0,
        },
        { status: insufficient ? 402 : 503 },
      )
    }
    avatarDebitConfirmed = true
    avatarDebitBalance = debitedBalance
    avatarPrepaidAt = new Date().toISOString()
    if (!(await markAvatarClaimPrepaid({ userId, generationId }))) {
      const released = await releaseAvatarSubmission()
      return NextResponse.json(
        {
          error: released
            ? 'Avatar billing could not be signed. Your credits were refunded automatically.'
            : 'Avatar billing is being reconciled. Please retry this same generation.',
          pending: !released,
          retry_after_ms: released ? undefined : 3000,
        },
        { status: 503 },
      )
    }

    let requestId: string
    try {
      requestId = await submitAvatarJob({
        imageUrl: videoMode ? undefined : avatarImageUrl,
        videoUrl: videoMode ? avatarSourceVideoUrl : undefined,
        audioUrl: avatarAudioUrl,
        resolution: '720p',
        engine,
        performancePrompt: performancePromptFor(engine, performanceStyle),
      })
    } catch (err) {
      const ambiguous = err instanceof AvatarSubmitError ? err.ambiguous : true
      console.error('[generate-avatar] provider submit failed:', JSON.stringify({
        ambiguous,
        status: err instanceof AvatarSubmitError ? err.status : null,
        message: err instanceof Error ? err.message : String(err),
      }))
      if (ambiguous) {
        return NextResponse.json(
          { error: 'Avatar submission is still being verified.', pending: true, retry_after_ms: 5000 },
          { status: 409 },
        )
      }
      const released = await releaseAvatarSubmission()
      return NextResponse.json(
        {
          error: released
            ? 'The avatar engine rejected the job. Your credits were refunded automatically.'
            : 'The avatar engine rejected the job and your refund is still being confirmed. Please retry this same generation.',
          pending: !released,
        },
        { status: released ? 502 : 503 },
      )
    }
    if (!requestId) {
      const released = await releaseAvatarSubmission()
      return NextResponse.json(
        {
          error: released
            ? 'The avatar engine could not accept the job. Your credits were refunded automatically.'
            : 'The avatar engine could not accept the job and your refund is still being confirmed.',
          pending: !released,
        },
        { status: released ? 502 : 503 },
      )
    }

    // Fix 1 (12/06) — register the job for the DB-backed rate limit (replaces
    // the per-lambda Map). Best-effort: a failed insert never fails the render.
    try {
      if (avatarAdmin && ownsAvatarReservation) {
        const { error: reservationPublishError } = await avatarAdmin
          .from('avatar_jobs')
          .update({ request_id: requestId, engine })
          .eq('request_id', reservationId)
          .eq('user_id', user.id)
        if (reservationPublishError) {
          throw reservationPublishError
        }
        reservationId = requestId
      }
    } catch (err) {
      console.warn('[generate-avatar] avatar_jobs insert failed (non-blocking):', err instanceof Error ? err.message : String(err))
    }

    // ── 4. B-roll cutaways (best-effort) ─────────────────────────────────
    // Hook mode: b-roll carries everything after the hook → fetch up to 6.
    // B-roll fix (13/06) — scripts WITHOUT [Pexels:] markers used to search
    // with prompt.slice(0,80) (raw user text) → irrelevant stock ("menina
    // dançando"). Now the Phase-1 brollEngine derives per-scene queries from
    // the ACTUAL narration; the raw slice is only the last-resort fallback.
    const estSeconds = avatarHookSeconds != null
      ? avatarHookSeconds
      : realAudioDuration > 4 ? realAudioDuration : duration
    const usdPerSecond =
      engine === 'presenter' ? PRESENTER_USD_PER_SECOND
      : engine === 'presenter_pro' ? PRESENTER_PRO_USD_PER_SECOND
      : engine === 'omnihuman' ? OMNIHUMAN_720P_USD_PER_SECOND
      : VEED_720P_USD_PER_SECOND
    // KINEO-AVATAR-R1-2026-09-09 — o fornecedor aceitou: request id, custo estimado
    // e a duração real ficam no banco (antes, só no log da Vercel, que expira).
    void writeServerEvent({
      name: 'avatar_provider_submitted',
      userId: user.id,
      path: '/api/generate-avatar',
      metadata: { engine, request_id: requestId, generation_id: generationId, real_audio_duration: Number(realAudioDuration.toFixed(1)), estimated_seconds: Math.round(estSeconds), estimated_cost_usd: Number((estSeconds * usdPerSecond).toFixed(2)), credits: AVATAR_CREDIT_COST },
    })
    const baseResponse: Record<string, unknown> = {
      mode: 'avatar',
      engine,
      avatar_mode: avatarHookSeconds != null ? 'hook' : 'full',
      avatar_hook_seconds: avatarHookSeconds,
      generationId,
      avatar_request_id: requestId,
      voiceover_url: voiceoverUrl,
      voiceover_script: narration,
      real_audio_duration: realAudioDuration,
      clip_urls: [],
      duration,
      speed: speed ?? 1.0,
      verbatim,
      avatar_credits_needed: AVATAR_CREDIT_COST,
      credits_needed: AVATAR_CREDIT_COST,
      credits_charged: AVATAR_CREDIT_COST,
      balance: avatarDebitBalance,
      estimated_seconds: Math.round(estSeconds),
      estimated_cost_usd: Number((estSeconds * usdPerSecond).toFixed(2)),
    }
    // Publish the provider request id before optional b-roll work. A lost HTTP
    // response can now replay safely from another server instance.
    //
    // Refund-gap guard: completeAvatarClaim is what binds avatar_request_id into
    // the SIGNED claim response — the ONLY place /api/avatar-status can later find
    // this request to auto-refund a provider failure (avatar-% is excluded from
    // the daily sweep, refund.ts:101). If the binding never lands, a later fal
    // failure would strand the already-debited credits with no live refund path.
    // So on binding failure we do NOT leave the debit dangling: refund + release
    // the claim/reservation in-route. The client never received avatar_request_id
    // and cannot poll/compose, so nothing paid is delivered — refunding is safe.
    if (!(await completeAvatarClaim(baseResponse))) {
      const released = await releaseAvatarSubmission()
      return NextResponse.json(
        {
          error: released
            ? 'Your avatar could not be finalized safely, so your credits were refunded automatically. Please try again.'
            : 'Your avatar is being recovered safely. Please retry this same generation.',
          pending: !released,
          retry_after_ms: released ? undefined : 5000,
        },
        { status: released ? 502 : 503 },
      )
    }

    let queries: string[]
    if (verbatim) {
      queries = parsed.segments.map((s) => s.pexelsQuery).filter(Boolean)
    } else {
      queries = []
      try {
        const plan = await brollEngine({
          script: narration,
          niche: vertical ?? 'facts',
          tone: 'energetic',
          duration,
          language,
        })
        if (plan.degraded !== true && Array.isArray(plan.scenes)) {
          queries = plan.scenes.map((s) => s.pexelsQuery).filter(Boolean)
        }
      } catch (err) {
        console.warn('[generate-avatar] brollEngine failed — falling back to topic slice:', err instanceof Error ? err.message : String(err))
      }
      if (queries.length === 0) queries = [narration.slice(0, 80)]
    }
    // Scene mode → no cutaways: the avatar (already in the scene) carries the
    // whole video, so it stays "you in the stadium" the entire time and the
    // length follows the narration (no b-roll padding stretching it out).
    const clipUrls = noBroll
      ? []
      : await fetchCutawayClips(queries, narration, avatarHookSeconds != null ? 6 : 3)

    console.log(
      `[generate-avatar] submitted user=${user.id.slice(0, 8)} engine=${engine} request=${requestId} audio=${estSeconds.toFixed(1)}s clips=${clipUrls.length} generationId=${generationId}`,
    )

    const finalResponse: Record<string, unknown> = { ...baseResponse, clip_urls: clipUrls }
    // B-roll is optional. Upgrade the replay payload when possible; the already
    // published base response remains sufficient to finish the paid avatar.
    await completeAvatarClaim(finalResponse)
    return NextResponse.json({
      mode: 'avatar',
      engine,
      avatar_mode: avatarHookSeconds != null ? 'hook' : 'full',
      avatar_hook_seconds: avatarHookSeconds,
      generationId,
      avatar_request_id: requestId,
      voiceover_url: voiceoverUrl,
      voiceover_script: narration,
      real_audio_duration: realAudioDuration,
      clip_urls: clipUrls,
      duration,
      speed: speed ?? 1.0,
      verbatim,
      // Cost contract for the UI. Key kept for client compatibility; both
      // fields expose the exact per-engine universal-credit charge.
      avatar_credits_needed: AVATAR_CREDIT_COST,
      credits_needed: AVATAR_CREDIT_COST,
      credits_charged: AVATAR_CREDIT_COST,
      balance: avatarDebitBalance,
      estimated_seconds: Math.round(estSeconds),
      estimated_cost_usd: Number((estSeconds * usdPerSecond).toFixed(2)),
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[generate-avatar] unexpected error:', msg)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}
