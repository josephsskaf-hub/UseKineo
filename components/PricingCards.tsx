'use client'

// Push #036 — 3-card pricing grid (Free / Basic / Pro) for embedding on
// Step 1 of /generate. Visual style matches /pricing exactly so the user
// sees the same brand. The /pricing route still owns the canonical billing
// experience (current credits, FAQ, billing portal) — this is just the
// in-flow nudge below the prompt textarea.
//
// Push #114 — CTAs post to /api/stripe/checkout instead of hardcoded hosted
// links. Since KINEO-USD-ONLY-2026-08-19, that server route charges USD for
// every country; this component must never promise BRL or local conversion.
// It is rendered for signed-in users, so a 401 means the session expired and
// the flow falls back to /login.

import { PLAN_SWITCH_EMPTY, fetchPlanSwitchState, planSwitchErrorText, planSwitchLabel, type PlanSwitchState, type SwitchableTier } from '@/lib/growth/planSwitch'
import { confirmAndSwitchBusiness, confirmAndSwitchPlan, planSwitchNeedsRefresh, type PlanSwitchOutcome, type PlanSwitchTier } from '@/lib/growth/planSwitch' // KINEO-TROCA-BUSINESS-2026-10-10
import TrocaDePlano2712, { type PortaDaTroca } from '@/components/pricing/TrocaDePlano2712' // TROCA-BONITA-2712
import { useUiCopy } from '@/components/InterfaceLanguage' // TROCA-SOBE-E-DESCE-2612
import { useEffect, useRef, useState } from 'react'
import { PLANS } from '@/lib/pricing'
import {
  // KINEO-PILOT-99-2026-07-26 — este grid não tinha NENHUMA presença de
  // Autopilot: o SKU de maior ARPU do produto era invisível para quem está
  // literalmente no meio do fluxo de criar um vídeo.
  AUTOPILOT_PILOT_DAYS,
  AUTOPILOT_PILOT_PRICES,
  AUTOPILOT_PRICES,
  CURRENCY_DISPLAY,
  // KINEO-REGIONAL-PRICING-2026-08-04 — TIER_PRICES/INTRO_PRICES não são mais
  // lidos direto: as tabelas não sabem a região do visitante. getTierPrice /
  // getIntroPrice / hasIntroOffer são o ponto único.
  coercePriceRegion,
  formatCheckoutMoney,
  getIntroPrice,
  getTierPrice,
  hasIntroOffer,
  type CheckoutCurrency,
  type CheckoutTier,
  type PriceRegion,
} from '@/lib/checkoutPricing'
// KINEO-PRICING-V6-2026-08-19 — contagens de vídeo derivadas (grant ÷ custo do
// motor). Ver o bloco "QUANTOS FILMES O PLANO REALMENTE FAZ" em
// lib/marketingPrice.ts: as taglines deste grid prometiam 150/200 créditos e
// "1 Hollywood film" com a tabela da V3B congelada dentro de literais.
import {
  bestCostPerFilm,
  CHECKOUT_CURRENCY_DISCLOSURE,
  CREATOR_CINEMATIC_FILMS,
  STUDIO_CINEMATIC_FILMS,
  STUDIO_HOLLYWOOD_FILMS,
  videosPerMonth,
} from '@/lib/marketingPrice'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import OneTimeItemOffer from '@/components/OneTimeItemOffer' // KINEO-COMPRA-AVULSA-2410 — this grid is mounted by GenerateClient on Step 1.
import RegionalFirstPack from '@/components/RegionalFirstPack'
import {
  INLINE_PRICING_DWELL_MS,
  INLINE_PRICING_RETRY_MS,
  INLINE_PRICING_VISIBLE_RATIO,
  createInlinePricingDecisionRecorder,
  createInlinePricingDwellController,
} from '@/lib/growth/inlinePricingDecision'
import { CARD_TRIAL_LIVE, CARD_TRIAL_SECONDARY_LABEL } from '@/lib/checkoutPricing'
import { AUTOPILOT_PUBLIC } from '@/lib/autopilotPublic' // KINEO-AUTOPILOT-FORA-2026-10-09

const inlinePricingDecisionRecorder = createInlinePricingDecisionRecorder({
  transport: (eventName, metadata) => trackClosedEvent(eventName, metadata),
})

function browserSessionStorage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

function browserSchedule(callback: () => void, delayMs: number): () => void {
  const timer = window.setTimeout(callback, delayMs)
  return () => window.clearTimeout(timer)
}

// Push #078 — feature copy now derives from lib/pricing.ts so credit
// counts can't drift between the homepage, /pricing, and this in-flow
// upgrade card.
const FREE_FEATURES = [
  '3 Fast Mode renders included',
  'Stock footage + AI voiceover',
  'Auto-captions',
  'Watermark-free MP4 output',
]

const STARTER_FEATURES = (regra: RegraDoCredito) => [
  // KINEO-FILME-GRATIS-15S-2026-09-29 — contagem em Seedance 1.5 (o motor de stock saiu do catálogo público).
  `${videosPerMonth('starter', 'cinematic_ai', regra)} Standard films/month (60 s)`,
  'AI writes script + voiceover',
  'Auto-captions pipeline',
  'Download watermark-free MP4',
  'Video library',
]

