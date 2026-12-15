'use client'
import LastUsed from '@/components/auth/LastUsed'
import { rememberEmailLogin } from '@/lib/auth/lastSignIn'
import { useAccountCopy, useGuestReturn } from '@/components/auth/useGuestReturn'
import { useAppleLogin } from '@/components/auth/useAppleLogin'
import { accountError } from '@/lib/auth/accountWords'


import { KineoBrandIcon } from '@/components/KineoBolt'
import Kling4TrialNotice from '@/components/Kling4TrialNotice'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import GoogleSignInButton from '@/components/GoogleSignInButton'
import AppleSignInButton from '@/components/AppleSignInButton'
import { trackSignupSource } from '@/lib/analytics'
import { resolveAuthRedirect } from '@/lib/authRedirect'
import { bindHomeFilmPasswordLogin } from '@/lib/create/publicEditor'
import { destinoDaIdeia } from '@/lib/growth/ideiaPousaNoStudio' // KINEO-IDEIA-POUSA-NO-STUDIO-2026-10-03
import { trackCheckoutAuthStep } from '@/lib/authAnalytics'
import {
  readBulkCheckoutAuthContext,
  type BulkCheckoutAuthContext,
} from '@/lib/growth/bulkCheckoutAuthContext'
import {
  buildCheckoutPasswordRecoveryHref,
  readCheckoutPasswordRecoveryFromSearch,
} from '@/lib/growth/checkoutPasswordRecovery'
import AuthQuadro from '@/components/auth/AuthQuadro'
import MicrosoftSignInButton from '@/components/MicrosoftSignInButton'
import { MICROSOFT_LOGIN_LIVE } from '@/lib/authProviders'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
// KINEO-LOGIN-MODAL-1410 — a MESMA tela, dentro do modal da home (components/auth/HomeAuthModal.tsx): só o layout muda.
import { useAuthSurface } from '@/components/auth/AuthSurfaceContext'
import AuthSavedCreationCard from '@/components/AuthSavedCreationCard'
import {
  buildLoginCreationPreviewFromAuthParams,
} from '@/lib/growth/signupCreationPreview'
import {
  buildCreationPasswordRecoveryHref,
  readCreationPasswordRecoveryContext,
} from '@/lib/growth/creationPasswordRecoveryHandoff'

// Only honor redirects that stay on our own site, so a malicious referrer
// can't bounce a logged-in user out to an external phishing page.
function getRedirect(): string {
  if (typeof window === 'undefined') return '/dashboard'
  const params = new URLSearchParams(window.location.search)
  // KINEO-POUSO-VITRINE-2026-08-25 — sem redirect explícito, o login pousa na
  // HOME (a vitrine dos 4 motores), espelhando o auth/callback.
  return resolveAuthRedirect(params.get('redirect'), '/')
}

// KINEO-CHECKOUT-RESUME-2026-07-07 — when checkout bounces a buyer here
// (?reason=checkout), show a "finish your purchase" banner so the redirect
// doesn't feel like a broken button, and resume checkout after sign-in.
function isCheckoutResume(): boolean {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).get('reason') === 'checkout'
}

