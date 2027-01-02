'use client'

import SegundoNaVolta0201 from '@/components/checkout/SegundoNaVolta0201'
import { useMensagem, useTelaCoordenada } from '@/components/Maestro2912'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { isNonCommercialSurface } from '@/lib/nonCommercialSurface'
import { withCheckoutSession } from '@/lib/growth/checkoutResumeSession'
import styles from './CheckoutResumeBanner.module.css'
import CheckoutTerms, { CheckoutText, SavedPlanTitle } from './checkout/CheckoutTerms'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { useCheckoutLaunch, useStalledCheckout } from '@/lib/checkoutTelemetry'
import {
  formatCheckoutResumeMoney,
  formatCheckoutResumePlanFitGoal,
  onSavedCheckoutRestore,
  timelyCheckoutOffer,
  type CheckoutResumeOffer,
} from '@/lib/checkoutResumeSurface'
import {
  CHECKOUT_RESUME_DWELL_MS,
  CHECKOUT_RESUME_CHOICE_VERSION,
  CHECKOUT_RESUME_RETRY_DELAY_MS,
  CHECKOUT_RESUME_VISIBLE_RATIO,
  checkoutResumeHumanViewOfferKey,
  createCheckoutResumeDwellController,
  createCheckoutResumeRecorder,
  shouldRecordCheckoutResumeAfterDwell,
} from '@/lib/growth/checkoutResumeHumanView'
import { useCheckoutResumeFilm } from '@/components/useCheckoutResumeFilm'
import { checkoutResumeFilmTelemetry } from '@/lib/growth/checkoutResumeFilm'
import {
  CHECKOUT_RESUME_DELIVERY_GUARD_VERSION,
  nextCheckoutResumeDeliveryDelay,
  readCheckoutResumeDeliveryProbe,
  type CheckoutResumeDeliveryProbe,
  type CheckoutResumeDeliveryState,
} from '@/lib/growth/checkoutResumeDeliveryGuard'


function dismissalKey(offer: CheckoutResumeOffer) {
  return 'kineo:checkout-dismissed:' + (offer.dismissalKey ?? offer.resumeUrl)
}

function dismissedOnDevice(key: string) {
  try {
    const until = window.localStorage.getItem(key)
    if (until && Number(until) > Date.now()) return true
    if (until) window.localStorage.removeItem(key)
  } catch { /* Storage may be disabled. */ }
  return false
}

function comparePlansHref({ tier, billing, filmComplete }: CheckoutResumeOffer) {
  if (filmComplete) {
    const params = new URLSearchParams({
      intent_campaign: 'checkout_resume_smaller_v1', billing: 'monthly', tier, film_complete: filmComplete.id,
    })
    return '/pricing?' + params + '#plans'
  }
  const period = tier !== 'autopilot' && billing === 'annual' ? 'annual' : 'monthly'
  return '/pricing?intent_campaign=checkout_resume_smaller_v1&billing=' + period + '#plans'
}

const HIDDEN_PATHS = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/auth',
  '/checkout/success',
  '/checkout/cancelled',
  // The page after leaving payment for the longer film already shows that offer, with its price and button.
  '/film-complete',
  // The pricing page owns a calmer, contextual recovery surface. Showing both
  // would ask the same buyer to resume twice in the same viewport.
  '/pricing',
  // ONDA4 #16 (14/08) — /v/[id] e pagina de aquisicao para anonimo em 4G:
  // nada de fetch de resume nem banner de compra la.
  '/v',
]

function shouldHide(pathname: string): boolean {
  return isNonCommercialSurface(pathname) || HIDDEN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
}

