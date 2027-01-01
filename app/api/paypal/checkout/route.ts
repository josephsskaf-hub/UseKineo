// PAYPAL-2026-07-06 — GET redirect entry point, mirrors /api/stripe/checkout
// UX (no fetch/gesture breakage: plain 302 to PayPal approval page).
//   /api/paypal/checkout?pack=starter            → one-time $4.90 order
//   /api/paypal/checkout?tier=basic&billing=...  → subscription (monthly|annual)
// USD only — PayPal shows the buyer their own currency conversion.

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { FILM_PASS_LIVE } from '@/lib/offers/avulsoUnico3110' // KINEO-PRECO-MERCADO-0411
import {
  paypalAdminClient,
  paypalFetch,
  ensurePlan,
  PAYPAL_PACK,
  paypalCustomId, // KINEO-CREDITO-POR-SEGUNDO-2612
} from '@/lib/paypal'
import { regraNoCaixaDaConta } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { CONTA_SEM_LEITURA, CREDITOS_DE_HOJE_PRIMEIRO } from '@/lib/growth/checkoutConta2612' // KINEO-CREDITO-POR-SEGUNDO-2612
import { APPLE_ALREADY_SUBSCRIBED, hasLiveAppleSubscription } from '@/lib/payments/apple/viva' // KINEO-COMPRA-APPLE-2312
import {
  paypalCheckoutLoginPath,
  resolvePaypalCheckoutIntent,
} from '@/lib/paypalCheckoutIntent'

export const dynamic = 'force-dynamic'

export const fetchCache = 'force-no-store'

function appUrl() {
  return 'https://www.usekineo.com'
}

function redirectError(msg: string) {
  return NextResponse.redirect(`${appUrl()}/pricing?checkout_error=${encodeURIComponent(msg)}`)
}

