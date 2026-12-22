'use client'

import './account.css'
import { AppearanceSettingsButton } from '@/components/AppearanceSettings'
import { useUiCopy } from '@/components/InterfaceLanguage'

import KineoBolt, { KineoBoltText } from '@/components/KineoBolt'

// Push #080 — Account v2: homepage-quality UI, animated credit ring, glowing avatar, polished tabs

import { Suspense, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { sairDaConta } from '@/lib/auth/sairDaContaCliente' // KINEO-SAIR-DA-CONTA-1510
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useFreeTierOffer } from '@/components/FreeTierOfferProvider'
import { swapFreeTierCopy as ft, TRIAL_FIRST_FILM_PHRASE } from '@/lib/freeTierOffer'
// KINEO-PRICING-V6-2026-08-19 — preço e grant desta tela saem da MESMA tabela
// que a rota da Stripe cobra. Ver PLAN_LIMITS logo abaixo.
import { TIER_CREDITS, TIER_PRICES, formatCheckoutMoney } from '@/lib/checkoutPricing'
import { creditCostFor } from '@/lib/credits/engineCost'
// K17 (pedido do Codex, 04/09 09:58 BRT) — a lista de planos que fica ao lado
// do medidor passa a dizer QUANTOS FILMES o plano faz antes de quantos
// creditos ele concede. `videosPerMonth` deriva de TIER_CREDITS + a regua de
// custo do caixa; nao ha numero digitado aqui.
import { videosPerMonth } from '@/lib/marketingPrice'
import { formatPlanFilmCapacity, planFilmLanguageMetadata } from '@/lib/growth/planFilmLanguage'
import { trackEvent } from '@/lib/analytics'
// KINEO-ANUAL-2o-MES-2026-10-08 — a oferta do anual (30%) no 2º mês: a peça pergunta ao servidor se a assinatura é
// elegível e só pinta com o interruptor MONTH2_ANNUAL_OFFER_LIVE ligado (lib/billing/month2AnnualOffer.ts).
import Month2AnnualOffer from '@/components/billing/Month2AnnualOffer'
// KINEO-SALVA-CANCELAMENTO-3110 — "Cancel subscription" abre a tela "Before you go" (motivo + 1 oferta honesta) antes do
// portal; "Continue to cancel" segue em todos os passos. Regra em lib/billing/salvaCancelamento.ts.
import CancelSaveFlow from '@/components/billing/CancelSaveFlow'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { ACCOUNT_EDITION_CSS } from '@/components/siteNovo/authAccountStyle'

interface AccountClientProps {
  email: string
  isPro: boolean
  generationsUsed: number
  hasStripeCustomer: boolean
  hasPaid: boolean
  createdAt: string | null
  planTier?: 'free' | 'starter' | 'basic' | 'pro'
  // KINEO-TRIAL-SURFACES-2026-08-07 — uma conta em TRIAL e, para o banco,
  // `plan='free' has_paid=false`, e esta tela decidia tudo por esses dois
  // campos. Resultado, palavra por palavra, para quem estava com 40 creditos
  // de trial na mao: "Free Access", "Included credits: 0", "Purchased credits:
  // 40" (nao foram compradas), "Never-paid allowance: 1 free Fast video/month",
  // "The allowance grants no credits and does not include premium AI Generated
  // video" (o trial da as duas coisas) e o botao "Unlock clean, watermark-free
  // MP4s" (o export do trial JA sai limpo). Seis afirmacoes falsas na unica
  // tela onde a pessoa vai conferir o que tem. Resolvido no servidor
  // (isTrialActive em page.tsx); com a flag OFF chega sempre false.
  trialActive?: boolean
  trialEndsAt?: string | null
}

// Settings v3 (12/06) — practical, Vercel/Linear-shaped account page.
// 3 tabs, every control DOES something: Profile (editable name + sign out),
// Billing (Stripe portal, upgrade, credit packs), Usage (credit meter).
// The old "Members" tab (a coming-soon placeholder) is gone; old deep links
// ?tab=members / ?tab=manage resolve to Billing for back-compat.
type TabKey = 'profile' | 'billing' | 'usage'

