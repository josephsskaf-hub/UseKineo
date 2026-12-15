'use client'
import { useAccountCopy } from '@/components/auth/useGuestReturn'
import { accountError } from '@/lib/auth/accountWords'
import '@/components/auth/entry.css'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { AUTH_EDITION_CSS } from '@/components/siteNovo/authAccountStyle'


import { KineoBrandIcon } from '@/components/KineoBolt'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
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

export default function ResetPasswordPage() {
  const { words } = useAccountCopy()
  const router = useRouter()
  const supabase = createClient()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [ready, setReady] = useState(false)
  const [checkoutRecoveryContext, setCheckoutRecoveryContext] = useState<CheckoutPasswordRecoveryContext | null>(null)
  const [creationRecoveryContext, setCreationRecoveryContext] = useState<CreationPasswordRecoveryContext | null>(null)

  const [linkError, setLinkError] = useState<string | null>(null)

  useEffect(() => {
    const checkoutContext = readCheckoutPasswordRecoveryFromSearch(window.location.search)
    const creationContext = checkoutContext
      ? null
      : readCreationPasswordRecoveryFromSearch(window.location.search)
    setCheckoutRecoveryContext(checkoutContext)
    setCreationRecoveryContext(creationContext)
    // ═══════════════════════════════════════════════════════════════════
    // KINEO-RESET-PKCE-2026-08-03 — TODO RESET DE SENHA ESTAVA QUEBRADO.
    //
    // O bug (visto pelo fundador em 03/08, print do botão eternamente
    // desabilitado): este client é o createBrowserClient do @supabase/ssr,
    // que usa PKCE — o link do e-mail chega como /reset-password?code=XXX
    // (QUERY param). O código antigo só procurava token no HASH
    // (#access_token / type=recovery), o formato do fluxo implícito antigo.
    // Resultado: `ready` nunca virava true, o botão ficava desabilitado e o
    // aviso "looks stuck" era o estado permanente. Perda total da conta para
    // quem esqueceu a senha.
    //
    // O conserto cobre os TRÊS caminhos possíveis, em ordem:
    //  1. A lib já trocou o code sozinha na inicialização (detectSessionInUrl)
    //     → getSession() devolve sessão → pronto.
    //  2. O ?code= ainda está na URL → exchangeCodeForSession(code) manual.
    //     Falhou = link expirado/já usado → mensagem honesta + caminho de volta.
    //  3. Links antigos de hash (implicit flow) seguem funcionando.
    // O listener continua como rede de segurança para o evento chegar depois
    // do mount (PASSWORD_RECOVERY no implicit, SIGNED_IN no PKCE).
    // ═══════════════════════════════════════════════════════════════════
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
        setReady(true)
      }
    })

    void (async () => {
      const { data: sessionData } = await supabase.auth.getSession()
      if (sessionData.session) {
        setReady(true)
        return
      }
      const code = new URLSearchParams(window.location.search).get('code')
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
        if (exchangeError) {
          setLinkError(
            'This reset link has expired or was already used. Request a new one below — it only takes a second.',
          )
        } else {
          setReady(true)
        }
        return
      }
      const hash = window.location.hash
      if (hash.includes('type=recovery') || hash.includes('access_token')) {
        setReady(true)
      }
    })()

    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // KINEO-COMPRA-SEM-LOGIN-2026-10-06 — a recuperação de senha prova o e-mail: numa conta nascida de compra sem login,
  // o servidor derruba as OUTRAS sessões e troca a senha por uma aleatória (uma vez por conta; a sessão do login de uso
  // único nunca dispara isto). Fora disso, a rota não faz nada. Falha de rede aqui nunca atrapalha trocar a senha; o
  // envio espera esta chamada (até 10 s) para a senha escolhida ficar sempre por último.
  const guestGuard = useRef<Promise<unknown> | null>(null)
  useEffect(() => {
    if (!ready) return
    guestGuard.current = Promise.race([
      fetch('/api/auth/guest-sessions', { method: 'POST', credentials: 'same-origin', cache: 'no-store' }).catch(() => null),
      new Promise((resolve) => setTimeout(resolve, 10000)),
    ])
  }, [ready])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setLoading(true)

    // KINEO-COMPRA-SEM-LOGIN-2026-10-06 — a senha aleatória da trava (conta de convidado) nunca sobrescreve a escolhida.
    if (guestGuard.current) await guestGuard.current

    const { error } = await supabase.auth.updateUser({ password }).catch(() => ({error: {message:'connection'}}))

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      const context = readCheckoutPasswordRecoveryFromSearch(window.location.search)
      const creationContext = context
        ? null
        : readCreationPasswordRecoveryFromSearch(window.location.search)
      setCheckoutRecoveryContext(context)
      setCreationRecoveryContext(creationContext)
      if (context) trackCheckoutPasswordRecoveryStep('completed', context)
      setSuccess(true)
      setTimeout(() => {
        if (context) {
          trackCheckoutPasswordRecoveryStep('resumed', context)
          window.location.assign(context.destination)
          return
        }
        if (creationContext) {
          window.location.assign(creationContext.destination)
          return
        }
        router.push('/studio')
      }, 2000)
    }
  }

  const forgotPasswordHref = checkoutRecoveryContext
    ? buildCheckoutPasswordRecoveryHref('/forgot-password', checkoutRecoveryContext)
    : buildCreationPasswordRecoveryHref('/forgot-password', creationRecoveryContext)
  const loginHref = checkoutRecoveryContext
    ? buildCheckoutPasswordRecoveryHref('/login', checkoutRecoveryContext)
    : buildCreationPasswordRecoveryHref('/login', creationRecoveryContext)
  const savedCreationPreview = creationRecoveryContext
    ? {
        ...creationRecoveryContext.preview,
        eyebrow: 'Saved through password reset',
        description: 'Choose a new password, then Kineo will reopen this work so you can continue.',
      }
    : null

  const inputStyle = {
    background: 'var(--card2)',
    border: '1px solid var(--border2)',
    color: 'var(--text)',
    fontFamily: 'inherit',
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 edition-palette edition-auth-backdrop" style={{ background: 'var(--bg)' }}>
      <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + AUTH_EDITION_CSS }} />
      <div className="fixed rounded-full pointer-events-none" style={{ width: 600, height: 600, background: 'var(--indigo)', top: -200, right: -150, opacity: 0.04, filter: 'blur(90px)', zIndex: 0 }} />
      <div className="fixed rounded-full pointer-events-none" style={{ width: 500, height: 500, background: 'var(--indigo)', bottom: -150, left: 300, opacity: 0.035, filter: 'blur(90px)', zIndex: 0 }} />

      <div className="w-full max-w-md relative z-10">
        <Link href="/" className="flex items-center justify-center gap-3 mb-8" style={{ textDecoration: 'none' }}>
          <KineoBrandIcon size={32} />
          <div className="font-black text-sm tracking-tight" style={{ color: 'var(--text)' }}>
            Kineo
          </div>
        </Link>

        <div className="k-recovery edition-palette edition-auth rounded-2xl p-8" style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 0 80px color-mix(in srgb, var(--indigo) 8%, transparent)' }}>
          {success ? (
            <div className="text-center py-4">
              <div className="text-4xl mb-4">✅</div>
              <h2 className="text-xl font-black mb-2" style={{ color: 'var(--text)' }}>{words('saved')}</h2>
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                {checkoutRecoveryContext
                  ? words('checkout')
                  : words('redirect')}
              </p>
            </div>
          ) : (
            <>
              {checkoutRecoveryContext ? (
                <div role="status" className="rounded-xl px-4 py-3 text-sm mb-5" style={{ background: 'var(--accent-soft)', border: '1px solid var(--border2)', color: 'var(--accent)', fontWeight: 700 }}>
                  {words('finish')}
                </div>
              ) : null}
              <h1 className="text-2xl font-black mb-1 tracking-tight" style={{ color: 'var(--text)' }}>{words('newPassword')}</h1>
              <p className="text-sm mb-7" style={{ color: 'var(--muted)' }}>
                {checkoutRecoveryContext
                  ? words('resetCheckout')
                  : words('choose')}
              </p>
              {savedCreationPreview ? (
                <AuthSavedCreationCard
                  preview={savedCreationPreview}
                  headingId="reset-password-saved-creation-heading"
                />
              ) : null}

              {/* KINEO-RESET-PKCE-2026-08-03 — o aviso genérico "looks stuck"
                  era a UI do bug (ver comentário no useEffect). Agora existem
                  dois estados honestos: verificando (transitório, some sozinho)
                  e link expirado (com o caminho de volta em um clique). */}
              {linkError ? (
                <div className="rounded-xl px-4 py-3 text-sm mb-5" style={{ background: 'color-mix(in srgb, var(--warning) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--warning) 20%, transparent)', color: 'var(--warning)' }}>
                  {words('expired')}{' '}
                  <Link href={forgotPasswordHref} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                    {words('request')} →
                  </Link>
                </div>
              ) : !ready ? (
                <div className="rounded-xl px-4 py-3 text-sm mb-5" style={{ background: 'var(--accent-soft)', border: '1px solid var(--border2)', color: 'var(--accent)' }}>
                  {words('verifying')}
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label htmlFor="reset-password" className="block text-xs font-bold mb-2 uppercase tracking-wider" style={{ color: 'var(--muted2)' }}>
                    {words('newPassword')}
                  </label>
                  <input
                    id="reset-password"
                    data-clarity-mask="true"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder={words('minimum')}
                    aria-describedby={error ? 'reset-error' : undefined}
                    className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all"
                    style={inputStyle}
                    onFocus={(e) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.background = 'var(--accent-soft)' }}
                    onBlur={(e) => { e.target.style.borderColor = 'var(--border2)'; e.target.style.background = 'var(--card2)' }}
                  />
                </div>

                <div>
                  <label htmlFor="reset-confirm-password" className="block text-xs font-bold mb-2 uppercase tracking-wider" style={{ color: 'var(--muted2)' }}>
                    {words('confirmPassword')}
                  </label>
                  <input
                    id="reset-confirm-password"
                    data-clarity-mask="true"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    autoComplete="new-password"
                    placeholder={words('repeat')}
                    aria-describedby={error ? 'reset-error' : undefined}
                    className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all"
                    style={inputStyle}
                    onFocus={(e) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.background = 'var(--accent-soft)' }}
                    onBlur={(e) => { e.target.style.borderColor = 'var(--border2)'; e.target.style.background = 'var(--card2)' }}
                  />
                </div>

                {error && (
                  <div id="reset-error" role="alert" className="rounded-xl px-4 py-3 text-sm" style={{ background: 'color-mix(in srgb, var(--danger) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)', color: 'var(--danger)' }}>
                    {accountError(error, words)}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !ready}
                  className="w-full rounded-xl py-3.5 font-bold text-sm transition-all mt-1"
                  style={{
                    background: 'var(--indigo)',
                    color: 'var(--on-accent)',
                    boxShadow: '0 4px 22px color-mix(in srgb, var(--indigo) 30%, transparent)',
                    opacity: (loading || !ready) ? 0.7 : 1,
                    cursor: (loading || !ready) ? 'not-allowed' : 'pointer',
                  }}
                >
                  {loading ? words('saving') : words('save')}
                </button>
              </form>

              <p className="text-center text-sm mt-6" style={{ color: 'var(--muted)' }}>
                <Link href={loginHref} className="font-semibold" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
                  ← {words('signin')}
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
