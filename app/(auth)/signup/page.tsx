'use client'
import LastUsed from '@/components/auth/LastUsed'
import { rememberEmailLogin } from '@/lib/auth/lastSignIn'
import { useAccountCopy, useGuestReturn } from '@/components/auth/useGuestReturn'
import { useAppleLogin } from '@/components/auth/useAppleLogin'
import { accountError } from '@/lib/auth/accountWords'


import { signupLandingCallback, pinSignupLanding } from '@/lib/growth/signupLandingSession'
import { KineoBoltText, KineoBrandIcon } from '@/components/KineoBolt'
import Kling4TrialNotice from '@/components/Kling4TrialNotice'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import GoogleSignInButton from '@/components/GoogleSignInButton'
// KINEO-COMPRADOR-SEQUESTRADO-2026-09-18 — o auto-início do Google fica atrás de uma decisão medida (ver o cabeçalho do módulo).
import { decideCheckoutOauthAutostart } from '@/lib/growth/checkoutOauthAutostart'
import AppleSignInButton from '@/components/AppleSignInButton'
import AuthSavedCreationCard from '@/components/AuthSavedCreationCard'
import { rememberSignupCampaign, trackEvent, trackSignupSource } from '@/lib/analytics'
import { isDisposableEmail, suggestEmailDomainCorrection } from '@/lib/emailValidation'
import { normalizeInternalRedirect } from '@/lib/authRedirect'
import { bindHomeFilmEmailSignup } from '@/lib/create/publicEditor'
import { buildSignupGuestFilmPreview } from '@/lib/growth/signupGuestFilmPreview'
import { destinoDaIdeia } from '@/lib/growth/ideiaPousaNoStudio' // KINEO-IDEIA-POUSA-NO-STUDIO-2026-10-03
import {
  trackCheckoutAuthStep,
  trackCheckoutSignupResolution,
} from '@/lib/authAnalytics'
import {
  readBulkCheckoutAuthContext,
  type BulkCheckoutAuthContext,
} from '@/lib/growth/bulkCheckoutAuthContext'
import { useFreeTierOffer } from '@/components/FreeTierOfferProvider'
import AuthQuadro from '@/components/auth/AuthQuadro'
import MicrosoftSignInButton from '@/components/MicrosoftSignInButton'
import { MICROSOFT_LOGIN_LIVE } from '@/lib/authProviders'
// KINEO-LOGIN-MODAL-1410 — a MESMA tela, dentro do modal da home (components/auth/HomeAuthModal.tsx): só o layout muda.
import { useAuthSurface } from '@/components/auth/AuthSurfaceContext'
import { swapFreeTierCopy as ft, TRIAL_GRANT_CREDITS_COPY } from '@/lib/freeTierOffer'
import { carryCreationHandoff } from '@/lib/creationHandoff'
import { narrationLanguage } from '@/lib/textLanguage'
import {
  buildSignupCreationPreviewFromAuthParams,
  type SignupCreationPreview,
} from '@/lib/growth/signupCreationPreview'
import { buildSignupProductDestinationPreview } from '@/lib/growth/signupProductDestinationPreview'
import { GOOGLE_ADS_SIGNUP_CONVERSION } from '@/lib/growth/googleAdsSignupConversion'
import {
  organicSignupHandoffContext,
  type OrganicSignupHandoffContext,
} from '@/lib/growth/organicSignupTruth'
import {
  buildCheckoutPasswordRecoveryHref,
  readCheckoutPasswordRecoveryContext,
} from '@/lib/growth/checkoutPasswordRecovery'
import {
  buildCreationPasswordRecoveryHref,
  readCreationPasswordRecoveryContext,
} from '@/lib/growth/creationPasswordRecoveryHandoff'
import {
  CHECKOUT_AUTH_CHOICE_VERSION,
  checkoutAuthChoiceCopy,
  checkoutSignupResolutionCopy,
} from '@/lib/growth/checkoutSignupResolution'
import {
  coldTrialPromiseTelemetry,
  readColdTrialPromise,
} from '@/lib/growth/coldTrafficTrialPromise'

type Strength = { level: 0 | 1 | 2 | 3 | 4; label: string; color: string }

