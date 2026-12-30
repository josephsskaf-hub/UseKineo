'use client'

import { usePlanPercent } from '@/components/pricing/usePrimeiroMes'
import { planTerms } from '@/lib/billing/planTerms'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { useAccountActor } from '@/components/AccountActorContext'
import { editorCheckoutLink } from '@/lib/create/editorAttemptClient'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { checkCartoonPlan } from '@/lib/kidsCartoon/cartoonPlanCheck'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import type { CheckoutTier } from '@/lib/checkoutPricing'
import { cartoonPlanCopy } from '@/lib/kidsCartoon/cartoonPlanCopy'
import { cartoonCheckout, cartoonCompareHref, cartoonGoals, cartoonPlans, CARTOON_PLAN_CAMPAIGN, recentCartoonChoice, reopenCartoonPlan, type CartoonPlanChoice } from '@/lib/kidsCartoon/cartoonPlans'
import type { KidsCartoonDuration, KidsCharacter } from '@/lib/kidsCartoon/kidsCartoon'
import { cartoonPlanSample } from '@/lib/kidsCartoon/cartoonPlanSample'
import { CARTOON_FREE_FILM_HREF } from '@/lib/kidsCartoon/cartoonFreeFilm'
import { usePrimeiroMes } from '@/components/pricing/usePrimeiroMes'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import styles from './CartoonPlanDialog.module.css'

type Props = {
  previousChoice: CartoonPlanChoice | null
  rememberChoice: (choice: CartoonPlanChoice) => void
  character: KidsCharacter
  duration: KidsCartoonDuration
  story: string
  compareHref: string
  /** Only when the server says this account still has its free film. */
  freeFilm: { withIdea: boolean; open: (event: MouseEvent) => void } | null
  prepare: () => boolean
  dismiss: () => void
  onActivated: () => void
  onSessionExpired: () => boolean
}

