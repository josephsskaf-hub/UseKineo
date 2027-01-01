// Run this in Supabase SQL editor if `video_credits` doesn't exist:
// ALTER TABLE profiles ADD COLUMN IF NOT EXISTS video_credits integer DEFAULT 2;

import { hd1080Aberto2412 } from '@/lib/create/hd1080Filme2412' // KINEO-HD1080-2412
import { isPayingPlan } from '@/app/api/admin/_shared/mrr'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { bichoFalaLigado2412 } from '@/lib/cinematic/bichoFala2412' // KINEO-BICHO-FALA-2412
import { NextResponse } from 'next/server'
import { retryOwnReadOnSkew } from '@/lib/jwtSkewFallback'
import { CREDITS_READ_FAILED_FIELD } from '@/lib/creditsReadFailure'
import { createClient } from '@/lib/supabase/server'
import { OFFER_290_ENABLED } from '@/lib/flags'
// KINEO-REVERSE-TRIAL-P1-2026-08-06 — reverse trial surface para a UI do
// generate (cadeado Studio). Flag OFF => bloco nunca executa, resposta identica.
import { REVERSE_TRIAL_ENABLED, isTrialActive, trialUiState, type TrialUiState } from '@/lib/reverseTrial'
// KINEO-E4-SAIDA-B-2026-09-29 — recarga semanal da cota nova (1 Seedance 1.5 de 15 s/semana, só país rico).
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { secondEnabled } from '@/lib/growth/segundoFilme0101'
import { grantFreeWeeklyFilm } from '@/lib/freeWeeklyFilmGrant'
import { filmeGratisPermitido, paisDoRequest } from '@/lib/freeFilmPolicy'
import { writeServerEvent } from '@/lib/serverEvents'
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
export const dynamic = 'force-dynamic'

// KINEO-ZERO-SIGNUP-2026-07-09 — new signups start at 0 credits (InVideo
// model): Fast renders are free to generate/watch (watermarked) and the money
// moment is the $4.90 download unlock. Was 2 (Push #299). The DB trigger
// handle_new_user + the profiles.video_credits column default were updated to
// 0 in the same change — this constant is only the missing-column fallback.
const DEFAULT_CREDITS = 0