// KINEO-CHECKOUT-RESUME-2026-07-07 — honor ?redirect (same-origin paths only) so
// buyers bounced off checkout resume their purchase after signup. Mirrors the
// safeRedirect guard in the login page.
function activationRedirectFromSearch(search: string): string {
  const params = new URLSearchParams(search)
  const explicitRedirect = normalizeInternalRedirect(params.get('redirect'))
  if (explicitRedirect) return explicitRedirect

  // Carry the homepage idea through auth on a local activation URL only.
  // URLSearchParams handles encoding; the cap avoids unbounded callback URLs.
  const activationParams = new URLSearchParams({ welcome: '1' })
  const handoff = carryCreationHandoff(params, activationParams)
  const prompt = handoff.prompt
  // Only explicit, allowlisted creation fields cross auth. A bare prompt
  // remains a prefill and keeps the normal manual flow.
  // Keep bounded organic attribution attached to the activation event after
  // email signup or OAuth without forwarding arbitrary query parameters.
  for (const key of ['intent_campaign', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
    const value = (params.get(key) ?? '').trim()
    if (/^[A-Za-z0-9._~-]{1,100}$/.test(value)) activationParams.set(key, value)
  }
  // KINEO-PORTAS-16-LINGUAS-2026-09-20: até 20/09 só en/pt/es atravessavam o cadastro — quem vinha da porta
  // francesa/alemã/hindi… caía no Studio em inglês. Agora qualquer código do catálogo (narrationLanguage) passa.
  const language = narrationLanguage(params.get('language'))
  if (language) activationParams.set('language', language)
  // KINEO-POUSO-VITRINE-2026-08-25 b — COM prompt (ideia digitada na home) o
  // destino segue /generate: a ideia tem que virar render, é fluxo de dinheiro.
  // SEM prompt, o cadastro pousa na HOME (os 4 cards — ordem do fundador),
  // levando junto welcome/utm/intent pra atribuição continuar inteira.
  // KINEO-SEM-PORTEIRO-2026-09-02 b — este é o PRIMEIRO clique de uma conta
  // nova. Fazer o cadastro recém-criado esperar um redirect a mais antes de
  // ver a tela de criar é o pior lugar do funil para perder segundos.
  if (prompt) return `/studio/create?${activationParams.toString()}`
  return `/?${activationParams.toString()}`
}

/**
 * KINEO-SPRINT-12H-2026-07-29 — true when the page is running inside an app's
 * embedded webview rather than a real browser.
 *
 * Google rejects OAuth from these with `disallowed_useragent`, so any auto
 * redirect to Google from here is a guaranteed dead end for the buyer. Detected
 * by the vendor markers each app appends to its UA string:
 *   FBAN/FBAV — Facebook · Instagram — TikTok's `BytedanceWebview`/`musical_ly`
 *   LinkedInApp · Twitter · Snapchat · Pinterest
 * plus the generic Android `; wv)` webview flag and the iOS heuristic (Safari
 * on iOS always reports "Safari"; an in-app WKWebView does not).
 *
 * Deliberately conservative: a false NEGATIVE just restores the old behaviour,
 * while a false POSITIVE only means the buyer sees the ordinary signup form
 * with the Google button on it. Neither outcome can lose a sale.
 */
function isEmbeddedBrowser(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  if (/FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Snapchat|Pinterest|Line\/|MicroMessenger|BytedanceWebview|musical_ly|TikTok|Twitter|ChatGPT/i.test(ua)) {
    return true
  }
  if (/\bwv\b/.test(ua) || /; wv\)/.test(ua)) return true
  const isIOS = /iPhone|iPad|iPod/i.test(ua)
  if (isIOS && !/Safari/i.test(ua)) return true
  return false
}

