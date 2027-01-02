import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { findBrandLogoUrl, withBrandLogo } from '@/lib/brandLogo' // KINEO-LOGO-DA-MARCA-2026-10-01
import { withHookFirstFrame } from '@/lib/hookFirstFrame' // KINEO-GANCHO-1Q-2026-10-03
import { isInternalEmail } from '@/lib/internalAccounts' // KINEO-GANCHO-1Q-2026-10-03
import { captionFontFor } from '@/lib/textLanguage' // KINEO-GANCHO-1Q-2026-10-03
import { resolverFaceless15, aplicarFaceless15, aplicarGanchoFaceless15 } from '@/lib/filmes/faceless15' // KINEO-FILMES-F1-VIRGULA-1910 [TRAVA 8.2 — vai do fundador 19/10 "vai, sim pra tudo"] — o export limpo PAGO monta o Faceless 15 s igual à prévia do /api/compose (fase pública, ou pedida por conta interna em formatFlags)
import { stripe } from '@/lib/stripe'
import {
  buildCreatomateSource,
  CreatomateSubmitError,
  estimateMp3DurationSeconds,
  generateTTS,
  scaleVoiceoverScript,
  submitCreatomateRender,
  targetWordCount,
  transcribeTTSWithTimestamps,
  uploadVoiceoverToSupabase,
  setActiveCaptionFont,
  type WhisperWord,
} from '@/lib/compose'
import { narrationLanguage } from '@/lib/textLanguage' // LOTE2-EXPORT-LIMPO-FIEL-2026-09-23
import { normalizeAspect } from '@/lib/aspect' // LOTE2-EXPORT-LIMPO-FIEL-2026-09-23
import { salvageScriptNarration, stripScriptMarkers } from '@/lib/scriptParser'
import { entrarNaMusica2712, medirPonto2712, musicaNoPontoLigada2712 } from '@/lib/musicaNoPonto2712'
import { medirTrilha3112, restaurarInicio3112, trilhaDoOriginal3112 } from '@/lib/trilhaEntregue3112'
import { selectMusicForScript } from '@/lib/musicScore'
import { grafiaDoRoteiro } from '@/lib/captionScriptSpelling' // KINEO-LEGENDA-GRAFIA-DO-ROTEIRO-2026-09-28
import { escritaDivergente } from '@/lib/escritaDaLegenda' // [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] KINEO-META95-ESCRITA-2010 — a legenda sai na escrita do roteiro (linha própria)
import { transcreverNaEscritaDoRoteiro } from '@/lib/whisperNaEscrita' // KINEO-META95-ESCRITA-2010 — Whisper com o idioma que a escrita do roteiro diz (linha própria)
// KINEO-CREDIT-INTENT-2026-07-11 — record the engine + intended cost for the
// clean re-render so /api/compose/status bills it from the server-side intent
// (not the client ?quality param), exactly like /api/compose does.
import { creditCostFor, creditCostForDuration } from '@/lib/credits/engineCost'
import { inspectActiveComposeCreditHolds } from '@/lib/credits/composeHold'
import { recordRenderIntent } from '@/lib/credits/renderIntent'
import {
  COMPOSE_CLAIM_EVENT,
  COMPOSE_CLAIM_PATH,
  composeClaimId,
  signComposeClaim,
  verifyComposeClaim,
} from '@/lib/composeClaim'
import { createHash } from 'node:crypto'
import { RENDER_REJECTED_MESSAGE } from '@/lib/render/rejectionMessage'
import { loadVerifiedCinematicClaim } from '@/lib/cinematic/claim' // KINEO-PARCEIRO-EYEBIBLE-2-1410
import { duracaoDoFilmeAssinada } from '@/lib/cinematic/duracaoDoFilme' // KINEO-PARCEIRO-EYEBIBLE-2-1410

export const maxDuration = 300
export const dynamic = 'force-dynamic'

type UnlockSubmissionCacheEntry = { promise: Promise<string>; expiresAt: number }
const unlockSubmissionCache = new Map<string, UnlockSubmissionCacheEntry>()

function submitUnlockOnce(source: Record<string, unknown>, key: string, email?: string | null): Promise<string> {
  const now = Date.now()
  for (const [cachedKey, entry] of unlockSubmissionCache) {
    if (entry.expiresAt <= now) unlockSubmissionCache.delete(cachedKey)
  }
  const cached = unlockSubmissionCache.get(key)
  if (cached) return cached.promise
  const entry: UnlockSubmissionCacheEntry = {
    promise: Promise.resolve(''),
    expiresAt: now + 30_000,
  }
  entry.promise = submitCreatomateRender(source, undefined, { email }).then(
    (renderId) => {
      entry.expiresAt = Date.now() + 10 * 60 * 1000
      return renderId
    },
    (error) => {
      if (!(error instanceof CreatomateSubmitError && error.ambiguous)) {
        unlockSubmissionCache.delete(key)
      }
      throw error
    },
  )
  unlockSubmissionCache.set(key, entry)
  return entry.promise
}