export async function GET(req: Request) {
  try {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // KINEO-ADMIN-GEO-2026-07-06 — record where this user connects from (IP +
    // country) so the admin Users page can show it. Fire-and-forget; never blocks
    // or fails the credits response. Vercel provides these headers per request.
    try {
      const ip = (req.headers.get('x-forwarded-for')?.split(',')[0] ?? req.headers.get('x-real-ip') ?? '').trim() || null
      const country = req.headers.get('x-vercel-ip-country') || null
      if (ip || country) {
        void supabase.from('profiles').update({ last_ip: ip, last_country: country }).eq('id', user.id)
      }
    } catch { /* non-blocking */ }

    // ═══ KINEO-E4-SAIDA-B-2026-09-29 — COTA SEMANAL NOVA: recarga ANTES da leitura do saldo, para a tela já mostrar os
    // créditos do filme da semana (e o botão do Seedance 15 s não abrir a parede de saldo). Só conta grátis de país
    // da lista, sem acumular, no máximo 1×/7 dias, compare-and-set no saldo e evento — régua em lib/freeWeeklyFilm.ts,
    // escrita em lib/freeWeeklyFilmGrant.ts. Qualquer falha aqui é silenciosa: o saldo sai como estava.
    try {
      const svcUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const svcKey = process.env.SUPABASE_SERVICE_ROLE_KEY
      if (svcUrl && svcKey) {
        const svc = createServiceClient(svcUrl, svcKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, { ...init, cache: 'no-store' }) },
        })
        await grantFreeWeeklyFilm(svc, writeServerEvent, { userId: user.id, country: paisDoRequest(req.headers) })
      }
    } catch { /* a recarga nunca derruba o saldo */ }

    let { data, error } = await supabase
      .from('profiles')
      .select('video_credits, plan')
      .eq('id', user.id)
      .single()
    // KINEO-JWT-SKEW-2026-08-28 — sem isto, o skew de relógio do Supabase
    // (PGRST303) transformava esta rota em 500 e o topo da tela em "0 credits"
    // para TODO usuário logado com token fresco. Ver lib/jwtSkewFallback.ts.
    if (error) {
      const rescued = await retryOwnReadOnSkew(error, 'credits', (admin) =>
        admin.from('profiles').select('video_credits, plan').eq('id', user.id).single(),
      )
      if (rescued) { data = rescued as typeof data; error = null }
    }

    // feature/ai-avatar CP2 — avatar_credits queried SEPARATELY and best-effort,
    // so the main balance never breaks if this code reaches an environment
    // where the avatar_credits migration hasn't run yet (deploy-order safety).
    let avatarCredits = 0
    let avatarFaceUrl: string | null = null
    // KINEO-WM-CHECKOUT-2026-07-07 — surface has_paid so the generator can hide the
    // "remove watermark" post-render CTA for pack/plan buyers (they stay on the
    // 'free' plan but get clean Fast output). Read best-effort alongside the avatar
    // add-on so a missing column on a stale env never breaks the balance response.
    let hasPaid = false
    // Auto-start and other entitlement-sensitive clients may only trust the
    // paid/free verdict when this secondary query completed successfully.
    // A transient/RLS/schema failure must never turn a pack buyer into "free".
    let entitlementsResolved = false
    // KINEO-OFFER290-2026-07-07 — surface offer290_used so the first-purchase
    // banner can enforce its 1-per-account gate on the client. Best-effort:
    // defaults false if the column isn't deployed yet.
    let offer290Used = false
    {
      const { data: avData, error: avErr } = await supabase
        .from('profiles')
        .select('avatar_credits, avatar_face_url, has_paid, offer290_used')
        .eq('id', user.id)
        .single()
      if (avErr) {
        // Fix 1 (12/06) — distinguish "migration not deployed yet" (undefined
        // column/table → safe to default to 0) from a REAL transient error.
        // The old catch-all silently told paying users they had 0 avatar
        // credits on any DB/RLS blip. A real error now returns 503 so the
        // client retries instead of rendering a false zero balance.
        // BUGFIX 05/07 (KINEO-CREDITS-503) — a blip on the SECONDARY avatar_credits
        // balance must NEVER 503 the whole endpoint. Returning no `credits` made the
        // generator show a false "out of credits" to users with a real video_credits
        // balance (the modal-with-504-credits bug). Degrade gracefully: keep the main
        // balance, default the avatar add-on to 0.
        console.error('[credits] avatar_credits fetch failed (degrading avatar to 0):', avErr.message)
      } else {
        entitlementsResolved = true
        avatarCredits = (avData as { avatar_credits?: number } | null)?.avatar_credits ?? 0
        // Face-app wave 1 — saved face for the "Use my saved face" one-click flow.
        const face = (avData as { avatar_face_url?: string | null } | null)?.avatar_face_url
        avatarFaceUrl = typeof face === 'string' && face ? face : null
        // KINEO-WM-CHECKOUT-2026-07-07 — paid flag (pack or plan). Defaults false.
        hasPaid = (avData as { has_paid?: boolean } | null)?.has_paid === true
        // KINEO-OFFER290-2026-07-07 — one-time offer already claimed?
        offer290Used = (avData as { offer290_used?: boolean } | null)?.offer290_used === true
      }
    }

    // KINEO-OFFER290-2026-07-07 — timestamp of the user's FIRST video (min
    // created_at). The first-purchase banner shows a 24h countdown from this
    // moment. Only computed when the offer flag is ON (avoids an extra query
    // otherwise). Best-effort — a failure just leaves first_video_at null and
    // the banner hides.
    let firstVideoAt: string | null = null
    if (OFFER_290_ENABLED) {
      const { data: firstVid } = await supabase
        .from('videos')
        .select('created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle()
      firstVideoAt = (firstVid as { created_at?: string } | null)?.created_at ?? null
    }

    // ═══ KINEO-PRIMEIRO-FILME-GRATIS-2026-09-04 (sprint-assinaturas #13) ═════
    // QUANTOS FILMES ESTA CONTA JA RECEBEU DE VERDADE. Campo novo, e nao um
    // reuso de `firstVideoAt`, por dois motivos que o banco prova:
    //   (a) `firstVideoAt` so e calculado com OFFER_290_ENABLED ligado — com a
    //       flag OFF ele e sempre null, e "null" ali significa "nao perguntei",
    //       nunca "nao tem filme". Decidir uma oferta em cima disso ofereceria
    //       o primeiro filme a quem ja fez trinta.
    //   (b) `firstVideoAt` conta QUALQUER linha em `videos`, inclusive render
    //       que falhou. Quem tentou e quebrou apareceria como quem recebeu.
    // Aqui e `status='completed'` e nada mais: filme ENTREGUE, a mesma
    // definicao que o placar da sprint usa.
    //
    // FAIL-HIDDEN, NUNCA FAIL-BROKEN: erro de leitura deixa `null`, e o cliente
    // trata `null` como "nao sei" e NAO mostra a oferta. Uma oferta gratuita
    // exibida por engano para quem ja e cliente e pior do que oferta nenhuma.
    let filmsDelivered: number | null = null
    try {
      const { count, error: filmsErr } = await supabase
        .from('videos')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('status', 'completed')
      if (!filmsErr && typeof count === 'number') filmsDelivered = count
    } catch { /* fail-hidden: segue null */ }

    // KINEO-REVERSE-TRIAL-P1-2026-08-06 — estado do reverse trial para a UI.
    // SO roda com a flag ON (OFF = zero query extra, resposta byte-identica).
    // Leitura separada e best-effort: um env sem as colunas trial_* nunca
    // derruba a resposta principal de creditos.
    // KINEO-TRIAL-PAYWALL-2026-08-06 (fase 2, itens 2b e 3) - o estado do trial
    // vai INTEIRO para o cliente, calculado por trialUiState() no servidor.
    // O buraco que isto fecha: ate agora `trialEndsAt` so viajava quando o
    // trial estava ATIVO, entao a interface nao conseguia distinguir "nunca teve
    // trial" de "o trial acabou" - e sem essa distincao nao existe modal de
    // downgrade nem paywall contextual, porque os dois falam justamente com quem
    // JA PERDEU o acesso. `trial_credits_granted` entra na leitura pelo mesmo
    // motivo: a copy diz quantos creditos a pessoa usou, e esse numero mora na
    // LINHA (um trial antigo pode ter recebido um teto diferente do de hoje).
    let trialActive = false
    let trialEndsAt: string | null = null
    let trial: TrialUiState = trialUiState(null)
    if (REVERSE_TRIAL_ENABLED) {
      try {
        const { data: trialData, error: trialErr } = await supabase
          .from('profiles')
          .select('trial_status, trial_ends_at, trial_credits_used, trial_credits_granted, plan, has_paid')
          .eq('id', user.id)
          .single()
        if (!trialErr && trialData) {
          trialActive = isTrialActive(trialData)
          trialEndsAt = trialActive && typeof trialData.trial_ends_at === 'string' ? trialData.trial_ends_at : null
          trial = trialUiState(trialData)
        }
      } catch { /* best-effort - trial fica no estado vazio */ }
    }

    if (error) {
      // Column may not exist yet — return default safely
      if (error.code === '42703' || error.message?.includes('video_credits')) {
        return NextResponse.json({ credits: DEFAULT_CREDITS, migrationNeeded: true })
      }
      // No row found (new user before profiles row exists) — 0 credits until paid.
      if (error.code === 'PGRST116') {
        return NextResponse.json({
          credits: 0,
          entitlementsResolved: true,
          hasPaid: false,
          plan: 'free',
          isStarter: false,
          isCreator: false,
          isStudio: false,
          // KINEO-TRIAL-ENTITLEMENT-TIER-2026-08-07 — mesma FORMA do payload
          // principal. Perfil inexistente não tem trial nem plano: 'free'.
          entitlementTier: 'free' as const,
          // KINEO-CONVERSAO-P0-P1-0612 — sem `trialActive: false`, `readConfirmedFreeOfferAccount`
          // devolve null e silencia a oferta pós-download em conta recém-criada sem linha em profiles.
          trialActive: false,
          trialEndsAt: null,
          // Perfil ainda nao existe: nao ha trial nenhum. A forma do payload
          // continua a mesma para o cliente nunca precisar de um caminho especial.
          trial: trialUiState(null),
        })
      }
      // Don't fall back to DEFAULT_CREDITS on an unknown error — that would hide a
      // real DB failure and let users start a generation they can't actually pay for.
      console.error('[credits GET] db error:', error.code, error.message)
      // KINEO-TELA-QUE-NAO-MENTE-2026-09-08 (M10) — a marca explicita. O 500
      // sozinho nao bastava: as tres superficies que leem esta rota faziam
      // `res.json()` e caiam em `typeof data.credits === 'number' ? ... : 0`,
      // transformando a falha de leitura em "0 credits" na tela. Racional
      // inteiro em lib/creditsReadFailure.ts.
      return NextResponse.json(
        { error: 'Could not load your credit balance. Please retry.', [CREDITS_READ_FAILED_FIELD]: true },
        { status: 500 }
      )
    }

    const credits = data?.video_credits ?? DEFAULT_CREDITS
    // Keep the retired flag true for compatibility with older cached clients:
    // premium AI no longer has a free trial, so they must never unlock it.
    // #404 — surface the plan + per-engine flags so the generator can show the
    // right engine card unlocked: Starter→Fast, Creator→Seedance, Studio→Kling.
    const planVal = (data?.plan ?? 'free') as string
    const secondFilm = secondEnabled(contaDaCasaExata(user.email)) && planVal === 'free' && entitlementsResolved && !hasPaid
    const deviceFilm = secondFilm && filmsDelivered === 0 && filmeGratisPermitido(paisDoRequest(req.headers))
      ? await import('@/lib/kling4GratisTravaServer').then(({ deviceFilmSignal }) =>
          deviceFilmSignal(createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!), user.id, user.email)
        ).catch(() => undefined) : undefined
    const isStarter = planVal === 'starter' || planVal === 'starter_trial'
    const isCreator = planVal === 'basic' || planVal === 'basic_trial'
    const isStudio = planVal === 'pro' || planVal === 'pro_trial' || planVal === 'business' // KINEO-BUSINESS-84-2026-10-09: Business abre o que o Studio abre
    return NextResponse.json({
      credits,
      // feature/ai-avatar CP2 — separate premium add-on balance.
      avatarCredits,
      // Face-app wave 1 — last approved face photo (avatar library).
      avatarFaceUrl,
      freeAiUsed: true,
      // KINEO-WM-CHECKOUT-2026-07-07 — true once the user has paid (pack or plan);
      // drives hiding the post-render "remove watermark" upsell.
      hasPaid,
      entitlementsResolved,
      // KINEO-OFFER290-2026-07-07 — first-purchase urgency offer inputs. The
      // <Offer290Banner/> uses offer290Enabled + firstVideoAt + hasPaid +
      // offer290Used to decide whether to show (and to run the 24h countdown).
      offer290Enabled: OFFER_290_ENABLED,
      offer290Used,
      firstVideoAt,
      // KINEO-PRIMEIRO-FILME-GRATIS-2026-09-04 — filmes ENTREGUES (status
      // completed). `null` = leitura falhou; o cliente esconde a oferta.
      filmsDelivered,
      secondFilm, deviceFilm,
      // KINEO-REVERSE-TRIAL-P1-2026-08-06 — cadeado Studio na UI do generate.
      trialActive,
      trialEndsAt,
      // KINEO-TRIAL-PAYWALL-2026-08-06 - estado completo do trial (fase, prazo,
      // creditos concedidos/usados, teto e a UNICA autorizacao para o modal de
      // downgrade aparecer). Com a flag OFF isto e sempre a forma vazia.
      trial,
      plan: planVal,
      isStarter,
      isCreator,
      isStudio,
      // KINEO-TRIAL-ENTITLEMENT-TIER-2026-08-07 — A VERDADE SOBRE OS DIREITOS,
      // separada do PLANO COMERCIAL. isStarter/isCreator/isStudio são derivados
      // de `plan`, e o reverse trial DE PROPÓSITO não escreve `plan` (escrever
      // contaminaria MRR, coortes de e-mail e o webhook da Stripe — decisão em
      // docs/AUDITORIA-SUPERFICIES-TRIAL-2026-08-07.md). Consequência medida em
      // produção 07/08: uma conta com 40 créditos e direitos de Creator recebia
      // isCreator:false, e o generate a tratava como plano grátis.
      //
      // `entitlementTier` responde "o que esta conta PODE usar agora", enquanto
      // `plan`/`isCreator` continuam respondendo "o que esta conta COMPROU". Os
      // dois têm que existir: quem fatura, faz e-mail de coorte ou conta MRR
      // precisa do segundo; quem decide interface precisa do primeiro.
      //
      // ⚠️ NÃO alargue isCreator para o trial em vez disto. `isCreator` também
      // alimenta `anyPaid` no GenerateClient, que destrava Kling/Veo/Hollywood —
      // motores que o servidor recusa para trial com 402 (invariante 2 de
      // lib/reverseTrial.ts). Trocar etiqueta errada por promessa falsa é pior.
      //
      // Com a flag OFF `trialActive` é sempre false, então este campo é função
      // pura de `plan` e nenhum ramo novo do cliente pode disparar.
      entitlementTier: isStudio
        ? 'studio'
        : isCreator
          ? 'creator'
          : isStarter
            ? 'starter'
            : trialActive
              ? 'creator'
              : 'free',
      ...(bichoFalaLigado2412(user.email) ? { cartoonTalk: true } : {}), // KINEO-BICHO-FALA-2412 — só a conta com a chave recebe o campo
      ...(hd1080Aberto2412({ pagante: isPayingPlan(planVal), casa: contaDaCasaExata(user.email) }) ? { hd1080: true } : {}), // KINEO-HD1080-2412
    })
  } catch (err) {
    console.error('[credits GET] unexpected:', err)
    // KINEO-TELA-QUE-NAO-MENTE-2026-09-08 (M10) — este ramo mandava
    // `credits: 0` JUNTO com o erro. Qualquer cliente que lesse o corpo antes
    // de olhar o status via um saldo zerado inventado por um catch. Nao sai
    // mais numero nenhum de onde o numero nao foi lido.
    return NextResponse.json(
      { error: 'Failed to load credits', [CREDITS_READ_FAILED_FIELD]: true },
      { status: 500 },
    )
  }
}