function scorePassword(pw: string): Strength {
  if (!pw) return { level: 0, label: '', color: 'var(--muted)' }
  if (pw.length < 6)
    return { level: 1, label: 'Too short', color: 'var(--danger)' }

  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++
  if (/\d/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++

  if (score <= 1) return { level: 2, label: 'Weak', color: 'var(--warning)' }
  if (score === 2 || score === 3)
    return { level: 3, label: 'Good', color: 'var(--accent)' }
  return { level: 4, label: 'Strong', color: 'var(--accent)' }
}

export default function SignupPage() {
  const { language, words } = useAccountCopy()
  const APPLE_LOGIN_LIVE = useAppleLogin()
  const back = useGuestReturn()
  // [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier via contexto (client).
  const OFFER = useFreeTierOffer()
  const supabase = createClient()
  // KINEO-LOGIN-MODAL-1410 — fora do modal é sempre false: a página /signup fica exatamente como antes.
  const { inModal } = useAuthSurface()

  const [email, setEmail] = useState('')
  const emailCorrection = suggestEmailDomainCorrection(email)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  // ONDA1 #14 (13/08) — true enquanto o auto-OAuth do fluxo de checkout esta
  // redirecionando para o Google; mostra um interstitial em vez do formulario.
  const [autoOauthInFlight, setAutoOauthInFlight] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isEmbedded, setIsEmbedded] = useState(false)
  // KINEO-CHECKOUT-RESUME-2026-07-07 — query string forwarded to /login so a
  // pending checkout redirect survives the hop (state avoids SSR mismatch).
  const [authSearch, setAuthSearch] = useState('')
  const [activationRedirect, setActivationRedirect] = useState('/studio/create?welcome=1')
  const [bulkCheckoutContext, setBulkCheckoutContext] = useState<BulkCheckoutAuthContext | null>(null)
  const [guestFilmPreview, setGuestFilmPreview] = useState<SignupCreationPreview | null>(null)
  const organicHandoffRef = useRef<OrganicSignupHandoffContext | null>(null)
  useEffect(() => {
    setIsEmbedded(isEmbeddedBrowser())
    try {
      const p = new URLSearchParams(window.location.search)
      const utm = p.get('utm_source')?.toLowerCase() ?? ''
      const src = p.get('source')?.toLowerCase() ?? ''
      if (utm.includes('chatgpt') || src === 'chatgpt') {
        sessionStorage.setItem('kineo_signup_source', 'chatgpt')
      }
    } catch { /* best effort */ }
    const nextDestination = activationRedirectFromSearch(window.location.search)
    setAuthSearch(window.location.search)
    setActivationRedirect(nextDestination)
    setBulkCheckoutContext(readBulkCheckoutAuthContext(nextDestination))

    // KINEO-RECOVERY-2026-07-15 — the landing form is a plain GET for maximum
    // resilience. Count its arrival here, once per browser navigation, so the
    // hero → signup rate is measurable without risking a blocked submit.
    const params = new URLSearchParams(window.location.search)
    const organicHandoff = organicSignupHandoffContext(params)
    const savedCreationProof = buildSignupCreationPreviewFromAuthParams(params)
    // KINEO-CADASTRO-RASCUNHO-0812 — rascunho de /create/film guardado no navegador, só sem prova na URL.
    try {
      setGuestFilmPreview(buildSignupGuestFilmPreview(nextDestination, savedCreationProof, window.localStorage))
    } catch { /* draft preview remains optional */ }
    organicHandoffRef.current = organicHandoff
    if (organicHandoff) {
      const navigationId = Math.round(performance.timeOrigin).toString(36)
      const marker = `kineo_organic_signup_view:${navigationId}`
      let alreadyTracked = false
      try {
        alreadyTracked = sessionStorage.getItem(marker) === '1'
        sessionStorage.setItem(marker, '1')
      } catch { /* analytics remains best-effort */ }
      if (!alreadyTracked) {
        void trackEvent('organic_signup_handoff_viewed', {
          version: organicHandoff.version,
          campaign: organicHandoff.campaign,
          source: organicHandoff.source,
          medium: organicHandoff.medium,
          create_intent: organicHandoff.createIntent,
          saved_creation: Boolean((params.get('prompt') ?? '').trim()),
          saved_creation_proof: Boolean(savedCreationProof),
          saved_creation_kind: savedCreationProof?.kind ?? null,
        })
      }
    }
    const intentCampaign = params.get('intent_campaign')
    if (intentCampaign) rememberSignupCampaign(intentCampaign)
    if (params.get('reason') === 'checkout') {
      trackCheckoutAuthStep('page_view', 'signup_page', nextDestination)
    }
    const prompt = (params.get('prompt') ?? '').trim()
    if (params.get('utm_source') === 'homepage' && prompt) {
      const marker = `kineo_hero_submit:${prompt.slice(0, 120)}`
      try {
        if (!sessionStorage.getItem(marker)) {
          sessionStorage.setItem(marker, '1')
          void trackEvent('hero_submit', { destination: 'signup' }, '/')
        }
      } catch { /* analytics must never block signup */ }
    }
  }, [])

  function trackOrganicMethod(method: 'google' | 'apple' | 'microsoft' | 'email'): void {
    const organicHandoff = organicHandoffRef.current
    if (!organicHandoff) return
    void trackEvent('organic_signup_method_selected', {
      version: organicHandoff.version,
      campaign: organicHandoff.campaign,
      source: organicHandoff.source,
      medium: organicHandoff.medium,
      create_intent: organicHandoff.createIntent,
      method,
    })
  }

  // KINEO-CHECKOUT-NOLOGIN-2026-07-23 — "sem login": when a logged-out buyer lands
  // here from a plan click (?reason=checkout), auto-start Google one-click so paying
  // feels login-free — they never see this form unless Google is unavailable. Reuses
  // the exact proven OAuth -> /auth/callback?next=<checkout> -> resume path. Fires once
  // per browser session (guard) so a Google cancel/return never loops; ?noauto=1 or the
  // email form below remain as fallbacks.
  //
  // KINEO-SPRINT-12H-2026-07-29 — the autostart is now SUPPRESSED inside
  // embedded browsers, and this is a revenue fix, not a preference.
  //
  // Google has blocked OAuth inside embedded webviews since 2021: the request
  // is rejected with `disallowed_useragent` before any account chooser renders.
  // Kineo sells a SHORT-FORM VIDEO product — a large share of its traffic
  // arrives from the in-app browsers of Instagram, TikTok, Facebook and
  // LinkedIn, which are exactly those webviews. For every one of those buyers
  // the old code path was a guaranteed dead end: they tapped a price, the page
  // redirected to Google, Google refused, and they landed on an error screen
  // holding a credit card. The email form underneath worked the whole time and
  // they never saw it.
  //
  // The autostart stays enabled where it actually helps (real browsers), so the
  // one-click win from 2026-07-23 is preserved rather than reverted.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const p = new URLSearchParams(window.location.search)
    if (p.get('reason') !== 'checkout') return
    if (p.get('noauto') === '1') return
    // KINEO-COMPRADOR-SEQUESTRADO-2026-09-18 — MEDIDO: Google clicado pela pessoa
    // traz 94% de volta; Google auto-iniciado na carga traz 23% (44 sessões de
    // comprador). A decisão mora em lib/growth/checkoutOauthAutostart.ts e hoje
    // diz NÃO: a pessoa vê o plano salvo e o botão do Google, e clica ela mesma.
    // O evento de supressão ganha o motivo para a medição de 7 dias separar
    // este ramo do webview antigo.
    const autostart = decideCheckoutOauthAutostart({
      checkoutReason: true,
      noauto: false,
      embedded: isEmbeddedBrowser(),
      alreadyStarted: (() => { try { return sessionStorage.getItem('kineo_checkout_google_autostart') === '1' } catch { return false } })(),
    })
    if (!autostart.start && autostart.reason === 'disabled_by_measurement') {
      try {
        const marker = 'kineo_checkout_autostart_off_seen'
        if (!sessionStorage.getItem(marker)) {
          sessionStorage.setItem(marker, '1')
          void trackEvent('checkout_oauth_autostart_suppressed', { reason: autostart.reason, version: autostart.version })
        }
      } catch { /* ignore */ }
      return
    }
    if (isEmbeddedBrowser()) {
      // The email route is only being presented here, not selected. Keep the
      // ordinary signup surface but use a distinct event so the checkout-auth
      // funnel cannot promote a visible fallback into a human choice.
      try {
        trackCheckoutAuthStep(
          'fallback_presented',
          'signup_page',
          activationRedirectFromSearch(window.location.search),
          'email',
        )
        void trackEvent('checkout_oauth_autostart_suppressed', { reason: 'embedded_webview' })
      } catch { /* ignore */ }
      return
    }
    try { if (sessionStorage.getItem('kineo_checkout_google_autostart') === '1') return } catch { /* ignore */ }
    const nextDestination = activationRedirectFromSearch(window.location.search)
    const callback = signupLandingCallback(`${window.location.origin}/auth/callback?next=${encodeURIComponent(nextDestination)}`)
    try { sessionStorage.setItem('kineo_checkout_google_autostart', '1') } catch { /* ignore */ }
    try {
      trackCheckoutAuthStep('method_selected', 'signup_page', nextDestination, 'google', 'automatic')
    } catch { /* ignore */ }
    // ONDA1 #14 (13/08) — avisa ANTES de sequestrar para o Google: overlay
    // explicando o passo, em vez de pintar o formulario e sumir com a tela.
    setAutoOauthInFlight(true)
    void supabase.auth
      .signInWithOAuth({ provider: 'google', options: { redirectTo: callback } })
      .then(({ error }) => { if (error) { setAutoOauthInFlight(false); setError(error.message) } })
      .catch(() => { setAutoOauthInFlight(false) /* stay on the form as a fallback */ })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const strength = scorePassword(password)
  const isCheckoutResume = new URLSearchParams(authSearch).get('reason') === 'checkout'
  const passwordRecoveryContext = isCheckoutResume
    ? readCheckoutPasswordRecoveryContext(activationRedirect)
    : null
  const checkoutChoice = useMemo(() => checkoutAuthChoiceCopy(
    passwordRecoveryContext?.tier ?? null,
    passwordRecoveryContext?.billing ?? null,
  ), [passwordRecoveryContext?.tier, passwordRecoveryContext?.billing])
  // KINEO-SPRINT-FRIO-2026-09-09 r3 — a promessa que pagou o clique ($1, 7
  // dias, 80 creditos) so existe aqui quando o destino preservado tem trial=1.
  // Sem ela a tela fala de "Creator monthly" para quem clicou um teste de $1.
  const trialPromise = useMemo(
    () => (isCheckoutResume ? readColdTrialPromise(activationRedirect) : null),
    [isCheckoutResume, activationRedirect],
  )
  const creationPasswordRecoveryContext = isCheckoutResume
    ? null
    : readCreationPasswordRecoveryContext(activationRedirect)
  const forgotPasswordHref = passwordRecoveryContext
    ? buildCheckoutPasswordRecoveryHref('/forgot-password', passwordRecoveryContext)
    : buildCreationPasswordRecoveryHref('/forgot-password', creationPasswordRecoveryContext)
  const urlSavedCreation = useMemo(() => {
    const params = new URLSearchParams(authSearch)
    return buildSignupCreationPreviewFromAuthParams(params)
  }, [authSearch])
  const savedCreation = urlSavedCreation ?? guestFilmPreview
  const savedProductDestination = useMemo(() => {
    if (isCheckoutResume) return null
    const params = new URLSearchParams(authSearch)
    // KINEO-SPACES-VISITANTE-2026-10-08 — só depois da montagem (authSearch nasce '' no servidor), então ler o idioma do
    // navegador aqui não gera diferença de hidratação. Hoje só o destino Spaces tem texto em português.
    const portuguese = language === 'pt'
    return buildSignupProductDestinationPreview(params.get('redirect'), { portuguese })
  }, [authSearch, isCheckoutResume, language])
  const loginParams = new URLSearchParams({ redirect: activationRedirect })
  if (isCheckoutResume) loginParams.set('reason', 'checkout')
  const loginHref = `/login?${loginParams.toString()}`
  const checkoutResolution = success
    ? checkoutSignupResolutionCopy(isCheckoutResume)
    : null

  useEffect(() => {
    if (!checkoutChoice || bulkCheckoutContext) return
    const marker = `kineo_checkout_auth_choice:${Math.round(performance.timeOrigin).toString(36)}`
    try {
      if (sessionStorage.getItem(marker)) return
      sessionStorage.setItem(marker, '1')
    } catch { /* analytics remains best-effort */ }
    void trackEvent('checkout_auth_choice_viewed', {
      version: CHECKOUT_AUTH_CHOICE_VERSION,
      tier: checkoutChoice.tier,
      billing: checkoutChoice.billing,
      surface: 'signup_page',
    })
  }, [bulkCheckoutContext, checkoutChoice])

  // KINEO-SPRINT-FRIO-2026-09-09 r3 — carimbo de bundle da promessa. A r4 corta
  // a medicao por ESTE campo (metadata->>'version'), nunca por relogio: entrega
  // so de cliente que nao emite evento novo e improvavel de provar de fora.
  useEffect(() => {
    if (!trialPromise || bulkCheckoutContext) return
    const marker = `kineo_cold_trial_promise:${Math.round(performance.timeOrigin).toString(36)}`
    try {
      if (sessionStorage.getItem(marker)) return
      sessionStorage.setItem(marker, '1')
    } catch { /* analytics remains best-effort */ }
    void trackEvent('cold_trial_promise_shown', coldTrialPromiseTelemetry(trialPromise, 'signup_page'))
  }, [bulkCheckoutContext, trialPromise])

  useEffect(() => {
    if (!checkoutResolution) return
    trackCheckoutSignupResolution('viewed', activationRedirect)
  }, [activationRedirect, checkoutResolution])

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    trackOrganicMethod('email')
    setLoading(true)
    setError(null)
    const nextDestination = activationRedirectFromSearch(window.location.search)
    trackCheckoutAuthStep('method_selected', 'signup_page', nextDestination, 'email')

    // KINEO-DISPOSABLE-BLOCK-2026-07-06 — reject temp-mail signups BEFORE they
    // hit Supabase. Free access allows up to 3 watermarked Fast videos per
    // 24h, so throwaway inboxes still create pure provider abuse. Only gates
    // the email path — Google/Apple OAuth
    // identities can't be disposable, so those flows are untouched.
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
        // Confirm through the PKCE callback, then resume the exact activation
        // target (homepage prompt or a pending checkout).
        emailRedirectTo: signupLandingCallback(`${window.location.origin}/auth/callback?next=${encodeURIComponent(nextDestination)}`, landingPin),
      },
    }).catch(() => ({
      data: null,
      error: { message: 'We couldn’t reach Kineo. Check your connection and try again.' },
    }))

    if (error) {
      if ('code' in error && (error.code === 'user_already_exists' || error.code === 'email_exists')) {
        setSuccess(true)
      } else {
        setError(error.message)
      }
      setLoading(false)
      return
    }

    // Supabase returns a successful response with an empty identities array
    // when the email is already registered.
    const identities = data?.user?.identities
    if (!data?.session && Array.isArray(identities) && identities.length === 0) {
      setSuccess(true)
      setLoading(false)
      return
    }

    if (!data?.user) {
      setError('We couldn’t complete signup. Please try again.')
      setLoading(false)
      return
    }
    bindHomeFilmEmailSignup(nextDestination, data.user.id)
    // Liberar entrada direta para o 1º filme grátis sem travar em confirmation_required
    let currentSession = data.session
    if (!currentSession) {
      const signInRes = await supabase.auth.signInWithPassword({ email, password }).catch(() => null)
      if (signInRes?.data?.session) {
        currentSession = signInRes.data.session
      }
    }
    // signUp returns the session when already authenticated. With confirmation
    // enabled it returns a user without a session until they use their link.
    if (!currentSession && !data.session) {
      trackCheckoutAuthStep('confirmation_required', 'signup_page', nextDestination, 'email')
      setSuccess(true)
      setLoading(false)
      return
    }

    rememberEmailLogin()
    fetch('/api/send-welcome', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ email, language, activationPath: nextDestination }),
    }).catch(() => {
      /* non-blocking */
    })

    // Push #188 / #378 — Google Ads "Signup - Free Trial" conversion on success.
    // Label fixed to SXGYCK (was SXGYCk — case mismatch = never registered →
    // "Inativo"). transaction_id = Supabase user id dedups across reloads.
    try {
      if (typeof window !== 'undefined' && typeof (window as unknown as { gtag?: Function }).gtag === 'function') {
        ;(window as unknown as { gtag: Function }).gtag('event', 'conversion', {
          ...GOOGLE_ADS_SIGNUP_CONVERSION,
          transaction_id: 'signup_' + (data.user?.id ?? ''),
        })
      }
    } catch {
      /* non-blocking */
    }

    // #375 — TikTok Pixel: CompleteRegistration on successful signup
    try {
      const ttq = (window as unknown as { ttq?: { track: Function } }).ttq
      if (typeof window !== 'undefined' && ttq && typeof ttq.track === 'function') {
        ttq.track('CompleteRegistration', { content_name: 'signup' })
      }
    } catch {
      /* non-blocking */
    }

    // #383 — record signup attribution (gclid / utm_source / country). Fire-and-
    // forget; never awaited, never throws — cannot block or break the signup.
    trackSignupSource()
    trackCheckoutAuthStep('completed', 'signup_page', nextDestination, 'email')
    const organicHandoff = organicHandoffRef.current
    if (organicHandoff) {
      void trackEvent('organic_signup_completed', {
        version: organicHandoff.version,
        campaign: organicHandoff.campaign,
        method: 'email',
      })
    }

    // PUSH #21 — prove the direct email-auth hop on the server before leaving
    // the page. OAuth/email-confirmation callbacks have their own authoritative
    // event; this covers the auto-confirm + password sign-in path.
    try {
      await fetch('/api/auth/activation-completed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination: nextDestination, landingPin }),
        keepalive: true,
      })
    } catch {
      // Funnel proof must never block a successful signup.
    }

    // Activation-first onboarding: resume the homepage prompt in /generate.
    // A validated explicit redirect still takes priority for pending checkout.
    // KINEO-IDEIA-POUSA-NO-STUDIO-2026-10-03 — com uma ideia, a saída é o Studio (/studio) preenchido, sem auto-start.
    // O destino calculado acima segue no formato antigo para as provas de "trabalho salvo"; só a SAÍDA muda.
    window.location.assign(destinoDaIdeia(nextDestination))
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

            {/* Mobile-only logo */}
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

            {success ? (
              <div className="text-center py-8">
                <div className="text-5xl mb-4">{checkoutResolution ? '🔒' : '✅'}</div>
                <h2
                  className="text-xl font-black mb-2"
                  style={{ color: 'var(--text)' }}
                >
                  {checkoutResolution?.heading ?? words('check')}
                </h2>
                {checkoutResolution ? (
                  <>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
                      {checkoutResolution.body}
                    </p>
                    <p
                      className="text-sm mt-3 rounded-xl px-4 py-3"
                      style={{
                        color: 'var(--accent)',
                        background: 'var(--accent-soft)',
                        border: '1px solid var(--border2)',
                      }}
                    >
                      {checkoutResolution.continuity}
                    </p>
                  </>
                ) : (
                  <p className="text-sm" style={{ color: 'var(--muted)' }}>
                    {words('confirm')}{' '}
                    <strong data-clarity-mask="true" style={{ color: 'var(--text2)' }}>{email}</strong>.
                    {' '}{words('tab')}
                  </p>
                )}
                {!checkoutResolution && savedCreation && (
                  <p className="text-sm mt-3" style={{ color: 'var(--accent)' }}>
                    {words('again')}
                  </p>
                )}
                {!checkoutResolution && savedProductDestination && (
                  <p className="text-sm mt-3" style={{ color: 'var(--accent)' }}>
                    Your destination is still saved. The confirmation link opens {savedProductDestination.destinationLabel}.
                  </p>
                )}
                {!checkoutResolution && (
                  <div className="mt-5 flex flex-col gap-2">
                    <Link
                      href={destinoDaIdeia(activationRedirect)}
                      className="inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm font-black"
                      style={{
                        color: 'var(--on-accent)',
                        background: 'var(--accent)',
                        boxShadow: '0 8px 24px color-mix(in srgb, var(--accent) 30%, transparent)',
                        textDecoration: 'none',
                      }}
                    >
                      {words('open')} →
                    </Link>
                  </div>
                )}
                <Link
                  href={loginHref}
                  onClick={() => {
                    if (checkoutResolution) {
                      trackCheckoutSignupResolution('sign_in', activationRedirect)
                    }
                  }}
                  className={checkoutResolution
                    ? 'inline-flex items-center justify-center mt-6 rounded-xl px-5 py-3 text-sm font-black'
                    : 'inline-block mt-6 text-sm font-semibold'}
                  style={checkoutResolution
                    ? {
                        color: 'var(--on-accent)',
                        background: 'var(--indigo)',
                        boxShadow: '0 8px 24px color-mix(in srgb, var(--indigo) 30%, transparent)',
                        textDecoration: 'none',
                      }
                    : { color: 'var(--accent)' }}
                >
                  {checkoutResolution?.signInCta ?? words('signin')}
                </Link>
              </div>
            ) : (
              <>
                <h1
                  className="text-2xl font-black mb-1 tracking-tight"
                  style={{ color: 'var(--text)' }}
                >
                  {isCheckoutResume
                    ? bulkCheckoutContext
                      ? `Your ${bulkCheckoutContext.videos}-video pack is saved`
                      : checkoutChoice
                        ? `Create your account for ${checkoutChoice.planName}`
                        : words('finish')
                    : savedProductDestination
                      ? savedProductDestination.heading
                      : back || savedCreation ? words('continue') : words('create')}
                </h1>
                <p className="text-sm mb-6" style={{ color: 'var(--muted)' }}>
                  {isCheckoutResume
                    ? bulkCheckoutContext
                      ? `${bulkCheckoutContext.priceLabel} USD one time · no subscription. Create your account and continue without choosing the pack again.`
                      : trialPromise?.sentence ?? checkoutChoice?.continuity ?? words('purchase')
                    : savedProductDestination
                      ? savedProductDestination.subtitle ?? 'Create a free account and continue to the product you chose.'
                      : back ? words('draft') : savedCreation
                        ? words('again')
                        : null /* KINEO-CADASTRO-SEM-LETRA-0411 [fundador 04/11: "isso já causa uma impressão ruim"] — saiu a frase de créditos, países e marca d'água do cadastro */}
                </p>
                <Kling4TrialNotice surface="signup" />

                {/* KINEO-SPRINT-FRIO-2026-09-09 r3 — selo proprio: a promessa
                    que pagou o clique vem ANTES do selo do plano, sem apagar
                    nenhum dos dois. Os dois sao verdade e nao se contradizem —
                    o segundo nomeia o plano em que o teste continua. */}
                {isCheckoutResume && trialPromise && !bulkCheckoutContext && (
                  <div
                    data-testid="cold-trial-promise-chip"
                    className="inline-flex items-center rounded-full px-3 py-1.5 mb-2 text-[12px] font-black"
                    style={{
                      color: 'var(--on-accent)',
                      background: 'var(--indigo)',
                      border: '1px solid var(--indigo)',
                    }}
                  >
                    {trialPromise.chip}
                  </div>
                )}

                {isCheckoutResume && checkoutChoice && !bulkCheckoutContext && (
                  <div
                    className="inline-flex items-center rounded-full px-3 py-1.5 mb-5 text-[12px] font-black"
                    style={{
                      color: 'var(--accent)',
                      background: 'var(--accent-soft)',
                      border: '1px solid var(--border2)',
                    }}
                  >
                    {checkoutChoice.summary}
                  </div>
                )}

                {savedCreation && (
                  <AuthSavedCreationCard preview={savedCreation} />
                )}

                {savedProductDestination && (
                  <section
                    aria-labelledby="saved-product-destination-heading"
                    className="rounded-2xl mb-5 p-4"
                    style={{
                      background: 'linear-gradient(145deg, var(--accent-soft), var(--card))',
                      border: '1px solid var(--border2)',
                      boxShadow: '0 14px 36px color-mix(in srgb, var(--text) 12%, transparent)',
                    }}
                  >
                    <div
                      className="text-[12px] font-black uppercase tracking-[.12em] mb-1.5"
                      style={{ color: 'var(--accent)' }}
                    >
                      {savedProductDestination.eyebrow}
                    </div>
                    <h2
                      id="saved-product-destination-heading"
                      className="text-sm font-black mb-2"
                      style={{ color: 'var(--text)' }}
                    >
                      {savedProductDestination.destinationLabel}
                    </h2>
                    <p className="text-[12px] leading-relaxed m-0" style={{ color: 'var(--muted)' }}>
                      {savedProductDestination.description}
                    </p>
                  </section>
                )}

                {isEmbedded && (
                  <div
                    className="mb-3 rounded-xl p-3 text-[12px] leading-relaxed"
                    style={{
                      background: 'var(--card2, rgba(255,255,255,.05))',
                      border: '1px solid var(--border2)',
                      color: 'var(--muted)',
                    }}
                  >
                    <strong className="block text-[13px] mb-1" style={{ color: 'var(--text)' }}>
                      In-app browser detected
                    </strong>
                    {words('embedded')}
                  </div>
                )}

                {/* KINEO-CHECKOUT-RESUME-2026-07-07 — OAuth signups also resume
                    a pending checkout via the auth callback's ?next param. */}
                <GoogleSignInButton
                  redirectTo={activationRedirect}
                  analyticsSurface="signup_page"
                  onSelect={() => trackOrganicMethod('google')}
                  onError={(msg) => setError(isEmbedded ? 'Google Sign-In is blocked inside in-app browsers (TikTok, Instagram, ChatGPT). Please sign up with email below or open this page in Chrome or Safari.' : msg)}
                />

                {/* KINEO-LOGIN-QUADRO-0411 — Apple e Microsoft aparecem quando o provedor estiver ativo (lib/authProviders.ts, docs/LOGIN-APPLE-MICROSOFT.md). */}
                {APPLE_LOGIN_LIVE && (
                  <div className="mt-3">
                    <AppleSignInButton redirectTo={activationRedirect} analyticsSurface="signup_page" onSelect={() => trackOrganicMethod('apple')} onError={(msg) => setError(msg)} />
                  </div>
                )}
                {MICROSOFT_LOGIN_LIVE && (
                  <div className="mt-3">
                    <MicrosoftSignInButton redirectTo={activationRedirect} analyticsSurface="signup_page" onSelect={() => trackOrganicMethod('microsoft')} onError={(msg) => setError(msg)} />
                  </div>
                )}

                <div className="flex items-center gap-3 my-5">
                  <div
                    className="flex-1 h-px"
                    style={{ background: 'var(--border2)' }}
                  />
                  <span
                    className="text-[12px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--muted)' }}
                  >
                    {words('or')}
                  </span>
                  <div
                    className="flex-1 h-px"
                    style={{ background: 'var(--border2)' }}
                  />
                </div>

                <form onSubmit={handleSignup} className="flex flex-col gap-4">
                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block text-[12px] font-bold mb-2 uppercase tracking-wider"
                      style={{ color: 'var(--muted2)' }}
                    >
                      {words('email')}<LastUsed method="email" />
                    </label>
                    <input
                      id="signup-email" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email"
                      data-clarity-mask="true"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      aria-describedby={error ? 'signup-error' : undefined}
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
                    {emailCorrection && (
                      <button type="button" className="mt-2 text-sm font-semibold underline"
                        style={{ color: 'var(--text2)' }}
                        onClick={() => { setEmail(emailCorrection.address); setError(null) }}>
                        {words('typo').replace('{domain}', emailCorrection.domain)}
                      </button>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="signup-password"
                      className="block text-[12px] font-bold mb-2 uppercase tracking-wider"
                      style={{ color: 'var(--muted2)' }}
                    >
                      {words('password')}
                    </label>
                    <div className="relative">
                      <input
                        id="signup-password"
                        data-clarity-mask="true"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        placeholder={words('minimum')}
                        aria-describedby={error ? 'signup-error' : undefined}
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
                        aria-label={
                          showPassword ? words('hide') : words('show')
                        }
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

                    {password.length > 0 && (
                      <div className="mt-2">
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4].map((i) => (
                            <div
                              key={i}
                              className="h-1 flex-1 rounded-full transition-colors"
                              style={{
                                background:
                                  strength.level >= i
                                    ? strength.color
                                    : 'var(--border)',
                              }}
                            />
                          ))}
                        </div>
                        {strength.label && (
                          <p
                            className="text-[12px] mt-1.5 font-semibold"
                            style={{ color: strength.color }}
                          >
                            {words(strength.level === 1 ? 'short' : strength.level === 2 ? 'weak' : strength.level === 3 ? 'good' : 'strong')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {error && (
                    <div
                      id="signup-error"
                      role="alert"
                      className="rounded-xl px-4 py-3 text-sm"
                      style={{
                        background: 'color-mix(in srgb, var(--danger) 8%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)',
                        color: 'var(--danger)',
                      }}
                    >
                      {accountError(error, words)}
                      {/* KINEO-STARTFREE-SIGNUP-2026-08-07 — "User already
                          registered" was a dead end: the signup screen never
                          linked to sign-in or password recovery (only /login
                          and the modal did), so someone who forgot the password
                          had nowhere to go from here. Shown only for that
                          error, so a real validation message stays clean. */}
                      {/already\s*registered|already\s*exists/i.test(error) && (
                        <div style={{ marginTop: 8, color: 'var(--muted2)' }}>
                          <Link href={loginHref} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                            {words('signin')}
                          </Link>
                          {' · '}
                          <Link href={forgotPasswordHref} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                            {words('forgot')}
                          </Link>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ONDA1 #14 (13/08) — interstitial do auto-OAuth: quem veio
                      do checkout ve o que esta acontecendo em vez de um
                      formulario que some sozinho para o seletor do Google. */}
                  {autoOauthInFlight && (
                    <div style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'color-mix(in srgb, var(--bg) 96%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
                      <div style={{ background: 'var(--card)', border: '1px solid var(--border2)', borderRadius: 18, padding: '28px 26px', maxWidth: 380, textAlign: 'center', boxShadow: '0 18px 60px color-mix(in srgb, var(--text) 18%, transparent)' }}>
                        <div style={{ fontSize: '1.6rem', marginBottom: 10 }} aria-hidden="true">🔐</div>
                        <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 6 }}>Taking you to Google sign-in…</div>
                        {/* KINEO-SPRINT-FRIO-2026-09-09 r3 — 24 das 27 pessoas
                            que chegaram no cadastro vindas de um checkout foram
                            levadas ao Google SEM escolher (selection_kind
                            'automatic'). Para elas este overlay e a unica tela
                            que da tempo de ler: a promessa que pagou o clique
                            tem que estar AQUI, nao so no formulario atras. */}
                        {trialPromise && (
                          <div
                            data-testid="cold-trial-promise-oauth"
                            style={{ display: 'inline-block', margin: '0 0 10px', padding: '6px 12px', borderRadius: 999, fontSize: '12px', fontWeight: 900, color: 'var(--accent)', background: 'var(--accent-soft)', border: '1px solid var(--border2)' }}
                          >
                            {trialPromise.chip}
                          </div>
                        )}
                        <div style={{ fontSize: '12px', color: 'var(--muted)', lineHeight: 1.5 }}>
                          {bulkCheckoutContext
                            ? `Your ${bulkCheckoutContext.videos}-video pack is saved. One tap takes you back to its one-time checkout.`
                            : checkoutChoice?.continuity ?? 'One tap and we\'ll bring you straight back to secure checkout.'}
                        </div>
                      </div>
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
                    {/* ONDA1 #13 (13/08) — quem chegou aqui escolhendo um plano
                        PAGO nao pode ler "Free Account" no botao. */}
                    <KineoBoltText inheritColor>{loading
                      ? words('creating')
                      : isCheckoutResume
                        ? bulkCheckoutContext
                          ? `Continue to ${bulkCheckoutContext.videos}-video checkout →`
                          : trialPromise?.cta ?? checkoutChoice?.button ?? words('checkout')
                        : words('signup')}</KineoBoltText>
                  </button>
                </form>

                <p
                  className="text-center text-sm mt-6"
                  style={{ color: 'var(--muted)' }}
                >
                  {words('already')}{' '}
                  {/* KINEO-CHECKOUT-RESUME-2026-07-07 — keep pending checkout alive */}
                  <Link
                    href={loginHref}
                    className="inline-block -my-2 py-2 font-semibold transition-colors"
                    style={{ color: 'var(--accent)' }}
                  >
                    {words('signin')}
                  </Link>
                </p>
              </>
            )}
        </div>
      </AuthQuadro>
      {/* ONDA3 #17 (14/08) — Footer de marketing removido da tela de auth:
          2 campos e 1 objetivo, sem 278 linhas de links de distracao. */}
    </>
  )
}
