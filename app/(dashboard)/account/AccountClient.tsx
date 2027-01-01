'use client'

import { PayPalRefundTerms } from '@/components/billing/PayPalButton0101'
import '@/components/conta/conta.css'
import QualityRefundNotice2712 from '@/components/billing/QualityRefundNotice2712'
import { InterfaceLanguageSelect, useInterfaceLanguage } from '@/components/InterfaceLanguage'
import LinhaInstalar from '@/components/conta/LinhaInstalar'
import GanheNaConta from '@/components/conta/GanheNaConta'
import { useContaCopy } from '@/components/conta/useContaCopy'
import { ACCOUNT_PAGE_LINKS, accountInitial, accountPlanName } from '@/lib/ui/accountMenu'

import { Suspense, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { sairDaConta } from '@/lib/auth/sairDaContaCliente' // KINEO-SAIR-DA-CONTA-1510
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useFreeTierOffer } from '@/components/FreeTierOfferProvider'
import { swapFreeTierCopy as ft, TRIAL_FIRST_FILM_PHRASE } from '@/lib/freeTierOffer'
// KINEO-PRICING-V6-2026-08-19 — preço e grant desta tela saem da MESMA tabela
// que a rota da Stripe cobra. Ver planLimitFor logo abaixo.
import { monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'
import { usePrimeiroMes } from '@/components/pricing/usePrimeiroMes'
import { TIER_CREDITS, TIER_PRICES, formatCheckoutMoney } from '@/lib/checkoutPricing'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { useRegraDaCompra, useRegraDaConta } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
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
  ownerId?: string
  email: string
  isPro: boolean
  generationsUsed: number
  paypalSubscription?: boolean
  paypalOff?: boolean
  stripeSubscription?: boolean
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
// Every control DOES something. 23/12: quatro seções com o desenho escuro da home. Account (nome, língua, biblioteca, sair),
// Plans and billing, Usage e Refer and earn (convite, afiliados e presentes, que eram linhas soltas do menu).
// The old "Members" tab (a coming-soon placeholder) is gone; old deep links
// ?tab=members / ?tab=manage resolve to Billing for back-compat.
type TabKey = 'profile' | 'billing' | 'usage' | 'earn'

const TABS: { key: TabKey; label: string }[] = [
  { key: 'profile', label: 'Account' },
  { key: 'billing', label: 'Plans and billing' },
  { key: 'usage', label: 'Usage' },
  { key: 'earn', label: 'Refer and earn' },
]

function isTabKey(v: string | null | undefined): v is TabKey {
  return v === 'profile' || v === 'billing' || v === 'usage' || v === 'earn'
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
const planLimitFor = (tier: 'free' | 'starter' | 'basic' | 'pro', regra: RegraDoCredito) => (tier === 'free' ? 0 : creditosDoPlano(tier, regra))
// K17 — "3 AI films / month · 60 credits". Um so lugar para as tres linhas,
// derivado de TIER_CREDITS pela mesma regua de custo que o caixa usa. Se o
// motor de IA mais barato mudar de preco, esta linha muda sozinha.
// 'cinematic_ai' e o motor de IA mais barato do produto — a mesma escolha que
// o modal de upgrade do Studio ja fazia para dizer quantos filmes cabem.
function planCapacityLine(tier: 'starter' | 'basic' | 'pro', regra: RegraDoCredito): string {
  const credits = creditosDoPlano(tier, regra)
  const films = videosPerMonth(tier, 'cinematic_ai', regra)
  return films > 0
    ? formatPlanFilmCapacity(films, 'AI film', credits)
    : `${credits} credits / month`
}
export default function AccountClient(props: AccountClientProps) {
  return (
    <Suspense fallback={null}>
      <AccountInner key={props.ownerId} {...props} />
    </Suspense>
  )
}

function AccountInner({ paypalSubscription, paypalOff, stripeSubscription, ownerId, email, isPro, hasPaid, hasStripeCustomer, createdAt, planTier, trialActive = false, trialEndsAt = null }: AccountClientProps) {
  // [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier via contexto (client).
  const OFFER = useFreeTierOffer()
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  const rawTab = searchParams.get('tab')
  const c = useContaCopy()
  const primeiroMes = usePrimeiroMes()
  const language = useInterfaceLanguage()
  const formatDate = (iso: string | null) => iso ? new Date(iso).toLocaleDateString(language, { year: 'numeric', month: 'long', day: 'numeric' }) : '—'
  // Legacy aliases — 'members' and 'manage' were folded into Billing.
  const normalizedTab = rawTab === 'members' || rawTab === 'manage' ? 'billing' : rawTab
  const activeTab: TabKey = isTabKey(normalizedTab) ? normalizedTab : 'profile'

  const tier: 'free' | 'starter' | 'basic' | 'pro' = planTier ?? (isPro ? 'pro' : 'free')
  // O plano cru de /api/credits, o mesmo do menu: a leitura do servidor acha Business dentro de Studio.
  const [rawPlan, setRawPlan] = useState<string | null>(null)
  const planLabel = accountPlanName(rawPlan) ?? accountPlanName(tier) ?? 'Free'
  const regraDaConta = useRegraDaConta(), regraDaCompra = useRegraDaCompra() // KINEO-CREDITO-POR-SEGUNDO-2612 — o plano que ela tem é pela regra dela; a lista de planos, pela da compra
  const planLimit = rawPlan === 'business' ? TIER_CREDITS.business : planLimitFor(tier, regraDaConta)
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
  const [paypalCancel, setPayPalCancel] = useState<'idle' | 'busy' | 'error' | 'done'>('idle')
  async function cancelPayPal() {
    if (!window.confirm('Stop PayPal renewal? You keep access through the paid period. This does not request a refund.')) return
    setPayPalCancel('busy')
    try {
      const result = await fetch('/api/paypal/cancel', { method: 'POST', headers: { 'X-Kineo-Action': 'cancel-paypal' } })
      if (!result.ok || !(await result.json()).ok) throw new Error()
      setPayPalCancel('done')
      router.refresh()
    } catch { setPayPalCancel('error') }
  }
  const [cancelSaveOpen, setCancelSaveOpen] = useState(false) // KINEO-SALVA-CANCELAMENTO-3110
  // Settings v3 — editable display name (saved to supabase user_metadata).
  const nameRevision = useRef(0)
  const [savingName, setSavingName] = useState(false)
  const [nameSaved, setNameSaved] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)

  async function handleSaveName() {
    if (savingName) return
    const revision = ++nameRevision.current
    setSavingName(true)
    setNameSaved(false)
    setNameError(null)
    try {
      const { error } = await supabase.auth.updateUser({ data: { full_name: fullName.trim() } })
      if (nameRevision.current !== revision) return
      if (error) {
        setNameError('Could not save. Please try again.')
      } else {
        setNameSaved(true)
        setTimeout(() => { if (nameRevision.current === revision) setNameSaved(false) }, 2500)
      }
    } catch {
      if (nameRevision.current === revision) setNameError('Could not save. Please try again.')
    } finally {
      setSavingName(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    supabase.auth.getUser().then(({ data }) => {
      if (cancelled || !data.user || nameRevision.current !== 0) return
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
        if (typeof data.plan === 'string') setRawPlan(data.plan)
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

  const nome = fullName || email.split('@')[0]
  const saldo = credits === null ? (creditsFailed ? c('Unavailable') : '…') : credits.toLocaleString(language)

  return (
    <div className={siteNovoActive ? 'account-workspace edition-palette edition-account' : 'account-workspace'}>
      {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + ACCOUNT_EDITION_CSS }} />}

      <header className="account-heading">
        <span className="account-inicial" data-clarity-mask="true" aria-hidden="true">{accountInitial(nome || 'U')}</span>
        <div>
          <h1 data-clarity-mask="true"><bdi>{nome}</bdi></h1>
          <p><span data-clarity-mask="true">{email}</span></p>
        </div>
        <strong className="account-plano">{planLabel}</strong>
      </header>

      <nav className="account-tabs" aria-label={c('Account')}>
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={`/account?tab=${tab.key}`}
            scroll={false}
            className="account-tab"
            aria-current={tab.key === activeTab ? 'page' : undefined}
          >
            {c(tab.label)}
          </Link>
        ))}
      </nav>

      <div className="account-section">
        {/* ── Account ── */}
        {activeTab === 'profile' && (
          <>
            <section className="account-bloco">
              <h2>{c('Your details')}</h2>
              <form className="account-nome" onSubmit={(e) => { e.preventDefault(); void handleSaveName() }}>
                <label htmlFor="account-name">{c('Display name')}</label>
                <div>
                  <input
                    id="account-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      nameRevision.current++
                      setFullName(e.target.value)
                      setNameSaved(false)
                      setNameError(null)
                    }}
                    placeholder={c('Your name')}
                    maxLength={80}
                    autoComplete="name"
                    data-clarity-mask="true"
                  />
                  <button type="submit" className="account-botao" disabled={savingName}>
                    {c(savingName ? 'Saving…' : nameSaved ? 'Saved' : 'Save')}
                  </button>
                </div>
                {nameError && <p className="account-erro" role="alert">{c(nameError)}</p>}
              </form>
              <dl className="account-linhas">
                <Linha nome={c('Email')} valor={email} privado />
                <Linha nome={c('Member since')} valor={formatDate(createdAt)} />
              </dl>
            </section>

            <section className="account-bloco">
              <h2>{c('Preferences')}</h2>
              <label className="account-linha">
                <span>{c('Language')}</span>
                <InterfaceLanguageSelect />
              </label>
              <Link className="account-linha" href={ACCOUNT_PAGE_LINKS.library.href}>
                <span>{c('Your films')}</span><b>{c(ACCOUNT_PAGE_LINKS.library.label)}</b>
              </Link>
              <LinhaInstalar className="account-linha" />
            </section>

            <section className="account-bloco">
              <h2>{c('Session and data')}</h2>
              <button type="button" className="account-botao" onClick={handleSignOut} disabled={signingOut} aria-busy={signingOut}>
                {c(signingOut ? 'Signing out…' : 'Sign out')}
              </button>
              <p className="account-nota">
                {c('To delete your account and all your data, write to')}{' '}
                <a href="mailto:support@usekineo.com">support@usekineo.com</a>.{' '}
                {c('We process deletions within 48 hours.')}
              </p>
            </section>
          </>
        )}

        {/* ── Plans and billing (Settings v3 — absorbed the old Manage tab) ── */}
        {activeTab === 'billing' && (
          <>
            {/* KINEO-ANUAL-2o-MES-2026-10-08 — só assinante pago monta a peça (ela ainda pergunta ao servidor). */}
            {tier !== 'free' && <Month2AnnualOffer variant="card" surface="account_billing" />}
            <section className="account-bloco">
              <h2>{c('Your plan')}</h2>
              <p className="account-grande">{planLabel}</p>
              <dl className="account-linhas">
                {tier === 'free' && trialActive ? (
                  <>
                    {/* O saldo do trial nao e "included: 0" nem "purchased": foi
                        CONCEDIDO e expira. E o unico numero desta tela que o
                        usuario consegue conferir contra o badge do topo — os
                        dois vem do mesmo /api/credits e nao podem divergir. */}
                    <Linha nome={c('Trial credits')} valor={saldo} />
                    <Linha nome={c('Trial ends')} valor={formatDate(trialEndsAt)} />
                    {/* "except Studio" nao e detalhe: Kling/Veo/Hollywood NUNCA
                        entram no trial (invariante 2 de getEffectiveEntitlement)
                        e prometer o contrario aqui seria o caso Kling — a tela
                        destravando o que o servidor recusa com 402. */}
                    <Linha nome={c('Trial includes')} valor={`${c(`Credits ${TRIAL_FIRST_FILM_PHRASE}`)} · ${c('watermarked exports')}`} /* KINEO-VERDADE-TRIAL-2026-10-05 */ />
                    <Linha nome={c('After the trial')} valor={c(ft(OFFER, '3 watermarked Fast videos / 24h', OFFER.copy.residual))} data-legacy-block={OFFER.reverseTrial ? undefined : "conta"} />
                  </>
                ) : tier === 'free' ? (
                  <>
                    <Linha nome={c('Included credits')} valor="0" />
                    {(credits ?? 0) > 0 && <Linha nome={c('Your credits')} valor={saldo} />}
                    {hasPaid ? (
                      <Linha nome={c('Earlier purchase')} valor={c('Clean Fast videos · {n} credits each', { n: creditCostFor('fast', true) })} />
                    ) : (
                      <Linha nome={c('Free access')} valor={c(ft(OFFER, '3 watermarked Fast videos / 24h', OFFER.copy.residual))} data-legacy-block={OFFER.reverseTrial ? undefined : "conta"} />
                    )}
                  </>
                ) : (
                  <Linha nome={c('Your credits')} valor={saldo} />
                )}
                {/* KINEO-AVATAR-PACKS-RETIRED-2026-07-06 — "Avatar credits" row removed. */}
              </dl>
              {ownerId && credits !== null && !creditsFailed && <QualityRefundNotice2712 ownerId={ownerId} balance />}
              {/* Plano de cortesia, sem cobrança: não há cartão, fatura nem assinatura para cancelar. */}
              {(paypalOff || paypalCancel === 'done') && <p role="status">PayPal renewal is off. You keep access through the paid period.</p>}
              {paypalSubscription && paypalCancel !== 'done' && <p>PayPal renews monthly until you cancel.</p>}
              {(paypalSubscription || paypalOff) && <PayPalRefundTerms />}
              {paypalSubscription && <div className="account-acoes">
                <button type="button" className="account-link" data-testid="account-cancel-paypal" disabled={paypalCancel === 'busy' || paypalCancel === 'done'} onClick={cancelPayPal}>
                  Cancel PayPal subscription
                </button>
                {paypalCancel === 'error' && <p role="alert">We could not confirm cancellation. Check PayPal or contact support.</p>}
              </div>}
              {stripeSubscription === false ? null : tier !== 'free' && !hasPaid && !hasStripeCustomer ? (
                <div className="account-acoes">
                  <a href="/pricing#plans" className="account-botao" data-testid="account-courtesy-plans">{c('See monthly plans')}</a>
                </div>
              ) : tier !== 'free' || stripeSubscription ? (
                <div className="account-acoes">
                  {/* KINEO-TROCA-DE-PLANO-2026-09-09 — trocar de plano é no /pricing
                      (rota /api/stripe/change-plan), sem cancelar; o portal da
                      Stripe cuida de cartão, faturas e cancelamento.
                      KINEO-TROCA-BUSINESS-2026-10-10 — o Business também troca por lá. */}
                  <a href="/pricing#plans" className="account-botao" data-forte="true" data-testid="account-change-plan">
                    {c('Change plan, without cancelling')}
                  </a>
                  {/* Stripe customer portal — change card, see invoices,
                      upgrade/downgrade or cancel. The real control center. */}
                  <button type="button" onClick={handlePortal} disabled={portalLoading} aria-busy={portalLoading} className="account-botao">
                    {c(portalLoading ? 'Opening…' : 'Manage billing — payment method, invoices')}
                  </button>
                  {portalError && <p className="account-erro" role="alert">{c(portalError)}</p>}
                  {/* KINEO-SALVA-CANCELAMENTO-3110 — cancelar tem botão próprio, visível, que passa pela tela "Before
                      you go" (motivo + 1 oferta) e termina no portal da Stripe já na tela de cancelar. */}
                  <button type="button" onClick={() => setCancelSaveOpen(true)} className="account-link" data-testid="account-cancel-subscription">
                    {c('Cancel subscription')}{paypalSubscription && ' (card)'}
                  </button>
                  {cancelSaveOpen && <CancelSaveFlow onClose={() => setCancelSaveOpen(false)} />}
                </div>
              ) : searchParams.get('checkout') === 'verify' ? (
                <div className="account-acoes">
                  <p role="status" className="account-nota">
                    {c('Before paying again, check for a subscription confirmation email. Your plan may take a few minutes to appear.')}
                  </p>
                  <button type="button" className="account-botao" onClick={() => router.refresh()}>
                    {c('Refresh plan details')}
                  </button>
                  <Link href="/support" className="account-link">{c('Contact Kineo support')}</Link>
                </div>
              ) : (
                <div className="account-acoes">
                  <Link href="/pricing" className="account-botao" data-forte="true">
                    {/* KINEO-PRICING-V6-2026-08-19 — era "$9.90/mo" literal. */}
                    {primeiroMes
                      ? c('Upgrade, from {price} the first month', { price: formatCheckoutMoney('usd', monthlyFirstMonthMinor(TIER_PRICES.starter.usd, primeiroMes)) })
                      : c('Upgrade, from {price} a month', { price: formatCheckoutMoney('usd', TIER_PRICES.starter.usd) })}
                  </Link>
                </div>
              )}
            </section>
          </>
        )}

        {/* ── Usage ── */}
        {activeTab === 'usage' && (
          <section className="account-bloco">
            <h2>{c(tier !== 'free' ? 'Credits' : trialActive ? 'Trial credits' : 'Free videos')}</h2>
            {ownerId && credits !== null && !creditsFailed && <QualityRefundNotice2712 ownerId={ownerId} balance />}
            {tier === 'free' ? (
              <>
                <p className="account-grande" data-frase="true">
                  {trialActive
                    ? c('Your free trial is running')
                    : hasPaid ? c('Your purchased credits stay available') : c(ft(OFFER, 'Up to 3 Fast videos every 24 hours', OFFER.copy.residual))}
                </p>
                <p className="account-texto">
                  {trialActive
                    ? `${c(`Credits ${TRIAL_FIRST_FILM_PHRASE}`)}. ${c('Trial films carry a watermark. Any paid plan unlocks the clean, watermark-free MP4.')} ${c('When the trial ends, unspent trial credits are removed.')} ${c('After the trial')}: ${c(OFFER.copy.residual)}.`
                    : hasPaid
                      ? c('Your earlier purchase keeps clean Fast exports available at {n} credits each. Upgrade to a monthly plan when you want a recurring balance.', { n: creditCostFor('fast', true) })
                      : c('Free accounts can create, watch, download and share each Fast video with a watermark. This does not add credits and does not include premium AI video.')}
                </p>
                {/* "Purchased" e falso para o saldo do trial — ele foi
                    concedido, e a linha de cima ja mostra o numero. */}
                {(credits ?? 0) > 0 && (
                  <dl className="account-linhas"><Linha nome={c(trialActive ? 'Trial credits' : 'Your credits')} valor={saldo} /></dl>
                )}
                <div className="account-acoes">
                  <Link href="/pricing" className="account-botao" data-forte="true">
                    {/* KINEO-TETO-2026-08-20 — INVERTIDO. Antes o trial
                        exportava limpo e vender "desbloqueie o export limpo"
                        para ele era mentira. Agora o trial sai COM marca
                        d'água, então essa é exatamente a oferta certa para
                        quem está em trial — é o paywall do modelo novo. */}
                    {c(hasPaid ? 'See monthly plans' : 'Unlock clean, watermark-free MP4s')}
                  </Link>
                  <Link href={ACCOUNT_PAGE_LINKS.library.href} className="account-link">{c('See your films')}</Link>
                </div>
              </>
            ) : (
              <>
                <dl className="account-credit-metrics">
                  <div>
                    <dt>{c('Available balance')}</dt>
                    <dd aria-live="polite">{saldo}</dd>
                  </div>
                  <div>
                    <dt>{c('Monthly allowance')}</dt>
                    <dd>{planLimit.toLocaleString(language)}</dd>
                  </div>
                </dl>
                <p className="account-texto">{c('Credits are charged only when a video is successfully generated.')}</p>
                {/* KINEO-PRICING-V6-2026-08-19 — 25/150/200 eram literais da V3.
                    Derivados de TIER_CREDITS: esta lista fica ao lado do medidor
                    de uso e contradizê-lo faz a tela parecer quebrada. */}
                {/* K17 — a mesma fonte de sempre (TIER_CREDITS), a ordem
                    invertida: o filme terminado primeiro, o credito como
                    detalhe. */}
                <h3>{c('What each plan makes')}</h3>
                <dl className="account-linhas">
                  <Linha nome="Starter" valor={c(planCapacityLine('starter', regraDaCompra))} />
                  <Linha nome="Creator" valor={c(planCapacityLine('basic', regraDaCompra))} />
                  <Linha nome="Studio" valor={c(planCapacityLine('pro', regraDaCompra))} />
                </dl>
                <div className="account-acoes">
                  <Link href={ACCOUNT_PAGE_LINKS.library.href} className="account-botao">{c('See your films')}</Link>
                </div>
              </>
            )}
          </section>
        )}

        {/* ── Refer and earn ── */}
        {activeTab === 'earn' && <GanheNaConta />}
      </div>
    </div>
  )
}

function Linha({ nome, valor, privado = false, ...marca }: { nome: string; valor: string; privado?: boolean; "data-legacy-block"?: string }) {
  return <div className="account-linha" {...marca}>
    <dt>{nome}</dt>
    <dd data-clarity-mask={privado ? 'true' : undefined}>{valor}</dd>
  </div>
}
