'use client'

import SegundoNaVolta0201 from '@/components/checkout/SegundoNaVolta0201'
import StarterRetryTerms from './StarterRetryTerms'
import { CAMINHO_DA_COMPRA_0312, planAction } from '@/lib/growth/purchasePath0312'

import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { trackCheckoutClick } from '@/lib/trackClick'
import { trackEvent } from '@/lib/analytics'
import Studio50OfferBanner from '@/components/Studio50OfferBanner'
import Offer290RescueCard from '@/components/Offer290RescueCard' // KINEO-AVULSO-290-2CHECKOUT-0111
import CartoonCheckoutBack from '@/components/kidsCartoon/CartoonCheckoutBack'
import { editorAttemptId, editorParam } from '@/lib/create/editorAttempt'
import { freeFilmAfterCheckout, purchasedEditorHref, refreshCartoonRetry } from '@/lib/create/editorAttemptClient'
import { useAccountActor } from '@/components/AccountActorContext'
import { useEpisodeReturn } from '@/components/studio/useEpisodeReturn'
import { EPISODE_REVIEW_1212 } from '@/lib/growth/episodeReview1212'
import { attemptParam } from '@/lib/growth/episodeAttempt1212'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import { useCreditosDosPlanos, useCustoDoFilme, useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import {
  AUTOPILOT_PILOT_DAYS,
  AUTOPILOT_PILOT_PRICES,
  CARD_TRIAL_DAYS,
  CARD_TRIAL_ENTRY_FEE_MINOR,
  CARD_TRIAL_GRANT_CREDITS,
  coercePriceRegion,
  formatCheckoutMoney,
  getAnnualPrice,
  getIntroPrice,
  getTierPrice,
  hasIntroOffer,
  isRegionalTier,
  INDIVIDUAL_PLAN_NAMES, INDIA_PRICES_INR_MINOR, formatInrMinor,
  monthlyPriceMinor,
  type CheckoutCurrency,
  type CheckoutPlanTier,
  type CheckoutTier,
} from '@/lib/checkoutPricing'
import { formatSettlementMoney, planSettlementAmountMinor } from '@/lib/settlementCurrency'
import { readAutopilotCheckoutReturn } from '@/lib/growth/autopilotCheckoutReturn'
import { readPlanFitCheckoutReturn } from '@/lib/growth/planFitCheckout'
import { SEEDANCE_15S_PUBLIC } from '@/lib/engineLaunch'
import {
  TRIAL_FIRST_DELIVERY_DURATION,
  TRIAL_FIRST_DELIVERY_COST,
  TRIAL_FIRST_DELIVERY_VERSION,
  TRIAL_SHORT_FILM_DURATION,
  TRIAL_SHORT_FILM_COST,
  TRIAL_FIRST_DELIVERY_SHORT_VERSION,
} from '@/lib/growth/trialBalanceBridge'
import { decideCheckoutCancelledPrimary } from '@/lib/growth/checkoutCancelledRecovery'
import { monthlyFirstMonthCoversTier, monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'
import { useOfertasDaVolta } from '@/components/pricing/usePrimeiroMes'
import CheckoutCancelObjectionTelemetry from './CheckoutCancelObjectionTelemetry'
import PerguntaSaidaCheckout from '@/components/checkout/PerguntaSaidaCheckout' // KINEO-ATAQUE-CHECKOUT-3011
import VoltaDosPlanos from '@/components/checkout/VoltaDosPlanos' // VOLTA-DOS-PLANOS-2512
import { KineoBrandIcon } from '@/components/KineoBolt'
import { depoisDePagar } from '@/lib/ui/interface/depoisDePagar'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { precoDaVolta2512, voltaDosPlanosCopy, voltaSimples2512 } from '@/lib/growth/voltaDosPlanos2512'
import SavedPlanActions, { shouldPrioritizeSavedPlan, useSavedPlanRelease } from '@/components/checkout/SavedPlanActions'
import { CHECKOUT_CANCEL_OBJECTION_TARGET_ID } from '@/lib/growth/checkoutCancelObjectionVisibility'
import { marcarStripeAberta0912 } from '@/lib/growth/umaSuperficie0912' // KINEO-UMA-SUPERFICIE-0912

// Mirror the shortFilm flag used by /resume. Only that endpoint decides eligibility.
const firstDelivery = SEEDANCE_15S_PUBLIC
  ? { duration: TRIAL_SHORT_FILM_DURATION, cost: TRIAL_SHORT_FILM_COST, version: TRIAL_FIRST_DELIVERY_SHORT_VERSION }
  : { duration: TRIAL_FIRST_DELIVERY_DURATION, cost: TRIAL_FIRST_DELIVERY_COST, version: TRIAL_FIRST_DELIVERY_VERSION }
const freeEditor = `/create/film?engine=seedance&duration=${firstDelivery.duration}&intent_campaign=${firstDelivery.version}`
const RESUME_TIMEOUT_MS = 5_000

const PLAN_FIT_RETRY_PARAM_KEYS = [
  'checkout_origin',
  'pf_engine',
  'pf_monthly_videos',
  'pf_seconds',
  'pf_tier',
  'pf_video_id',
] as const

// Push #175 — use checkout GET route instead of hardcoded Stripe links.
// KINEO-SPRINT-FIX-2026-07-15 — plan/offer preservation: buyers who abandon an
// intro-month checkout land HERE via cancel_url, and the old retry link
// re-entered checkout at FULL price (intro dropped → second-chance conversion
// killed). Carry ?intro=1 on the Creator retry; the server validates
// eligibility (1 per customer, monthly only), so this can never double-apply.
// PUSH #37 also carries a validated private promotion code and its display
// currency. A buyer who backs out of the $5 pack-upgrade must never retry at
// full price or see copy that contradicts the Stripe checkout they just left.
export default function CheckoutCancelledPage() {
  return (
    <Suspense fallback={<main style={{ minHeight: '100vh', background: 'var(--bg)' }} />}>
      <CheckoutCancelledContent />
    </Suspense>
  )
}

function CheckoutCancelledContent() {
  const query = useSearchParams()
  return query.get('rail') === 'dodo' ? <DodoReturn /> : <StripeReturn />
}

// Dodo uses the current account plan, independently of Stripe recovery.
async function subscriptionOnAccount(signal: AbortSignal) {
  const response = await fetch('/api/me/plan', { cache: 'no-store', signal })
  if (!response.ok) return 'unknown' as const
  const { plan, isPro, planReadFailed } = await response.json()
  if (planReadFailed || (!plan && isPro !== true)) return 'unknown' as const
  if (isPro === true || ['starter', 'basic', 'creator', 'pro', 'studio', 'business', 'autopilot', 'autopilot_pilot'].includes(plan)) return true
  return plan === 'free' ? false : 'unknown' as const
}

function useReturnVisit() {
  const [visit, setVisit] = useState(0)
  useEffect(() => {
    const check = () => setVisit(n => n + 1)
    window.addEventListener?.('focus', check)
    return () => window.removeEventListener?.('focus', check)
  }, [])
  return visit
}

// A Dodo revalida a oferta. Nem a sondagem de retomada nem os descontos da Stripe se aplicam aqui.
function DodoReturn() {
  const query = useSearchParams()
  const language = useInterfaceLanguage('avisos'), copy = voltaDosPlanosCopy(language)
  const tier = query.get('tier'), currency = query.get('currency')
  const plan = tier === 'starter' || tier === 'basic' || tier === 'pro' ? tier : null
  const visit = useReturnVisit()
  const [subscribed, setSubscribed] = useState<boolean | 'unknown' | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    setSubscribed(null)
    const timer = window.setTimeout(() => { controller.abort(); setSubscribed('unknown') }, RESUME_TIMEOUT_MS)
    void subscriptionOnAccount(controller.signal).catch(() => 'unknown' as const).then(value => {
      window.clearTimeout(timer)
      if (!controller.signal.aborted) setSubscribed(value)
    })
    return () => { controller.abort(); window.clearTimeout(timer) }
  }, [visit])
  if (subscribed) return <AccountReturn verify={subscribed === 'unknown'} />
  const retry = subscribed === false && plan && !query.has('pack') && query.get('billing') === 'monthly' && (currency === 'usd' || currency === 'inr')
    ? `/api/dodo/checkout?${currency === 'inr' ? 'price=india&' : ''}tier=${plan}`
    : null
  return <main className="pc vp">
    <header className="vp-topo"><span className="vp-marca"><KineoBrandIcon size={28} />Kineo</span></header>
    <div className="vp-meio">
      <section className="vp-historia"><h1>{copy.plano}</h1></section>
      <section className="vp-plano">
        {retry && plan && <><h2>{INDIVIDUAL_PLAN_NAMES[plan]}</h2>
          <p className="vp-preco"><strong>{currency === 'inr' ? formatInrMinor(INDIA_PRICES_INR_MINOR[plan]) : formatCheckoutMoney('usd', getTierPrice(plan, 'usd'))}</strong> <span>{copy.mes} · UPI</span></p></>}
        {retry && plan && <a className="vp-botao" href={retry}>{copy.ir.replace('{p}', INDIVIDUAL_PLAN_NAMES[plan])} · UPI</a>}
        <a className="vp-link" href="/pricing?billing=monthly#plans">{copy.todos}</a>
      </section>
    </div>
  </main>
}

