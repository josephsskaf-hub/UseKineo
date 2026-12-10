'use client'

import { useStudioCheckoutPlanStep } from '@/components/pricing/StudioCheckoutPlanStep1012'

// KINEO-TRIAL-ENTRY-VISIBILITY-2026-08-08 — A SUPERFÍCIE QUE FALTAVA: O TRIAL
// NUNCA FOI DITO A NINGUÉM.
//
// O QUE FOI MEDIDO (produção, 08/08 19:0xZ, 36 trials, contas internas fora):
// listei TODOS os nomes de evento que as 36 pessoas em trial geraram na vida.
// As únicas três superfícies que mencionam o trial em algum lugar são:
//
//   · `trial_credits_granted`        36 pessoas — evento de SERVIDOR, invisível.
//   · `trial_post_video_offer_viewed` 13 pessoas — existe desde HOJE 10:20Z, e
//                                     só aparece DEPOIS do vídeo pronto.
//   · `trial_lifecycle_email_sent`     9 pessoas — primeiro disparo da história
//                                     hoje 16:30Z.
//
// Não existe `trial_welcome_*`, não existe `trial_banner_*`, não existe
// contagem de prazo em lugar nenhum: um grep por `'trial_` em todo o `.tsx`
// devolve exatamente dois eventos de interface, os do modal de downgrade (que
// só roda DEPOIS de perder o acesso) e os da caixa pós-vídeo. E
// `viral_onboarding_viewed` — o onboarding que 35 das 36 pessoas atravessaram —
// não diz uma palavra sobre Creator, 40 créditos ou prazo.
//
// Ou seja: a pessoa se cadastra, recebe 40 créditos de Creator e um relógio de
// 3 dias EM SILÊNCIO, usa o produto achando que está no plano grátis, e a
// primeira vez que o app menciona o trial é quando pede o cartão.
//
// POR QUE ISSO EXPLICA 0 CONVERSÕES EM 36 TRIALS melhor que a copy da caixa:
// um reverse trial converte por AVERSÃO À PERDA. Não se teme perder o que nunca
// se soube que tinha. As duas pontas do funil estão medidas e nenhuma delas é
// "a oferta não foi vista": 13 das 16 pessoas elegíveis pós-deploy VIRAM a
// caixa (81% de cobertura) e clicaram 0 vezes em 25 impressões. A oferta chega;
// o que não chega é o motivo dela existir.
//
// E o consumo confirma pelo outro lado: 171 dos 1.440 créditos concedidos foram
// gastos — 11,9%. Ninguém está perto do teto de 40, então "você vai perder o
// Creator" não tem lastro na experiência de quem ouve. Quem não sentiu o
// presente não sente a perda.
//
// ⚠️ ESTA TELA NÃO É UM SEGUNDO PEDIDO DE VENDA. A caixa pós-vídeo é o pedido.
// Esta é o ANÚNCIO — ela existe para que, quando o pedido chegar, ele não seja a
// primeira notícia. Por isso o CTA é secundário e a manchete é o PRAZO.
//
// TRÊS DECISÕES DE NÃO FAZER:
//
//   1. NÃO é `position: fixed` e não tem `z-index`. O rodapé do app já tem
//      InstallAppBanner (70), EnablePushBanner (69), MobileNav (50), a
//      StickyUpgradeBar e o painel de download manual disputando espaço, e a
//      revisão do painel de download de 07/08 pagou justamente pelo defeito de
//      um resgate que ENTERRAVA o CTA de compra. Um anúncio não pode cobrir a
//      oferta. Em fluxo normal, no topo do `<main>`, ele não pode cobrir nada.
//      CUSTO ACEITO E REGISTRADO: quem rola a página não o vê mais até a
//      próxima navegação. É o preço de não empilhar mais uma camada.
//   2. NÃO repete o erro que a sprint das 13h consertou. A manchete é o PRAZO;
//      o contador de créditos só é impresso quando já argumenta A FAVOR de
//      comprar, e a regra do limiar é DELIBERADAMENTE a mesma da caixa
//      pós-vídeo (metade da concessão). Duas telas da mesma feature dando
//      veredictos opostos sobre a MESMA linha do banco é o defeito que
//      `lib/reverseTrial.ts` existe para impedir.
//   3. NÃO afirma o que acontece com o saldo no fim do trial. O cron de
//      downgrade já falhou uma vez em produção (smoke 07/08 03:00Z) e nenhum
//      trial venceu ainda — o primeiro vence 10/08 17:57Z. "Creator picks up
//      where the trial ends" é verdadeiro nos dois desfechos; "you will lose"
//      seria uma promessa apoiada num cron com incidente aberto.
//
// ELEGIBILIDADE: só o servidor decide (`/api/credits` → `trial.phase`), igual
// ao modal de downgrade. Falha de rede não vira upsell.

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation' // KINEO-PRIMEIRO-FILME-3110 — a tela de geração não mostra o atalho que abandona o filme
import { firstFilmDetourAllowed } from '@/lib/growth/primeiroFilmeNaTela' // KINEO-PRIMEIRO-FILME-3110
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
// A porta de $1 para quem AINDA NÃO gastou um crédito é peça própria: a caixa
// verde do primeiro filme é caminho grátis e continua sendo a manchete. Ver o
// cabeçalho do arquivo para a medição que a justifica (216 pessoas sem controle
// de dinheiro nenhum, 20 delas indo procurar checkout em outra tela).
import TrialFirstFilmPayDoor from '@/components/TrialFirstFilmPayDoor'
import { decideTrialDoorOffer } from '@/lib/growth/cleanFilmTrialDoor'
import {
  CARD_TRIAL_DAYS,
  CARD_TRIAL_ENTRY_FEE_MINOR,
  CARD_TRIAL_GRANT_CREDITS,
} from '@/lib/checkoutPricing'

