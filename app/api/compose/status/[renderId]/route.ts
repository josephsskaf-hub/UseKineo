import { sendReadyOnce } from '@/lib/lifecycle/sendReadyOnce1012'
import { engineLabelFor, recordedFilmEngine } from '@/lib/engineLabel'
import { awaitingVideoRow } from '@/lib/create/filmReturnTiming3012'
import { existingFilmId } from '@/lib/duplicateFilmReceipt'
import { kling4TrialFallbackPorFalaLonga, kling4TrialFalaEncurtada } from '@/lib/kling4TrialClaim'
import { filmEngineUsed } from '@/lib/filmEngineUsed'
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { MAX_EPISODE_MEMORY_CHARS } from '@/lib/episodeMemory'
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
import { pollCreatomateRender } from '@/lib/compose'
import { velocidade2912 } from '@/lib/velocidade2912'
import { enabled as firstLookEnabled } from '@/lib/firstLook2912'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import type { GateState } from '@/lib/free15Gate'

import { velocidadeLigada, NUDEZ_AO_LADO_3011 } from '@/lib/velocidade3011' // KINEO-VELOCIDADE-3011 — o portão de nudez ao lado do juiz do grátis
import { persistRenderAssets } from '@/lib/renderAssets'
import { pluginFilmaEnabled } from '@/lib/mcp/pluginFilma'
import { catalogarNaEntrega3112 } from '@/lib/trilhaEntregue3112'
import { depoisDaResposta, ehUrlDoFornecedor, podeAdiarParaDepoisDaResposta } from '@/lib/posResposta' // KINEO-FILME-RAPIDO-1710
import { COMPOSE_STATUS_TIMING_EVENT } from '@/lib/tempoDaMontagem' // KINEO-FILME-RAPIDO-1710 · tempo
import { writeServerEvent } from '@/lib/serverEvents'
import { refundRenderCredits } from '@/lib/credits/refund'
import { buildBrandedYouTubeDescription } from '@/lib/videoDescription'
// KINEO-TRIAL-BLOCKERS-2026-08-07 — trial ativo é entitlement pago (ver
// lib/reverseTrial.ts). Flag OFF ⇒ isTrialActive() é sempre false.
import { isTrialActive, TRIAL_ENTITLEMENT_COLUMNS } from '@/lib/reverseTrial'
// KINEO-CREDIT-INTENT-2026-07-11 — the billing decision now reads the engine
// (and price) from the server-side render_jobs intent row, NEVER from the
// client's ?quality / ?deducted query params. creditCostFor is the single
// shared price table (was a local copy here).
import { creditCostFor, normalizeQuality, creditCostForDuration } from '@/lib/credits/engineCost'
import { lerRegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
// KINEO-REVERSE-TRIAL-P1-2026-08-06 — todo débito passa pelo wrapper único
// (mesmo RPC; com a flag OFF é byte-idêntico ao rpc direto).
import { debitVideoCredits } from '@/lib/credits/debit'
import { releaseFailedFreeFastClaim, settleComposeCreditHoldForRender } from '@/lib/credits/composeHold'
import { publishHref, unpublishHref } from '@/lib/videoShareLink'
import { feedbackRowHtml } from '@/lib/filmFeedback' // KINEO-FEEDBACK-DO-FILME-2026-09-16
import { garantirPacote } from '@/lib/publishPackServer'
import { packEmailHtml } from '@/lib/publishPackEmail'
import { getRenderIntent } from '@/lib/credits/renderIntent'
// KINEO-TITULO-SOBREVIVE-2026-08-22 — o claim de submissao guarda o TEMA para
// quando a URL nao trouxer (cron de resgate, worker de demo). Só o tema: a
// descricao do YouTube nunca passa pelo /api/compose (o tsc me mostrou isso ao
// recusar `body.youtubeDescription`), entao nao ha o que guardar la.
// KINEO-VIDEO-READY-VERDADE-2026-09-01 — handoff do Codex (secao 150): o e-mail
// 'Your Short is ready' prometia '24 more Fast Shorts' com o Starter; 40cr / 5cr
// = 8. Quantidade e preco agora vem das MESMAS funcoes que cobram, e o link
// leva campanha fechada para a origem ser distinguivel no pricing/checkout.
import { videoReadyFooter } from '@/lib/lifecycle/videoReadyFooter'
import { numerosDoRodape } from '@/lib/credits/filmeNaCompra2612' // KINEO-CREDITO-VITRINE-2612
import { regrasDoEmail } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-VITRINE-2612
import { film60UpsellEligible } from '@/lib/growth/filmReady60s'
import { filmCompleteEmail } from '@/lib/growth/filmCompleteCopy'
import { chaveDoFilme } from '@/lib/growth/filmePorEmail3012'
import { VOLTA_EMAIL_3012, AVISO_CURTO_2712_VERSAO, EMAIL_FILME_2412_VERSAO, avisoCurto2712Ligado, depoisDoBotaoDeHoje, emailFilme2412, emailFilme2412Ligado, idDoEnvio } from '@/lib/growth/emailFilmePronto2412'
import { emailFilmeBotao, EMAIL_FILME_VERSION } from '@/lib/growth/emailFilmePronto' // KINEO-EMAIL-FILME-NA-PAGINA-1111
import { FILM_COMPLETE_VERSION } from '@/lib/growth/filmComplete'
import { reviewBeforeDelivery } from '@/lib/cinematic/preDeliveryVision'
import { reviewDuration, shortStandardCut } from '@/lib/cinematic/deliveryReview'
import { COMPOSE_CLAIM_EVENT } from '@/lib/composeClaim'
import { narrationLanguage, resolveNarrationLanguage } from '@/lib/textLanguage' // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-PONTAS-15S-IDIOMA-2026-09-29
import { produtoDoVideo } from '@/lib/regua95/contexto' // KINEO-NOTA-AUTO-1MIN-1311
import { notaAutoDoFilme } from '@/lib/regua95/notaAutoFilme' // KINEO-NOTA-AUTO-1MIN-1311
import { lerModoNotaAuto } from '@/lib/regua95/notaRevisor' // KINEO-NOTA-AUTO-1MIN-1311
import { tokenDoGateway } from '@/lib/regua95/visaoProvedor' // KINEO-NOTA-AUTO-1MIN-1311
import { readAll } from '@/lib/supabase/readAll' // KINEO-NOTA-AUTO-1MIN-1311
import { escolherTemaDoFilme, limparPreviaDoRoteiro } from '@/lib/pedidoCerto' // KINEO-PEDIDO-CERTO-2710 [TRAVA 8.2 — vai do fundador 27/10 "faz todos esses consertos de 1 a 6"]
import { nomeDoFilmeFalado } from '@/lib/library/nomeSemFalante2412'
import { falaEnviadaNoClaim2611 } from '@/lib/cinematic/falaDosPersonagens2511'
import { tituloDoTema } from '@/lib/scriptParser' // KINEO-ROTEIRO-LIMPO-0312 — o título não nasce "**HOOK**  What happens…"
import { agendarGuardaDaCopiaLimpa0712 } from '@/lib/copiaLimpa0712Server' // KINEO-COPIA-LIMPA-0712 — guarda a cópia limpa no bucket privado depois da resposta; chave 'off' = nada roda
import {
  loadPrepaidAvatarClaimForRender,
  settleAvatarCreditHoldForRender,
  type VerifiedAvatarBirthClaim,
} from '@/lib/avatar/reservation'
import {
  loadSettledCinematicClaimForRender,
  // KINEO-CREDIT-STUCK-2026-08-08 — o estorno ao vivo precisa LANDAR o claim em
  // `released`, senão a próxima leitura ainda o vê `settled` (débito vivo) e um
  // render futuro seria tratado como pré-pago sem que ninguém tenha pago.
  releaseCinematicClaim,
  type CinematicClaim,
} from '@/lib/cinematic/claim'

// Push #230 — bumped 30→60 to give the post-render asset migration
// (download Creatomate video + thumbnail, re-upload to Supabase Storage)
// headroom on the single "done" poll. Matches /api/generate-video-fast.
export const maxDuration = 60
// Push #050 — this route reads auth cookies and writes to the videos
// table; explicit dynamic so Next never tries to prerender it.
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

// feature/ai-avatar — 'avatar' added.
// KINEO-AVATAR-120-2026-07-06 — avatar is now billed like every other engine:
// 120 UNIVERSAL video_credits, deducted on SUCCESS only through the standard
// debit_video_credits path (avatar is in the shouldDeductCredits whitelist).
// The old separate avatar_credits / debit_avatar_credit billing was retired.
// Protection rule intact: a failed render never charges (debit is success-only,
// idempotent by render_id).
// KINEO-HOLLYWOOD-2026-07-09 — 'cinematic_hollywood' added (260 cr, provisional).
type Quality = 'fast' | 'basic' | 'basic_ai' | 'pro' | 'cinematic_ai' | 'cinematic_kling' | 'cinematic_veo' | 'cinematic_sora' | 'cinematic_hollywood' | 'cinematic_h3' | 'cinematic_h3max' | 'cinematic_omni' | 'cinematic_s25' | 'avatar' | 'presenter' // KINEO-H3MAX-2026-10-13

// KINEO-CREDIT-INTENT-2026-07-11 — creditCostFor moved to
// lib/credits/engineCost.ts so the render-BIRTH route (/api/compose) and this
// render-SETTLE route price every engine from the SAME table (no drift). The
// isPaidUser arg still lets Fast cost 1 credit for paying accounts / 0 for free.

// Push #050 — persist the finished video to `videos` so it appears in
// Visual History on the Generate page and on /history. Writes through
// the service-role admin client so RLS doesn't block us.
//
// Push #357 — rewritten as a SINGLE canonical INSERT against the real
// production schema (was a staging/legacy/minimal fallback chain that masked
// the `video_url`/`quality_mode` vs `final_video_url`/`quality` mismatch and
// silently dropped render_id, leaving the anti-duplicate index inactive).
//
// Still best-effort: a failure logs (console.error) but never throws — Visual
// A Take 2 must commit the film and its slot before returning the URL.
// Ordinary history writes remain best-effort.
async function persistCompletedVideo(args: {
  takeGeneration?: string
  userId: string
  renderId: string
  videoUrl: string
  snapshotUrl: string | null
  quality: Quality
  duration: number
  topic: string
  creditsUsed: number
  engineUsed?: string | null // KINEO-H3-TURBO-ABRE-0511
  // PUSH #100 — descrição já BRANDED (helper aplicado pelo caller). Vazio =
  // não escreve a coluna, deixando o /api/video-summary preencher depois.
  youtubeDescription?: string
  // sprint-retencao #4 (2026-09-04) — a narração REAL do filme. Vazio/ausente
  // = coluna omitida, exatamente como hoje. Ver lib/episodeMemory.ts.
  narration?: string | null
  // [TRAVA 8.2 — vai do fundador 27/10 "faz todos esses consertos de 1 a 6"] KINEO-PEDIDO-CERTO-2710 — os candidatos a tema em ordem de autoridade, lidos DEPOIS da narração (a mesma leitura do
  // KINEO-PEDIDO-CERTO-2710 — claim traz o tema dele de carona). Ausente = [topic], o comportamento de antes.
  temasCandidatos?: () => Array<string | null | undefined> // KINEO-PEDIDO-CERTO-2710
  /** KINEO-NOME-SEM-FALANTE-2412 — tira do título quem fala na frente. Ausente = o título de sempre. */
  nomear?: (titulo: string | null, tema: string) => string | null
}): Promise<{ ok: boolean; id?: string; error?: string; duplicate?: boolean; topic?: string; title?: string | null }> { // KINEO-PEDIDO-CERTO-2710
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    console.warn('[history] persist skipped — NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing')
    return { ok: false, error: 'service-role env missing' }
  }
  const admin = createAdminClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Push #357 — SINGLE canonical INSERT against the real production `videos`
  // schema. The old staging/legacy/minimal fallback chain masked the schema
  // mismatch (prod has `video_url`/`quality_mode`, not `final_video_url`/
  // `quality`) and silently fell through to a minimal row that DROPPED
  // render_id — which left videos_render_id_unique inactive (NULL render_id is
  // excluded by the partial index) and let duplicates back in. We now write
  // render_id ALWAYS, plus every other relevant column, in one shot.
  //
  // Real prod columns: user_id, title, video_url, thumbnail_url, platform,
  // duration, quality_mode, credits_used, niche, topic, script, hashtags,
  // youtube_description, status, render_id.

  // Derive a short, human-readable title from the topic/script: first
  // non-empty line, with any [Pexels: ...] / bracketed directives stripped.
  // KINEO-PEDIDO-CERTO-2710 — o tema gravado é o PEDIDO deste filme: o 1º candidato que divide ao menos uma palavra de conteúdo
  // KINEO-PEDIDO-CERTO-2710 — com a fala real; se nenhum divide (caso a8a74417, 27/10: "5 morning habits Jeff Bezos…" num filme do
  // KINEO-PEDIDO-CERTO-2710 — Ethan Cole), o tema nasce da própria fala. Sem fala, o 1º candidato não vazio, como sempre.
  const temaEscolhido = escolherTemaDoFilme({ candidatos: args.temasCandidatos ? args.temasCandidatos() : [args.topic], fala: args.narration ?? '' }) // KINEO-PEDIDO-CERTO-2710
  if (temaEscolhido.descartados > 0) console.warn('[history] KINEO-PEDIDO-CERTO-2710 tema descartado por discordar da fala', JSON.stringify({ render_id: args.renderId, fonte: temaEscolhido.fonte, descartados: temaEscolhido.descartados })) // KINEO-PEDIDO-CERTO-2710
  const temaDoFilme = (temaEscolhido.tema || args.topic).slice(0, 1000) // KINEO-PEDIDO-CERTO-2710
  // KINEO-PEDIDO-CERTO-2710 — 1ª linha do tema, sem [marcadores]. KINEO-ROTEIRO-LIMPO-0312 — e sem rótulo de estrutura (vídeo a03f5393
  // nasceu "**HOOK**  What happens…"); linha que é só rótulo ("**HOOK**", "HOOK:", "[HOOK]") pula para a fala. Tema sem rótulo: igual.
  const derivedTitle = tituloDoTema(temaDoFilme)
  const tituloGravado = args.nomear ? args.nomear(derivedTitle, temaDoFilme) : derivedTitle // KINEO-NOME-SEM-FALANTE-2412

  // PUSH #100 — a página pública /v/[id] mostra o bloco "Video description"
  // lendo videos.youtube_description, mas o insert nunca gravava essa coluna:
  // todo vídeo novo nascia com o bloco vazio e sem link do Kineo. A coluna
  // existe em produção (public.videos.youtube_description, text, nullable).
  const row: Record<string, unknown> = {
    user_id: args.userId,
    status: 'completed',
    video_url: args.videoUrl,
    thumbnail_url: args.snapshotUrl ?? null,
    render_id: args.renderId, // never null for a success row → keeps unique index ACTIVE
    topic: temaDoFilme, // KINEO-PEDIDO-CERTO-2710
    title: tituloGravado,
    platform: 'YouTube Shorts',
    duration: args.duration,
    quality_mode: args.quality,
    credits_used: args.creditsUsed,
    engine_used: args.engineUsed ?? null,
  }
  const brandedDescription = (args.youtubeDescription ?? '').trim()
  if (brandedDescription) row.youtube_description = brandedDescription
  // ═══ sprint-retencao #4 (2026-09-04) — A COLUNA QUE O PRÓPRIO COMENTÁRIO
  // ACIMA JÁ LISTAVA E NINGUÉM ESCREVIA ════════════════════════════════════
  // Medido em 04/09: `select count(*), count(script) from videos where
  // status='completed' and created_at > now() - interval '45 days'` devolveu
  // 1013 e ZERO. A última linha com roteiro é de 13/05/2026. O filme entregue
  // não guardava nenhum rastro do que ele mesmo falou — e é esse rastro que
  // permite o episódio 2 nascer do episódio 1 em vez de uma ordem genérica.
  // Vazio continua omitindo a coluna: NULL de hoje nunca vira '' de amanhã.
  const episodeNarration = (args.narration ?? '').trim()
  if (episodeNarration) row.script = episodeNarration

  console.log('[history] insert (canonical schema #357):', JSON.stringify({
    user_id_prefix: args.userId.slice(0, 8),
    render_id: args.renderId,
    video_url_host: safeUrlHost(args.videoUrl),
    duration: args.duration,
    quality_mode: args.quality,
    credits_used: args.creditsUsed,
    has_thumbnail: !!args.snapshotUrl,
  }))

  if (args.takeGeneration) {
    const { data, error } = await admin.rpc('deliver_take2_0201', { p_generation: args.takeGeneration, p_video: row })
    if (data?.late) {
      // A withheld film stays outside public renders and the Library.
      const key = args.userId + '/take2/' + args.takeGeneration + '.mp4'
      const file = await fetch(args.videoUrl, { signal: AbortSignal.timeout(25000), cache: 'no-store' })
      if (!file.ok || !file.body) return { ok: false, error: 'take2_delivery' }
      const saved = await admin.storage.from('fontes-limpas').upload(key, file.body, { contentType: 'video/mp4', duplex: 'half', upsert: false })
      if (saved.error && !/already exists|duplicate/i.test(saved.error.message)) return { ok: false, error: 'take2_delivery' }
      const archived = await admin.from('take2_runs').update({ late_video: 'private:' + key })
        .eq('generation', args.takeGeneration).eq('owner_id', args.userId).eq('state','failed')
      return { ok: false, error: archived.error ? 'take2_delivery' : 'take2_unavailable' }
    }
    if (error || !data?.id) return { ok: false, error: error ? 'take2_delivery' : 'take2_unavailable' }
    return { ok: true, id: data.id, duplicate: data.duplicate, topic: temaDoFilme, title: tituloGravado }
  }
  const { data, error } = await admin
    .from('videos')
    .insert(row)
    .select('id')
    .maybeSingle()

  if (!error) {
    const id = data?.id ?? '?'
    console.log(`[history] insert OK id=${id} render_id=${args.renderId}`)
    return { ok: true, id: String(id), topic: temaDoFilme, title: tituloGravado } // KINEO-PEDIDO-CERTO-2710
  }

  // Idempotency: 23505 on videos_render_id_unique means this render was already
  // persisted (refresh / multi-tab / multi-session re-poll). Not a failure —
  // log explicitly for tracing and skip the re-insert.
  if ((error as { code?: string }).code === '23505') {
    console.log(`[history] DUPLICATE render_id=${args.renderId} — already persisted (videos_render_id_unique); skipping re-insert`)
    const id = await existingFilmId(admin, args.userId, args.renderId, args.engineUsed)
    return { ok: true, duplicate: true, id, topic: temaDoFilme, title: tituloGravado } // KINEO-PEDIDO-CERTO-2710
  }

  // Real failure — never swallow silently. Surface the full PostgREST error.
  console.error('[history] insert FAILED:', JSON.stringify({
    code: (error as { code?: string }).code,
    message: error.message,
    details: (error as { details?: string }).details,
    hint: (error as { hint?: string }).hint,
    render_id: args.renderId,
  }))
  return { ok: false, error: error.message }
}

