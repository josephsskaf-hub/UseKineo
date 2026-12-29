'use client'

// Push #063 — Checkout success page.
// Push #123 — auto-redirect to /generate after the confirmation window.

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { trackEvent } from '@/lib/analytics'
import { getViralNowTopics, type ViralTopic } from '@/lib/viralTopics'
import { armFirstWinHandshake } from '@/lib/firstWinHandshake'
// KINEO-SEM-AUTOSTART-POS-PAGAMENTO-2026-09-18 — ver lib/growth/checkoutSuccessFirstFilm.ts.
import { CHECKOUT_SUCCESS_TOPIC_CARDS_ENABLED, checkoutSuccessFirstFilmCopy, CHECKOUT_SUCCESS_FIRST_FILM_VERSION } from '@/lib/growth/checkoutSuccessFirstFilm'
import { observeCheckoutPurchase } from '@/lib/growth/observeCheckoutPurchase'
import { VERIFIED_CHECKOUT_VERSION } from '@/lib/growth/verifiedCheckoutPurchase'
import type { CheckoutPixelTargets } from '@/lib/growth/checkoutPurchasePixels'
import {
  AUTOPILOT_CHECKOUT_SUCCESS_VERSION,
  isAutopilotEntitlementReady,
  readCheckoutSuccessFlow,
  readyCheckoutSuccessDestination,
  type CheckoutSuccessFlow,
} from '@/lib/growth/checkoutSuccessFlow'
import {
  SELF_SERVE_CHECKOUT_SUCCESS_VERSION,
  isSelfServeEntitlementReady,
  selfServeEntitlementState,
} from '@/lib/growth/checkoutSuccessEntitlement'
import { CARD_ENTRY_DRAFT_KEY, checkoutFilmDraftSummary } from '@/lib/growth/cardEntryResumeDraft'
import { useAccountActor } from '@/components/AccountActorContext'
import { readCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { purchasedEditorHref } from '@/lib/create/editorAttemptClient'
import { editorParam } from '@/lib/create/editorAttempt'
// KINEO-PAREDE-V1-2026-09-23 — quem pagou na parede volta para o PRÓPRIO
// roteiro, sem disparo automático (regra 18-19/09). Ver lib/growth/wallV1.ts.
import { useEpisodeReturn } from '@/components/studio/useEpisodeReturn'
import { EPISODE_REVIEW_1212 } from '@/lib/growth/episodeReview1212'
import { attemptParam } from '@/lib/growth/episodeAttempt1212'
import { episodePaymentParent, episodeStudioHref } from '@/lib/offers/episodePaymentReturn'
import { WALL_V1_VERSION, checkoutSuccessResumeHref } from '@/lib/growth/wallV1'
// KINEO-VERSAO-60S-2026-10-13 — quem comprou pela "versão de 60 s deste filme" volta ao Studio com o mesmo texto, Seedance,
// 60 s e "Let AI structure" — SEM disparo (o Studio só preenche). O bilhete vive na sessionStorage; ver lib/growth/filmReady60s.ts.
import { FILM60_HANDOFF_KEY, film60StudioHref, readFilm60Handoff } from '@/lib/growth/filmReady60sHandoff'
// KINEO-SUCESSO-STUDIO-ADS-2026-09-27 — quem acabou de ASSINAR fica sabendo que o Studio Ads já está no plano.
// Fato medido (27/09): 0 dos 10 assinantes pagos tocou /ads em 30 dias, e ninguém contava isso a quem acabou de pagar.
// "Included" é fato de lib/ads/access.ts: adsAccessReason({ plan }) === 'subscriber' para todo plano em
// ADS_SUBSCRIBER_PLANS (trial e pack avulso ficam de fora — dão 'none'). O custo vem de lib/ads/offer.ts
// (KINEO1_35S_CREDITS, o mesmo que /api/ads/render cobra via creditCostForDuration('fast', true, 35)) e o "35"
// do modelo mais curto de lib/ads/models.ts. Os três módulos são puros (sem servidor): entram no bundle do cliente.
import { ADS_SUBSCRIBER_PLANS } from '@/lib/ads/accessPublic'
import { ADS_MODELS } from '@/lib/ads/models'
import { KINEO1_35S_CREDITS, adsPassLive } from '@/lib/ads/offer'
import { ADS_VISIVEL } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-ADS-3011

// KINEO-FIRST-WIN-2026-08-02 — the 5th buyer ever (01/08) paid straight from
// TAAFT, was auto-redirected here into an EMPTY /generate, wandered between
// generate/pricing/autopilot for 20 minutes and left without ever generating a
// video. This page was a dead end for a buyer with no prompt in hand. Fix: the
// moment someone pays, hand them their first win — 3 trending topics, one
// click, video starts by itself via the existing create_intent=fast autostart
// rail. Topics come from the deterministic in-bundle pool (no fetch, no
// failure mode — the "demo never dies" principle applied at birth).

// KINEO-SUCESSO-STUDIO-ADS-2026-09-27 — nada digitado: o "35" nasce do modelo mais curto (ADS_MODELS), o custo de
// KINEO1_35S_CREDITS. O href leva utm triplo (o clique chega em /ads/new sem cookie de origem) com a campanha do dia.
const CHECKOUT_SUCCESS_ADS_VERSION = 'checkout_success_studio_ads_v1'
// REVISÃO 29/09 (KINEO-ADS-V2-VIRADA-2026-09-29): este bloco vende o anúncio CLÁSSICO (narrado, com legenda, KINEO1_35S_CREDITS
// por 35 s); desde a virada /ads/new sem ?classic=1 cai no v2 (34/41/51 por 15 s, sem legenda). classic=1 cumpre a promessa.
const CHECKOUT_SUCCESS_ADS_HREF = '/ads/new?utm_source=checkout_success&utm_medium=studio_ads&utm_campaign=sprint0927&classic=1'
const ADS_SHORTEST_SECONDS = Math.min(...ADS_MODELS.map((m) => m.seconds))
// KINEO-SUCESSO-TEMPO-ADS-2026-09-27 — segundos que o relógio ganha, UMA vez, quando o bloco do Studio Ads aparece.
const CHECKOUT_SUCCESS_ADS_EXTRA_SECONDS = 15

export default function CheckoutSuccessPage() {
  const router = useRouter()
  const actor = useAccountActor()
  const returningToCartoon = useRef(false)
  const [episodeAttempt, setEpisodeAttempt] = useState(false)
  const [countdown, setCountdown] = useState(15)
  const [topics, setTopics] = useState<ViralTopic[]>([])
  const [flow, setFlow] = useState<CheckoutSuccessFlow | null>(null)
  const [accountPlan, setAccountPlan] = useState<string | null>(null)
  const [accountHasPaid, setAccountHasPaid] = useState<boolean | null>(null)
  const [entitlementsResolved, setEntitlementsResolved] = useState<boolean | null>(null)
  const autopilotReadyEventSent = useRef(false)
  const autopilotPendingEventSent = useRef(false)
  const selfServeReadyEventSent = useRef(false)
  const selfServePendingEventSent = useRef(false)
  // KINEO-TRIAL-ABUSE-PMP-2026-08-07 - PRIMEIRO MINUTO PAGO. Esta tela dizia
  // "Your plan is being activated" e, logo abaixo, "If your credits do not
  // appear immediately, refresh in a few seconds" - duas frases que sao a
  // confissao de um limbo: a pagina NUNCA perguntava ao servidor se o webhook
  // ja tinha creditado, entao delegava ao comprador a tarefa de apertar F5 no
  // minuto mais caro da relacao com ele. Agora ela pergunta: /api/credits em
  // ~20s de poll, e a copy passa a afirmar o que foi LIDO.
  const [credits, setCredits] = useState<number | null>(null)
  const [syncing, setSyncing] = useState(true)
  const [hasSavedDraft, setHasSavedDraft] = useState(false)
  const [editorAttempt, setEditorAttempt] = useState(false)
  const [editorReceipt, setEditorReceipt] = useState<{ actor: string; href: string } | null>(null)
  const editorReturn = editorReceipt && actor === editorReceipt.actor ? editorReceipt.href : null
  // KINEO-PAREDE-V1-2026-09-23 — rascunho FRESCO (dentro do TTL) com texto: o CTA
  // principal vira "Back to your script →" e leva a /studio/create?resume=wall_v1,
  // que restaura e ESPERA o clique em Generate. Nulo = copy padrão intacta.
  // KINEO-VERSAO-60S-2026-10-13 — bilhete fresco da versão de 60 s: o destino vira o Studio preenchido (vence o rascunho).
  const [episodeParent, setEpisodeParent] = useState<string | null>(null)
  const [film60Pending, setFilm60Pending] = useState(false)
  const [freshDraft, setFreshDraft] = useState<{ engine: string | null; mode: string | null; duration: number | null } | null>(null)
  const resumeOfferedEventSent = useRef(false)
  // KINEO-SUCESSO-STUDIO-ADS-2026-09-27 — pack avulso (?pack=…, mode payment) nunca ganha o bloco do Studio Ads.
  const [packPurchase, setPackPurchase] = useState(false)
  // KINEO-SUCESSO-TEMPO-ADS-2026-09-27 — guarda: a soma ao relógio acontece uma única vez por montagem.
  const adsBlockTimeAdded = useRef(false)

  useEffect(() => {
    const resolved = readCheckoutSuccessFlow(new URLSearchParams(window.location.search))
    if (EPISODE_REVIEW_1212 && resolved.kind === 'self_serve' && new URLSearchParams(window.location.search).has(attemptParam)) {
      setEpisodeAttempt(true)
      setFlow(resolved)
      return
    }
    setEpisodeParent(episodePaymentParent(new URLSearchParams(window.location.search).get('episode_return')))
    setFlow(resolved)
    setEditorAttempt(resolved.kind === 'self_serve' && new URLSearchParams(window.location.search).has(editorParam))
    setPackPurchase(new URLSearchParams(window.location.search).has('pack'))
    try {
      // KINEO-RESUME-1DOLAR-FIEL-2026-09-09 — a chave vem do modulo que a define.
      // Era literal aqui e literal no GenerateClient: no dia em que uma mudasse,
      // esta tela mandaria o comprador para o Studio vazio sem nenhum erro.
      setHasSavedDraft(Boolean(sessionStorage.getItem(CARD_ENTRY_DRAFT_KEY)))
      // KINEO-PAREDE-V1-2026-09-23 — o MESMO leitor do Studio decide se o
      // rascunho está fresco; esta tela não redigita TTL nem chave.
      const draft = checkoutFilmDraftSummary(sessionStorage.getItem(CARD_ENTRY_DRAFT_KEY), Date.now())
      if (draft) setFreshDraft(draft)
    } catch { /* Storage may be unavailable; the ordinary Studio remains usable. */ }
    try {
      // KINEO-VERSAO-60S-2026-10-13 — o MESMO leitor do Studio decide se o bilhete está fresco (chave e TTL do módulo).
      if (readFilm60Handoff(sessionStorage.getItem(FILM60_HANDOFF_KEY), Date.now())) setFilm60Pending(true)
    } catch { /* sem storage: volta ao Studio de sempre */ }

    // Computed after mount so the time-seeded shuffle can never cause a
    // hydration mismatch. Autopilot buyers need channel setup, not a generic
    // self-serve topic, so that branch never creates or renders this list.
    if (resolved.kind === 'self_serve') {
      try {
        setTopics(getViralNowTopics().slice(0, 3))
      } catch {
        // silent — the plain Generate CTA below remains
      }
    }
  }, [])

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const sessionId = sp.get('session_id') || ''
    const successFlow = readCheckoutSuccessFlow(sp)

    // KINEO-PAYMENT-EVENT-2026-07-15 — `payment_success` is now written once
    // by the verified Stripe webhook. This client event only measures whether
    // the buyer actually saw the success page, so refreshes cannot inflate
    // canonical payment counts.
    const successViewMetadata: Record<string, unknown> = {
      stripe_session_id: sessionId,
      version: VERIFIED_CHECKOUT_VERSION,
      payment_evidence: 'page_view_only',
    }
    if (successFlow.kind === 'autopilot') {
      successViewMetadata.intended_tier = 'autopilot'
      successViewMetadata.journey_version = AUTOPILOT_CHECKOUT_SUCCESS_VERSION
    }
    void trackEvent('checkout_success_viewed', successViewMetadata)

    // Only the authenticated server response can supply purchase data. Existing
    // entitlement polling remains independent. Verification accepts both
    // subscriptions and one-time payments, without requiring a paid plan.
    return observeCheckoutPurchase({
      sessionId,
      fetch: window.fetch.bind(window),
      targets: () => window as unknown as CheckoutPixelTargets,
      storage: () => {
        try { return window.sessionStorage } catch { return undefined }
      },
    })
  }, [])

  // Poll do saldo. Agressivo no começo (o caso comum é o webhook já ter
  // rodado antes do redirect) e ralo depois; self-serve mantém os ~20s
  // históricos, enquanto Autopilot observa até 45s porque nunca pode navegar
  // para um paywall de "not entitled" antes de `plan=autopilot`. Nunca afirma
  // um DELTA: o baseline pré-compra não existe neste cliente.
  useEffect(() => {
    if (!flow) return
    let cancelled = false
    const delays = flow.kind === 'autopilot'
      ? [0, 2_000, 5_000, 10_000, 20_000, 30_000, 45_000]
      : [0, 2_000, 5_000, 10_000, 20_000]
    const timers = delays.map((delay, i) =>
      setTimeout(async () => {
        try {
          // Timeout explicito: sem ele um poll pendurado nunca resolve o
          // `finally` e o estado de sincronizacao fica preso (defeito D11).
          const res = await fetch('/api/credits', {
            cache: 'no-store',
            signal: AbortSignal.timeout(5_000),
          })
          if (!res.ok || cancelled) return
          const data = (await res.json()) as {
            credits?: unknown
            entitlementsResolved?: unknown
            hasPaid?: unknown
            plan?: unknown
          }
          if (!cancelled && typeof data.plan === 'string') setAccountPlan(data.plan)
          if (!cancelled && typeof data.hasPaid === 'boolean') setAccountHasPaid(data.hasPaid)
          if (!cancelled && typeof data.entitlementsResolved === 'boolean') {
            setEntitlementsResolved(data.entitlementsResolved)
          }
          // KINEO-FIRST-PAID-MINUTE-2026-08-11 (defeito D6 da 2a revisao
          // adversarial) - `syncing` desliga no PRIMEIRO poll que devolve
          // numero, nao no ultimo timer. O `finally` de baixo so roda em
          // t~20s, e esta pagina se auto-redireciona em t=15s: enquanto os
          // cards do primeiro video dependiam de `!syncing`, eles NUNCA
          // apareciam para ninguem. O caso comum e o webhook ja ter rodado
          // antes do redirect, ou seja, resposta boa em t~0s.
          if (
            !cancelled &&
            typeof data.credits === 'number' &&
            (
              flow.kind === 'self_serve'
                ? isSelfServeEntitlementReady({
                    entitlementsResolved: data.entitlementsResolved,
                    hasPaid: data.hasPaid,
                    plan: data.plan,
                  })
                : isAutopilotEntitlementReady(data.plan)
            )
          ) {
            setCredits(data.credits)
            setSyncing(false)
          } else if (!cancelled && typeof data.credits === 'number') {
            // The recurring Autopilot grant and plan are written together by
            // the webhook. Keep the current balance visible, but do not send
            // the buyer into the pre-entitlement paywall while plan is stale.
            setCredits(data.credits)
          }
        } catch {
          /* rede instavel - a proxima tentativa cobre */
        } finally {
          if (i === delays.length - 1 && !cancelled) setSyncing(false)
        }
      }, delay),
    )
    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
    }
  }, [flow])

  // KINEO-FIRST-PAID-MINUTE-2026-08-11 (defeito D11 da 3a revisao adversarial)
  // - TETO DE `syncing` INDEPENDENTE DO FETCH.
  //
  // A 2a rodada tinha atrelado o countdown a `syncing` para dar ao comprador os
  // 15 segundos INTEIROS com os cards na tela. O ataque seguinte mostrou o
  // preco: o poll e `async` e o `fetch` nao tinha timeout, entao uma requisicao
  // pendurada (rede movel, proxy) deixava `syncing` em `true` para sempre - sem
  // cards E sem redirect. Trocar um beco sem saida por uma tela morta e piorar.
  //
  // Agora são duas garantias separadas. Self-serve mantém countdown e teto de
  // 6s independentes da rede. Nos dois fluxos, a navegação só ocorre depois da
  // confirmação autoritativa do pagamento e do plano; se o relógio chegar a
  // zero primeiro, a página oferece nova consulta sem afirmar acesso ativo.
  useEffect(() => {
    if (flow?.kind === 'autopilot') return
    const ceiling = setTimeout(() => setSyncing(false), 6_000)
    return () => clearTimeout(ceiling)
  }, [flow?.kind])

  const isAutopilot = flow?.kind === 'autopilot'
  const isSelfServe = flow?.kind === 'self_serve'
  const autopilotReady = isAutopilot && isAutopilotEntitlementReady(accountPlan)
  const selfServeState = selfServeEntitlementState({
    entitlementsResolved,
    hasPaid: accountHasPaid,
    plan: accountPlan,
  })
  // An older payment cannot claim the last project opened in this tab.
  useEffect(() => {
    if (!isSelfServe || !editorAttempt || episodeAttempt || packPurchase) return
    const href = purchasedEditorHref(new URLSearchParams(window.location.search), actor)
    setEditorReceipt(actor && href ? { actor, href } : null)
  }, [actor, isSelfServe, editorAttempt, episodeAttempt, packPurchase])

  const selfServeReady = isSelfServe && selfServeState === 'ready'
  const episode = useEpisodeReturn(true, episodeAttempt && selfServeReady)
  const checkoutReady = autopilotReady || selfServeReady
  // KINEO-SUCESSO-STUDIO-ADS-2026-09-27 — só ASSINATURA CONFIRMADA: selfServeReady (fluxo self_serve + /api/credits
  // devolveu hasPaid e plano pago), sem ?pack=, plano dentro de ADS_SUBSCRIBER_PLANS (trial fica fora) e passe ligado.
  // O fluxo Autopilot nunca chega aqui (selfServeReady exige flow.kind === 'self_serve').
  const adsBlockShown = selfServeReady && !packPurchase && accountPlan !== null && ADS_SUBSCRIBER_PLANS.includes(accountPlan) && adsPassLive() && ADS_VISIVEL // KINEO-ESCONDE-ADS-3011 — com o Ads escondido, o convite pós-compra sai
  // Both the immediate button and the timer continue the same confirmed purchase.
  // Studio retains ownership of draft freshness, credit checks and generation.
  let destination = flow && checkoutReady
    ? readyCheckoutSuccessDestination(flow, accountPlan)
    : null
  if (destination === '/studio') {
    if (hasSavedDraft) destination = '/studio/create?resume=card_entry'
    // KINEO-PAREDE-V1-2026-09-23 — rascunho fresco vence: botão E relógio vão
    // para o roteiro da pessoa SEM disparo (o ramo wall_v1 do Studio nunca
    // arma o autostart). Rascunho vencido segue o caminho antigo, que também
    // não arma (`resumeArmedRef = draft.fresh`).
    if (freshDraft) destination = checkoutSuccessResumeHref()
    if (editorReturn) destination = editorReturn
    // KINEO-VERSAO-60S-2026-10-13 — a compra nasceu no bloco da versão de 60 s (bilhete gravado no clique, minutos antes):
    // botão E relógio vão ao Studio com Seedance · 60 s · Let AI structure, e o Studio preenche o texto do filme e ESPERA.
    if (film60Pending && !editorReturn) destination = film60StudioHref()
    if (editorAttempt && !editorReturn && !packPurchase) destination = '/library'
    if (episodeParent) destination = episodeStudioHref(episodeParent)
    if (episodeAttempt) destination = episode.resolved ? episode.href ?? '/library' : null
  }
  useEffect(() => {
    if (!autopilotReady || autopilotReadyEventSent.current) return
    autopilotReadyEventSent.current = true
    void trackEvent('autopilot_checkout_handoff_ready', {
      version: AUTOPILOT_CHECKOUT_SUCCESS_VERSION,
      destination: 'autopilot_setup',
    })
  }, [autopilotReady])

  useEffect(() => {
    if (!selfServeReady || selfServeReadyEventSent.current) return
    selfServeReadyEventSent.current = true
    void trackEvent('checkout_success_entitlement_ready', {
      version: SELF_SERVE_CHECKOUT_SUCCESS_VERSION,
      flow: 'self_serve',
      // KINEO-SUCESSO-STUDIO-ADS-2026-09-27 — impressão do bloco no MESMO evento (denominador junto).
      ads_block: adsBlockShown,
    })
  }, [selfServeReady, adsBlockShown])

  // KINEO-SUCESSO-TEMPO-ADS-2026-09-27 — o bloco do Studio Ads só aparece depois de /api/credits confirmar o plano, e
  // 15 s eram pouco para ler e clicar. Quando adsBlockShown vira true pela primeira vez, o relógio ganha
  // CHECKOUT_SUCCESS_ADS_EXTRA_SECONDS UMA vez (ref de guarda; nunca em loop). Relógio que já chegou a 0 não
  // reinicia: o redirect ou o estado "delayed" já foi decidido. CTA principal, redirect e os ramos autopilot/pack
  // ficam idênticos; a copy "Redirecting to the app in {countdown}…" segue lendo o mesmo estado.
  useEffect(() => {
    if (!adsBlockShown || adsBlockTimeAdded.current) return
    adsBlockTimeAdded.current = true
    setCountdown((c) => (c > 0 ? c + CHECKOUT_SUCCESS_ADS_EXTRA_SECONDS : c))
  }, [adsBlockShown])

  // KINEO-PAREDE-V1-2026-09-23 — impressão da oferta "Back to your script",
  // uma vez, só quando o CTA foi de fato pintado (plano ativo + rascunho fresco).
  useEffect(() => {
    if (!selfServeReady || !freshDraft || resumeOfferedEventSent.current) return
    resumeOfferedEventSent.current = true
    void trackEvent('checkout_success_resume_offered', {
      version: WALL_V1_VERSION,
      engine: freshDraft.engine,
      mode: freshDraft.mode,
      duration: freshDraft.duration,
    })
  }, [selfServeReady, freshDraft])

  useEffect(() => {
    if (!flow || (episodeAttempt && selfServeReady && !episode.resolved)) return
    // The signed-in editor is the receipt's next step only after the existing server entitlement check.
    if (actor && selfServeReady && accountHasPaid && accountPlan && ADS_SUBSCRIBER_PLANS.includes(accountPlan)
        && !packPurchase && destination?.startsWith('/create/cartoon?') && destination === editorReturn
        && readCartoonReturn(new URL(destination, window.location.origin).searchParams.get('draft'), actor)) {
      if (!returningToCartoon.current) {
        returningToCartoon.current = true
        router.replace(destination)
      }
      return
    }
    if (countdown <= 0) {
      if (destination) {
        router.push(destination)
      } else if (isAutopilot && !autopilotPendingEventSent.current) {
        autopilotPendingEventSent.current = true
        void trackEvent('autopilot_checkout_handoff_pending', {
          version: AUTOPILOT_CHECKOUT_SUCCESS_VERSION,
          reason: 'entitlement_not_ready',
        })
      } else if (isSelfServe && !selfServePendingEventSent.current) {
        selfServePendingEventSent.current = true
        void trackEvent('checkout_success_entitlement_delayed', {
          version: SELF_SERVE_CHECKOUT_SUCCESS_VERSION,
          flow: 'self_serve',
          reason: selfServeState,
        })
      }
      return
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [countdown, destination, flow, isAutopilot, isSelfServe, router, selfServeState, episodeAttempt, selfServeReady, episode.resolved, actor, accountHasPaid, accountPlan, packPurchase, editorReturn])

  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'var(--bg)',
        color: 'var(--text)',
        fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
      }} data-legacy-block="sucesso"
    >
      <div
        style={{
          width: '100%',
          maxWidth: 520,
          background: 'rgba(11,17,32,0.85)',
          border: '1px solid var(--border)',
          borderRadius: 22,
          padding: 'clamp(24px, 5vw, 36px)',
          boxShadow: '0 16px 60px rgba(0,0,0,.5), 0 0 0 1px rgba(20,184,166,0.08) inset',
          textAlign: 'center',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            margin: '0 auto 14px',
            background: 'linear-gradient(135deg, rgba(41,151,255,.25), rgba(41,151,255,.10))',
            border: '1px solid rgba(41,151,255,.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2rem',
            color: '#2997ff',
            fontWeight: 900,
          }}
        >
          ✓
        </div>
        <h1
          style={{
            fontSize: 'clamp(1.6rem, 5vw, 2rem)',
            fontWeight: 900,
            letterSpacing: '-0.02em',
            margin: 0,
          }}
        >
          {flow === null
            ? 'Confirming checkout…'
            : isAutopilot
              ? 'Set up your Autopilot.'
              : 'Welcome to Kineo.'}
        </h1>
        <p
          style={{
            marginTop: 10,
            fontSize: '1rem',
            color: 'var(--muted2)',
            lineHeight: 1.55,
          }}
        >
          {flow === null
            ? 'Preparing the right next step.'
            : isAutopilot
            ? autopilotReady
              ? 'Your Autopilot plan is active.'
              : 'Your checkout is complete. We are confirming secure access.'
            : selfServeReady
              ? 'Your plan is active.'
              : 'Your checkout is complete. We are confirming secure access.'}
        </p>
        <p
          style={{
            marginTop: 8,
            fontSize: '0.85rem',
            color: credits === null ? 'var(--muted)' : '#34d399',
            fontWeight: credits === null ? 400 : 700,
            lineHeight: 1.55,
          }}
        >
          {flow === null
            ? 'One moment…'
            : isAutopilot && !autopilotReady
            ? syncing
              ? 'Finishing your Autopilot entitlement…'
              : 'Access is taking longer than usual. Refresh after Stripe confirms the payment.'
            : selfServeReady && credits !== null
            ? `${credits.toLocaleString('en-US')} credits available${syncing ? ' · syncing' : ''}`
            : syncing
              ? 'Finishing your plan activation…'
              : 'Access is taking longer than usual. You do not need to pay again.'}
        </p>
        <p
          style={{
            marginTop: 14,
            fontSize: '0.9rem',
            color: '#2997ff',
            fontWeight: 700,
            letterSpacing: '-0.01em',
          }}
        >
          {flow === null
            ? 'Reading your checkout…'
            : isAutopilot
            ? autopilotReady
              ? `Opening Autopilot setup in ${countdown}…`
              : countdown > 0
                ? `Confirming secure access · ${countdown}s`
                : 'Waiting for the secure activation to finish…'
            : selfServeReady
              ? `Redirecting to the app in ${countdown}…`
              : countdown > 0
                ? `Confirming secure access · ${countdown}s`
                : 'Waiting for the secure activation to finish…'}
        </p>

        {isAutopilot && (
          <div
            style={{
              marginTop: 20,
              padding: '15px 16px',
              borderRadius: 14,
              textAlign: 'left',
              background: 'rgba(41,151,255,.08)',
              border: '1px solid rgba(41,151,255,.3)',
            }}
          >
            <p style={{ margin: 0, color: 'var(--text)', fontSize: '0.9rem', fontWeight: 850 }}>
              Next: connect the YouTube channel you want Kineo to operate.
            </p>
            <p style={{ margin: '6px 0 0', color: 'var(--muted2)', fontSize: '0.8rem', lineHeight: 1.55 }}>
              Then choose the channel niche, posting time and visibility before turning daily publishing on.
            </p>
          </div>
        )}

        {/* KINEO-FIRST-PAID-MINUTE-2026-08-11 - os cards so aparecem depois que
            /api/credits confirmou pagamento e plano. Antes disso o /studio ainda
            enxerga a conta como gratuita por alguns instantes, e o primeiro
            video do COMPRADOR sairia pelo caminho de conta free. Se a confirmação
            atrasar, a página não redireciona e oferece uma consulta manual. */}
        {/* KINEO-SEM-AUTOSTART-POS-PAGAMENTO-2026-09-18 — o comprador abre o Studio com a caixa vazia e escolhe o
            motor; nada auto-inicia com tema da casa. Os cards antigos ficam atrás do interruptor. */}
        {!episodeAttempt && selfServeReady && credits !== null && !syncing && !CHECKOUT_SUCCESS_TOPIC_CARDS_ENABLED && (() => {
          const copy = checkoutSuccessFirstFilmCopy()
          return (
            <div data-kineo="primeiro-filme-sem-autostart" data-version={CHECKOUT_SUCCESS_FIRST_FILM_VERSION} style={{ marginTop: 22, textAlign: 'left' }}>
              <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)' }}>{copy.eyebrow}</p>
              <p style={{ margin: '8px 0 0', color: 'var(--muted2)', fontSize: '0.86rem', lineHeight: 1.55 }}>{copy.body}</p>
              <Link
                href={copy.href}
                onClick={() => { void trackEvent('checkout_success_studio_clicked', { version: CHECKOUT_SUCCESS_FIRST_FILM_VERSION }) }}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginTop: 12, padding: '12px 18px', borderRadius: 12, background: '#2997ff', color: '#fff', fontWeight: 800, textDecoration: 'none', fontSize: '0.95rem' }}
              >
                {copy.cta}
              </Link>
            </div>
          )
        })()}
        {CHECKOUT_SUCCESS_TOPIC_CARDS_ENABLED && selfServeReady && topics.length > 0 && credits !== null && !syncing && (
          <div style={{ marginTop: 22, textAlign: 'left' }}>
            <p
              style={{
                margin: 0,
                fontSize: '0.8rem',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--muted)',
              }}
            >
              Your first video, one click — trending right now
            </p>
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {topics.map((t) => (
                <Link
                  key={t.id}
                  // KINEO-SEM-PORTEIRO-2026-09-02 — direto ao destino. Esta é a
                  // tela de QUEM ACABOU DE PAGAR: fazer ele esperar duas
                  // viagens de servidor no primeiro clique pós-compra é o pior
                  // lugar possível para uma tela lenta.
                  // KINEO-ENTRADA-SEEDANCE15-2026-09-29 (E2b, B5 do cético) — 'trial_best', não 'fast': o resolvedor do auto-start
                  // (lib/growth/trialActivationIntent.ts resolveActivationRender) leva quem ACABOU de pagar ao Seedance na duração que
                  // o saldo paga; o Kineo 1 só para quem tem a flag kineo1. Com a entrada nova desligada, o resolvedor antigo dá o
                  // mesmo resultado de antes para conta paga ('trial_best' sem trial ativo = Kineo 1).
                  href={`/studio/create?create_intent=trial_best&prompt=${encodeURIComponent(t.prompt)}&utm_source=checkout_success&utm_medium=first_win`}
                  // KINEO-FIRST-PAID-MINUTE-2026-08-11 (defeito D10, corrigido
                  // pelo D12 da 3a revisao) - cobre o clique do BOTAO DO MEIO,
                  // que abre em nova aba sem disparar `onClick`. O teste de
                  // `button === 1` nao e detalhe: por spec, `auxclick` dispara
                  // para qualquer botao nao-primario, inclusive o DIREITO. Sem
                  // ele, abrir o menu de contexto e fecha-lo deixaria a
                  // autorizacao armada por 10 minutos numa aba que nunca foi
                  // para /generate - e uma autorizacao viva sem viagem e
                  // exatamente o vetor que este handshake existe para fechar.
                  //
                  // "Abrir link em nova aba" pelo menu de contexto continua sem
                  // disparar evento algum: ali o autostart nao arma, o
                  // comprador cai no Generate manual e o rail registra
                  // `first_win_handshake_missing`. Falha segura e VISIVEL.
                  onAuxClick={(e) => {
                    if (e.button === 1) armFirstWinHandshake()
                  }}
                  onClick={() => {
                    // O handshake que autoriza o autostart numa conta paga.
                    // Mora no sessionStorage (same-origin, por aba) e NAO na
                    // URL: as UTMs do href sao copiaveis e, sozinhas,
                    // deixariam um link colado por terceiro disparar geracao no
                    // saldo de um pagante logado. Ver lib/firstWinHandshake.ts.
                    armFirstWinHandshake()
                    void trackEvent('checkout_success_topic_clicked', {
                      topic_id: t.id,
                      vertical: t.vertical,
                      badge: t.badge,
                    })
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    textDecoration: 'none',
                    padding: '12px 14px',
                    borderRadius: 14,
                    background: 'rgba(41,151,255,.08)',
                    border: '1px solid rgba(41,151,255,.35)',
                    color: 'var(--text)',
                  }}
                >
                  <span aria-hidden="true" style={{ fontSize: '1.15rem' }}>{t.emoji}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: '0.9rem', fontWeight: 800, letterSpacing: '-0.01em', lineHeight: 1.3 }}>
                      {t.title}
                    </span>
                    <span style={{ display: 'block', marginTop: 2, fontSize: '0.75rem', color: 'var(--muted2)' }}>
                      {t.badge} · Fast video, starts automatically
                    </span>
                  </span>
                  <span aria-hidden="true" style={{ color: '#2997ff', fontWeight: 900 }}>→</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div
          style={{
            marginTop: 24,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          {isAutopilot ? (
            autopilotReady && flow ? (
              <Link
                href={flow.destination}
                onClick={() => {
                  void trackEvent('autopilot_checkout_handoff_clicked', {
                    version: AUTOPILOT_CHECKOUT_SUCCESS_VERSION,
                    destination: 'autopilot_setup',
                  })
                }}
                style={{
                  display: 'block',
                  textAlign: 'center',
                  textDecoration: 'none',
                  padding: '14px 22px',
                  borderRadius: 14,
                  fontSize: '0.95rem',
                  fontWeight: 900,
                  color: '#fff',
                  background: 'linear-gradient(135deg, #2997ff 0%, #2997ff 55%, #2997ff 100%)',
                  boxShadow: '0 10px 32px rgba(41,151,255,.45)',
                  letterSpacing: '-0.01em',
                }}
              >
                Open Autopilot setup
              </Link>
            ) : (
              <button
                type="button"
                disabled={countdown > 0}
                onClick={() => window.location.reload()}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'center',
                  padding: '14px 22px',
                  borderRadius: 14,
                  fontSize: '0.95rem',
                  fontWeight: 900,
                  color: '#fff',
                  background: countdown > 0 ? 'rgba(41,151,255,.25)' : 'rgba(41,151,255,.45)',
                  border: '1px solid rgba(41,151,255,.45)',
                  cursor: countdown > 0 ? 'wait' : 'pointer',
                  letterSpacing: '-0.01em',
                }}
              >
                {countdown > 0 ? 'Confirming access…' : 'Check access again'}
              </button>
            )
          ) : selfServeReady && episodeAttempt && !episode.resolved ? (
            <p role="status">Finding your episode…</p>
          ) : selfServeReady ? (
            <Link
              href={destination ?? '/studio'}
              data-kineo={freshDraft ? 'checkout-success-resume-wall-v1' : undefined}
              onClick={() => {
                if (!freshDraft) return
                void trackEvent('checkout_success_resume_clicked', { version: WALL_V1_VERSION })
              }}
              style={{
                display: 'block',
                textAlign: 'center',
                textDecoration: 'none',
                padding: '14px 22px',
                borderRadius: 14,
                fontSize: '0.95rem',
                fontWeight: 900,
                color: '#fff',
                background: 'linear-gradient(135deg, #2997ff 0%, #2997ff 55%, #2997ff 100%)',
                boxShadow: '0 10px 32px rgba(41,151,255,.45)',
                letterSpacing: '-0.01em',
              }}
            >
              {destination === '/library' ? 'Back to Library →'
                : episodeParent || episode.href ? 'Back to my episode →'
                : editorReturn ? (editorReturn.startsWith('/create/cartoon?') ? 'Back to your cartoon →' : editorReturn.startsWith('/create/clip?') ? 'Back to your clip →' : 'Back to your film →')
                  : film60Pending ? 'Make the 60-second version →' : freshDraft ? 'Back to your script →' : 'Go to Generate Video'}
            </Link>
          ) : isSelfServe ? (
            <button
              type="button"
              disabled={countdown > 0}
              onClick={() => window.location.reload()}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'center',
                padding: '14px 22px',
                borderRadius: 14,
                fontSize: '0.95rem',
                fontWeight: 900,
                color: '#fff',
                background: countdown > 0 ? 'rgba(41,151,255,.25)' : 'rgba(41,151,255,.45)',
                border: '1px solid rgba(41,151,255,.45)',
                cursor: countdown > 0 ? 'wait' : 'pointer',
                letterSpacing: '-0.01em',
              }}
            >
              {countdown > 0 ? 'Confirming access…' : 'Check access again'}
            </button>
          ) : null}
          {/* KINEO-SUCESSO-STUDIO-ADS-2026-09-27 — bloco SECUNDÁRIO, sempre abaixo do CTA principal, nunca no lugar dele.
              Cada frase é fato que o código cumpre: link ou frase = AdsWizardClient (input type="url" opcional + "one or
              two sentences"); escreve = /api/ads/script; narra e corta = /api/ads/render → /api/compose (user_voiceover_url,
              aspect padrão '9:16', legendas salvo captions:false, trilha via selectMusicForScript, cartão do logo pinado à
              última cena); custo = creditCostForDuration('fast', true, 35) = KINEO1_35S_CREDITS, debitado de
              profiles.video_credits — o mesmo saldo que /api/credits mostra acima. */}
          {adsBlockShown && (
            <div
              data-kineo="checkout-success-studio-ads"
              data-version={CHECKOUT_SUCCESS_ADS_VERSION}
              style={{
                padding: '15px 16px',
                borderRadius: 14,
                textAlign: 'left',
                background: 'rgba(41,151,255,.08)',
                border: '1px solid rgba(41,151,255,.3)',
              }}
            >
              <p style={{ margin: 0, color: 'var(--text)', fontSize: '0.9rem', fontWeight: 850 }}>
                Studio Ads is included in your plan
              </p>
              <p style={{ margin: '6px 0 0', color: 'var(--muted2)', fontSize: '0.8rem', lineHeight: 1.55 }}>
                Paste your website link or write one sentence; the AI writes, narrates and cuts a vertical ad with captions, music and your logo. A {ADS_SHORTEST_SECONDS}-second ad costs {KINEO1_35S_CREDITS} credits from the same balance.
              </p>
              <Link
                href={CHECKOUT_SUCCESS_ADS_HREF}
                onClick={() => { void trackEvent('checkout_success_ads_clicked', { version: CHECKOUT_SUCCESS_ADS_VERSION, plan: accountPlan }) }}
                style={{ display: 'inline-flex', alignItems: 'center', marginTop: 10, color: '#2997ff', fontWeight: 800, textDecoration: 'none', fontSize: '0.9rem' }}
              >
                Make a business ad →
              </Link>
            </div>
          )}
          {selfServeReady && (
          <Link
            href="/library"
            style={{
              display: 'block',
              textAlign: 'center',
              textDecoration: 'none',
              padding: '12px 22px',
              borderRadius: 14,
              fontSize: '0.9rem',
              fontWeight: 700,
              color: 'var(--muted2)',
              background: 'rgba(255,255,255,.03)',
              border: '1px solid var(--border)',
            }}
          >
            View Library
          </Link>
          )}
          {isSelfServe && !selfServeReady && countdown <= 0 && (
            <Link
              href="/account"
              style={{
                display: 'block',
                textAlign: 'center',
                textDecoration: 'none',
                padding: '12px 22px',
                borderRadius: 14,
                fontSize: '0.9rem',
                fontWeight: 700,
                color: 'var(--muted2)',
                background: 'rgba(255,255,255,.03)',
                border: '1px solid var(--border)',
              }}
            >
              Open Account status
            </Link>
          )}
        </div>
      </div>
    </main>
  )
}