// Carimbo próprio da porta deste banner. Separado do `trial_1usd_first_film`
// de propósito: as duas falam com coortes diferentes (quem ainda não gastou um
// crédito × quem já gastou) e misturá-las num campanha só apagaria a diferença
// (memória `campo-novo-e-o-carimbo-do-deploy`).
const TRIAL_ACTIVE_BANNER_DOOR_VERSION = 'trial_1usd_active_banner' as const
import { creditsPerReferenceVideo } from '@/lib/marketingPrice'
import {
  buildTrialReturnLadderHref,
  decideTrialFirstDelivery,
  decideTrialReturnLadder,
  trialFirstDeliveryExposureMetadata,
} from '@/lib/growth/trialBalanceBridge'
// KINEO-ENTRADA-SEEDANCE15-2026-09-29 (E2b) — o banner só aparece para conta em TRIAL, que nunca é conta da casa: para
// ela a flag seedance15 (seedance15sVisible) é exatamente o interruptor público. Com ele ligado, a primeira entrega e o
// degrau de volta são o Seedance de 15 s, e o degrau Kineo 1 some (M3: trial não tem a flag kineo1).
import { SEEDANCE_15S_PUBLIC } from '@/lib/engineLaunch'
const ENTRADA_CURTA = SEEDANCE_15S_PUBLIC
import {
  buildOnboardingGoalStudioHref,
  DEFAULT_ONBOARDING_GOAL,
} from '@/lib/growth/onboardingGoals'
import {
  createTrialActiveSubscriptionCtaDwellController,
  createTrialActiveSubscriptionCtaViewRecorder,
  shouldCountTrialActiveSubscriptionCtaView,
  trialActiveSubscriptionCtaClickMetadata,
  trialActiveSubscriptionCtaViewMetadata,
  TRIAL_ACTIVE_SUBSCRIPTION_CTA_VIEW_RATIO,
} from '@/lib/growth/trialActiveSubscriptionCta'
// Import de TIPO apenas (apagado no build). Vem da MESMA definição que o
// servidor serializa: renomear um campo lá quebra o build aqui, em vez de fazer
// o banner sumir em silêncio.
import type { TrialUiState } from '@/lib/reverseTrial'
import {
  coercePriceRegion,
  formatCheckoutMoney,
  getIntroPrice,
  getTierPrice,
  hasIntroOffer,
  TIER_CREDITS,
  type CheckoutCurrency,
  type PriceRegion,
} from '@/lib/checkoutPricing'
// KINEO-TRIAL-CTA-STARTER-PRIMEIRO-2026-09-27 — o plano do botão principal vem
// de UMA constante; reverter o teste é uma linha em lib/growth/trialCtaTier.ts.
import { TRIAL_CTA_PRIMARY_TIER, TRIAL_CTA_TIER_NAME } from '@/lib/growth/trialCtaTier'

// Dispensa POR CONTA, POR NAVEGADOR e POR DIA.
//
// Por que o dia entra na chave, ao contrário do modal de downgrade (que dispensa
// para sempre): o modal é um comunicado de evento único — aconteceu, foi lido,
// morreu. Este banner é um RELÓGIO. Um relógio que a pessoa desliga no primeiro
// dia e nunca mais volta não é um relógio; e o dia em que o prazo importa é o
// ÚLTIMO, não o primeiro. Dispensar silencia o resto do dia de hoje — nunca
// amanhã.
const DISMISSED_PREFIX = 'kineo_trial_active_banner_dismissed_v1'
// Dedupe da impressão. MESMO namespace da dispensa (`:userKey:dia`), pelo motivo
// que a revisão do modal registrou: numerador e denominador têm que contar a
// mesma unidade, ou a razão entre eles não é taxa de nada. Aqui a unidade é
// "uma conta, um dia".
const SHOWN_PREFIX = 'kineo_trial_active_banner_shown_v1'
const RETURN_LADDER_SHOWN_PREFIX = 'kineo_trial_return_ladder_shown_v1'

const SEEDANCE_COST = creditsPerReferenceVideo('cinematic_ai')

interface CreditsPayload {
  credits?: number
  trial?: Partial<TrialUiState>
  hasPaid?: boolean
  isStarter?: boolean
  isCreator?: boolean
  isStudio?: boolean
}

interface VideosEvidencePayload {
  completedCount?: number | null
  historyReliable?: boolean
}

/** Dia corrente em UTC. Fuso do navegador NÃO entra: a chave tem que ser
 *  estável para quem viaja ou muda o relógio do sistema, e `trial_ends_at` já é
 *  UTC. */
function utcDayKey(now: number): string {
  return new Date(now).toISOString().slice(0, 10)
}

/**
 * Prazo em linguagem humana a partir de `msLeft`.
 *
 * Arredonda para CIMA em dias e para BAIXO em horas, e as duas escolhas são
 * deliberadas: "ends in 1 day" quando faltam 30 h seria mentira por defeito
 * (a pessoa tem mais tempo do que leu, e descobrir isso não custa nada), mas
 * "ends in 3 hours" quando faltam 3 h 50 min é a direção segura — nenhuma tela
 * pode prometer mais prazo do que existe. Abaixo de 1 h o número deixa de ser
 * dito: "ends within the hour" não envelhece entre o render e a leitura.
 */
function formatTimeLeft(msLeft: number): string | null {
  if (!Number.isFinite(msLeft) || msLeft <= 0) return null
  const hours = msLeft / 3_600_000
  if (hours < 1) return 'within the hour'
  if (hours < 24) {
    const h = Math.floor(hours)
    return `in ${h} hour${h === 1 ? '' : 's'}`
  }
  const days = Math.ceil(hours / 24)
  return `in ${days} day${days === 1 ? '' : 's'}`
}

