'use client'

import { useEffect, useRef, useState } from 'react'
import type { PayPalBilling, PayPalTier } from '@/lib/paypalCatalog'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701'

type Audience = { enabled: boolean; paid: boolean; prices: Record<PayPalTier, { monthly: number }> }
export function usePayPalScreen() {
  const [audience, set] = useState<Audience | null>(null)
  useEffect(() => {
    let request: AbortController | undefined
    function refresh() {
      request?.abort()
      const current = request = new AbortController()
      set(null)
      fetch('/api/paypal/screen', { cache: 'no-store', signal: current.signal })
        .then(r => r.ok ? r.json() : null).then(data => { if (!current.signal.aborted && data?.enabled === true) set(data) }).catch(() => {})
    }
    const restore = (event: PageTransitionEvent) => { if (event.persisted) refresh() }
    refresh()
    window.addEventListener('pageshow', restore)
    return () => {
      request?.abort()
      window.removeEventListener('pageshow', restore)
    }
  }, [])
  return audience
}

const pending = 'kineo_pp_0101'
export function PayPalNotice({ door = false, second }: { door?: boolean; second?: string }) {
  const [notice, set] = useState('')
  useEffect(() => {
    function check() {
      const state = new URLSearchParams(window.location.search).get('paypal')
      const waiting = (document.cookie ?? '').split('; ').includes(pending + '=1')
      if (door) {
        if (waiting) window.location.replace(second ? '/film-complete?cancelled=1&intent=' + encodeURIComponent(second) : '/pricing?paypal=back')
        return
      }
      if (waiting) document.cookie = pending + '=; Max-Age=0; Path=/; Secure; SameSite=Lax'
      if (state === 'cancelled') set('PayPal checkout was cancelled. You can try again or pay by card.')
      else if (waiting || state === 'back' || state === 'unconfirmed')
        set('PayPal payment is unconfirmed. Check Account before paying again. You can also pay by card.')
    }
    check()
    window.addEventListener('pageshow', check)
    return () => window.removeEventListener('pageshow', check)
  }, [door, second])
  return notice ? <p role="status" lang="en" style={{ textAlign: 'center', margin: '12px auto' }}>{notice} <a href="/account?tab=billing">Account</a></p> : null
}

type Props = {
  audience: Audience | null
  tier: PayPalTier
  billing: PayPalBilling
  first: number
  full: number
  rule: RegraDoCredito
  video?: string
  film?: string
  disabled: boolean
}

export function PayPalButton({ audience, tier, billing, first, full, rule, video, film, disabled }: Props) {
  const ref = useRef<HTMLButtonElement>(null)
  const visible = audience?.enabled && (!audience.paid || first === full) &&
    billing === 'monthly' && full === audience.prices?.[tier]?.[billing]
  const metric = (name: string) => {
    void fetch('/api/paypal/screen', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, tier, billing }) }).catch(() => {})
  }
  useEffect(() => {
    if (!visible || !ref.current) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect()
        metric('paypal_button_shown')
      }
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [visible, tier, billing])
  if (!visible) return null
  return <button ref={ref} type="button" disabled={disabled} lang="en" dir="ltr" translate="no"
    style={{ display: 'block', width: '100%', minHeight: 38, padding: '6px 10px', background: 'transparent', border: '1px solid var(--border, #8886)', borderRadius: 12, color: 'inherit', fontSize: 13, fontWeight: 500, cursor: 'pointer', marginTop: 6 }}
    onClick={e => {
      e.stopPropagation()
      e.currentTarget.disabled = true
      metric('paypal_button_clicked')
      const q = new URLSearchParams({ tier, billing, cr: rule, screen: '0101', first: String(first), full: String(full) })
      if (video) q.set('video', video)
      if (film) q.set('film_complete', film)
      window.location.assign('/api/paypal/checkout?' + q)
      window.setTimeout(() => { if (ref.current) ref.current.disabled = disabled }, 5000)
    }}>or pay with PayPal</button>
}
