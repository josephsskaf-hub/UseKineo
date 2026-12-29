'use client'

// KINEO-RENOVACAO-RECUSADA-0812 — a tela da troca para o Starter. Diz a verdade em cada desfecho: trocou (e a cota chega
// pelo webhook), o banco recusou também o Starter (nada mudou), ou não deu para confirmar. Preço e cota chegam do
// servidor (lib/checkoutPricing.ts); nenhum número é digitado aqui.
import { useState } from 'react'
import { STARTER_RESCUE_API_PATH } from '@/lib/billing/starterRescue'
import { RENEWAL_FAILED_UPDATE_CARD_PATH } from '@/lib/billing/renewalFailedEmail'

type Props = {
  eligible: boolean
  reason: string | null
  fromPlan: string | null
  priceLabel: string | null
  credits: number | null
}

type Result =
  | { state: 'idle' | 'busy' }
  | { state: 'switched'; chargedLabel: string | null; credits: number | null; oldInvoiceVoided: boolean }
  | { state: 'already' }
  | { state: 'declined' }
  | { state: 'blocked' }
  | { state: 'unclear' }
  | { state: 'error'; nothingChanged: boolean }

const card: React.CSSProperties = {
  maxWidth: 560,
  margin: '32px auto',
  padding: '24px 22px',
  borderRadius: 16,
  border: '1px solid var(--border, rgba(255,255,255,.12))',
  background: 'var(--surface, transparent)',
  color: 'var(--text)',
}
const primary: React.CSSProperties = {
  background: '#fbbf24', color: '#1c1917', border: 'none', borderRadius: 10, padding: '12px 18px', fontSize: 15, fontWeight: 800, cursor: 'pointer',
}
const link: React.CSSProperties = { color: 'var(--text)', textDecoration: 'underline', fontSize: 14 }
const muted: React.CSSProperties = { color: 'var(--muted)', fontSize: 14, lineHeight: 1.6 }

export default function KeepGoingClient({ eligible, reason, fromPlan, priceLabel, credits }: Props) {
  const [result, setResult] = useState<Result>({ state: 'idle' })

  async function switchNow() {
    if (result.state === 'busy') return
    setResult({ state: 'busy' })
    try {
      const r = await fetch(STARTER_RESCUE_API_PATH, { method: 'POST', credentials: 'same-origin' })
      const j = (await r.json().catch(() => null)) as Record<string, unknown> | null
      if (r.ok && j?.ok === true && j?.already_switched === true) return setResult({ state: 'already' })
      if (r.ok && j?.ok === true) {
        return setResult({
          state: 'switched',
          chargedLabel: typeof j.charged_label === 'string' ? j.charged_label : null,
          credits: typeof j.credits_pending === 'number' ? j.credits_pending : null,
          oldInvoiceVoided: j.old_invoice_voided === true,
        })
      }
      if (r.ok && j?.error === 'switched_unpaid') return setResult({ state: 'unclear' })
      if (r.status === 402) return setResult({ state: 'declined' })
      if (r.status === 409 && j?.error === 'not_eligible') return setResult({ state: 'blocked' })
      if (j?.error === 'state_unclear') return setResult({ state: 'unclear' })
      return setResult({ state: 'error', nothingChanged: j?.nothing_changed === true })
    } catch {
      setResult({ state: 'error', nothingChanged: false })
    }
  }

  const updateCard = (
    <a href={RENEWAL_FAILED_UPDATE_CARD_PATH} style={link}>Update your card instead</a>
  )

  if (result.state === 'switched' || result.state === 'already') {
    return (
      <div style={card} data-starter-rescue="switched">
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>You&apos;re on Starter now</h1>
        <p style={muted}>
          {result.state === 'switched' && result.chargedLabel ? `We charged ${result.chargedLabel} for your new Starter month. ` : 'Your new Starter month has started. '}
          {result.state === 'switched' && result.credits ? `Your ${result.credits} Starter credits arrive in a few seconds. ` : ''}
          Your account and your videos stay exactly as they were.
        </p>
        {result.state === 'switched' && !result.oldInvoiceVoided && (
          <p style={{ ...muted, color: '#fbbf24' }}>
            Your previous plan&apos;s unpaid invoice is still open. Reply to any Kineo email and we will close it, so you aren&apos;t charged for it.
          </p>
        )}
        <p><a href="/dashboard" style={link}>Back to Kineo</a></p>
      </div>
    )
  }

  if (!eligible) {
    return (
      <div style={card} data-starter-rescue="not-eligible" data-reason={reason ?? ''}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Switching to Starter isn&apos;t available here</h1>
        <p style={muted}>
          {reason === 'already_starter'
            ? 'You are already on Starter.'
            : reason === 'not_dunning' || reason === 'no_open_renewal'
              ? 'There is no declined renewal on your plan right now, so nothing needs fixing.'
              : 'Your subscription needs a hand from us for this change. Reply to the email we sent and we will sort it out.'}
        </p>
        <p>{updateCard} · <a href="/account" style={link}>Account</a></p>
      </div>
    )
  }

  return (
    <div style={card} data-starter-rescue="offer" data-legacy-block="starter">
      <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Keep going on Starter</h1>
      <p style={muted}>
        Your {fromPlan ? `${fromPlan} ` : ''}renewal didn&apos;t go through. Instead of losing your plan, you can move to Starter
        {priceLabel ? ` for ${priceLabel} a month` : ''}{credits ? ` with ${credits} credits a month` : ''}. A new month starts today, charged to the card on file.
        Your account and your videos stay.
      </p>
      <p style={muted}>If the charge doesn&apos;t go through, nothing changes: you stay on your current plan.</p>
      {result.state === 'declined' && (
        <p role="alert" style={{ ...muted, color: '#ff6b6b' }}>Your bank declined this charge too. Nothing was changed. You can try another card below.</p>
      )}
      {result.state === 'blocked' && (
        <p role="alert" style={{ ...muted, color: '#ff6b6b' }}>This switch is no longer available for your subscription. Nothing was changed.</p>
      )}
      {result.state === 'unclear' && (
        <p role="alert" style={{ ...muted, color: '#ff6b6b' }}>We couldn&apos;t confirm the result with Stripe. Please don&apos;t try again yet: open your <a href="/account" style={link}>Account</a> to see your current plan, or reply to any Kineo email.</p>
      )}
      {result.state === 'error' && (
        <p role="alert" style={{ ...muted, color: '#ff6b6b' }}>
          {result.nothingChanged ? 'Something went wrong on our side. Nothing was changed — try again in a minute.' : 'We couldn’t confirm the result. Open your Account to see your current plan before trying again.'}
        </p>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginTop: 18 }}>
        <button type="button" onClick={switchNow} disabled={result.state === 'busy' || result.state === 'unclear'} style={{ ...primary, opacity: result.state === 'busy' ? 0.7 : 1 }}>
          {result.state === 'busy' ? 'Switching…' : 'Switch to Starter and keep going'}
        </button>
        {updateCard}
      </div>
    </div>
  )
}
