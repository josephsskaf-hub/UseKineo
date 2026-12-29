'use client'

// O convite com o link da pessoa. Só lê /api/referral; quem registra e confere a indicação é o ReferralAutoTrigger, no layout.
// Mora na seção "Refer and earn" da conta e na página /referral.
import { REFERRAL_ACCOUNT_AGE_DAYS } from '@/lib/referralPrize2912'
import { useEffect, useState } from 'react'
import { useContaCopy } from '@/components/conta/useContaCopy'
import '@/components/conta/conta.css'

interface ReferralData {
  code: string
  count: number
  url: string
  rewardCredits: number
}

export default function ReferralCard() {
  const c = useContaCopy()
  const [referral, setReferral] = useState<ReferralData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refCopied, setRefCopied] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/referral')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && d.code) setReferral(d)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function copyReferral() {
    if (!referral?.url) return
    try {
      await navigator.clipboard.writeText(referral.url)
      setRefCopied(true)
      setTimeout(() => setRefCopied(false), 2000)
    } catch {
      /* clipboard may be blocked: o campo continua selecionável */
    }
  }

  if (loading) return <p className="account-texto account-convite-espera" role="status">{c('Loading…')}</p>
  // No code (401 / missing column / empty) — soft fallback, never crash.
  if (!referral) return <p className="account-texto">{c('Your invite link could not be loaded. Refresh the page to try again.')}</p>

  const n = referral.rewardCredits
  return <div className="account-convite">
    <p className="account-grande" data-frase="true">{c('You both get {n} free credits', { n })}</p>
    <p className="account-texto">{c('Your friend creates the first video and each of you receives {n} credits. You can earn on up to 20 friends.', { n })}</p>
    <p className="account-texto">{c('If your account is less than {d} days old or has no finished video yet, the credits wait until then. A purchase on either side ends the wait.', { d: REFERRAL_ACCOUNT_AGE_DAYS })}</p>
    <div className="account-copiar">
      <input readOnly dir="ltr" value={referral.url} aria-label={c('Your invite link')} onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="account-botao" data-forte="true" onClick={() => void copyReferral()}>{c(refCopied ? 'Copied' : 'Copy link')}</button>
    </div>
    <dl className="account-linhas">
      <div className="account-linha"><dt>{c('Friends who joined')}</dt><dd>{referral.count}</dd></div>
      <div className="account-linha"><dt>{c('Credits earned')}</dt><dd>{referral.count * n}</dd></div>
    </dl>
  </div>
}
