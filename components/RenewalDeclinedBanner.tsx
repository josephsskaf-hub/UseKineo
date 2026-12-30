'use client'

import { useMensagem } from '@/components/Maestro2912'

// KINEO-AVISO-RENOVACAO-RECUSADA-2026-09-18 — ver o cabeçalho de
// lib/billing/renewalNotice.ts (a decisão) e o layout do dashboard (o host).
// Só consulta a Stripe (via /api/me/subscription) quando o perfil tem
// assinatura Stripe — visitante e trial nunca pagam essa chamada. O status
// vivo é lido a cada montagem do layout; assinante em dia não vê nada.

import { useEffect, useRef, useState } from 'react'
import { trackEvent } from '@/lib/analytics'
import { decideRenewalNotice, renewalNoticeCopy, renewalNoticePlanLabel, RENEWAL_NOTICE_VERSION } from '@/lib/billing/renewalNotice'
// KINEO-CARTAO-RECUSADO-0111 — nomes do laço do cartão recusado (o nome antigo segue junto: a série de 18/09 não quebra).
import { CARD_UPDATE_BANNER_CLICKED_EVENT, CARD_UPDATE_BANNER_SHOWN_EVENT, RENEWAL_PAY_LINK_PATH } from '@/lib/billing/renewalFailedEmail'
// KINEO-RENOVACAO-RECUSADA-0812 — o clique passa pela rota que registra billing_update_card_opened; falta de saldo = 2º botão.
import { STARTER_RESCUE_BANNER_CLICKED_EVENT, STARTER_RESCUE_BANNER_CTA, STARTER_RESCUE_PAGE_PATH, STARTER_RESCUE_VERSION } from '@/lib/billing/starterRescue'

