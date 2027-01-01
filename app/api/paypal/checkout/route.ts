// Screen and recovery checkouts use monthly quotes.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { FILM_PASS_LIVE } from '@/lib/offers/avulsoUnico3110' // KINEO-PRECO-MERCADO-0411
import {
  paypalAdminClient,
  paypalFetch,
  ensurePlan,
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
  if ((req.headers?.get('next-router-prefetch') || /prefetch|prerender/i.test(req.headers?.get('sec-purpose') ?? req.headers?.get('purpose') ?? ''))) return new NextResponse(null, { status: 204 })
  if (req.nextUrl.searchParams.getAll('billing').some(value => value !== 'monthly')) {
    return redirectError('PayPal is available for monthly plans only. Choose a monthly plan or pay by card.')
  }
  const intent = resolvePaypalCheckoutIntent(req.nextUrl.searchParams)
  if (!intent) return redirectError('Invalid plan.')
  if (intent.kind === 'pack' && !FILM_PASS_LIVE) return NextResponse.redirect(`${appUrl()}/pricing?from=no_one_time`) // KINEO-PRECO-MERCADO-0411 — link velho cai nos planos, nunca numa cobrança

  const legacy = !screen && req.nextUrl.searchParams.get('from') !== 'card_recovery'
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
    if (intent.kind === 'pack') return NextResponse.redirect(appUrl() + '/pricing')
    const { tier, billing } = intent
    const admin = paypalAdminClient()
    const api = await import('@/lib/payments/paypalScreen0101')
    const accountRef = paypalCustomId(user.id, regraDoCredito)
    if (legacy) {
      const audience = await api.paypalAudience(req, admin, user)
      if (!audience || audience.internalUsd || audience.stripeAtCheckout) return NextResponse.redirect(appUrl() + '/pricing')
      const planId = await ensurePlan(admin, tier, billing)

      const sub = await paypalFetch('/v1/billing/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          plan_id: planId,
          custom_id: accountRef,
          subscriber: user.email ? { email_address: user.email } : undefined,
          application_context: {
            brand_name: 'Kineo',
            shipping_preference: 'NO_SHIPPING',
            user_action: 'SUBSCRIBE_NOW',
            return_url: `${appUrl()}/api/paypal/return?flow=sub&tier=${tier}&billing=${billing}`,
            cancel_url: appUrl() + '/pricing?paypal=cancelled',
          },
        }),
      })
      const links = (sub?.links ?? []) as Array<{ rel: string; href: string }>
      const approve = links.find((l) => l.rel === 'approve')?.href
      if (!approve) throw new Error('no approve link on subscription')
      return NextResponse.redirect(approve)
    }
    const terms = await api.screenTerms(req, admin, user, tier, billing, regraDoCredito)
    if (!terms) return redirectError('We could not confirm this PayPal price. Review your plan or pay by card.')
    const planId = await ensurePlan(admin, tier, billing, terms)
    await api.checkPlan(planId, terms)
    const customId = accountRef + '|0101'
    const cancel = terms.film?.origin === 'second_film'
      ? '/film-complete?cancelled=1&intent=' + terms.film.film_complete_id
      : '/pricing?paypal=cancelled&billing=' + billing + (terms.film ? '&film_complete=' + terms.film.film_complete_id : '')
    const { approval } = await import('@/lib/payments/paypalApproval0101')
    const approve = await approval(admin, user.id, { ...terms, planId, customId }, idempotencyKey =>
      paypalFetch('/v1/billing/subscriptions', {
        method: 'POST', idempotencyKey,
        body: JSON.stringify({
          plan_id: planId, custom_id: customId,
          subscriber: user.email ? { email_address: user.email } : undefined,
          application_context: {
            brand_name: 'Kineo', shipping_preference: 'NO_SHIPPING', user_action: 'SUBSCRIBE_NOW',
            return_url: appUrl() + '/api/paypal/return?flow=sub&screen=0101',
            cancel_url: appUrl() + cancel,
          },
        }),
      }))
    await api.paypalMetric(req, admin, 'paypal_checkout_started', terms)
    const response = NextResponse.redirect(approve)
    response.cookies.set('kineo_pp_0101', '1', { path: '/', secure: true, sameSite: 'lax', maxAge: 3600 })
    return response
  } catch (error) {
    if (error && typeof error === 'object' && 'message' in error &&
        ['paypal_checkout_in_progress', 'paypal_creation_unconfirmed'].includes(String(error.message)))
      return redirectError('A PayPal payment is in progress. Check your account before paying again. You can also pay by card.')
    console.error('[paypal/checkout] failed')
    return redirectError('PayPal checkout failed. Please try card checkout or contact support.')
  }
}

// Kept for parity with the Stripe route pattern (POST from modals).
export async function POST(req: NextRequest) {
  return GET(req)
}

// PayPal quote for the pricing page display: USD $${PAYPAL_TIER_USD.starter.monthly} etc.