export default function CartoonPlanDialog({ previousChoice, rememberChoice, character, duration, story, compareHref, freeFilm, prepare, dismiss, onActivated, onSessionExpired }: Props) {
  const language = useInterfaceLanguage('avisos')
  const t = cartoonPlanCopy(language)
  const checkout = useCheckoutLaunch(CARTOON_PLAN_CAMPAIGN)
  const actor = useAccountActor()
  const percent = usePlanPercent(usePrimeiroMes())
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef<AbortController | null>(null)
  const seen = useRef(false)
  const exposed = useRef<'unknown' | 'not_detected' | 'detected'>('unknown')
  const retried = useRef(false)
  const sample = cartoonPlanSample(character)
  const [watching, setWatching] = useState<string | null>(null)
  const [unavailable, setUnavailable] = useState<string | null>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const played = useRef(false)
  const completed = useRef(false)
  const [priceState, setPriceState] = useState<'loading' | 'unavailable' | 'sign_in' | 'usd' | 'brl'>('loading')
  const signingIn = useRef(false)
  const [retryGuard, setRetryGuard] = useState(false)
  const currency = priceState === 'usd' || priceState === 'brl' ? priceState : null
  const plans = cartoonPlans(duration, currency ?? 'usd', useRegraDaCompra(), percent)
  const [{ tier, goal }, setSelection] = useState(() => reopenCartoonPlan(previousChoice, plans, Date.now()))
  const [checking, setChecking] = useState(false)
  const [problem, setProblem] = useState<'storage' | 'verify' | null>(null)
  const current = plans.find(plan => plan.tier === tier)
  const explicitTier = recentCartoonChoice(previousChoice, Date.now()) && previousChoice.tier === tier &&
    current && current.episodes > 0 ? tier : null
  const goals = cartoonGoals(plans)
  const chosen = goals.find(item => item.count === goal && item.tier === tier)
  const pending = checking || checkout.pending !== null
  const hint = problem ? t[problem] : checkout.error ? t.failure : ''

  const showing = !!sample && watching === sample && !pending
  const [clipLength, setClipLength] = useState<number | null>(null)
  // The editor can switch its selected character without remounting this dialog.
  useEffect(() => {
    setWatching(null)
    setUnavailable(null)
  }, [sample])

  function leaveSample() {
    setWatching(null)
    if (document.activeElement instanceof HTMLVideoElement) toggle.current?.focus({ preventScroll: true })
  }

  function reportSample(outcome: 'playing' | 'complete' | 'error') {
    if (outcome === 'playing' && played.current) return
    if (outcome === 'complete' && completed.current) return
    if (outcome === 'playing') played.current = true
    if (outcome === 'complete') completed.current = true
    void trackClosedEvent('kids_cartoon_plan_sample', { duration, outcome }, '/create/cartoon')
  }

  function selectPlan(tier: CheckoutTier, goal: number | null) {
    setSelection({ tier, goal })
    rememberChoice({ tier, goal, at: Date.now() })
    setProblem(null)
  }

  useEffect(() => {
    const element = dialog.current!
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    element.showModal()
    document.body.style.overflow = 'hidden'
    element.querySelector<HTMLElement>('#cartoon-plan-heading')?.focus({ preventScroll: true })
    element.scrollTop = 0
    if (!seen.current) {
      seen.current = true
      void trackEvent('kids_cartoon_plans_viewed', { duration, surface: CARTOON_PLAN_CAMPAIGN, sample_available: !!sample, offer_probe: 1, layout: 'series_2112' })
    }
    return () => {
      element.close()
      request.current?.abort()
      document.body.style.overflow = overflow
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [duration])

  // This lookup only supplies the display price. Never guess the currency on failure.
  // Retrying must not reopen the dialog, change the selected plan or launch checkout.
  useEffect(() => {
    if (priceState !== 'loading') return
    const geo = new AbortController()
    const timeout = setTimeout(() => {
      geo.abort()
      setPriceState('unavailable')
    }, 3500)
    // This dialog is account-only. As in monthly checkout, a previous Brazilian
    // card decline can change the currency even when the current IP is abroad.
    fetch('/api/library/offer-currency', { signal: geo.signal, credentials: 'same-origin', cache: 'no-store' })
      .then(async res => {
        if (geo.signal.aborted) return
        if (res.status === 401) { setPriceState('sign_in'); return }
        const value = res.ok ? await res.json() : null
        if (geo.signal.aborted) return
        const code = value?.settlement_currency
        setPriceState(code === 'brl' || code === 'usd' ? code : 'unavailable')
      })
      .catch(() => { if (!geo.signal.aborted) setPriceState('unavailable') })
      .finally(() => clearTimeout(timeout))
    return () => {
      clearTimeout(timeout)
      geo.abort()
    }
  }, [priceState])

  // A quick second tap on Retry can land on Continue in the same position.
  // Start the guard when prices appear, not when the network request starts.
  useEffect(() => {
    if (!retryGuard || !currency) return
    const timer = setTimeout(() => setRetryGuard(false), 500)
    return () => clearTimeout(timer)
  }, [retryGuard, currency])

  function retryPrices() {
    // The retry button unmounts. Keep keyboard focus on the choice, never on Pay.
    const selected = dialog.current?.querySelector<HTMLInputElement>('input:checked')
      ?? dialog.current?.querySelector<HTMLInputElement>('input:enabled')
    selected?.focus({ preventScroll: true })
    retried.current = true
    setRetryGuard(true)
    setPriceState('loading')
  }

  // One observation per open dialog, across selections. It only qualifies while
  // the price-bearing checkout button is enabled and fully visible. Closing
  // the dialog is not required to observe an impression.
  useEffect(() => {
    const container = dialog.current
    if (!currency || !tier || retryGuard || pending || !container?.open ||
        exposed.current === 'detected' || typeof IntersectionObserver === 'undefined') return
    const button = container.querySelector<HTMLButtonElement>('[data-cartoon-checkout]')
    if (!button || button.disabled) return
    let stopped = false
    let observer: IntersectionObserver | undefined
    function stop() {
      stopped = true
      observer?.disconnect()
      document.removeEventListener('visibilitychange', check)
      window.visualViewport?.removeEventListener('resize', check)
    }
    function check() {
      if (stopped || !container?.open || !button?.isConnected || button.disabled ||
          document.visibilityState !== 'visible') return
      try {
        const b = button.getBoundingClientRect(), d = container.getBoundingClientRect()
        const vv = window.visualViewport
        const x = vv?.offsetLeft ?? 0, y = vv?.offsetTop ?? 0
        const inView = b.height > 0 && b.width > 0 &&
          b.top >= Math.max(d.top, y) && b.bottom <= Math.min(d.bottom, y + (vv?.height ?? window.innerHeight)) &&
          b.left >= Math.max(d.left, x) && b.right <= Math.min(d.right, x + (vv?.width ?? window.innerWidth))
        if (inView && button.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2))) {
          exposed.current = 'detected'
          stop()
          void trackClosedEvent('kids_cartoon_offer_visible', { duration, tier, layout: 'series_2112' }, '/create/cartoon')
        } else exposed.current = 'not_detected'
      } catch { stop() }
    }
    try {
      observer = new IntersectionObserver(check, { threshold: [0, 0.99, 1] })
      observer.observe(button)
      document.addEventListener('visibilitychange', check)
      window.visualViewport?.addEventListener('resize', check)
    } catch { stop() }
    return stop
  }, [currency, tier, retryGuard, pending, showing, duration])

  // Client-side diagnostics only. A missing observation cannot prove a blocked sale.
  function offerSignals() {
    return {
      offer_probe: 1, offer_in_view: exposed.current, price_retried: retried.current,
      offer_status: !currency ? priceState : retryGuard ? 'retry_guard' : pending ? 'checking'
        : !current || current.episodes < 1 ? 'choose_plan' : 'enabled',
    }
  }

  function close() {
    if (checkout.pending) return
    request.current?.abort()
    void trackEvent('kids_cartoon_plans_dismissed', { duration, tier, surface: CARTOON_PLAN_CAMPAIGN, ...offerSignals() })
    dismiss()
  }

  async function pay() {
    if (!currency || retryGuard || pending || request.current || !tier || !current || current.episodes < 1) return
    const step = (outcome: 'attempt' | 'storage' | 'timeout' | 'verify' | 'sign_in' | 'active' | 'suppressed') => {
      void trackClosedEvent('kids_cartoon_plan_check', { duration, tier, outcome, ...(outcome === 'attempt' ? offerSignals() : {}) }, '/create/cartoon')
    }
    step('attempt')
    if (!prepare()) { step('storage'); setProblem('storage'); return }
    const controller = new AbortController()
    request.current = controller
    setChecking(true)
    setProblem(null)
    // The same tab may have returned from checkout, or another tab may have activated a plan.
    let timedOut = false
    const timeout = setTimeout(() => { timedOut = true; controller.abort() }, 8000)
    try {
      const status = await checkCartoonPlan(controller.signal)
      if (!dialog.current?.open || request.current !== controller) return
      if (timedOut) { step('timeout'); setProblem('verify'); return }
      if (controller.signal.aborted || status === 'aborted') return
      if (status === 'sign_in') {
        step('sign_in')
        if (!onSessionExpired()) { step('storage'); setProblem('storage') }
        return
      }
      if (status === 'active') {
        step('active')
        onActivated()
        return
      }
      if (status !== 'eligible') { step('verify'); setProblem('verify'); return }
      const source = new URL(compareHref, window.location.origin).searchParams
      const started = checkout.launch(tier, editorCheckoutLink(cartoonCheckout(tier), actor, source), {
        tier, billing: 'monthly', intent_campaign: CARTOON_PLAN_CAMPAIGN, pricing_surface: CARTOON_PLAN_CAMPAIGN,
      })
      if (started) void trackEvent('kids_cartoon_checkout_clicked', { duration, tier, billing: 'monthly' })
      else step('suppressed')
    } catch {
      if (dialog.current?.open && !controller.signal.aborted) { step('verify'); setProblem('verify') }
    } finally {
      clearTimeout(timeout)
      request.current = null
      setChecking(false)
    }
  }

  return (
    <dialog ref={dialog} className={styles.modal} aria-labelledby="cartoon-plan-heading"
      onCancel={event => { event.preventDefault(); if (showing) leaveSample(); else close() }}
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div className={styles.layout}>
        <button type="button" aria-label={t.back} className={styles.close} onClick={close} disabled={!!checkout.pending}>
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16" /></svg>
        </button>
        <figure className={styles.poster} data-watching={showing || undefined} data-sample={sample ? true : undefined}
          data-low-subject={sample && character.id === 'tico' ? true : undefined}>
          <img src={character.portrait} alt="" />
          {showing && sample && (
            <video key={sample} src={sample} className={styles.sampleVideo} aria-label={t.sample + ' · ' + character.name}
              autoPlay controls playsInline muted disablePictureInPicture
              onLoadedMetadata={event => {
                const seconds = Math.round(event.currentTarget.duration)
                setClipLength(Number.isFinite(seconds) && seconds > 0 ? seconds : null)
              }}
              onPlaying={() => reportSample('playing')}
              onEnded={() => { reportSample('complete'); leaveSample() }}
              onError={() => { reportSample('error'); setUnavailable(sample); leaveSample() }} />
          )}
          {sample && (
            <button type="button" className={styles.sampleButton} ref={toggle} disabled={pending}
              aria-label={(showing ? t.backToPlans : t.viewSample) + ' · ' + character.name}
              aria-expanded={showing}
              onClick={() => {
                if (pending || request.current) return
                if (showing) { leaveSample(); return }
                played.current = false
                completed.current = false
                setUnavailable(null)
                setClipLength(null)
                setWatching(sample)
              }}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20">
                {showing ? <path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /> :
                  <path d="M5 3.8a1 1 0 0 1 1.5-.87l10.3 6.2a1 1 0 0 1 0 1.74l-10.3 6.2A1 1 0 0 1 5 16.2Z" fill="currentColor" />}
              </svg>
              <span>{showing ? t.backToPlans : t.viewSample}</span>
            </button>
          )}
          <figcaption>
            <span role="status">{showing ? t.sample + (clipLength ? ' · ' + clipLength + ' s' : '') : t.story + ' · ' + duration + ' s'}</span>
            <strong>{character.name}</strong>
            {!showing && story && <p dir="auto">{story}</p>}
          </figcaption>
        </figure>
        <section className={styles.content}>
          <h2 id="cartoon-plan-heading" tabIndex={-1}>{t.title}</h2>
          {goals.length > 0 && <div className={styles.goal} role="group" aria-label={t.goal}>
            <span>{t.goal}</span>
            {goals.map(item => (
              <button key={item.count} type="button" disabled={pending} aria-pressed={chosen === item}
                aria-label={item.count + ' ' + (item.count === 1 ? t.episode : t.episodes)}
                onClick={() => {
                  if (request.current || pending || chosen === item) return
                  selectPlan(item.tier, item.count)
                  void trackEvent('pricing_plan_selected', { tier: item.tier, billing: 'monthly', placement: CARTOON_PLAN_CAMPAIGN, episodes: item.count, duration })
                }}>{item.count}</button>
            ))}
          </div>}
          <p key={tier + '/' + goal} className={styles.info} role="status" aria-atomic="true">
            {!current ? t.reselect : chosen ? <><strong>{current.name}</strong> · {chosen.count} × {duration} s · {chosen.spent} {t.credit} · {chosen.remaining} {t.remaining}</>
              : <>{duration} s · {current.cost} {t.credit} {t.per}</>}
          </p>
          <fieldset className={styles.choices} aria-labelledby="cartoon-plan-heading" disabled={pending}>
            {plans.map(plan => (
              <label key={plan.tier} className={styles.option} data-selected={plan.tier === tier}>
                <input type="radio" name="cartoon-monthly" value={plan.tier} checked={plan.tier === tier}
                  disabled={plan.episodes < 1}
                  onChange={() => {
                    if (request.current || pending) return
                    selectPlan(plan.tier, null)
                    void trackEvent('pricing_plan_selected', { tier: plan.tier, billing: 'monthly', placement: CARTOON_PLAN_CAMPAIGN })
                  }} />
                <span className={styles.meta}>
                  <strong>{percent(plan.tier) > 0 && language === 'en' ? planTerms(plan.name, plan.firstMonth, plan.price).heading : plan.name}</strong>
                  <span>{plan.episodes !== 1 && t.upTo + ' '}{plan.episodes} {plan.episodes === 1 ? t.episode : t.episodes} · {plan.credits} {t.credit}</span>
                </span>
                <span key={`${currency}/${percent(plan.tier)}/${priceState}`} className={styles.price}>{currency ? percent(plan.tier) > 0 && language === 'en' ? <small className={styles.monthly}>{planTerms(plan.name, plan.firstMonth, plan.price).amount}</small> : percent(plan.tier) ? <>{plan.firstMonth}<small>/{t.firstMonth}</small><small className={styles.then}>{t.then} {plan.price}/{t.month}</small></> : <>{plan.price}<small>/{t.month}</small></> : priceState === 'loading' ? '…' : '—'}</span>
              </label>
            ))}
          </fieldset>
          <div className={styles.purchase}>
            {priceState === 'sign_in' ? (
              <button type="button" className={styles.go} onClick={() => {
                if (signingIn.current) return
                signingIn.current = true
                if (!onSessionExpired()) { signingIn.current = false; setProblem('storage') }
              }}>{t.signIn}</button>
            ) : priceState === 'unavailable' ? (
              <>
                <button type="button" className={styles.go} aria-describedby="cartoon-price-error"
                  onClick={retryPrices}>{t.retryPrice}</button>
                <p className={styles.warning} role="status" id="cartoon-price-error">{t.priceError}</p>
              </>
            ) : (
              <button key={tier + '/' + pending + '/' + currency + '/' + (tier && percent(tier))} type="button" className={styles.go} aria-live="polite" aria-atomic="true" onClick={() => { setWatching(null); void pay() }} data-cartoon-checkout={tier ?? undefined}
                disabled={!currency || retryGuard || pending || !current || current.episodes < 1}>
                {!currency ? t.loadingPrice : pending ? t.busy : current ? t.go + ' ' + current.name : t.title}
                {!pending && current && currency && <span> · {percent(current.tier) ? current.firstMonth + '/' + t.firstMonth : current.price + '/' + t.month}</span>}
                {!pending && current && currency && !percent(current.tier) && <span aria-hidden="true"> →</span>}
              </button>
            )}
            {sample && unavailable === sample && <p className={styles.warning} role="status">{t.sampleUnavailable}</p>}
            {hint && <p className={styles.warning} role="alert">{hint}</p>}
            <p className={styles.note}>{t.note}</p>
          </div>
          {freeFilm && (
            <a href={CARTOON_FREE_FILM_HREF} className={styles.freeFilm} data-cartoon-free-film aria-disabled={pending || undefined} onClick={event => {
              if (pending) { event.preventDefault(); return }
              void trackEvent('kids_cartoon_free_film_clicked', { surface: 'plans', duration, with_idea: freeFilm.withIdea, ...offerSignals() })
              freeFilm.open(event)
            }}>{freeFilm.withIdea ? t.freeWithIdea : t.freeFilm}</a>
          )}
          <div className={styles.secondary}>
            <button type="button" disabled={!!checkout.pending} onClick={close}>{t.back}</button>
            <a href={cartoonCompareHref(compareHref, explicitTier)} aria-disabled={pending || undefined} onClick={event => {
              setWatching(null)
              if (pending || !prepare()) { event.preventDefault(); if (!pending) setProblem('storage'); return }
              void trackEvent('kids_cartoon_compare_plans_clicked', { duration, tier, ...offerSignals() })
            }}>{t.compare}</a>
          </div>
        </section>
      </div>
    </dialog>
  )
}
