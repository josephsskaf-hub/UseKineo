'use client'

import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { submitCheckout1012 } from '@/lib/growth/checkoutSubmit1012'
import { trackEvent } from '@/lib/analytics'
import { PlanStandardFilmCount } from '@/components/pricing/PlanFilmExample'
import { STUDIO_CHECKOUT_PLAN_STEP_1012 } from '@/lib/growth/studioCheckoutPlanStep1012'

type Tier = 'starter' | 'basic' | 'pro'
type Source = 'trial_active_banner' | 'trial_downgrade_modal' | 'film_ready' | 'film_ready_download'
const PLAN_NAME: Record<Tier, string> = { starter: 'Starter', basic: 'Creator', pro: 'Studio' }
type Offer = Tier | 'one_time'
type Step = { tier: Offer; summary?: string | null; proceed: () => void }

export function useStudioCheckoutPlanStep(source: Source, enabled = STUDIO_CHECKOUT_PLAN_STEP_1012,
  labels?: { checkout: string; back: string }) {
  const [step, setStep] = useState<Step | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const pending = useRef(false)
  const title = useId()
  const mounted = step !== null

  useEffect(() => {
    const panel = dialog.current
    if (!panel || !mounted) return
    if (panel.open) return
    if (typeof panel.showModal === 'function') {
      try {
        panel.showModal()
        return
      } catch {
        // Some embedded browsers expose the method but cannot open a modal.
      }
    }
    panel.setAttribute('open', '')
    panel.focus()
  }, [mounted])

  function open(tier: Offer, summary: string | null | undefined, proceed: () => void) {
    if (!enabled) return proceed()
    if (pending.current) return
    pending.current = true
    setStep({ tier, summary, proceed })
    void trackEvent('studio_checkout_plan_step', { source, tier, phase: 'shown' })
  }

  function dismiss() {
    pending.current = false
    setStep(null)
  }

  function close() {
    if (typeof dialog.current?.close === 'function') dialog.current.close()
    dismiss()
  }

  function follow(event: MouseEvent<HTMLAnchorElement>, original: string, tier: Tier, summary: string, onCheckout: () => void) {
    if (!enabled) return onCheckout()
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    open(tier, summary, () => {
      onCheckout()
      if (!submitCheckout1012(original)) window.location.assign(original)
    })
  }

  const panel = step && (
    <dialog ref={dialog} tabIndex={-1} aria-labelledby={title} onClose={dismiss}
      onKeyDown={event => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        close()
      }}
      style={{ boxSizing: 'border-box', padding: 24, border: '1px solid var(--border)', borderRadius: 16, width: 'min(440px, calc(100% - 32px))', margin: 'auto', background: 'var(--card)', color: 'var(--text)' }}>
      <h2 id={title} style={{ margin: '0 0 12px', fontSize: 24, fontWeight: 800 }}>{step.tier === 'one_time' ? 'One-time purchase' : PLAN_NAME[step.tier]}</h2>
      {step.summary && <p>{step.summary}</p>}
      {step.tier !== 'one_time' && !labels && <PlanStandardFilmCount tier={step.tier} />}
      <button type="button" className="btn btn-primary" style={{ minHeight: 44, width: '100%' }}
        onClick={() => {
          if (!pending.current) return
          pending.current = false
          void trackEvent('studio_checkout_plan_step', { source, tier: step.tier, phase: 'continued' })
          try { step.proceed() } finally { close() }
        }}>{labels?.checkout ?? 'Continue to secure checkout'}</button>
      <button type="button" className="btn" style={{ minHeight: 44 }} onClick={close}>{labels?.back ?? 'Back'}</button>
    </dialog>
  )

  return { open, follow, panel }
}