// KINEO-WM-CHECKOUT-2026-07-07 — "watermark moment" inline unlock.
//
// When a FREE-plan user's video finishes it carries a burnt-in watermark
// (see /api/compose → buildCreatomateSource, track 9 — it is baked into the MP4,
// so removing it REQUIRES a fresh render). The post-render CTA sells the $4.90
// recurring Starter intro (25 credits/month, sets profiles.has_paid=true). On
// return, the client calls THIS route with the EXACT compositing inputs. Legacy
// paid Starter Pack sessions remain valid so existing buyers do not break.
//
// This route:
//   1. Verifies the Stripe Checkout Session is PAID and belongs to this user.
//      It talks to Stripe directly, so it works even before the async webhook
//      lands (and in staging where the webhook may not be wired). No credits are
//      granted here — the webhook remains the single grantor of plan/pack
//      credits (so there is zero double-credit risk).
//   2. Sets profiles.has_paid=true (idempotent safety net; the webhook does too).
//   3. Re-renders the SAME video with watermark:false and returns render_id.
//      The client then polls the normal /api/compose/status pipeline, which
//      migrates the asset to permanent storage + writes Visual History exactly
//      like any Fast render. The clean composition costs 1 credit; if the
//      webhook grant has not landed yet, the route returns a retryable pending
//      response before any provider submission.
//
// NOTE: no exploit surface for FREE renders — the clean re-render flows through
// the standard credit path, so replaying a session_id only ever spends the
// user's own credits (same as making a normal Fast video).

interface UnlockBody {
  session_id?: string
  clip_urls?: string[]
  voiceover_script?: string
  scene_captions?: string[]
  duration?: number
  topic?: string
  language?: string
  vertical?: string
  speed?: number
  // KINEO-TRIAL-WATERMARK-2026-09-07 — o motor que MONTOU o filme original.
  // Ver REBUILD_QUALITIES abaixo: este campo governa só o RITMO do rebuild.
  quality?: string
  // LOTE2-EXPORT-LIMPO-FIEL-2026-09-23 — formato do filme original (ausente = 9:16, como sempre foi).
  aspect?: string
  // KINEO-SEEDANCE-15S-2026-09-29 (revisão E2a) — o filme de IA saiu em verbatim (response.verbatim do cinematic, o
  // MESMO campo que o /api/compose lê no claim assinado como claimVerbatim). Governa só se a narração é reescalada — o
  // texto já vem do cliente em voiceover_script, então o campo não abre nada que o corpo já não abrisse.
  verbatim?: boolean
  /** KINEO-PARCEIRO-EYEBIBLE-2-1410 — o generationId do filme de IA: a duração vem do claim ASSINADO dele (nunca do corpo), como no /api/compose. */ // KINEO-PARCEIRO-EYEBIBLE-2-1410
  generation_id?: string // KINEO-PARCEIRO-EYEBIBLE-2-1410
}

// Keep the clean re-render identical to the just-created Fast preview.
// KINEO-SEEDANCE-15S-2026-09-29 (B6) — 15 entra: o export limpo pago de um filme de 15 s do Seedance é o MESMO filme
// (sem o 15, virava 45 e a narração era reescrita para 45 s sobre 2 clipes de 10 s).
const SUPPORTED_DURATIONS = [10, 15, 30, 35, 45, 50, 60, 90] as const

