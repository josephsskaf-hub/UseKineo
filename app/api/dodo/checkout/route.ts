// ═══════════════════════════════════════════════════════════════════════════
// KINEO-DODO-2026-09-07 — /api/dodo/checkout: a porta de pagamento UPI/Pix
// ═══════════════════════════════════════════════════════════════════════════
// POR QUE (medido 07/09, 30d, por pessoa): 40 pessoas de Índia/Nigéria/
// Paquistão/Bangladesh/Quênia abriram a página da Stripe e 0 pagaram; nos
// EUA+BR+GB foram 17 no checkout e 3 pagamentos. Cartão indiano recusa mandato
// recorrente internacional; a Stripe não faz UPI para comerciante fora da
// Índia. Esta rota cria uma sessão hospedada na Dodo Payments (merchant of
// record) e manda a pessoa para lá — a Dodo mostra UPI/RuPay na Índia, Pix no
// Brasil, cartão em todo lugar, cobrando INR/BRL na tela e USD para nós.
//
// NASCE DESLIGADA. Sem `DODO_API_KEY(_TEST)` ou sem o id do produto, responde
// 503 com o NOME da env que falta (nunca o valor) e grava
// `dodo_checkout_unavailable`. Nunca 500, nunca toca a Stripe.
//
// MODO DE TESTE = SÓ CONTAS INTERNAS. Chave de teste aceita cartão de teste e
// paga com dinheiro de brinquedo; se o público pudesse usar, ganharia crédito
// de graça. Com `DODO_MODE=live` + `DODO_API_KEY`, abre para todo mundo.
//
// Uso: GET /api/dodo/checkout?tier=starter|creator|studio  (link direto,
//      redirect 307 para a página hospedada — mesmo padrão iOS-safe da Stripe)
//      GET /api/dodo/checkout?pack=first_pack             (pacote único $4,90)
//      POST idem no corpo JSON → { url, session_id }
import { NextRequest, NextResponse } from 'next/server'
import { APPLE_ALREADY_SUBSCRIBED, hasLiveAppleSubscription } from '@/lib/payments/apple/viva' // KINEO-COMPRA-APPLE-2312
import { FILM_PASS_LIVE } from '@/lib/offers/avulsoUnico3110' // KINEO-PRECO-MERCADO-0411
import { dodoVendeOPlano0812 } from '@/lib/dodoCatalog' // KINEO-STUDIO39-OMNI16-0812
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import {
  DodoCheckoutError,
  createDodoCheckout,
  dodoMissingEnvFor,
  dodoMode,
  isDodoEnabled,
  isDodoSku,
  type DodoSku,
} from '@/lib/dodo'
import {
  DODO_SKU_TO_TIER,
  dodoSkuCheckoutMode,
  dodoSkuCredits,
  dodoSkuPriceMinorUsd,
  isDodoSubscriptionSku,
} from '@/lib/dodoCatalog'
import { isInternalEmail } from '@/lib/internalAccounts'
import { regraNoCaixaDaConta } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { regraNoMetadataDodo } from '@/lib/payments/dodoRegra2612' // KINEO-CREDITO-POR-SEGUNDO-2612
import { CONTA_SEM_LEITURA, CREDITOS_DE_HOJE_PRIMEIRO } from '@/lib/growth/checkoutConta2612' // KINEO-CREDITO-POR-SEGUNDO-2612
import { INDIA_PRICE_TEST_CAMPAIGN } from '@/lib/checkoutPricing' // KINEO-INDIA-B-0912
import {
  DODO_INDIA_SKU_TO_TIER,
  createDodoIndiaCheckout,
  indiaOfferReady,
  indiaPriceEligibility,
  indiaSkuCredits,
  indiaSkuPriceInrMinor,
  resolveIndiaSku,
} from '@/lib/indiaPrice0912' // KINEO-INDIA-B-0912

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type DodoCheckoutEventName =
  | 'dodo_checkout_unavailable'
  | 'dodo_checkout_started'
  | 'dodo_checkout_failed'
  | 'india_price_checkout_started' // KINEO-INDIA-B-0912
  | 'india_price_checkout_refused' // KINEO-INDIA-B-0912
  | 'india_price_checkout_failed' // KINEO-INDIA-B-0912

async function recordDodoEvent(
  name: DodoCheckoutEventName,
  userId: string | null,
  metadata: Record<string, unknown>,
  sessionId?: string,
): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return
  try {
    const admin = createAdminClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { error } = await admin.from('events').insert({
      name,
      user_id: userId,
      path: '/api/dodo/checkout',
      session_id: sessionId ?? null,
      metadata,
    })
    if (error) console.error('[dodo/checkout] event insert failed:', name, error.code, error.message)
  } catch (error) {
    console.error('[dodo/checkout] event insert threw:', name, error)
  }
}