// ⚠️ KINEO-PRICING-V6-2026-08-19 — A LINHA "1 Hollywood film every month —
// included" MORREU AQUI, e não por estilo: ela virou IMPOSSÍVEL. O filme
// Hollywood custa 150 créditos (creditCostFor('cinematic_hollywood')) e o
// Creator passou a conceder 90. Vender um plano dizendo que ele inclui algo
// que o servidor recusa com 402 é a pior classe de erro de copy que existe —
// o cliente só descobre depois de pagar. Quem quer o filme Hollywood precisa
// do Studio (180 créditos), e é lá que a promessa foi parar.
// Os números agora saem de videosPerMonth(): grant do plano ÷ custo do motor,
// calculado na hora, das mesmas constantes que o servidor debita.
const BASIC_FEATURES = (regra: RegraDoCredito) => [
  `~${videosPerMonth('basic', 'cinematic_ai', regra)} Standard films/month`,
  'AI writes script + voiceover',
  'Auto-captions pipeline',
  'Download watermark-free MP4',
  'Video library',
]

// KINEO-PRICING-V6-2026-08-19 — o Studio é o plano que FECHA um filme
// Hollywood (180 ≥ 150). A promessa que estava no card errado veio para cá.
const PRO_FEATURES = (regra: RegraDoCredito) => [
  `${STUDIO_HOLLYWOOD_FILMS} Kling 4.0 film/month or ~${videosPerMonth('pro', 'cinematic_ai', regra)} Standard films/month`,
  'Standard and Kling 4.0 films',
  'AI writes script + voiceover',
  'Auto-captions pipeline',
  'Download watermark-free MP4',
  'Video library',
]

