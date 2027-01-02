import { NextResponse } from 'next/server'
import { filmeNaFrente } from '@/lib/create/filmeProntoNaFrente3112'
import { filmeNaoVisto } from '@/lib/create/filmeNaoVisto3112'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { validFilmDraftId } from '@/lib/create/homeFilmSignupReceipt'
import { awaitingVideoRow, recentFilm } from '@/lib/create/filmReturnTiming3012'
import { COMPOSE_CLAIM_EVENT, COMPOSE_CLAIM_PATH, composeClaimId, validComposeGenerationId, verifyComposeClaim } from '@/lib/composeClaim'
import { CINEMATIC_CLAIM_EVENT, CINEMATIC_CLAIM_PATH, verifyCinematicClaimRow, loadVerifiedCinematicClaim, CINEMATIC_DELIVERABLE_REFUND_REASONS } from '@/lib/cinematic/claim'
import { readVerifiedQualityRejection } from '@/lib/cinematic/qualityRejection'
import { readVerifiedSceneRetryHold } from '@/lib/cinematic/sceneRetry'
import { activeRenderDuration } from '@/lib/standardDurations'
import { estaNascendo, geracaoMorreu } from '@/lib/renders/emVoo0912'

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-RESUME-RENDER-2026-08-04 — READ-ONLY probe: "what is the truth about
// this user's latest render right now?"
//
// WHY: closing the tab during a render used to strand the user. The client's
// resume path depends on a localStorage snapshot; when that snapshot is gone
// (cleared storage, another browser/device) or the restore gate wedges on a
// flaky auth round-trip, /generate showed only the blind red banner "Still
// checking for an in-progress render" — no progress, no link, no exit. Real
// incident (04/08 ~04:54Z): the render had already COMPLETED in `videos`
// while the founder stared at that banner.
//
// This route reads the SAME durable server-side sources the compose lock
// already uses — nothing new is written anywhere:
//   • `events` rows with name=compose_submission_claim (the distributed
//     submission mutex written by /api/compose before any provider POST;
//     metadata carries status pending|done, render_id, quality, duration)
//   • `videos` rows keyed by render_id (written by /api/compose/status on the
//     first successful poll — i.e. "this render is done and persisted")
//
// Decision, scoped to the authenticated user and a 15-minute window:
//   claim without a videos row, newer than any completed video → 'rendering'
//   completed videos row                                       → 'completed'
//   neither                                                    → 'none'
//
// A claim whose render actually FAILED at the provider also reports
// 'rendering' here (we deliberately do NOT poll Creatomate from this probe —
// read-only, zero provider traffic); the client's "Check progress" resumes
// the normal /api/compose/status poll, which surfaces the honest failure.
//
// Auth: session cookie (same as compose/status). Service role only for the
// reads, always filtered to user.id. Degrades to state:'none' on any lookup
// fault so the page never gets a NEW dead end from its dead-end fix.
//
// KINEO-CREDIT-INTEGRITY-2026-08-05 — CINEMATIC RENDERS WERE INVISIBLE HERE.
// A cinematic generation is DEBITED and submitted to fal by
// /api/generate-video-cinematic, and only reaches /api/compose (and therefore
// only writes a compose_submission_claim) AFTER every clip finishes. Between
// those two moments — the `fal_polling` stage, the longest and most expensive
// part of the job — this probe returned state:'none'. Incident 05/08 03:08Z /
// 03:17Z: two paid cinematic renders (110 credits) sat in fal_polling with no
// compose claim and no `videos` row, so the pill said nothing and the user had
// no evidence the render ever existed.
// We now also read the signed cinematic birth claim (name=
// cinematic_submission_claim, status=settled = provider submitted AND debited).
// It carries no Creatomate render id, so it is reported with render_id:null and
// resumable:false — the client must NOT offer "Check progress" for it (there is
// nothing to poll on /api/compose/status yet), only show that it is alive.
// ═══════════════════════════════════════════════════════════════════════════