function browserSessionIdFrom(req: NextRequest): string | undefined {
  const raw = req.cookies.get('kineo_event_session_id')?.value ?? ''
  return /^[A-Za-z0-9_-]{8,64}$/.test(raw) ? raw : undefined
}

/** Espelho reduzido de isSpeculativeRequest da rota Stripe: prefetch não é compra. */
function isSpeculativeRequest(req: NextRequest): boolean {
  const h = req.headers
  const secPurpose = (h.get('sec-purpose') ?? '').toLowerCase()
  if (secPurpose.includes('prefetch') || secPurpose.includes('prerender')) return true
  if ((h.get('purpose') ?? '').toLowerCase() === 'prefetch') return true
  if ((h.get('x-purpose') ?? '').toLowerCase() === 'preview') return true
  if ((h.get('x-moz') ?? '').toLowerCase() === 'prefetch') return true
  return false
}

/** `?tier=` aceita os nomes da Dodo E os da casa (basic→creator, pro→studio). */
function resolveSku(tierRaw: string | null, packRaw: string | null): DodoSku | null {
  if (packRaw) {
    return packRaw === 'first_pack' || packRaw === 'starter' ? 'first_pack' : null
  }
  if (!tierRaw) return null
  if (tierRaw === 'basic') return 'creator'
  if (tierRaw === 'pro') return 'studio'
  return isDodoSku(tierRaw) && tierRaw !== 'first_pack' ? tierRaw : null
}

async function readPostSelection(req: NextRequest): Promise<{ tier: string | null; pack: string | null }> {
  try {
    const body = (await req.json()) as Record<string, unknown> | null
    return {
      tier: typeof body?.tier === 'string' ? body.tier : null,
      pack: typeof body?.pack === 'string' ? body.pack : null,
    }
  } catch {
    return { tier: null, pack: null }
  }
}

function backToPlans(origin: string, message = 'Could not start the payment. Please try again.') {
  return NextResponse.redirect(`${origin}/pricing?checkout_error=${encodeURIComponent(message)}`)
}

async function paypalConflict(profile: { paypal_subscription_id: string | null; plan_expires_at: string | null }, isGet: boolean) {
  const id = profile.paypal_subscription_id
  if (!id) return null

  // Cancellation leaves the PayPal link in place through the paid period.
  if (!(Date.parse(profile.plan_expires_at ?? '') > Date.now())) {
    const { paypalFetch } = await import('@/lib/paypal')
    const sub = await paypalFetch('/v1/billing/subscriptions/' + encodeURIComponent(id)).catch(() => null)
    if (sub?.id === id && (sub.status === 'CANCELLED' || sub.status === 'EXPIRED')) return null
  }
  const error = 'Check your PayPal subscription in Account before starting another plan.'
  return isGet ? new NextResponse(error, { status: 409 }) : NextResponse.json({ error }, { status: 409 })
}