function AccountReturn({ editor, verify }: { editor?: string | null; verify: boolean }) {
  const c = depoisDePagar(useInterfaceLanguage('avisos'))
  return <main className="pc vp" data-kineo="checkout-account">
    <header className="vp-topo"><Link href="/"><KineoBrandIcon size={28} />Kineo</Link></header>
    <div className="vp-meio">
      <section className="vp-historia"><h1>{verify ? c.confirming : c.existing}</h1>
        {verify && <p className="vp-ideia">{c.delay}</p>}</section>
      <section className="vp-plano">
        {editor && <Link className="vp-botao" replace href={editor}>{c.resume}</Link>}
        <Link className={editor ? 'vp-link' : 'vp-botao'} replace href={verify ? '/account?tab=billing&checkout=verify' : '/account?tab=billing'}>{c.account}</Link>
        <Link className="vp-link" href="/library">{c.library}</Link>
      </section>
    </div>
  </main>
}

function StripeReturn() {
  // KINEO-CHECKOUT-TRIAGE-2026-07-25 — the retry link was a bare <a href>: a
  // buyer who already abandoned once and taps it twice created two Stripe
  // sessions and saw no feedback at all in between.
  const checkout = useCheckoutLaunch('checkout_cancelled')
  const actor = useAccountActor()
  const episode = useEpisodeReturn(false)
  // KINEO-CANCEL-REASON-2026-08-03 — ver comentário no bloco do survey.
  const [reasonSent, setReasonSent] = useState<string | null>(null)
  const [trialResumeProbe, setTrialResumeProbe] = useState<{
    resolved: boolean
    reason: string | null
  }>({ resolved: false, reason: null })
  const searchParams = useSearchParams()
  const checkingEpisode = EPISODE_REVIEW_1212 && searchParams.has(attemptParam) && !episode.resolved
  const autopilotReturn = readAutopilotCheckoutReturn(searchParams)
  const fromPlanEntry = CAMINHO_DA_COMPRA_0312 === 'on' && searchParams.get('from') === 'home_plans'
  const rawTier = searchParams.get('tier')
  const savedPlanRelease = useSavedPlanRelease()
  const tier: CheckoutPlanTier = autopilotReturn
    ? 'autopilot'
    : rawTier === 'starter' || rawTier === 'pro'
      ? rawTier
      // KINEO-BUSINESS-84-2026-10-09 — quem desistiu do Business volta ao Business (antes caía em Creator: preço e retry errados).
      : rawTier === 'business'
        ? 'business'
        : 'basic'
  const billing = tier === 'autopilot' || tier === 'business'
    ? 'monthly'
    : searchParams.get('billing') === 'annual' ? 'annual' : 'monthly'
  // A return marker preserves intent; the checkout server still checks eligibility.
  const cardTrial = searchParams.get('trial') === '1' && rawTier === 'basic' && billing === 'monthly' && !autopilotReturn
  const intro = searchParams.get('intro') === '1' && billing === 'monthly' && (tier === 'starter' || tier === 'basic')
  const rawPromo = (searchParams.get('promo') ?? '').trim()
  const promo = /^[A-Za-z0-9_-]{1,64}$/.test(rawPromo) ? rawPromo : null
  const privatePackPromo = Boolean(promo?.toUpperCase().startsWith('KINEO5-')) && billing === 'monthly' && tier === 'basic'
  const introEligible = intro && billing === 'monthly' && (tier === 'starter' || tier === 'basic')
  const rawCurrency = searchParams.get('currency')
  // KINEO-USD-ONLY-2026-08-19 — a querystring pode trazer moeda de uma sessão
  // antiga; ignorada de propósito. Existe uma moeda só, e quem manda é o servidor.
  const checkoutCurrency: 'usd' = 'usd'
  void rawCurrency
  const regraDaCompra = useRegraDaCompra(), TIER_CREDITS = useCreditosDosPlanos(), custoDoFilme = useCustoDoFilme() // KINEO-CREDITO-POR-SEGUNDO-2612
  const planFitReturn = readPlanFitCheckoutReturn(searchParams, tier, checkoutCurrency, regraDaCompra)
  const planFitCheckoutOrigin = planFitReturn?.context.checkout_origin ?? 'standard'
  const planFitEngine = planFitReturn?.context.plan_fit_planned_engine ?? null
  const planFitMonthlyVideos = planFitReturn?.monthlyVideos ?? null
  const planFitSeconds = planFitReturn?.seconds ?? null
  const planFitSelectedTierMatches = planFitReturn?.selectedTierMatches ?? null
  const returnToWatermark = searchParams.get('return') === 'wm'
  const rawIntentCampaign = (searchParams.get('intent_campaign') ?? '').trim()
  const intentCampaign = /^[A-Za-z0-9._~-]{1,100}$/.test(rawIntentCampaign)
    ? rawIntentCampaign
    : null
  const retryParams = new URLSearchParams({ tier, billing })
  const editorAttempt = editorAttemptId(new URLSearchParams(searchParams.toString()))
  const planOptions = new URLSearchParams({ billing })
  if (intentCampaign) planOptions.set('intent_campaign', intentCampaign)
  if (editorAttempt) planOptions.set(editorParam, editorAttempt)
  const comparePlans = '/pricing?' + planOptions
  if (editorAttempt) retryParams.set(editorParam, editorAttempt)
  if (cardTrial) retryParams.set('trial', '1')
  if (intro) retryParams.set('intro', '1')
  if (promo) retryParams.set('promo', promo)
  if (returnToWatermark) retryParams.set('return', 'wm')
  if (intentCampaign) retryParams.set('intent_campaign', intentCampaign)
  for (const key of PLAN_FIT_RETRY_PARAM_KEYS) {
    const value = searchParams.get(key)
    if (value) retryParams.set(key, value)
  }
  if (fromPlanEntry && (tier === 'starter' || tier === 'basic' || tier === 'pro')) {
    retryParams.set('tap_origin', 'cancelled')
    retryParams.set('taps_to_checkout', '1')
  }
  const checkoutSelection = autopilotReturn?.selection ?? tier
  const isAutopilotReturn = autopilotReturn !== null
  const isAutopilotPilot = autopilotReturn?.kind === 'pilot'
  const planName = isAutopilotPilot
    ? 'Autopilot Pilot'
    : tier === 'autopilot'
      ? 'Autopilot'
      : tier === 'business' ? 'Business' // KINEO-BUSINESS-84-2026-10-09
      : tier === 'starter' ? 'Starter' : tier === 'pro' ? 'Studio' : 'Creator'
  // ═══════════════════════════════════════════════════════════════════════
  // KINEO-OBJECTION-HANDLER-2026-08-04 — ESTA TELA TINHA UMA TABELA DE PREÇOS
  // DIGITADA À MÃO, e a armadilha previsível aconteceu: horas depois de
  // KINEO-REGIONAL-PRICING-BR-2026-08-04 baixar o Starter brasileiro de
  // R$49,90 para R$24,90, o literal 'R$49,90' continuava aqui. A ÚNICA
  // superfície de recuperação do funil estava prestes a cobrar o dobro do
  // preço real de quem já tinha desistido uma vez. Agora tudo deriva de
  // lib/checkoutPricing (fonte única) com a região vinda do cancel_url.
  const priceRegion = coercePriceRegion(searchParams.get('region'))
  const money = (amountMinor: number) => formatCheckoutMoney(checkoutCurrency, amountMinor)
  const monthlyOf = (t: CheckoutTier) => money(getTierPrice(t, checkoutCurrency, priceRegion))
  const monthlyPrice = money(monthlyPriceMinor(tier, checkoutCurrency, priceRegion))
  const annualPrice = tier === 'autopilot' || tier === 'business' // KINEO-BUSINESS-84-2026-10-09: sem anual
    ? null
    : money(getAnnualPrice(tier, checkoutCurrency, priceRegion))
  const autopilotPilotPrice = money(AUTOPILOT_PILOT_PRICES[checkoutCurrency])
  // O 1º mês só existe onde REALMENTE existe desconto: na região `value` o
  // Starter não tem intro, e escrever "First month X" ali seria a diferença
  // entre uma página de preço e uma cobrança-surpresa.
  const introPrice =
    isRegionalTier(tier) && hasIntroOffer(tier, checkoutCurrency, priceRegion)
      ? money(getIntroPrice(tier, checkoutCurrency, priceRegion))
      : null
  // O 1º mês com desconto que o pagamento vai cobrar: só com o sim do servidor para esta pessoa, e nunca junto de outra oferta que voltou no link.
  const ofertas = useOfertasDaVolta()
  const primeiroMesAberto = ofertas.primeiroMes > 0
  // Em janeiro, quem paga em reais lê também o valor que o cartão vai mostrar.
  const emReais = ofertas.janeiro === true && searchParams.get('settle') === 'brl'
  const primeiroMesDe = (t: CheckoutTier): string => money(monthlyFirstMonthMinor(getTierPrice(t, checkoutCurrency, priceRegion), ofertas.primeiroMes)) +
    (emReais ? ` (${formatSettlementMoney('brl', monthlyFirstMonthMinor(planSettlementAmountMinor(t, 'monthly', 'brl', 0), ofertas.primeiroMes))})` : '')
  // O nosso próprio link de volta traz intro=1 no Starter e no Creator, de uma oferta que não existe mais: ele só cala o 1º mês onde ela ainda exista. Em janeiro o pagamento cobra a metade.
  const introAntigo = intro && !(ofertas.janeiro === true && introPrice === null)
  const primeiroMes = primeiroMesAberto && billing === 'monthly' && !promo && !introAntigo && !cardTrial && !isAutopilotReturn && monthlyFirstMonthCoversTier(tier)
    ? primeiroMesDe(tier as CheckoutTier)
    : null
  const todayPrice = cardTrial
    ? `${money(CARD_TRIAL_ENTRY_FEE_MINOR)} for ${CARD_TRIAL_DAYS} days`
    : isAutopilotPilot
    ? `${autopilotPilotPrice} once`
    : billing === 'annual' && annualPrice
    ? `${annualPrice}/year`
    : privatePackPromo
      ? null
      : introEligible && introPrice
        ? `${introPrice} today`
        : primeiroMes ? `${primeiroMes} for your first month` : `${monthlyPrice}/month`
  const renewalCopyBase = cardTrial
    ? `${CARD_TRIAL_GRANT_CREDITS} credits. Then ${monthlyPrice}/month after ${CARD_TRIAL_DAYS} days unless you cancel. First purchase only; eligibility is checked at checkout.`
    : isAutopilotPilot
    ? `One-time payment. Nothing renews; the pilot ends after ${AUTOPILOT_PILOT_DAYS} days.`
    : tier === 'autopilot'
      ? `Renews at ${monthlyPrice}/month. Cancel anytime.`
      : privatePackPromo
    ? `Renews at ${monthlyOf('basic')}/month in 30 days. Cancel anytime.`
    : introEligible
    ? `Renews at ${monthlyPrice}/month in 30 days. Cancel anytime.`
    : billing === 'annual' && annualPrice
      ? `Renews at ${annualPrice}/year. Your annual billing choice will be preserved.`
      : primeiroMes
        ? `Then ${monthlyPrice}/month. Cancel anytime.`
        : `Renews at ${monthlyPrice}/month in 30 days. Cancel anytime.`
  // KINEO-MOEDA-LOCAL-2026-09-09 — a sessão que a pessoa acabou de fechar nasceu
  // em reais (`settle=brl` no cancel_url). A tela de retorno diz o valor exato
  // em R$, em vez de deixar a pessoa achar que o cartão vai ser cobrado em dólar.
  const settleBrl = searchParams.get('settle') === 'brl' && tier !== 'autopilot' && !isAutopilotPilot
  const settleBrlLabel = settleBrl
    ? formatSettlementMoney('brl', tier === 'business'
      // KINEO-BUSINESS-84-2026-10-09 — o Business não tem linha BRL: a conversão parte do preço em USD (com 0 a tela diria R$ 0,00).
      ? planSettlementAmountMinor('business', 'monthly', 'brl', monthlyPriceMinor('business', 'usd'))
      : planSettlementAmountMinor(tier as CheckoutTier, billing === 'annual' ? 'annual' : 'monthly', 'brl', 0))
    : null
  const settleBrlFirst = settleBrl && primeiroMes
    ? `${formatSettlementMoney('brl', monthlyFirstMonthMinor(planSettlementAmountMinor(tier as CheckoutTier, 'monthly', 'brl', 0), ofertas.primeiroMes))} for your first month, then `
    : ''
  const renewalCopy = settleBrlLabel
    ? `${renewalCopyBase} Your card is charged in Brazilian reais: ${settleBrlFirst}${settleBrlLabel}/${billing === 'annual' ? 'year' : 'month'}.`
    : renewalCopyBase

  // ═══════════════════════════════════════════════════════════════════════
  // O DEGRAU MAIS BARATO QUE AINDA É UMA VENDA.
  // ═══════════════════════════════════════════════════════════════════════
  const cheaperTier: CheckoutTier | null = isAutopilotReturn
    ? null
    : tier === 'pro' ? 'basic' : tier === 'basic' ? 'starter' : null
  const cheaperIntro =
    cheaperTier && isRegionalTier(cheaperTier) && hasIntroOffer(cheaperTier, checkoutCurrency, priceRegion)
      ? money(getIntroPrice(cheaperTier, checkoutCurrency, priceRegion))
      : null
  const cheaperFirst = cheaperTier && !cheaperIntro && primeiroMesAberto ? primeiroMesDe(cheaperTier) : null
  const cheaperName = cheaperTier === 'starter' ? 'Starter' : 'Creator'
  const cheaperParams = new URLSearchParams({ tier: cheaperTier ?? 'starter', billing: 'monthly' })
  const settle = searchParams.get('settle')
  if (settle === 'brl' || settle === 'usd') {
    retryParams.set('currency', settle)
    cheaperParams.set('currency', settle)
  }
  if (cheaperIntro) cheaperParams.set('intro', '1')
  if (returnToWatermark) cheaperParams.set('return', 'wm')
  if (intentCampaign) cheaperParams.set('intent_campaign', intentCampaign)
  if (editorAttempt) cheaperParams.set(editorParam, editorAttempt)
  for (const key of PLAN_FIT_RETRY_PARAM_KEYS) {
    const value = searchParams.get(key)
    if (value) cheaperParams.set(key, value)
  }

  const cancelledPrimary = decideCheckoutCancelledPrimary({
    resolved: trialResumeProbe.resolved,
    resumeReason: trialResumeProbe.reason,
  })
  const [freeReturn, setFreeReturn] = useState<{ owner: string; attempt: string; href: string } | null>(null)
  const firstDeliveryHref = freeReturn && freeReturn.owner === actor && freeReturn.attempt === editorAttempt
    ? freeReturn.href : freeEditor
  useEffect(() => {
    if (cancelledPrimary !== 'first_delivery' || !actor || !editorAttempt) return
    const href = freeFilmAfterCheckout(new URLSearchParams({ [editorParam]: editorAttempt }), actor, firstDelivery.duration, freeEditor)
    setFreeReturn({ owner: actor, attempt: editorAttempt, href })
  }, [actor, editorAttempt, cancelledPrimary])
  const downshiftAvailable =
    cancelledPrimary === 'checkout' && !cardTrial && !isAutopilotReturn && cheaperTier !== null
  const prioritizeSavedPlan = shouldPrioritizeSavedPlan(savedPlanRelease || fromPlanEntry, rawTier, downshiftAvailable)
  const objectionCheckoutProduct = isAutopilotPilot
    ? 'autopilot_pilot'
    : isAutopilotReturn
      ? 'autopilot_subscription'
      : 'self_serve'

  const startSavedCheckout = () => {
    if (checkingEpisode) return
    const retryHref = autopilotReturn?.retryHref ?? episode.retry(`/api/stripe/checkout?${retryParams.toString()}`)
    const started = checkout.launch(checkoutSelection, retryHref, {
      tier,
      billing,
      checkout_product: autopilotReturn?.kind ?? 'self_serve',
      intro,
      private_offer: privatePackPromo,
    })
    if (!started) return
    if (editorAttempt) refreshCartoonRetry(retryHref, actor)
    trackEvent(isAutopilotPilot ? 'autopilot_pilot_checkout_retry_clicked' : `${tier}_checkout_retry_clicked`, {
      tier,
      billing,
      checkout_product: autopilotReturn?.kind ?? 'self_serve',
      intro,
      private_offer: privatePackPromo,
      return_to_watermark: returnToWatermark,
      intent_campaign: intentCampaign,
      checkout_origin: planFitCheckoutOrigin,
      plan_fit_engine: planFitEngine,
      plan_fit_monthly_videos: planFitMonthlyVideos,
      plan_fit_seconds: planFitSeconds,
    })
    trackCheckoutClick(checkoutSelection)
  }

  const startDownshiftCheckout = (placement: 'primary' | 'objection' | 'alternative') => {
    if (!cheaperTier || checkingEpisode) return
    const cheaperHref = episode.retry(`/api/stripe/checkout?${cheaperParams.toString()}`)
    const started = checkout.launch(cheaperTier, cheaperHref, {
      tier: cheaperTier,
      billing: 'monthly',
      intro: Boolean(cheaperIntro),
      private_offer: false,
      checkout_origin: 'checkout_cancelled_downshift',
    })
    if (!started) return
    if (editorAttempt) refreshCartoonRetry(cheaperHref, actor)
    const metadata = {
      from_tier: tier,
      to_tier: cheaperTier,
      placement,
      intro: Boolean(cheaperIntro),
      monthly_price_minor: getTierPrice(cheaperTier, checkoutCurrency, priceRegion),
      return_to_watermark: returnToWatermark,
      intent_campaign: intentCampaign,
      checkout_origin: planFitCheckoutOrigin,
      plan_fit_engine: planFitEngine,
      plan_fit_monthly_videos: planFitMonthlyVideos,
      plan_fit_seconds: planFitSeconds,
    }
    trackEvent('checkout_downshift_offer_clicked', metadata)
    trackEvent('checkout_downgrade_offer_clicked', metadata)
    trackCheckoutClick(cheaperTier)
  }

  // KINEO-UMA-SUPERFICIE-0912 — esta aba acabou de voltar da Stripe (Cancel): nas próximas telas, só o banner de retomada.
  useEffect(() => { marcarStripeAberta0912() }, [])

  const visit = useReturnVisit()
  // The passive recovery endpoint already owns the financial and trial truth.
  // Reusing its explicit reason keeps this page from inventing a second
  // eligibility rule. Failures fall back to the established checkout recovery.
  useEffect(() => {
    const controller = new AbortController()
    if (visit) setTrialResumeProbe({ resolved: false, reason: null })
    // A stalled response or JSON body must not hide the manual retry forever.
    const timeout = window.setTimeout(() => {
      controller.abort()
      setTrialResumeProbe({ resolved: true, reason: null })
    }, RESUME_TIMEOUT_MS)

    void fetch('/api/stripe/checkout/resume', {
      cache: 'no-store',
      credentials: 'same-origin',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return null
        const payload = await response.json() as { reason?: unknown }
        if (payload?.reason === 'dismissed') {
          // A dismissed reminder skips the subscription check. Read the same
          // passive decision as Pricing, without requesting a checkout.
          const status = await fetch('/api/stripe/checkout/resume?surface=pricing', {
            cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
          })
          return status.ok ? await status.json() : { reason: 'profile_unavailable' }
        }
        return payload
      })
      .then((payload) => {
        if (controller.signal.aborted) return
        setTrialResumeProbe({
          resolved: true,
          reason: typeof payload?.reason === 'string' ? payload.reason : null,
        })
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setTrialResumeProbe({ resolved: true, reason: null })
      })
      .finally(() => window.clearTimeout(timeout))

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [actor, visit])

  useEffect(() => {
    if (cancelledPrimary !== 'first_delivery') return
    trackEvent('checkout_cancelled_trial_delivery_offered', {
      tier,
      billing,
      version: firstDelivery.version,
      target_engine: 'seedance',
      target_duration: firstDelivery.duration,
    })
  }, [cancelledPrimary, tier, billing])

  useEffect(() => {
    if (!downshiftAvailable || !cheaperTier) return
    trackEvent('checkout_downshift_offer_viewed', {
      from_tier: tier,
      to_tier: cheaperTier,
      monthly_price_minor: getTierPrice(cheaperTier, checkoutCurrency, priceRegion),
      return_to_watermark: returnToWatermark,
      intent_campaign: intentCampaign,
      checkout_origin: planFitCheckoutOrigin,
      plan_fit_engine: planFitEngine,
      plan_fit_monthly_videos: planFitMonthlyVideos,
      plan_fit_seconds: planFitSeconds,
    })
  }, [downshiftAvailable, cheaperTier, tier, checkoutCurrency, priceRegion, returnToWatermark, intentCampaign, planFitCheckoutOrigin, planFitEngine, planFitMonthlyVideos, planFitSeconds])

  useEffect(() => {
    trackEvent('checkout_cancelled', {
      tier,
      billing,
      checkout_product: autopilotReturn?.kind ?? 'self_serve',
      intro,
      private_offer: privatePackPromo,
      return_to_watermark: returnToWatermark,
      intent_campaign: intentCampaign,
      checkout_origin: planFitCheckoutOrigin,
      plan_fit_engine: planFitEngine,
      plan_fit_monthly_videos: planFitMonthlyVideos,
      plan_fit_seconds: planFitSeconds,
      plan_fit_selected_tier_matches: planFitSelectedTierMatches,
    })
  }, [tier, billing, autopilotReturn?.kind, intro, privatePackPromo, returnToWatermark, intentCampaign, planFitCheckoutOrigin, planFitEngine, planFitMonthlyVideos, planFitSeconds, planFitSelectedTierMatches])

  const clicouFilmeGratis = () => trackEvent('checkout_cancelled_trial_delivery_clicked', {
    tier,
    billing,
    version: firstDelivery.version,
    target_engine: 'seedance',
    target_duration: firstDelivery.duration,
  })

  if (cancelledPrimary === 'account') {
    const active = trialResumeProbe.reason === 'already_subscribed'
    const editor = active ? episode.href ?? purchasedEditorHref(new URLSearchParams(searchParams.toString()), actor) : null
    return <AccountReturn editor={editor} verify={!active} />
  }

  if (voltaSimples2512(new URLSearchParams(searchParams.toString()), { autopilot: isAutopilotReturn, episodio: searchParams.has(attemptParam), planoSobMedida: planFitReturn !== null, primeiroMesAntigo: introPrice !== null })) {
    const moeda = searchParams.get('settle') === 'brl' ? 'brl' : 'usd'
    const valor = (n: number) => moeda === 'brl' ? formatSettlementMoney(moeda, n) : money(n)
    const preco = ofertas.estado === 'lido' ? precoDaVolta2512({ tier: tier as CheckoutTier, anual: billing === 'annual', region: priceRegion, moeda, ofertas }) : null
    return <VoltaDosPlanos tier={tier} plano={planName} creditos={TIER_CREDITS[tier]} anual={billing === 'annual'} dono={actor ?? null}
      esperando={ofertas.estado === 'lendo' || cancelledPrimary === 'checking'} oferta={preco?.oferta ?? 'unknown'}
      hoje={preco && valor(preco.hoje)} depois={preco?.depois ? valor(preco.depois) : null}
      gratis={cancelledPrimary === 'first_delivery' ? { href: firstDeliveryHref, clicou: clicouFilmeGratis } : null}
      menor={downshiftAvailable ? { nome: cheaperName, ir: () => startDownshiftCheckout('alternative') } : null}
      ocupado={checkout.pending !== null} erro={checkout.error} continuar={startSavedCheckout} planos={comparePlans + '#plans'} />
  }

  return (
    <main className="pc vp" data-volta="especial">
      <header className="vp-topo"><Link href="/">Kineo</Link></header>
      <div className="vp-meio">
        <div className="vp-historia">
          <h1>
            {cancelledPrimary === 'first_delivery' ? 'You can try Kineo before deciding.' : 'Payment was not completed.'}
          </h1>
          <p className="vp-ideia">Your card was not charged if checkout was not completed.</p>
          {!isAutopilotReturn && !cardTrial && !searchParams.has(attemptParam) && editorAttempt && <CartoonCheckoutBack key={editorAttempt} />}
          {checkingEpisode && <p role="status">Finding your episode…</p>}
          {episode.href && (
            <a href={episode.href} className="inline-flex min-h-11 items-center px-3 font-semibold underline">Back to your episode</a>
          )}
          {/* KINEO-STUDIO50-2026-09-22 — quem acabou de desistir do checkout é exatamente a coorte da oferta. */}
          <Studio50OfferBanner surface="cancelled" />
          {/* KINEO-AVULSO-290-2CHECKOUT-0111 — quem acabou de voltar da Stripe sem pagar ganha a saída "só um filme, US$ 2,90,
              sem assinatura". O servidor decide (pagou/usou/nunca abriu checkout = nada); fora do caso o card é null. */}
          <Offer290RescueCard surface="cancelled" />
          <p className="vp-so">
            {cancelledPrimary === 'first_delivery'
              ? `Your included ${firstDelivery.duration}s film is still available.` /* KINEO-CANCELADO-SEM-MOTOR-1211 */
              : 'Your selected plan is saved below.'}
          </p>
        </div>
        <div className="vp-plano">
          {cancelledPrimary === 'checking' ? (
            <p role="status" style={{ margin: 0, minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted2)', fontSize: '0.85rem', fontWeight: 750 }}>
              Checking your included trial…
            </p>
          ) : cancelledPrimary === 'first_delivery' ? (
            <>
              <p style={{ fontSize: '0.92rem', color: 'var(--text)', fontWeight: 850, margin: 0 }}>
                Use what is already included — no card
              </p>
              <p style={{ fontSize: '0.82rem', color: 'var(--muted2)', margin: '6px 0 14px', lineHeight: 1.55 }}>
                Your trial covers this {firstDelivery.duration}s film ({custoDoFilme('cinematic_ai', true, firstDelivery.duration)} credits). Nothing starts until you choose Generate.
              </p>
              <Link
                href={firstDeliveryHref}
                onClick={clicouFilmeGratis}
                className="vp-botao"
              >
                Build my {firstDelivery.duration}s film →
              </Link>
              <p style={{ margin: '10px 0 0', fontSize: '0.78rem', color: 'var(--muted2)', textAlign: 'center', fontWeight: 600 }}>
                No card · no automatic charge · your saved plan stays available
              </p>
            </>
          ) : (
            <>
          {prioritizeSavedPlan ? (
            <SavedPlanActions actionLabel={fromPlanEntry ? planAction(planName) : undefined} plan={planName} billing={billing} smallerPlan={cheaperName}
              pending={checkingEpisode || checkout.pending !== null} error={checkout.error}
              onContinue={startSavedCheckout} onSmallerPlan={() => startDownshiftCheckout('alternative')} />
          ) : downshiftAvailable && cheaperTier ? (
            <div data-checkout-downshift-primary="true">
              <h2>Start smaller · same clean exports</h2>
              <p className="vp-ideia">
                {cheaperName} — {cheaperFirst ? `${cheaperFirst} for your first month` : `${monthlyOf(cheaperTier)}/month`}
              </p>
              <p className="vp-so">
                {cheaperFirst && `Then ${monthlyOf(cheaperTier)}/month. `}Keep the same watermark-free 9:16 MP4 exports with fewer videos per month. Upgrade whenever you need more.
              </p>
              {planFitReturn && (
                <p style={{ margin: '0 0 14px', padding: '10px 12px', borderRadius: 11, border: '1px solid rgba(98,179,255,.24)', background: 'rgba(41,151,255,.065)', color: 'var(--muted2)', fontSize: '0.78rem', lineHeight: 1.5 }}>
                  Your original {planName} goal stays saved. This smaller plan is a lighter starting point.
                </p>
              )}
              <a
                href="/pricing"
                aria-disabled={checkingEpisode || checkout.pending !== null}
                onClick={(e) => {
                  e.preventDefault()
                  startDownshiftCheckout('primary')
                }}
                className="vp-botao" aria-busy={checkingEpisode || checkout.pending !== null || undefined}
              >
                {checkout.pending !== null ? 'Opening secure checkout…' : `Start ${cheaperName} — ${cheaperFirst ? `${cheaperFirst} first month` : `${monthlyOf(cheaperTier)}/month`} →`}
              </a>
              <a
                href="/pricing"
                aria-disabled={checkingEpisode || checkout.pending !== null}
                onClick={(e) => {
                  e.preventDefault()
                  startSavedCheckout()
                }}
                className="vp-calmo" aria-busy={checkingEpisode || checkout.pending !== null || undefined}
              >
                Keep {planName}{todayPrice && ` — ${todayPrice}`}
              </a>
              {privatePackPromo && <p style={{ color: 'var(--muted2)', textAlign: 'center' }}>{renewalCopy}</p>}
              {checkout.error && (
                <p role="alert" style={{ marginTop: 10, fontSize: '0.8rem', color: '#ff6b6b', fontWeight: 700, textAlign: 'center' }}>
                  {checkout.error}
                </p>
              )}
              <p style={{ marginTop: 10, fontSize: '0.8rem', color: 'var(--muted2)', textAlign: 'center', fontWeight: 600 }}>
                7-day money-back guarantee · cancel anytime in one click
              </p>
            </div>
          ) : (
            <>
          {tier === 'starter' && billing === 'monthly' && !cardTrial && !promo && !introPrice &&
            !isAutopilotReturn && !returnToWatermark && !checkingEpisode ? <StarterRetryTerms /> : <>
            <p style={{ fontSize: '0.92rem', color: 'var(--text)', fontWeight: 700, margin: 0 }}>{planName}{todayPrice && ` — ${todayPrice}`}</p>
            <p style={{ fontSize: '0.82rem', color: 'var(--muted2)', margin: '4px 0 14px', lineHeight: 1.5 }}>{renewalCopy}</p>
          </>}
          {planFitReturn && (
            <div
              aria-label="Saved Plan Fit goal"
              style={{ margin: '0 0 14px', padding: '12px 13px', borderRadius: 12, border: '1px solid rgba(98,179,255,.26)', background: 'rgba(41,151,255,.075)' }}
            >
              <p style={{ margin: 0, color: '#62b3ff', fontSize: '0.69rem', fontWeight: 900, letterSpacing: '.09em', textTransform: 'uppercase' }}>
                Matched to the video you just made
              </p>
              <p style={{ margin: '5px 0 0', color: 'var(--text)', fontSize: '0.9rem', fontWeight: 850, lineHeight: 1.4 }}>
                {planFitReturn.monthlyVideos} × {planFitReturn.seconds}s {planFitReturn.engineLabel} video{planFitReturn.monthlyVideos === 1 ? '' : 's'}/month
              </p>
              <p style={{ margin: '4px 0 0', color: 'var(--muted2)', fontSize: '0.77rem', lineHeight: 1.5 }}>
                {planFitReturn.selectedTierMatches
                  ? `${planName} was recommended to cover this exact publishing goal.`
                  : 'This selected plan is one step below the recommendation for the full goal.'}
              </p>
            </div>
          )}
          {/* KINEO-CHECKOUT-TRIAGE-2026-07-25 — the visible href must NOT be the
              checkout API: prefetch, middle-click and link scanners follow it and
              bypass the latch entirely. The real destination stays in
              checkout.launch(); the href is only the no-JS / new-tab fallback. */}
          <a
            href="/pricing"
            aria-disabled={checkingEpisode || checkout.pending !== null}
            onClick={(e) => {
              e.preventDefault()
              startSavedCheckout()
            }}
            className="vp-botao" aria-busy={checkingEpisode || checkout.pending !== null || undefined}
          >
            {checkout.pending !== null
              ? 'Opening secure checkout…'
              : planFitReturn
                ? `Continue with ${planName} for this goal →`
                : fromPlanEntry ? planAction(planName) : 'Try secure checkout again →'}
          </a>
          {checkout.error && (
            <p role="alert" style={{ marginTop: 10, fontSize: '0.8rem', color: '#ff6b6b', fontWeight: 700, textAlign: 'center' }}>
              {checkout.error}
            </p>
          )}
          {/* KINEO-CHECKOUT-REASSURANCE-2026-08-03 — a garantia estava em toda a
              jornada MENOS aqui, na página onde o hesitante aterrissa. */}
          <p style={{ marginTop: 10, fontSize: '0.8rem', color: 'var(--muted2)', textAlign: 'center', fontWeight: 600 }}>
            {isAutopilotPilot
              ? 'Secure Stripe checkout · one-time payment · no auto-renew'
              : '7-day money-back guarantee · cancel anytime in one click'}
          </p>
            </>
          )}
            </>
          )}
        {cancelledPrimary === 'checkout' && <SegundoNaVolta0201 surface="cancelled" />}
        <div
          id={CHECKOUT_CANCEL_OBJECTION_TARGET_ID}
          style={{ marginTop: 16, display: cancelledPrimary === 'checkout' ? undefined : 'none' }}
          aria-hidden={cancelledPrimary !== 'checkout'}
        >
          <CheckoutCancelObjectionTelemetry
            active={cancelledPrimary === 'checkout' && reasonSent === null}
            tier={tier}
            billing={billing}
            checkoutProduct={objectionCheckoutProduct}
            downshiftAvailable={downshiftAvailable}
          />
          {reasonSent === null ? (
            /* KINEO-ATAQUE-CHECKOUT-3011 [dono 30/11: "Sim pode ser tudo junto"] — a pergunta "O que faltou?" (Preço · Quero testar antes ·
               Só estava olhando · Outro motivo) no lugar dos 4 chips de 03/08, que tiveram 0 respostas. Grava checkout_exit_reason uma vez
               por sessão de checkout. "Preço" e "Só estava olhando" abrem as mesmas respostas de antes (too_expensive / just_looking);
               "Quero testar antes" mostra o convite do filme grátis; "Outro motivo" pede uma frase opcional. */
            /* Só monta depois de a tela decidir pelo modo compra: escondida em 'checking', gravaria um "viu" falso e roubaria a vez da
               pergunta do modo filme incluído (revisor independente 30/11, achado 1). */
            cancelledPrimary === 'checkout' ? <PerguntaSaidaCheckout origem="volta" tier={tier} billing={billing} onMotivo={(motivo) => {
              if (motivo === 'preco') setReasonSent('too_expensive')
              if (motivo === 'so_olhando') setReasonSent('just_looking')
            }} /> : null
          ) : (
            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
              {reasonSent === 'too_expensive' && (
                cardTrial ? (
                  <>
                    <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: 'var(--text)' }}>
                      Your trial starts at {money(CARD_TRIAL_ENTRY_FEE_MINOR)}.
                    </p>
                    <p style={{ margin: '6px 0 12px', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.55 }}>
                      {renewalCopy} You can review the full price before paying.
                    </p>
                    <Link href={comparePlans + '#plans'} className="vp-link">
                      Review plans and billing →
                    </Link>
                  </>
                ) : isAutopilotReturn ? (
                  isAutopilotPilot ? (
                    <>
                      <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: 'var(--text)' }}>
                        The pilot is the smallest done-for-you step.
                      </p>
                      <p style={{ margin: '6px 0 12px', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.55 }}>
                        If you want a lower price, compare the self-serve plans instead. You make each
                        video yourself; Kineo still handles the script, voiceover, footage and captions.
                      </p>
                      <Link
                        href="/pricing"
                        onClick={() => trackEvent('autopilot_pilot_self_serve_clicked', { reason: 'too_expensive' })}
                        className="vp-botao"
                      >
                        Compare self-serve plans →
                      </Link>
                    </>
                  ) : (
                    <>
                      <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: 'var(--text)' }}>
                        Try the same Autopilot for one week.
                      </p>
                      <p style={{ margin: '6px 0 12px', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.55 }}>
                        {AUTOPILOT_PILOT_DAYS} Shorts published to your YouTube channel, one per day,
                        for {autopilotPilotPrice} once. No subscription and no auto-renewal.
                      </p>
                      <a
                        href="/pricing#autopilot"
                        onClick={(e) => {
                          e.preventDefault()
                          const started = checkout.launch(
                            'autopilot_pilot',
                            '/api/stripe/checkout?pack=autopilot_pilot',
                            { sku: 'autopilot_pilot', source: 'autopilot_cancelled_price_objection' },
                          )
                          if (!started) return
                          trackEvent('autopilot_cancelled_pilot_clicked', { from_tier: 'autopilot' })
                          trackCheckoutClick('autopilot_pilot')
                        }}
                        className="vp-botao"
                      >
                        {checkout.pending !== null ? 'Opening secure checkout…' : `Start the ${AUTOPILOT_PILOT_DAYS}-day pilot →`}
                      </a>
                    </>
                  )
                ) : cheaperTier ? (
                  <>
                    <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: 'var(--text)' }}>
                      Then start one step down.
                    </p>
                    <p style={{ margin: '6px 0 12px', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.55 }}>
                      {cheaperName} is {cheaperIntro ?? cheaperFirst ? `${cheaperIntro ?? cheaperFirst} for your first month, then ` : ''}
                      {monthlyOf(cheaperTier)}/month. Same watermark-free 9:16 MP4, fewer videos per month.
                      You can move up anytime.
                    </p>
                    <a
                      href="/pricing"
                      onClick={(e) => {
                        e.preventDefault()
                        startDownshiftCheckout('objection')
                      }}
                      className="vp-botao"
                    >
                      {checkout.pending !== null ? 'Opening secure checkout…' : `Start ${cheaperName} instead →`}
                    </a>
                  </>
                ) : (
                  <>
                    <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: 'var(--text)' }}>
                      Then don&apos;t pay yet.
                    </p>
                    <Link
                      href="/create/film"
                      onClick={() => trackEvent('checkout_free_path_clicked', { tier, reason: 'too_expensive' })}
                      className="vp-botao"
                    >
                      Back to Studio →
                    </Link>
                  </>
                )
              )}

              {reasonSent === 'which_plan' && (
                isAutopilotReturn ? (
                  <>
                    <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: 'var(--text)' }}>
                      Pilot and monthly are the same done-for-you workflow.
                    </p>
                    <ul style={{ margin: '8px 0 12px', padding: '0 0 0 18px', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.7 }}>
                      <li><strong style={{ color: 'var(--text)' }}>Pilot {autopilotPilotPrice} once</strong> — {AUTOPILOT_PILOT_DAYS} Shorts, one per day, then it ends.</li>
                      <li><strong style={{ color: 'var(--text)' }}>Autopilot {monthlyPrice}/mo</strong> — one Short every day until you pause or cancel.</li>
                    </ul>
                    <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: 'var(--muted2)', lineHeight: 1.55 }}>
                      Both connect to your YouTube channel and handle script, voiceover, footage,
                      captions, title, description and upload.
                    </p>
                    <Link
                      href="/pricing#autopilot"
                      onClick={() => trackEvent('autopilot_cancelled_compare_clicked', { checkout_product: autopilotReturn.kind })}
                      style={{ display: 'block', textAlign: 'center', textDecoration: 'none', padding: '11px 14px', borderRadius: 12, fontSize: '0.85rem', fontWeight: 900, color: '#fff', background: 'linear-gradient(135deg, #2997ff, #1d6fe0)' }}
                    >
                      Compare both Autopilot options →
                    </Link>
                  </>
                ) : (
                  <>
                    <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: 'var(--text)' }}>
                      They only differ in how many Shorts you get.
                    </p>
                    <ul style={{ margin: '8px 0 12px', padding: '0 0 0 18px', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.7 }}>
                      <li><strong style={{ color: 'var(--text)' }}>Starter {monthlyOf('starter')}/mo</strong> — posting a few times a week.</li>
                      <li><strong style={{ color: 'var(--text)' }}>Creator {monthlyOf('basic')}/mo</strong> — posting every day.</li>
                      <li><strong style={{ color: 'var(--text)' }}>Studio {monthlyOf('pro')}/mo</strong> — several channels at once.</li>
                    </ul>
                    <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: 'var(--muted2)', lineHeight: 1.55 }}>
                      Every paid plan exports the same clean, watermark-free 9:16 MP4. Start low — upgrading
                      takes one click and nothing is lost.
                    </p>
                    <Link
                      href={comparePlans + '#plans'}
                      onClick={() => trackEvent('checkout_compare_plans_clicked', { tier, billing })}
                      style={{ display: 'block', textAlign: 'center', textDecoration: 'none', padding: '11px 14px', borderRadius: 12, fontSize: '0.85rem', fontWeight: 900, color: '#fff', background: 'linear-gradient(135deg, #2997ff, #1d6fe0)' }}
                    >
                      Compare all plans side by side →
                    </Link>
                  </>
                )
              )}

              {reasonSent === 'had_questions' && (
                <>
                  <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: 'var(--text)' }}>
                    The two we get most:
                  </p>
                  {isAutopilotReturn ? (
                    <>
                      <p style={{ margin: '8px 0 0', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.6 }}>
                        <strong style={{ color: 'var(--text)' }}>Do I have to upload?</strong> No. You connect
                        your YouTube channel once; Kineo handles the title, description and upload.
                      </p>
                      <p style={{ margin: '8px 0 12px', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.6 }}>
                        <strong style={{ color: 'var(--text)' }}>{isAutopilotPilot ? 'Does the pilot renew?' : 'Can I cancel?'}</strong>{' '}
                        {isAutopilotPilot
                          ? `No. It is a one-time payment and ends after ${AUTOPILOT_PILOT_DAYS} days.`
                          : 'Yes. Pause or cancel whenever you want from your dashboard.'}
                      </p>
                    </>
                  ) : (
                    <>
                      <p style={{ margin: '8px 0 0', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.6 }}>
                        <strong style={{ color: 'var(--text)' }}>Can I cancel?</strong> One click from your
                        dashboard, anytime — and the first 7 days are money-back.
                      </p>
                      <p style={{ margin: '8px 0 12px', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.6 }}>
                        <strong style={{ color: 'var(--text)' }}>Is it really watermark-free?</strong> Yes. Paid
                        plans export a clean 9:16 MP4 you upload straight to Shorts, TikTok and Reels.
                      </p>
                    </>
                  )}
                  <a
                    href={`mailto:support@usekineo.com?subject=${encodeURIComponent('Question before I subscribe')}&body=${encodeURIComponent('Hi Joseph,\n\nI stopped at checkout because I had a question:\n\n')}`}
                    onClick={() => trackEvent('checkout_question_email_clicked', { tier })}
                    style={{ display: 'block', textAlign: 'center', textDecoration: 'none', padding: '11px 14px', borderRadius: 12, fontSize: '0.85rem', fontWeight: 900, color: '#fff', background: 'linear-gradient(135deg, #2997ff, #1d6fe0)' }}
                  >
                    Ask Joseph directly →
                  </a>
                </>
              )}

              {reasonSent === 'just_looking' && (
                <>
                  <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: 'var(--text)' }}>
                    Fair — then look at the product, not the price.
                  </p>
                  {isAutopilotReturn ? (
                    <p style={{ margin: '6px 0 12px', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.55 }}>
                      See the exact daily workflow, what Kineo publishes, and the one-time pilot
                      before deciding. You do not need to reopen checkout to compare them.
                    </p>
                  ) : cardTrial && (
                    <p style={{ margin: '6px 0 12px', fontSize: '0.82rem', color: 'var(--muted2)', lineHeight: 1.55 }}>
                      You can return to Studio to review your idea. Starting this Creator trial requires payment.
                    </p>
                  )}
                  <Link
                    href={isAutopilotReturn ? '/pricing#autopilot' : '/create/film'}
                    onClick={() => trackEvent(
                      isAutopilotReturn ? 'autopilot_cancelled_details_clicked' : 'checkout_free_path_clicked',
                      { tier, reason: 'just_looking' },
                    )}
                    className="vp-botao"
                  >
                    {isAutopilotReturn ? 'See how Autopilot works →' : 'Back to Studio →'}
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
        {/* KINEO-ATAQUE-CHECKOUT-3011 — quem ainda tem o filme incluído vê esta tela no modo first_delivery (o bloco acima fica escondido);
            a pergunta aparece aqui também, porque é exatamente a coorte que fecha a Stripe sem tentar. */}
        {cancelledPrimary === 'first_delivery' && <PerguntaSaidaCheckout origem="volta" tier={tier} billing={billing} />}
        </div>
      </div>
      <div className="vp-pe">
          <Link
            href={episode.plansHref ?? (cancelledPrimary === 'first_delivery'
              ? '/studio'
              : isAutopilotReturn
                ? '/pricing#autopilot'
                : comparePlans)}
          >
            {cancelledPrimary === 'first_delivery' ? '← Back to studio' : '← Go back to pricing'}
          </Link>
          <a href="mailto:support@usekineo.com" style={{ color: 'var(--muted2)', textDecoration: 'none', fontWeight: 600 }}>Contact support</a>
      </div>
    </main>
  )
}