export default function PricingCards({
  intentCampaign,
}: {
  intentCampaign?: string | null
}) {
  const regra = useRegraDaCompra() // KINEO-CREDITO-POR-SEGUNDO-2612
  const valueAnchorRef = useRef<HTMLParagraphElement | null>(null)
  // KINEO-CHECKOUT-TRIAGE-2026-07-25 — antes: `purchasing` era só useState, sem
  // trava síncrona, e `error` NUNCA era setado (UI morta). Um clique duplo
  // antes do repaint criava duas sessões Stripe e uma falha de rede não
  // mostrava absolutamente nada. useCheckoutLaunch resolve os dois.
  const checkout = useCheckoutLaunch('generate_step_1')
  const purchasing = checkout.pending
  const [displayCurrency, setDisplayCurrency] = useState<CheckoutCurrency | null>(null)
  // KINEO-REGIONAL-PRICING-2026-08-04 — região é INDEPENDENTE da moeda (um
  // visitante nigeriano é usd + value). Começa em 'standard' e só desce se o
  // /api/geo disser o contrário: o default seguro é mostrar o preço cheio,
  // porque prometer $4.99 e cobrar $9.90 é uma quebra de promessa e o
  // contrário é só uma surpresa boa.
  const [displayRegion, setDisplayRegion] = useState<PriceRegion>('standard')
  const error = checkout.error
  // Push #171 — show a clear "already subscribed" banner instead of
  // silently redirecting to /generate on duplicate purchase attempts.
  const [alreadySubscribed, setAlreadySubscribed] = useState(false)
  // KINEO-TROCA-DE-PLANO-2026-09-09 — assinante troca de plano aqui, sem checkout.
  const [planSwitch, setPlanSwitch] = useState<PlanSwitchState>(PLAN_SWITCH_EMPTY)
  const [switching, setSwitching] = useState<PlanSwitchTier | null>(null)
  const [switchNotice, setSwitchNotice] = useState<string | null>(null)
  const [unfinishedSwitch, setUnfinishedSwitch] = useState<SwitchableTier | null>(null) // TROCA-SOBE-E-DESCE-2612
  const ui = useUiCopy()
  const caixaDaTroca = useRef<PortaDaTroca | null>(null) // TROCA-BONITA-2712 — a pergunta da troca, desenhada. Sem ela, a do navegador
  /** Estes cartões ficam embaixo da caixa em que a pessoa escreve: enquanto ela vê como acabou, a tela lê o saldo novo. Ao fechar, ela continua o texto dela. */
  function mostraComoAcabou(result: PlanSwitchOutcome) {
    void caixaDaTroca.current?.termina(result)
    if (result.status === 'done') window.dispatchEvent(new Event('creditsChanged'))
  }
  useEffect(() => {
    let alive = true
    void fetchPlanSwitchState().then((s) => { if (alive) setPlanSwitch(s) })
    return () => { alive = false }
  }, [])
  async function handleSwitchPlan(tier: SwitchableTier) {
    if (switching || planSwitch.tier === tier) return
    const name = PLANS[tier].name
    // KINEO-TROCA-BUSINESS-2026-10-10 — descida do Business: vale na renovação, sem rateio; a prévia diz a data e os números.
    if (planSwitch.tier === 'business') {
      setSwitching(tier)
      setSwitchNotice(null)
      void trackEvent('plan_switch_clicked', { from: planSwitch.tier, to: tier, status: planSwitch.status, surface: 'generate_step_1' })
      const result = await confirmAndSwitchBusiness({ tier, planName: name, ref: planSwitch.ref, ui, confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? window.confirm(text) })
      setSwitching(null)
      mostraComoAcabou(result)
      if (result.status === 'cancelled') return
      if (result.status === 'done') setPlanSwitch({ ...planSwitch, tier: result.tier })
      if (result.status === 'error' && planSwitchNeedsRefresh(result.error)) setPlanSwitch(await fetchPlanSwitchState())
      setSwitchNotice(result.notice)
      return
    }
    setSwitching(tier)
    setSwitchNotice(null)
    // TROCA-SOBE-E-DESCE-2612 — a confirmação mostra os créditos que o servidor vai dar, e a troca vale só para a assinatura desta tela
    const result = await confirmAndSwitchPlan({
      state: planSwitch, tier, planName: name, monthlyUsd: priceFor(tier), unfinished: unfinishedSwitch, ui: ui,
      confirm: (text, asked) => caixaDaTroca.current?.pergunta(text, asked) ?? window.confirm(text),
      onConfirmed: () => { void trackEvent('plan_switch_clicked', { from: planSwitch.tier, to: tier, status: planSwitch.status, surface: 'generate_step_1' }) },
    })
    setSwitching(null)
    mostraComoAcabou(result)
    if (result.status === 'cancelled') return
    setUnfinishedSwitch(result.status === 'error' ? result.unfinished : null)
    if (result.status === 'done') {
      setPlanSwitch({ ...planSwitch, tier: result.tier })
      setSwitchNotice(`Done — you are now on ${name}. Credits: ${result.credits}.`)
      return
    }
    setSwitchNotice(ui(planSwitchErrorText(result.error)))
    if (planSwitchNeedsRefresh(result.error)) setPlanSwitch(await fetchPlanSwitchState())
  }
  // Push #077 — pricing card selected state. Card click selects (does NOT
  // trigger Stripe); CTA button click navigates to Stripe.
  // KINEO-SPRINT-OFFER-2026-07-14 — default selection moved Pro → Creator so
  // this in-flow grid agrees with /pricing and the 0-credit modal (Creator =
  // the one primary plan everywhere).
  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'basic' | 'pro' | null>('basic')

  useEffect(() => {
    const target = valueAnchorRef.current
    if (!target || typeof IntersectionObserver === 'undefined') return

    const storage = browserSessionStorage()
    const record = () => inlinePricingDecisionRecorder.recordOnce(storage)
    let currentEntry: IntersectionObserverEntry | null = null
    const dwellController = createInlinePricingDwellController({
      record,
      schedule: browserSchedule,
      dwellMs: INLINE_PRICING_DWELL_MS,
      retryDelayMs: INLINE_PRICING_RETRY_MS,
    })
    const currentSample = () => ({
      isIntersecting: Boolean(currentEntry?.isIntersecting),
      intersectionRatio: currentEntry?.intersectionRatio ?? 0,
      documentVisible: document.visibilityState === 'visible',
      targetConnected: target.isConnected,
    })
    const observer = new IntersectionObserver((entries) => {
      currentEntry = entries.find((entry) => entry.target === target) ?? null
      dwellController.update(currentSample())
    }, { threshold: [INLINE_PRICING_VISIBLE_RATIO] })
    const handleVisibility = () => dwellController.update(currentSample())

    observer.observe(target)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      dwellController.stop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  // PUSH #74 — display the same server-selected currency the customer will
  // see in Stripe. Checkout still resolves currency independently and never
  // trusts the browser. Keeping this null until /api/geo responds prevents a
  // misleading USD flash for Brazilian and Indian visitors.
  useEffect(() => {
    let cancelled = false

    void fetch('/api/geo', { cache: 'no-store', credentials: 'same-origin' })
      .then(async (response) => {
        if (!response.ok) throw new Error('geo_lookup_failed')
        const data = await response.json() as { currency?: string; region?: string }
        const currency: CheckoutCurrency =
          'usd' // KINEO-USD-ONLY-2026-08-19
        const region = coercePriceRegion(data.region)
        if (cancelled) return
        setDisplayCurrency(currency)
        setDisplayRegion(region)
        void trackEvent('inline_pricing_currency_resolved', {
          display_currency: currency,
          currency_label: CURRENCY_DISPLAY[currency].label,
          price_region: region,
          pricing_surface: 'generate_step_1',
        })
      })
      .catch(() => {
        if (!cancelled) setDisplayCurrency('usd')
      })

    return () => {
      cancelled = true
    }
  }, [])

  // Push #173 — use direct GET navigation to bypass iOS Safari async block.
  // The server-side GET handler creates the Stripe session and issues a 302
  // redirect, so no fetch/await is needed here and the user gesture is
  // preserved across all browsers including mobile Safari.
  // KINEO-TRIAL-1DOLAR-LIGADO-2026-09-07 — a porta do $1 (7 dias no Creator). O
  // servidor (CARD_TRIAL_ENABLED) e quem decide: has_paid cai no checkout normal.
  function handleTrial() {
    const started = checkout.launch('basic', '/api/stripe/checkout?tier=basic&billing=monthly&trial=1&intent_campaign=trial_1usd_app', {
      tier: 'basic',
      pricing_surface: 'generate_step_1',
      card_trial: true,
    })
    if (!started) return
    void trackEvent('pricing_trial_1usd_clicked', { tier: 'basic', surface: 'app_cards' })
  }
  function handleBuy(tier: CheckoutTier) {
    if (planSwitch.subscribed && (tier === 'starter' || tier === 'basic' || tier === 'pro')) { void handleSwitchPlan(tier); return }
    // KINEO-PRICING-V6-2026-08-19 — NÃO EXISTE MAIS 1º MÊS COM DESCONTO
    // (INTRO_PRICES == TIER_PRICES). O `&intro=1` continua sendo enviado de
    // propósito: o servidor calcula o amount_off e ele dá zero, então o
    // parâmetro é inofensivo e o link segue idêntico ao das outras telas. Se
    // um dia um intro voltar a existir em checkoutPricing.ts, esta tela o
    // concede sozinha — e o rótulo acende via hasIntroOffer().
    // KINEO-REGIONAL-PRICING-2026-08-04 — `intent=1` continua indo sempre. Na
    // região `value` o Starter não tem desconto (amountOff = 0) e o servidor
    // ignora o parâmetro sozinho; mandar mesmo assim mantém o link idêntico ao
    // de qualquer outra tela e evita que uma região resolvida errado no client
    // apague um desconto que o servidor CONCEDERIA. A região nunca viaja na
    // URL: quem decide é o header de IP no servidor.
    const introParam = tier === 'starter' || tier === 'basic' ? '&intro=1' : ''
    const campaignParam = intentCampaign
      ? `&intent_campaign=${encodeURIComponent(intentCampaign)}`
      : ''
    // ═══ KINEO-TRIAL-CARTAO-2026-08-20 ═══════════════════════════════════
    // Quem ainda não é cliente entra pela SEMANA GRÁTIS, não pela compra
    // direta. O cartão é pedido agora, a cobrança só no dia 8 — e a pessoa
    // escolhe AQUI qual plano será cobrado, que é o que elimina a surpresa
    // (surpresa no dia da cobrança = contestação de cartão = conta Stripe em
    // risco). Anual não entra: quem assina um ano não está testando.
    // Trial só no Creator (decisão do fundador): no Starter a pessoa testaria
    // com 80 créditos para assinar um plano de 40 — e $7 não cobre o custo do
    // trial. O servidor também recusa, então link adulterado não fura.
    // Trial com cartão desligado no servidor (ver CARD_TRIAL_ENABLED em
    // app/api/stripe/checkout). O parâmetro não faz mal — o servidor ignora —
    // mas o BOTÃO não pode prometer semana grátis enquanto isso estiver off.
    const trialParam = ''
    const started = checkout.launch(tier, `/api/stripe/checkout?tier=${tier}${introParam}${campaignParam}${trialParam}`, {
      tier,
      pricing_surface: 'generate_step_1',
    })
    if (!started) return
    void trackEvent('inline_pricing_checkout_clicked', {
      tier,
      display_currency: displayCurrency ?? 'resolving',
      price_region: displayRegion,
      displayed_price_minor: displayCurrency ? getTierPrice(tier, displayCurrency, displayRegion) : null,
      displayed_intro_price_minor:
        displayCurrency && (tier === 'starter' || tier === 'basic')
          ? getIntroPrice(tier, displayCurrency, displayRegion)
          : null,
      intro: (tier === 'starter' || tier === 'basic') &&
        (!displayCurrency || hasIntroOffer(tier, displayCurrency, displayRegion)),
      pricing_surface: 'generate_step_1',
    })
  }

  // KINEO-PILOT-99-2026-07-26 — Autopilot e o piloto de 7 dias não passam por
  // handleBuy: o piloto é ?pack= (compra única) e o Autopilot não tem intro.
  function handleBuyAutopilot(sku: 'autopilot' | 'autopilot_pilot') {
    const url = sku === 'autopilot_pilot'
      ? '/api/stripe/checkout?pack=autopilot_pilot'
      : '/api/stripe/checkout?tier=autopilot'
    const started = checkout.launch(sku, url, { sku, pricing_surface: 'generate_step_1' })
    if (!started) return
    void trackEvent('inline_pricing_checkout_clicked', {
      tier: sku,
      display_currency: displayCurrency ?? 'resolving',
      displayed_price_minor: displayCurrency
        ? (sku === 'autopilot_pilot'
          ? AUTOPILOT_PILOT_PRICES[displayCurrency]
          : AUTOPILOT_PRICES[displayCurrency])
        : null,
      displayed_intro_price_minor: null,
      intro: false,
      pricing_surface: 'generate_step_1',
    })
  }

  function priceFor(tier: CheckoutTier): string {
    return displayCurrency
      ? formatCheckoutMoney(displayCurrency, getTierPrice(tier, displayCurrency, displayRegion))
      : '—'
  }

  function introNoteFor(tier: 'starter' | 'basic'): string {
    if (!displayCurrency) return 'Checking the USD first-month price…'
    const renewal = formatCheckoutMoney(displayCurrency, getTierPrice(tier, displayCurrency, displayRegion))
    // KINEO-REGIONAL-PRICING-2026-08-04 — na região `value` o Starter não tem
    // 1º mês com desconto: o preço de lista JÁ é o preço de entrada. Escrever
    // "First month X — renews at Y" com X == Y não é falso, mas insinua um
    // desconto que a fatura não vai mostrar. Aqui a frase muda de forma.
    if (!hasIntroOffer(tier, displayCurrency, displayRegion)) {
      return `${renewal}/mo from day one — no intro trick, cancel anytime`
    }
    const intro = formatCheckoutMoney(displayCurrency, getIntroPrice(tier, displayCurrency, displayRegion))
    return `First month ${intro} — renews at ${renewal}/mo in 30 days, cancel anytime`
  }

  return (
    <section className="mt-8">
      <div className="text-center mb-5">
        <div
          className="font-black uppercase tracking-widest mb-1"
          style={{ fontSize: '0.62rem', color: 'var(--blue, #2997ff)' }}
        >
          Pricing
        </div>
        <h2
          className="font-black tracking-tight"
          style={{ fontSize: '1.35rem', color: 'var(--text)' }}
        >
          Choose your plan
        </h2>
        <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>
          {CHECKOUT_CURRENCY_DISCLOSURE}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl px-4 py-3 text-sm mb-4 mx-auto"
          style={{
            maxWidth: 720,
            background: 'rgba(255,107,107,.08)',
            border: '1px solid rgba(255,107,107,.35)',
            color: '#f5f5f7',
          }}
        >
          {error}
        </div>
      )}

      <TrocaDePlano2712 porta={caixaDaTroca} noMeioDoFilme />
      {switchNotice && (
        <div className="rounded-xl px-4 py-3 text-sm mb-4 mx-auto text-center" style={{ maxWidth: 720, background: 'rgba(41,151,255,.06)', border: '1px solid rgba(41,151,255,.25)', color: '#2997ff', fontWeight: 700 }} data-testid="plan-switch-notice">{switchNotice}</div>
      )}
      {/* Push #171 — already subscribed info banner */}
      {alreadySubscribed && (
        <div
          className="rounded-xl px-4 py-4 text-sm mb-4 mx-auto text-center"
          style={{
            maxWidth: 720,
            background: 'rgba(41,151,255,.06)',
            border: '1px solid rgba(41,151,255,.25)',
          }}
        >
          <p style={{ color: 'var(--blue, #2997ff)', fontWeight: 800 }}>✅ You already have an active subscription!</p>
          <p style={{ color: '#86868b', marginTop: 4, fontSize: '0.75rem' }}>
            Your plan is active. Credits may still be syncing.
          </p>
          <a
            href="/studio"
            style={{
              display: 'inline-block',
              marginTop: 10,
              background: '#f5f5f7',
              color: '#000',
              borderRadius: 980,
              padding: '6px 16px',
              fontWeight: 800,
              fontSize: '0.8rem',
              textDecoration: 'none',
            }}
          >
            Go to Dashboard →
          </a>
        </div>
      )}

      {/* ═══ KINEO-CUSTO-POR-FILME-2026-08-21 ═══════════════════════════════
          A ÂNCORA. Ela vem ANTES dos cards de propósito.

          O que a grade fazia até hoje: abria com três preços mensais e três
          quantidades de CRÉDITO. Para saber o que estava comprando, a pessoa
          tinha de dividir créditos pelo custo do motor — um número que a
          página nem mostra — e depois comparar o resultado com uma referência
          que a página também não dá. Duas contas de cabeça, zero referência,
          na tela que pede cartão.

          Sem âncora, "$15/mês" é comparado com o único número que a pessoa tem
          à mão: OUTRAS ASSINATURAS ($15 é caro perto de um streaming). Com
          âncora, ele é comparado com o que ela pagaria para ter o mesmo Short
          feito — e aí a conta vira outra. Isso ataca exatamente o vazamento
          que o fundador já cravou em 19/08: preço/percepção de valor.

          ⚠️ O NÚMERO DE $30 A $75 NÃO É CHUTE E NÃO PODE VIRAR CHUTE. É a
          faixa de mercado de edição de Short avulso. Se um dia isso for
          contestado, a saída é medir de novo ou tirar a frase — NUNCA
          aumentar o número para a comparação ficar mais bonita. Selo honesto é
          ativo de marca (CLAUDE.md); isto vale para preço de terceiro também.

          ⚠️ POR QUE UMA VEZ SÓ, E NÃO EM CADA CARD: ver o bloco
          KINEO-CUSTO-POR-FILME em lib/marketingPrice.ts — na V6 o custo por
          filme é quase idêntico nos três planos, então card a card este número
          exporia que o plano do meio é o pior negócio da grade. Uma âncora
          contra o mercado ajuda; três âncoras contra si mesmas atrapalham. */}
      <p
        ref={valueAnchorRef}
        className="mx-auto text-center"
        style={{
          maxWidth: '42rem',
          marginBottom: 18,
          fontSize: '0.9rem',
          lineHeight: 1.6,
          color: '#86868b',
        }}
      >
        From <strong style={{ color: '#f5f5f7' }}>{bestCostPerFilm(regra)} per finished film</strong> — script,
        voiceover, karaoke captions, soundtrack and edit included.{' '}
        <span style={{ color: '#6e6e73' }}>A freelance editor charges $30–75 for one Short.</span>
      </p>

      {/* KINEO-TERCEIRA-SUPERFICIE-2026-09-07 — a MESMA peça de /pricing e da
          tela pós-filme, na terceira superfície e a mais larga das três.
          Medido em 07/09 (30 dias, por PESSOA, coorte IN/NG/PK/BD/KE):
            · /pricing ..................... 46 pessoas
            · tela pós-filme ............... 45 pessoas
            · as duas juntas ............... 70 pessoas  ← o que subiu às 13:47
            · ESTE grid (generate_step_1) .. 78 pessoas
            · união das três ............... 86 pessoas
          16 pessoas passam por AQUI e nunca tocam nas outras duas. Montar a
          peça neste grid leva o alcance de 70 para 86 sem mudar um preço.
          A decisão inteira (país, gate, copy, evento) mora no componente. */}
      <RegionalFirstPack surface="studio_step1" />

      {/* Push #339 — 3-card layout: Spark + Basic + Pro. */}
      <div className="grid mx-auto gap-4 grid-cols-1 md:grid-cols-3" style={{ maxWidth: '62rem' }}>

        {/* KINEO-SPRINT-OFFER-2026-07-14 — Starter tagline was 2 pricing
            generations stale ("50 Fast-Mode Shorts"); synced to V3C (25
            credits). Intro renewal spelled out via renewNote.
            KINEO-PRICING-V6-2026-08-19 — e ficou stale de novo (25 → 40). O
            padrão é claro: tagline com número digitado envelhece a cada
            reprice. As três agora saem de PLANS.*.credits (= TIER_CREDITS). */}
        <PlanCard
          tier="starter"
          name={PLANS.starter.name}
          price={priceFor('starter')}
          period="/ month"
          renewNote={introNoteFor('starter')}
          tagline={`${creditosDoPlano('starter', regra)} credits/month — ${videosPerMonth('starter', 'cinematic_ai', regra)} Standard films of 60 s (more if shorter), with AI voiceover.`}
          features={STARTER_FEATURES(regra)}
          selected={selectedPlan === 'starter'}
          onSelect={() => setSelectedPlan('starter')}
          cta={{
            label:
              purchasing === 'starter' || switching === 'starter'
                ? 'Loading…'
                : (planSwitchLabel(planSwitch, 'starter', PLANS.starter.name) ?? 'Continue with Starter'),
            onClick: () => handleBuy('starter'),
            loading: purchasing === 'starter',
          }}
        />

        {/* KINEO-PRICING-V6-2026-08-19 — era "$24.90/150cr, 1 Hollywood film
            included". Os três números morreram: Creator é $15/90cr e 90 não
            paga um Hollywood de 150. Ver BASIC_FEATURES acima. */}
        {/* KINEO-SPRINT-OFFER-2026-07-14 — Creator is the highlighted primary
            ("Most Popular", matching /pricing); intro renewal explicit. */}
        <PlanCard
          tier="basic"
          name={PLANS.basic.name}
          price={priceFor('basic')}
          period="/ month"
          renewNote={introNoteFor('basic')}
          tagline={`${PLANS.basic.credits} credits/month — about ${videosPerMonth('basic', 'cinematic_ai', regra)} AI-generated films every month.`}
          features={BASIC_FEATURES(regra)}
          badge="Most Popular"
          highlight
          selected={selectedPlan === 'basic'}
          onSelect={() => setSelectedPlan('basic')}
          cta={{
            label:
              purchasing === 'basic'
                ? 'Loading…'
                // KINEO-TRIAL-CARTAO-2026-08-20 — a semana grátis é a oferta
                // do Creator e precisa estar NO BOTÃO. É o único plano com
                // trial, e é assim que ele vira o degrau óbvio da escada.
                : (planSwitchLabel(planSwitch, 'basic', PLANS.basic.name) ?? (selectedPlan === 'basic'
                  ? 'Continue with Creator'
                  : PLANS.basic.cta)),
            onClick: () => handleBuy('basic'),
            loading: purchasing === 'basic',
          }}
          secondary={planSwitch.subscribed || !CARD_TRIAL_LIVE ? null : { label: CARD_TRIAL_SECONDARY_LABEL, onClick: handleTrial, testId: 'creator-trial-1usd-app' }}
        />

        {/* KINEO-PRICING-V6-2026-08-19 — 200 → 180 créditos ($29). É o único
            plano que fecha um filme Hollywood (150), então é aqui que essa
            promessa vive agora. */}
        {/* KINEO-SPRINT-OFFER-2026-07-14 — badge/highlight moved to Creator. */}
        <PlanCard
          tier="pro"
          name={PLANS.pro.name}
          price={priceFor('pro')}
          period="/ month"
          tagline={`Premium Kling engine + ${PLANS.pro.credits} credits — up to ${videosPerMonth('pro', 'cinematic_ai', regra)} AI or ~${STUDIO_CINEMATIC_FILMS} cinematic Shorts/month.`}
          features={PRO_FEATURES(regra)}
          selected={selectedPlan === 'pro'}
          onSelect={() => setSelectedPlan('pro')}
          cta={{
            label:
              purchasing === 'pro'
                ? 'Loading…'
                : (planSwitchLabel(planSwitch, 'pro', PLANS.pro.name) ?? (selectedPlan === 'pro'
                  ? 'Continue with Studio'
                  : PLANS.pro.cta)),
            onClick: () => handleBuy('pro'),
            loading: purchasing === 'pro',
          }}
        />
      </div>

      <OneTimeItemOffer surface="generate_paywall" checkout={checkout} />{/* KINEO-COMPRA-AVULSA-2410 — one-off choice beside the active pre-video plans, with the same checkout latch. */}

      {/* ══════════════════════════════════════════════════════════════════
          KINEO-PILOT-99-2026-07-26 — AUTOPILOT BAND.

          Everything above sells credits: the user still has to show up and
          make the video. 82% of activated users made exactly one and never
          came back, so for most of the people reading this grid the credits
          are not the bottleneck — the showing up is. This band is the only
          place in the /generate flow that offers the other product.

          Deliberately a band, not a 4th card: $299 dropped into a row that
          tops out at the Studio price reads as a typo (e na V6, com o teto em
          $29, o contraste ficou ainda mais violento). The $99 pilot is the entry.
          ══════════════════════════════════════════════════════════════════ */}
      {/* KINEO-AUTOPILOT-FORA-2026-10-09 — a faixa só aparece com o Autopilot na vitrine (lib/autopilotPublic.ts). */}
      {AUTOPILOT_PUBLIC ? (
      <div
        className="mx-auto mt-5 rounded-2xl p-5 sm:p-6"
        style={{
          maxWidth: '62rem',
          background: 'linear-gradient(135deg, rgba(41,151,255,0.07) 0%, #161618 60%)',
          border: '1px solid rgba(41,151,255,0.32)',
        }}
      >
        <div className="text-[0.62rem] font-black uppercase tracking-widest" style={{ color: 'var(--blue, #2997ff)' }}>
          Or don&apos;t make the video yourself
        </div>
        <h3 className="mt-1.5 font-black tracking-tight" style={{ fontSize: '1.1rem', color: 'var(--text)' }}>
          Autopilot — we publish to your YouTube channel for you
        </h3>
        <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text2)' }}>
          You connect your channel once. We write, render, caption and upload one
          Short a day — script, voiceover, footage, title, description. You do
          nothing. A human editing agency charges USD $495/month for 16 Shorts, or
          USD $2,400/month for 30. Autopilot is{' '}
          {displayCurrency ? formatCheckoutMoney(displayCurrency, AUTOPILOT_PRICES[displayCurrency]) : '—'}/month
          for 30 — about $9.97 a Short.
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => handleBuyAutopilot('autopilot_pilot')}
            disabled={purchasing !== null}
            className="w-full rounded-xl py-3.5 sm:py-3 text-sm font-black sm:flex-1"
            style={{
              background: '#2997ff',
              color: '#fff',
              border: 'none',
              cursor: purchasing !== null ? 'wait' : 'pointer',
              opacity: purchasing !== null ? 0.7 : 1,
            }}
          >
            {purchasing === 'autopilot_pilot'
              ? 'Loading…'
              : `Try it ${AUTOPILOT_PILOT_DAYS} days — ${displayCurrency ? formatCheckoutMoney(displayCurrency, AUTOPILOT_PILOT_PRICES[displayCurrency]) : '—'} once`}
          </button>
          <button
            type="button"
            onClick={() => handleBuyAutopilot('autopilot')}
            disabled={purchasing !== null}
            className="w-full rounded-xl py-3.5 sm:py-3 text-sm font-black sm:w-[220px]"
            style={{
              background: 'transparent',
              color: 'var(--blue, #2997ff)',
              border: '1px solid rgba(41,151,255,0.55)',
              cursor: purchasing !== null ? 'wait' : 'pointer',
              opacity: purchasing !== null ? 0.7 : 1,
            }}
          >
            {purchasing === 'autopilot' ? 'Loading…' : 'Go monthly instead'}
          </button>
        </div>
        <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>
          The pilot is {AUTOPILOT_PILOT_DAYS} Shorts published to your channel, one per
          day, at the time you pick. One-time payment, no auto-renew — it ends on its
          own after {AUTOPILOT_PILOT_DAYS} days and the videos are yours.
        </p>
      </div>
      ) : null}
    </section>
  )
}

