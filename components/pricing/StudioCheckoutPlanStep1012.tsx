'use client'

import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import { submitCheckout1012 } from '@/lib/growth/checkoutSubmit1012'
import { trackEvent } from '@/lib/analytics'
import { PlanStandardFilmCount } from '@/components/pricing/PlanFilmExample'
import { STUDIO_CHECKOUT_PLAN_STEP_1012 } from '@/lib/growth/studioCheckoutPlanStep1012'
import type { ReadyLayout } from '@/lib/growth/telaPronta2212'

type Tier = 'starter' | 'basic' | 'pro'
type Source = 'trial_active_banner' | 'trial_downgrade_modal' | 'film_ready' | 'film_ready_download'
const PLAN_NAME: Record<Tier, string> = { starter: 'Starter', basic: 'Creator', pro: 'Studio' }
type Offer = Tier | 'one_time'
type Placement = 'ready' | 'download' | 'checkout_return'
type SameFilm = { placement: Placement; video_id: string; layout?: ReadyLayout }
type Step = { instance: number; tier: Offer; summary?: string | null; proceed: () => void; sameFilm?: SameFilm }

export function useStudioCheckoutPlanStep(source: Source, enabled = STUDIO_CHECKOUT_PLAN_STEP_1012,
  labels?: { checkout: string; back: string }, film?: { placement: Placement; videoId: string; layout?: ReadyLayout }) {
  const [step, setStep] = useState<Step | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const pending = useRef<Step | null>(null)
  const title = useId()
  const sequence = useRef(0)

  useEffect(() => {
    const panel = dialog.current
    if (!panel || !step) return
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
  }, [step])

  function open(tier: Offer, summary: string | null | undefined, proceed: () => void) {
    if (!enabled) return proceed()
    if (pending.current) return
    // Capture only the same fields as the verified copy impression. Never send the summary.
    const sameFilm = source === 'film_ready_download' && tier === 'starter' && film &&
      ['ready', 'download', 'checkout_return'].includes(film.placement) &&
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(film.videoId)
      ? { placement: film.placement, video_id: film.videoId, ...(film.layout ? { layout: film.layout } : {}) } : undefined
    const next = { instance: ++sequence.current, tier, summary, proceed, sameFilm }
    pending.current = next
    setStep(next)
    void trackEvent('studio_checkout_plan_step', { source, tier, phase: 'shown', ...sameFilm })
  }

  function dismiss() {
    pending.current = null
    setStep(null)
  }

  function close() {
    if (typeof dialog.current?.close === 'function') dialog.current.close()
    dismiss()
  }

  function leave(exit: 'escape' | 'back' | 'dialog') {
    // Native close can arrive after the next dialog has already opened.
    if (!step || pending.current !== step) return
    pending.current = null
    if (exit === 'dialog') dismiss()
    else close()
    if (step.sameFilm) void trackEvent('studio_checkout_plan_step', {
      source, tier: step.tier, phase: 'dismissed', exit, ...step.sameFilm,
    })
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
    <dialog key={step.instance} ref={dialog} tabIndex={-1} aria-labelledby={title} onClose={() => leave('dialog')}
      onKeyDown={event => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        leave('escape')
      }}
      style={{ boxSizing: 'border-box', padding: 24, border: '1px solid var(--border)', borderRadius: 16, width: 'min(440px, calc(100% - 32px))', margin: 'auto', background: 'var(--card)', color: 'var(--text)' }}>
      <h2 id={title} style={{ margin: '0 0 12px', fontSize: 24, fontWeight: 800 }}>{step.tier === 'one_time' ? 'One-time purchase' : PLAN_NAME[step.tier]}</h2>
      {step.summary && <p>{step.summary}</p>}
      {step.tier !== 'one_time' && !labels && <PlanStandardFilmCount tier={step.tier} />}
      <button type="button" className="btn btn-primary" style={{ minHeight: 44, width: '100%' }}
        onClick={() => {
          if (!step || pending.current !== step) return
          pending.current = null
          void trackEvent('studio_checkout_plan_step', { source, tier: step.tier, phase: 'continued', ...step.sameFilm })
          try { step.proceed() } finally { close() }
        }}>{labels?.checkout ?? 'Continue to secure checkout'}</button>
      <button type="button" className="btn" style={{ minHeight: 44 }} onClick={() => leave('back')}>{labels?.back ?? 'Back'}</button>
    </dialog>
  )

  return { open, follow, panel }
}