// KINEO-STUDIO-CLS-2026-10-13 — `reserve`: o layout (servidor) já leu o perfil e sabe que esta conta passa nas 4 guardas
// abaixo (lib/layout/trialBannerReserve.ts, as MESMAS regras). Enquanto /api/credits não responde, o lugar do cabeçalho
// do banner fica reservado (caixa vazia, mesma moldura) — antes ele chegava depois do fetch e empurrava a tela inteira
// (Clarity: CLS 1,4 no /studio). Quem decide se o banner APARECE continua sendo só o servidor, pelo fetch de sempre.
export const TRIAL_BANNER_RESERVE_MIN_HEIGHT = 70 as const
export default function TrialActiveBanner({ userKey, reserve = false }: { userKey: string; reserve?: boolean }) {
  const [open, setOpen] = useState(false)
  const [settled, setSettled] = useState(false) // KINEO-STUDIO-CLS-2026-10-13: a 1ª resposta (ou a dispensa) chegou
  const [granted, setGranted] = useState(0)
  const [used, setUsed] = useState<number | null>(null)
  const [credits, setCredits] = useState<number | null>(null)
  const [msLeft, setMsLeft] = useState<number | null>(null)
  // KINEO-TRIAL-BANNER-FRESHNESS-2026-09-04 — this component lives in the
  // persistent dashboard layout. A generation can debit credits, finish and
  // emit `creditsChanged` without remounting the layout; previously the banner
  // kept the response from page entry and could continue presenting the old
  // first-delivery/return/subscription state. The token deliberately carries
  // no balance from the event: /api/credits remains the only authority.
  const [refreshToken, setRefreshToken] = useState(0)
  const [currency, setCurrency] = useState<CheckoutCurrency | null>(null)
  const [region, setRegion] = useState<PriceRegion>('standard')
  // KINEO-TRIAL-FIRST-FILM-PAY-DOOR-2026-09-07 — o predicado ESTRITO, não o
  // negado. A Guarda 2 abaixo fecha o banner quando `hasPaid === true`, mas uma
  // rota que pare de devolver o campo deixaria `undefined` passar por ela. A
  // porta de $1 é dinheiro e exige a prova positiva: só nasce quando o servidor
  // disse `false` com todas as letras (memória `predicado-largo-negado-falha-aberta`).
  const [notPaidProven, setNotPaidProven] = useState(false)
  const checkout = useCheckoutLaunch('trial_active_banner')
  const planStep = useStudioCheckoutPlanStep('trial_active_banner')
  const returnLadderRef = useRef<HTMLDivElement | null>(null)
  const subscriptionCtaRef = useRef<HTMLButtonElement | null>(null)
  const subscriptionCtaViewStopRef = useRef<() => void>(() => {})
  // O dia é carimbado UMA vez, no mount, e reusado nas duas chaves e no evento.
  // Ler `Date.now()` de novo na dispensa deixaria a chave de dispensa num dia
  // diferente da chave de impressão numa navegação à meia-noite — a pessoa
  // dispensaria e o banner voltaria no mesmo instante.
  const dayRef = useRef(utcDayKey(Date.now()))
  const dismissKey = `${DISMISSED_PREFIX}:${userKey}:${dayRef.current}`
  const shownKey = `${SHOWN_PREFIX}:${userKey}:${dayRef.current}`
  const firstDelivery = decideTrialFirstDelivery({ trialPhase: open ? 'active' : null, credits, creditsUsed: used, shortFilm: ENTRADA_CURTA })
  // KINEO-PRIMEIRO-FILME-3110 — na tela de geração (/studio/create) o 1º filme JÁ está sendo feito: o botão verde "Build my 15s Seedance
  // KINEO-PRIMEIRO-FILME-3110 — episode" levava de volta ao /studio com o roteiro padrão e abandonava a preparação em andamento (14 contas
  // KINEO-PRIMEIRO-FILME-3110 — em 30 dias, 7 sem vídeo nenhum). Só o atalho some lá; preço, plano e o resto da faixa ficam como estão.
  const pathname = usePathname() // KINEO-PRIMEIRO-FILME-3110 — chamado sempre (regra dos hooks), nunca dentro do &&
  const firstDeliveryDetourShown = firstDelivery.eligible && firstFilmDetourAllowed(pathname) // KINEO-PRIMEIRO-FILME-3110
  const returnLadder = decideTrialReturnLadder({ trialPhase: open ? 'active' : null, credits, shortFilm: ENTRADA_CURTA, kineo1Allowed: ENTRADA_CURTA ? false : undefined })
  // A mesma pessoa pode atravessar Seedance → Kineo 1 no mesmo dia. A chave
  // inclui o degrau real para cada ação humana ter seu próprio denominador.
  const returnLadderShownKey = `${RETURN_LADDER_SHOWN_PREFIX}:${userKey}:${dayRef.current}:${returnLadder.version}:${returnLadder.duration}`
  const refreshBanner = useCallback(() => {
    setRefreshToken((current) => current + 1)
  }, [])

  useEffect(() => {
    window.addEventListener('creditsChanged', refreshBanner)
    return () => window.removeEventListener('creditsChanged', refreshBanner)
  }, [refreshBanner])

  // `msLeft` is a snapshot. Re-check at the server-owned deadline so a tab
  // left open cannot keep advertising an active trial after it has ended.
  // The normal trial is shorter than setTimeout's ceiling; the clamp keeps the
  // scheduling safe if that commercial duration ever changes.
  useEffect(() => {
    if (!open || msLeft === null) return
    const delay = Math.min(Math.max(msLeft + 250, 250), 2_147_483_647)
    const timeout = window.setTimeout(refreshBanner, delay)
    return () => window.clearTimeout(timeout)
  }, [msLeft, open, refreshBanner])

  // ── Elegibilidade: só o servidor decide ────────────────────────────────────
  useEffect(() => {
    let cancelled = false

    try {
      if (window.localStorage.getItem(dismissKey) === '1') { setSettled(true); return } // KINEO-STUDIO-CLS-2026-10-13
    } catch {
      // localStorage bloqueado nunca esconde o banner nem derruba a tela.
    }

    void fetch('/api/credits', { cache: 'no-store', credentials: 'same-origin' })
      .then(async (r) => {
        if (!r.ok) throw new Error('credits_lookup_failed')
        return (await r.json()) as CreditsPayload
      })
      .then((data) => {
        if (cancelled) return
        setSettled(true) // KINEO-STUDIO-CLS-2026-10-13
        const trial = data.trial

        // Guarda 1 — fase. Só 'active'. 'ending' e 'downgraded' são do modal de
        // downgrade, e as duas telas juntas na mesma navegação diriam a mesma
        // pessoa que o trial está correndo E que acabou.
        if (trial?.phase !== 'active') {
          setOpen(false)
          return
        }

        // Guarda 2 — quem já comprou não vê anúncio de trial. `hasPaid` sozinho
        // não basta: uma conta pode ter plano ativo sem `has_paid` (cortesia,
        // migração), e o erro caro aqui é vender de novo a quem já pagou.
        if (data.hasPaid === true || data.isStarter === true || data.isCreator === true || data.isStudio === true) {
          setOpen(false)
          return
        }

        // Guarda 3 — só fala de concessão quem comprovadamente RECEBEU. Mesma
        // guarda de `showDowngradeModal`, pelo mesmo motivo: uma rota futura que
        // esqueça `trial_credits_granted` no SELECT perde o anúncio (silencioso,
        // do lado seguro) em vez de anunciar 0 créditos.
        const g = typeof trial.creditsGranted === 'number' ? trial.creditsGranted : 0
        if (g <= 0) {
          setOpen(false)
          return
        }

        // Guarda 4 — sem prazo não há manchete. `msLeft` nulo com fase 'active'
        // é dado inconsistente; falhar fechado é mais barato que pintar um
        // relógio vazio no topo de toda tela autenticada.
        const left = typeof trial.msLeft === 'number' ? trial.msLeft : null
        if (left === null || left <= 0) {
          setOpen(false)
          return
        }

        const currentCredits = typeof data.credits === 'number' && Number.isFinite(data.credits)
          ? data.credits
          : null
        // KINEO-TRIAL-FIRST-DELIVERY-DENOMINATOR-2026-09-01 — the banner
        // impression used to mix three mutually exclusive experiences: the
        // first premium delivery, the return ladder and the subscription CTA.
        // A click carried the first-delivery version, but the impression did
        // not say whether that card was even eligible. Keep the exact policy
        // decision local to this response: React state updates below are async
        // and would otherwise describe the previous render.
        const firstDeliveryAtImpression = decideTrialFirstDelivery({
          trialPhase: 'active',
          credits: currentCredits,
          creditsUsed: typeof trial.creditsUsedForDisplay === 'number'
            ? trial.creditsUsedForDisplay
            : null,
          shortFilm: ENTRADA_CURTA, // KINEO-ENTRADA-SEEDANCE15 — o MESMO que o JSX decide
        })
        const firstDeliveryExposure = trialFirstDeliveryExposureMetadata(firstDeliveryAtImpression)

        setGranted(g)
        setUsed(typeof trial.creditsUsedForDisplay === 'number' ? trial.creditsUsedForDisplay : null)
        setCredits(currentCredits)
        setMsLeft(left)
        setNotPaidProven(data.hasPaid === false)
        setOpen(true)

        // Impressão: uma por conta por dia. Sai aqui, e não no render, porque
        // "o servidor autorizou e o componente montou" é o fato que interessa;
        // um `useEffect` de render dispararia de novo a cada navegação do dia.
        let alreadyCounted = false
        try {
          alreadyCounted = window.localStorage.getItem(shownKey) === '1'
          window.localStorage.setItem(shownKey, '1')
        } catch {
          // Sem localStorage a impressão pode duplicar; melhor duplicar do que perder.
        }
        if (!alreadyCounted) {
          void trackEvent('trial_active_banner_shown', {
            credits_granted: g,
            credits_used: typeof trial.creditsUsedForDisplay === 'number' ? trial.creditsUsedForDisplay : 0,
            ms_left: left,
            ...firstDeliveryExposure,
            // O A/B de 3d vs 7d é julgado por conversão, mas a leitura de
            // "urgência funciona?" precisa saber QUAL prazo a pessoa leu.
            time_left_label: formatTimeLeft(left),
          })
        }
      })
      .catch(() => {
        // Falha de rede não vira upsell: sem verdade do servidor, nada aparece.
        if (!cancelled) setSettled(true) // KINEO-STUDIO-CLS-2026-10-13: a reserva sai
      })

    return () => {
      cancelled = true
    }
  }, [dismissKey, refreshToken, returnLadderShownKey, shownKey])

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
        // O checkout resolve a moeda de novo no servidor, pelo header de IP: um
        // fallback para USD aqui muda o RÓTULO, nunca a cobrança.
        if (!cancelled) setCurrency('usd')
      })
    return () => {
      cancelled = true
    }
  }, [open])

  // Conta uma visualização apenas quando metade da nova ação realmente entrou
  // em viewport. O fetch autorizar a superfície não significa que a pessoa a
  // viu, especialmente quando ela volta a uma rota com scroll restaurado.
  useEffect(() => {
    if (!open || msLeft === null || !returnLadder.eligible) return
    const element = returnLadderRef.current
    if (!element) return

    let tracked = false
    const recordView = () => {
      if (tracked) return
      tracked = true
      let alreadyCounted = false
      try {
        alreadyCounted = window.localStorage.getItem(returnLadderShownKey) === '1'
        window.localStorage.setItem(returnLadderShownKey, '1')
      } catch {
        // Sem localStorage a impressão pode duplicar; o caminho continua útil.
      }
      if (alreadyCounted) return
      void trackEvent('trial_balance_bridge_viewed', {
        source: 'trial_active_banner_return',
        surface: 'persistent_trial_banner',
        bridge_version: returnLadder.version,
        target_engine: returnLadder.engine,
        target_duration: returnLadder.duration,
        credits_before: returnLadder.creditsBefore,
        credits_required: returnLadder.cost,
        credits_after_success: returnLadder.creditsAfterSuccess,
        ms_left: msLeft,
      })
    }

    if (typeof IntersectionObserver === 'undefined') {
      recordView()
      return
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5)) {
        recordView()
        observer.disconnect()
      }
    }, { threshold: [0.5] })
    observer.observe(element)
    return () => observer.disconnect()
  }, [
    open,
    msLeft,
    returnLadder.creditsAfterSuccess,
    returnLadder.creditsBefore,
    returnLadder.cost,
    returnLadder.duration,
    returnLadder.eligible,
    returnLadder.engine,
    returnLadder.version,
    returnLadderShownKey,
  ])

  // KINEO-TRIAL-ACTIVE-SUBSCRIPTION-DENOMINATOR-2026-09-03 — the daily banner
  // mount is not a human view and mixes three different modes. Observe only
  // the real subscription button, after the first-delivery action is no longer
  // eligible, for one continuous second in a visible tab. This adds no UI and
  // changes neither the offer nor Checkout.
  useEffect(() => {
    if (!open || msLeft === null || firstDelivery.eligible) return
    const target = subscriptionCtaRef.current
    if (!target || typeof IntersectionObserver === 'undefined') return

    let storage: Storage | null = null
    try {
      storage = window.localStorage
    } catch {
      // Storage denial keeps the CTA functional but fails this measurement
      // closed instead of inflating the denominator on every navigation.
      return
    }

    let currentEntry: IntersectionObserverEntry | null = null
    let completedVideoConfirmed = false
    let evidenceInFlight: Promise<void> | null = null
    let cancelled = false

    const qualifies = () => shouldCountTrialActiveSubscriptionCtaView({
      open,
      subscriptionCtaEligible: !firstDelivery.eligible,
      completedVideoConfirmed,
      isIntersecting: currentEntry?.isIntersecting === true,
      intersectionRatio: currentEntry?.intersectionRatio ?? 0,
      documentVisible: document.visibilityState === 'visible',
    })

    const recorder = createTrialActiveSubscriptionCtaViewRecorder({
      userKey,
      storage,
      metadata: trialActiveSubscriptionCtaViewMetadata({
        returnLadderRendered: returnLadder.eligible,
        // O tier que a pessoa VÊ no botão. A porta de $1 (produto de Creator)
        // está aposentada por constante (TRIAL_DOOR_LIVE=false); se voltar,
        // este campo tem de acompanhar a decisão dela.
        tier: TRIAL_CTA_PRIMARY_TIER,
      }),
      transport: (eventName, metadata) => trackClosedEvent(eventName, metadata),
    })
    if (recorder.wasSettled()) return

    const dwell = createTrialActiveSubscriptionCtaDwellController({
      qualifies,
      onDwell: () => {
        void recorder.recordOnce().then((outcome) => {
          if (outcome === 'not_stored' && dwell.canContinue()) dwell.reopen()
        })
      },
    })

    const refreshDeliveryEvidence = (): Promise<void> => {
      if (completedVideoConfirmed || evidenceInFlight) return evidenceInFlight ?? Promise.resolve()
      evidenceInFlight = fetch('/api/videos', {
        cache: 'no-store',
        credentials: 'same-origin',
      }).then(async (response) => {
        if (!response.ok) return
        const payload = await response.json().catch(() => null) as VideosEvidencePayload | null
        if (payload?.historyReliable === true && typeof payload.completedCount === 'number' && payload.completedCount >= 1) {
          completedVideoConfirmed = true
        }
      }).catch(() => {
        // Missing authority means no post-delivery measurement, never a guess.
      }).finally(() => {
        evidenceInFlight = null
      })
      return evidenceInFlight
    }

    const refreshAndUpdate = () => {
      dwell.update()
      if (
        currentEntry?.isIntersecting !== true ||
        currentEntry.intersectionRatio < TRIAL_ACTIVE_SUBSCRIPTION_CTA_VIEW_RATIO ||
        document.visibilityState !== 'visible'
      ) return
      void refreshDeliveryEvidence().then(() => {
        if (!cancelled) dwell.update()
      })
    }

    const observer = new IntersectionObserver((entries) => {
      currentEntry = entries[0] ?? null
      refreshAndUpdate()
    }, { threshold: [TRIAL_ACTIVE_SUBSCRIPTION_CTA_VIEW_RATIO] })
    const handleVisibility = () => refreshAndUpdate()
    const handleFocus = () => refreshAndUpdate()

    observer.observe(target)
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('focus', handleFocus)
    subscriptionCtaViewStopRef.current = () => dwell.stop()
    return () => {
      cancelled = true
      dwell.stop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('focus', handleFocus)
      subscriptionCtaViewStopRef.current = () => {}
    }
  }, [
    firstDelivery.eligible,
    msLeft,
    open,
    returnLadder.eligible,
    refreshToken,
    userKey,
  ])

  const dismiss = useCallback(() => {
    // Desfecho ANTES do efeito: ação sem registro é instrumento cego.
    void trackEvent('trial_active_banner_dismissed', { ms_left: msLeft })
    try {
      window.localStorage.setItem(dismissKey, '1')
    } catch {
      // Sem localStorage o banner volta na próxima navegação. Chato, não grave.
    }
    setOpen(false)
  }, [dismissKey, msLeft])

  if (!open || msLeft === null) {
    // KINEO-STUDIO-CLS-2026-10-13 — só a caixa vazia, e só antes da 1ª resposta. Mesmas classes de margem do banner.
    if (reserve && !settled) {
      return (
        <div
          aria-hidden="true"
          data-trial-banner-reserve="1"
          className="kineo-aviso-teste mx-3 mt-3 rounded-xl md:mx-6"
          style={{ minHeight: TRIAL_BANNER_RESERVE_MIN_HEIGHT, background: 'linear-gradient(135deg, rgba(41,151,255,.12), rgba(41,151,255,.04))', border: '1px solid rgba(41,151,255,.32)' }}
        />
      )
    }
    return null
  }

  const timeLeft = formatTimeLeft(msLeft)
  if (timeLeft === null) return null

  // KINEO-TRIAL-CTA-STARTER-PRIMEIRO-2026-09-27 — preço, nome e destino do
  // botão principal derivam de TRIAL_CTA_PRIMARY_TIER (teste de 27/09:
  // Starter primeiro; Creator vira link secundário logo abaixo).
  const introEligible = currency !== null && hasIntroOffer(TRIAL_CTA_PRIMARY_TIER, currency, region)
  const priceMinor =
    currency !== null
      ? introEligible
        ? getIntroPrice(TRIAL_CTA_PRIMARY_TIER, currency, region)
        : getTierPrice(TRIAL_CTA_PRIMARY_TIER, currency, region)
      : null
  // Preço SEMPRE de lib/checkoutPricing, por moeda. Zero literal nesta tela.
  const priceLabel = currency !== null && priceMinor !== null ? formatCheckoutMoney(currency, priceMinor) : null
  const primaryTierName = TRIAL_CTA_TIER_NAME[TRIAL_CTA_PRIMARY_TIER]

  // KINEO-TRIAL-CTA-PORTA-1USD-2026-09-07 — a MESMA fonte única que a caixa de
  // export limpo, o modal de fim de trial e a porta do primeiro filme
  // consomem. Este CTA era o último ponto desta tela que ainda mandava para o
  // mês CHEIO, e a ordem do fundador de 07/09 16:40 é explícita: onde houver
  // preço na tela, a primeira opção passa a ser o trial de $1 — sem esconder o
  // plano. Quando a porta não é visível (moeda ainda resolvendo, ou conta que
  // já pagou), a queda é HONESTA: volta o rótulo e o destino de sempre.
  const subscriptionDoor = decideTrialDoorOffer({
    hasPaid: !notPaidProven,
    entryFeeLabel: currency !== null ? formatCheckoutMoney(currency, CARD_TRIAL_ENTRY_FEE_MINOR) : null,
    monthlyLabel: currency !== null ? formatCheckoutMoney(currency, getTierPrice('basic', currency, region)) : null,
    grantCredits: CARD_TRIAL_GRANT_CREDITS,
    trialDays: CARD_TRIAL_DAYS,
    unlocksCurrentFilm: false,
  })
  // Quando a porta de $1 está visível, ela manda no botão: o rótulo dela diz
  // "Creator" e o destino tem de bater. Fora dela, o tier é o da constante.
  const primaryCtaTier: 'starter' | 'basic' = subscriptionDoor.visible ? 'basic' : TRIAL_CTA_PRIMARY_TIER
  // O link secundário de Creator só existe quando o principal é OUTRO plano:
  // com a constante em 'basic' seria o mesmo plano duas vezes, e some sozinho.
  const creatorLinkRendered = !subscriptionDoor.visible && TRIAL_CTA_PRIMARY_TIER !== 'basic'

  // Vídeos cinematográficos que a concessão realmente compra. DERIVADO, nunca
  // redigitado: no dia em que o custo do motor mudar, esta frase acompanha.
  const trialVideos = SEEDANCE_COST > 0 ? Math.floor(granted / SEEDANCE_COST) : 0

  // O contador só é impresso quando já argumenta A FAVOR de comprar — metade da
  // concessão ou mais. Limiar DELIBERADAMENTE igual ao da caixa pós-vídeo
  // (KINEO-TRIAL-OFFER-SCARCITY-2026-08-08): abaixo dele, dizer "you've used 1
  // of 40" é a própria oferta lembrando que ainda sobra muito.
  const counterRendered = granted > 0 && used !== null && used * 2 >= granted
  const startFirstPremiumDelivery = () => {
    if (!firstDeliveryDetourShown) return // KINEO-PRIMEIRO-FILME-3110 — era `!firstDelivery.eligible`; agora também não sai da tela de geração
    void trackEvent('trial_first_delivery_clicked', {
      source: 'trial_active_banner',
      version: firstDelivery.version,
      target_engine: firstDelivery.engine,
      target_duration: firstDelivery.duration,
      credits_before: firstDelivery.creditsBefore,
      credits_required: firstDelivery.cost,
      credits_after_success: firstDelivery.creditsAfterSuccess,
      ms_left: msLeft,
    })
    // KINEO-TRIAL-FIRST-BRIEF-2026-08-30 — the old CTA chose engine and
    // duration but opened Studio with a blank idea. That recreated the exact
    // activation decision this button promised to remove. Reuse the same
    // editable, founder-approved mystery brief as the home first-win route,
    // while keeping this trial campaign isolated. Studio remains the review
    // boundary: no analysis, render, provider call or credit spend starts here.
    window.location.assign(buildOnboardingGoalStudioHref(DEFAULT_ONBOARDING_GOAL, {
      duration: firstDelivery.duration,
      intentCampaign: firstDelivery.version, // KINEO-ENTRADA-SEEDANCE15: a versão da decisão (15 s ou a antiga de 35 s)
    }))
  }
  const continueTrialWithReturnLadder = () => {
    if (!returnLadder.eligible) return
    const href = buildTrialReturnLadderHref(returnLadder)
    if (!href) return
    void trackEvent('trial_balance_bridge_clicked', {
      source: 'trial_active_banner_return',
      surface: 'persistent_trial_banner',
      bridge_version: returnLadder.version,
      target_engine: returnLadder.engine,
      target_duration: returnLadder.duration,
      credits_before: returnLadder.creditsBefore,
      credits_required: returnLadder.cost,
      credits_after_success: returnLadder.creditsAfterSuccess,
      ms_left: msLeft,
    })
    window.location.assign(href)
  }

  return (
    <div
      role="region"
      aria-label="Free trial status"
      className="kineo-aviso-teste mx-3 mt-3 rounded-xl px-4 py-3 md:mx-6"
      style={{
        background: 'linear-gradient(135deg, rgba(41,151,255,.12), rgba(41,151,255,.04))',
        border: '1px solid rgba(41,151,255,.32)',
      }}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          {/* A MANCHETE É O PRAZO. Ver decisão 2 no topo do arquivo. */}
          {/* KINEO-COPY-HONESTA-C-2026-09-27 — o nome do plano (Creator) saiu da manchete: desde o V3 (Starter primeiro) o CTA logo abaixo diz
              "Continue on Starter after the trial", e o trial de hoje é grátis e sem cartão — TRIAL_CREDIT_CAP concedido no
              cadastro "SEM tocar em Stripe" (lib/reverseTrial.ts) e CARD_TRIAL_LIVE = false (lib/checkoutPricing.ts). */}
          <p className="text-sm font-black" style={{ color: '#5cb3ff', lineHeight: 1.4 }}>
            You&apos;re on your free trial — ends {timeLeft}
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--muted2)', lineHeight: 1.5 }}>
            {/* O que a concessão É, em unidades que a pessoa reconhece. "40
                créditos" não significa nada para quem nunca gastou um. */}
            {trialVideos > 0
              ? `${granted} credits included — about ${trialVideos} cinematic AI video${trialVideos === 1 ? '' : 's'}, watermarked until you upgrade.`
              : `${granted} credits included — cinematic AI engine, watermarked until you upgrade.`}
          </p>
          {counterRendered && (
            <p className="mt-1 text-xs font-bold" style={{ color: '#5cb3ff', lineHeight: 1.45 }}>
              {used} of {granted} trial credits used
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss trial banner"
          // 44x44: alvo de toque real. A revisão do painel de download de 07/08
          // pagou por um botão de fechar de 12x20 nesta mesma classe de tela.
          className="flex shrink-0 items-center justify-center rounded-lg"
          style={{ width: 44, height: 44, color: 'var(--muted2)', fontSize: 18, lineHeight: 1 }}
        >
          ×
        </button>
      </div>
      {firstDeliveryDetourShown && ( // KINEO-PRIMEIRO-FILME-3110 — era `firstDelivery.eligible`
        <div
          data-trial-first-delivery={firstDelivery.version}
          className="mt-3 rounded-xl px-3 py-3"
          style={{
            background: 'rgba(52,211,153,.07)',
            border: '1px solid rgba(52,211,153,.28)',
          }}
        >
          <p className="text-xs font-black" style={{ color: '#f5f5f7', lineHeight: 1.45 }}>
            Start premium — then prove you can repeat it.
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--muted2)', lineHeight: 1.45 }}>
            Your {firstDelivery.creditsBefore} credits cover a {firstDelivery.duration}s Seedance episode ({firstDelivery.cost} credits)
            {firstDelivery.fastRepeatsAfterSuccess > 0
              ? ` and leave ${firstDelivery.creditsAfterSuccess} for ${firstDelivery.fastRepeatsAfterSuccess} Fast ${firstDelivery.fastRepeatDuration}s episode${firstDelivery.fastRepeatsAfterSuccess === 1 ? '' : 's'}.`
              : '. This uses the premium balance already available in your trial.'}{' '}
            No card required. Nothing starts until you review the setup.
          </p>
          <button
            type="button"
            onClick={startFirstPremiumDelivery}
            className="mt-2 inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-xs font-black"
            style={{
              color: '#06281d',
              background: '#34d399',
              border: 0,
              cursor: 'pointer',
              boxShadow: '0 6px 20px rgba(52,211,153,.2)',
            }}
          >
            Build my {firstDelivery.duration}s Seedance episode →
          </button>
        </div>
      )}
      {firstDelivery.eligible && <TrialFirstFilmPayDoor userKey={userKey} dayKey={dayRef.current} currency={currency} region={region} notPaidProven={notPaidProven} creditsBefore={firstDelivery.creditsBefore} msLeft={msLeft} />}
      {!firstDelivery.eligible && returnLadder.eligible && (
        <div
          ref={returnLadderRef}
          data-trial-return-ladder={returnLadder.version}
          className="mt-3 rounded-xl px-3 py-3"
          style={{
            background: 'rgba(255,255,255,.045)',
            border: '1px solid rgba(92,179,255,.24)',
          }}
        >
          <p className="text-xs font-black" style={{ color: '#f5f5f7', lineHeight: 1.45 }}>
            {returnLadder.creditsBefore} credits left — enough for a {returnLadder.duration}s {returnLadder.engineLabel} film.
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--muted2)', lineHeight: 1.45 }}>
            {returnLadder.engine === 'fast'
              ? 'Use the balance already in your trial for another film before it ends.'
              : 'Use the trial on a premium generated film before it ends.'}{' '}
            You review the setup before anything starts.
          </p>
          <button
            type="button"
            onClick={continueTrialWithReturnLadder}
            className="mt-2 inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-xs font-black"
            style={{
              color: '#5cb3ff',
              background: 'rgba(41,151,255,.10)',
              border: '1px solid rgba(41,151,255,.38)',
              cursor: 'pointer',
            }}
          >
            Set up my {returnLadder.duration}s {returnLadder.engineLabel} film →
          </button>
        </div>
      )}
      {!firstDelivery.eligible && <button
        ref={subscriptionCtaRef}
        type="button"
        onClick={() => planStep.open(primaryCtaTier, subscriptionDoor.visible ? subscriptionDoor.priceNote : priceLabel ? `${priceLabel}/month` : null, () => {
          subscriptionCtaViewStopRef.current()
          // Evento ANTES da navegação: depois do redirect da Stripe não existe
          // mais página para emitir nada. `launch()` pode recusar (trava de
          // duplo clique) e o desfecho fica com o próprio hook.
          void trackEvent('trial_active_banner_cta', {
            ...trialActiveSubscriptionCtaClickMetadata({
              returnLadderRendered: returnLadder.eligible,
              tier: primaryCtaTier,
            }),
            tier: primaryCtaTier,
            cta_role: 'primary',
            ms_left: msLeft,
            time_left_label: timeLeft,
            display_currency: currency ?? 'resolving',
            price_region: region,
            displayed_price_minor: priceMinor,
            credits_granted: granted,
            credits_used: used,
            trial_counter_rendered: counterRendered,
            trial_door: subscriptionDoor.visible,
            card_trial: subscriptionDoor.visible ? '1' : null,
            trial_door_reason: subscriptionDoor.reason,
          })
          // O destino segue a MESMA decisão que pintou o rótulo — nunca uma
          // segunda régua. `intro=1` continua no ramo de queda porque é o link
          // histórico das outras superfícies de Creator (e um no-op de preço
          // desde a V5); quem valida elegibilidade é sempre o servidor, que
          // recusa `?trial=1` para quem já pagou.
          checkout.launch(
            primaryCtaTier,
            subscriptionDoor.visible
              ? `/api/stripe/checkout?tier=basic&billing=monthly&trial=1&intent_campaign=${TRIAL_ACTIVE_BANNER_DOOR_VERSION}`
              : `/api/stripe/checkout?tier=${TRIAL_CTA_PRIMARY_TIER}&intro=1`,
            {
              ...trialActiveSubscriptionCtaClickMetadata({
                returnLadderRendered: returnLadder.eligible,
                tier: primaryCtaTier,
              }),
              tier: primaryCtaTier,
              cta_role: 'primary',
              pricing_surface: 'trial_active_banner',
              card_trial: subscriptionDoor.visible ? '1' : '0',
              intent_campaign: subscriptionDoor.visible ? TRIAL_ACTIVE_BANNER_DOOR_VERSION : null,
            },
          )
        })}
        disabled={checkout.pending !== null}
        // ═══ KINEO-TRIAL-CTA-TAPTARGET-2026-08-12 ═══════════════════════════
        // O QUE NÃO MUDOU, DE PROPÓSITO: continua um LINK sublinhado, sem
        // fundo, sem gradiente, sem sombra. A decisão de manter este CTA
        // visualmente SECUNDÁRIO está escrita no topo deste arquivo ("esta tela
        // não é um segundo pedido de venda... por isso o CTA é secundário") e
        // não é minha para reverter — reverter é decisão do fundador, com a
        // medição no relatório. Peso visual: idêntico.
        //
        // O QUE MUDOU: o ALVO DE TOQUE. `text-xs` sem padding é uma caixa de
        // ~16px de altura (Tailwind: font 12px / line-height 16px). O botão de
        // DISPENSAR, 30 linhas acima neste mesmo componente, tem 44x44 — com o
        // comentário que explica por quê, escrito depois de a revisão de 07/08
        // pagar por um botão de 12x20 nesta mesma classe de tela. A regra foi
        // aplicada ao botão de ir embora e não ao de comprar.
        //
        // 16px está abaixo do mínimo de 24x24 do WCAG 2.2 (2.5.8, nível AA) e
        // muito abaixo dos 44x44 que este arquivo já pratica. Num produto cuja
        // superfície é vertical/mobile, o pedido de venda ser o único controle
        // não-tocável da tela é defeito, não sobriedade.
        //
        // Placar que motivou (medido 12/08 ~21:5xZ, contas internas FORA,
        // impressões→cliques, por PESSOA):
        //
        //   · este banner ............ 99 → 1   (1,0%)   · dispensas: 17
        //   · caixa pós-vídeo ........ 54 → 3   (5,6%)
        //   · modal de downgrade ..... 12 → 3   (n<30: contagem crua, sem %)
        //
        // As TRÊS disparam o MESMO `checkout.launch('basic', '/api/stripe/
        // checkout?tier=basic&intro=1')` — mesma oferta, mesmo tier, mesmo
        // preço. Entre as duas com n publicável, a que tem botão de verdade
        // clica 5,5x mais por impressão. O modal fica em contagem crua porque
        // 12 impressões estão abaixo do piso de 30 desta casa para publicar
        // percentual.
        //
        // ⚠️ ISTO NÃO É PROVA DE CAUSA. n=1 no numerador deste banner. É o
        // único diferencial ESTRUTURAL entre as três telas e o conserto custa
        // zero — e o botão de dispensar, que tem alvo de 44x44, foi tocado por
        // 17 pessoas contra 1 do de comprar.
        //
        // O que dá peso ao 1: a cadeia inteira é do MESMO user_id (75f76a4c),
        // conferida linha a linha em `events`, e é a única da história:
        //
        //   21:26:07.919  trial_active_banner_cta   ← este botão
        //   21:26:08.903  checkout_started          ← sessão Stripe em 984 ms
        //   21:26:40.573  payment_success
        //   21:26:40.961  trial_converted
        //
        // 32,7 s do clique ao pago, sem uma única passagem por `/pricing`. A
        // ÚNICA conversão trial→pago que este produto já teve nasceu neste
        // link de 12px e pulou a página de preço inteira — enquanto todos os
        // e-mails de ciclo de vida da casa apontam para `/pricing`.
        // ═══ KINEO-TRIAL-CTA-VIRA-BOTAO-2026-08-25 ═════════════════════════
        // A decisão que o comentário acima reservou ("reverter é decisão do
        // fundador, com a medição no relatório") foi tomada: em 25/08 o
        // fundador transferiu a execução ("todos são seus, tem autorização pra
        // tudo") e a medição está madura — as três superfícies disparam o MESMO
        // checkout e a única diferença estrutural era o peso visual: link 1,0%
        // vs botão 5,6% por impressão, com 17 pessoas tocando o dispensar de
        // 44px contra 1 no link de compra. O anúncio continua anúncio (mesma
        // posição, sem z-index, manchete segue sendo o prazo); só o pedido
        // deixou de ser o único controle envergonhado da tela. Se em 7 dias a
        // taxa não subir, volta o link e o comentário acima ganha o desfecho.
        className="mt-2 inline-flex items-center justify-center rounded-xl px-4 text-xs font-black"
        style={{
          color: '#fff',
          background: checkout.pending !== null ? 'rgba(41,151,255,.45)' : '#2997ff',
          border: 0,
          cursor: checkout.pending !== null ? 'wait' : 'pointer',
          // `minHeight` e não `height`: com rótulo longo em moeda local
          // ("Keep Creator after the trial — R$ 99,90") a linha pode quebrar, e
          // altura fixa cortaria o texto em vez de crescer.
          minHeight: 44,
          paddingTop: 6,
          paddingBottom: 6,
          textAlign: 'center',
          boxShadow: checkout.pending !== null ? 'none' : '0 6px 20px rgba(41,151,255,.3)',
        }}
      >
        {checkout.pending !== null
          ? 'Opening checkout…'
          : (subscriptionDoor.visible && subscriptionDoor.buttonLabel) ||
            (priceLabel ? `Continue on ${primaryTierName} after the trial — ${priceLabel}/mo` : `Continue on ${primaryTierName} after the trial`)}
      </button>}
      {/* KINEO-TRIAL-CTA-STARTER-PRIMEIRO-2026-09-27 — o Creator não sai da
          tela: vira link secundário, com o grant DERIVADO (TIER_CREDITS.basic)
          e o MESMO destino histórico. O evento leva o tier real (basic) e
          cta_role 'secondary', para o placar separar os dois cliques. */}
      {!firstDelivery.eligible && creatorLinkRendered && (
        <button
          type="button"
          onClick={() => planStep.open('basic', currency ? `${formatCheckoutMoney(currency, getTierPrice('basic', currency, region))}/month` : null, () => {
            subscriptionCtaViewStopRef.current()
            void trackEvent('trial_active_banner_cta', {
              ...trialActiveSubscriptionCtaClickMetadata({
                returnLadderRendered: returnLadder.eligible,
                tier: 'basic',
              }),
              tier: 'basic',
              cta_role: 'secondary',
              ms_left: msLeft,
              time_left_label: timeLeft,
              display_currency: currency ?? 'resolving',
              price_region: region,
              displayed_price_minor: currency !== null ? getTierPrice('basic', currency, region) : null,
              credits_granted: granted,
              credits_used: used,
              trial_counter_rendered: counterRendered,
              trial_door: subscriptionDoor.visible,
              card_trial: null,
              trial_door_reason: subscriptionDoor.reason,
            })
            checkout.launch('basic', '/api/stripe/checkout?tier=basic&intro=1', {
              ...trialActiveSubscriptionCtaClickMetadata({
                returnLadderRendered: returnLadder.eligible,
                tier: 'basic',
              }),
              tier: 'basic',
              cta_role: 'secondary',
              pricing_surface: 'trial_active_banner',
              card_trial: '0',
              intent_campaign: null,
            })
          })}
          disabled={checkout.pending !== null}
          // Link, não botão: o pedido principal é o de cima. 44px de alvo de
          // toque como o resto desta tela.
          className="mt-1 flex min-h-11 items-center text-xs font-bold"
          style={{
            color: '#8ec5ff',
            background: 'transparent',
            border: 0,
            padding: 0,
            cursor: checkout.pending !== null ? 'wait' : 'pointer',
            textDecoration: 'underline',
            textUnderlineOffset: 3,
          }}
        >
          need more? Creator · {TIER_CREDITS.basic} cr
        </button>
      )}
      {/* A nota de preço não é enfeite: sem ela o botão diria "$1" e calaria o
          que acontece no dia 8. A frase vem pronta do núcleo — esta tela não
          escreve dinheiro à mão. */}
      {!firstDelivery.eligible && subscriptionDoor.visible && subscriptionDoor.priceNote && (
        <p className="mt-1 text-xs" style={{ color: 'var(--muted2)', lineHeight: 1.45 }}>
          {subscriptionDoor.priceNote}
        </p>
      )}
      {!firstDelivery.eligible && checkout.error && (
        <p className="mt-1 text-xs" style={{ color: '#ff6b6b' }}>
          {checkout.error}
        </p>
      )}
      {planStep.panel}
    </div>
  )
}
