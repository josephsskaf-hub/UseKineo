'use client'
import { useAccountCopy } from '@/components/auth/useGuestReturn'
import { accountError } from '@/lib/auth/accountWords'
import AuthQuadro from '@/components/auth/AuthQuadro'


import { KineoBrandIcon } from '@/components/KineoBolt'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import AuthSavedCreationCard from '@/components/AuthSavedCreationCard'
import { trackCheckoutPasswordRecoveryStep } from '@/lib/authAnalytics'
import {
  buildCheckoutPasswordRecoveryHref,
  readCheckoutPasswordRecoveryFromSearch,
  type CheckoutPasswordRecoveryContext,
} from '@/lib/growth/checkoutPasswordRecovery'
import {
  buildCreationPasswordRecoveryHref,
  readCreationPasswordRecoveryFromSearch,
  type CreationPasswordRecoveryContext,
} from '@/lib/growth/creationPasswordRecoveryHandoff'

export default function ForgotPasswordPage() {
  const { words } = useAccountCopy()
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [checkoutRecoveryContext, setCheckoutRecoveryContext] = useState<CheckoutPasswordRecoveryContext | null>(null)
  const [creationRecoveryContext, setCreationRecoveryContext] = useState<CreationPasswordRecoveryContext | null>(null)

  useEffect(() => {
    const checkoutContext = readCheckoutPasswordRecoveryFromSearch(window.location.search)
    const creationContext = checkoutContext
      ? null
      : readCreationPasswordRecoveryFromSearch(window.location.search)
    setCheckoutRecoveryContext(checkoutContext)
    setCreationRecoveryContext(creationContext)
    if (checkoutContext) trackCheckoutPasswordRecoveryStep('viewed', checkoutContext)
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const appUrl = window.location.origin
    const context = readCheckoutPasswordRecoveryFromSearch(window.location.search)
    const creationContext = context
      ? null
      : readCreationPasswordRecoveryFromSearch(window.location.search)
    const resetPath = context
      ? buildCheckoutPasswordRecoveryHref('/reset-password', context)
      : buildCreationPasswordRecoveryHref('/reset-password', creationContext)

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${appUrl}${resetPath}`,
    }).catch(() => ({ error: { message:'connection' } }))

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      if (context) trackCheckoutPasswordRecoveryStep('requested', context)
      setSent(true)
      setLoading(false)
    }
  }

  const loginHref = checkoutRecoveryContext
    ? buildCheckoutPasswordRecoveryHref('/login', checkoutRecoveryContext)
    : buildCreationPasswordRecoveryHref('/login', creationRecoveryContext)
  const savedCreationPreview = creationRecoveryContext
    ? {
        ...creationRecoveryContext.preview,
        eyebrow: 'Saved before password reset',
        description: 'Use the reset link, then Kineo will reopen this work so you can continue.',
      }
    : null

  return (
    <AuthQuadro inModal={false} destino={creationRecoveryContext?.destination}>
      <div className="w-full flex flex-col">
        <Link href="/" className="ap-marca flex items-center gap-2 mb-6" style={{ textDecoration: 'none' }}>
          <KineoBrandIcon size={26} />
          <span style={{ color: 'var(--text)' }}>Kineo</span>
        </Link>
        <div>
          {sent ? (
            <div role="status">
              <h1>{words('check')}</h1>
              <p style={{ color: 'var(--muted)' }}>
                {words('sent')}{' '}
                <strong data-clarity-mask="true" style={{ color: 'var(--text2)' }}>{email}</strong>.

                {checkoutRecoveryContext ? (
                  <><br />{words('resetCheckout')}</>
                ) : creationRecoveryContext ? (
                  <><br />{words('again')}</>
                ) : null}
              </p>
              <p className="mt-6"><Link href={loginHref}><span className="ap-seta" aria-hidden="true">←</span>&nbsp;{words('signin')}</Link></p>
            </div>
          ) : (
            <>
              {checkoutRecoveryContext ? (
                <div role="status" className="rounded-xl px-4 py-3 text-sm mb-5" style={{ background: 'var(--accent-soft)', border: '1px solid var(--border2)', color: 'var(--accent)', fontWeight: 700 }}>
                  {words('finish')}
                </div>
              ) : null}
              <h1>{words('forgot')}</h1>
              <p style={{ color: 'var(--muted)' }}>
                {checkoutRecoveryContext
                  ? words('resetCheckout')
                  : words('resetHint')}
              </p>
              {savedCreationPreview ? (
                <AuthSavedCreationCard
                  preview={savedCreationPreview}
                  headingId="forgot-password-saved-creation-heading"
                />
              ) : null}

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label htmlFor="forgot-email" className="block text-xs font-bold mb-2 uppercase tracking-wider" style={{ color: 'var(--muted2)' }}>
                    {words('email')}
                  </label>
                  <input
                    id="forgot-email"
                    data-clarity-mask="true"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    aria-describedby={error ? 'forgot-error' : undefined}
                    className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all"
                    style={{ background: 'var(--card2)', border: '1px solid var(--border2)', color: 'var(--text)', fontFamily: 'inherit' }}
                    onFocus={(e) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.background = 'var(--accent-soft)' }}
                    onBlur={(e) => { e.target.style.borderColor = 'var(--border2)'; e.target.style.background = 'var(--card2)' }}
                  />
                </div>

                {error && (
                  <div id="forgot-error" role="alert" className="rounded-xl px-4 py-3 text-sm" style={{ background: 'color-mix(in srgb, var(--danger) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)', color: 'var(--danger)' }}>
                    {accountError(error, words)}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl py-3.5 font-bold text-sm transition-all mt-1"
                  style={{ background: 'var(--indigo)', color: 'var(--on-accent)', boxShadow: '0 4px 22px color-mix(in srgb, var(--indigo) 30%, transparent)', opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
                >
                  {loading ? words('sending') : words('send')}
                </button>
              </form>

              <p className="text-center text-sm mt-6" style={{ color: 'var(--muted)' }}>
                {words('remember')}{' '}
                <Link href={loginHref} className="font-semibold" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
                  {words('signin')}
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </AuthQuadro>
  )
}