const TABS: { key: TabKey; label: string }[] = [
  { key: 'profile', label: 'Profile' },
  { key: 'billing', label: 'Billing' },
  { key: 'usage', label: 'Usage' },
]

function isTabKey(v: string | null | undefined): v is TabKey {
  return v === 'profile' || v === 'billing' || v === 'usage'
}

// Free access is allowance-based (up to 3 watermarked Fast videos / 24h), not
// credit-based. Only paid subscriptions include a monthly credit balance.
// ⚠️ KINEO-PRICING-V6-2026-08-19 — esta linha era `{ starter: 25, basic: 150,
// pro: 200 }` DIGITADA À MÃO, e alimenta o denominador do medidor de uso ("N /
// LIMITE left" + a barra de progresso). Com o grant real em 40/90/160, um
// assinante Creator com 90 créditos intactos veria "90 / 150 left" e uma barra
// 40% consumida no primeiro dia do ciclo — a tela onde a pessoa vai CONFERIR o
// que comprou dizendo que ela já gastou o que não gastou. Agora vem de
// TIER_CREDITS, a mesma constante que o webhook credita.
const PLAN_LIMITS = {
  free: 0,
  starter: TIER_CREDITS.starter,
  basic: TIER_CREDITS.basic,
  pro: TIER_CREDITS.pro,
} as const
// K17 — "3 AI films / month · 60 credits". Um so lugar para as tres linhas,
// derivado de TIER_CREDITS pela mesma regua de custo que o caixa usa. Se o
// motor de IA mais barato mudar de preco, esta linha muda sozinha.
// 'cinematic_ai' e o motor de IA mais barato do produto — a mesma escolha que
// o modal de upgrade do Studio ja fazia para dizer quantos filmes cabem.
function planCapacityLine(tier: 'starter' | 'basic' | 'pro'): string {
  const credits = TIER_CREDITS[tier]
  const films = videosPerMonth(tier, 'cinematic_ai')
  return films > 0
    ? formatPlanFilmCapacity(films, 'AI film', credits)
    : `${credits} credits / month`
}
const PLAN_COLORS = {
  free: { color: '#86868b', bg: 'rgba(134,134,139,.1)', border: 'rgba(134,134,139,.2)' },
  starter: { color: '#14b8a6', bg: 'rgba(20,184,166,.1)', border: 'rgba(20,184,166,.2)' },
  basic: { color: '#2997ff', bg: 'rgba(41,151,255,.1)', border: 'rgba(41,151,255,.2)' },
  pro: { color: '#2997ff', bg: 'rgba(41,151,255,.1)', border: 'rgba(41,151,255,.2)' },
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return 'N/A'
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function AccountClient(props: AccountClientProps) {
  return (
    <Suspense fallback={null}>
      <AccountInner {...props} />
    </Suspense>
  )
}

function AccountInner({ email, isPro, hasPaid, createdAt, planTier, trialActive = false, trialEndsAt = null }: AccountClientProps) {
  // [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier via contexto (client).
  const OFFER = useFreeTierOffer()
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  const rawTab = searchParams.get('tab')
  const t = useUiCopy()
  // Legacy aliases — 'members' and 'manage' were folded into Billing.
  const normalizedTab = rawTab === 'members' || rawTab === 'manage' ? 'billing' : rawTab
  const activeTab: TabKey = isTabKey(normalizedTab) ? normalizedTab : 'profile'

  const tier: 'free' | 'starter' | 'basic' | 'pro' = planTier ?? (isPro ? 'pro' : 'free')
  const planLimit = PLAN_LIMITS[tier]
  const planLabel = tier === 'pro'
    ? '⚡ Studio Plan'
    : tier === 'basic'
      ? '🔵 Creator Plan'
      : tier === 'starter'
        ? '🟢 Starter Plan'
        : trialActive
          ? '🎁 Creator Trial'
          : '🆓 Free Access'
  const planStyle = PLAN_COLORS[tier]
  const initial = (email?.[0] ?? 'U').toUpperCase()

  const [fullName, setFullName] = useState('')
  const [credits, setCredits] = useState<number | null>(null)
  // KINEO-AVATAR-PACKS-RETIRED-2026-07-06 — the separate avatarCredits state,
  // its balance rows, and the "Buy avatar credits" link were removed. Avatar
  // videos now cost 120 universal video_credits; the avatar-credit add-on packs
  // are retired. The /api/credits endpoint still returns avatarCredits for any
  // legacy balance, but the account UI no longer surfaces or sells it.
  const [creditsFailed, setCreditsFailed] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const siteNovoActive = useSiteNovoActive()
  const [portalLoading, setPortalLoading] = useState(false)
  const [portalError, setPortalError] = useState<string | null>(null)
  const [cancelSaveOpen, setCancelSaveOpen] = useState(false) // KINEO-SALVA-CANCELAMENTO-3110
  // Settings v3 — editable display name (saved to supabase user_metadata).
  const [savingName, setSavingName] = useState(false)
  const [nameSaved, setNameSaved] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)

  async function handleSaveName() {
    if (savingName) return
    setSavingName(true)
    setNameSaved(false)
    setNameError(null)
    try {
      const { error } = await supabase.auth.updateUser({ data: { full_name: fullName.trim() } })
      if (error) {
        setNameError('Could not save. Please try again.')
      } else {
        setNameSaved(true)
        setTimeout(() => setNameSaved(false), 2500)
      }
    } catch {
      setNameError('Could not save. Please try again.')
    } finally {
      setSavingName(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    supabase.auth.getUser().then(({ data }) => {
      if (cancelled || !data.user) return
      const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>
      const name =
        (typeof meta.full_name === 'string' && meta.full_name) ||
        (typeof meta.name === 'string' && meta.name) ||
        ''
      setFullName(name)
    })
    return () => { cancelled = true }
  }, [supabase])

  useEffect(() => {
    let cancelled = false
    fetch('/api/credits', { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error('Credits unavailable')
        return r.json()
      })
      .then((data) => {
        if (cancelled) return
        if (typeof data.credits !== 'number' || !Number.isFinite(data.credits)) throw new Error('Invalid balance')
        setCredits(data.credits)
        // KINEO-AVATAR-PACKS-RETIRED-2026-07-06 — avatar credits no longer read
        // into UI state (the balance rows + buy link were removed).
      })
      .catch(() => { if (!cancelled) setCreditsFailed(true) })
    return () => { cancelled = true }
  }, [])

  // K17 — a caixa de capacidade so existe na aba de uso de quem JA PAGA.
  // Sem este evento nao da para cruzar "viu a lista em linguagem de filme"
  // com renovacao/upgrade; `planFilmLanguageMetadata()` e a mesma versao que
  // as superficies da CAIXA ja carregam. Nada de saldo, id ou e-mail viaja.
  useEffect(() => {
    if (activeTab !== 'usage' || tier === 'free') return
    void trackEvent('account_plan_capacity_viewed', {
      surface: 'account_usage',
      tier,
      ...planFilmLanguageMetadata(),
    })
  }, [activeTab, tier])

  // KINEO-SAIR-DA-CONTA-1510 — mesmo caminho único do menu da conta (lib/auth/sairDaContaCliente.ts). O antigo
  // race de 3 s + window.location.href='/' navegava com os cookies intactos quando a trava do auth-js prendia.
  function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    void sairDaConta()
  }

  async function handlePortal() {
    setPortalLoading(true)
    setPortalError(null)
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data?.url) {
        window.location.href = data.url
        return
      }
      setPortalError(data?.error || 'Could not open billing portal. Please retry.')
    } catch {
      setPortalError('Could not open billing portal. Please retry.')
    } finally {
      setPortalLoading(false)
    }
  }

  return (
    <div className={siteNovoActive ? 'account-workspace edition-palette edition-account' : 'account-workspace'}>
      {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + ACCOUNT_EDITION_CSS }} />}
      <style>{`
        .avatar-ring {
          animation: pulse-ring 3s ease-in-out infinite;
        }
        @keyframes pulse-ring {
          0%, 100% { opacity: .6; }
          50% { opacity: 1; }
        }
      `}</style>

      <header className="account-heading">
        <div>
          <h1>Account settings</h1>
          <p data-clarity-mask="true">{email}</p>
        </div>
        <AppearanceSettingsButton compact={false} />
      </header>

      <nav className="account-tabs" aria-label="Account settings">
        {TABS.map((t) => {
          const active = t.key === activeTab
          return (
            <Link
              key={t.key}
              href={`/account?tab=${t.key}`}
              scroll={false}
              className="account-tab"
              aria-current={active ? 'page' : undefined}
            >
              <span>{t.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="account-section">

        {/* Settings v3 — the old "Members" placeholder tab was removed: it
            promised a team feature that doesn't exist. Billing (below)
            absorbed everything actionable from the old Manage tab. */}

        {/* ── Profile tab ── */}
        {activeTab === 'profile' && (
          <div
            className="acc-card rounded-2xl p-6"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
          >
            <h2 className="font-bold mb-5" style={{ color: 'var(--muted2)', textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '0.63rem' }}>
              Profile
            </h2>

            <div className="flex items-center gap-4 mb-6">
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-black text-white"
                  style={{ background: '#2997ff', position: 'relative', zIndex: 1 }}
                >
                  {initial}
                </div>
                <div
                  className="avatar-ring"
                  style={{
                    position: 'absolute', inset: -3, borderRadius: 20,
                    border: '2px solid rgba(41,151,255,.5)',
                    pointerEvents: 'none',
                  }}
                />
              </div>
              <div>
                <div className="font-bold text-sm" style={{ color: 'var(--text)' }}>{fullName || email.split('@')[0]}</div>
                <div className="text-xs mt-0.5" data-clarity-mask="true" style={{ color: 'var(--muted)' }}>{email}</div>
                <span
                  className="inline-flex items-center mt-1.5 text-xs font-bold px-2 py-0.5 rounded-full"
                  style={{ background: planStyle.bg, border: `1px solid ${planStyle.border}`, color: planStyle.color }}
                >
                  <KineoBoltText>{planLabel}</KineoBoltText>
                </span>
              </div>
            </div>

            {/* Settings v3 — display name is actually EDITABLE now (saved to
                Supabase user_metadata; appears on the sidebar + future
                invoices). No more "coming soon" copy on a settings page. */}
            <div className="mb-5">
              <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--muted2)' }}>
                Display name
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  maxLength={80}
                  className="flex-1 rounded-xl px-3.5 py-2.5 text-sm"
                  style={{
                    background: 'rgba(0,0,0,.3)',
                    border: '1px solid var(--border)',
                    color: 'var(--text)',
                    outline: 'none',
                  }}
                />
                <button
                  onClick={handleSaveName}
                  disabled={savingName}
                  className="rounded-xl px-4 py-2.5 text-sm font-bold"
                  style={{
                    background: nameSaved ? 'rgba(41,151,255,.15)' : 'rgba(255,255,255,.06)',
                    border: nameSaved ? '1px solid rgba(41,151,255,.45)' : '1px solid var(--border2)',
                    color: nameSaved ? '#2997ff' : 'var(--text2)',
                    cursor: savingName ? 'wait' : 'pointer',
                  }}
                >
                  {savingName ? 'Saving…' : nameSaved ? '✓ Saved' : 'Save'}
                </button>
              </div>
              {nameError && <p className="text-xs mt-1.5" style={{ color: '#f87171' }} role="alert">{nameError}</p>}
            </div>

            <div className="flex flex-col gap-1">
              <ReadOnlyRow label="Email" value={email} />
              <ReadOnlyRow label="Plan" value={planLabel.replace(/^[^ ]+ /, '')} />
              <ReadOnlyRow label="Member since" value={formatDate(createdAt)} />
            </div>

            {/* Sign out lives on Profile — the standard placement. */}
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="mt-6 flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
              style={{
                background: 'rgba(239,68,68,.07)',
                border: '1px solid rgba(239,68,68,.18)',
                color: '#f87171',
                cursor: signingOut ? 'not-allowed' : 'pointer',
                opacity: signingOut ? 0.7 : 1,
              }}
            >
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        )}

        {/* ── Billing tab (Settings v3 — absorbed the old Manage tab) ── */}
        {activeTab === 'billing' && (
          <div className="flex flex-col gap-4">
            {/* KINEO-ANUAL-2o-MES-2026-10-08 — só assinante pago monta a peça (ela ainda pergunta ao servidor). */}
            {tier !== 'free' && <Month2AnnualOffer variant="card" surface="account_billing" />}
            <div
              className="acc-card rounded-2xl p-6"
              style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
            >
              <h2 className="font-bold mb-4" style={{ color: 'var(--muted2)', textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '0.63rem' }}>
                Plan
              </h2>
              <div className="flex flex-col gap-1 mb-5">
                <ReadOnlyRow label="Current plan" value={planLabel.replace(/^[^ ]+ /, '')} />
                {tier === 'free' && trialActive ? (
                  <>
                    {/* O saldo do trial nao e "included: 0" nem "purchased": foi
                        CONCEDIDO e expira. E o unico numero desta tela que o
                        usuario consegue conferir contra o badge do topo — os
                        dois vem do mesmo /api/credits e nao podem divergir. */}
                    <ReadOnlyRow label="Trial credits" value={credits === null ? '—' : String(credits)} />
                    <ReadOnlyRow label="Trial ends" value={formatDate(trialEndsAt)} />
                    {/* "except Studio" nao e detalhe: Kling/Veo/Hollywood NUNCA
                        entram no trial (invariante 2 de getEffectiveEntitlement)
                        e prometer o contrario aqui seria o caso Kling — a tela
                        destravando o que o servidor recusa com 402. */}
                    <ReadOnlyRow label="Trial includes" value={`Credits ${TRIAL_FIRST_FILM_PHRASE} · watermarked exports`} /* KINEO-VERDADE-TRIAL-2026-10-05 */ />
                    <ReadOnlyRow label="After the trial" value={ft(OFFER, '3 watermarked Fast videos / 24h', OFFER.copy.residual)} />
                  </>
                ) : tier === 'free' ? (
                  <>
                    <ReadOnlyRow label="Included credits" value="0" />
                    {(credits ?? 0) > 0 && <ReadOnlyRow label="Purchased credits" value={String(credits)} />}
                    {hasPaid ? (
                      <ReadOnlyRow label="Legacy paid access" value={`Clean Fast videos · ${creditCostFor('fast', true)} credits each`} />
                    ) : (
                      <ReadOnlyRow label="Never-paid allowance" value={ft(OFFER, '3 watermarked Fast videos / 24h', OFFER.copy.residual)} />
                    )}
                  </>
                ) : (
                  <ReadOnlyRow label="Video credits" value={credits === null ? '—' : String(credits)} />
                )}
                {/* KINEO-AVATAR-PACKS-RETIRED-2026-07-06 — "Avatar credits" row removed. */}
                <ReadOnlyRow label="Member since" value={formatDate(createdAt)} />
              </div>
              {tier !== 'free' ? (
                <>
                  {/* KINEO-TROCA-DE-PLANO-2026-09-09 — trocar de plano é no /pricing
                      (rota /api/stripe/change-plan), sem cancelar; o portal da
                      Stripe cuida de cartão, faturas e cancelamento.
                      KINEO-TROCA-BUSINESS-2026-10-10 — o Business também troca por lá. */}
                  <a
                    href="/pricing#plans"
                    className="acc-row-btn block w-full rounded-xl py-3 text-sm font-bold text-center mb-2"
                    style={{ background: 'rgba(41,151,255,.10)', border: '1px solid rgba(41,151,255,.35)', color: '#7cc0ff', textDecoration: 'none' }}
                    data-testid="account-change-plan"
                  >
                    Change plan — Starter, Creator, Studio or Business, without cancelling
                  </a>
                  {/* Stripe customer portal — change card, see invoices,
                      upgrade/downgrade or cancel. The real control center. */}
                  <button
                    onClick={handlePortal}
                    disabled={portalLoading}
                    className="acc-row-btn w-full rounded-xl py-3 text-sm font-bold"
                    style={{
                      background: 'rgba(255,255,255,.05)',
                      border: '1px solid rgba(255,255,255,.1)',
                      color: 'var(--text2)',
                      cursor: portalLoading ? 'not-allowed' : 'pointer',
                      opacity: portalLoading ? 0.7 : 1,
                    }}
                  >
                    {portalLoading ? 'Opening…' : 'Manage billing — payment method, invoices'}
                  </button>
                  {portalError && (
                    <p className="text-xs mt-2" style={{ color: '#f87171' }} role="alert">{portalError}</p>
                  )}
                  {/* KINEO-SALVA-CANCELAMENTO-3110 — cancelar tem botão próprio, visível, que passa pela tela "Before
                      you go" (motivo + 1 oferta) e termina no portal da Stripe já na tela de cancelar. */}
                  <button
                    type="button"
                    onClick={() => setCancelSaveOpen(true)}
                    className="block w-full text-center text-xs font-semibold mt-3 underline"
                    style={{ color: 'var(--muted2)', background: 'none', border: 0, cursor: 'pointer' }}
                    data-testid="account-cancel-subscription"
                  >
                    Cancel subscription
                  </button>
                  {cancelSaveOpen && <CancelSaveFlow onClose={() => setCancelSaveOpen(false)} />}
                </>
              ) : searchParams.get('checkout') === 'verify' ? (
                <div className="flex flex-col gap-3">
                  <p role="status" className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
                    {t('Before paying again, check for a subscription confirmation email. Your plan may take a few minutes to appear.')}
                  </p>
                  <button type="button" className="acc-row-btn w-full rounded-xl py-3 text-sm font-bold"
                    style={{ color: 'var(--text)', border: '1px solid var(--border)' }}
                    onClick={() => router.refresh()}>
                    {t('Refresh plan details')}
                  </button>
                  <Link href="/support" className="text-center underline text-sm py-2">{t('Contact Kineo support')}</Link>
                </div>
              ) : (
                <Link
                  href="/pricing"
                  className="block w-full text-center rounded-xl py-3 text-sm font-black"
                  style={{
                    background: '#2997ff',
                    color: '#FFFFFF',
                    textDecoration: 'none',
                    transition: 'all 0.18s ease',
                  }}
                >
                  {/* KINEO-PRICING-V6-2026-08-19 — era "$9.90/mo" literal. */}
                  Upgrade — plans from {formatCheckoutMoney('usd', TIER_PRICES.starter.usd)}/mo →
                </Link>
              )}
            </div>

            {/* KINEO-AVATAR-PACKS-RETIRED-2026-07-06 — the "Add-ons" card (avatar
                credit balance + "Buy avatar credits — from $X/video" link to
                /avatar) was removed. Avatar packs sold the now-unspendable
                avatar_credits; avatar videos use 120 universal video_credits. */}

            <div
              className="rounded-2xl p-5"
              style={{ background: 'rgba(239,68,68,.04)', border: '1px dashed rgba(239,68,68,.2)' }}
            >
              <h2 className="font-bold mb-2" style={{ color: '#fca5a5', textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '0.63rem' }}>
                Danger zone
              </h2>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                To delete your account and all data, email{' '}
                <a href="mailto:support@usekineo.com" style={{ color: '#fca5a5' }}>support@usekineo.com</a>
                {' '}— we process deletions within 48h.
              </p>
            </div>
          </div>
        )}

        {/* ── Usage tab ── */}
        {activeTab === 'usage' && (
          <div className="flex flex-col gap-4">
            <div
              className="acc-card rounded-2xl p-6"
              style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
            >
              <h2 className="font-bold mb-5" style={{ color: 'var(--muted2)', textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '0.63rem' }}>
                {tier !== 'free' ? 'Credits' : trialActive ? 'Trial credits' : 'Free videos'}
              </h2>

              {tier === 'free' ? (
                <div
                  className="rounded-2xl p-5"
                  style={{ background: 'rgba(41,151,255,.06)', border: '1px solid rgba(41,151,255,.2)' }}
                >
                  <div className="text-xs font-black mb-2" style={{ color: '#2997ff', letterSpacing: '.08em', textTransform: 'uppercase' }}>
                    No card needed for the free tier
                  </div>
                  <h3 className="text-lg font-black mb-2" style={{ color: 'var(--text)' }}>
                    {trialActive
                      ? 'Your Creator trial is running'
                      : hasPaid ? 'Your purchased credits stay available' : ft(OFFER, 'Up to 3 Fast videos every 24 hours', OFFER.copy.residual)}
                  </h3>
                  <p className="text-sm mb-3" style={{ color: 'var(--muted)', lineHeight: 1.6 }}>
                    {trialActive
                      ? `Trial credits are ${TRIAL_FIRST_FILM_PHRASE}. Trial films carry a watermark — any paid plan unlocks the clean, watermark-free MP4. When the trial ends, unspent trial credits are removed and free access is ${OFFER.copy.residual}.`
                      : hasPaid
                        ? `Your legacy pack keeps clean Fast exports available at ${creditCostFor('fast', true)} credits each. Upgrade to a monthly plan when you want a recurring balance.`
                        : 'Never-paid free accounts can create, watch, download and share each Fast video with a watermark. The allowance grants no credits and does not include premium AI Generated video.'}
                  </p>
                  {/* "Purchased" e falso para o saldo do trial — ele foi
                      concedido, e a linha de cima ja mostra o numero. */}
                  {!trialActive && (credits ?? 0) > 0 && (
                    <p className="text-xs mb-3" style={{ color: 'var(--muted2)' }}>
                      Purchased credit balance: <strong style={{ color: 'var(--text)' }}>{credits}</strong>
                    </p>
                  )}
                  <Link
                    href="/pricing"
                    className="inline-flex rounded-xl px-4 py-2.5 text-sm font-black"
                    style={{ background: '#2997ff', color: '#fff', textDecoration: 'none' }}
                  >
                    {/* KINEO-TETO-2026-08-20 — INVERTIDO. Antes o trial
                        exportava limpo e vender "desbloqueie o export limpo"
                        para ele era mentira. Agora o trial sai COM marca
                        d'água, então essa é exatamente a oferta certa para
                        quem está em trial — é o paywall do modelo novo. */}
                    {hasPaid ? 'See monthly plans →' : 'Unlock clean, watermark-free MP4s →'}
                  </Link>
                </div>
              ) : (
                <>
              {/* Credit ring + stats */}
              <dl className="account-credit-metrics">
                <div>
                  <dt>Available balance</dt>
                  <dd aria-live="polite">{credits === null ? (creditsFailed ? 'Unavailable' : 'Loading…') : credits.toLocaleString('en-US')}</dd>
                </div>
                <div>
                  <dt>Monthly allowance</dt>
                  <dd>{planLimit.toLocaleString('en-US')}</dd>
                </div>
              </dl>

              <ul style={{ fontSize: '0.77rem', color: 'var(--muted2)', listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {/* KINEO-PRICING-V6-2026-08-19 — 25/150/200 eram literais da V3.
                    Derivados de TIER_CREDITS: esta lista fica ao lado do medidor
                    de uso e contradizê-lo faz a tela parecer quebrada. */}
                {/* K17 — a mesma fonte de sempre (TIER_CREDITS), a ordem
                    invertida: o filme terminado primeiro, o credito como
                    detalhe. Quem le "60 credits / month" ao lado de um medidor
                    de creditos nao sabe o que isso PRODUZ; "3 AI films / month
                    · 60 credits" responde a pergunta que a pessoa tem. */}
                <li>🟢 Starter = <strong style={{ color: 'var(--text)' }}>{planCapacityLine('starter')}</strong></li>
                <li>🔵 Creator = <strong style={{ color: 'var(--text)' }}>{planCapacityLine('basic')}</strong></li>
                <li><KineoBolt /> Studio = <strong style={{ color: 'var(--text)' }}>{planCapacityLine('pro')}</strong></li>
              </ul>

              <p className="text-xs mt-4" style={{ color: 'var(--muted)' }}>
                Credits are charged only when a video is successfully generated.
              </p>
                </>
              )}
            </div>

          </div>
        )}
      </div>
    </div>
  )
}

function ReadOnlyRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="flex items-center justify-between py-3 gap-4"
      style={{ borderTop: '1px solid rgba(255,255,255,.06)' }}
    >
      <span style={{ fontSize: '0.77rem', color: 'var(--muted)', flexShrink: 0 }}>{label}</span>
      <span
        style={{
          fontSize: '0.77rem',
          fontWeight: 600,
          color: 'var(--text2)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          textAlign: 'right',
        }}
      >
        {value}
      </span>
    </div>
  )
}
