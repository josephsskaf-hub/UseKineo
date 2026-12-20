'use client'

import { useEffect, useRef, useState } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { useAccountActor } from '@/components/AccountActorContext'
import { editorCheckoutLink } from '@/lib/create/editorAttemptClient'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { checkCartoonPlan } from '@/lib/kidsCartoon/cartoonPlanCheck'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import type { CheckoutTier } from '@/lib/checkoutPricing'
import { cartoonPlanCopy } from '@/lib/kidsCartoon/cartoonPlanCopy'
import { cartoonCheckout, cartoonGoals, cartoonPlans, CARTOON_PLAN_CAMPAIGN, reopenCartoonPlan, type CartoonPlanChoice } from '@/lib/kidsCartoon/cartoonPlans'
import type { KidsCartoonDuration, KidsCharacter } from '@/lib/kidsCartoon/kidsCartoon'
import { cartoonPlanSample } from '@/lib/kidsCartoon/cartoonPlanSample'
import styles from './CartoonPlanDialog.module.css'

type Props = {
  previousChoice: CartoonPlanChoice | null
  rememberChoice: (choice: CartoonPlanChoice) => void
  character: KidsCharacter
  duration: KidsCartoonDuration
  story: string
  compareHref: string
  prepare: () => boolean
  dismiss: () => void
  onActivated: () => void
  onSessionExpired: () => boolean
}

export default function CartoonPlanDialog({ previousChoice, rememberChoice, character, duration, story, compareHref, prepare, dismiss, onActivated, onSessionExpired }: Props) {
  const t = cartoonPlanCopy(useInterfaceLanguage())
  const checkout = useCheckoutLaunch(CARTOON_PLAN_CAMPAIGN)
  const actor = useAccountActor()
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef<AbortController | null>(null)
  const seen = useRef(false)
  const sample = cartoonPlanSample(character)
  const [watching, setWatching] = useState<string | null>(null)
  const [unavailable, setUnavailable] = useState<string | null>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const played = useRef(false)
  const completed = useRef(false)
  const [currency, setCurrency] = useState<'usd' | 'brl' | null>(null)
  const plans = cartoonPlans(duration, currency ?? 'usd')
  const [{ tier, goal }, setSelection] = useState(() => reopenCartoonPlan(previousChoice, plans, Date.now()))
  const [checking, setChecking] = useState(false)
  const [problem, setProblem] = useState<'storage' | 'verify' | null>(null)
  const current = plans.find(plan => plan.tier === tier)
  const goals = cartoonGoals(plans)
  const chosen = goals.find(item => item.count === goal && item.tier === tier)
  const pending = checking || checkout.pending !== null
  const hint = problem ? t[problem] : checkout.error ? t.failure : ''

  const showing = !!sample && watching === sample && !pending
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
    let mounted = true
    const overflow = document.body.style.overflow
    element.showModal()
    document.body.style.overflow = 'hidden'
    element.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true })
    element.scrollTop = 0
    if (!seen.current) {
      seen.current = true
      void trackEvent('kids_cartoon_plans_viewed', { duration, surface: CARTOON_PLAN_CAMPAIGN, sample_available: !!sample })
    }
    const geo = new AbortController()
    const timeout = setTimeout(() => geo.abort(), 3500)
    fetch('/api/geo', { signal: geo.signal, credentials: 'same-origin' })
      .then(res => res.ok ? res.json() : null)
      .then(value => { if (mounted && element.open) setCurrency(value?.settlement_currency === 'brl' ? 'brl' : 'usd') })
      .catch(() => { if (mounted && element.open) setCurrency('usd') })
      .finally(() => clearTimeout(timeout))
    return () => {
      mounted = false
      element.close()
      geo.abort()
      clearTimeout(timeout)
      request.current?.abort()
      document.body.style.overflow = overflow
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [duration])

  function close() {
    if (checkout.pending) return
    request.current?.abort()
    void trackEvent('kids_cartoon_plans_dismissed', { duration, tier, surface: CARTOON_PLAN_CAMPAIGN })
    dismiss()
  }

  async function pay() {
    if (!currency || pending || request.current || !tier || !current || current.episodes < 1) return
    const step = (outcome: 'attempt' | 'storage' | 'timeout' | 'verify' | 'sign_in' | 'active' | 'suppressed') => {
      void trackClosedEvent('kids_cartoon_plan_check', { duration, tier, outcome }, '/create/cartoon')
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
        <figure className={styles.poster} data-watching={showing || undefined} data-sample={sample ? true : undefined}>
          <img src={character.portrait} alt="" />
          {showing && sample && (
            <video key={sample} src={sample} className={styles.sampleVideo} aria-label={t.sample + ' · ' + character.name}
              autoPlay controls playsInline muted disablePictureInPicture
              onPlaying={() => reportSample('playing')}
              onEnded={() => reportSample('complete')}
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
            <span>{showing ? t.sample : t.story + ' · ' + duration + ' s'}</span>
            <strong>{character.name}</strong>
            {!showing && story && <p dir="auto">{story}</p>}
          </figcaption>
        </figure>
        <section className={styles.content}>
          <h2 id="cartoon-plan-heading">{t.title}</h2>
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
          <p className={styles.info} role="status" aria-atomic="true">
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
                  <strong>{plan.name}</strong>
                  <span>{plan.episodes !== 1 && t.upTo + ' '}{plan.episodes} {plan.episodes === 1 ? t.episode : t.episodes} · {plan.credits} {t.credit}</span>
                </span>
                <span className={styles.price}>{currency ? plan.price : '…'}<small>/{t.month}</small></span>
              </label>
            ))}
          </fieldset>
          <button type="button" className={styles.go} onClick={() => { setWatching(null); void pay() }} data-cartoon-checkout={tier ?? undefined}
            disabled={!currency || pending || !current || current.episodes < 1}>
            {pending ? t.busy : current ? t.go + ' ' + current.name : t.title}
            {!pending && current && currency && <span> · {current.price}/{t.month}</span>}
            {!pending && current && <span aria-hidden="true"> →</span>}
          </button>
          {sample && unavailable === sample && <p className={styles.warning} role="status">{t.sampleUnavailable}</p>}
          {hint && <p className={styles.warning} role="alert">{hint}</p>}
          <p className={styles.note}>{t.note}</p>
          <div className={styles.secondary}>
            <button type="button" disabled={!!checkout.pending} onClick={close}>{t.back}</button>
            <a href={compareHref} aria-disabled={pending || undefined} onClick={event => {
              setWatching(null)
              if (pending || !prepare()) { event.preventDefault(); if (!pending) setProblem('storage'); return }
              void trackEvent('kids_cartoon_compare_plans_clicked', { duration, tier })
            }}>{t.compare}</a>
          </div>
        </section>
      </div>
    </dialog>
  )
}
