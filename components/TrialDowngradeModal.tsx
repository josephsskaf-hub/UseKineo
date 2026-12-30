'use client'

import { useMensagem } from '@/components/Maestro2912'

import { useStudioCheckoutPlanStep } from '@/components/pricing/StudioCheckoutPlanStep1012'
import { useMetadeDeJaneiro } from '@/components/pricing/usePrimeiroMes'
import { monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'
import { downgradePlanStepPrice } from '@/lib/growth/studioCheckoutPlanStep1012'

// Nome e recibos históricos mantidos. A linha não captura foco nem bloqueia a página.
// Só a confirmação de plano pedida pelo cliente pode abrir um diálogo.
import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import { creditosDosPlanos } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { SEEDANCE_15S_PUBLIC } from '@/lib/engineLaunch' // KINEO-ENTRADA-SEEDANCE15-2026-09-29 — o primeiro valor segue o interruptor da entrada
// Import de TIPO apenas (apagado no build — nenhum código de servidor viaja).
// O tipo vem da MESMA definição que o servidor serializa: renomear um campo lá
// passa a quebrar o build aqui, em vez de fazer o modal sumir em silêncio numa
// tela que pede dinheiro.
import type { TrialUiState } from '@/lib/reverseTrial'
import {
  CARD_TRIAL_DAYS,
  CARD_TRIAL_ENTRY_FEE_MINOR,
  CARD_TRIAL_GRANT_CREDITS,
  CURRENCY_DISPLAY,
  INTRO_CREDITS,
  coercePriceRegion,
  formatCheckoutMoney,
  getIntroPrice,
  getTierPrice,
  hasIntroOffer,
  type CheckoutCurrency,
  type PriceRegion,
} from '@/lib/checkoutPricing'
// A decisão e a copy de dinheiro da porta de $1 moram numa fonte única e pura,
// testada por mutação. Este arquivo não reescreve a regra — importa (memória
// `superficie-medida-por-copia-da-regra`).
import { decideTrialDoorOffer } from '@/lib/growth/cleanFilmTrialDoor'
// KINEO-TRIAL-CTA-STARTER-PRIMEIRO-2026-09-27 — o plano do botão principal vem
// de UMA constante; reverter o teste é uma linha em lib/growth/trialCtaTier.ts.
import { TRIAL_CTA_PRIMARY_TIER, TRIAL_CTA_TIER_NAME } from '@/lib/growth/trialCtaTier'
import {
  comparisonDeferralValue,
  TRIAL_DOWNGRADE_PLAN_CHOICE_VERSION,
  TRIAL_DOWNGRADE_PLAN_COMPARE_HREF,
} from '@/lib/growth/trialDowngradePlanChoice'
import {
  createTrialDowngradeHumanViewDwellController,
  createTrialDowngradeHumanViewRecorder,
  createTrialDowngradeHumanViewRetryController,
  shouldDwellOnTrialDowngradeHumanView,
  TRIAL_DOWNGRADE_HUMAN_VIEW_DWELL_MS,
  TRIAL_DOWNGRADE_HUMAN_VIEW_RATIO,
  TRIAL_DOWNGRADE_HUMAN_VIEW_RETRY_DELAY_MS,
} from '@/lib/growth/trialDowngradeHumanView'
import {
  resolveTrialDowngradeJourney,
  trialDowngradeFirstValueClickMetadata,
  trialDowngradeOffersFirstFilm,
  TRIAL_DOWNGRADE_FIRST_VALUE_HREF,
  type TrialDowngradeJourneyState,
} from '@/lib/growth/trialDowngradeFirstValue'
import { podeMostrarAgora0912 } from '@/lib/growth/umaSuperficie0912' // KINEO-UMA-SUPERFICIE-0912
import { FIRST_FILM_READY_VIEWED, firstFilmReadyKey, readyFilmId, shouldHoldTrialModal } from '@/lib/growth/firstFilmReadyGate1012'

// Dispensa por CONTA e por navegador. NÃO é o gate de elegibilidade — esse é
// do servidor; isto só evita que o modal reapareça a cada navegação.
//
// ⚠️ KINEO-MODAL-NAO-SE-AUTODESTROI-2026-08-21 — v1 → v2, e a razão é um
// número: 207 contas rebaixadas em 7 dias, 188 e-mails enviados, 3 voltaram.
// Este modal é a ÚNICA superfície do produto que fala com essa pessoa dentro
// do app, e ele foi visto UMA vez em 41 trials.
//
// A causa não era o gate do servidor: era esta chave. Na v1, QUALQUER dispensa
// — inclusive um clique fora do card ou um Escape sem intenção — gravava '1' e
// a oferta MORRIA PARA SEMPRE naquele navegador. Clicar fora de um modal é o
// gesto mais barato que existe numa tela; a v1 cobrava por ele o preço mais
// caro que existe no funil: o cliente nunca mais ver a oferta.
//
// A v2 separa INTENÇÃO de ACIDENTE, que é a distinção que a v1 não fazia:
//   · backdrop / Escape  → adia por ADIA_MS (a pessoa não disse não, ela só
//     não estava olhando para isso agora)
//   · "Keep creating on the free plan" → permanente. Ela LEU e escolheu; pedir
//     de novo depois disso é assédio, não conversão.
// A chave muda de nome (v1 → v2) de propósito: quem já foi silenciado por um
// clique acidental volta a ser alcançável uma vez.
const DISMISSED_PREFIX = 'kineo_trial_downgrade_dismissed_v2'
/** Adiamento do acidente. 20h e não 24: senão quem entra sempre no mesmo
 *  horário do dia nunca mais alcança a janela. */
const ADIA_MS = 20 * 60 * 60 * 1000
/** Teto de reaparições por acidente. Sem ele, "adiar" vira perseguir. */
const MAX_ADIAMENTOS = 3
// Dedupe do evento de exibição. Duas decisões que a segunda passada da revisão
// corrigiu, e as duas são sobre MEDIR CERTO:
//   · o namespace é o MESMO da dispensa (`:userKey`). A primeira versão desta
//     chave era global por navegador — consertava o vazamento entre contas na
//     dispensa e o recriava uma chave ao lado: num computador compartilhado, a
//     impressão da segunda pessoa nunca seria contada.
//   · é `localStorage`, não `sessionStorage`. O desfecho (dispensa) vive para
//     sempre; se a impressão vivesse só por sessão, o numerador e o denominador
//     teriam cardinalidades diferentes e a razão entre eles não seria taxa de
//     nada. Impressão e desfecho contam a mesma unidade: uma por conta.
const SHOWN_PREFIX = 'kineo_trial_downgrade_shown_v1'


interface CreditsPayload {
  trial?: Partial<TrialUiState>
  hasPaid?: boolean
  entitlementsResolved?: boolean
  credits?: number
}

interface VideoHistoryPayload {
  owner?: string
  completedCount?: number | null
  historyReliable?: boolean
  readyFilmId?: string | null
}

type TrialModalProps = { userKey: string; actor: string }

export default function TrialDowngradeModal(props: TrialModalProps) {
  // A ready screen is not a play. Leave the player and voluntary next steps
  // unobstructed. Unmounting cancels any pending check from the previous route.
  const path = usePathname()
  if (!path || ['/studio/create', '/studio/create/', '/generate', '/generate/'].includes(path)) return null
  return <EligibleTrialDowngradeModal {...props} />
}

function EligibleTrialDowngradeModal({ userKey, actor }: TrialModalProps) {
  const regraDaCompra = useRegraDaCompra() // KINEO-CREDITO-POR-SEGUNDO-2612
  const [checked, check] = useState(false)
  const [eligible, setOpen] = useState(false)
  const [impression, setImpression] = useState<Record<string, unknown> | null>(null)
  const open = useMensagem('teste', !checked ? 'aguarde' : eligible)
  const metade = useMetadeDeJaneiro(open)
  const [readyViewed, setReadyViewed] = useState<string | null | undefined>(undefined)
  const [granted, setGranted] = useState(0)
  const [used, setUsed] = useState(0)
  const [journeyState, setJourneyState] = useState<TrialDowngradeJourneyState>('unknown')
  // Conhecidas ANTES do fetch (vêm do servidor como prop), que é o que permite
  // o short-circuit por localStorage e evita uma chamada a /api/credits por
  // navegação para quem já dispensou.
  const dismissKey = `${DISMISSED_PREFIX}:${userKey}`
  const shownKey = `${SHOWN_PREFIX}:${userKey}`
  // null enquanto /api/geo não respondeu: mostrar USD para um visitante do
  // Brasil e trocar o número depois é pior do que segurar o preço por um
  // instante (mesmo motivo do PricingCards).
  const [currency, setCurrency] = useState<CheckoutCurrency | null>(null)
  const [region, setRegion] = useState<PriceRegion>('standard')
  const checkout = useCheckoutLaunch('trial_downgrade_modal')
  useMensagem('dinheiro', checkout.pending !== null || !!checkout.error)
  const planStep = useStudioCheckoutPlanStep('trial_downgrade_modal')
  const primaryOfferCtaRef = useRef<HTMLButtonElement | null>(null)
  const humanViewStopRef = useRef<(() => void) | null>(null)
  useEffect(() => {
    const key = firstFilmReadyKey(actor)
    try { setReadyViewed(readyFilmId(localStorage.getItem(key))) } catch { setReadyViewed(null) }
    const onReady = (event: Event) => {
      const detail = (event as CustomEvent<{ actor?: string; film?: string }>).detail
      const film = readyFilmId(detail?.film)
      if (detail?.actor === actor && film) setReadyViewed(film)
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) setReadyViewed(readyFilmId(event.newValue))
    }
    window.addEventListener(FIRST_FILM_READY_VIEWED, onReady)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(FIRST_FILM_READY_VIEWED, onReady)
      window.removeEventListener('storage', onStorage)
    }
  }, [actor])

  useEffect(() => {
    if (!open || !impression) return
    try {
      if (window.localStorage.getItem(shownKey) === '1') return
      window.localStorage.setItem(shownKey, '1')
    } catch { /* telemetria opcional */ }
    void trackEvent('trial_downgrade_modal_shown', impression)
  }, [open, impression, shownKey])

  // ── Elegibilidade: só o servidor decide ────────────────────────────────────
  useEffect(() => {
    if (readyViewed === undefined || open) return
    let cancelled = false

    // KINEO-UMA-SUPERFICIE-0912 — quem acabou de voltar da Stripe nesta aba já tem o banner de retomada com o filme dela: este
    // modal não abre por cima (era a 3ª superfície empilhada na cliente de 09/12). Volta a valer depois de 30 min ou em outra aba.
    if (!podeMostrarAgora0912('trial_downgrade_modal')) {
      check(true)
      try {
        void trackEvent('paywall_surface_held', { surface: 'trial_downgrade_modal', guard: 'uma_superficie_0912' })
      } catch {
        /* nunca derruba a tela */
      }
      return
    }

    // Short-circuit antes de gastar a request: quem dispensou DE PROPÓSITO não
    // custa nada e nunca mais é incomodado. Quem só clicou fora volta depois de
    // ADIA_MS, até MAX_ADIAMENTOS vezes.
    //
    // Formato da chave: 'perm' | '<timestampMs>:<contador>'. Valor legado '1'
    // (da v1) não existe aqui porque o prefixo mudou de nome — mas qualquer
    // coisa que não parseie é tratada como PERMANENTE, e isso é deliberado:
    // no caminho de dúvida, a escolha segura é calar, não insistir.
    try {
      const bruto = window.localStorage.getItem(dismissKey)
      if (bruto === 'perm') { check(true); return }
      if (bruto) {
        const [quandoStr, contaStr] = bruto.split(':')
        const quando = Number(quandoStr)
        const conta = Number(contaStr)
        if (!Number.isFinite(quando) || !Number.isFinite(conta)) { check(true); return }
        if (conta >= MAX_ADIAMENTOS) { check(true); return }
        if (Date.now() - quando < ADIA_MS) { check(true); return }
      }
    } catch {
      // localStorage bloqueado nunca esconde o modal nem derruba a tela.
    }

    void fetch('/api/credits', { cache: 'no-store', credentials: 'same-origin' })
      .then(async (r) => {
        if (!r.ok) throw new Error('credits_unavailable')
        return (await r.json()) as CreditsPayload
      })
      .then(async (data) => {
        if (cancelled) return
        const trial = data?.trial
        if (trial?.showDowngradeModal !== true) return

        // Segunda guarda, redundante com o servidor DE PROPÓSITO. A primeira
        // versão era `if (data?.hasPaid === true) return` e a revisão mostrou
        // que ela falhava ABERTO; a segunda virou `!== false`, e a SEGUNDA
        // passada mostrou que isso era um no-op: `hasPaid` sai como `false`
        // LITERAL mesmo quando a query secundária de /api/credits degrada por
        // blip de RLS/rede (ela loga e segue, sem erro HTTP). O campo que
        // responde de verdade é `entitlementsResolved`, e a própria rota diz
        // isso no comentário dela: "entitlement-sensitive clients may only
        // trust the paid/free verdict when this secondary query completed
        // successfully". Agora a guarda é fail-closed de fato — veredito não
        // resolvido não vira pedido de assinatura. Custa uma impressão; o outro
        // erro custa cobrar de quem já pagou.
        if (data?.entitlementsResolved !== true) return
        if (data?.hasPaid !== false) return

        let history: VideoHistoryPayload | null = null
        let render: { state?: unknown; degraded?: unknown } | null = null
        try {
          const readOptions = { cache: 'no-store', credentials: 'same-origin' } as const
          const [historyResponse, renderResponse] = await Promise.all([
            fetch('/api/videos?view=trial-ready-view', readOptions),
            fetch('/api/compose/active', readOptions),
          ])
          if (historyResponse.ok) history = (await historyResponse.json()) as VideoHistoryPayload
          if (renderResponse.ok) render = await renderResponse.json()
        } catch {
          // A leitura indisponível não comprova entrega para o modal de fim de teste.
        }
        if (cancelled) return
        if (history?.owner !== actor || shouldHoldTrialModal(history, readyViewed, render)) return
        const nextJourneyState = resolveTrialDowngradeJourney(history)

        setGranted(typeof trial.creditsGranted === 'number' ? trial.creditsGranted : 0)
        setUsed(typeof trial.creditsUsedForDisplay === 'number' ? trial.creditsUsedForDisplay : 0)
        setJourneyState(nextJourneyState)
        setOpen(true)

        setImpression({
            credits_granted: trial.creditsGranted ?? null,
            credits_used: trial.creditsUsedForDisplay ?? null,
            credits_remaining: typeof data.credits === 'number' ? data.credits : null,
            trial_cap: trial.cap ?? null,
            journey_state: nextJourneyState,
            completed_count: history?.historyReliable === true ? history.completedCount ?? null : null,
        })
      })
      .catch(() => {
        // Falha de rede não vira upsell: sem verdade do servidor, nada aparece.
      })
      .finally(() => { if (!cancelled) check(true) })

    return () => {
      cancelled = true
    }
  }, [actor, dismissKey, readyViewed, shownKey])

  // ── Moeda ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!open) return
    let cancelled = false
    void fetch('/api/geo', { cache: 'no-store', credentials: 'same-origin' })
      .then(async (r) => {
        if (!r.ok) throw new Error('geo_lookup_failed')
        return (await r.json()) as { currency?: string; region?: string }
      })
      .then((data) => {
        if (cancelled) return
        setCurrency('usd') // KINEO-USD-ONLY-2026-08-19
        setRegion(coercePriceRegion(data.region))
      })
      .catch(() => {
        // O checkout resolve a moeda de novo no servidor, pelo header de IP:
        // um fallback para USD aqui muda o RÓTULO, nunca a cobrança.
        if (!cancelled) setCurrency('usd')
      })
    return () => {
      cancelled = true
    }
  }, [open])

  const dismiss = useCallback(
    (how: 'backdrop' | 'escape' | 'stay_free') => {
      humanViewStopRef.current?.()
      // Reporta ANTES de qualquer efeito: ação sem desfecho registrado é
      // instrumento cego, e a regra de morte desta tela corre sobre a AÇÃO.
      // Acidente adia; intenção encerra. Ver KINEO-MODAL-NAO-SE-AUTODESTROI.
      const intencional = how === 'stay_free'
      let adiamento = 0
      try {
        if (intencional) {
          window.localStorage.setItem(dismissKey, 'perm')
        } else {
          const anterior = window.localStorage.getItem(dismissKey)
          const conta = anterior ? Number(anterior.split(':')[1]) : 0
          adiamento = (Number.isFinite(conta) ? conta : 0) + 1
          window.localStorage.setItem(dismissKey, `${Date.now()}:${adiamento}`)
        }
      } catch {
        // Sem localStorage o modal reaparece na próxima navegação. Chato, não grave.
      }
      // O evento sai DEPOIS de gravar mas com o número já resolvido: sem
      // `adiamento` no payload não dá para separar "dispensou de vez" de
      // "clicou fora pela 3ª vez", que é exatamente a distinção que esta
      // mudança criou e que precisa ser medida para valer alguma coisa.
      void trackEvent('trial_downgrade_modal_dismissed', {
        how,
        intentional: intencional,
        deferral: intencional ? null : adiamento,
      })
      checkout.setError(null)
      setOpen(false)
    },
    [dismissKey, checkout.setError],
  )

  // `trial_downgrade_modal_shown` only proves a React mount. This event waits
  // until the USD price is resolved and the primary offer CTA itself occupies
  // >= 60% of its area for one continuous second in a visible tab. The marker
  // only becomes terminal after /api/events confirms persistence.
  useEffect(() => {
    if (!open || currency === null) return
    const target = primaryOfferCtaRef.current
    if (!target || typeof IntersectionObserver === 'undefined') return
    const lockManager = navigator.locks
    if (!lockManager) return

    let storage: Storage | null = null
    try {
      storage = window.localStorage
    } catch {
      // Without an account-scoped marker we cannot promise once-per-account.
    }
    if (!storage) return

    const recorder = createTrialDowngradeHumanViewRecorder({
      userKey,
      journeyState,
      storage,
      // Web Locks unwraps the callback promise at runtime, but its generic type
      // can otherwise infer Promise<Promise<T>>. Match the app's other lock
      // adapters and make the single resolved value explicit.
      withExclusiveClaim: async <T,>(claimName: string, task: () => Promise<T>) =>
        await lockManager.request<Promise<T>>(claimName, () => task()),
      transport: (eventName, metadata) => trackClosedEvent(eventName, metadata),
    })
    if (recorder.wasSettled()) return

    let isIntersecting = false
    let intersectionRatio = 0
    let observer: IntersectionObserver | null = null

    const qualifies = () => shouldDwellOnTrialDowngradeHumanView({
      open,
      decisionReady: currency !== null,
      ctaActionable: !target.disabled,
      isIntersecting,
      intersectionRatio,
      documentVisible: document.visibilityState === 'visible',
    })
    let dwell: ReturnType<typeof createTrialDowngradeHumanViewDwellController> | null = null
    const retry = createTrialDowngradeHumanViewRetryController({
      qualifies,
      onRetry: () => dwell?.rearm(),
      setTimer: (callback, delayMs) => window.setTimeout(callback, delayMs),
      clearTimer: (timerId) => window.clearTimeout(timerId),
      retryDelayMs: TRIAL_DOWNGRADE_HUMAN_VIEW_RETRY_DELAY_MS,
    })
    const handleVisibility = () => {
      const documentVisible = document.visibilityState === 'visible'
      dwell?.update({ documentVisible })
      retry.update()
    }
    const stop = () => {
      dwell?.stop()
      retry.stop()
      if (humanViewStopRef.current === stop) humanViewStopRef.current = null
      observer?.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
    }
    dwell = createTrialDowngradeHumanViewDwellController({
      dwellMs: TRIAL_DOWNGRADE_HUMAN_VIEW_DWELL_MS,
      setTimer: (callback, delayMs) => window.setTimeout(callback, delayMs),
      clearTimer: (timerId) => window.clearTimeout(timerId),
      onDwell: () => {
        if (!qualifies()) return
        void recorder.recordOnce().then((result) => {
          if (!dwell?.canContinue()) return
          if (result === 'not_stored') {
            retry.request()
            return
          }
          stop()
        })
      },
    })

    observer = new IntersectionObserver((entries) => {
      const entry = entries[0]
      isIntersecting = Boolean(entry?.isIntersecting)
      intersectionRatio = entry?.intersectionRatio ?? 0
      dwell?.update({ ctaActionable: !target.disabled, isIntersecting, intersectionRatio })
      retry.update()
    }, { threshold: [TRIAL_DOWNGRADE_HUMAN_VIEW_RATIO] })

    dwell.update({
      open,
      decisionReady: currency !== null,
      ctaActionable: !target.disabled,
      documentVisible: document.visibilityState === 'visible',
    })
    humanViewStopRef.current = stop
    observer.observe(target)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => stop()
  }, [open, userKey, currency, journeyState])

  if (!open && !checkout.error && checkout.pending === null) return null

  // KINEO-TRIAL-CTA-STARTER-PRIMEIRO-2026-09-27 — tudo que a caixa de decisão
  // imprime (nome, preço, créditos, filmes/mês, preço por filme) deriva de
  // TRIAL_CTA_PRIMARY_TIER (teste de 27/09: Starter primeiro). O Creator fica
  // como link secundário logo abaixo do botão principal.
  const primaryName = TRIAL_CTA_TIER_NAME[TRIAL_CTA_PRIMARY_TIER]
  // KINEO-CREDITO-POR-SEGUNDO-2612 — os números do plano pela regra que vale na compra.
  const TIER_CREDITS = creditosDosPlanos(regraDaCompra)
  const introEligible = currency !== null && hasIntroOffer(TRIAL_CTA_PRIMARY_TIER, currency, region)
  const primaryCredits = TIER_CREDITS[TRIAL_CTA_PRIMARY_TIER]
  const firstMonthCredits = introEligible ? INTRO_CREDITS[TRIAL_CTA_PRIMARY_TIER] : primaryCredits
  const primaryPrice = currency !== null ? formatCheckoutMoney(currency, getTierPrice(TRIAL_CTA_PRIMARY_TIER, currency, region)) : null
  // `fullPrice` continua sendo a mensalidade do CREATOR: é o que a porta de $1
  // (produto de Creator) promete no "then X/month" — nunca o preço do Starter.
  const fullPrice = currency !== null ? formatCheckoutMoney(currency, getTierPrice('basic', currency, region)) : null
  const introPrice =
    currency !== null && introEligible
      ? formatCheckoutMoney(currency, getIntroPrice(TRIAL_CTA_PRIMARY_TIER, currency, region))
      : currency !== null && metade > 0 // janeiro de 2027: o que este botão cobra hoje
        ? formatCheckoutMoney(currency, monthlyFirstMonthMinor(getTierPrice(TRIAL_CTA_PRIMARY_TIER, currency, region), metade))
        : null

  // ═══ KINEO-PORTA-1DOLAR-NO-FIM-DO-TRIAL-2026-09-07 (fv-r9) ═══════════════
  // A porta de $1 no instante em que o trial morre. Duas observações que
  // sustentam a segurança desta chamada, e que valem mais que o código:
  //  1. `hasPaid: false` NÃO é uma suposição. O efeito lá em cima aborta o
  //     modal inteiro a menos que o servidor tenha devolvido has_paid
  //     estritamente igual a falso — o predicado ESTRITO, não o negado
  //     (memória `predicado-largo-negado-falha-aberta`). Quem vê esta tela já
  //     foi provado elegível pela MESMA coluna que o cobrador consulta.
  //     (A frase exata do gate não é repetida aqui de propósito: o guardião
  //     desta porta muta aquela linha, e uma cópia dela na prosa sobreviveria
  //     à mutação e devolveria verde — memória `falsificar-mutacao-commitar-antes`.)
  //  2. Sem moeda resolvida a porta não aparece: `fullPrice` é null e a trava
  //     de preço do núcleo bloqueia sozinha. É a mesma regra que impede o
  //     bloco de preço abaixo de imprimir número enquanto a moeda não chega.
  const trialDoor = decideTrialDoorOffer({
    hasPaid: false,
    entryFeeLabel: currency !== null ? formatCheckoutMoney(currency, CARD_TRIAL_ENTRY_FEE_MINOR) : null,
    monthlyLabel: fullPrice,
    grantCredits: CARD_TRIAL_GRANT_CREDITS,
    trialDays: CARD_TRIAL_DAYS,
    // No fim do trial não há filme em foco: a manchete não pode prometer
    // "este filme limpo", só o trial pelo que ele é.
    unlocksCurrentFilm: false,
  })
  // Quando a porta de $1 está visível, ela manda no botão: o rótulo dela diz
  // "Creator" e o destino tem de bater. Fora dela, o tier é o da constante.
  const primaryCtaTier: 'starter' | 'basic' = trialDoor.visible ? 'basic' : TRIAL_CTA_PRIMARY_TIER
  const confirmPrimaryPlan = () => planStep.open(primaryCtaTier,
    trialDoor.visible ? trialDoor.priceNote : downgradePlanStepPrice(primaryCtaTier, currency, region), goToCreator)
  const needsFirstValue = journeyState === 'first_value' && trialDowngradeOffersFirstFilm(SEEDANCE_15S_PUBLIC)
  function goToFirstFilm() {
    humanViewStopRef.current?.()
    try {
      const current = window.localStorage.getItem(dismissKey)
      window.localStorage.setItem(
        dismissKey,
        comparisonDeferralValue(current, Date.now(), MAX_ADIAMENTOS),
      )
    } catch {
      // Storage availability never blocks a deliberate studio navigation.
    }
    void trackClosedEvent(
      'trial_downgrade_first_film_clicked',
      trialDowngradeFirstValueClickMetadata(),
    )
    setOpen(false)
    window.location.assign(TRIAL_DOWNGRADE_FIRST_VALUE_HREF)
  }

  function goToCreator() {
    humanViewStopRef.current?.()
    // O evento sai ANTES da navegação — depois do redirect do Stripe não existe
    // mais página para emitir nada.
    void trackEvent('trial_downgrade_modal_cta', {
      tier: primaryCtaTier,
      cta_role: 'primary',
      display_currency: currency ?? 'resolving',
      price_region: region,
      displayed_price_minor: currency ? getTierPrice(primaryCtaTier, currency, region) : null,
      displayed_intro_price_minor: currency && introEligible ? getIntroPrice(primaryCtaTier, currency, region) : null,
      credits_granted: granted,
      credits_used: used,
      // Os dois campos que separam o placar antigo do novo. Linha sem eles é de
      // antes desta entrega e não se mistura (memória `campo-novo-e-o-carimbo-
      // do-deploy`).
      trial_door: trialDoor.visible,
      card_trial: trialDoor.visible ? '1' : null,
    })
    // ⚠️ O COMENTÁRIO QUE VIVIA AQUI ENVELHECEU HOJE. Ele dizia que `intro=1`
    // "é o mesmo link de TODAS as outras superfícies de Creator do app, e
    // omiti-lo faria esta tela ser a única a cobrar mais caro". Era verdade
    // quando foi escrito; desde 07/09 15:43 `/pricing` e `PricingCards` levam
    // `trial=1`, então manter `intro=1` passou a fazer EXATAMENTE o que o
    // comentário queria evitar: esta tela virou a única a cobrar mais caro.
    // A própria lógica dele pede a troca. Quem valida elegibilidade continua
    // sendo o servidor — `?trial=1` é recusado para `has_paid`, e aí a sessão
    // nasce como Creator normal, que é o que este link fazia antes.
    checkout.launch(
      primaryCtaTier,
      trialDoor.visible
        ? '/api/stripe/checkout?tier=basic&billing=monthly&trial=1&intent_campaign=trial_1usd_downgrade'
        : `/api/stripe/checkout?tier=${TRIAL_CTA_PRIMARY_TIER}&intro=1`,
      {
        tier: primaryCtaTier,
        cta_role: 'primary',
        pricing_surface: 'trial_downgrade_modal',
        card_trial: trialDoor.visible ? '1' : '0',
      },
    )
  }

  // KINEO-TRIAL-CTA-STARTER-PRIMEIRO-2026-09-27 — o Creator não sai da tela:
  // link secundário abaixo do botão principal, com o MESMO destino histórico.
  // Evento com o tier REAL (basic) e cta_role 'secondary', para o placar
  // separar os dois cliques da mesma superfície.
  function goToCreatorMore() {
    humanViewStopRef.current?.()
    void trackEvent('trial_downgrade_modal_cta', {
      tier: 'basic',
      cta_role: 'secondary',
      display_currency: currency ?? 'resolving',
      price_region: region,
      displayed_price_minor: currency ? getTierPrice('basic', currency, region) : null,
      credits_granted: granted,
      credits_used: used,
      trial_door: trialDoor.visible,
      card_trial: null,
    })
    checkout.launch('basic', '/api/stripe/checkout?tier=basic&intro=1', {
      tier: 'basic',
      cta_role: 'secondary',
      pricing_surface: 'trial_downgrade_modal',
      card_trial: '0',
    })
  }

  function comparePlans() {
    humanViewStopRef.current?.()
    // A person who opens the plan grid did not reject the offer. Give the
    // comparison room to work without reopening this modal on the next
    // dashboard navigation, but do not store the permanent `stay_free` choice.
    try {
      const current = window.localStorage.getItem(dismissKey)
      window.localStorage.setItem(
        dismissKey,
        comparisonDeferralValue(current, Date.now(), MAX_ADIAMENTOS),
      )
    } catch {
      // Storage availability never blocks a deliberate pricing navigation.
    }
    void trackEvent('trial_downgrade_compare_plans_clicked', {
      version: TRIAL_DOWNGRADE_PLAN_CHOICE_VERSION,
      source: 'trial_downgrade_modal',
      destination: 'pricing_plans',
      primary_tier: TRIAL_CTA_PRIMARY_TIER,
    })
    setOpen(false)
    window.location.assign(TRIAL_DOWNGRADE_PLAN_COMPARE_HREF)
  }

  const price = trialDoor.visible ? trialDoor.priceNote : currency && primaryPrice
    ? (introPrice ? introPrice + ' first month, then ' : '') + primaryPrice + '/month · ' + CURRENCY_DISPLAY[currency].label
    : null
  return (
    <div data-trial-line="" style={{ position: 'relative', zIndex: 2, background: 'var(--bg)', margin: '8px auto', padding: '2px 8px', maxWidth: 960, fontSize: 13,
      display: 'flex', gap: '4px 8px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', color: 'var(--text)' }}>
      <span>Your trial ended{price && trialDoor.visible && !needsFirstValue ? ' · ' + price : ''}</span>
      <button ref={primaryOfferCtaRef} type="button" style={{ color: 'var(--accent)', fontWeight: 700, minHeight: 36 }}
        onClick={needsFirstValue ? goToFirstFilm : confirmPrimaryPlan}
        disabled={!needsFirstValue && checkout.pending !== null}>
        {needsFirstValue ? 'Make your first film →' : checkout.pending !== null ? 'Opening checkout…'
          : (trialDoor.visible && trialDoor.buttonLabel) || (price ? `${primaryName} · ${price}` : `Continue on ${primaryName}`)}
      </button>
      <details>
        <summary style={{ cursor: 'pointer' }}>Plans</summary>
        <p>{primaryName} · {firstMonthCredits} credits{introEligible ? ' first month, then ' + primaryCredits + '/month' : '/month'}</p>
        <p>See monthly credits and included engines before you decide.</p>
        {needsFirstValue && <button type="button" onClick={confirmPrimaryPlan}>{`Choose ${primaryName} now`}</button>}
        {!trialDoor.visible && primaryCtaTier !== 'basic' && <button type="button" style={{ marginInlineStart: 12 }}
          onClick={() => planStep.open('basic', downgradePlanStepPrice('basic', currency, region), goToCreatorMore)}
          disabled={checkout.pending !== null}>Creator · {TIER_CREDITS.basic} cr</button>}
        <button type="button" onClick={comparePlans} disabled={checkout.pending !== null}>Compare all plans →</button>
      </details>
      <button type="button" aria-label="Keep creating on the free plan" style={{ minWidth: 36, minHeight: 36 }}
        onClick={() => dismiss('stay_free')}>×</button>
      {checkout.error && <span role="alert">{checkout.error}</span>}
      {planStep.panel}
    </div>
  )
}
