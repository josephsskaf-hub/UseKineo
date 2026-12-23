'use client'
import LastUsed, { useLastLogin } from '@/components/auth/LastUsed'
import { rememberEmailLogin } from '@/lib/auth/lastSignIn'
import { useAccountCopy } from '@/components/auth/useGuestReturn'
import { useAppleLogin } from '@/components/auth/useAppleLogin'
import { accountError } from '@/lib/auth/accountWords'


import { signupLandingCallback, pinSignupLanding } from '@/lib/growth/signupLandingSession'
import { KineoBrandIcon } from '@/components/KineoBolt'
import AuthQuadro from '@/components/auth/AuthQuadro'
import AuthEmail from '@/components/auth/AuthEmail'
import { ESTILO_JANELA, ESTILO_X, useJanela } from '@/components/auth/janela'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { createClient } from '@/lib/supabase/client'
import GoogleSignInButton from '@/components/GoogleSignInButton'
import AppleSignInButton from '@/components/AppleSignInButton'
import MicrosoftSignInButton from '@/components/MicrosoftSignInButton'
import { MICROSOFT_LOGIN_LIVE } from '@/lib/authProviders'
import { normalizeInternalRedirect } from '@/lib/authRedirect'
import { isDisposableEmail, suggestEmailDomainCorrection } from '@/lib/emailValidation'
import { trackCheckoutAuthStep } from '@/lib/authAnalytics'
import {
  buildCheckoutPasswordRecoveryHref,
  readCheckoutPasswordRecoveryContext,
} from '@/lib/growth/checkoutPasswordRecovery'

interface AuthModalProps {
  onClose: () => void
  defaultTab?: 'login' | 'signup'
  redirectTo?: string
}