async function findCompletedVideoId(userId: string, renderId: string): Promise<string | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) return null
  try {
    const admin = createAdminClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data, error } = await admin
      .from('videos')
      .select('id')
      .eq('render_id', renderId)
      .eq('user_id', userId)
      .maybeSingle()
    if (error) {
      console.warn('[history] share-id lookup failed:', error.message)
      return null
    }
    return data?.id ? String(data.id) : null
  } catch (error) {
    console.warn('[history] share-id lookup threw:', error instanceof Error ? error.message : String(error))
    return null
  }
}

// KINEO-FILME-RAPIDO-1710 — o link da linha do vídeo, só quando ele já mora no NOSSO bucket (null = ainda no fornecedor,
// sem linha, ou leitura falhou: a tela segue com o link que já tem e pergunta de novo depois).
async function linkDoBucketDoVideo(userId: string, renderId: string): Promise<string | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) return null
  try {
    const admin = createAdminClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await admin.from('videos').select('video_url').eq('render_id', renderId).eq('user_id', userId).maybeSingle()
    if (error) return null
    const url = (data as { video_url?: unknown } | null)?.video_url
    return typeof url === 'string' && url.startsWith('https://') && !ehUrlDoFornecedor(url) ? url : null
  } catch {
    return null
  }
}

// KINEO-FILME-RAPIDO-1710 — depois da cópia (fora da resposta): a linha do vídeo troca o link do fornecedor pelo do
// bucket. Condicional ao link antigo — se outro ator (o cron de resgate, fase D) já trocou, esta escrita não faz nada.
async function trocarLinkDoVideo(userId: string, renderId: string, de: string, para: string, thumb: string | null): Promise<boolean> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey || !para || para === de) return false
  try {
    const admin = createAdminClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const patch: Record<string, unknown> = { video_url: para }
    if (thumb) patch.thumbnail_url = thumb
    const { data, error } = await admin.from('videos').update(patch).eq('render_id', renderId).eq('user_id', userId).eq('video_url', de).select('id')
    if (error) { console.warn('[entrega-na-hora] troca do link falhou:', error.message); return false }
    return (data ?? []).length > 0
  } catch (e) {
    console.warn('[entrega-na-hora] troca do link lançou:', e instanceof Error ? e.message : String(e))
    return false
  }
}