export default function RenewalDeclinedBanner({ hasStripeSubscription, plan }: { hasStripeSubscription: boolean; plan: string | null }) {
  const [lido, concluir] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [cancelScheduled, setCancelScheduled] = useState<boolean | null>(null) // KINEO-CARTAO-RECUSADO-0111c
  // KINEO-CARTAO-RECUSADO-1510 — fatura aberta da Stripe (1 clique, paga na hora). Sem ela, o portal de sempre.
  const [payUrl, setPayUrl] = useState<string | null>(null)
  // KINEO-RENOVACAO-RECUSADA-0812 — o mesmo destino pela nossa rota (só caminho relativo dela) e a oferta do Starter.
  const [payLinkUrl, setPayLinkUrl] = useState<string | null>(null)
  const [starterOffer, setStarterOffer] = useState(false)
  const [portal, setPortal] = useState<'idle' | 'busy' | 'error'>('idle')
  const shownRef = useRef(false)
  const opening = useRef<AbortController | null>(null)

  useEffect(() => {
    if (portal !== 'busy') return
    const request = opening.current
    const finish = (state: 'idle' | 'error') => {
      if (!request || opening.current !== request) return
      request.abort()
      opening.current = null
      setPortal(state)
    }
    const release = () => finish('idle')
    const visible = () => { if (document.visibilityState === 'visible') release() }
    const timeout = window.setTimeout(() => finish('error'), 12_000)
    window.addEventListener('pageshow', release)
    document.addEventListener('visibilitychange', visible)
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('pageshow', release)
      document.removeEventListener('visibilitychange', visible)
      request?.abort()
      if (opening.current === request) opening.current = null
    }
  }, [portal])

  useEffect(() => {
    if (!hasStripeSubscription) return
    let cancelled = false
    void fetch('/api/me/subscription', { cache: 'no-store', credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { status?: string | null; payUrl?: string | null; cancelsAtPeriodEnd?: boolean; payLinkUrl?: string | null; starterOffer?: boolean } | null) => {
        if (cancelled || !j) return
        setCancelScheduled(j.cancelsAtPeriodEnd === true)
        if (typeof j.status === 'string') setStatus(j.status)
        if (typeof j.payUrl === 'string' && j.payUrl.startsWith('https://invoice.stripe.com/')) setPayUrl(j.payUrl)
        if (typeof j.payLinkUrl === 'string' && j.payLinkUrl.startsWith(`${RENEWAL_PAY_LINK_PATH}?`)) setPayLinkUrl(j.payLinkUrl)
        setStarterOffer(j.starterOffer === true)
      })
      .catch(() => { /* sem status, sem aviso — nunca derruba o painel */ })
      .finally(() => concluir(true))
    return () => { cancelled = true }
  }, [hasStripeSubscription])

  const decision = decideRenewalNotice({ hasStripeSubscription, status, cancelScheduled })
  useMensagem('dinheiro', hasStripeSubscription && !lido ? 'aguarde' : decision.visible)
  const planLabel = renewalNoticePlanLabel(plan)

  useEffect(() => {
    if (!decision.visible || shownRef.current) return
    shownRef.current = true
    void trackEvent('renewal_declined_banner_shown', { version: RENEWAL_NOTICE_VERSION, status, plan })
    void trackEvent(CARD_UPDATE_BANNER_SHOWN_EVENT, { version: RENEWAL_NOTICE_VERSION, status, plan })
  }, [decision.visible, status, plan])

  if (!decision.visible) return null
  const copy = renewalNoticeCopy(planLabel)

  async function openPortal() {
    if (portal === 'busy' || opening.current) return
    const request = new AbortController()
    opening.current = request
    setPortal('busy')
    void trackEvent('renewal_declined_banner_clicked', { version: RENEWAL_NOTICE_VERSION, status, plan, target: payUrl ? 'hosted_invoice' : 'portal' })
    void trackEvent(CARD_UPDATE_BANNER_CLICKED_EVENT, { version: RENEWAL_NOTICE_VERSION, status, plan, target: payUrl ? 'hosted_invoice' : 'portal' })
    try {
      if (payUrl && payLinkUrl) {
        window.location.assign(payLinkUrl)
        return
      }
      if (payUrl) {
        window.location.assign(payUrl)
        return
      }
      const r = await fetch('/api/stripe/portal', { method: 'POST', credentials: 'same-origin', signal: request.signal })
      const j = await r.json().catch(() => null) as { url?: string } | null
      if (request.signal.aborted) return
      if (!r.ok || !j?.url) throw new Error(String(r.status))
      window.location.assign(j.url)
    } catch {
      if (request.signal.aborted) return
      opening.current = null
      setPortal('error')
    }
  }

  return (
    <div
      data-renewal-declined={RENEWAL_NOTICE_VERSION}
      role="status"
      style={{
        margin: '12px 16px 0',
        padding: '12px 16px',
        borderRadius: 12,
        background: 'rgba(251,191,36,.10)',
        border: '1px solid rgba(251,191,36,.55)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
      }} data-legacy-block="renovar"
    >
      <div style={{ flex: '1 1 320px', minWidth: 240 }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--text)' }}>{copy.title}</div>
        <div style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.5, marginTop: 2 }}>{copy.body}</div>
        {portal === 'error' && (
          <div role="alert" style={{ fontSize: 12, color: '#ff6b6b', marginTop: 4 }}>
            Couldn&apos;t open billing right now. Try again, or open Account → Manage billing.
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={openPortal}
        disabled={portal === 'busy'}
        style={{
          background: '#fbbf24',
          color: '#1c1917',
          border: 'none',
          borderRadius: 10,
          padding: '10px 16px',
          fontSize: 13.5,
          fontWeight: 800,
          cursor: portal === 'busy' ? 'wait' : 'pointer',
          opacity: portal === 'busy' ? 0.7 : 1,
          whiteSpace: 'nowrap',
        }}
      >
        {portal === 'busy' ? 'Opening…' : copy.cta}
      </button>
      {starterOffer && (
        <a
          href={`${STARTER_RESCUE_PAGE_PATH}?src=banner`}
          data-starter-rescue-offer={STARTER_RESCUE_VERSION}
          onClick={() => { void trackEvent(STARTER_RESCUE_BANNER_CLICKED_EVENT, { version: STARTER_RESCUE_VERSION, status, plan }) }}
          style={{
            color: 'var(--text)',
            border: '1px solid rgba(251,191,36,.55)',
            borderRadius: 10,
            padding: '9px 14px',
            fontSize: 13.5,
            fontWeight: 700,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          {STARTER_RESCUE_BANNER_CTA}
        </a>
      )}
    </div>
  )
}