function getModalDestination(explicitRedirect?: string): string {
  const explicit = normalizeInternalRedirect(explicitRedirect)
  if (explicit) return explicit
  // KINEO-POUSO-VITRINE-2026-08-25 b (fundador, computador antigo: "está
  // logando na página do generation antigo") — o #339 mudou o pouso do
  // auth/callback, mas ESTE modal ainda tinha '/generate' como default nos
  // dois fallbacks. O pouso padrão agora é a HOME (os 4 cards) em toda porta.
  if (typeof window === 'undefined') return '/'

  const current = normalizeInternalRedirect(
    `${window.location.pathname}${window.location.search}${window.location.hash}`
  )
  if (!current || /^\/(?:login|signup)(?:[/?#]|$)/.test(current)) return '/'
  return current
}

export default function AuthModal({ onClose, defaultTab = 'signup', redirectTo }: AuthModalProps) {
  const { language, words } = useAccountCopy()
  const APPLE_LOGIN_LIVE = useAppleLogin()
  const supabase = createClient()
  const janela = useRef<HTMLDivElement>(null)

  const [tab, setTab] = useState<'login' | 'signup'>(defaultTab)
  const [email, setEmail] = useState('')
  const emailCorrection = tab === 'signup' ? suggestEmailDomainCorrection(email) : null
  const [password, setPassword] = useState('')
  const jaEntrou = useLastLogin() !== null
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [emailAlreadyExists, setEmailAlreadyExists] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [destination, setDestination] = useState('/') // KINEO-POUSO-VITRINE b
  const forgotPasswordHref = buildCheckoutPasswordRecoveryHref(
    '/forgot-password',
    readCheckoutPasswordRecoveryContext(destination),
  )

  function switchTab(t: 'login' | 'signup') {
    setTab(t)
    setError(null)
    setEmailAlreadyExists(false)
    setEmailSent(false)
  }

  // Quem fecha a janela volta ao botão que a abriu.
  useEffect(() => {
    const abriu = document.activeElement as HTMLElement | null
    return () => abriu?.focus?.()
  }, [])
  useJanela(janela, true, onClose)

  // Keep the exact in-app intent alive across password auth, email
  // confirmation and OAuth. This includes prompt, plan, intro and attribution
  // parameters, but never accepts an external destination.
  useEffect(() => {
    const nextDestination = getModalDestination(redirectTo)
    setDestination(nextDestination)
    trackCheckoutAuthStep('page_view', 'auth_modal', nextDestination)
  }, [redirectTo])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    trackCheckoutAuthStep('method_selected', 'auth_modal', destination, 'email')

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        const lowered = error.message.toLowerCase()
        const isCreds =
          lowered.includes('invalid login credentials') ||
          lowered.includes('invalid email or password')
        setError(isCreds ? 'Invalid email or password.' : error.message)
        setLoading(false)
        return
      }
      if (data?.session) rememberEmailLogin()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed. Please try again.'
      setError(msg)
      setLoading(false)
      return
    }

    // Hard navigate so the Next.js middleware sees the freshly-set Supabase
    // auth cookies on the next request. router.refresh raced the cookie sync
    // and left the modal stuck on the loading button.
    trackCheckoutAuthStep('completed', 'auth_modal', destination, 'email')
    window.location.assign(destination)
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setEmailAlreadyExists(false)
    trackCheckoutAuthStep('method_selected', 'auth_modal', destination, 'email')

    // KINEO-DESCARTAVEIS-2026-09-27 — a mesma porta da página /signup
    // (KINEO-DISPOSABLE-BLOCK-2026-07-06): este modal criava a conta por senha SEM
    // olhar a lista de descartáveis. Mesma lista, mesma frase, antes do signUp.
    if (isDisposableEmail(email)) {
      setError(
        "Please use a permanent email address — disposable inboxes aren't allowed."
      )
      setLoading(false)
      return
    }

    const landingPin = pinSignupLanding()
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { ui_language: language },
        emailRedirectTo: signupLandingCallback(`${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`, landingPin),
      },
    }).catch(() => ({ data:null, error:{ message:"connection" } }))

    if (error) {
      // Detect "already registered" error
      const msg = error.message.toLowerCase()
      if (
        msg.includes('user already registered') ||
        msg.includes('already registered') ||
        msg.includes('already been registered') ||
        msg.includes('email already in use')
      ) {
        setEmailAlreadyExists(true)
        setLoading(false)
        return
      }
      setError(error.message)
      setLoading(false)
      return
    }

    // Supabase sometimes returns a user with identities=[] when email already exists
    // (when email confirmation is enabled) — this is a false-success
    if (data?.user && data.user.identities && data.user.identities.length === 0) {
      setEmailAlreadyExists(true)
      setLoading(false)
      return
    }

    // An account that still needs confirmation has no authenticated session.
    const currentSession = data?.session ?? (await supabase.auth.signInWithPassword({ email, password })
      .catch(() => null))?.data?.session
    if (currentSession) {
      rememberEmailLogin()
      // Fire welcome email (non-blocking — never fails signup)
      fetch('/api/send-welcome', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ email, language, activationPath: destination }),
      }).catch(() => {/* ignore email errors */})


      trackCheckoutAuthStep('completed', 'auth_modal', destination, 'email')
      // KINEO-TRIAL-PORTA-MODAL-2026-09-17 — esta porta (modal do /studio) criava a conta por senha com
      // auto-confirmação e saía SEM o crédito de cadastro: não cruza /auth/callback (só OAuth/link mágico)
      // e nunca chamou a rota que concede o trial por senha. bobby497 (17/09 07:03 UTC) nasceu com 0 crédito e
      // caiu no modal de crédito na primeira tela. Mesma cura da página /signup (PUSH #21): a rota é o servidor
      // que concede (idempotente) e grava `email_signup_completed`. AWAIT + keepalive: a navegação vem depois.
      try {
        await fetch('/api/auth/activation-completed', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ destination, landingPin }),
          keepalive: true,
        })
      } catch {
        // A concessão nunca bloqueia um cadastro que deu certo.
      }
      window.location.assign(destination)
    } else {
      trackCheckoutAuthStep('confirmation_required', 'auth_modal', destination, 'email')
      setEmailSent(true)
      setLoading(false)
    }
  }

  const inputStyle = {
    background: 'var(--card2)',
    border: '1px solid var(--border2)',
    color: 'var(--text)',
    fontFamily: 'inherit',
  }

  return createPortal(
    <div
      ref={janela}
      className="kineo-auth-modal"
      style={{ ...ESTILO_JANELA, outline: 'none' }}
      role="dialog"
      aria-modal="true"
      aria-label={tab === 'signup' ? words('signup') : words('signin')}
      tabIndex={-1}
    >
      <button type="button" onClick={onClose} aria-label={words("close")} style={ESTILO_X}>
        <span aria-hidden="true">✕</span>
      </button>
      <AuthQuadro inModal destino={getModalDestination(redirectTo)} aoSair={onClose}>
        <div className="w-full flex flex-col">
          <div className="ap-marca flex items-center gap-2 mb-6">
            <KineoBrandIcon size={26} />
            <strong>Kineo</strong>
          </div>

          {/* Email sent state */}
          {emailSent ? (
            <div className="text-center py-6">
              <div className="text-4xl mb-4" aria-hidden="true">✅</div>
              <h2 className="ap-titulo" style={{ color: 'var(--text)' }}>
                {words('check')}
              </h2>
              <p className="text-sm mb-6" style={{ color: 'var(--muted)', lineHeight: 1.6 }}>
                {words('confirm')}{' '}
                <strong data-clarity-mask="true" style={{ color: 'var(--text2)' }}>{email}</strong>.
                <br />{words('tab')}
              </p>
              <button
                onClick={() => { setEmailSent(false); switchTab('login') }}
                className="text-sm font-semibold"
                style={{ color: 'var(--text)', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                ← {words('signin')}
              </button>
            </div>
          ) : (
            <>
              {/* Heading */}
              <h2 className="ap-titulo" style={{ color: 'var(--text)' }}>
                {tab === 'signup' ? words('create') : words(jaEntrou ? 'title' : 'enter')}
              </h2>
              <p className="text-sm mb-6" style={{ color: 'var(--muted)' }}>{tab === 'login' ? words(jaEntrou ? 'loginHint' : 'enterHint') : null}</p>

              {destination.startsWith('/api/stripe/checkout') && (
                <div
                  role="status"
                  className="rounded-xl px-4 py-3 text-xs mb-4"
                  style={{ background: 'var(--accent-soft)', border: '1px solid var(--border2)', color: 'var(--text)', lineHeight: 1.5 }}
                >
                  {/* KINEO-PRICING-V6-2026-08-19 — "e intro price" saiu: não
                      existe preço de entrada para guardar, e prometer que ele
                      foi "salvo" faz a pessoa esperar um valor menor na tela
                      seguinte. O plano escolhido continua sendo preservado. */}
                  {words('purchase')}
                </div>
              )}

              <div className="ap-social">
              <GoogleSignInButton
                redirectTo={destination}
                analyticsSurface="auth_modal"
                onError={(message) => setError(message)}

              />
              {/* KINEO-LOGIN-QUADRO-0411 — Apple e Microsoft aparecem quando o provedor estiver ativo. */}
              {APPLE_LOGIN_LIVE && <div className="mt-3"><AppleSignInButton redirectTo={destination} analyticsSurface="auth_modal" onError={(message) => setError(message)} /></div>}
              {MICROSOFT_LOGIN_LIVE && <div className="mt-3"><MicrosoftSignInButton redirectTo={destination} analyticsSurface="auth_modal" onError={(message) => setError(message)} /></div>}
              </div>

              {/* Form */}
              <AuthEmail mantem={!!error}>
              <form onSubmit={tab === 'login' ? handleLogin : handleSignup} className="flex flex-col gap-4">
                <div>
                  <label htmlFor="studio-access-email" className="block text-xs font-bold mb-2 uppercase tracking-wider" style={{ color: 'var(--muted2)' }}>
                    {words('email')}<LastUsed method="email" />
                  </label>
                  <input
                    id="studio-access-email" autoComplete="email" autoCapitalize="none" spellCheck={false}
                    type="email"
                    data-clarity-mask="true"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all"
                    style={inputStyle}
                    onFocus={(e) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.background = 'var(--accent-soft)' }}
                    onBlur={(e) => { e.target.style.borderColor = 'var(--border2)'; e.target.style.background = 'var(--card2)' }}
                  />
                  {emailCorrection && (
                    <button type="button" className="mt-2 text-sm font-semibold underline"
                      style={{ color: 'var(--text2)' }}
                      onClick={() => { setEmail(emailCorrection.address); setError(null) }}>
                      {words('typo').replace('{domain}', emailCorrection.domain)}
                    </button>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="studio-access-password" className="block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--muted2)' }}>
                      {words('password')}
                    </label>
                    {tab === 'login' && (
                      <a
                        href={forgotPasswordHref}
                        className="text-xs font-semibold"
                        style={{ color: 'var(--text)', textDecoration: 'none' }}
                        onClick={onClose}
                      >
                        {words('forgot')}
                      </a>
                    )}
                  </div>
                  <input
                    id="studio-access-password" type="password" autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
                    data-clarity-mask="true"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={tab === 'signup' ? 6 : undefined}
                    placeholder={tab === 'signup' ? words('minimum') : '••••••••'}
                    className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all"
                    style={inputStyle}
                    onFocus={(e) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.background = 'var(--accent-soft)' }}
                    onBlur={(e) => { e.target.style.borderColor = 'var(--border2)'; e.target.style.background = 'var(--card2)' }}
                  />
                </div>

                {/* Email already exists — friendly message */}
                {emailAlreadyExists && (
                  <div
                    className="rounded-xl px-4 py-3 text-xs"
                    style={{ background: 'rgba(245,158,11,.08)', border: '1px solid rgba(245,158,11,.22)', color: 'var(--text)' }}
                  >
                    <span className="font-bold">{words('registered')}</span>{' '}
                    <button
                      type="button"
                      onClick={() => switchTab('login')}
                      className="font-bold underline"
                      style={{ color: 'var(--text)', background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      {words('signin')} →
                    </button>
                  </div>
                )}

                {/* Generic error */}
                {error && !emailAlreadyExists && (
                  <div
                    role="alert"
                    className="rounded-xl px-4 py-3 text-xs flex items-center gap-2"
                    style={{ background: 'color-mix(in srgb, var(--danger) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)', color: 'var(--danger)' }}
                  >
                    <span aria-hidden="true">⚠️</span> {accountError(error, words)}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl py-3.5 font-bold text-sm transition-all mt-1 flex items-center justify-center gap-2"
                  style={{
                    background: 'var(--indigo)',
                    color: 'var(--on-accent)',
                    opacity: loading ? 0.7 : 1,
                    cursor: loading ? 'not-allowed' : 'pointer',
                  }}
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 rounded-full border border-black/20" style={{ borderTopColor: 'currentColor', animation: 'spin 0.65s linear infinite' }} />
                      {tab === 'signup' ? words('creating') : words('logging')}
                    </>
                  ) : (
                    <>{tab === 'signup' ? words('signup') : words('signin')}</>
                  )}
                </button>
              </form>
              <p className="text-sm mt-6" style={{ color: 'var(--muted)' }}>
                {tab === 'signup' ? words('already') : words('firstEmail')}{' '}
                <button type="button" className="ap-troca" onClick={() => switchTab(tab === 'signup' ? 'login' : 'signup')}>
                  {tab === 'signup' ? words('signin') : words('signup')}
                </button>
              </p>
              </AuthEmail>
            </>
          )}
        </div>
      </AuthQuadro>
    </div>,
    document.body,
  )
}
