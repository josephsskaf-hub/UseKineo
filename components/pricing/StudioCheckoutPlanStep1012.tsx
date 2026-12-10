'use client'

import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { trackEvent } from '@/lib/analytics'
import { PlanStandardFilmCount } from '@/components/pricing/PlanFilmExample'
import { STUDIO_CHECKOUT_PLAN_STEP_1012 } from '@/lib/growth/studioCheckoutPlanStep1012'

type Tier = 'starter' | 'basic' | 'pro'
type Source = 'trial_active_banner' | 'trial_downgrade_modal' | 'film_ready'
const PLAN_NAME: Record<Tier, string> = { starter: 'Starter', basic: 'Creator', pro: 'Studio' }
type Step = { tier: Tier; summary?: string | null; proceed: () => void }

export function useStudioCheckoutPlanStep(source: Source) {
  const [step, setStep] = useState<Step | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const pending = useRef(false)
  const title = useId()
  const mounted = step !== null

  useEffect(() => {
    const panel = dialog.current
    if (!panel || !mounted) return
    panel.showModal()
    return () => { if (panel.open) panel.close() }
  }, [mounted])

  function open(tier: Tier, summary: string | null | undefined, proceed: () => void) {
    if (!STUDIO_CHECKOUT_PLAN_STEP_1012) return proceed()
    if (pending.current) return
    pending.current = true
    setStep({ tier, summary, proceed })
    void trackEvent('studio_checkout_plan_step', { source, tier, phase: 'shown' })
  }

  function dismiss() {
    pending.current = false
    setStep(null)
  }

  function href(original: string) {
    return STUDIO_CHECKOUT_PLAN_STEP_1012 ? '#' + title : original
  }

  function follow(event: MouseEvent<HTMLAnchorElement>, original: string, tier: Tier, summary: string, onCheckout: () => void) {
    if (!STUDIO_CHECKOUT_PLAN_STEP_1012) return onCheckout()
    event.preventDefault()
    open(tier, summary, () => {
      onCheckout()
      window.location.assign(original)
    })
  }

  const panel = step && (
    <dialog ref={dialog} aria-labelledby={title} onClose={dismiss}
      onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation() }}
      style={{ boxSizing: 'border-box', padding: 24, border: '1px solid var(--border)', borderRadius: 16, width: 'min(440px, calc(100% - 32px))', margin: 'auto', background: 'var(--card)', color: 'var(--text)' }}>
      <h2 id={title} style={{ margin: '0 0 12px', fontSize: 24, fontWeight: 800 }}>{PLAN_NAME[step.tier]}</h2>
      {step.summary && <p>{step.summary}</p>}
      <PlanStandardFilmCount tier={step.tier} />
      <button type="button" className="btn btn-primary" style={{ minHeight: 44, width: '100%' }}
        onClick={() => {
          if (!pending.current) return
          pending.current = false
          void trackEvent('studio_checkout_plan_step', { source, tier: step.tier, phase: 'continued' })
          dialog.current?.close()
          step.proceed()
        }}>Continue to secure checkout</button>
      <button type="button" className="btn" style={{ minHeight: 44 }} onClick={() => dialog.current?.close()}>Back</button>
    </dialog>
  )

  return { open, href, follow, panel }
}