export async function GET(req: NextRequest) {
  if (!process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET) {
    return redirectError('PayPal is not configured yet. Please use card checkout.')
  }

  const screen = req.nextUrl.searchParams.has('screen')
  if (screen && (req.headers.get('next-router-prefetch') || /prefetch|prerender/i.test(req.headers.get('sec-purpose') ?? req.headers.get('purpose') ?? ''))) return new NextResponse(null, { status: 204 })
  const intent = resolvePaypalCheckoutIntent(req.nextUrl.searchParams)
  if (!intent) return redirectError('Invalid plan.')
  if (intent.kind === 'pack' && !FILM_PASS_LIVE) return NextResponse.redirect(`${appUrl()}/pricing?from=no_one_time`) // KINEO-PRECO-MERCADO-0411 — link velho cai nos planos, nunca numa cobrança

  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    // KINEO-PAYPAL-RECOVERY-AUTH-2026-08-28 — recovery is sent to an existing
    // account. The old signup → pricing fallback dropped the selected plan and
    // forced the buyer to find checkout again. Resume the exact allow-listed
    // PayPal intent through the proven login/OAuth handoff. `resumed=1` keeps a
    // stale cookie from bouncing login ↔ checkout forever.
    if (intent.resumed) {
      return redirectError('We could not confirm your sign-in. Please sign in and try again.')
    }
    return NextResponse.redirect(`${appUrl()}${paypalCheckoutLoginPath(intent)}`)
  }

  // KINEO-COMPRA-APPLE-2312 — quem já assina pela Apple não abre uma segunda assinatura; o pacote avulso segue livre.
  if (intent.kind !== 'pack' && (await hasLiveAppleSubscription(user.id))) return redirectError(APPLE_ALREADY_SUBSCRIBED)
  // KINEO-CREDITO-POR-SEGUNDO-2612 — quem já assina compra pela regra da conta, que é a que a tela mostrou; os outros, por `cr`, a conta que a página mostrou. Sem essa prova, ou sem ler
  // a conta, nada é cobrado. O pacote avulso não muda com a conta.
  const regraDoCredito = intent.kind === 'pack' ? 'filme' : await regraNoCaixaDaConta(supabase, user.id, Date.now(), req.nextUrl.searchParams.get('cr'))
  if (!regraDoCredito || regraDoCredito === 'sem_ler') return redirectError(regraDoCredito ? CONTA_SEM_LEITURA : CREDITOS_DE_HOJE_PRIMEIRO)

  try {
    // ── One-time Starter Pack ────────────────────────────────────────────────
    if (intent.kind === 'pack') {
      const order = await paypalFetch('/v2/checkout/orders', {
        method: 'POST',
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [
            {
              custom_id: user.id,
              description: PAYPAL_PACK.name,
              amount: { currency_code: 'USD', value: PAYPAL_PACK.usd },
            },
          ],
          application_context: {
            brand_name: 'Kineo',
            shipping_preference: 'NO_SHIPPING',
            user_action: 'PAY_NOW',
            return_url: `${appUrl()}/api/paypal/return?flow=pack`,
            cancel_url: `${appUrl()}/checkout/cancelled`,
          },
        }),
      })
      const links = (order?.links ?? []) as Array<{ rel: string; href: string }>
      const approve = links.find((l) => l.rel === 'approve')?.href
      if (!approve) throw new Error('no approve link on order')
      return NextResponse.redirect(approve)
    }

    // ── Subscription ─────────────────────────────────────────────────────────
    const { tier, billing } = intent

    const admin = paypalAdminClient()
    const api = screen ? await import('@/lib/payments/paypalScreen0101') : null
    const terms = api ? await api.screenTerms(req, admin, user, tier, billing, regraDoCredito) : null
    if (screen && !terms) return redirectError('We could not confirm this PayPal price. Review your plan or pay by card.')
    const planId = await ensurePlan(admin, tier, billing, terms ?? undefined)
    if (terms && api) await api.checkPlan(planId, terms)
    const customId = paypalCustomId(user.id, regraDoCredito) + (terms ? '|0101' : '')
    const cancel = '/pricing?paypal=cancelled&billing=' + billing + (terms?.film ? '&film_complete=' + terms.film.film_complete_id : '')

    const sub = await paypalFetch('/v1/billing/subscriptions', {
      method: 'POST',
      body: JSON.stringify({
        plan_id: planId,
        custom_id: customId, // KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito nasce quando o caixa abre e viaja na assinatura, como na Stripe
        subscriber: user.email ? { email_address: user.email } : undefined,
        application_context: {
          brand_name: 'Kineo',
          shipping_preference: 'NO_SHIPPING',
          user_action: 'SUBSCRIBE_NOW',
          return_url: `${appUrl()}/api/paypal/return?flow=sub&tier=${tier}&billing=${billing}${terms ? '&screen=0101' : ''}`,
          cancel_url: terms ? appUrl() + cancel : `${appUrl()}/checkout/cancelled`,
        },
      }),
    })
    const links = (sub?.links ?? []) as Array<{ rel: string; href: string }>
    const approve = links.find((l) => l.rel === 'approve')?.href
    if (!approve) throw new Error('no approve link on subscription')
    if (terms && api) {
      if (typeof sub?.id !== 'string' || !sub.id) throw new Error('missing subscription')
      const { paymentEventId } = await import('@/lib/payments/alternative')
      const { error } = await admin.from('events').insert({
        id: paymentEventId('paypal', 'terms:' + sub.id), name: 'paypal_subscription_terms', path: '/api/paypal/checkout',
        user_id: user.id, metadata: { ...terms, planId, customId, subscription: sub.id },
      })
      if (error) throw new Error('missing terms')
      await api.paypalMetric(req, admin, 'paypal_checkout_started', terms)
    }
    const response = NextResponse.redirect(approve)
    if (terms) response.cookies.set('kineo_pp_0101', '1', { path: '/', secure: true, sameSite: 'lax', maxAge: 3600 })
    return response
  } catch {
    console.error('[paypal/checkout] failed')
    return redirectError('PayPal checkout failed. Please try card checkout or contact support.')
  }
}

// Kept for parity with the Stripe route pattern (POST from modals).
export async function POST(req: NextRequest) {
  return GET(req)
}

// PayPal quote for the pricing page display: USD $${PAYPAL_TIER_USD.starter.monthly} etc.