export default function CheckoutResumeBanner() {
  const pathname = usePathname()
  const [offer, setOffer] = useState<CheckoutResumeOffer | null>(null)
  const [deliveryState, setDeliveryState] = useState<CheckoutResumeDeliveryState>('checking')
  const viewedKey = useRef<string | null>(null)
  const dismissedChoice = useRef<string | null>(null)
  const deliverySuppressedKey = useRef<string | null>(null)
  // Only the authenticated order identifies this checkout's source film.
  const film = useCheckoutResumeFilm(deliveryState === 'clear' ? offer?.filmComplete?.sourceVideoId : undefined)
  const [showPreview, setShowPreview] = useState(false)
  // CSS hides the video on narrow screens or for reduced motion. Avoid
  // downloading it and counting a loaded preview behind that hidden slot.
  const hasProof = Boolean(film)
  useEffect(() => {
    if (!hasProof || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(min-width: 376px) and (prefers-reduced-motion: no-preference)')
    const sync = () => setShowPreview(media.matches)
    sync()
    media.addEventListener?.('change', sync)
    return () => media.removeEventListener?.('change', sync)
  }, [hasProof])
  const filmLoadedKey = useRef<string | null>(null)
  const choiceRef = useRef<HTMLDivElement | null>(null)
  const humanViewStopRef = useRef<(() => void) | null>(null)
  const checkout = useCheckoutLaunch('checkout_resume_banner')
  const [returns, setReturns] = useState(0)
  const [checked, check] = useState('')
  const stalled = useStalledCheckout()
  const coordinated = useTelaCoordenada()
  const visible = useMensagem('retomada', shouldHide(pathname) || stalled ? false :
    checked !== pathname || (offer && deliveryState === 'checking') ? 'aguarde' : !!offer && deliveryState === 'clear')
  useEffect(() => {
    if (!offer || shouldHide(pathname)) return
    return onSavedCheckoutRestore(() => {
      humanViewStopRef.current?.()
      setOffer(null)
      setDeliveryState('checking')
      setReturns(n => n + 1)
    }, offer.quoteLifetimeMs)
  }, [offer, pathname])
  // KINEO-CHECKOUT-REDIRECT-2026-08-08 — os dois cards ocupam o MESMO canto.
  // Enquanto o CTA de resgate (checkout travado agora, sessão viva) está no ar,
  // este banner ("seu checkout está salvo") sai da frente: são dois pedidos
  // concorrentes no instante mais sensível da jornada, e o urgente é o outro.
  const humanViewStateRef = useRef<{
    offerKey: string | null
    pathname: string
    stalled: boolean
    checkoutPending: boolean
  }>({
    offerKey: null,
    pathname,
    stalled: false,
    checkoutPending: false,
  })
  // Updated during render so an old passive-effect timer sees the new state
  // before its cleanup runs. This makes the race fail closed.
  humanViewStateRef.current = {
    offerKey: offer ? checkoutResumeHumanViewOfferKey(offer) : null,
    pathname,
    stalled: Boolean(stalled),
    checkoutPending: checkout.pending !== null,
  }

  useEffect(() => {
    if (shouldHide(pathname)) {
      setOffer(null)
      return
    }

    const controller = new AbortController()
    const requestedAt = performance.now()
    void withCheckoutSession(controller.signal, () => fetch('/api/stripe/checkout/resume', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    }))
      .then(async (response) => {
        if (!response?.ok) return null
        return response.json() as Promise<CheckoutResumeOffer | { available: false }>
      })
      .then((result) => {
        if (controller.signal.aborted) return
        if (!result || result.available !== true || result.filmComplete || (result.reviewFilm && pathname === '/studio/film-ready')) {
          setOffer(null)
          return
        }
        // The dismiss POST can still be in flight when a navigation or
        // cached page restore finishes its GET. Respect the local choice.
        const key = dismissalKey(result)
        if (!result.reopenedAfterDeliveryDismissal && (dismissedChoice.current === key || dismissedOnDevice(key))) {
          setOffer(null)
          return
        }
        const current = timelyCheckoutOffer(result, performance.now() - requestedAt)
        setOffer(current)
        if (!current) return
        dismissedChoice.current = null
      })
      .catch(() => {
        // Checkout recovery is optional and must never disturb the page.
      })

      .finally(() => { if (!controller.signal.aborted) check(pathname) })
    return () => controller.abort()
  }, [pathname, returns])

  // CAIXA R15 — a saved-checkout reminder used to compete with the product
  // while the buyer's film was still rendering. Keep the saved choice, hide
  // only the payment prompt, and let it return after the owner-scoped active
  // render probe becomes terminal. Two idle rechecks catch a render that starts
  // just after this global layout mounted; sustained polling happens only while
  // work is actually in flight.
  useEffect(() => {
    if (!offer || shouldHide(pathname)) {
      setDeliveryState('checking')
      return
    }

    const controller = new AbortController()
    let timer: number | null = null
    let stopped = false
    let idleChecks = 0
    let wasRendering = false
    const offerKey = checkoutResumeHumanViewOfferKey(offer)

    const probe = async () => {
      let result: CheckoutResumeDeliveryProbe = { state: 'clear', resumable: false }
      try {
        const response = await fetch('/api/compose/active', {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
          signal: controller.signal,
        })
        if (response.ok) {
          result = readCheckoutResumeDeliveryProbe(await response.json().catch(() => null))
        }
      } catch {
        // Optional truth probe: fail open, never erase a legitimate recovery.
      }
      if (stopped) return

      if (result.state === 'rendering') {
        wasRendering = true
        setDeliveryState('rendering')
        const suppressionKey = `${offerKey}:${pathname}`
        if (deliverySuppressedKey.current !== suppressionKey) {
          deliverySuppressedKey.current = suppressionKey
          void trackEvent('checkout_resume_suppressed_active_render', {
            version: CHECKOUT_RESUME_DELIVERY_GUARD_VERSION,
            path: pathname,
            resumable: result.resumable,
          })
        }
      } else {
        idleChecks += 1
        deliverySuppressedKey.current = null
        setDeliveryState('clear')
      }

      const delay = nextCheckoutResumeDeliveryDelay({
        state: result.state,
        idleChecks,
        wasRendering,
      })
      if (delay !== null) timer = window.setTimeout(() => void probe(), delay)
    }

    setDeliveryState('checking')
    void probe()
    return () => {
      stopped = true
      controller.abort()
      if (timer !== null) window.clearTimeout(timer)
    }
  }, [offer, pathname])

  // checkout_resume_banner_viewed remains the technical denominator: the
  // server found a resumable choice. This event is the human denominator:
  // both actions occupied at least half of their own box for one continuous
  // second in a visible tab, while no urgent stalled-checkout card covered it.
  useEffect(() => {
    if (
      !visible || !offer
      || shouldHide(pathname)
      || stalled
      || checkout.pending !== null
      || deliveryState !== 'clear'
      || typeof IntersectionObserver === 'undefined'
    ) return
    const target = choiceRef.current
    if (!target) return
    const lockManager = navigator.locks
    if (!lockManager) return

    let storage: Storage | null = null
    try {
      storage = window.sessionStorage
    } catch {
      // No durable claim means no trustworthy denominator. Fail closed.
    }
    if (!storage) return

    const recorder = createCheckoutResumeRecorder({
      offer,
      storage,
      withExclusiveClaim: async (claimName, task) => await lockManager.request(claimName, task),
      transport: (eventName, view) => {
        const metadata = { ...view, ...checkoutResumeFilmTelemetry(film) }
        return trackClosedEvent(eventName, metadata)
      },
    })
    if (recorder.wasSettled()) return

    let isIntersecting = false
    let intersectionRatio = 0
    let observer: IntersectionObserver | null = null
    let retryTimer: number | null = null
    let retryUsed = false
    let stopped = false
    const expectedOfferKey = checkoutResumeHumanViewOfferKey(offer)
    const expectedPathname = pathname

    const qualifies = () => {
      const live = humanViewStateRef.current
      return shouldRecordCheckoutResumeAfterDwell({
        expectedOfferKey,
        currentOfferKey: live.offerKey,
        expectedPathname,
        currentPathname: live.pathname,
        currentPathHidden: shouldHide(live.pathname),
        targetConnected: target.isConnected,
        targetStillCurrent: choiceRef.current === target,
        stalled: live.stalled,
        checkoutPending: live.checkoutPending,
        isIntersecting,
        intersectionRatio,
        documentVisible: document.visibilityState === 'visible',
      })
    }
    let dwell: ReturnType<typeof createCheckoutResumeDwellController> | null = null
    const clearRetry = () => {
      if (retryTimer !== null) window.clearTimeout(retryTimer)
      retryTimer = null
    }
    const handleVisibility = () => {
      dwell?.update({ documentVisible: document.visibilityState === 'visible' })
    }
    const stop = () => {
      if (stopped) return
      stopped = true
      dwell?.stop()
      clearRetry()
      observer?.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
      if (humanViewStopRef.current === stop) humanViewStopRef.current = null
    }

    dwell = createCheckoutResumeDwellController({
      dwellMs: CHECKOUT_RESUME_DWELL_MS,
      setTimer: (callback, delayMs) => window.setTimeout(callback, delayMs),
      clearTimer: (timerId) => window.clearTimeout(timerId),
      onDwell: () => {
        if (!qualifies()) return
        void recorder.recordOnce().then((result) => {
          if (stopped || !dwell?.canContinue()) return
          if (result === 'not_stored' && !retryUsed) {
            retryUsed = true
            retryTimer = window.setTimeout(() => {
              retryTimer = null
              dwell?.rearm()
            }, CHECKOUT_RESUME_RETRY_DELAY_MS)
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
      dwell?.update({
        rendered: true,
        stalled: Boolean(stalled),
        checkoutPending: checkout.pending !== null,
        isIntersecting,
        intersectionRatio,
      })
    }, { threshold: [CHECKOUT_RESUME_VISIBLE_RATIO] })

    dwell.update({
      rendered: true,
      stalled: Boolean(stalled),
      checkoutPending: false,
      documentVisible: document.visibilityState === 'visible',
    })
    humanViewStopRef.current = stop
    observer.observe(target)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => stop()
  }, [checkout.pending, deliveryState, film, offer, pathname, stalled, visible])

  useEffect(() => {
    if (!visible || !offer) return
    const result = offer
    const key = [
      CHECKOUT_RESUME_CHOICE_VERSION,
      result.tier,
      result.billing,
      result.currency,
      result.firstChargeAmount,
      result.renewalAmount,
      result.destinationKind,
      result.planFit?.engine ?? 'standard',
      result.planFit?.monthlyVideos ?? '',
      result.planFit?.seconds ?? '',
      result.planFit?.selectedTierMatches ?? '',
    ].join(':')
    if (viewedKey.current !== key) {
      viewedKey.current = key
      void trackEvent('checkout_resume_banner_viewed', {
        resume_choice_version: CHECKOUT_RESUME_CHOICE_VERSION,
        tier: result.tier,
        billing: result.billing,
        currency: result.currency,
        first_charge_amount: result.firstChargeAmount,
        renewal_amount: result.renewalAmount,
        destination_kind: result.destinationKind,
        checkout_origin: result.planFit ? 'plan_fit_first_delivery' : 'standard',
        plan_fit_engine: result.planFit?.engine ?? null,
        plan_fit_monthly_videos: result.planFit?.monthlyVideos ?? null,
        plan_fit_seconds: result.planFit?.seconds ?? null,
        plan_fit_selected_tier_matches: result.planFit?.selectedTierMatches ?? null,
        reopened_after_delivery_dismissal: result.reopenedAfterDeliveryDismissal,
      })
      if (result.reopenedAfterDeliveryDismissal) {
        void trackEvent('checkout_resume_reopened_after_delivery', {
          resume_choice_version: CHECKOUT_RESUME_CHOICE_VERSION,
          tier: result.tier,
          billing: result.billing,
          destination_kind: result.destinationKind,
        })
      }
    }
  }, [visible, offer])

  if (!visible || !offer || shouldHide(pathname) || stalled || deliveryState !== 'clear') return null

  const review = offer.destinationKind === 'internal_retry'
  const firstCharge = offer.firstChargeAmount == null ? null : formatCheckoutResumeMoney(offer.firstChargeAmount, offer.currency)
  const renewal = offer.renewalAmount == null ? null : formatCheckoutResumeMoney(offer.renewalAmount, offer.currency)
  const renewalUnit = offer.billing === 'annual' ? 'year' : 'month'
  const savedGoal = offer.planFit ? formatCheckoutResumePlanFitGoal(offer.planFit) : null
  const eventMetadata = {
    resume_choice_version: CHECKOUT_RESUME_CHOICE_VERSION,
    tier: offer.tier,
    billing: offer.billing,
    currency: offer.currency,
    first_charge_amount: offer.firstChargeAmount,
    renewal_amount: offer.renewalAmount,
    destination_kind: offer.destinationKind,
    checkout_origin: offer.planFit ? 'plan_fit_first_delivery' : 'standard',
    plan_fit_engine: offer.planFit?.engine ?? null,
    plan_fit_monthly_videos: offer.planFit?.monthlyVideos ?? null,
    plan_fit_seconds: offer.planFit?.seconds ?? null,
    plan_fit_selected_tier_matches: offer.planFit?.selectedTierMatches ?? null,
    reopened_after_delivery_dismissal: offer.reopenedAfterDeliveryDismissal,
    ...checkoutResumeFilmTelemetry(film),
  }

  const dismiss = () => {
    const key = dismissalKey(offer)
    dismissedChoice.current = key
    // Save before sending so a reload during the request also respects the X.
    try { window.localStorage.setItem(key, String(Date.now() + 7 * 86_400_000)) } catch { /* In memory only. */ }
    humanViewStopRef.current?.()
    setOffer(null)
    void trackEvent('checkout_resume_banner_dismissed', eventMetadata)
    void fetch('/api/stripe/checkout/resume', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: true,
    }).then(async response => {
      if (response.ok && (await response.json()).ok === true) window.localStorage.removeItem(key)
    }).catch(() => { /* Keep the local dismissal on a failed or interrupted POST. */ })
  }

  return (
    <aside
      className={coordinated ? styles.strip : styles.banner}
      data-maestro-strip={coordinated ? 'checkout' : undefined}
      data-checkout-stage={film ? 'delivered' : 'plan'}
      aria-label="Resume secure checkout"
      aria-live="polite"
      style={coordinated ? undefined : {
        position: 'fixed',
        zIndex: 10050,
        left: '50%',
        bottom: 16,
        transform: 'translateX(-50%)',
        width: 'min(680px, calc(100vw - 24px))',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '12px 14px',
        border: '1px solid #ffbd6655',
        borderRadius: 18,
        background: 'rgba(21,23,26,.98)',
        color: '#f8fafc',
        boxShadow: '0 18px 55px rgba(0,0,0,.48)',
        backdropFilter: 'blur(14px)',
        fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif',
      }}
    >
      {(!coordinated || (film && showPreview)) && <div className={styles.art}>
      {film && showPreview ? (
        <video
          src={film.playbackUrl}
          poster={film.posterUrl ?? undefined}
          className={styles.film}
          aria-label={'Preview of ' + film.title}
          autoPlay muted loop playsInline preload="metadata"
          onLoadedData={() => {
            if (filmLoadedKey.current === film.playbackUrl) return
            filmLoadedKey.current = film.playbackUrl
            void trackEvent('checkout_resume_film_proof_loaded', {
              ...checkoutResumeFilmTelemetry(film),
              resume_choice_version: CHECKOUT_RESUME_CHOICE_VERSION,
            })
          }}
        />
      ) : !film ? <span aria-hidden="true" className={styles.mark}>✦</span> : null}
      </div>}
      <div className={coordinated ? styles.summary : styles.copy} style={coordinated ? undefined : { minWidth: 0, flex: 1 }}>
        {coordinated ? <strong><SavedPlanTitle plan={offer.planName} /></strong> : <>
          <div className={styles.label}>{offer.planName} · <CheckoutText>Saved checkout</CheckoutText></div>
          <div className={styles.heading}>
            <CheckoutText>{offer.reviewFilm || offer.filmComplete ? 'Your film' : 'Create a narrated film from an idea'}</CheckoutText>
          </div>
        </>}
        {film && <bdi className={styles.title} translate="no">{film.title}</bdi>}

        {savedGoal ? (
          <div className={coordinated ? styles.goal : undefined} style={coordinated ? undefined : { marginTop: 3, color: '#ffce8d', fontSize: '0.76rem', lineHeight: 1.35, fontWeight: 800 }}>
            <CheckoutText>{offer.planFit?.selectedTierMatches ? 'Goal' : 'Check plan fit for your goal'}</CheckoutText> · {savedGoal}
          </div>
        ) : null}
        {review || !firstCharge || !renewal ? <CheckoutText>{offer.billing === 'annual' ? 'Annual' : 'Monthly'}</CheckoutText>
          : <CheckoutTerms first={firstCharge} renewal={renewal} unit={renewalUnit} compact={coordinated} />}
        {checkout.error && (
          <div role="alert" style={coordinated ? undefined : { marginTop: 6, color: '#ff8f8f', fontSize: '0.74rem', fontWeight: 700, lineHeight: 1.35 }}>
            {checkout.error}
          </div>
        )}
      </div>
      <div ref={choiceRef} className={coordinated ? styles.choices : styles.actions} style={coordinated ? undefined : { flex: '0 0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
        <a
          href={offer.resumeUrl}
          aria-disabled={checkout.pending !== null}
          onClick={(e) => {
            if (review) {
              humanViewStopRef.current?.()
              void trackEvent('checkout_resume_banner_clicked', eventMetadata)
              return
            }
            // KINEO-CHECKOUT-TRIAGE-2026-07-25 — one click = one resume. This
            // banner is shown to buyers who already abandoned once, so a second
            // impatient tap here is exactly the behaviour that produced the
            // duplicate-session bursts.
            e.preventDefault()
            const started = checkout.launch('resume', offer.resumeUrl, {
              destination_kind: offer.destinationKind,
            })
            if (!started) return
            humanViewStopRef.current?.()
            void trackEvent('checkout_resume_banner_clicked', eventMetadata)
          }}
          style={coordinated ? undefined : {
            borderRadius: 10,
            padding: '12px 15px',
            background: '#ffb656',
            color: '#231504',
            fontSize: '0.84rem',
            fontWeight: 850,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
            opacity: checkout.pending !== null ? 0.7 : 1,
            cursor: checkout.pending !== null ? 'wait' : 'pointer',
          }}
        >
          <CheckoutText>{review ? offer.reviewFilm ? 'Watch film' : 'Review plan' : checkout.pending !== null ? 'Opening…' : film ? 'Finish secure checkout' : savedGoal ? 'Resume this goal' : 'Resume checkout'}</CheckoutText>
        </a>
        <Link
          href={comparePlansHref(offer)}
          aria-label={offer.tier === 'starter' ? 'Compare plans' : 'See smaller subscription plans'}
          onClick={() => {
            humanViewStopRef.current?.()
            void trackEvent('checkout_resume_smaller_plan_clicked', {
              ...eventMetadata,
              target: 'pricing_plans',
            })
          }}
          style={coordinated ? undefined : {
            color: '#eedbc0',
            fontSize: '0.77rem',
            fontWeight: 800,
            lineHeight: 1.2,
            textDecoration: 'underline',
            textUnderlineOffset: 3,
            whiteSpace: 'nowrap',
          }}
        >
          <CheckoutText>{offer.tier === 'starter' ? 'Compare plans' : 'See smaller plans'}</CheckoutText>
        </Link>
      </div>
      <button
        className={coordinated ? styles.close : styles.dismiss}
        type="button"
        aria-label="Dismiss checkout reminder"
        onClick={dismiss}
        style={coordinated ? undefined : {
          flex: '0 0 auto',
          width: 28,
          height: 28,
          padding: 0,
          border: 0,
          borderRadius: 8,
          background: 'transparent',
          color: '#8d99ac',
          cursor: 'pointer',
          fontSize: 20,
          lineHeight: 1,
        }}
      >
        ×
      </button>
      {pathname !== '/studio/film-ready' && <SegundoNaVolta0201 surface="checkout" />}
    </aside>
  )
}