function PlanCard({
  tier,
  name,
  price,
  period,
  renewNote,
  tagline,
  features,
  badge,
  highlight,
  selected,
  onSelect,
  cta,
  secondary,
}: {
  tier: 'free' | 'starter' | 'basic' | 'pro'
  name: string
  price: string
  period: string
  renewNote?: string
  tagline: string
  features: string[]
  badge?: string
  highlight?: boolean
  selected?: boolean
  onSelect?: () => void
  cta: { label: string; onClick: () => void; loading?: boolean } | null
  // KINEO-TRIAL-1DOLAR-LIGADO-2026-09-07 — segunda porta abaixo do CTA (o $1 do Creator).
  secondary?: { label: string; onClick: () => void; testId?: string } | null
}) {
  const isPaid = tier === 'starter' || tier === 'basic' || tier === 'pro'
  const isSelected = !!selected

  function background(): string {
    if (isSelected) return '#1d1d1f'
    if (highlight) return '#1d1d1f'
    return '#161618'
  }
  function border(): string {
    if (isSelected) return '2px solid #2997ff'
    // ONDA5 #10 (14/08) — o recomendado era cinza #48484a: nao parecia
    // recomendado. Agora e a mesma linguagem do /pricing: borda azul + glow.
    if (highlight) return '2px solid #2997ff'
    return '1px solid #2a2a2d'
  }
  function shadow(): string {
    if (isSelected) return '0 0 28px rgba(41,151,255,0.18)'
    if (highlight) return '0 0 0 1px rgba(41,151,255,.35), 0 24px 60px -24px rgba(41,151,255,.5)'
    return 'none'
  }

  return (
    <div
      role={isPaid ? 'button' : undefined}
      tabIndex={isPaid ? 0 : undefined}
      aria-pressed={isPaid ? isSelected : undefined}
      onClick={() => {
        // Push #261 — card click goes directly to checkout (1-click flow).
        // Previously clicking the card only selected it visually; the user
        // had to click the CTA button separately. Now both the card and the
        // button trigger checkout immediately.
        if (isPaid && cta) cta.onClick()
      }}
      onKeyDown={(e) => {
        if (!isPaid || !cta) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          cta.onClick()
        }
      }}
      className="rounded-2xl p-6 relative overflow-hidden flex flex-col transition-all duration-200"
      style={{
        background: background(),
        border: border(),
        boxShadow: shadow(),
        cursor: isPaid ? 'pointer' : 'default',
      }}
      onMouseEnter={(e) => {
        if (!isPaid || isSelected) return
        e.currentTarget.style.borderColor = '#48484a'
        e.currentTarget.style.background = '#1d1d1f'
        e.currentTarget.style.boxShadow = 'none'
      }}
      onMouseLeave={(e) => {
        if (!isPaid || isSelected) return
        e.currentTarget.style.background = background()
        e.currentTarget.style.border = border()
        e.currentTarget.style.boxShadow = shadow()
      }}
    >
      {badge && !isSelected && (
        <div
          // ONDA5 #10 (14/08) — pill flutuante no topo, igual ao /pricing
          // (antes ficava DENTRO do card, canto direito).
          className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-black whitespace-nowrap"
          style={{ background: '#2997ff', color: '#fff', boxShadow: '0 6px 20px -6px rgba(41,151,255,.85)' }}
        >
          {badge}
        </div>
      )}
      {isSelected && (
        <div
          className="absolute top-4 right-4 flex items-center justify-center rounded-full"
          style={{
            width: 26, height: 26,
            background: '#2997ff',
            color: '#FFFFFF',
            boxShadow: 'none',
          }}
          aria-label="Selected"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      <div className="mb-4">
        <div
          className="text-xs font-black uppercase tracking-widest mb-2"
          style={{ color: highlight ? 'var(--blue, #2997ff)' : 'var(--muted)' }}
        >
          {name}
        </div>
        <div className="flex items-end gap-1 mb-1">
          <span className="font-black" style={{ fontSize: '2.1rem', color: 'var(--text)', lineHeight: 1 }}>
            {price}
          </span>
          <span className="text-xs pb-1" style={{ color: 'var(--muted)' }}>
            {period}
          </span>
        </div>
        {renewNote && (
          <p className="text-xs mb-1" style={{ color: 'var(--blue, #2997ff)', fontWeight: 700 }}>
            {renewNote}
          </p>
        )}
        <p className="text-xs" style={{ color: 'var(--muted)' }}>
          {tagline}
        </p>
      </div>

      <div className="flex flex-col gap-2 mb-5 flex-1">
        {features.map((f) => (
          <div key={f} className="flex items-start gap-2 text-xs">
            <span style={{ color: 'var(--blue, #2997ff)', fontSize: '0.75rem', marginTop: 2 }}>✓</span>
            <span style={{ color: 'var(--text2)' }}>{f}</span>
          </div>
        ))}
      </div>

      {cta ? (
        <button
          onClick={(e) => {
            e.stopPropagation()
            cta.onClick()
          }}
          disabled={cta.loading}
          // Push #052 — bump mobile tap-target above the 44px minimum
          // (py-3.5 → ~46px tall) without changing desktop density.
          className="w-full rounded-xl py-3.5 sm:py-3 text-sm font-black"
          style={{
            background: '#f5f5f7',
            color: '#000',
            boxShadow: 'none',
            border: 'none',
            cursor: cta.loading ? 'wait' : 'pointer',
            opacity: cta.loading ? 0.7 : 1,
          }}
        >
          {cta.label}
        </button>
      ) : (
        <div
          className="w-full text-center rounded-xl py-3.5 sm:py-3 text-sm font-bold"
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid var(--border)',
            color: 'var(--muted2)',
          }}
        >
          Current plan
        </div>
      )}
      {cta && secondary ? (
        <button
          type="button"
          data-testid={secondary.testId}
          onClick={(e) => {
            e.stopPropagation()
            secondary.onClick()
          }}
          className="mt-2 w-full rounded-xl py-2.5 text-[13px] font-bold"
          style={{ background: 'rgba(41,151,255,0.08)', border: '1px solid rgba(41,151,255,0.4)', color: '#7cc0ff', cursor: 'pointer' }}
        >
          {secondary.label}
        </button>
      ) : null}
    </div>
  )
}