function safeUrlHost(u: string): string {
  try {
    return new URL(u).host
  } catch {
    return 'invalid-url'
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: { renderId: string } }
) {
  const inicioDaConsulta = Date.now() // KINEO-FILTRO-NUDEZ-3011 — o relógio da consulta (o portão de nudez não começa depois de 30 s)
  try {
    // KINEO-SERVICE-FINISH-2026-08-19 — espelho do modo serviço do /api/compose
    // (ver comentário lá): o finisher de renders órfãos consulta o status em
    // nome do dono. Fail-closed; validação de posse do render continua igual.
    const svcSecret = process.env.CRON_SECRET
    const svcUserHeader = (req.headers.get('x-kineo-service-user') ?? '').trim()
    const isServiceFinish =
      !!svcSecret &&
      req.headers.get('authorization') === `Bearer ${svcSecret}` &&
      /^[0-9a-f-]{36}$/i.test(svcUserHeader)
    // Mesma auditoria do /api/compose (19/08): usos downstream de `supabase`
    // são operações já escopadas pelo fluxo (push endpoints do próprio fetch,
    // etc.) — client admin preserva o comportamento no modo serviço.
    let supabase: SupabaseClient
    let user: { id: string; email?: string | null } | null = null
    if (isServiceFinish) {
      const svcUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const svcKey = process.env.SUPABASE_SERVICE_ROLE_KEY
      if (!svcUrl || !svcKey) {
        return NextResponse.json({ error: 'Service mode unavailable.' }, { status: 503 })
      }
      supabase = createAdminClient(svcUrl, svcKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
      const { data: svcProfile } = await supabase
        .from('profiles')
        .select('email')
        .eq('id', svcUserHeader)
        .maybeSingle()
      user = { id: svcUserHeader, email: svcProfile?.email ?? null }
    } else {
      supabase = createServerSupabase()
      const auth = await supabase.auth.getUser()
      user = auth.data.user
    }
    if (!user) {
      return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
    }

    const renderId = (params.renderId ?? '').trim()
    if (!renderId) {
      return NextResponse.json({ error: 'renderId is required.' }, { status: 400 })
    }

    // ── KINEO-CREDIT-INTENT-2026-07-11 — AUTHORITATIVE ENGINE FROM THE SERVER ──
    // The billing decision must NEVER trust the client. /api/compose recorded
    // the real engine + intended cost in render_jobs, keyed by render_id, at
    // render BIRTH. We read it here and it WINS over the ?quality query param.
    // Forging ?quality=fast (to make a 110-credit Avatar settle as a free Fast
    // video) no longer works — the recurrence of "avatar nunca debitava por
    // quality ausente" is closed.
    const resumeRequested = req.nextUrl.searchParams.get('resume') === '1'
    const intent = await getRenderIntent(renderId)
    if (intent === undefined) {
      return NextResponse.json(
        { error: 'Render ownership is temporarily unavailable. Please retry.' },
        { status: 503 },
      )
    }
    // A restored client snapshot is not an authority boundary. Resume is
    // allowed only when the server-side render intent exists and belongs to the
    // authenticated user; missing/mismatched ids fail closed without revealing
    // whether another user's render exists.
    if (intent && intent.userId !== user.id) {
      return NextResponse.json({ error: 'Render not found.' }, { status: 404 })
    }
    if (resumeRequested && !intent) {
      return NextResponse.json({ error: 'No resumable render found.' }, { status: 404 })
    }
    // A provider render id by itself is not authorization. All current render
    // paths publish a signed/server-side intent before returning the id; fail
    // closed for legacy or orphan ids instead of polling and exposing a URL to
    // whichever authenticated user guessed it.
    if (!intent) {
      return NextResponse.json({ error: 'Render not found.' }, { status: 404 })
    }
    const hidden = await supabase.from('videos').select('id').eq('render_id', renderId).eq('user_id', user.id)
      .eq('published_via', 'quarantine').limit(1)
    if (hidden.error) return NextResponse.json({ error: 'Render unavailable.' }, { status: 503 })
    if (hidden.data?.length) return NextResponse.json({ error: 'Render not found.' }, { status: 404 })
    // KINEO-FILME-RAPIDO-1710 — a TROCA DO LINK. O "pronto" agora sai com o link do Creatomate e a cópia para o bucket
    // corre depois da resposta; a tela pergunta aqui, de leve, se a linha do vídeo já aponta para casa. Só LÊ a linha do
    // dono (posse já conferida pelo intent acima): nada de débito, e-mail, fornecedor ou escrita.
    if (req.nextUrl.searchParams.get('asset') === '1') {
      const doBucket = await linkDoBucketDoVideo(user.id, renderId)
      return NextResponse.json({ asset_ready: doBucket !== null, final_video_url: doBucket }, { headers: { 'Cache-Control': 'no-store' } })
    }
    const hasServerIntent = !!intent && intent.userId === user.id

    // Legacy fallback (no intent row = a render created before this deploy, or a
    // path that didn't record intent): keep the historical client-param parse.
    const qParam = (req.nextUrl.searchParams.get('quality') ?? 'basic_ai').toString()
    // Push #361 — REVENUE-LEAK FIX: an unlisted quality silently collapses to
    // 'basic_ai' (which charges nothing). normalizeQuality applies that same
    // defensive default to BOTH the intent value and the legacy query param.
    const clientQuality: Quality = normalizeQuality(qParam)
    const quality: Quality = hasServerIntent ? normalizeQuality(intent!.quality) : clientQuality
    const isFreeFastIntent =
      hasServerIntent && quality === 'fast' && intent!.cost === 0
    const isCinematicQuality =
      quality === 'cinematic_ai' || quality === 'cinematic_kling' ||
      quality === 'cinematic_veo' || quality === 'cinematic_sora' ||
      quality === 'cinematic_hollywood' || quality === 'cinematic_h3' || quality === 'cinematic_h3max' || // KINEO-H3MAX-2026-10-13
      quality === 'cinematic_omni' || // KINEO-OMNI-2026-08-25
      quality === 'cinematic_s25' // KINEO-S25-2026-09-01
    let montagem0101: string | undefined
    let prepaidCinematicClaim: CinematicClaim | null = null
    let prepaidAvatarClaim: VerifiedAvatarBirthClaim | null = null
    // KINEO-CREDIT-STUCK-2026-08-08 — era `ReturnType<typeof createAdminClient>`.
    // Esse tipo instancia os genéricos do supabase-js com `unknown`, e aí toda
    // tabela vira `never` (um `.insert({...})` não compila). `SupabaseClient` é o
    // MESMO valor em runtime, com o default `any` do schema — é o tipo que
    // lib/credits/refund.ts e lib/cinematic/claim.ts já usam.
    let consulta2912: ReturnType<typeof pollCreatomateRender> | undefined
    const medidas2912: Record<string, number | boolean> = {}
    const consultar2912 = async () => {
      const inicio = Date.now()
      const resultado = await pollCreatomateRender(renderId)
      medidas2912.consulta_ms = Date.now() - inicio
      if (resultado.status === 'succeeded' && resultado.url) medidas2912.pronto = Date.now()
      return resultado
    }
    let cinematicAdmin: SupabaseClient | null = null
    let cinematicSecret = ''
    if (hasServerIntent && isCinematicQuality) {
      const adminUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      cinematicSecret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
      if (!adminUrl || !cinematicSecret) {
        return NextResponse.json(
          { error: 'Cinematic billing verification is temporarily unavailable.' },
          { status: 503 },
        )
      }
      cinematicAdmin = createAdminClient(adminUrl, cinematicSecret, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
      // O dono já foi confirmado pelo intent. A consulta é só leitura.
      if (velocidade2912.entrega && process.env.CREATOMATE_API_KEY) {
        consulta2912 = consultar2912()
        void consulta2912.catch(() => {}) // a leitura do crédito pode encerrar a rota
      }
      const prepaid = await loadSettledCinematicClaimForRender({
        db: cinematicAdmin,
        secret: cinematicSecret,
        userId: user.id,
        renderId,
      })
      if (!prepaid.ok) {
        console.error('[compose/status] cinematic billing verification failed:', prepaid.error)
        return NextResponse.json(
          { error: 'Cinematic billing verification is temporarily unavailable.' },
          { status: 503 },
        )
      }
      if (resumeRequested && prepaid.claim && prepaid.composeDoneAt && !awaitingVideoRow(prepaid.composeDoneAt)) {
        const saved = await cinematicAdmin.from('videos').select('id, published_via')
          .eq('user_id', user.id).eq('render_id', renderId)
          .or('published_via.is.null,published_via.neq.quarantine').maybeSingle()
        if (saved.error) return NextResponse.json({ error: 'Render unavailable.' }, { status: 503 })
        if (!saved.data?.id || saved.data.published_via === 'quarantine') return NextResponse.json({ error: 'Render not found.' }, { status: 404 })
      }
      prepaidCinematicClaim = prepaid.claim
      if (prepaid.claim?.engine === 'second-free-0201' && prepaid.claim.status !== 'released') {
        const { estado0201 } = await import('@/lib/segundoNaVolta0201Server')
        const slot = await estado0201(cinematicAdmin, user.id, prepaid.claim.generationId)
        if (!slot) return NextResponse.json({ phase: 'processing', progress: 98, reconcile: true })
        if (slot === 'closed') return NextResponse.json({ phase: 'failed', failure_reason: 'second_free_closed', creditsRefunded: 0, progress: 0 })
      }
      montagem0101 = prepaid.composeDoneAt
    }
    if (hasServerIntent && (quality === 'avatar' || quality === 'presenter')) {
      const adminUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
      if (!adminUrl || !secret) {
        return NextResponse.json(
          { error: 'Avatar billing verification is temporarily unavailable.' },
          { status: 503 },
        )
      }
      const admin = createAdminClient(adminUrl, secret, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
      const prepaid = await loadPrepaidAvatarClaimForRender({
        db: admin,
        secret,
        userId: user.id,
        renderId,
      })
      if (!prepaid.ok || !prepaid.claim) {
        console.error('[compose/status] avatar billing verification failed:', prepaid.ok ? 'claim missing' : prepaid.error)
        return NextResponse.json(
          { error: 'Avatar billing verification is temporarily unavailable.' },
          { status: 503 },
        )
      }
      prepaidAvatarClaim = prepaid.claim
    }

    const deductedParam = req.nextUrl.searchParams.get('deducted') === '1'
    // KINEO-CREDIT-INTENT — when we have server-side intent, the client's
    // "deducted=1" claim is IGNORED. Double-charge is still prevented server-side
    // by (a) debit_video_credits idempotency (PK render_id) and (b) the
    // videos-row guard below. The client bypass only survives for legacy
    // (no-intent) renders, where behavior is unchanged.
    const skipClientDeducted = hasServerIntent ? false : deductedParam
    if (hasServerIntent && quality !== clientQuality) {
      console.log(`[compose/status] intent override render=${renderId}: client sent '${clientQuality}', charging as '${quality}'`)
    }

    // Push #050 — topic + duration travel as query params so we can record
    // them in the videos history row on success. Both are optional: the
    // route still works without them, the history row just has nulls.
    // ⚠️ KINEO-DURACAO-REAL-2026-08-20 — este fallback cravado de 30 é o que
    // gravou "30 segundos" num vídeo de 65. Quem chama sem `?duration=` (o cron
    // de resgate, que hoje monta boa parte dos filmes) caía direto nele.
    // A duração pedida NUNCA foi a entregue: a narração é o trilho mestre e o
    // vídeo fecha onde a fala termina. Guardar o pedido no lugar do entregue
    // fez o painel mentir e me fez tirar conclusão errada sobre monetização.
    // A verdade agora vem de quem montou o arquivo (Creatomate), e o parâmetro
    // vira só o palpite inicial enquanto o render não terminou.
    const durationParam = Number(req.nextUrl.searchParams.get('duration') ?? '')
    const requestedDuration = Number.isFinite(durationParam) && durationParam > 0 ? Math.floor(durationParam) : 60
    let duration = requestedDuration
    const topic = (req.nextUrl.searchParams.get('topic') ?? '').toString().slice(0, 1000)
    // PUSH #100 — ready-to-paste YouTube description from /api/analyze-idea,
    // forwarded by the composer so the history row (and the public /v/[id]
    // page) is born with the same branded text the user copies. Same 600-char
    // cap analyze-idea applies to youtube_description.
    const ytDescriptionParam = (req.nextUrl.searchParams.get('ytdesc') ?? '').toString().slice(0, 600)

    // ═══ KINEO-TITULO-SOBREVIVE-2026-08-22 — FALLBACK PELO CLAIM ═══════════
    // Se o tema/descrição não vieram na URL, busca no claim de submissão, que
    // o /api/compose grava com os dois campos. Ver o bloco de mesmo nome lá
    // para a medição (44% dos vídeos de 21/08 nasceram "Untitled Short").
    //
    // Por que só quando falta: o parâmetro da URL é o caminho normal e o mais
    // fresco — a aba do usuário tem o texto que ele acabou de ver na tela. O
    // claim é a rede embaixo, para quando quem persiste o vídeo é o cron de
    // resgate ou o worker de demo, que não têm requisição de cliente nenhuma.
    //
    // Uma leitura a mais no banco só no caminho degradado; zero custo no
    // caminho feliz. E nunca lança: falhar aqui devolveria o comportamento
    // atual (campo vazio), nunca algo pior que ele.
    let topicFromClaim = ''
    let filmTitleFromClaim: unknown = null // KINEO-NOME-SEM-FALANTE-2412 — vem de carona nas duas leituras do claim abaixo
    // ═══ sprint-retencao #4 (2026-09-04) — A MEMÓRIA DO EPISÓDIO ═══════════
    // A narração NUNCA viaja na URL (nem cabe nela): o claim é a única fonte.
    // Por isso o leitor abaixo é PREGUIÇOSO — roda uma vez, dentro do bloco
    // que persiste o vídeo, e não a cada polling. O caminho feliz do polling
    // continua com exatamente as mesmas idas ao banco de antes.
    let claimNarration: string | null = null
    if (!topic) {
      try {
        const claimUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
        const claimKey = process.env.SUPABASE_SERVICE_ROLE_KEY
        const claimDb = claimUrl && claimKey
          ? createAdminClient(claimUrl, claimKey, { auth: { persistSession: false, autoRefreshToken: false } })
          : null
        const { data: claimRow } = !claimDb ? { data: null } : await claimDb
          .from('events')
          .select('metadata')
          .eq('name', COMPOSE_CLAIM_EVENT)
          .eq('metadata->>render_id', renderId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        const md = (claimRow?.metadata ?? {}) as Record<string, unknown>
        if (typeof md.topic === 'string') topicFromClaim = md.topic.slice(0, 1000)
        filmTitleFromClaim = md.film_title
        // sprint-retencao #4 — de carona: quando esta leitura já aconteceu (só
        // acontece no caminho degradado, sem `?topic=`), a narração vem junto e
        // o bloco de persistência não paga uma segunda ida ao banco.
        if (typeof md.narration === 'string') claimNarration = md.narration.slice(0, MAX_EPISODE_MEMORY_CHARS)
      } catch (e) {
        console.warn('[compose/status] claim lookup for topic failed:', e instanceof Error ? e.message : String(e))
      }
    }
    let tituloDoFilme: string | null | undefined
    let topicFinal = topic || topicFromClaim // KINEO-PEDIDO-CERTO-2710 — let: o tema escolhido contra a fala (persistCompletedVideo) volta para cá

    /**
     * sprint-retencao #4 — lê a narração real do filme no claim de submissão.
     *
     * FAIL-OPEN por construção: qualquer erro devolve '' e a coluna `script`
     * simplesmente não é escrita — o comportamento de hoje, nunca pior que ele.
     * Um filme sem memória é o que já temos; um filme com memória FALSA seria
     * um episódio 2 fugindo de fatos que ninguém falou.
     */
    async function lerNarracaoDoEpisodio(): Promise<string> {
      if (claimNarration) return claimNarration
      try {
        const nUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
        const nKey = process.env.SUPABASE_SERVICE_ROLE_KEY
        if (!nUrl || !nKey) return ''
        const nDb = createAdminClient(nUrl, nKey, { auth: { persistSession: false, autoRefreshToken: false } })
        const { data: nRow } = await nDb
          .from('events')
          .select('metadata')
          .eq('name', COMPOSE_CLAIM_EVENT)
          .eq('metadata->>render_id', renderId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        const nMd = (nRow?.metadata ?? {}) as Record<string, unknown>
        filmTitleFromClaim = nMd.film_title
        if (!topicFromClaim && typeof nMd.topic === 'string') topicFromClaim = nMd.topic.slice(0, 1000) // KINEO-PEDIDO-CERTO-2710 — de carona: o tema do claim vem na mesma leitura
        if (typeof nMd.narration === 'string') {
          claimNarration = nMd.narration.slice(0, MAX_EPISODE_MEMORY_CHARS)
          return claimNarration
        }
      } catch (e) {
        console.warn('[compose/status] claim lookup for narration failed:', e instanceof Error ? e.message : String(e))
      }
      return ''
    }

    if (!process.env.CREATOMATE_API_KEY) {
      return NextResponse.json(
        { error: 'Render service is not configured.' },
        { status: 500 }
      )
    }

    let state: Awaited<ReturnType<typeof pollCreatomateRender>>
    try {
      state = await (consulta2912 ?? consultar2912())
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[compose/status] poll failed:', msg)
      return NextResponse.json(
        { error: 'Render service unreachable.' },
        { status: 502 }
      )
    }

    let barradoPorNudez = false // KINEO-FILTRO-NUDEZ-3011 — o arquivo pronto barrou no portão de nudez: vai ao ramo de falha (estorno oficial), nunca ao cliente
    let shortDelivery = false
    entregaDoArquivo: if (state.status === 'succeeded' && state.url) { // KINEO-FILTRO-NUDEZ-3011 — + rótulo (o portão de nudez sai daqui para o ramo de falha); era: if (state.status === 'succeeded' && state.url) {
      const secondJob = prepaidCinematicClaim?.engine === 'second-free-0201' ? prepaidCinematicClaim.generationId : null
      const secondOwner = user.id
      const reconcileSecond = async (job: string) => {
        const { reconciliar0201 } = await import('@/lib/segundoNaVolta0201Server')
        return NextResponse.json(await reconciliar0201(cinematicAdmin!, secondOwner, job, renderId))
      }
      const deliveredEngine = recordedFilmEngine(filmEngineUsed(prepaidCinematicClaim, prepaidAvatarClaim ? 'avatar' : intent?.quality))
      if (prepaidCinematicClaim?.status === 'released') {
        const lateTake = prepaidCinematicClaim.response?.take2_0201 === true && prepaidCinematicClaim.generationId &&
          prepaidCinematicClaim.resolutionReason === 'provider_abandoned_refunded'
        if (!lateTake) return NextResponse.json({
          phase: 'failed',
          // KINEO-FAILURE-REASON-2026-07-30 — see the note on the client's
          // failure tracking: `phase:'failed'` has three unrelated causes and
          // they used to be indistinguishable in the events table.
          failure_reason: 'cinematic_claim_released',
          ...(prepaidCinematicClaim.response?.motivo === 'conteudo' ? { motivo: 'conteudo' } : {}),
          error: 'This cinematic generation was closed and its credits were refunded.',
          creditsRefunded: prepaidCinematicClaim.response?.take2_0201 === true ? 0 : prepaidCinematicClaim.creditCost,
          progress: 0,
        })
      }
      const takeGeneration = prepaidCinematicClaim?.response?.take2_0201 === true ? prepaidCinematicClaim.generationId : undefined
      // KINEO-FILME15-PERFEITO-2610: authoritative birth, never ?duration or ?quality.
      // This runs BEFORE any settlement, history insert, ready email or URL response.
      const inicioRevisao2912 = Date.now()
      const etapa2912 = () => velocidade2912.medida ? { espera2912: {
        ...medidas2912, conferencia_ms: Date.now() - inicioRevisao2912,
      } } : {}
      let priorVisualGate: 'passed' | 'failed' | null = null
      let firstLookBlocked = false
      let free15GateFailure: { reason: string; creditsRefunded: number; identityUnresolved?: boolean } | null = null // KINEO-ELENCO-TRAVA-0311 — + a troca de personagem não resolvida
      if (quality === 'cinematic_ai' && prepaidCinematicClaim?.response?.duration === 15) {
        const { isSeedanceShortClaim } = await import('@/lib/durationByEngine')
        const { kling4TrialEngineFromClaim } = await import('@/lib/kling4TrialClaim')
        const { FREE15_GATE_VERSION } = await import('@/lib/free15Gate')
        if ((isSeedanceShortClaim(prepaidCinematicClaim.response) || kling4TrialEngineFromClaim(prepaidCinematicClaim.response) !== null) && prepaidCinematicClaim.response.free15_gate_version === FREE15_GATE_VERSION && cinematicAdmin) {
          const { runFree15Gate, refundFailedFree15Gate } = await import('@/lib/free15GateServer')
          const watching = req.nextUrl.searchParams.get('first_look') === '1' && firstLookEnabled(contaDaCasaExata(user.email))
          let refilming = false, blocked = false
          const onState = (s: GateState) => {
            refilming = s.sceneIndex !== undefined && s.attempted && s.status !== 'failed' && s.status !== 'passed'
          }
          const ctx = { db: cinematicAdmin, secret: cinematicSecret, userId: user.id, renderId, claim: prepaidCinematicClaim,
            email3112: user.email,
            ...(watching ? { onState } : {}) }
          // KINEO-VELOCIDADE-3011 — o portão de nudez sai AO LADO do juiz (11-36 s), com o mesmo arquivo e a mesma chave do portão de baixo (film + render + url): // KINEO-VELOCIDADE-3011
          // ele guarda o veredito e o de baixo só o lê. Esperado antes de qualquer resposta (a lambda não o abandona). Juiz que refaz a cena = url nova = confere de novo. // KINEO-VELOCIDADE-3011
          const nudezUrlAoLado = state.url // KINEO-VELOCIDADE-3011
          const nudezAoLado3011 = velocidadeLigada(NUDEZ_AO_LADO_3011, user.email) ? import('@/lib/safety/videoNudity').then(async ({ portaoDeNudez, nudezJaTentada }) => (await nudezJaTentada(cinematicAdmin, 'film', renderId, nudezUrlAoLado)) ? null /* [revisor 30/11] a mesma url já foi conferida (ou tentou): o portão de baixo lê ou refaz, como sempre */ : portaoDeNudez({ db: cinematicAdmin, userId: user.id, superficie: 'film', ref: renderId, videoUrl: nudezUrlAoLado, segundos: state.exactDurationSeconds ?? state.durationSeconds ?? null, path: '/api/compose/status', meta: { quality, engine: deliveredEngine, generation_id: prepaidCinematicClaim?.generationId ?? null } })).catch(() => null) : null // KINEO-VELOCIDADE-3011
          const gate = await runFree15Gate({ ...ctx, media: { url: state.url, snapshotUrl: state.snapshotUrl, durationSeconds: state.exactDurationSeconds ?? null } })
          if (nudezAoLado3011) {
            const lida = await nudezAoLado3011
            if (lida?.conferencia) medidas2912.nudez_ms = lida.conferencia.ms
            blocked = lida?.acao === 'barra'
            if (watching && !lida && gate.status === 'pending') {
              // A different tab or the finisher may have already rejected this exact file.
              const { chavesDaNudez } = await import('@/lib/safety/videoNudity')
              const { idVeredito } = chavesDaNudez('film', renderId, nudezUrlAoLado)
              const { data, error } = await cinematicAdmin.from('events').select('metadata').eq('id', idVeredito).maybeSingle()
              blocked = !!error || data?.metadata?.veredito === 'barrado'
            }
          } // KINEO-VELOCIDADE-3011
          firstLookBlocked = watching && blocked
          if (gate.status === 'pending') return NextResponse.json({ ...etapa2912(), phase: 'processing', progress: 97, quality_review: true,
            ...(watching && blocked ? { first_look_blocked: true } : watching && refilming ? { refilming: true } : {}) })
          // KINEO-PORTAO-FREE15-2910 — fundador 29/10 ("A"): crédito só volta com defeito ENCONTRADO. "Não consegui confirmar" a
          // evidência (pixel_evidence_unverified: 22 vezes desde 27/10, 6 de 10 filmes grátis em 24 h, com o juiz respondendo) entrega e
          // cobra normal — antes estornava os 9 cr e o trial virava 2-3 filmes grátis. A causa do "unverified" segue com o GPT.
          if (gate.status === 'failed' && gate.reason === 'pixel_evidence_unverified') {
            await writeServerEvent({ name: 'free15_gate_unverified_charged', userId: user.id, path: '/api/compose/status', metadata: { render_id: renderId, reason: gate.reason } }).catch(() => false)
          } else if (gate.status === 'failed') {
            const creditsRefunded = await refundFailedFree15Gate({ ...ctx, reason: gate.reason })
            if (secondJob) return reconcileSecond(secondJob)
            if (creditsRefunded === null) return NextResponse.json({ ...etapa2912(), phase: 'processing', progress: 98, reconcile: true, quality_review: true })
            free15GateFailure = { reason: gate.reason, creditsRefunded }
            if (gate.identityUnresolved) free15GateFailure.identityUnresolved = true // KINEO-ELENCO-TRAVA-0311 — refeita e o personagem ainda troca (o estado assinado do portão também guarda identityUnresolved)
          }
          priorVisualGate = gate.status
          state = { ...state, url: gate.media.url, snapshotUrl: gate.media.snapshotUrl, durationSeconds: gate.media.durationSeconds }
        }
      }
      if (!state.url) return NextResponse.json({ ...etapa2912(), phase: 'processing', progress: 98 })
      // ═══ KINEO-FILTRO-NUDEZ-3011 — o arquivo FINAL (depois do portão do filme grátis, que pode refazer cena) passa pelo portão de nudez ═══
      // ANTES de qualquer liquidação, linha em `videos`, e-mail ou URL na resposta. Barrou = o mesmo ramo de falha do Creatomate (estorno // KINEO-FILTRO-NUDEZ-3011
      // oficial: refundRenderCredits + release do claim), com failure_reason próprio. Fora do ar = espera (lib/safety/videoNudity). // KINEO-FILTRO-NUDEZ-3011
      // Rota longa (o portão do grátis pode ter gasto ~30 s): passou de 20 s, a conferência fica para a próxima consulta (20 + 20 de quadros + 8 + 6 de leitura = 54 s < 60 s). // KINEO-FILTRO-NUDEZ-3011
      if (Date.now() - inicioDaConsulta > 20_000) return NextResponse.json({ phase: 'processing', progress: 98, safety_review: true, ...(firstLookBlocked ? { first_look_blocked: true } : {}), ...etapa2912() }) // KINEO-FILTRO-NUDEZ-3011
      { // KINEO-FILTRO-NUDEZ-3011
        const { portaoDeNudez } = await import('@/lib/safety/videoNudity') // KINEO-FILTRO-NUDEZ-3011
        const { NUDEZ_MENSAGEM } = await import('@/lib/safety/nudityPolicy') // KINEO-FILTRO-NUDEZ-3011
        const nudezUrl = process.env.NEXT_PUBLIC_SUPABASE_URL, nudezKey = process.env.SUPABASE_SERVICE_ROLE_KEY // KINEO-FILTRO-NUDEZ-3011
        const dbNudez: SupabaseClient | null = cinematicAdmin ?? (nudezUrl && nudezKey ? createAdminClient(nudezUrl, nudezKey, { auth: { persistSession: false, autoRefreshToken: false } }) : null) // KINEO-FILTRO-NUDEZ-3011
        if (!dbNudez) return NextResponse.json({ ...etapa2912(), phase: 'processing', progress: 98, safety_review: true }) // KINEO-FILTRO-NUDEZ-3011 — sem banco não há veredito: não entrega às cegas
        const nudez = await portaoDeNudez({ db: dbNudez, userId: user.id, superficie: 'film', ref: renderId, videoUrl: state.url, segundos: state.exactDurationSeconds ?? state.durationSeconds ?? null, path: '/api/compose/status', meta: { quality, engine: deliveredEngine, generation_id: prepaidCinematicClaim?.generationId ?? null } }) // KINEO-FILTRO-NUDEZ-3011
        if (nudez.conferencia) medidas2912.nudez_ms = Number(medidas2912.nudez_ms ?? 0) + nudez.conferencia.ms
        if (nudez.acao === 'espera') return NextResponse.json({ phase: 'processing', progress: 98, safety_review: true, ...etapa2912() }) // KINEO-FILTRO-NUDEZ-3011
        if (nudez.acao === 'barra') { barradoPorNudez = true; state = { ...state, status: 'failed', url: null, error: NUDEZ_MENSAGEM }; break entregaDoArquivo } // KINEO-FILTRO-NUDEZ-3011
        if (nudez.veredito === 'limpo' && quality === 'cinematic_ai' && prepaidCinematicClaim?.userId === user.id) {
          const birth = prepaidCinematicClaim.response
          const review = await reviewBeforeDelivery({
            db: dbNudez, userId: user.id, email: user.email, generation: prepaidCinematicClaim.generationId,
            ordered: birth?.duration, actual: state.durationSeconds ?? null, story: birth?.prompt,
            urls: nudez.conferencia?.quadrosUrls ?? [], cached: nudez.deCache, prior: priorVisualGate, started: inicioDaConsulta,
          })
          if (review === 'wait') return NextResponse.json({ ...etapa2912(), phase: 'processing', progress: 98, quality_review: true })
        }
      } // KINEO-FILTRO-NUDEZ-3011
      // KINEO-DURACAO-REAL-2026-08-20 — a partir daqui, `duration` é a duração
      // do ARQUIVO (o Creatomate acabou de montá-lo e sabe o número exato). O
      // valor pedido só sobrevive se o fornecedor não devolver a medida.
      // A provider's rounded duration may hide a short cut. Prefer the actual
      // replacement runtime after a retry. Never infer success from missing data.
      if (quality === 'cinematic_ai' && prepaidCinematicClaim) {
        const ordered = prepaidCinematicClaim.response?.duration
        const actual = priorVisualGate !== null ? state.durationSeconds : state.exactDurationSeconds
        const verdict = reviewDuration(ordered, actual)
        if (verdict === 'short') console.warn('[standard-delivery-review]', { ordered, actual, deliveredEngine })
        // A failed free gate has already reconciled its credits. Never settle twice.
        if (!free15GateFailure && prepaidCinematicClaim.status === 'settled' &&
            prepaidCinematicClaim.userId === user.id && shortStandardCut(prepaidCinematicClaim.response, actual)) {
          shortDelivery = true
          state = { ...state, status: 'failed', url: null, error: 'The finished video was shorter than the confirmed duration.' }
          break entregaDoArquivo
        }
      }
      if (typeof state.durationSeconds === 'number' && state.durationSeconds > 0) {
        duration = Math.round(state.durationSeconds)
      }
      const fimRevisao2912 = Date.now()
      medidas2912.conferencia_ms = fimRevisao2912 - inicioRevisao2912
      let creditsDeducted = prepaidCinematicClaim !== null || prepaidAvatarClaim !== null
      let creditsRemaining: number | null = null

      // KINEO-PRICING-V3C-2026-07-10 — Fast costs 1 credit for PAYING accounts
      // only. New renders use their signed server intent; this profile lookup is
      // retained solely for legacy renders that predate intent storage.
      let fastIsPaidUser = false
      if (quality === 'fast' && !skipClientDeducted) {
        try {
          const { data: payerProf } = await supabase
            .from('profiles')
            .select(`has_paid, plan, video_credits, ${TRIAL_ENTITLEMENT_COLUMNS}`)
            .eq('id', user.id)
            .maybeSingle()
          const PAID_PLANS = new Set([
            'starter', 'starter_trial', 'basic', 'basic_trial',
            'pro', 'pro_trial', 'creator', 'creator_trial', 'studio', 'studio_trial',
            'business', // KINEO-BUSINESS-84-2026-10-09
          ])
          const planName = ((payerProf as { plan?: string } | null)?.plan ?? 'free').toLowerCase()
          // KINEO-TRIAL-BLOCKERS-2026-08-07 — só o caminho LEGADO (render sem
          // intent assinado) chega aqui; todo render novo é liquidado pelo
          // `intentCost`, que /api/compose já grava com o custo do trial (1
          // crédito para o Fast). O termo entra mesmo assim para os dois
          // caminhos não divergirem: um render legado de uma conta em trial
          // seria liquidado a 0 e depois classificado como asset com marca
          // d'água pelo `credits_used === 0` do histórico.
          fastIsPaidUser =
            (payerProf as { has_paid?: boolean } | null)?.has_paid === true ||
            PAID_PLANS.has(planName) ||
            isTrialActive(payerProf)
        } catch (e) {
          console.warn('[fast-credit] legacy paid-status lookup failed:',
            e instanceof Error ? e.message : String(e))
        }
      }
      // The render-birth route signed and stored the exact cost. Pin settlement
      // to that value so an upgrade/downgrade while the provider is rendering
      // cannot turn a free Fast preview into a debit (or a paid Fast render into
      // a free one). Legacy renders without a valid intent keep the old lookup.
      const intentCost =
        hasServerIntent && typeof intent!.cost === 'number' &&
        Number.isFinite(intent!.cost) && Number.isInteger(intent!.cost) &&
        intent!.cost >= 0 && intent!.cost <= 1000
          ? intent!.cost
          : null
      // KINEO-DURACAO-FIX2-2026-08-21 — o SETTLE é a cobrança final. Se ele
      // usar o preço de 60s enquanto o claim nasceu proporcional, o débito
      // diverge da reserva e o render é recusado depois de pago. O `intentCost`
      // (gravado no nascimento) continua tendo prioridade — o fallback é que
      // precisava escalar junto. `duration` aqui já é a REAL do arquivo quando
      // o render terminou; para o cálculo de custo isso é conservador e certo.
      // KINEO-CREDITO-POR-SEGUNDO-2612 — sem o custo gravado, a regra é a assinada no filme; sem ela, 'filme'.
      const cost = intentCost ?? creditCostForDuration(quality, fastIsPaidUser, duration, lerRegraDoCredito(prepaidCinematicClaim?.response?.credit_rule))

      // Push #230 — URL returned to the client. Defaults to the Creatomate
      // output; upgraded to the permanent Supabase URL after the asset
      // migration runs on the first "done" poll.
      let responseVideoUrl = state.url
      let persistedVideoId: string | null = null
      let entregaRepetida3112 = false
      let linkDoBucketDepois = false // KINEO-FILME-RAPIDO-1710 — o "pronto" saiu com o link do Creatomate; a cópia corre depois

      // Push #088 — Cinematic renders (any non-'fast' quality) no longer
      // deduct from `video_credits`. They were already paid for by a
      // cinematic_token consumed upstream in /api/generate-video. Only
      // Fast Mode still draws from the regular credit pool.
      // Push #315 — cinematic_ai also deducts from video_credits (3 credits).
      // KINEO-AVATAR-120-2026-07-06 — 'avatar' added to the standard
      // video_credits deduction whitelist. Avatar now charges 120 universal
      // credits (creditCostFor('avatar')=120) through the SAME atomic
      // debit_video_credits RPC as the cinematic engines — success-only,
      // idempotent by render_id. The separate avatar_credits debit block was
      // deleted below, so there is exactly one debit path (no double-charge).
      // KINEO-ZERO-SIGNUP-2026-07-09 — 'fast' removed from the whitelist: Fast
      // renders are free (creditCostFor('fast')=0), so there is nothing to debit.
      // KINEO-HOLLYWOOD-2026-07-09 — cinematic_hollywood debits like the other
      // fal engines (success-only, idempotent by render_id; the existing
      // auto-refund on failure covers it too).
      // KINEO-PRICING-V3C-2026-07-10 — 'fast' is back in the whitelist ONLY for
      // paying accounts (fastIsPaidUser). Free Fast stays out (nothing to debit).
      const shouldDeductCredits =
        (!prepaidCinematicClaim && isCinematicQuality) ||
        (!prepaidAvatarClaim && (quality === 'avatar' || quality === 'presenter')) ||
        (quality === 'fast' && (intentCost !== null ? intentCost > 0 : fastIsPaidUser))

      // Server-side idempotency guard (push #fix-double-deduction):
      // Check whether this render_id has already been persisted in `videos`.
      // The client-side `deducted=1` param only works within a single browser
      // session — a page refresh, mobile browser, or second tab resets the
      // client ref to false, causing a second deduction for the same render.
      // By checking the DB here we prevent double-charging regardless of
      // how many sessions are polling this render concurrently.
      // KINEO-AVATAR-120-2026-07-06 — avatar is now inside shouldDeductCredits,
      // so this guard covers it (no separate isAvatarRender term needed).
      let serverAlreadyDeducted = false
      if (shouldDeductCredits && !skipClientDeducted) {
        try {
          // The videos table is readable by the owner via RLS (SELECT policy).
          // We use render_id + user_id to confirm this exact render was already
          // persisted (and therefore already charged) for THIS user.
          const { data: existingRow } = await supabase
            .from('videos')
            .select('id')
            .eq('render_id', renderId)
            .eq('user_id', user.id)
            .maybeSingle()
          if (existingRow) {
            serverAlreadyDeducted = true
            creditsDeducted = true // Tell client this render is settled
            console.log(`[compose/status] render ${renderId} already in videos — skipping credit deduction`)
          }
        } catch (e) {
          // Non-fatal: if the check fails we fall through to the normal path.
          console.warn('[compose/status] idempotency check failed:', e instanceof Error ? e.message : String(e))
        }
      }

      if ((quality === 'avatar' || quality === 'presenter') && serverAlreadyDeducted) {
        const holdSettled = await settleAvatarCreditHoldForRender({
          userId: user.id,
          renderId,
        })
        if (!holdSettled) {
          console.warn(`[avatar-hold] retry could not settle hold for render=${renderId}`)
          return NextResponse.json(
            { phase: 'processing', reconcile: true, error: 'Finalizing your credit settlement. Please retry.', progress: 99 },
            { status: 503 },
          )
        }
      }

      if (serverAlreadyDeducted) {
        const composeHoldSettled = await settleComposeCreditHoldForRender({
          userId: user.id,
          renderId,
          reason: 'debited',
        })
        if (!composeHoldSettled) {
          console.warn(`[compose-hold] retry could not settle hold for render=${renderId}`)
          return NextResponse.json(
            { phase: 'processing', reconcile: true, error: 'Finalizing your credit settlement. Please retry.', progress: 99 },
            { status: 503 },
          )
        }
      }

      // Idempotency: the server guard above (videos row) + debit_video_credits
      // idempotency (PK render_id) prevent double-charging across refresh /
      // multi-tab / multi-session polls. The client's "deducted=1" is honored
      // ONLY as a legacy fallback (no intent row); with intent it is ignored.
      // KINEO-CREDIT-INTENT — deductionAttempted marks that we entered the
      // paid-debit path, so a FAILED premium debit is caught below (clean
      // premium video withheld) without mis-firing on the free / legacy paths.
      let deductionAttempted = false
      let debitFailureCause: string | null = null
      if (!skipClientDeducted && !serverAlreadyDeducted) {
        if (shouldDeductCredits) {
            // ── KINEO-PAID-DELIVERY-2026-07-30 ────────────────────────────────
            // INCIDENT that produced this block: the only ACTIVE paying customer
            // (plan='basic', has_paid=true, 75 credits on the balance) had SEVEN
            // clean renders refused between 29/07 09:33Z and 30/07 12:44Z. Every
            // one told him "please check your balance and try again". His balance
            // was never the problem: `public.credit_debits` holds ZERO rows for
            // him, so the charge was never even attempted, and his last delivered
            // video is 10/07 — the day he started paying is the day delivery
            // stopped. 0 recurring subscriptions in company history is at least
            // partly THIS.
            //
            // Two things were wrong and both are fixed here.
            //
            // (1) `deductionAttempted` used to be set BEFORE the balance read.
            //     A failed READ therefore fell into the permanent-withhold
            //     branch below and destroyed a finished, paid-for video. A read
            //     fault carries NO information about the customer's funds. It is
            //     now treated exactly like the neighbouring hold-settlement
            //     faults in this file: 503 + phase:'processing' + reconcile,
            //     which makes the client poll again instead of losing the video.
            //     The "never deliver an unpaid premium render" invariant is
            //     untouched — we still do not return a clean URL.
            //
            // (2) The message blamed the customer's balance for something that
            //     CANNOT be caused by a low balance. `debit_video_credits`
            //     clamps with `greatest(balance - cost, 0)` and returns
            //     `coalesce(balance, 0)`; it has no insufficient-funds branch and
            //     raises only on 'not authenticated' / 'invalid cost'. So every
            //     occurrence of this error is an infrastructure fault on OUR
            //     side. Telling the buyer to go check his balance sent him to
            //     look at a number that was already correct — seven times.
            //
            // `debitFailureCause` is carried out of this block so the withhold
            // path below can log WHICH fault happened. Before today both causes
            // produced the same message, no `videos` row and no `credit_debits`
            // row, i.e. a paid delivery could fail on loop and be invisible to
            // every metric the company tracks.
            const { error: fetchError } = await supabase
              .from('profiles')
              .select('video_credits')
              .eq('id', user.id)
              .single()
            if (!fetchError) {
              deductionAttempted = true
              // Every clean export settles its full signed intent cost. There is
              // no premium free trial and no zero-balance Fast exception.
              // KINEO-SERVICE-DEBIT-2026-08-25 — no modo serviço (finisher/cron)
              // o client é admin sem sessão: o RPC de sessão levanta 'not
              // authenticated' e este bloco recusava a entrega EM LOOP (~96
              // usuários desde 19/08). A flag roteia pra variante _service.
              const { data: newBalance, error: rpcErr } = await debitVideoCredits(supabase, {
                userId: user.id,
                renderId,
                cost,
                service: isServiceFinish,
              })
              if (!rpcErr && typeof newBalance === 'number') {
                creditsDeducted = true
                creditsRemaining = newBalance
              } else {
                debitFailureCause = rpcErr?.message
                  ? `debit_rpc_error: ${rpcErr.message}`
                  : 'debit_rpc_returned_no_balance'
                console.error('[compose/status] credit deduct RPC error:', rpcErr?.message ?? 'no balance returned')
              }
          } else {
            // Transient read fault — NOT evidence about the customer's funds.
            console.error('[compose/status] credit balance read failed, retrying instead of withholding:', JSON.stringify({
              render_id: renderId,
              user_id_prefix: user.id.slice(0, 8),
              quality,
              cost,
              cause: fetchError.message,
            }))
            return NextResponse.json(
              { phase: 'processing', reconcile: true, error: 'Confirming your credits. Please retry.', progress: 99 },
              { status: 503 },
            )
          }
        } else {
          // KINEO-AVATAR-120-2026-07-06 — the dedicated avatar debit block
          // (debit_avatar_credit) was REMOVED here. Avatar now flows through
          // the shouldDeductCredits branch above (120 universal video_credits
          // via debit_video_credits), so this else only handles the legacy
          // cinematic-token engines whose token was consumed at job start.
          // Cinematic — token was consumed at job start. Surface this in
          // the response so the client can still update its "credits left"
          // chip from the regular endpoint without double-decrementing.
          creditsDeducted = true
          creditsRemaining = null
        }

        // ── KINEO-CREDIT-INTENT-2026-07-11 — NEVER hand out a PAID premium
        // render for free. If we ATTEMPTED to charge a premium engine and the
        // debit did NOT settle (RPC error / insufficient balance), STOP here:
        // do not migrate assets, persist Visual History, email, or return a
        // clean final_video_url. The user is told they were NOT charged and can
        // retry (the idempotent RPC self-heals a transient blip on the next
        // poll). This includes paid Fast: a clean export never bypasses its
        // signed one-credit intent.
        if (shouldDeductCredits && deductionAttempted && !creditsDeducted) {
          // KINEO-PAID-DELIVERY-2026-07-30 — `cause` is the whole point of this
          // log line. Reaching here means the debit RPC itself faulted, which is
          // always an infrastructure fault (see the long note above: the function
          // has no insufficient-funds branch). Without the cause recorded, the
          // seven refusals of 29–30/07 were undiagnosable after the fact.
          console.error('[compose/status] PREMIUM-DEBIT-FAILED — refusing to deliver clean premium video (no charge settled):', JSON.stringify({
            render_id: renderId,
            user_id_prefix: user.id.slice(0, 8),
            quality,
            cost,
            cause: debitFailureCause ?? 'unknown',
          }))
          return NextResponse.json({
            phase: 'failed',
            // KINEO-FAILURE-REASON-2026-07-30 — this is the branch that refused
            // the paying customer's seven videos on 29–30/07. It reported itself
            // to the events table as `compose_render_reported_failed`, i.e. as a
            // Creatomate fault, which it never was. Naming it is what makes the
            // next occurrence diagnosable from `events` alone — the only surface
            // that survives, since the Vercel log aggregator times out.
            failure_reason: 'premium_debit_failed',
            reconcile: true,
            // Do NOT send the buyer to check a balance that cannot be the cause.
            // This wording keeps the two facts he needs — he was not charged, and
            // the video is recoverable — without accusing his account.
            error:
              "Your clean video was held back because our billing check failed on our side, not yours. " +
              'You have NOT been charged. Press Generate again — if it happens twice, reply to this ' +
              'and we will deliver it manually.',
            creditsDeducted: false,
            creditsRemaining,
            progress: 0,
          })
        }

        if (shouldDeductCredits && creditsDeducted) {
          const composeHoldSettled = await settleComposeCreditHoldForRender({
            userId: user.id,
            renderId,
            reason: 'debited',
          })
          if (!composeHoldSettled) {
            console.warn(`[compose-hold] could not settle hold for render=${renderId}`)
            return NextResponse.json(
              { phase: 'processing', reconcile: true, error: 'Finalizing your credit settlement. Please retry.', progress: 99 },
              { status: 503 },
            )
          }
        }

        // Release the signed provider-cost hold immediately after the debit is
        // confirmed, before asset migration, history, email or push work. If a
        // serverless timeout happens later, a retry sees both an idempotent debit
        // and an already-settled hold instead of blocking the buyer for two hours.
        if ((quality === 'avatar' || quality === 'presenter') && creditsDeducted) {
          const holdSettled = await settleAvatarCreditHoldForRender({
            userId: user.id,
            renderId,
          })
          if (!holdSettled) {
            console.warn(`[avatar-hold] could not settle hold for render=${renderId}`)
            return NextResponse.json(
              { phase: 'processing', reconcile: true, error: 'Finalizing your credit settlement. Please retry.', progress: 99 },
              { status: 503 },
            )
          }
        }

        // Push #050 — persist the completed video for Visual History.
        // Only on the first "done" response (deductedParam=false) so a
        // refresh-driven status re-poll doesn't insert duplicates. Errors
        // are swallowed inside the helper — history is non-blocking.
        //
        // Push #052 (QA fix A) — wrap with explicit before/after logs at
        // the call site too, so we can confirm in Vercel logs that the
        // helper is reached AND see its result without having to dig
        // through the internal log lines.
        // Push #230 — copy the Creatomate output + thumbnail into permanent
        // Supabase Storage URLs BEFORE persisting, so the history row never
        // stores a Creatomate CDN URL that later expires. Best-effort and
        // bounded: on any failure persistRenderAssets returns the original
        // Creatomate URLs, so this can never block the user's video.
        medidas2912.credito_ms = Date.now() - fimRevisao2912
        let finalVideoUrl = state.url
        let finalThumbUrl = state.snapshotUrl
        let measuredDelivery: { measuredSeconds: number | null; measureMethod: 'mvhd' | 'unknown' } = { measuredSeconds: null, measureMethod: 'unknown' }
        // KINEO-FILME-RAPIDO-1710 — "PRONTO" NA HORA (auditoria G3/V3). O débito e a reserva já foram liquidados acima;
        // daqui para baixo só há entrega. Com `rapido=1` (só a tela do Studio pede) e waitUntil disponível, a cópia para o
        // bucket, o pacote, o e-mail e o push vão para DEPOIS da resposta: a pessoa recebe o link do Creatomate na hora
        // (vive dias) e a linha do vídeo troca para o bucket quando a cópia termina (a tela pergunta com ?asset=1).
        // Modo serviço (cron de resgate, Ads, autopilot) e qualquer outro chamador: tudo inline, como sempre.
        // O aviso já roda em waitUntil. Grava o filme aprovado primeiro e
        // espera a cópia e os avisos aqui mesmo, antes de liberar o resgate.
        const naBiblioteca3112 = isServiceFinish && !!prepaidCinematicClaim &&
          req.headers.get('x-kineo-fim-3112') === '1' &&
          (await import('@/lib/cinematic/terminaSemAba3112')).habilitado3112(user.email)
        const adiarEntrega = !!takeGeneration || naBiblioteca3112 || (!isServiceFinish && req.nextUrl.searchParams.get('rapido') === '1' && podeAdiarParaDepoisDaResposta())
        let copiaMs: number | null = null
        const copiarParaOBucket = async (): Promise<void> => {
          const t0 = Date.now()
          try {
            const migrated = await persistRenderAssets({
              userId: user.id,
              renderId,
              videoUrl: state.url!,
              snapshotUrl: state.snapshotUrl,
            })
            finalVideoUrl = migrated.videoUrl
            finalThumbUrl = migrated.thumbnailUrl
            measuredDelivery = { measuredSeconds: migrated.measuredSeconds, measureMethod: migrated.measureMethod }
            if (!adiarEntrega) responseVideoUrl = migrated.videoUrl
            console.log('[history] asset migration result:', JSON.stringify({
              video_migrated: migrated.videoUrl !== state.url,
              thumb_migrated: !!migrated.thumbnailUrl && migrated.thumbnailUrl !== state.snapshotUrl,
              deferred: adiarEntrega,
            }))
          } catch (e) {
            console.warn('[history] asset migration threw — keeping Creatomate URLs:',
              e instanceof Error ? e.message : String(e))
          }
          copiaMs = Date.now() - t0
        }
        medidas2912.copia_adiada = adiarEntrega
        const narracao2912 = velocidade2912.entrega ? lerNarracaoDoEpisodio() : null
        if (!adiarEntrega) await copiarParaOBucket()
        if (!adiarEntrega && copiaMs !== null) medidas2912.copia_ms = copiaMs
        if (!secondJob && !isServiceFinish) agendarGuardaDaCopiaLimpa0712({ userId: user.id, email: user.email, renderMarcado: renderId }) // KINEO-COPIA-LIMPA-0712 — filme pronto: o MP4 limpo (se houver vínculo assinado) vai ao bucket PRIVADO depois da resposta; chave 'off' = volta na hora
        let registrarMedidaDepois: (() => Promise<void>) | null = null // KINEO-FILME-RAPIDO-1710
        let renderMs: number | null = null // KINEO-FILME-RAPIDO-1710 · tempo — do envio ao Creatomate até o "pronto" (broll_metrics.submitted_at)
        const registrarTempoDaEntrega = (adiada: boolean, trocouLink: boolean) => writeServerEvent({ name: COMPOSE_STATUS_TIMING_EVENT, userId: user.id, path: '/api/compose/status', metadata: { render_id: renderId, quality, render_ms: renderMs, copia_ms: copiaMs, copiou: finalVideoUrl !== state.url, adiada, trocou_link: trocouLink, service: isServiceFinish, version: 'filme_rapido_1710' } }).catch(() => false) // KINEO-FILME-RAPIDO-1710 · tempo

        // Push #355 — record render_time_ms in broll_metrics.
        // Best-effort: never blocks the video response.
        const instante2912 = Date.now()
        const anotarRender2912 = async () => {
          try {
            const { data: metricsRow } = await supabase
              .from('broll_metrics')
              .select('submitted_at')
              .eq('render_id', renderId)
              .maybeSingle()
            if (metricsRow?.submitted_at) {
              const renderTimeMs = instante2912 - new Date(metricsRow.submitted_at).getTime()
              renderMs = renderTimeMs // KINEO-FILME-RAPIDO-1710 · tempo
              await supabase
                .from('broll_metrics')
                .update({ render_time_ms: renderTimeMs })
                .eq('render_id', renderId)
              console.log(`[broll_metrics] render_time_ms=${renderTimeMs} for render_id=${renderId}`)
            }
          } catch (metricsEx) {
            console.warn('[broll_metrics] render_time_ms update failed:', metricsEx instanceof Error ? metricsEx.message : String(metricsEx))
          }

        }
        if (!velocidade2912.entrega || !adiarEntrega || !depoisDaResposta('tempo-render', anotarRender2912)) {
          await anotarRender2912()
        }
        console.log('[history] attempting persist…', JSON.stringify({
          render_id: renderId,
          user_id_prefix: user.id.slice(0, 8),
          duration,
          quality,
          has_topic: topicFinal.length > 0,
        }))
        // PUSH #100 — brand the stored description exactly like video-summary
        // does (free plan only). Best-effort: a failed profile read just stores
        // the clean description, never blocks the video.
        let historyDescription = ''
        // sprint-assinaturas #24 — o mesmo `planRow` decide o rodape do e-mail
        // de video pronto (assinante x trial x sem saldo). Hoisted para fora
        // do try: falha de leitura = `isSubscriber=false` = rodape de hoje.
        let readyEmailIsSubscriber = false
        // sprint-assinaturas #1 (05/09) — SALDO REAL PARA O RODAPE DO E-MAIL.
        // `creditsRemaining` so tem numero quando o debito aconteceu AQUI. Nos
        // motores cinematicos o credito e consumido na abertura do job e o
        // `else` do bloco de debito carimba `null` de proposito — e o rodape
        // lia esse `null` como "sem saldo". Medido (marco 03/09, 43h): 22 dos
        // 26 e-mails `plan_films` sairam com saldo NULL e 17 das 20 pessoas
        // tinham >= 5 creditos. Este `planRow` ja consulta `profiles` no mesmo
        // ponto do fluxo, DEPOIS do debito: basta pedir a coluna junto. Zero
        // consulta nova; falha de leitura mantem `null` (e o guarda novo de
        // lib/lifecycle/videoReadyFooter.ts cobre esse caso).
        let readyEmailCreditsFallback: number | null = null
        // va-r5 — `has_paid` PROVADO, para a porta de $1 do rodape. Nao da para
        // reusar `readyEmailIsSubscriber`: ele e mais largo (has_paid OU plano
        // pago) e nasce `false` quando a leitura falha, que e justamente quando
        // a porta NAO pode aparecer. `null` = nao sabemos = porta fechada.
        let readyEmailHasPaid: boolean | null = null
        // sprint16h-e W (27/09) — `profiles.plan` CRU do MESMO `planRow`, para a
        // linha do Studio Ads no rodape do assinante (lib/lifecycle/videoReadyFooter.ts).
        // Zero consulta nova; leitura falha = null = sem linha.
        let readyEmailPlan: string | null = null
        try {
          const { data: planRow } = await supabase
            .from('profiles')
            // KINEO-TRIAL-BLOCKERS-2026-08-07 — colunas de trial: esta é a
            // descrição PERSISTIDA no histórico, e ela tem que concordar com o
            // que /api/youtube/upload publica de fato.
            // sprint-assinaturas #13 (checkpoint 06/09) — `video_credits` FALTAVA
            // AQUI. A #1 escreveu `readyEmailCreditsFallback` para ler o saldo
            // deste `planRow`, mas o `select` nunca pediu a coluna: o campo vinha
            // `undefined`, o fallback virava `null`, e o rodapé do e-mail de
            // entrega caía em `unknown_balance_episode2` para todo motor
            // cinemático. Provado no banco: `credits_source='profile'` = ZERO
            // linhas em toda a história do carimbo; 8 e-mails saíram 'unknown' e
            // 7 das 8 pessoas TINHAM saldo (10, 7, 55, 5, 10, 10, 7). O outro
            // `select` desta rota (linha ~573, do débito) já pedia a coluna — foi
            // ele que fez o guardião da #1 passar em cima da ocorrência errada.
            .select(`has_paid, plan, video_credits, ${TRIAL_ENTITLEMENT_COLUMNS}`)
            .eq('id', user.id)
            .maybeSingle()
          const PAID_PLANS = new Set([
            'starter', 'starter_trial', 'basic', 'basic_trial',
            'pro', 'pro_trial', 'creator', 'creator_trial', 'studio', 'studio_trial',
            'business', // KINEO-BUSINESS-84-2026-10-09
          ])
          const planName = ((planRow as { plan?: string } | null)?.plan ?? 'free').toLowerCase()
          const isPaid =
            (planRow as { has_paid?: boolean } | null)?.has_paid === true ||
            PAID_PLANS.has(planName) ||
            isTrialActive(planRow)
          // Assinante de verdade: pagou ou tem plano pago. Trial ativo NAO —
          // ainda nao pagou, e o rodape dele e o do episodio 2 + plano.
          readyEmailIsSubscriber =
            (planRow as { has_paid?: boolean } | null)?.has_paid === true ||
            PAID_PLANS.has(planName)
          const hasPaidCol = (planRow as { has_paid?: boolean | null } | null)?.has_paid
          readyEmailHasPaid = typeof hasPaidCol === 'boolean' ? hasPaidCol : null
          const planCol = (planRow as { plan?: string | null } | null)?.plan
          readyEmailPlan = typeof planCol === 'string' ? planName : null
          const saldoPerfil = (planRow as { video_credits?: number | null } | null)?.video_credits
          readyEmailCreditsFallback =
            typeof saldoPerfil === 'number' && Number.isFinite(saldoPerfil) ? saldoPerfil : null
          historyDescription = buildBrandedYouTubeDescription(ytDescriptionParam, {
            isFreePlan: !isPaid,
          })
        } catch (e) {
          console.warn('[history] description branding skipped:',
            e instanceof Error ? e.message : String(e))
          historyDescription = ytDescriptionParam.trim()
        }

        try {
          const inicioGravacao2912 = Date.now()
          const result = await persistCompletedVideo({
            ...(takeGeneration && { takeGeneration }),
            userId: user.id,
            renderId,
            videoUrl: finalVideoUrl,
            snapshotUrl: finalThumbUrl,
            quality,
            duration,
            // KINEO-TITULO-SOBREVIVE-2026-08-22 — `topicFinal`, não `topic`.
            // É desta linha que sai o `title` do card no My Videos (o helper
            // deriva o título da primeira linha do tema). Com `topic` cru, todo
            // vídeo persistido por um caminho SEM query param — cron de resgate
            // e worker de demo — nascia "Untitled Short": 44% dos vídeos de
            // 21/08. `topicFinal` cai no claim quando a URL não traz nada.
            topic: topicFinal,
            creditsUsed: free15GateFailure || prepaidCinematicClaim?.response?.take2_0201 === true ? 0 : cost,
            engineUsed: deliveredEngine,
            youtubeDescription: historyDescription,
            // sprint-retencao #4 — a fala do filme, do claim. Uma leitura, aqui,
            // no único momento em que a linha de `videos` é criada.
            narration: await (narracao2912 ?? lerNarracaoDoEpisodio()),
            // KINEO-PEDIDO-CERTO-2710 — autoridade: o tema do claim do compose (gravado no envio) → o pedido que a rota cinematográfica
            // KINEO-PEDIDO-CERTO-2710 — RECEBEU (claim assinado, limpo de marcadores) → o ?topic= da aba. Conferidos contra a fala.
            temasCandidatos: () => [ // KINEO-PEDIDO-CERTO-2710
              topicFromClaim, // KINEO-PEDIDO-CERTO-2710
              typeof prepaidCinematicClaim?.response?.prompt === 'string' ? limparPreviaDoRoteiro(prepaidCinematicClaim.response.prompt) : '', // KINEO-PEDIDO-CERTO-2710
              topic, // KINEO-PEDIDO-CERTO-2710
            ], // KINEO-PEDIDO-CERTO-2710
            nomear: (titulo, tema) => nomeDoFilmeFalado(titulo, { tema, plano: filmTitleFromClaim, falado: falaEnviadaNoClaim2611(prepaidCinematicClaim?.response), fala: claimNarration }),
          })
          medidas2912.gravacao_ms = Date.now() - inicioGravacao2912
          if (takeGeneration && result.error === 'take2_unavailable') return NextResponse.json({ phase: 'failed', failure_reason: 'take2_unavailable' })
          if (secondJob) {
            const { estado0201 } = await import('@/lib/segundoNaVolta0201Server')
            if (!result.ok || !result.id || await estado0201(cinematicAdmin!, user.id, secondJob) !== 'delivered')
              return reconcileSecond(secondJob)
          }
          if (result.id) persistedVideoId = result.id
          if (secondJob && !isServiceFinish) agendarGuardaDaCopiaLimpa0712({ userId: user.id, email: user.email, renderMarcado: renderId })
          if (cinematicAdmin && prepaidCinematicClaim?.generationId) {
            catalogarNaEntrega3112(cinematicAdmin, user.id, prepaidCinematicClaim.generationId, renderId, result)
          }
          if (result.ok && !result.duplicate && cinematicAdmin && prepaidCinematicClaim?.response?.kling4_trial)
            await import('@/lib/cinematic/registroMotor0201').then(m => m.entrega0201(cinematicAdmin!, prepaidCinematicClaim!, deliveredEngine)).catch(() => {})
          if (typeof montagem0101 !== 'undefined' && result.ok && !result.duplicate && cinematicAdmin && prepaidCinematicClaim &&
              (prepaidCinematicClaim.response?.kling4_trial as { tentativa_0101?: number } | undefined)?.tentativa_0101)
            await import('@/lib/cinematic/rascunho0101').then(m => m.medir0101(cinematicAdmin!, prepaidCinematicClaim!, montagem0101!)).catch(() => {})
          if (result.duplicate === true && prepaidCinematicClaim) {
            entregaRepetida3112 = (await import('@/lib/cinematic/terminaSemAba3112')).habilitado3112(user.email)
          }
          // PLUGIN_FILMA_2912 · A finished film counts even if the person never polls again.
          const pluginJob = prepaidCinematicClaim?.generationId
          if (result.ok && !result.duplicate && result.id && pluginJob?.startsWith('gptfilm-') && cinematicAdmin && pluginFilmaEnabled()) {
            const db = cinematicAdmin
            const ownerId = user.id
            depoisDaResposta('chatgpt-film', async () => {
              const { pluginFilmDelivered } = await import('@/lib/mcp/pluginEvents')
              await pluginFilmDelivered(db, ownerId, pluginJob)
            })
          }
          // KINEO-NOTA-AUTO-1MIN-1311 — nota automática do filme no minuto em que ele fica pronto: só no insert NOVO (não no
          // re-poll do mesmo render), depois da resposta ao cliente. Sem waitUntil não agenda — o cron de 1 minuto pega.
          if (result.ok && !result.duplicate && result.id && produtoDoVideo(quality) === 'filme' && lerModoNotaAuto() !== 'off') {
            const idDaNota = String(result.id)
            const tokenDaNota = tokenDoGateway(req)?.token ?? null
            depoisDaResposta('nota-auto', async () => {
              const u = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.SUPABASE_SERVICE_ROLE_KEY
              if (!u || !k) return
              const r = await notaAutoDoFilme(createAdminClient(u, k, { auth: { persistSession: false, autoRefreshToken: false } }), { videoId: idDaNota, route: '/api/compose/status', readAll, tokenGateway: tokenDaNota })
              console.log('[nota-auto] na hora', JSON.stringify({ v: idDaNota.slice(0, 8), feito: r.feito, nota: r.nota ?? null, motivo: r.motivo ?? null, erro: r.erro ?? null }))
            })
          }
          if (result.title !== undefined) tituloDoFilme = result.title // KINEO-NOME-SEM-FALANTE-2412 — o e-mail diz o mesmo nome que a linha de videos gravou
          if (result.topic) topicFinal = result.topic // KINEO-PEDIDO-CERTO-2710 — e-mail, pacote e push dizem o mesmo tema que a linha de videos gravou
          console.log('[history] persist result:', JSON.stringify(result))
          // KINEO-FILME-RAPIDO-1710 — a medida do ARQUIVO vem da cópia: com a entrega adiada, o evento sai depois dela (o
          // bloco abaixo é o de sempre, só embrulhado para poder rodar agora ou depois da resposta).
          const registrarEntregaMedida = async (result: Awaited<ReturnType<typeof persistCompletedVideo>>): Promise<void> => {
          // ═══ KINEO-ENTREGA-MEDIDA-2026-09-14 — o placar por motor nasce aqui ═══
          // Direção do fundador: pedido, planejado, MEDIDO do arquivo (e o método),
          // motor, resultado. Ausência de medição fica `null` + 'unknown', nunca a
          // duração pedida. Board: UMA emissão por filme — o ancoradouro é a linha
          // de `videos` (índice único por render_id): só emite quando ELA nasceu
          // agora (`ok && !duplicate`). Polling repetido ou concorrente recebe
          // `duplicate` do banco e não emite. Idioma/voz/velocidade/legenda/trilha
          // não chegam a esta rota: desconhecidos, não inventados.
          if (result.ok && !result.duplicate) {
            try {
              // Cenário H3 f04527a7 (14/09 13:59): `requested_seconds` e `narration_words`
              // saíram NULOS — `public.events` não tem SELECT para o cliente do usuário
              // (RLS no_public_read, 26/08). A leitura do claim é da CASA: service role.
              const leitorUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
              const leitorKey = process.env.SUPABASE_SERVICE_ROLE_KEY
              const leitor = leitorUrl && leitorKey ? createAdminClient(leitorUrl, leitorKey, { auth: { persistSession: false, autoRefreshToken: false } }) : supabase
              const { data: claimRow } = await leitor
                .from('events').select('metadata').eq('name', COMPOSE_CLAIM_EVENT).eq('metadata->>render_id', renderId)
                .order('created_at', { ascending: false }).limit(1).maybeSingle()
              const cm = ((claimRow as { metadata?: Record<string, unknown> } | null)?.metadata ?? {}) as Record<string, unknown>
              const requested = Number(cm.duration)
              const narrationWords = typeof cm.narration === 'string' ? cm.narration.trim().split(/\s+/).filter(Boolean).length : null
              // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-PONTAS-15S-IDIOMA-2026-09-29 — a língua da narração: a do
              // claim (o /api/compose passou a gravá-la), resolvida contra a fala como a rota do cinematic resolve (a pedida; se
              // inglês, a detectada no texto — o cinematic troca sozinho e o cliente não fica sabendo). Claim sem a língua
              // (anterior a este deploy, ou do /api/compose/unlock): null, como antes — desconhecido, nunca inventado.
              const idiomaPedido = narrationLanguage(cm.language)
              const idiomaDaNarracao = idiomaPedido ? resolveNarrationLanguage(idiomaPedido, typeof cm.narration === 'string' ? cm.narration : '').language : null
              void writeServerEvent({ name: 'render_delivered_measured', userId: user.id, path: '/api/compose/status', metadata: {
                render_id: renderId, video_id: result.id ?? null,
                engine: quality,
                input_mode: null,
                requested_seconds: Number.isFinite(requested) && requested > 0 ? requested : null,
                planned_seconds: duration,
                measured_seconds: measuredDelivery.measuredSeconds,
                measure_method: measuredDelivery.measureMethod,
                narration_words: narrationWords,
                language: idiomaDaNarracao, voice: null, speed: null,
                captions_configured: null, music_configured: null,
                result: 'completed', failure_reason: null,
              } })
            } catch (e) {
              console.warn('[entrega-medida] evento não gravado:', e instanceof Error ? e.message : String(e))
            }
          }
          // ═══ FIM KINEO-ENTREGA-MEDIDA ═══
          }
          if (adiarEntrega) registrarMedidaDepois = () => registrarEntregaMedida(result) // KINEO-FILME-RAPIDO-1710
          else await registrarEntregaMedida(result)
        } catch (e) {
          // persistCompletedVideo is meant to never throw, but if it
          // somehow does we still want to know about it without
          // failing the user response.
          console.error('[history] persist threw unexpectedly:', e instanceof Error
            ? JSON.stringify({ name: e.name, message: e.message, stack: e.stack?.split('\n').slice(0, 3).join(' | ') })
            : String(e))
        }

        if (takeGeneration && !persistedVideoId) return NextResponse.json({ phase: 'processing', reconcile: true }, { status: 503 })

        // Push #104 — fire-and-forget "your Short is ready" email via
        // Resend. Inlined here (rather than calling /api/notify-video-ready
        // over HTTP) so we don't have to forward auth cookies on a
        // server-to-server hop and so we don't pay a cold-start tax on the
        // user's polling response. Mirrors the env conventions of
        // /api/send-welcome.
        // KINEO-FILME-RAPIDO-1710 — e-mail + push viram uma etapa só (`avisarPronto`): inline como sempre, ou depois da
        // resposta e DEPOIS da cópia (o link do e-mail é o do bucket quando a cópia deu certo — o mesmo de antes).
        if (secondJob && !persistedVideoId) return reconcileSecond(secondJob)
        const avisarPronto = async (): Promise<void> => {
        try {
          const RESEND_API_KEY = process.env.RESEND_API_KEY
          const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'Kineo <support@usekineo.com>'
          if (RESEND_API_KEY && user.email && !String(prepaidCinematicClaim?.generationId ?? '').startsWith('kids-')) { // KINEO-KIDS-VENDA-2010 — episódio do desenho infantil vendido (geração kids-<run>): quem avisa é o passe do cron ("seu vídeo de hoje está pronto", na língua do pedido, com a contagem e a oferta); este e-mail genérico não sai
            const safeTopic = (topicFinal || 'your topic').replace(/[<>]/g, '') // KINEO-PEDIDO-CERTO-2710 — o e-mail diz o tema conferido, nunca o ?topic= cru
            const safeVideoUrl = finalVideoUrl.replace(/"/g, '')
            // sprint-assinaturas #24 — rodape por situacao (ver
            // lib/lifecycle/videoReadyFooter.ts). Antes: "Starter is $7" para
            // TODO mundo, inclusive para quem paga Studio e para trial com
            // saldo — 8 assinantes e 51 trials com credito em 7d leram o pedido
            // errado no minuto certo. Zero consulta nova: `planRow`,
            // `creditsRemaining` (retorno do debito) e `cost` (claim) ja existem.
            // Saldo do debito quando existe; senao o do perfil (lido acima, ja
            // pos-debito). So fica `null` se as duas fontes falharem.
            const readyCredits = creditsRemaining ?? readyEmailCreditsFallback
            const regrasDoAviso = await regrasDoEmail(supabase, user.id, readyEmailIsSubscriber) // KINEO-CREDITO-VITRINE-2612
            const readyFooter = videoReadyFooter({
              isSubscriber: readyEmailIsSubscriber,
              creditsRemaining: readyCredits,
              cost,
              topic: topicFinal,
              durationSeconds: Number.isFinite(duration) ? duration : null,
              appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com',
              hasPaid: readyEmailHasPaid,
              plan: readyEmailPlan,
              ...numerosDoRodape({ custo: cost, qualidade: quality, segundos: duration }, regrasDoAviso), // KINEO-CREDITO-VITRINE-2612
            })
            // ═══ KINEO-CONSENTIMENTO-DE-PARTILHA-2026-09-06 (#28) ══════════
            // A #27 construiu a porta e a ligou no e-mail ERRADO: o cron
            // `send-video-ready` manda 1 por pessoa PARA SEMPRE — 4 pessoas em
            // 7 dias. ESTE e-mail saiu 158 vezes para 107 pessoas na mesma
            // semana; é o e-mail de entrega, vai para TODO render pronto. É
            // aqui que a partilha alcança gente.
            // Falha fechada em dois pontos: sem id de filme (insert duplicado
            // que não devolveu linha) e sem segredo de assinatura, `shareHref`
            // é null e o bloco é string vazia — o e-mail sai byte a byte como
            // saía antes desta peça.
            const shareVideoId = persistedVideoId ?? (await findCompletedVideoId(user.id, renderId))
            const chave = !readyEmailIsSubscriber && shareVideoId ? chaveDoFilme(shareVideoId, user.id) : null
            // Sem a linha da entrega, deixar o resgate ao cron e evitar o MP4 direto.
            if (!readyEmailIsSubscriber && !chave) throw new Error('Missing film for ready notice')
            const curto2712 = Boolean(shareVideoId) && avisoCurto2712Ligado(user.email, readyEmailIsSubscriber) || Boolean(chave) // AVISO-CURTO-2712
            // KINEO-UPSELL-FILME15-2610 — the real delivery email carries the same film id as the result CTA.
            // Its checkout saves the owner's persisted script; no browser storage, title-only fallback or script URL.
            const film15Offer = shareVideoId && film60UpsellEligible({
              plan: readyEmailPlan, hasPaid: readyEmailHasPaid, quality, seconds: duration, delivered: true,
            }) ? filmCompleteEmail({
              appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com', videoId: shareVideoId, dark: true,
            }) : null
            const shareHref = shareVideoId
              ? publishHref(shareVideoId, process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com', 'video_ready_delivery')
              : null
            const shareUndoHref = shareVideoId
              ? unpublishHref(shareVideoId, process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com', 'video_ready_delivery')
              : null
            const shareHtml = shareHref
              ? `<div style="border:1px solid #26262a;border-radius:12px;padding:16px;margin:18px 0 0;">
                  <p style="color:#fff;font-weight:700;font-size:14px;margin:0 0 6px">Want a link instead of a file? 🔗</p>
                  <p style="color:#94a3b8;font-size:13px;margin:0 0 12px">One click makes a public page for <em>this one video</em> &mdash; a real link you can text, post, or put in a bio. The page is public, so search engines can find it too. Nothing else in your library changes, and you can make it private again any time.</p>
                  <a href="${shareHref}" style="display:inline-block;background:#fff;color:#111;text-decoration:none;padding:10px 22px;border-radius:10px;font-weight:700;font-size:14px;">Create my shareable link &rarr;</a>
                  <p style="color:#475569;font-size:11px;margin:10px 0 0">Changed your mind? <a href="${shareUndoHref}" style="color:#475569;">Make it private again</a>.</p>
                </div>`
              : ''
            // ═══ KINEO-PACOTE-NA-ENTREGA-2026-09-07 ═══════════════════════
            // O pacote de publicacao (#20: titulo YT, descricao com o credito
            // da casa, legenda TikTok, comentario fixado) foi ligado no cron
            // `send-video-ready` — 4 envios em TODA a historia, e suprimido
            // justamente porque ESTE e-mail ja saiu. Medido 07/09: este
            // e-mail = 178 em 7d / 121 pessoas; o cron = 4; pacote escrito =
            // 0; sonda = 0. Razao de alcance 44x. E aqui que o pacote alcanca
            // alguem.
            //
            // TRES REGRAS QUE NAO SE NEGOCIAM:
            //   1. FALHA SEMPRE ABERTA: qualquer erro => `pack = null` e o
            //      e-mail sai byte a byte como saia antes desta peca. Esta
            //      rota e polada pelo cliente; um pacote nunca pode derruba-la
            //      nem impedir a pessoa de saber que o filme ficou pronto.
            //   2. ORCAMENTO DE TEMPO EXPLICITO: `garantirPacote` ja usa 12s
            //      no fetch, mas ha leituras de banco antes e depois. O
            //      `Promise.race` abaixo garante que estourar o limite so
            //      produz `null` — a chamada perdida segue em fundo e, se
            //      terminar, grava a memoria que o cron reaproveita de graca.
            //   3. CREDITO DA CASA SO PARA QUEM NAO ASSINA — o MESMO predicado
            //      que o rodape deste e-mail ja usa (`readyEmailIsSubscriber`,
            //      lido de `planRow` acima). Nenhum predicado redigitado.
            const PACK_TIME_BUDGET_MS = 12_000
            let pack: Awaited<ReturnType<typeof garantirPacote>> = null
            let motivoPack: string | null = null
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            let packAdmin: SupabaseClient<any, any, any> | null = null
            try {
              const pkUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
              const pkKey = process.env.SUPABASE_SERVICE_ROLE_KEY
              if (curto2712) {
                motivoPack = 'aviso_curto' // AVISO-CURTO-2712
              } else if (!pkUrl || !pkKey) {
                motivoPack = 'sem_service_key'
              } else if (!shareVideoId) {
                motivoPack = 'sem_video_id'
              } else {
                packAdmin = createAdminClient(pkUrl, pkKey, { auth: { persistSession: false, autoRefreshToken: false } })
                let budgetTimer: ReturnType<typeof setTimeout> | null = null
                const budget = new Promise<null>((resolve) => {
                  budgetTimer = setTimeout(() => {
                    motivoPack = motivoPack ?? 'orcamento_estourado'
                    resolve(null)
                  }, PACK_TIME_BUDGET_MS)
                })
                try {
                  pack = await Promise.race([
                    garantirPacote(
                      packAdmin,
                      user.id,
                      { id: shareVideoId, title: null, topic: topicFinal },
                      {
                        isFreePlan: !readyEmailIsSubscriber,
                        onFalha: (motivo) => { motivoPack = motivo },
                      },
                    ),
                    budget,
                  ])
                } finally {
                  if (budgetTimer) clearTimeout(budgetTimer)
                }
              }
            } catch (e) {
              pack = null
              motivoPack = 'excecao_na_rota'
              console.warn('[notify-video-ready] publish pack failed:', e instanceof Error ? e.message : String(e))
            }
            // A SONDA VAI JUNTO. Sem ela, o zero de `publish_pack_written`
            // volta a ser mudo — foi exatamente assim que a casa passou um dia
            // inteiro sem saber em qual das sete portas o pacote parava.
            // Mesmo formato do cron; best-effort, engole o proprio erro.
            if (!pack) {
              try {
                if (packAdmin) {
                  await packAdmin.from('events').insert({
                    user_id: user.id,
                    name: 'publish_pack_unavailable',
                    session_id: shareVideoId ? shareVideoId.slice(0, 64) : null,
                    path: '/api/compose/status',
                    metadata: {
                      reason: motivoPack ?? 'desconhecido',
                      has_topic: topicFinal.length > 0,
                      has_title: false,
                      render_id: renderId,
                    },
                  })
                }
              } catch { /* observar nunca pode impedir o e-mail */ }
            }
            // Renderizador COMPARTILHADO com o cron (lib/publishPackEmail.ts).
            // `null` => '' — o e-mail de hoje, byte a byte.
            const packHtml = packEmailHtml(pack, { theme: 'dark' })
            // KINEO-EMAIL-FILME-NA-PAGINA-1111 — o botão leva à página do filme (conta o clique, o filme abre tocando);
            // o MP4 direto vira a linha "or download the file". Interruptor desligado ou sem id: o botão de antes, byte a byte.
            const filmeBotao = emailFilmeBotao({ appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com', videoId: shareVideoId, rawUrl: safeVideoUrl })
            const html = `
              <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#161618;color:#fff;padding:32px;border-radius:16px;">
                <h1 style="color:#2997ff;font-size:24px;margin:0 0 8px">Your Short is ready! ⚡</h1>
                <p style="color:#94a3b8;margin:0 0 24px">Your AI-generated YouTube Short about "<strong style="color:#fff">${safeTopic}</strong>" is ready to download.</p>
                <a href="${filmeBotao.href}" style="display:inline-block;background:${film15Offer ? 'transparent' : '#2997ff'};color:${film15Offer ? '#b9dcff' : '#fff'};border:${film15Offer ? '1px solid #475569' : 'none'};text-decoration:none;padding:14px 28px;border-radius:10px;font-weight:700;font-size:15px;">
                  ${filmeBotao.label}
                </a>${filmeBotao.secondaryHtml}
                ${film15Offer?.html ?? ''}
                ${readyFooter.html}
                ${shareHtml}
                ${packHtml}
                ${feedbackRowHtml(shareVideoId, process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com', 'video_ready_delivery', 'dark', regrasDoAviso.presente)}
                <p style="color:#475569;font-size:11px;margin:16px 0 0">Kineo · <a href="https://www.usekineo.com" style="color:#475569;">usekineo.com</a></p>
              </div>
            `
            const novo2412 = emailFilme2412Ligado(user.email) ? emailFilme2412({
              appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com', videoId: shareVideoId,
              title: tituloDoFilme === undefined ? tituloDoTema(topicFinal) : tituloDoFilme, topic: topicFinal, frameUrl: finalThumbUrl, rawUrl: finalVideoUrl,
              depois: depoisDoBotaoDeHoje(html, filmeBotao.secondaryHtml), depoisTexto: film15Offer?.text, curto: curto2712, chave,
            }) : null
            if (chave && !novo2412) throw new Error('Missing ready notice')
            const mailDb = packAdmin ?? (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
              ? createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
              : null)
            const emailRes = await sendReadyOnce(mailDb, user.id, renderId, key => fetch('https://api.resend.com/emails', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${RESEND_API_KEY}`,
                'Idempotency-Key': key,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                from: FROM_EMAIL,
                to: [user.email],
                ...(novo2412 ?? { subject: '⚡ Your Short is ready to download!', html }),
              }),
            }))
            if (emailRes && !emailRes.ok) {
              console.warn('[notify-video-ready] resend non-2xx:', emailRes.status)
            } else if (emailRes) {
              const resendId = await idDoEnvio(emailRes)
              // sprint-assinaturas #24 — carimbo do que a pessoa LEU (o #19/#22
              // nao conseguiam provar qual corpo saiu). `events` e service_role
              // only, por isso o admin ad hoc; best-effort, nunca lanca.
              try {
                const evUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
                const evKey = process.env.SUPABASE_SERVICE_ROLE_KEY
                if (evUrl && evKey) {
                  await createAdminClient(evUrl, evKey, { auth: { persistSession: false, autoRefreshToken: false } })
                    .from('events')
                    .insert({
                      user_id: user.id,
                      name: 'video_ready_email_sent',
                      path: '/api/compose/status',
                      metadata: {
                        render_id: renderId,
                        resend_id: resendId,
                        video_id: shareVideoId,
                        email_version: chave ? VOLTA_EMAIL_3012 : novo2412 ? EMAIL_FILME_2412_VERSAO : null,
                        aviso_curto: chave ? VOLTA_EMAIL_3012 : novo2412 && curto2712 ? AVISO_CURTO_2712_VERSAO : null,
                        film15_full_offer: Boolean(film15Offer) && !curto2712,
                        // KINEO-EMAIL-FILME-NA-PAGINA-1111 — o carimbo do deploy: este e-mail levou o botão da página do filme?
                        film_page_link: filmeBotao.paginaDoFilme,
                        film_page_version: filmeBotao.paginaDoFilme ? EMAIL_FILME_VERSION : null,
                        film15_offer_version: film15Offer && !curto2712 ? FILM_COMPLETE_VERSION : null,
                        source_video_id: film15Offer || curto2712 ? shareVideoId : null,
                        footer: chave ? null : readyFooter.kind,
                        // va-r5 — a porta de $1 entrou NESTE e-mail? O `footer`
                        // sozinho nao separa a versao com porta da sem: os dois
                        // ramos guardam o mesmo `kind`. Sem este campo a medicao
                        // da porta seria por relogio, e relogio nao e carimbo
                        // (memoria `campo-novo-e-o-carimbo-do-deploy`).
                        trial_door: !chave && readyFooter.trialDoor,
                        // sprint16h-e W — a linha do Studio Ads entrou? (mesmo motivo do trial_door)
                        ads_line: !chave && readyFooter.adsLine,
                        has_paid: readyEmailHasPaid,
                        subscriber: readyEmailIsSubscriber,
                        cost,
                        credits_remaining: readyCredits,
                        // De onde veio o numero que decidiu o rodape. Antes so
                        // existia o do debito, e o `null` dele era indistinguivel
                        // de saldo zero no banco.
                        credits_source:
                          creditsRemaining !== null
                            ? 'debit'
                            : readyEmailCreditsFallback !== null
                              ? 'profile'
                              : 'unknown',
                        has_topic: topicFinal.length > 0,
                        // KINEO-PACOTE-NA-ENTREGA-2026-09-07 — o denominador
                        // da peca, sem cruzar tabela: "ninguem publicou" tem
                        // de ser distinguivel de "ninguem recebeu o pacote".
                        publish_pack: !!pack,
                      },
                    })
                }
              } catch (evErr) {
                console.warn('[notify-video-ready] stamp failed:', evErr instanceof Error ? evErr.message : String(evErr))
              }
            }
          }
        } catch (emailErr) {
          console.warn('[notify-video-ready] send failed:', emailErr instanceof Error ? emailErr.message : String(emailErr))
        }

        // Push #427 — Web Push "your video is ready" to every device the
        // user opted in on. Payload-less (text lives in public/sw.js).
        // Best-effort: failures never affect the polling response.
        try {
          if (entregaRepetida3112) return
          const { data: subs } = await supabase
            .from('push_subscriptions')
            .select('endpoint')
            .eq('user_id', user.id)
          if (subs && subs.length > 0) {
            const { sendPushToSubscriptions } = await import('@/lib/push')
            const { sent, gone } = await sendPushToSubscriptions(subs)
            if (gone.length > 0) {
              await supabase.from('push_subscriptions').delete().in('endpoint', gone)
            }
            if (sent > 0) console.log(`[push] video-ready sent to ${sent} device(s)`)
            await writeServerEvent({ name: 'film_ready_push_sent', userId: user.id, path: '/api/compose/status', sessionId: null, metadata: { render_id: renderId, devices: subs.length, sent, gone: gone.length } }) // AVISO-DE-PRONTO-2712
          }
        } catch (pushErr) {
          console.warn('[push] video-ready failed:', pushErr instanceof Error ? pushErr.message : String(pushErr))
        }
        }
        if (!adiarEntrega) {
          await avisarPronto()
          void registrarTempoDaEntrega(false, false) // KINEO-FILME-RAPIDO-1710 · tempo
        } else {
          // KINEO-FILME-RAPIDO-1710 — a resposta sai AGORA com o link do Creatomate. Depois dela, na ordem: cópia para o
          // bucket → troca do link na linha do vídeo (condicional) → medida do arquivo → e-mail + push → evento de tempo.
          // Se a cópia falhar, a linha fica com o link do fornecedor e a fase D do cron de resgate copia depois (como já
          // fazia quando os 25 s estouravam).
          const urlDoCreatomate = state.url
          const concluirEntrega = async () => {
            await copiarParaOBucket()
            const trocou = finalVideoUrl !== urlDoCreatomate
              ? await trocarLinkDoVideo(user.id, renderId, urlDoCreatomate, finalVideoUrl, finalThumbUrl && finalThumbUrl !== state.snapshotUrl ? finalThumbUrl : null)
              : false
            if (registrarMedidaDepois) await registrarMedidaDepois()
            await avisarPronto()
            console.log(`[entrega-na-hora] render=${renderId} copia_ms=${copiaMs ?? '?'} copiou=${finalVideoUrl !== urlDoCreatomate} trocou_link=${trocou}`)
            await registrarTempoDaEntrega(true, trocou) // KINEO-FILME-RAPIDO-1710 · tempo
          }
          if (naBiblioteca3112) {
            await concluirEntrega()
            responseVideoUrl = finalVideoUrl
          }
          const agendou = !naBiblioteca3112 && depoisDaResposta('entrega-na-hora', concluirEntrega)
          linkDoBucketDepois = agendou
          if (!agendou && !naBiblioteca3112) {
            // O contexto sumiu entre a decisão e o agendamento: faz tudo aqui, como antes.
            await copiarParaOBucket()
            if (finalVideoUrl !== urlDoCreatomate) await trocarLinkDoVideo(user.id, renderId, urlDoCreatomate, finalVideoUrl, finalThumbUrl && finalThumbUrl !== state.snapshotUrl ? finalThumbUrl : null)
            medidas2912.copia_adiada = false
            if (copiaMs !== null) medidas2912.copia_ms = copiaMs
            responseVideoUrl = finalVideoUrl
            if (registrarMedidaDepois) await registrarMedidaDepois()
            await avisarPronto()
          }
        }
      }

      if (secondJob && !persistedVideoId) return reconcileSecond(secondJob)
      // PUSH #23 — the public share id is a growth-critical output, not a
      // best-effort RLS read. Reuse the insert result when available and fall
      // back to a service-role lookup scoped to this owner + render.
      const videoId = persistedVideoId ?? await findCompletedVideoId(user.id, renderId)
      if (takeGeneration && !videoId) return NextResponse.json({ phase: 'processing', reconcile: true }, { status: 503 })

      // ═══ KINEO-SHARP-HOUSE-2026-08-20 — ENHANCE AUTOMÁTICO NOS VÍDEOS DA CASA
      // Decisão do fundador (feedback de nitidez do Joyita): todo render
      // cinematográfico das contas da casa passa no Topaz (Proteus, factor 1 =
      // tier $0.02/s ≈ $1.30/filme) SEM ele precisar clicar em ✨HD Enhance.
      // Mesmo submit do /api/enhance, sem débito de créditos (conta da casa) e
      // sem bloquear a resposta do polling. O GET self-heal do /api/enhance já
      // completa o job e troca a URL quando ele abre a Library — zero fluxo
      // novo. Idempotente: só submete se enhance_request_id ainda é null.
      // Cliente NÃO entra aqui: pra ele o Enhance é produto pago (10cr).
      // KINEO-S25-ABRE-2026-10-06 — fundador (06/10): "quero que o Enhance pare de ser automático; se eu quiser, aperto o
      // botão e coloco no vídeo". O Seedance 2.5 sai daqui: o filme fica com as cenas originais e o ✨HD Enhance é o [KINEO-S25-ABRE-2026-10-06]
      // botão manual da Library (POST /api/enhance — por vídeo, qualquer motor, 10 cr; Studio com 2 grátis/mês). [KINEO-S25-ABRE-2026-10-06]
      // Não existe Enhance por cena na estrada s25 (conferido em 06/10): o único automático era este, do filme pronto [KINEO-S25-ABRE-2026-10-06]
      // e só na conta da casa. Os outros motores da casa seguem como estavam (decisão de 20/08, não reaberta). [KINEO-S25-ABRE-2026-10-06]
      try {
        const HOUSE_ENHANCE_EMAILS = new Set(['josephsskaf@gmail.com'])
        // CASA-SEM-POLIMENTO-0101 — desligado: o filme da casa sai igual ao do cliente. O botão Enhance da Library continua.
        const POLIR_A_CASA_0101: boolean = false
        if (
          POLIR_A_CASA_0101 &&
          isCinematicQuality &&
          quality !== 'cinematic_s25' && // KINEO-S25-ABRE-2026-10-06 — sem Enhance automático no 2.5
          videoId &&
          user.email &&
          HOUSE_ENHANCE_EMAILS.has(user.email.toLowerCase())
        ) {
          const adminUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
          const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
          const falKey = process.env.FAL_KEY ?? process.env.FAL_API_KEY
          if (adminUrl && secret && falKey) {
            const houseAdmin = createAdminClient(adminUrl, secret, {
              auth: { autoRefreshToken: false, persistSession: false },
            })
            const { data: vrow } = await houseAdmin
              .from('videos')
              .select('enhance_request_id, video_url')
              .eq('id', videoId)
              .maybeSingle()
            if (vrow && !vrow.enhance_request_id && vrow.video_url) {
              const { fal } = await import('@fal-ai/client')
              fal.config({ credentials: falKey })
              const { request_id } = await fal.queue.submit('fal-ai/topaz/upscale/video', {
                input: {
                  video_url: vrow.video_url,
                  model: 'Proteus',
                  upscale_factor: 1, // 1 = nitidez sem mudar resolução (tier barato); 2 quadruplica o custo
                  compression: 0.6,
                  recover_detail: 0.6,
                  grain: 0.02,
                  H264_output: true,
                },
              })
              await houseAdmin.from('videos').update({ enhance_request_id: request_id }).eq('id', videoId)
              console.log(`[house-enhance] video=${videoId} auto-submitted req=${request_id}`)
            }
          }
        }
      } catch (e) {
        // best-effort: nunca derruba a resposta do render pronto
        console.warn('[house-enhance] failed:', e instanceof Error ? e.message : String(e))
      }

      return NextResponse.json({
        ...(velocidade2912.medida ? { espera2912: { ...medidas2912, resposta_ms: Date.now() - inicioDaConsulta } } : {}),
        phase: 'done',
        engine_used: deliveredEngine,
        quality_mode: quality,
        engine_label: engineLabelFor(quality, deliveredEngine),
        ...(kling4TrialFallbackPorFalaLonga(prepaidCinematicClaim?.response) ? { engine_note:'narration_over_15s' }
          : kling4TrialFalaEncurtada(prepaidCinematicClaim?.response) ? { engine_note:'narration_shortened' } : {}),
        final_video_url: responseVideoUrl,
        ...(linkDoBucketDepois ? { asset_pending: true } : {}), // KINEO-FILME-RAPIDO-1710 — a tela troca pelo link do bucket (?asset=1)
        video_id: videoId,
        progress: 100,
        creditsDeducted: free15GateFailure ? false : creditsDeducted,
        creditsRemaining,
        ...(free15GateFailure ? { free15_gate_failed: true, quality_review_reason: free15GateFailure.reason, creditsRefunded: free15GateFailure.creditsRefunded } : {}),
        ...(free15GateFailure?.identityUnresolved ? { delivery_mark: 'identity_unresolved', celebrate: false } : {}), // KINEO-ELENCO-TRAVA-0311 — o filme em que o personagem troca não é "perfeito": a marca vai na resposta (a tela ainda não a lê — sem redesenho nesta leva)
      })
    }

    if (state.status === 'failed' || state.status === 'cancelled') {
      // AUTO-REFUND (TAAFT feedback) — if anything was debited for this render
      // (credit_debits ledger row), give it back. Idempotent + race-safe: the
      // refund_render_credits RPC only claims rows WHERE refunded_at IS NULL,
      // so repeated polls of a failed render can never refund twice. On this
      // pipeline the debit normally only happens on SUCCESS, so this is a
      // safety net for debit-then-fail edge cases (timeouts, races).
      const composeHoldReleased = await settleComposeCreditHoldForRender({
        userId: user.id,
        renderId,
        reason: 'provider_failed',
      })
      if (!composeHoldReleased) {
        return NextResponse.json(
          { phase: 'processing', reconcile: true, error: 'Finalizing the failed render safely. Please retry.', progress: 0 },
          { status: 503 },
        )
      }
      if (isFreeFastIntent) {
        const freeClaimReleased = await releaseFailedFreeFastClaim({ userId: user.id, renderId })
        if (!freeClaimReleased) {
          return NextResponse.json(
            { phase: 'processing', reconcile: true, error: 'Restoring your free preview slot. Please retry.', progress: 0 },
            { status: 503 },
          )
        }
      }
      if (quality === 'avatar' || quality === 'presenter') {
        const avatarHoldReleased = await settleAvatarCreditHoldForRender({
          userId: user.id,
          renderId,
          reason: prepaidAvatarClaim ? 'compose_failed_after_asset_delivered' : 'provider_failed',
        })
        if (!avatarHoldReleased) {
          console.warn(`[avatar-hold] failed compose could not release hold for render=${renderId}`)
          return NextResponse.json(
            { phase: 'processing', reconcile: true, error: 'Finalizing the failed avatar safely. Please retry.', progress: 0 },
            { status: 503 },
          )
        }
      }
      // ── KINEO-CREDIT-STUCK-2026-08-08 — O ESTORNO SAI DO VARREDOR ─────────
      //
      // O QUE ESTAVA AQUI, E POR QUE ERA UM BURACO:
      //   const prepaidProviderAsset = prepaidCinematicClaim !== null || ...
      //   const creditsRefunded = prepaidProviderAsset ? 0 : await refund(...)
      // com a justificativa de que "os clipes do fal já foram entregues ao dono
      // autenticado, então uma falha do Creatomate não pode estorná-los" e a tela
      // dizia "Your AI scenes remain paid and protected; no second AI-scene
      // charge is needed to reassemble them."
      //
      // A PROMESSA ERA VAZIA. Não existe caminho de "remontar sem cobrar de novo":
      //   · o compose claim (`compose_submission_claim`) já está em `status:'done'`
      //     amarrado a ESTE render_id (app/api/compose/route.ts
      //     completeGenerationClaim) — uma nova chamada a /api/compose com o mesmo
      //     generationId cai em `responseForClaimRow` → replay do MESMO render id
      //     morto. Não há segunda composição possível.
      //   · um generationId NOVO nasce com um birth claim NOVO → submissão nova ao
      //     fal → cobrança nova.
      // Resultado real: sem vídeo E sem crédito. Num trial de 40 créditos, um
      // Seedance de 20 é METADE da experiência que a empresa comprou.
      //
      // E O SISTEMA JÁ SE CONTRADIZIA: sweepAbandonedCinematicDebits()
      // (lib/credits/refund.ts, KINEO-CREDIT-INTEGRITY-2026-08-05) faz EXATAMENTE
      // este estorno — mesma chave, mesmo release — quando não encontra linha em
      // `videos` para o render de compose. Ou seja, o dinheiro voltava de qualquer
      // jeito; só voltava até 24h depois (cron diário), depois de a pessoa já ter
      // pedido reembolso ou ido embora. Aqui só antecipamos o que já era a decisão
      // da casa, no instante em que a falha é conhecida.
      //
      // ORDEM OBRIGATÓRIA — dinheiro primeiro, estado depois:
      //   1) refundRenderCredits(<chave do débito>)  ← idempotente por UPDATE
      //      condicional (WHERE refunded_at IS NULL) no RPC refund_render_credits;
      //      passa por recordReverseTrialRefundForRender, então o teto do trial
      //      volta e o trial ressuscita quando foi o teto que o matou.
      //   2) releaseCinematicClaim(...'provider_failed_refunded')  ← só é ACEITO
      //      pelo claim quando a referência bate; e o próprio claim.ts documenta
      //      que o release de um claim `settled` exige que o débito já tenha sido
      //      estornado. Invertendo a ordem, a tela prometeria estorno sem estorno.
      // Se (1) falhar, nada muda de estado e o cron (agora de hora em hora, não
      // 1×/dia) devolve o dinheiro como sempre devolveu. Se só (2) falhar, o
      // dinheiro JÁ voltou — ver a nota no `console.error` do release.
      //
      // AVATAR/PRESENTER FICAM COMO ESTAVAM, DE PROPÓSITO: são inalcançáveis no
      // trial (110/70 créditos contra teto de 40), tiveram 3 renders em 30 dias, e
      // o ativo do VEED é entregue e reaproveitável por outro caminho. Mexer neles
      // horas antes do lançamento é risco sem cliente do outro lado.
      let creditsRefunded = 0
      let cinematicRefundNote = ''
      if (prepaidCinematicClaim) {
        const billingReference = prepaidCinematicClaim.resolutionReference
        if (prepaidCinematicClaim.status === 'released') {
          // O cron (ou um poll anterior) já devolveu. Dizer "protegido e pago"
          // aqui seria mentir sobre crédito que a pessoa JÁ tem de volta.
          creditsRefunded = prepaidCinematicClaim.response?.take2_0201 === true ? 0 : prepaidCinematicClaim.creditCost
        } else if (billingReference.startsWith('cinematic-')) {
          const secondFree = prepaidCinematicClaim.creditCost === 0 && prepaidCinematicClaim.engine === 'second-free-0201'
          const remake = prepaidCinematicClaim.response?.take2_0201 === true
          if (!remake && !secondFree) creditsRefunded = await refundRenderCredits(billingReference)
          if ((remake || secondFree || creditsRefunded > 0) && cinematicAdmin && cinematicSecret) {
            const released = await releaseCinematicClaim({
              db: cinematicAdmin,
              secret: cinematicSecret,
              userId: user.id,
              generationId: prepaidCinematicClaim.generationId,
              reason: 'provider_failed_refunded',
              reference: billingReference,
            })
            if (!released.ok) {
              // Uma segunda tentativa: o update é condicionado à assinatura
              // anterior (updateClaim), então um conflito concorrente (outro
              // poll da mesma aba) se resolve na releitura.
              const retry = await releaseCinematicClaim({
                db: cinematicAdmin,
                secret: cinematicSecret,
                userId: user.id,
                generationId: prepaidCinematicClaim.generationId,
                reason: 'provider_failed_refunded',
                reference: billingReference,
              })
              if (!retry.ok) {
                // ⚠️ ACHADO DA 2ª REVISÃO ADVERSARIAL — não escrever aqui que
                // "o cron reconcilia". ELE NÃO RECONCILIA: em
                // sweepAbandonedCinematicDebits() o release só roda depois de um
                // `refundRenderCredits` com amount > 0, e o débito já está
                // estornado, então a varredura devolve 0 e faz `continue`.
                // O estado residual é um claim `settled` cujo débito já voltou.
                // CONSEQUÊNCIA REAL: nenhuma para o cliente — o dinheiro está na
                // conta dele, e o claim é preso a ESTE generationId, que morreu
                // com este render; uma geração nova nasce com claim novo. Fica
                // registrado como dívida técnica, não como risco de cobrança.
                console.error(
                  `[compose/status] estorno OK mas release do claim cinematografico falhou gen=${prepaidCinematicClaim.generationId}: ${retry.error}` +
                  ' — o credito JA voltou ao usuario; o claim fica settled (residuo inofensivo, ver comentario)',
                )
              }
            }
            // Auditoria — MESMO shape do evento que o cron já escreve
            // (`credits_refunded`), para que uma consulta única enxergue os
            // estornos ao vivo e os do varredor. Nunca fatal: o dinheiro já
            // voltou, e uma falha de log não pode virar erro na tela.
            // supabase-js NÃO lança em erro de banco (devolve `{ error }`), daí
            // o try/catch E a checagem do retorno.
            if (!remake && !secondFree) try {
              const { error: auditError } = await cinematicAdmin.from('events').insert({
                user_id: user.id,
                name: 'credits_refunded',
                path: '/api/compose/status',
                session_id: prepaidCinematicClaim.generationId,
                metadata: {
                  render_id: billingReference,
                  compose_render_id: renderId,
                  amount: creditsRefunded,
                  reason: 'compose_failed_after_provider_assets',
                  quality: prepaidCinematicClaim.quality,
                  engine: prepaidCinematicClaim.engine,
                  refunded_at: new Date().toISOString(),
                },
              })
              if (auditError) {
                console.error(`[compose/status] auditoria do estorno falhou (nao fatal): ${auditError.message}`)
              }
            } catch (auditErr) {
              console.error('[compose/status] auditoria do estorno lancou (nao fatal):', auditErr instanceof Error ? auditErr.message : String(auditErr))
            }
          }
        }
        cinematicRefundNote = creditsRefunded > 0
          ? ` Your ${creditsRefunded} credits were automatically refunded.`
          : ' You were not charged for this video.'
      } else if (!prepaidAvatarClaim) {
        creditsRefunded = await refundRenderCredits(renderId)
      }
      return NextResponse.json({
        phase: 'failed',
        // KINEO-FAILURE-REASON-2026-07-30 — the ONLY branch where the render
        // provider genuinely reported failure. Everything else that reaches the
        // client as `phase:'failed'` is ours.
        failure_reason: barradoPorNudez ? 'content_safety_blocked' : shortDelivery ? 'cinematic_timeline_too_short' : state.status === 'cancelled' ? 'provider_render_cancelled' : 'provider_render_failed',
        error:
          (state.error ?? 'Render failed.') +
          (prepaidCinematicClaim
            ? cinematicRefundNote
            : prepaidAvatarClaim
            ? ' Your completed avatar remains paid and protected; no second avatar charge is needed to reassemble it.'
            : creditsRefunded > 0
            ? ` Your ${creditsRefunded} credits were automatically refunded.`
            : ' You were not charged for this video.'),
        creditsRefunded,
        progress: 0,
      })
    }

    return NextResponse.json({
      phase: 'composing',
      progress: state.progress,
    })
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error)
    console.error('[compose/status] unexpected error:', msg)
    return NextResponse.json(
      { error: 'Status lookup failed. Please retry.' },
      { status: 500 }
    )
  }
}