export default function LoginPage() {
  const { language, words } = useAccountCopy()
  const APPLE_LOGIN_LIVE = useAppleLogin()
  const back = useGuestReturn()
  const siteNovoActive = useSiteNovoActive()
  const supabase = createClient()
  // KINEO-LOGIN-MODAL-1410 — fora do modal é sempre false: a página /login fica exatamente como antes.
  const { inModal } = useAuthSurface()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  // ONDA3 #15 (14/08) — true ate o getSession() resolver: quem JA esta logado
  // nao ve mais o formulario "Welcome back" piscar antes do redirect.
  const [checkingSession, setCheckingSession] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // KINEO-CHECKOUT-RESUME-2026-07-07 — read once on mount (client-only param).
  const [checkoutResume, setCheckoutResume] = useState(false)
  const [bulkCheckoutContext, setBulkCheckoutContext] = useState<BulkCheckoutAuthContext | null>(null)
  // Query string forwarded to /signup so the pending checkout survives the hop
  // (state, not inline window read, to avoid an SSR hydration mismatch).
  const [authSearch, setAuthSearch] = useState('')
  const chatgptPlugin = new URLSearchParams(authSearch).get('source') === 'chatgpt_plugin'
  const savedCreation = useMemo(() => {
    const params = new URLSearchParams(authSearch)
    return buildLoginCreationPreviewFromAuthParams(params)
  }, [authSearch])
  const passwordRecoveryContext = readCheckoutPasswordRecoveryFromSearch(authSearch)
  const isCheckoutRecoveryReason = new URLSearchParams(authSearch).get('reason') === 'checkout'
  const creationPasswordRecoveryContext = isCheckoutRecoveryReason
    ? null
    : readCreationPasswordRecoveryContext(new URLSearchParams(authSearch).get('redirect'))
  const forgotPasswordHref = passwordRecoveryContext
    ? buildCheckoutPasswordRecoveryHref('/forgot-password', passwordRecoveryContext)
    : buildCreationPasswordRecoveryHref('/forgot-password', creationPasswordRecoveryContext)
  useEffect(() => {
    const resumingCheckout = isCheckoutResume()
    setCheckoutResume(resumingCheckout)
    setAuthSearch(window.location.search)
    const destination = getRedirect()
    setBulkCheckoutContext(resumingCheckout ? readBulkCheckoutAuthContext(destination) : null)
    if (resumingCheckout) {
      trackCheckoutAuthStep('page_view', 'login_page', destination)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (cancelled) return
      if (session) {
        window.location.replace(getRedirect())
        return
      }
      setCheckingSession(false)
    }).catch(() => { if (!cancelled) setCheckingSession(false) })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const destination = getRedirect()
    trackCheckoutAuthStep('method_selected', 'login_page', destination, 'email')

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
      if (data.session) {
        rememberEmailLogin()
        bindHomeFilmPasswordLogin(destination, data.session.user.id)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed. Please try again.'
      setError(msg)
      setLoading(false)
      return
    }

    // #383 — robust attribution: record signup source on first login too (covers
    // users who confirm email later, then log in). Fire-and-forget, de-duped per
    // session, only fills null columns — never blocks or breaks login.
    trackSignupSource()
    trackCheckoutAuthStep('completed', 'login_page', destination, 'email')

    // Hard navigate so the Next.js middleware sees the freshly-set Supabase
    // auth cookies on the next request.
    // KINEO-IDEIA-POUSA-NO-STUDIO-2026-10-03 — mesma régua do /auth/callback: destino com ideia vira o Studio
    // preenchido (sem auto-start); todo o resto (checkout, retomada, sem ideia) segue idêntico.
    window.location.assign(destinoDaIdeia(destination))
  }

  // ONDA3 #15 (14/08) — enquanto checa a sessao, um palco neutro (mesmo fundo,
  // nada de formulario piscando para quem vai ser redirecionado).
  if (checkingSession) {
    return (
      <div
        className={inModal ? 'flex items-center justify-center p-4' : 'min-h-screen flex items-center justify-center p-4'}
        style={inModal ? { background: 'var(--card)', minHeight: 420 } : { background: 'var(--bg)' }}
        aria-busy="true"
      />
    )
  }

  return (
    <>
      {/* KINEO-LOGIN-QUADRO-0411 — o quadro no meio: vitrine à esquerda, formulário à direita. */}
      <AuthQuadro inModal={inModal}>
        <div className="w-full flex flex-col" style={{ background: 'var(--card)' }}>
            {!inModal && <Link
              href={back?.href ?? "/originals"} data-explore="true" prefetch={false}
              className="inline-block text-[12px] font-bold -mt-2 mb-2 py-2" /* KINEO-AUTH-LETRA-12-1211 [CEO 12/11, entrada no celular: a raiz do site é 14 px, então text-xs = 10,5 px; o link tinha 14 px de altura] */
              style={{
                color: 'var(--muted)',
                textDecoration: 'none',
                letterSpacing: '0.02em',
              }}
            >
              {back?.cast?.portrait && <span className="auth-cast-small" aria-hidden="true" style={{ backgroundImage: 'url(' + back.cast.portrait + ')' }} />}
              ← {back ? words('back') : words('browse')}
            </Link>}

            {/* Logo — o painel esquerdo agora e vitrine pura, o logo mora aqui */}
            <Link
              href="/"
              className="flex items-center gap-3 mb-6"
              style={{ textDecoration: 'none' }}
            >
              <KineoBrandIcon size={32} />
              <div
                className="font-black text-sm tracking-tight"
                style={{ color: 'var(--text)' }}
              >
                Kineo
              </div>
            </Link>

            <h1
              className="text-2xl font-black mb-1 tracking-tight"
              style={{ color: 'var(--text)' }}
            >
              {back || savedCreation ? words('continue') : words('title')}
            </h1>
            <p className="text-sm mb-6" style={{ color: 'var(--muted)' }}>
              {back ? words('draft') : savedCreation ? words('again') : words('loginHint')}
            </p>
            {new URLSearchParams(authSearch).get('error') === 'oauth_failed' && !error && <p role="status" className="text-sm mb-3">{words('oauth')}</p>}
          <Kling4TrialNotice surface="login" />

            {/* KINEO-CHECKOUT-RESUME-2026-07-07 — buyer bounced off checkout */}
            {checkoutResume && (
              <div
                role="status"
                className="rounded-xl px-4 py-3 text-sm mb-5"
                style={{
                  background: 'var(--accent-soft)',
                  border: '1px solid var(--border2)',
                  color: 'var(--accent)',
                  fontWeight: 600,
                }}
              >
                {/* ONDA1 #16 (13/08) — sem acusar "session expired" (falso para
                    quem nunca teve sessao): so o proximo passo, direto. */}
                {bulkCheckoutContext ? (
                  <>
                    🔒 Your {bulkCheckoutContext.videos}-video pack is saved. Sign in to continue to the {bulkCheckoutContext.priceLabel} USD one-time checkout · no subscription.
                  </>
                ) : (
                  <>
                    {words('purchase')}
                  </>
                )}
              </div>
            )}

            {savedCreation && (
              <AuthSavedCreationCard
                preview={savedCreation}
                headingId="login-saved-creation-heading"
              />
            )}

            <GoogleSignInButton redirectTo={getRedirect()} analyticsSurface="login_page" onError={(msg) => setError(msg)} />

            {/* KINEO-LOGIN-QUADRO-0411 — Apple e Microsoft aparecem quando o provedor estiver ativo (lib/authProviders.ts, docs/LOGIN-APPLE-MICROSOFT.md). */}
            {APPLE_LOGIN_LIVE && (
              <div className="mt-3">
                <AppleSignInButton redirectTo={getRedirect()} analyticsSurface="login_page" onError={(msg) => setError(msg)} />
              </div>
            )}
            {MICROSOFT_LOGIN_LIVE && (
              <div className="mt-3">
                <MicrosoftSignInButton redirectTo={getRedirect()} analyticsSurface="login_page" onError={(msg) => setError(msg)} />
              </div>
            )}

            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px" style={{ background: 'var(--border2)' }} />
              <span
                className="text-[12px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--muted)' }}
              >
                {words('or')}
              </span>
              <div className="flex-1 h-px" style={{ background: 'var(--border2)' }} />
            </div>

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[12px] font-bold mb-2 uppercase tracking-wider"
                  style={{ color: 'var(--muted2)' }}
                >
                  {words('email')}<LastUsed method="email" />
                </label>
                <input
                  id="login-email" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email"
                  data-clarity-mask="true"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-describedby={error ? 'login-error' : undefined}
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all"
                  style={{
                    background: 'var(--card2)',
                    border: '1px solid var(--border2)',
                    color: 'var(--text)',
                    fontFamily: 'inherit',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'var(--accent)'
                    e.target.style.background = 'var(--accent-soft)'
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'var(--border2)'
                    e.target.style.background = 'var(--card2)'
                  }}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="login-password"
                    className="block text-[12px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--muted2)' }}
                  >
                    {words('password')}
                  </label>
                  <Link
                    href={forgotPasswordHref}
                    className="inline-block -my-2 py-2 text-[12px] font-semibold"
                    style={{
                      color: 'var(--accent)',
                      textDecoration: 'none',
                    }}
                  >
                    {words('forgot')}
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    data-clarity-mask="true"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    aria-describedby={error ? 'login-error' : undefined}
                    className="w-full rounded-xl px-4 py-3 pr-12 text-sm outline-none transition-all"
                    style={{
                      background: 'var(--card2)',
                      border: '1px solid var(--border2)',
                      color: 'var(--text)',
                      fontFamily: 'inherit',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = 'var(--accent)'
                      e.target.style.background = 'var(--accent-soft)'
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'var(--border2)'
                      e.target.style.background = 'var(--card2)'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? words('hide') : words('show')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded transition-colors"
                    style={{
                      color: 'var(--muted2)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    {showPassword ? (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  id="login-error"
                  role="alert"
                  className="rounded-xl px-4 py-3 text-sm"
                  style={{
                    background: 'color-mix(in srgb, var(--danger) 8%, transparent)',
                    border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)',
                    color: 'var(--danger)',
                  }}
                >
                  {accountError(error, words)}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl py-3.5 font-bold text-sm transition-all mt-1"
                style={{
                  background: 'var(--indigo)',
                  color: 'var(--on-accent)',
                  boxShadow: '0 4px 22px color-mix(in srgb, var(--indigo) 30%, transparent)',
                  opacity: loading ? 0.7 : 1,
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? words('logging') : words('signin')}
              </button>
            </form>

            {!chatgptPlugin && <p className="text-center text-sm mt-6" style={{ color: 'var(--muted)' }}>
              {words('new')}{' '}
              {/* KINEO-CHECKOUT-RESUME-2026-07-07 — carry the pending checkout
                  redirect into signup so new buyers also resume the purchase. */}
              <Link
                href={`/signup${authSearch}`}
                className="inline-block -my-2 py-2 font-semibold transition-colors"
                style={{ color: 'var(--accent)' }}
              >
                {words('signup')}
              </Link>
            </p>}
        </div>
      </AuthQuadro>
      {/* ONDA3 #17 (14/08) — Footer de marketing removido da tela de auth:
          2 campos e 1 objetivo, sem 278 linhas de links de distracao. */}
    </>
  )
}