export const dynamic = 'force-dynamic'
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

const ACTIVE_WINDOW_MS = 15 * 60 * 1000

// KINEO-SPRINT-V1V4-2026-08-31 (#3) — escolhe o tema que vai virar o episodio
// 2. Le so o que ja estava no banco; nao inventa titulo nem chama modelo.
function seriesSeedFrom(title: unknown, topic: unknown): string | null {
  const clean = (value: unknown): string =>
    typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
  const fromTitle = clean(title)
  if (fromTitle) return fromTitle.slice(0, 180)
  const rawTopic = typeof topic === 'string' ? topic : ''
  if (rawTopic.includes('\n')) return null
  const fromTopic = clean(rawTopic)
  if (!fromTopic || fromTopic.length > 180) return null
  return fromTopic
}

export async function GET(req: Request) {
  try {
    const supabase = createServerSupabase()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceKey) {
      console.warn('[compose/active] service-role env missing — probe degraded')
      return NextResponse.json({ state: 'none', degraded: true })
    }
    const admin = createAdminClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // A aba pode voltar horas depois. Nunca substituir o pedido dela pelo último filme da conta.
    const busca = req?.url ? new URL(req.url).searchParams : null
    if (busca?.has('generationId') || busca?.has('renderId') || busca?.has('pedido')) {
      const userId = user.id, order = busca.get('pedido')
      let generationId = busca.get('generationId')
      let completedAt: unknown
      let orderBirth: Awaited<ReturnType<typeof loadVerifiedCinematicClaim>> | undefined
      let renderId = busca.get('renderId')
      const incerto = () => NextResponse.json({ state: 'none', degraded: true })
      const absent = () => NextResponse.json({ state: 'none', missing: true })
      let recovery: { owner_id: string; pedido: string; resume: Record<string, unknown> } | undefined
      if (order !== null) {
        if (!validFilmDraftId(order) || generationId !== null || renderId !== null) return absent()
        const rows = await admin.from('events').select('id,name,user_id,path,session_id,metadata,created_at')
          .eq('user_id', userId).eq('name', CINEMATIC_CLAIM_EVENT).eq('path', CINEMATIC_CLAIM_PATH)
          .eq('metadata->studio_order->>id', order).in('metadata->>status', ['pending', 'done', 'settled']).limit(2)
        if (rows.error) return incerto()
        if (rows.data?.length !== 1 || !validComposeGenerationId(rows.data[0].session_id)) return absent()
        const id = rows.data[0].session_id as string
        const verified = verifyCinematicClaimRow({ row: rows.data[0], secret: serviceKey, userId, generationId: id })
        if (!verified.ok) return absent()
        const film = verified.claim
        if (!film || film.userId !== userId || film.generationId !== id || film.studioOrder?.id !== order || film.status === 'released') return absent()
        orderBirth = verified
        generationId = id
        recovery = { owner_id: userId, pedido: order, resume: {
          ...film.studioOrder, generation: id, started: Date.parse(film.startedAt),
          engine: film.engine.startsWith('kling4-') ? 'hollywood' : film.engine,
        } }
      }
      if (generationId !== null) {
        if (!validComposeGenerationId(generationId) || renderId !== null) return incerto()
        const claimId = composeClaimId(userId, generationId)
        const { data, error } = await admin.from('events').select('metadata').eq('id', claimId).eq('user_id', userId)
          .eq('name', COMPOSE_CLAIM_EVENT).eq('path', COMPOSE_CLAIM_PATH).eq('session_id', generationId).maybeSingle()
        const m = data?.metadata
        if (error || (m && (m.generation_id !== generationId || !verifyComposeClaim(serviceKey, { claimId, userId, generationId,
          status: m.status, renderId: m.render_id, quality: m.quality, cost: m.cost }, m.authority)))) return incerto()
        if (m?.status !== 'done') {
          const birth = orderBirth ?? await loadVerifiedCinematicClaim({ db: admin, secret: serviceKey, userId, generationId })
          if (!birth.ok) return incerto()
          if (!birth.claim) return m ? incerto() : NextResponse.json({ generation_id: generationId, state: 'none', missing: true })
          if (m?.quality_rejection) {
            const rejection = await readVerifiedQualityRejection({ db: admin, secret: serviceKey, userId, generationId })
            if (rejection?.outcome === 'second_free_restored') return NextResponse.json({
              ...rejection, qualityCheckFailed: true, generationId, generation_id: generationId, error: rejection.message, state: 'failed',
            })
            if (rejection) return NextResponse.json({ generation_id: generationId, refunded: rejection.refunded,
              error: 'This video did not pass its quality check. It will not restart automatically.', state: 'failed' })
          }
          if (recovery && !recentFilm(birth.claim.startedAt)) return absent()
          if (birth.claim.status !== 'released') return NextResponse.json({ ...recovery, generation_id: generationId, starting: birth.claim.status !== 'settled',
            slow: birth.claim.falModels?.some(model => /kling/i.test(model)), state: 'rendering' })
          const refunded = birth.claim.creditCost > 0 && CINEMATIC_DELIVERABLE_REFUND_REASONS.has(birth.claim.resolutionReason)
          return NextResponse.json({ generation_id: generationId,
            ...(birth.claim.response?.motivo === 'conteudo' ? { motivo: 'conteudo' } : {}),
            refunded, error: refunded ? 'This cinematic generation was closed and its credits were refunded.' : undefined, state: 'failed' })
        }
        completedAt = m.completed_at
        renderId = m.render_id
      }
      if (!renderId || renderId.length > 200) return incerto()
      const { data, error } = await admin.from('videos').select('id, video_url, title, quality_mode, duration, created_at, published_via')
        .eq('user_id', userId).eq('render_id', renderId).eq('status', 'completed')
        .or('published_via.is.null,published_via.neq.quarantine').maybeSingle()
      if (error) return incerto()
      if (data?.published_via === 'quarantine' || (generationId && !data?.video_url)) {
        if (!data && awaitingVideoRow(completedAt)) {
          const hidden = await admin.from('videos').select('id').eq('user_id', userId)
            .eq('render_id', renderId).eq('published_via', 'quarantine').maybeSingle()
          if (hidden.error) return incerto()
          if (hidden.data) return NextResponse.json({ generation_id: generationId, state: 'removed' })
          return NextResponse.json({ ...recovery, generation_id: generationId, assembling: true, state: 'rendering' })
        }
        return NextResponse.json({ generation_id: generationId, state: 'removed' })
      }
      if (recovery && !recentFilm(data?.created_at)) return absent()
      return NextResponse.json({ ...recovery, generation_id: generationId, render_id: renderId,
        ...(data?.video_url ? { owner_id: userId, title: data.title, quality_mode: data.quality_mode, duration: data.duration } : {}),
        state: data?.video_url ? 'completed' : 'none', video_id: data?.id != null ? String(data.id) : null, video_url: data?.video_url })
    }

    const since = new Date(Date.now() - ACTIVE_WINDOW_MS).toISOString()

    const [claimsResult, videoResult, cinematicResult] = await Promise.all([
      admin
        .from('events')
        .select('id, metadata, session_id, created_at')
        .eq('user_id', user.id)
        .eq('name', COMPOSE_CLAIM_EVENT)
        .eq('path', COMPOSE_CLAIM_PATH)
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(5),
      admin
        .from('videos')
        .select('id, video_url, thumbnail_url, title, topic, render_id, created_at, quality_mode, duration')
        .eq('user_id', user.id)
        .eq('status', 'completed')
        .or('published_via.is.null,published_via.neq.quarantine')
        // KINEO-ADS-CONSERTOS-1410 — o anúncio do Studio Ads (videos.platform = 'Studio Ads') não é episódio: a pílula
        // KINEO-ADS-CONSERTOS-1410 — "Your video is ready / Next episode →" nunca nasce dele. Um .neq sozinho jogaria fora as
        // KINEO-ADS-CONSERTOS-1410 — linhas com platform nulo (NULL <> x é nulo no SQL); por isso o OR com is.null.
        .or('platform.is.null,platform.neq."Studio Ads"') // KINEO-ADS-CONSERTOS-1410
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      // The cinematic birth claim: written (and debited) before the fal
      // submission, settled once the provider accepted the clips. This is the
      // ONLY server-side evidence a cinematic render exists during fal_polling.
      admin
        .from('events')
        .select('id, metadata, session_id, created_at')
        .eq('user_id', user.id)
        .eq('name', CINEMATIC_CLAIM_EVENT)
        .eq('path', CINEMATIC_CLAIM_PATH)
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(5),
    ])

    if (claimsResult.error) {
      console.warn('[compose/active] claim lookup failed:', claimsResult.error.message)
      return NextResponse.json({ state: 'none', degraded: true })
    }
    const claims = Array.isArray(claimsResult.data) ? claimsResult.data : []

    // ═══════════════════════════════════════════════════════════════════════
    // KINEO-RENDER-MORTO-2026-09-01 — a sonda parou de mentir sobre render morto.
    // O cabecalho deste arquivo ja avisava (04/08) que uma claim cujo render
    // FALHOU tambem reporta 'rendering' aqui, confiando que o poll de
    // /api/compose/status contaria a verdade depois. So que os erros que mais
    // matam cliente novo (analise de topico, guard de narracao) acontecem ANTES
    // de existir render no provedor: nao ha nada para aquele poll descobrir e o
    // spinner gira ate a janela de 15 min expirar. Medido em 7 dias: 3 pessoas
    // clicaram na pilula 6, 4 e 1 vez atras de um video que ja tinha morrido —
    // e as tres tem ZERO videos na vida inteira. A verdade sempre esteve na
    // MESMA tabela, a uma leitura de distancia.
    // ═══════════════════════════════════════════════════════════════════════
    const failureResult = await admin
      .from('events')
      .select('metadata, created_at')
      .eq('user_id', user.id)
      .eq('name', 'generation_stage_error')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(20) // a primeira é a mais nova, como antes; as outras dizem se ESTE filme falhou (PAREDE-NASCENDO-2512)
    if (failureResult.error) {
      console.warn('[compose/active] failure lookup failed:', failureResult.error.message)
    }
    // Mesmo formato do recentVideo logo acima — o padrao ja provado neste arquivo.
    const failureRows = failureResult.error ? null : failureResult.data
    const failureRow = Array.isArray(failureRows) && failureRows.length > 0 ? failureRows[0] : null
    const failureAt = failureRow ? Date.parse(String(failureRow.created_at ?? '')) : NaN
    const failureMessage = (() => {
      if (!failureRow || !failureRow.metadata || typeof failureRow.metadata !== 'object') return ''
      const meta = failureRow.metadata as Record<string, unknown>
      const text = typeof meta.error === 'string' ? meta.error.trim() : ''
      return text && text.length <= 400 ? text : ''
    })()
    // So e morte se o erro veio DEPOIS do nascimento daquela claim. Quem falhou
    // na tentativa 1 e recomecou continua vendo 'rendering' na tentativa 2.
    const diedAfter = (claimAtMs: number) =>
      Number.isFinite(failureAt) && Number.isFinite(claimAtMs) && failureAt > claimAtMs
    // PAREDE-NASCENDO-2512 — a claim `pending`/`done` já se resolveu em segundos; hoje o servidor leva 46 s na mediana e até 148 s para confirmar o filme. Nesse
    // intervalo a resposta era 'none', e quem voltava à tela via os planos no meio do próprio filme. O `state` não muda: quem religa um render ou trava um
    // segundo pedido decide como antes. Só se acrescenta que há um filme começando; quem lê é a parede de planos e a pílula do filme em andamento. Vale o que é
    // deste filme: nem a falha nem a entrega de outro filme da conta tira o aviso, e é a mesma regra da Library, para onde a pessoa vai.
    const nascendo = cinematicResult.error || !Array.isArray(cinematicResult.data) ? undefined
      : cinematicResult.data.find((row) => estaNascendo(row, Date.now()) && !geracaoMorreu(row, failureRows ?? []))
    const comecando = nascendo ? { starting_at: nascendo.created_at } : {}
    const deadRenderResponse = (claimAt: unknown) =>
      NextResponse.json({
        ...comecando,
        state: 'failed',
        render_id: null,
        resumable: false,
        started_at: claimAt ?? null,
        failed_at: failureRow ? failureRow.created_at : null,
        message: failureMessage || 'This render stopped before it finished.',
      })
    const recentVideo = videoResult.error ? null : videoResult.data
    if (videoResult.error) {
      console.warn('[compose/active] recent video lookup failed:', videoResult.error.message)
    }

    // Which of the recent claims already produced a persisted video? A claim
    // with a `videos` row is settled and must never render as "in progress".
    const claimRenderIds = claims
      .map((row) => {
        const metadata = row.metadata && typeof row.metadata === 'object'
          ? row.metadata as Record<string, unknown>
          : {}
        return typeof metadata.render_id === 'string' ? metadata.render_id.trim() : ''
      })
      .filter((id) => id.length > 0 && id.length <= 160)
    const settledRenderIds = new Set<string>()
    if (claimRenderIds.length > 0) {
      const { data: settledRows, error: settledError } = await admin
        .from('videos')
        .select('render_id')
        .eq('user_id', user.id)
        .in('render_id', claimRenderIds)
      if (settledError) {
        console.warn('[compose/active] settled-claim lookup failed:', settledError.message)
      } else if (Array.isArray(settledRows)) {
        for (const row of settledRows) {
          if (typeof row.render_id === 'string' && row.render_id) settledRenderIds.add(row.render_id)
        }
      }
    }

    const tempoKling = (sessao: unknown) => {
      const filmes = cinematicResult.data
      if (typeof sessao !== 'string' || !Array.isArray(filmes)) return {}
      const meta = filmes.find(f => f.session_id === sessao)?.metadata
      if (meta?.response?.duration !== 15 || meta.response.aspect !== '9:16') return {}
      const modelos = meta.fal_models
      return Array.isArray(modelos) && modelos.some(m => typeof m === 'string' && /^kling\/v4\//.test(m)) ? { slow: true } : {}
    }
    const activeClaim = claims.find((row) => {
      const metadata = row.metadata && typeof row.metadata === 'object'
        ? row.metadata as Record<string, unknown>
        : {}
      const renderId = typeof metadata.render_id === 'string' ? metadata.render_id.trim() : ''
      return !(renderId && settledRenderIds.has(renderId))
    })

    const activeClaimAt = activeClaim ? Date.parse(String(activeClaim.created_at ?? '')) : NaN
    const recentVideoAt = recentVideo ? Date.parse(String(recentVideo.created_at ?? '')) : NaN

    // A live claim that is NEWER than the last completed video wins: the user
    // started another render after that video landed.
    if (activeClaim && Number.isFinite(activeClaimAt) && (!recentVideo || activeClaimAt > recentVideoAt)) {
      const metadata = activeClaim.metadata && typeof activeClaim.metadata === 'object'
        ? activeClaim.metadata as Record<string, unknown>
        : {}
      // A retained pending mutex can be a terminal quality tombstone, not a
      // provider job. The JSON marker is only a hint: re-verify the owned mutex
      // and signed intent, and independently confirm any financial claims.
      if (metadata.quality_rejection && typeof activeClaim.session_id === 'string') {
        const rejection = await readVerifiedQualityRejection({
          db: admin, secret: serviceKey, userId: user.id, generationId: activeClaim.session_id,
        })
        if (rejection) {
          return NextResponse.json({
            ...comecando,
            state: 'failed', render_id: null, resumable: false,
            started_at: activeClaim.created_at, failed_at: null,
            qualityCheckFailed: true, generationId: activeClaim.session_id,
            reason: rejection.reason, refunded: rejection.refunded,
            refundConfirmed: rejection.refundConfirmed, claimReleased: rejection.claimReleased,
            retryable: false,
            ...(rejection.outcome === 'second_free_restored' ? { outcome: rejection.outcome, noDebit: true } : {}),
            message: rejection.message ?? 'This video did not pass its quality check. It will not restart automatically.',
          })
        }
      }
      if (metadata.scene_retry && typeof activeClaim.session_id === 'string') {
        const retry = await readVerifiedSceneRetryHold({
          db: admin, secret: serviceKey, userId: user.id, generationId: activeClaim.session_id,
        })
        if (retry) {
          const elapsed = Date.now() - Date.parse(retry.startedAt)
          const submitting = retry.phase === 'submitting' && elapsed >= 0 && elapsed < 120_000
          return NextResponse.json({
            ...comecando, ...retry, state: submitting ? 'rendering' : 'failed', render_id: null, resumable: false,
            started_at: retry.startedAt, failed_at: null, stage: 'ai_scenes',
            sceneRetryPending: true, supportPending: !submitting,
            message: submitting ? 'A scene retry is being submitted.' : 'A scene retry needs confirmation before another attempt.',
          })
        }
      }
      if (diedAfter(activeClaimAt)) return deadRenderResponse(activeClaim.created_at)
      const renderId = typeof metadata.render_id === 'string' ? metadata.render_id.trim() : ''
      // KINEO-PILULA-FANTASMA-2026-09-03 (#9) — este ramo dizia
      // `resumable: true` FIXO, inclusive quando a claim ainda nao tinha o id
      // do Creatomate (ela nasce antes do POST ao provedor). Quem religa e
      // resumeServerActiveRender(), que sai no primeiro if quando renderId e
      // nulo: a sonda prometia uma religacao que o cliente nao conseguia
      // fazer. Sem id nao ha religacao — e agora a resposta diz isso.
      const idUsavel = renderId && renderId.length <= 160 ? renderId : null
      return NextResponse.json({
        state: 'rendering',
        render_id: idUsavel,
        generation_id: typeof activeClaim.session_id === 'string' && validComposeGenerationId(activeClaim.session_id)
          ? activeClaim.session_id : null,
        resumable: Boolean(idUsavel),
        started_at: activeClaim.created_at,
        elapsed_ms: Math.max(0, Date.now() - activeClaimAt),
        quality: typeof metadata.quality === 'string' && metadata.quality ? metadata.quality : 'fast',
        ...tempoKling(activeClaim.session_id),
        duration: activeRenderDuration(metadata.duration),
      })
    }

    // No compose claim in flight — but a cinematic job may still be generating
    // its clips at fal (the stage that has already been PAID for). Report it so
    // the render is never invisible; it carries no render id, so the client
    // shows presence only and must not attempt a compose/status poll.
    if (!cinematicResult.error && Array.isArray(cinematicResult.data)) {
      const composeSessions = new Set(
        claims
          .map((row) => (typeof row.session_id === 'string' ? row.session_id : ''))
          .filter(Boolean),
      )
      const activeCinematic = cinematicResult.data.find((row) => {
        const metadata = row.metadata && typeof row.metadata === 'object'
          ? row.metadata as Record<string, unknown>
          : {}
        // `settled` = provider accepted the submission AND the credits were
        // debited. `released` was refunded/closed; `pending`/`done` are still
        // inside the birth request (see `starting_at` below).
        if (metadata.status !== 'settled') return false
        const sessionId = typeof row.session_id === 'string' ? row.session_id : ''
        return !(sessionId && composeSessions.has(sessionId))
      })
      const cinematicAt = activeCinematic ? Date.parse(String(activeCinematic.created_at ?? '')) : NaN
      if (activeCinematic && Number.isFinite(cinematicAt) && (!recentVideo || cinematicAt > recentVideoAt)) {
        if (diedAfter(cinematicAt)) return deadRenderResponse(activeCinematic.created_at)
        const metadata = activeCinematic.metadata && typeof activeCinematic.metadata === 'object'
          ? activeCinematic.metadata as Record<string, unknown>
          : {}
        return NextResponse.json({
          state: 'rendering',
          render_id: null,
          resumable: false,
          stage: 'ai_scenes',
          generation_id: validComposeGenerationId(activeCinematic.session_id) ? activeCinematic.session_id : null,
          started_at: activeCinematic.created_at,
          elapsed_ms: Math.max(0, Date.now() - cinematicAt),
          quality: typeof metadata.quality === 'string' && metadata.quality ? metadata.quality : 'cinematic_ai',
          ...tempoKling(activeCinematic.session_id),
          duration: activeRenderDuration((metadata.response as { duration?: unknown } | null)?.duration ?? metadata.duration),
        })
      }
    } else if (cinematicResult.error) {
      console.warn('[compose/active] cinematic claim lookup failed:', cinematicResult.error.message)
    }

    // Só depois das decisões de andamento. A janela das claims e o contrato
    // dos demais leitores continuam os mesmos, inclusive para filmes vistos.
    if (busca?.get('nao_visto') === '1' && filmeNaFrente(user.email)) {
      const film = !cinematicResult.error && !videoResult.error && !nascendo
        ? await filmeNaoVisto(admin, user.id, true) : null
      if (!film) return NextResponse.json({ ...comecando, state: 'none' })
      return NextResponse.json({
        state: 'completed', nao_visto: true, owner_id: user.id, video_id: film.id,
        video_url: film.video_url, thumbnail_url: film.thumbnail_url, title: film.title,
        completed_at: film.created_at, render_id: film.render_id,
        pendentes: film.pendentes,
      })
    }

    if (recentVideo && typeof recentVideo.video_url === 'string' && recentVideo.video_url) {
      return NextResponse.json({
        ...comecando,
        state: 'completed',
        video_id: recentVideo.id != null ? String(recentVideo.id) : null,
        video_url: recentVideo.video_url,
        owner_id: user.id, quality_mode: recentVideo.quality_mode, duration: recentVideo.duration,
        thumbnail_url: typeof recentVideo.thumbnail_url === 'string' ? recentVideo.thumbnail_url : null,
        title: typeof recentVideo.title === 'string' ? recentVideo.title : null,
        // KINEO-SPRINT-V1V4-2026-08-31 (#3) — semente do proximo episodio.
        // `title` cobre 93% dos videos (294 de 317 em 14d); o resto cai no
        // `topic`, e SO quando o topic e curto e de uma linha: um topic longo
        // e o roteiro inteiro com marcadores HOOK/PAYOFF, que viraria uma
        // semente ilegivel. Sem semente, a pilula segue exatamente como era.
        series_seed: seriesSeedFrom(recentVideo.title, recentVideo.topic),
        completed_at: recentVideo.created_at,
        render_id: typeof recentVideo.render_id === 'string' ? recentVideo.render_id : null,
      })
    }

    return NextResponse.json({ ...comecando, state: 'none' })
  } catch (error: unknown) {
    console.error('[compose/active] unexpected error:', error instanceof Error ? error.message : String(error))
    // Degrade to 'none' — this probe must never create a new dead end.
    return NextResponse.json({ state: 'none', degraded: true })
  }
}