async function handle(req: NextRequest, isGet: boolean): Promise<NextResponse> {
  const selection = isGet
    ? { tier: req.nextUrl.searchParams.get('tier'), pack: req.nextUrl.searchParams.get('pack') }
    : await readPostSelection(req)
  if (isGet && req.nextUrl.searchParams.get('price') === 'india') return handleIndia0912(req) // KINEO-INDIA-B-0912 — o preço indiano tem portão próprio

  const sku = resolveSku(selection.tier, selection.pack)
  if (sku === 'first_pack' && !FILM_PASS_LIVE) return NextResponse.redirect(new URL('/pricing?from=no_one_time', req.url), 303) // KINEO-PRECO-MERCADO-0411 — o pacote único saiu da loja
  // KINEO-STUDIO39-OMNI16-0812 — o produto Studio da Dodo ainda cobra US$ 59 e o site diz US$ 39: até o dono repreçar, o Studio volta ao /pricing (botão da Stripe).
  if (sku === 'studio' && !dodoVendeOPlano0812(sku)) return NextResponse.redirect(new URL('/pricing?tier=pro&from=dodo_studio_reprecando', req.url), 303)
  const country = req.headers.get('x-vercel-ip-country') ?? 'US'
  const mode = dodoMode()
  const browserSessionId = browserSessionIdFrom(req)
  const appUrl = req.nextUrl.origin

  if (isSpeculativeRequest(req)) {
    return new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
  }

  if (!sku) {
    return NextResponse.json(
      { error: 'Unknown product. Use tier=starter|creator|studio or pack=first_pack' },
      { status: 400 },
    )
  }

  // ── Portão 1: o trilho existe? (a ÚNICA pergunta é isDodoEnabled) ─────────
  // Sem chave para o modo corrente, ou sem o id do produto, o trilho está
  // desligado. 503 (não 500): é estado esperado, não defeito; a resposta diz
  // QUAL env falta pelo nome, para o fundador colar na Vercel.
  const enabled = isDodoEnabled()
  const missingEnv = dodoMissingEnvFor(sku)
  if (!enabled || missingEnv.length > 0) {
    await recordDodoEvent(
      'dodo_checkout_unavailable',
      null,
      { sku, mode, ip_country: country, reason: enabled ? 'product_env_missing' : 'api_key_missing', missing_env: missingEnv },
      browserSessionId,
    )
    return NextResponse.json(
      {
        error: 'This payment method is not available yet.',
        rail: 'dodo',
        mode,
        missing_env: missingEnv,
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  // ── Portão 2: quem compra ──────────────────────────────────────────────────
  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    if (!isGet) return NextResponse.json({ error: 'Sign in to continue' }, { status: 401 })
    // Espelho do checkout da Stripe: manda para o cadastro carregando a URL
    // inteira da compra, com trava anti-loop `resumed=1`.
    if (req.nextUrl.searchParams.get('resumed') === '1') {
      return backToPlans(appUrl, 'Sign in to continue')
    }
    const resume = `${req.nextUrl.pathname}${req.nextUrl.search}${req.nextUrl.search ? '&' : '?'}resumed=1`
    return NextResponse.redirect(`${appUrl}/signup?reason=checkout&redirect=${encodeURIComponent(resume)}`)
  }

  // ── Portão 3: modo de teste é só para contas internas ─────────────────────
  if (mode === 'test' && !isInternalEmail(user.email)) {
    await recordDodoEvent(
      'dodo_checkout_unavailable',
      user.id,
      { sku, mode, ip_country: country, reason: 'test_mode_internal_only', missing_env: [] },
      browserSessionId,
    )
    return NextResponse.json(
      { error: 'This payment method is not available yet.', rail: 'dodo', mode, missing_env: [] },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const tier = isDodoSubscriptionSku(sku) ? DODO_SKU_TO_TIER[sku] : null
  // KINEO-COMPRA-APPLE-2312 — quem já assina pela Apple não abre uma segunda assinatura; o pacote avulso segue livre.
  if (tier && (await hasLiveAppleSubscription(user.id))) {
    return isGet
      ? NextResponse.redirect(`${appUrl}/pricing?checkout_error=${encodeURIComponent(APPLE_ALREADY_SUBSCRIBED)}`)
      : NextResponse.json({ error: APPLE_ALREADY_SUBSCRIBED }, { status: 409 })
  }
  if (tier) {
    const { data, error } = await supabase.from('profiles').select('paypal_subscription_id, plan_expires_at').eq('id', user.id).maybeSingle()
    if (error || !data) return NextResponse.json({ error: CONTA_SEM_LEITURA }, { status: 503 })
    const conflict = await paypalConflict(data, isGet)
    if (conflict) return conflict
  }
  // KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito nasce quando o caixa abre e viaja no metadata, por escrito; o webhook concede por ela. Quem já assina compra pela da conta, que
  // é a que a tela mostrou; os outros, por `cr`, a conta que a página mostrou. Sem essa prova, ou sem ler a conta, nada é cobrado. O pacote avulso não muda com a conta.
  const regraDoCredito = tier ? await regraNoCaixaDaConta(supabase, user.id, Date.now(), req.nextUrl.searchParams.get('cr')) : 'filme'
  if (!regraDoCredito || regraDoCredito === 'sem_ler') {
    const aviso = regraDoCredito ? CONTA_SEM_LEITURA : CREDITOS_DE_HOJE_PRIMEIRO
    return isGet
      ? NextResponse.redirect(`${appUrl}/pricing?checkout_error=${encodeURIComponent(aviso)}`)
      : NextResponse.json({ error: aviso }, { status: regraDoCredito ? 503 : 409 })
  }
  const credits = dodoSkuCredits(sku, regraDoCredito)
  const priceMinor = dodoSkuPriceMinorUsd(sku)

  try {
    const session = await createDodoCheckout({
      sku,
      customer: { email: user.email ?? '', name: (user.user_metadata?.full_name as string | undefined) ?? null },
      returnUrl: `${appUrl}/checkout/success?success=true&rail=dodo&sku=${sku}${tier ? `&tier=${tier}` : '&pack=starter'}&currency=usd&amount=${priceMinor}`,
      cancelUrl: `${appUrl}/checkout/cancelled?rail=dodo${tier ? `&tier=${tier}` : '&pack=starter'}&billing=monthly&currency=usd`,
      // SÓ strings: a Dodo devolve isto no webhook e é por aqui que o crédito
      // acha a conta certa. `pack_credits` é informativo — o webhook concede
      // pelo catálogo (lib/dodoCatalog → checkoutPricing), nunca pelo metadata.
      metadata: {
        supabase_user_id: user.id,
        sku,
        tier: tier ?? '',
        pack: tier ? '' : 'starter',
        pack_credits: String(credits),
        ip_country: country,
        mode,
        browser_session_id: browserSessionId ?? '',
        ...(tier ? regraNoMetadataDodo(user.id, sku, regraDoCredito) : {}), // KINEO-CREDITO-POR-SEGUNDO-2612 — as duas regras por escrito, com selo
      },
    })

    await recordDodoEvent(
      'dodo_checkout_started',
      user.id,
      {
        sku,
        tier,
        pack: tier ? null : 'starter',
        session_id: session.sessionId,
        dodo_session_id: session.sessionId,
        ip_country: country,
        mode,
        checkout_mode: dodoSkuCheckoutMode(sku),
        amount_total: priceMinor,
        currency: 'usd',
        credits,
        ...(tier ? { credit_rule: regraDoCredito } : {}), // KINEO-CREDITO-POR-SEGUNDO-2612
      },
      browserSessionId,
    )

    if (isGet) {
      return NextResponse.redirect(session.checkoutUrl, { status: 307 })
    }
    return NextResponse.json({ url: session.checkoutUrl, session_id: session.sessionId, mode })
  } catch (error) {
    const typed = error instanceof DodoCheckoutError ? error : null
    // O corpo de erro do fornecedor pode ecoar dados do cliente: só código e status.
    console.error('[dodo/checkout] session creation failed:', typed?.code ?? 'unknown', typed?.status ?? 0)
    await recordDodoEvent(
      'dodo_checkout_failed',
      user.id,
      { sku, tier, mode, ip_country: country, reason: typed?.code ?? 'unexpected', provider_status: typed?.status ?? null },
      browserSessionId,
    )
    if (isGet) {
      return backToPlans(appUrl)
    }
    return NextResponse.json(
      { error: 'Could not start the payment. Please try again.', rail: 'dodo' },
      { status: typed?.status && typed.status >= 500 ? 502 : 503 },
    )
  }
}

export async function GET(req: NextRequest) {
  try {
    return await handle(req, true)
  } catch (error) {
    console.error('[dodo/checkout GET] unexpected error', error instanceof Error ? error.message : '')
    return backToPlans(req.nextUrl.origin)
  }
}

export async function POST(req: NextRequest) {
  try {
    return await handle(req, false)
  } catch (error) {
    console.error('[dodo/checkout POST] unexpected error', error instanceof Error ? error.message : '')
    return NextResponse.json({ error: 'Could not start the payment. Please try again.' }, { status: 503 })
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-INDIA-B-0912 — GET /api/dodo/checkout?price=india&tier=starter|basic|pro
// ═══════════════════════════════════════════════════════════════════════════
// O preço indiano (opção B do dono, 09/12) só sai daqui, e só depois de o SERVIDOR conferir, nesta ordem: interruptor e data,
// Dodo e os 3 produtos indianos (lib/indiaPrice0912.ts), IP = IN, conta logada, e o país do cadastro = IN quando existir.
// Qualquer recusa volta ao /pricing global (o botão da Stripe segue lá) e grava `india_price_checkout_refused` com o motivo.
// O metadata leva sku indiano, plano, país do IP e do cadastro e a campanha: é por ele que o webhook dá INDIA_CREDITS.
async function handleIndia0912(req: NextRequest): Promise<NextResponse> {
  if (isSpeculativeRequest(req)) {
    return new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
  }
  const appUrl = req.nextUrl.origin
  const browserSessionId = browserSessionIdFrom(req)
  const mode = dodoMode()
  const ipCountry = (req.headers.get('x-vercel-ip-country') ?? '').toUpperCase() || null
  const tierRaw = req.nextUrl.searchParams.get('tier')
  const sku = resolveIndiaSku(tierRaw)
  const back = (from: string) => NextResponse.redirect(`${appUrl}/pricing?from=${from}`, 303)
  if (!sku) return NextResponse.json({ error: 'Unknown plan. Use tier=starter|basic|pro' }, { status: 400 })
  const tier = DODO_INDIA_SKU_TO_TIER[sku]
  const refuse = async (reason: string, userId: string | null, signupCountry: string | null, extra: Record<string, unknown> = {}) => {
    await recordDodoEvent('india_price_checkout_refused', userId, { sku, tier, plan: tier, reason, ip_country: ipCountry, signup_country: signupCountry, price_campaign: INDIA_PRICE_TEST_CAMPAIGN, mode, ...extra }, browserSessionId)
    return back('india_price_unavailable')
  }

  // Portões que não dependem da pessoa (interruptor, data, Dodo, produtos) e o IP.
  const ready = indiaOfferReady()
  if (!ready.ok) return refuse(ready.reason, null, null, { missing_env: ready.missingEnv })
  if (ipCountry !== 'IN') return refuse('ip_not_in', null, null)

  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    if (req.nextUrl.searchParams.get('resumed') === '1') return backToPlans(appUrl, 'Sign in to continue')
    const resume = `${req.nextUrl.pathname}${req.nextUrl.search}&resumed=1`
    return NextResponse.redirect(`${appUrl}/signup?reason=checkout&redirect=${encodeURIComponent(resume)}`)
  }
  if (mode === 'test' && !isInternalEmail(user.email)) return refuse('test_mode_internal_only', user.id, null)
  // KINEO-COMPRA-APPLE-2312 — a segunda porta da Dodo também só vende assinatura.
  if (await hasLiveAppleSubscription(user.id)) return NextResponse.redirect(`${appUrl}/pricing?checkout_error=${encodeURIComponent(APPLE_ALREADY_SUBSCRIBED)}`, 303)

  // O país do cadastro: lido do banco, nunca da tela. Erro de leitura fecha (não abre o preço indiano às cegas).
  const { data: profile, error: profileError } = await supabase.from('profiles').select('signup_country, paypal_subscription_id, plan_expires_at').eq('id', user.id).maybeSingle()
  if (profileError || !profile) return refuse('profile_unreadable', user.id, null)
  const signupCountry = typeof profile?.signup_country === 'string' && profile.signup_country.trim() ? profile.signup_country.trim().toUpperCase() : null
  const eligible = indiaPriceEligibility({ ipCountry, signupCountry })
  if (!eligible.ok) return refuse(eligible.reason, user.id, signupCountry)

  const conflict = await paypalConflict(profile, true)
  if (conflict) return conflict
  const credits = indiaSkuCredits(sku)
  const priceInrMinor = indiaSkuPriceInrMinor(sku)
  try {
    const session = await createDodoIndiaCheckout({
      sku,
      customer: { email: user.email ?? '', name: (user.user_metadata?.full_name as string | undefined) ?? null },
      returnUrl: `${appUrl}/checkout/success?success=true&rail=dodo&sku=${sku}&tier=${tier}&currency=inr&amount=${priceInrMinor}`,
      cancelUrl: `${appUrl}/checkout/cancelled?rail=dodo&tier=${tier}&billing=monthly&currency=inr`,
      metadata: {
        supabase_user_id: user.id,
        sku,
        tier,
        pack: '',
        pack_credits: String(credits),
        ip_country: ipCountry,
        signup_country: signupCountry ?? '',
        price_campaign: INDIA_PRICE_TEST_CAMPAIGN,
        mode,
        browser_session_id: browserSessionId ?? '',
      },
    })
    await recordDodoEvent('india_price_checkout_started', user.id, {
      sku,
      tier,
      plan: tier,
      session_id: session.sessionId,
      dodo_session_id: session.sessionId,
      ip_country: ipCountry,
      signup_country: signupCountry,
      price_campaign: INDIA_PRICE_TEST_CAMPAIGN,
      mode,
      checkout_mode: 'subscription',
      amount_total: priceInrMinor,
      currency: 'inr',
      credits,
    }, browserSessionId)
    return NextResponse.redirect(session.checkoutUrl, { status: 307 })
  } catch (error) {
    const typed = error instanceof DodoCheckoutError ? error : null
    console.error('[dodo/checkout india] session creation failed:', typed?.code ?? 'unknown', typed?.status ?? 0)
    await recordDodoEvent('india_price_checkout_failed', user.id, { sku, tier, plan: tier, mode, ip_country: ipCountry, signup_country: signupCountry, price_campaign: INDIA_PRICE_TEST_CAMPAIGN, reason: typed?.code ?? 'unexpected', provider_status: typed?.status ?? null }, browserSessionId)
    return backToPlans(appUrl)
  }
}
