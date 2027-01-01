'use client'

import { PayPalRefundTerms } from '@/components/billing/PayPalButton0101'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { KineoBrandIcon } from '@/components/KineoBolt'
import { depoisDePagar } from '@/lib/ui/interface/depoisDePagar'
import { renewalNoticePlanLabel } from '@/lib/billing/renewalNotice'
import '@/components/pricing/planosEmCartas.css'
import '@/components/checkout/voltaDosPlanos.css'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { trackEvent } from '@/lib/analytics'
import { CHECKOUT_SUCCESS_FIRST_FILM_VERSION } from '@/lib/growth/checkoutSuccessFirstFilm'
import { observeCheckoutPurchase } from '@/lib/growth/observeCheckoutPurchase'
import { confirmaPelaConta } from '@/lib/growth/confirmaPelaConta2912'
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
import type { CheckoutReceipt } from '@/lib/growth/checkoutReceipt2912'
import { useAccountActor } from '@/components/AccountActorContext'
import { readCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { purchasedEditorHref } from '@/lib/create/editorAttemptClient'
import { editorParam } from '@/lib/create/editorAttempt'
import { useEpisodeReturn } from '@/components/studio/useEpisodeReturn'
import { EPISODE_REVIEW_1212 } from '@/lib/growth/episodeReview1212'
import { attemptParam } from '@/lib/growth/episodeAttempt1212'
import { episodePaymentParent, episodeStudioHref } from '@/lib/offers/episodePaymentReturn'
import { WALL_V1_VERSION } from '@/lib/growth/wallV1'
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
  const [flow, setFlow] = useState<CheckoutSuccessFlow | null>(null)
  const [receipt, setReceipt] = useState<CheckoutReceipt | null>(null)
  const [access, setAccess] = useState<'login' | 'switch' | 'missing' | null>(null)
  const [returnPath, setReturnPath] = useState('/checkout/success')
  const current = receipt && receipt.actor === actor ? receipt : null
  const accountPlan = current?.plan ?? null
  const accountHasPaid = current?.hasPaid ?? null
  const entitlementsResolved = current?.entitlementsResolved ?? null
  const credits = current?.credits ?? null
  const packPurchase = current?.mode === 'payment'
  const autopilotReadyEventSent = useRef(false)
  const autopilotPendingEventSent = useRef(false)
  const selfServeReadyEventSent = useRef(false)
  const selfServePendingEventSent = useRef(false)
  const [editorAttempt, setEditorAttempt] = useState(false)
  const [editorReceipt, setEditorReceipt] = useState<{ actor: string; href: string } | null>(null)
  const editorReturn = editorReceipt && actor === editorReceipt.actor ? editorReceipt.href : null
  const [episodeParent, setEpisodeParent] = useState<string | null>(null)
  const resumeOfferedEventSent = useRef(false)
  // KINEO-SUCESSO-TEMPO-ADS-2026-09-27 — guarda: a soma ao relógio acontece uma única vez por montagem.
  const adsBlockTimeAdded = useRef(false)
  // Resume only when confirmation outlasted the original wait.
  const retomaRelogio = () => setCountdown(c => c <= 0 ? 15 : c)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    setFlow(readCheckoutSuccessFlow(q))
    setReturnPath('/checkout/success' + window.location.search)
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

  }, [])

  useEffect(() => {
    setReceipt(null)
    setAccess(null)
    setEditorReceipt(null)
    const q = new URLSearchParams(window.location.search)
    const sessionId = q.getAll('session_id').length === 1 ? q.get('session_id')! : ''
    return observeCheckoutPurchase({
      sessionId,
      onReceipt(data) {
        if (data === 'login' || data === 'switch') { setAccess(data); return }
        if (data.actor !== actor || !actor) return
        if (data.mode === 'subscription' && !isAutopilotEntitlementReady(data.plan) &&
            !isSelfServeEntitlementReady({ plan: data.plan, hasPaid: data.hasPaid, entitlementsResolved: data.entitlementsResolved })) return
        const verified = new URLSearchParams({ session_id: sessionId })
        if (data.plan === 'autopilot' && data.mode === 'subscription') verified.set('tier', 'autopilot')
        if (data.sample) verified.set('ads_sample_order', data.sample)
        setFlow(readCheckoutSuccessFlow(verified))
        setEpisodeParent(episodePaymentParent(data.parent))
        setEpisodeAttempt(EPISODE_REVIEW_1212 && !!data.episode && data.episode === q.get(attemptParam))
        setEditorAttempt(!!data.editor)
        if (data.editor) {
          const href = purchasedEditorHref(new URLSearchParams({ [editorParam]: data.editor }), actor)
          setEditorReceipt(href ? { actor, href } : null)
        }
        setReceipt(data)
        retomaRelogio()
      },
      fetch: window.fetch.bind(window),
      targets: () => window as unknown as CheckoutPixelTargets,
      storage: () => {
        try { return window.sessionStorage } catch { return undefined }
      },
    })
  }, [actor])

  // Dodo e PayPal nunca mandam o número da Stripe: a própria conta confirma.
  useEffect(() => actor ? confirmaPelaConta({
    q: new URLSearchParams(window.location.search),
    actor,
    fetch: window.fetch.bind(window),
    onSwitch: () => setAccess('switch'),
    onLogin: () => setAccess('login'),
    onMissing: () => setAccess('missing'),
    onReceipt(data) {
      setReceipt(data)
      retomaRelogio()
    },
  }) : undefined, [actor])

  const isAutopilot = flow?.kind === 'autopilot'
  const isSelfServe = flow?.kind === 'self_serve'
  const autopilotReady = isAutopilot && credits !== null && isAutopilotEntitlementReady(accountPlan)
  const selfServeState = selfServeEntitlementState({
    entitlementsResolved,
    hasPaid: accountHasPaid,
    plan: accountPlan,
  })
  const selfServeReady = isSelfServe && credits !== null && (packPurchase ? accountHasPaid && entitlementsResolved : selfServeState === 'ready') === true
  const episode = useEpisodeReturn(true, episodeAttempt && selfServeReady)
  const checkoutReady = autopilotReady || selfServeReady
  // KINEO-SUCESSO-STUDIO-ADS-2026-09-27 — só ASSINATURA CONFIRMADA: selfServeReady (fluxo self_serve + recibo
  // devolveu hasPaid e plano pago), modo de assinatura confirmado, plano dentro de ADS_SUBSCRIBER_PLANS (trial fica fora) e passe ligado.
  // O fluxo Autopilot nunca chega aqui (selfServeReady exige flow.kind === 'self_serve').
  const adsBlockShown = selfServeReady && !packPurchase && accountPlan !== null && ADS_SUBSCRIBER_PLANS.includes(accountPlan) && adsPassLive() && ADS_VISIVEL // KINEO-ESCONDE-ADS-3011 — com o Ads escondido, o convite pós-compra sai
  // Both the immediate button and the timer continue the same confirmed purchase.
  // Studio retains ownership of draft freshness, credit checks and generation.
  let destination = flow && checkoutReady
    ? readyCheckoutSuccessDestination(flow, accountPlan)
    : null
  if (destination === '/studio') {
    destination = '/create/film?intent_campaign=checkout_empty'
    if (editorReturn) destination = editorReturn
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

  useEffect(() => {
    if (!adsBlockShown || adsBlockTimeAdded.current) return
    adsBlockTimeAdded.current = true
    setCountdown((c) => (c > 0 ? c + CHECKOUT_SUCCESS_ADS_EXTRA_SECONDS : c))
  }, [adsBlockShown])

  useEffect(() => {
    if (!selfServeReady || !editorReturn || destination !== editorReturn || resumeOfferedEventSent.current) return
    resumeOfferedEventSent.current = true
    void trackEvent('checkout_success_resume_offered', { version: WALL_V1_VERSION })
  }, [selfServeReady, editorReturn, destination])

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
        router.replace(destination)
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

  const c = depoisDePagar(useInterfaceLanguage('avisos'))
  const receiptParams = new URLSearchParams(returnPath.split('?')[1])
  const paypalReceipt = !receiptParams.has('session_id') &&
    (receiptParams.get('provider') === 'paypal' || receiptParams.get('via') === 'paypal')
  const delayed = !checkoutReady && (countdown <= 0 || access !== null || actor === null)
  const paypalGuidance = paypalReceipt && access === 'missing' ? 'We could not find this receipt. Check the link or contact support.'
    : paypalReceipt && (access === 'login' || actor === null) ? 'Please sign in again to view your receipt.' : null
  const showFilms = !isAutopilot && !delayed && !packPurchase
  const resume = !!editorReturn && destination === editorReturn
  return (
    <main className="pc vp" data-kineo="checkout-success" data-state={checkoutReady ? 'ready' : delayed ? 'delayed' : 'pending'}>
      <header className="vp-topo"><Link href="/" aria-label="Kineo"><KineoBrandIcon size={28} />Kineo</Link></header>
      <div className={showFilms ? "vp-meio vp-com-cenas" : "vp-meio"}>
        <section className="vp-historia" role="status">
          <h1>{checkoutReady ? packPurchase ? c.balance : c.active : c.confirming}</h1>
          {delayed && paypalGuidance ? <p className="vp-ideia">{paypalGuidance}</p>
            : delayed && <p className="vp-ideia">{access || actor === null ? c.buyer : c.delay}</p>}
          {isAutopilot && <p className="vp-ideia">{c.youtube}</p>}
        </section>
        <section className="vp-plano">
          {checkoutReady ? <>
            {!packPurchase && <h2>{renewalNoticePlanLabel(accountPlan)}</h2>}
            <p className="vp-preco"><strong>{credits?.toLocaleString()}</strong> <span>{c.credits}</span></p>
            {current?.paypalMonthly && <>
              <p lang="en">Paid USD {(current.paypalMonthly.first / 100).toFixed(2)} with PayPal. {current.paypalMonthly.activeUntil
                ? <>{Date.parse(current.paypalMonthly.activeUntil) > Date.now() ? 'Active until' : 'Ended on'} {new Date(current.paypalMonthly.activeUntil).toLocaleDateString('en-US', { timeZone: 'UTC', dateStyle: 'long' })}. It won't renew.</>
                : <>Renews at USD {(current.paypalMonthly.full / 100).toFixed(2)}/month unless canceled in <Link href="/account?tab=billing">Account</Link>.</>}</p>
              <PayPalRefundTerms />
            </>}
            {destination ? <Link href={destination} replace className="vp-botao" data-kineo={resume ? 'checkout-success-resume-wall-v1' : 'checkout-continue'}
              onClick={() => {
                if (isAutopilot) void trackEvent('autopilot_checkout_handoff_clicked', {
                  version: AUTOPILOT_CHECKOUT_SUCCESS_VERSION, destination: 'autopilot_setup',
                })
                else if (resume) void trackEvent('checkout_success_resume_clicked', { version: WALL_V1_VERSION })
                else void trackEvent('checkout_success_studio_clicked', { version: CHECKOUT_SUCCESS_FIRST_FILM_VERSION })
              }}>
              {isAutopilot ? 'Autopilot' : destination === '/library' ? c.library
                : destination.startsWith('/create/cartoon?') ? c.cartoon
                : destination.startsWith('/create/clip?') ? c.clip
                : resume || editorReturn || episodeParent || episode.href ? c.resume : c.open}
            </Link> : <p role="status">{c.loading}</p>}
            {destination && countdown > 0 && <p className="vp-so">{c.redirect.replace('{s}', String(countdown))}</p>}
          </> : delayed ? <>
            {access === 'switch' ? <button className="vp-botao" type="button" onClick={async () => {
              const { trocarContaDoRecibo } = await import('@/lib/auth/sairDaContaCliente')
              await trocarContaDoRecibo(returnPath)
            }}>{c.switchAccount}</button> : access === 'login' || actor === null
              ? <Link className="vp-botao" replace href={'/login?redirect=' + encodeURIComponent(returnPath)}>{c.login}</Link>
              : <button className="vp-botao" type="button" onClick={() => window.location.reload()}>{c.retry}</button>}
            <div className="vp-outros"><Link className="vp-link" href="/account">{c.account}</Link>
              <a className="vp-link" href="mailto:support@usekineo.com">{c.support}</a></div>
          </> : <p className="vp-ideia" aria-busy="true">{c.checking}</p>}
          {adsBlockShown && (
            <div
              data-kineo="checkout-success-studio-ads"
              data-version={CHECKOUT_SUCCESS_ADS_VERSION}
              style={{
                padding: '15px 16px',
                borderRadius: 14,
                textAlign: 'left',
                background: 'var(--card)',
                border: '1px solid var(--pc-fio)',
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
                style={{ display: 'inline-flex', alignItems: 'center', marginTop: 10, color: 'var(--luz)', fontWeight: 800, textDecoration: 'none', fontSize: '0.9rem' }}
              >
                Make a business ad →
              </Link>
            </div>
          )}
          {selfServeReady && destination !== '/library' && <Link className="vp-link" href="/library">{c.library}</Link>}
        </section>
        {showFilms && <PilhaDeFilmes />}
      </div>
    </main>
  )
}

// Importação independente da consulta de acesso e do botão de continuar.
function PilhaDeFilmes() {
  const [pilha, setPilha] = useState<React.ReactNode>(null)
  useEffect(() => {
    let live = true
    void import('./Pilha').then(({ default: Pilha }) => { if (live) setPilha(<Pilha />) }).catch(() => {})
    return () => { live = false }
  }, [])
  return <div className="vp-cenas fa">{pilha}</div>
}