// ═══ KINEO-TRIAL-WATERMARK-2026-09-07 — O REBUILD PRECISA DO MESMO RITMO ═══
// Esta rota reconstruía SEMPRE com `quality: 'fast'` — e `quality` não é um
// rótulo em lib/compose.ts: é `isFastStock`, que decide corte de 6/9s com
// reciclagem de clipe, grade, glow e letterbox do estoque. Um filme de IA
// (clipes únicos de 10s) remontado como 'fast' volta com OUTRA montagem —
// mais curta, com clipe repetido. Enquanto só o Kineo 1 saía com marca isso
// nunca aparecia; a partir do momento em que o Seedance do trial sai marcado,
// o "Download clean" passaria a devolver um filme diferente do que a pessoa
// viu. Vender export limpo e entregar outra montagem é a promessa que a casa
// não sabe cumprir — por isso a marca d'água do Seedance e esta lista sobem
// no MESMO commit.
//
// Só entram aqui as qualidades que o BUILDER CLÁSSICO monta (o mesmo
// buildCreatomateSource que /api/compose usa para 'fast' e 'cinematic_ai').
// Kling/Veo/H3/Omni/S25 passam por buildHollywoodCreatomateSource, com
// narração POR CENA — reconstruí-los daqui devolveria um filme mudo ou
// dessincronizado, então eles NÃO entram e continuam saindo limpos no trial.
//
// Vindo do cliente, `quality` governa RITMO e nada mais: não muda preço
// (`intendedCost` continua 0), não muda crédito, não muda claim assinado e
// não abre motor nenhum. O pior abuso possível é alguém pedir o ritmo de IA
// num filme de estoque que ele já pagou.
const REBUILD_QUALITIES = new Set(['fast', 'cinematic_ai'])
function rebuildQualityOf(raw: unknown): 'fast' | 'cinematic_ai' {
  const q = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
  return REBUILD_QUALITIES.has(q) ? (q as 'fast' | 'cinematic_ai') : 'fast'
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return NextResponse.json({ error: 'Storage backend is not configured.' }, { status: 500 })
    }
    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({ error: 'Payment service is not configured.' }, { status: 500 })
    }

    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
    }

    let body: UnlockBody
    try {
      body = (await req.json()) as UnlockBody
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
    }

    const sessionId = (body.session_id ?? '').trim()
    if (!sessionId) {
      return NextResponse.json({ error: 'session_id is required.' }, { status: 400 })
    }

    const clipUrls = Array.isArray(body.clip_urls)
      ? body.clip_urls.filter((u) => typeof u === 'string' && u.trim().length > 0)
      : []
    // KINEO-VOICEOVER-SALVAGE-2026-08-13 — mesma junta do `/api/compose` (ver o
    // bloco longo lá), e aqui ela é PIOR: este é o caminho pós-pagamento. Um
    // roteiro em bullets do ChatGPT saía vazio do saneamento e a pessoa que
    // acabou de passar o cartão ficava sem a entrega. Mesma ordem de resgate:
    // saneamento normal → tolerante → `topic`.
    const rawVoiceover = (body.voiceover_script ?? '').toString()
    let voiceoverScript = stripScriptMarkers(rawVoiceover)
    if (!voiceoverScript && rawVoiceover.trim()) {
      voiceoverScript = salvageScriptNarration(rawVoiceover)
    }
    if (!voiceoverScript) {
      voiceoverScript = stripScriptMarkers((body.topic ?? '').toString())
    }

    // ── 1) Verify the Stripe Checkout Session (webhook-independent) ──────────
    let paidOk = false
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId)
      const belongsToUser =
        session.metadata?.supabase_user_id === user.id || session.client_reference_id === user.id
      const isPack =
        session.mode === 'payment' && session.metadata?.pack === 'starter10'
      const subscriptionTier = session.metadata?.tier
      let isEligibleSubscription =
        session.mode === 'subscription' &&
        (subscriptionTier === 'starter' || subscriptionTier === 'basic' || subscriptionTier === 'pro')
      // KINEO-BUSINESS-84-2026-10-09 — a assinatura Business também destrava o export limpo da volta da marca d'água.
      if (session.mode === 'subscription' && subscriptionTier === 'business') isEligibleSubscription = true // KINEO-BUSINESS-84-2026-10-09
      if (isEligibleSubscription) {
        const subscriptionId =
          typeof session.subscription === 'string'
            ? session.subscription
            : session.subscription?.id
        if (!subscriptionId) {
          isEligibleSubscription = false
        } else {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId)
          isEligibleSubscription = subscription.status === 'active' || subscription.status === 'trialing'
        }
      }
      paidOk =
        session.payment_status === 'paid' &&
        session.status === 'complete' &&
        belongsToUser &&
        (isPack || isEligibleSubscription)
      if (!paidOk) {
        console.warn('[compose/unlock] session not eligible', {
          id: sessionId.slice(0, 12),
          mode: session.mode,
          payment_status: session.payment_status,
          belongsToUser,
          isPack,
          isEligibleSubscription,
        })
      }
    } catch (err) {
      console.error('[compose/unlock] stripe session retrieve failed:', err instanceof Error ? err.message : String(err))
      return NextResponse.json({ error: 'Could not verify your purchase. Please try again.' }, { status: 502 })
    }
    if (!paidOk) {
      return NextResponse.json({ error: 'This purchase could not be verified.' }, { status: 402 })
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
    const admin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey,
      { auth: { persistSession: false, autoRefreshToken: false } },
    )

    // One paid Checkout Session unlocks one clean re-render. A deterministic,
    // server-signed claim lets reloads and lost HTTP responses converge on the
    // same Creatomate job instead of spending another render.
    const generationId = `unlock_${createHash('sha256').update(sessionId).digest('hex').slice(0, 32)}`
    const claimId = composeClaimId(user.id, generationId)
    const submissionCacheKey = `${user.id}:${generationId}`
    // ═══ KINEO-UNLOCK-GRATIS-2026-08-21 — O DESBLOQUEIO NÃO COBRA CRÉDITO ═══
    // Decisão do fundador. A pessoa acabou de assinar POR CAUSA deste vídeo:
    // fez, gostou, viu a marca d'água, pagou o plano para tirá-la. Descontar
    // crédito para entregar exatamente a coisa que a fez pagar é cobrar duas
    // vezes pelo mesmo momento — como pagar a conta do restaurante e ainda
    // cobrarem a embalagem para levar.
    // E é o pior instante possível para essa cobrança: é o primeiro segundo
    // dela como cliente pagante. A primeira impressão tem de ser o produto
    // entregando o que prometeu, não o saldo caindo.
    // O CUSTO REAL PARA NÓS É QUASE ZERO: o desbloqueio só REMONTA o vídeo
    // (Creatomate, centavos). Os clipes de IA já foram gerados e pagos no
    // render original — nenhum motor roda de novo aqui.
    // Ela mantém o saldo cheio do plano recém-assinado.
    const intendedCost = 0
    let ownsSubmissionClaim = false

    const claimUnavailable = () => NextResponse.json(
      { error: 'Your clean render safety check is temporarily unavailable. Please refresh in a moment.' },
      { status: 503 },
    )

    const responseForClaim = async (row: unknown): Promise<NextResponse> => {
      const claim = row as { id?: unknown; name?: unknown; user_id?: unknown; path?: unknown; session_id?: unknown; metadata?: unknown } | null
      if (
        claim?.id !== claimId || claim.name !== COMPOSE_CLAIM_EVENT ||
        claim.user_id !== user.id || claim.path !== COMPOSE_CLAIM_PATH ||
        claim.session_id !== generationId
      ) {
        console.error('[compose/unlock] deterministic claim collision:', claimId)
        return claimUnavailable()
      }
      const metadata = claim.metadata && typeof claim.metadata === 'object'
        ? claim.metadata as Record<string, unknown>
        : {}
      const status = metadata.status === 'done' ? 'done' : metadata.status === 'pending' ? 'pending' : null
      const renderId = typeof metadata.render_id === 'string' ? metadata.render_id.trim() : ''
      if (
        !status || metadata.generation_id !== generationId || metadata.quality !== 'fast' ||
        metadata.cost !== intendedCost ||
        !verifyComposeClaim(serviceRoleKey, {
          claimId,
          userId: user.id,
          generationId,
          status,
          ...(renderId ? { renderId } : {}),
          quality: 'fast',
          cost: intendedCost,
        }, metadata.authority)
      ) {
        console.error('[compose/unlock] rejected unsigned/invalid claim:', claimId)
        return claimUnavailable()
      }
      if (status === 'done' && renderId) {
        return NextResponse.json({ verified: true, render_id: renderId, quality: 'fast', resumed: true })
      }
      const cached = unlockSubmissionCache.get(submissionCacheKey)
      if (cached && cached.expiresAt > Date.now()) {
        try {
          const recoveredRenderId = await cached.promise
          const intentStored = await recordRenderIntent({
            renderId: recoveredRenderId,
            userId: user.id,
            quality: 'fast',
            cost: intendedCost,
          })
          const recoveredMetadata = {
            generation_id: generationId,
            status: 'done',
            render_id: recoveredRenderId,
            quality: 'fast',
            cost: intendedCost,
            credit_hold: true,
            completed_at: new Date().toISOString(),
            authority: signComposeClaim(serviceRoleKey, {
              claimId,
              userId: user.id,
              generationId,
              status: 'done',
              renderId: recoveredRenderId,
              quality: 'fast',
              cost: intendedCost,
            }),
          }
          const { data: recovered } = await admin
            .from('events')
            .update({ metadata: recoveredMetadata })
            .eq('id', claimId)
            .eq('user_id', user.id)
            .eq('name', COMPOSE_CLAIM_EVENT)
            .select('id')
            .maybeSingle()
          if (intentStored || recovered?.id === claimId) {
            return NextResponse.json({
              verified: true,
              render_id: recoveredRenderId,
              quality: 'fast',
              resumed: true,
            })
          }
        } catch {
          // Ambiguous provider submissions remain pending and are never posted again.
        }
      }
      return NextResponse.json(
        { error: 'Your clean render is already being submitted.', pending: true, retry_after_ms: 3000 },
        { status: 409 },
      )
    }

    const { data: existingClaim, error: existingClaimError } = await admin
      .from('events')
      .select('id,name,user_id,path,session_id,metadata')
      .eq('id', claimId)
      .maybeSingle()
    if (existingClaimError) {
      console.error('[compose/unlock] claim preflight failed:', existingClaimError.message)
      return claimUnavailable()
    }
    if (existingClaim) return await responseForClaim(existingClaim)

    // ── 2) Safety-net: mark payment history. Clean output still requires the
    //    one-credit balance below; has_paid alone is never an entitlement.
    try {
      await admin.from('profiles').update({ has_paid: true }).eq('id', user.id)
    } catch (err) {
      // Non-fatal — the webhook will set it too; the clean render below still runs.
      console.warn('[compose/unlock] has_paid set failed (non-fatal):', err instanceof Error ? err.message : String(err))
    }

    // A legitimate buyer may return in another browser or after clearing local
    // storage. Confirm the purchase before the client unlocks paid UI even when
    // there are no captured inputs to re-compose on this device.
    if (clipUrls.length === 0 || !voiceoverScript) {
      return NextResponse.json({ verified: true, render_id: null })
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'AI service is not configured.' }, { status: 500 })
    }
    if (!process.env.CREATOMATE_API_KEY) {
      return NextResponse.json({ error: 'Render service is not configured.' }, { status: 500 })
    }

    const releaseExplicitlyRejectedClaim = async (): Promise<void> => {
      if (!ownsSubmissionClaim) return
      const { error: releaseError } = await admin
        .from('events')
        .delete()
        .eq('id', claimId)
        .eq('user_id', user.id)
        .eq('name', COMPOSE_CLAIM_EVENT)
      if (releaseError) {
        console.error('[compose/unlock] explicit rejection claim release failed:', releaseError.message)
      } else {
        ownsSubmissionClaim = false
      }
    }

    // Acquire the deterministic provider mutex and credit hold BEFORE script
    // scaling, TTS, Whisper or uploads. Parallel returns from the same checkout
    // converge here without duplicating any provider cost.
    const { error: claimInsertError } = await admin.from('events').insert({
      id: claimId,
      user_id: user.id,
      name: COMPOSE_CLAIM_EVENT,
      path: COMPOSE_CLAIM_PATH,
      session_id: generationId,
      metadata: {
        generation_id: generationId,
        status: 'pending',
        quality: 'fast',
        cost: intendedCost,
        credit_hold: true,
        authority: signComposeClaim(serviceRoleKey, {
          claimId,
          userId: user.id,
          generationId,
          status: 'pending',
          quality: 'fast',
          cost: intendedCost,
        }),
      },
    })
    if (claimInsertError) {
      if (claimInsertError.code !== '23505') {
        console.error('[compose/unlock] claim insert failed:', claimInsertError.message)
        return claimUnavailable()
      }
      const { data: racedClaim, error: racedClaimError } = await admin
        .from('events')
        .select('id,name,user_id,path,session_id,metadata')
        .eq('id', claimId)
        .maybeSingle()
      if (racedClaimError || !racedClaim) {
        console.error('[compose/unlock] claim race recheck failed:', racedClaimError?.message ?? 'claim missing')
        return claimUnavailable()
      }
      return await responseForClaim(racedClaim)
    }
    ownsSubmissionClaim = true

    const holds = await inspectActiveComposeCreditHolds({
      db: admin,
      secret: serviceRoleKey,
      userId: user.id,
      currentClaimId: claimId,
    })
    if (!holds.ok || !holds.currentSeen) {
      console.error('[compose/unlock] credit hold audit failed:', holds.ok ? 'current claim missing' : holds.error)
      await releaseExplicitlyRejectedClaim()
      return claimUnavailable()
    }

    // Wait for the webhook's credit grant before spending provider money. The
    // client treats this deterministic unlock as pending and reconnects.
    const { data: creditProfile, error: creditProfileError } = await admin
      .from('profiles')
      .select('video_credits')
      .eq('id', user.id)
      .single()
    if (creditProfileError) {
      console.error('[compose/unlock] credit verification failed:', creditProfileError.message)
      await releaseExplicitlyRejectedClaim()
      return NextResponse.json(
        { error: 'Your purchase is confirmed. Waiting for your credits…', pending: true, retry_after_ms: 2500 },
        { status: 503 },
      )
    }
    const availableCredits = Math.max(0, Number(creditProfile?.video_credits ?? 0))
    if (holds.totalHeld > availableCredits) {
      await releaseExplicitlyRejectedClaim()
      return NextResponse.json(
        { error: 'Your purchase is confirmed. Waiting for an available credit…', pending: true, retry_after_ms: 2500 },
        { status: 409 },
      )
    }

    // ── 3) Rebuild the SAME Fast video, clean (watermark:false) ──────────────
    const requestedDuration = Number(body.duration) || 45
    let duration = (SUPPORTED_DURATIONS as readonly number[]).includes(requestedDuration) // KINEO-PARCEIRO-EYEBIBLE-2-1410 — era const: o claim assinado pode encurtar (abaixo)
      ? requestedDuration
      : 45
    // ═══ LOTE2-EXPORT-LIMPO-FIEL-2026-09-23 — o export limpo PAGO é o MESMO filme ═══
    // Varredura de limites (docs/growth/VARREDURA-LIMITES-2026-09-23.md): esta rota só conhecia en/pt/es (hindi, francês,
    // árabe… voltavam narrados em inglês), não recebia o formato (16:9/1:1/4:5 voltavam 9:16 com os clipes cortados) e não
    // ajustava a fonte da legenda (devanágari/árabe podiam sair como caixinhas). Agora espelha o /api/compose: catálogo de
    // 16 línguas, formato do filme e a fonte da língua.
    // KINEO-PARCEIRO-EYEBIBLE-2-1410 — o export limpo é o MESMO filme: no roteiro próprio de um motor clássico, a duração // KINEO-PARCEIRO-EYEBIBLE-2-1410
    // ASSINADA no claim do nascimento (o filme que a rota desceu para a fala e cobrou) vence a do seletor que o navegador // KINEO-PARCEIRO-EYEBIBLE-2-1410
    // guardou. Só leitura do claim verificado (dono + assinatura); só encurta; qualquer falha = a duração de antes. // KINEO-PARCEIRO-EYEBIBLE-2-1410
    let geracaoVerificada3112 = ''
    const geracaoDoFilme = typeof body.generation_id === 'string' ? body.generation_id.trim().slice(0, 128) : '' // KINEO-PARCEIRO-EYEBIBLE-2-1410
    if (geracaoDoFilme && rebuildQualityOf(body.quality) === 'cinematic_ai') { // KINEO-PARCEIRO-EYEBIBLE-2-1410
      const nascimento = await loadVerifiedCinematicClaim({ db: admin, secret: serviceRoleKey, userId: user.id, generationId: geracaoDoFilme }).catch(() => null) // KINEO-PARCEIRO-EYEBIBLE-2-1410
      if (nascimento?.ok && nascimento.claim && nascimento.claim.status === 'settled') { // KINEO-PARCEIRO-EYEBIBLE-2-1410
        geracaoVerificada3112 = geracaoDoFilme
        duration = duracaoDoFilmeAssinada({ pedida: duration, quality: nascimento.claim.quality, claimResponse: nascimento.claim.response }) // KINEO-PARCEIRO-EYEBIBLE-2-1410
      } // KINEO-PARCEIRO-EYEBIBLE-2-1410
    } // KINEO-PARCEIRO-EYEBIBLE-2-1410
    const language = narrationLanguage(body.language) ?? 'en'
    const aspect = normalizeAspect(body.aspect)
    // KINEO-TRIAL-WATERMARK-2026-09-07 — ver REBUILD_QUALITIES.
    const rebuildQuality = rebuildQualityOf(body.quality)
    const vertical =
      typeof body.vertical === 'string' && body.vertical.trim() ? body.vertical.trim().toLowerCase() : undefined
    const explicitSpeed: number | null = (() => {
      const s = Number(body.speed)
      return Number.isFinite(s) && s > 0 ? Math.max(0.7, Math.min(1.3, s)) : null
    })()
    const sceneCaptions = Array.isArray(body.scene_captions)
      ? body.scene_captions.map((c) => (typeof c === 'string' ? c.trim() : '')).filter((c) => c.length > 0)
      : []

    // Mirror /api/compose scaling: verbatim (explicit speed) is used as-is; a
    // generated brief is scaled to the duration's word target. Falls back safely.
    let scaledScript: string
    // KINEO-SEEDANCE-15S-2026-09-29 (B6, revisão E2a) — espelho EXATO do /api/compose: pula a reescala com velocidade
    // explícita OU quando o filme de IA saiu em verbatim (lá: claimVerbatim). A versão anterior pulava por
    // `duration === 15` — no modo IA o compose REESCALA (fora de 92-125% do alvo) e o export limpo narrava outro texto.
    const unlockVerbatim = body.verbatim === true && rebuildQuality === 'cinematic_ai'
    if (explicitSpeed != null || unlockVerbatim) {
      scaledScript = voiceoverScript
    } else {
      try {
        scaledScript = await scaleVoiceoverScript(voiceoverScript, targetWordCount(duration))
        if (!scaledScript) scaledScript = voiceoverScript
      } catch {
        scaledScript = voiceoverScript
      }
    }

    let audioBuffer: Buffer
    try {
      audioBuffer = await generateTTS(scaledScript, explicitSpeed ?? 1.0, vertical, 'free', language)
    } catch (err) {
      console.error('[compose/unlock] TTS failed:', err instanceof Error ? err.message : String(err))
      await releaseExplicitlyRejectedClaim()
      return NextResponse.json({ error: 'Voiceover generation failed. Please try again.' }, { status: 502 })
    }
    if (!audioBuffer || audioBuffer.length === 0) {
      await releaseExplicitlyRejectedClaim()
      return NextResponse.json({ error: 'Voiceover generation returned no audio.' }, { status: 502 })
    }

    const realAudioDuration = estimateMp3DurationSeconds(audioBuffer)

    // Captions (best-effort word-level sync, same as /api/compose).
    let whisperWords: WhisperWord[] | undefined
    try {
      const words = await transcreverNaEscritaDoRoteiro(audioBuffer, scaledScript) // KINEO-META95-ESCRITA-2010 — Whisper na escrita do roteiro
      if (words.length > 0) whisperWords = words
      if (whisperWords && escritaDivergente(whisperWords, scaledScript)) whisperWords = undefined // KINEO-META95-ESCRITA-2010 — ainda em outra escrita: legenda pelo texto do roteiro (plano B)
    } catch {
      whisperWords = undefined
    }

    let voiceoverUrl: string
    try {
      voiceoverUrl = await uploadVoiceoverToSupabase(user.id, audioBuffer)
    } catch (err) {
      console.error('[compose/unlock] voiceover upload failed:', err instanceof Error ? err.message : String(err))
      await releaseExplicitlyRejectedClaim()
      return NextResponse.json({ error: 'Could not store the voiceover. Please try again.' }, { status: 502 })
    }

    let musicUrl: string | null = null
    let inicioTrilha3112: number | null = 0
    try {
      // Same original narration/directives/mood as the first composition.
      // Never buy another generated track merely to remove a watermark.
      musicUrl = await selectMusicForScript({
        script: voiceoverScript,
        rawScript: `${rawVoiceover}\n${String(body.topic ?? '')}`,
        vertical,
        seed: voiceoverScript,
        allowGeneration: false,
        listarFaixas: pasta => admin.storage.from('music').list(pasta),
        escolhaDoClique: async () => {
          if (typeof geracaoVerificada3112 === 'undefined' || !geracaoVerificada3112) return null
          const t = await trilhaDoOriginal3112(admin, user.id, geracaoVerificada3112)
          inicioTrilha3112 = t?.url ? t.inicio : 0
          return t
        },
      })
    } catch {
      musicUrl = null
    }

    let source: Record<string, unknown>
    try {
      setActiveCaptionFont(language) // LOTE2-EXPORT-LIMPO-FIEL-2026-09-23 — a mesma fonte por língua do /api/compose
      source = buildCreatomateSource({
        captionLanguage: language,
        clipUrls,
        voiceoverUrl,
        voiceoverScript: scaledScript,
        sceneCaptions,
        duration,
        aspect, // LOTE2-EXPORT-LIMPO-FIEL-2026-09-23
        // KINEO-TRIAL-WATERMARK-2026-09-07 — era 'fast' cravado. Este é o
        // ÚNICO ponto que passa a variar: o claim assinado, o intent de
        // cobrança, o custo 0 e todos os rótulos da resposta continuam 'fast'
        // (o protocolo do unlock não muda um byte).
        quality: rebuildQuality,
        realAudioDuration,
        // KINEO-LEGENDA-GRAFIA-DO-ROTEIRO-2026-09-28 — o export limpo PAGO mostra a marca como o roteiro escreve, igual à
        // prévia do /api/compose (o TTS daqui sempre lê scaledScript). Sem isto a versão paga voltaria com a marca errada.
        whisperWords: whisperWords ? grafiaDoRoteiro(whisperWords, scaledScript) : whisperWords,
        musicUrl,
        // Paid means a genuinely clean MP4: no watermark and no promotional
        // end card. This matches the public pricing promise.
        watermark: false,
        endCard: false,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[compose/unlock] source build failed:', msg)
      await releaseExplicitlyRejectedClaim()
      return NextResponse.json({ error: `Could not assemble the render: ${msg}` }, { status: 500 })
    }
    const faceless15 = resolverFaceless15({ interna: isInternalEmail(user.email), pedido: (body as { formatFlags?: unknown }).formatFlags ?? (body as { format_flags?: unknown }).format_flags, quality: rebuildQuality, duration, aspect, avatar: false, studioAds: false }) // KINEO-FILMES-F1-VIRGULA-1910 — a mesma decisão do /api/compose: só Seedance 1.5 de 15 s em 9:16; conta interna vem do servidor; cliente que manda formatFlags é ignorado
    const pontoAnterior = musicUrl && inicioTrilha3112 === null && medirTrilha3112(musicUrl) && musicaNoPontoLigada2712(false)
      ? medirPonto2712(musicUrl, Number(source.duration) + 3) : null
    const faceless15Relato = aplicarFaceless15(source, faceless15, { captionLanguage: language, whisperWords: whisperWords ? grafiaDoRoteiro(whisperWords, scaledScript) : null, clipSeconds: null, font: captionFontFor(language) }) // KINEO-FILMES-F1-VIRGULA-1910 — F1/F3/F4 em cima do source montado, SÍNCRONO, antes de qualquer espera (mesmo Whisper com a grafia do roteiro que o builder recebeu); desligado = source intacto, byte a byte
    if (faceless15.ativo) console.log(`[compose/unlock] KINEO-FILMES-F1-VIRGULA-1910 fases=${faceless15.fases.join(',')} ${JSON.stringify(faceless15Relato)}`) // KINEO-FILMES-F1-VIRGULA-1910
    // KINEO-LOGO-DA-MARCA-2026-10-01 — a versão limpa mantém o logo da empresa, igual ao filme original.
    withBrandLogo(source, await findBrandLogoUrl(user.id, admin)) // KINEO-LOGO-DA-MARCA-2026-10-01
    // KINEO-GANCHO-1Q-2026-10-03 — a versão limpa mantém o gancho escrito do 1º quadro, igual ao filme original (mesmo texto narrado, mesma conta medida).
    withHookFirstFrame(source, { interna: isInternalEmail(user.email), narration: scaledScript, font: captionFontFor(language) }) // KINEO-GANCHO-1Q-2026-10-03
    { const g2 = aplicarGanchoFaceless15(source, faceless15, { narration: scaledScript, font: captionFontFor(language) }); if (faceless15.ativo) console.log(`[compose/unlock] KINEO-FILMES-F1-VIRGULA-1910 F2 ${g2.motivo}`) } // KINEO-FILMES-F1-VIRGULA-1910 — F2: no formato o gancho escrito segue a fase, igual ao /api/compose; fora do formato, nada muda

    let renderId: string
    try {
      if (musicUrl && pontoAnterior) source = entrarNaMusica2712(source, musicUrl, await pontoAnterior)
      if (musicUrl && inicioTrilha3112) source = restaurarInicio3112(source, musicUrl, inicioTrilha3112)
      renderId = await submitUnlockOnce(source, submissionCacheKey, user.email)
    } catch (err) {
      console.error('[compose/unlock] Creatomate submit failed:', err instanceof Error ? err.message : String(err))
      if (err instanceof CreatomateSubmitError && err.ambiguous) {
        return NextResponse.json(
          { error: 'Your clean render submission is still being verified.', pending: true, retry_after_ms: 3000 },
          { status: 409 },
        )
      }
      await releaseExplicitlyRejectedClaim()
      return NextResponse.json({ error: RENDER_REJECTED_MESSAGE }, { status: 502 })
    }

    // KINEO-CREDIT-INTENT-2026-07-11 — this is a Fast render for a user who just
    // paid and credit-verified above, so the intended cost is exactly 1 credit.
    // /api/compose/status settles that signed cost before releasing the asset.
    const intentStored = await recordRenderIntent({
      renderId,
      userId: user.id,
      quality: 'fast',
      cost: intendedCost,
    })

    const doneMetadata = {
      generation_id: generationId,
      status: 'done',
      render_id: renderId,
      quality: 'fast',
      cost: intendedCost,
      credit_hold: true,
      completed_at: new Date().toISOString(),
      authority: signComposeClaim(serviceRoleKey, {
        claimId,
        userId: user.id,
        generationId,
        status: 'done' as const,
        renderId,
        quality: 'fast',
        cost: intendedCost,
      }),
    }
    let claimStored = false
    for (let attempt = 1; attempt <= 3 && !claimStored; attempt += 1) {
      const { data: completed, error: completeError } = await admin
        .from('events')
        .update({ metadata: doneMetadata })
        .eq('id', claimId)
        .eq('user_id', user.id)
        .eq('name', COMPOSE_CLAIM_EVENT)
        .select('id')
        .maybeSingle()
      claimStored = !completeError && completed?.id === claimId
      if (completeError) console.error('[compose/unlock] claim completion failed:', completeError.message)
    }
    if (claimStored) ownsSubmissionClaim = false
    if (!intentStored && !claimStored) {
      return NextResponse.json(
        { error: 'Your clean render was accepted and is being recovered safely.', pending: true, retry_after_ms: 5000 },
        { status: 503 },
      )
    }

    console.log(`[compose/unlock] clean re-render started user=${user.id.slice(0, 8)} render=${renderId} duration=${duration}s`)
    return NextResponse.json({ verified: true, render_id: renderId, quality: 'fast', duration })
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error)
    console.error('[compose/unlock] unexpected error:', msg)
    return NextResponse.json({ error: 'Something went wrong preparing the clean render.' }, { status: 500 })
  }
}
