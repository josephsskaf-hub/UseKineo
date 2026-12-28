// KINEO-RECARGA-ASSINANTE-1111 [fundador 11/11: "Aprovado pode fazer" — 60 créditos por US$ 9, só para assinante que zerou]
// Checkout da RECARGA DO ASSINANTE (?pack=recarga_assinante_1111): pagamento ÚNICO pelo MESMO caminho da recarga antiga
// (buildTopupAndRedirect, desligada em KINEO-PRECO-MERCADO-0411) e do pack de sempre: price_data inline (nenhum
// Product/Price criado na Stripe), metadata.pack + metadata.pack_credits, a mesma chave de idempotência da rota, e a
// concessão no Path A do webhook (guard por sessão). Arquivo próprio porque a recarga antiga é amarrada aos SKUs velhos
// (CREDIT_TOPUPS, canPurchaseCreditTopup = fora de venda) — religá-la religaria os SKUs antigos, o que não foi pedido.
//
// O QUE ESTE ARQUIVO DECIDE NO SERVIDOR (nada vem do navegador além da volta, que é saneada):
//   · o valor e os créditos = lib/credits/creditSlider.ts: SEM ?credits = o botão (RECARGA_ASSINANTE_1111, 60 por US$ 9);
//     COM ?credits=N = a barra (normalizeSliderCredits + sliderPriceUsdMinor, 60–3.700 de 10 em 10, US$ 9 a US$ 500) — a
//     quantidade é a única coisa que vem do navegador, o preço é recalculado aqui; moeda USD SEMPRE (nem IP nem ?currency=);
//   · quem compra = recargaAssinanteCheckoutAllowed(interruptor, …) — perfil lido pela chave de serviço: o botão exige o
//     assinante pago SEM saldo para o filme mais barato (recargaAssinanteEligible); a barra, o assinante pago
//     (recargaAssinanteSubscriber; decisão do fundador 11/11 "só para assinantes", sem exigir zerado);
//   · quem não pode (inclusive com a URL na mão, com o interruptor em 'internal' ou 'off') volta para onde estava, SEM
//     sessão da Stripe e sem evento de falha (não é falha: é recusa);
//   · a casa (lista exata) abre a mesma página, para conferir; só cobra se um cartão for confirmado;
//   · a sessão vence em 30 a 36 min (perto do mínimo da Stripe): duas sessões abertas e pagas viram duas recargas pagas — nunca crédito
//     sem pagamento —, e a janela para isso fica curta (achado da revisão do filme de US$ 1,99, 11/11).
import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'
import { writeServerEvent } from '@/lib/serverEvents'
import { releaseVisible } from '@/lib/recreate/access'
import { CREDIT_SLIDER_MAX, CREDIT_SLIDER_MIN, RECARGA_ASSINANTE_1111, normalizeSliderCredits, sliderPriceUsdMinor } from '@/lib/credits/creditSlider'
import {
  CREDIT_BALANCE_NOTICE_SURFACE,
  RECARGA_ASSINANTE_CAMPAIGN,
  RECARGA_ASSINANTE_EVENTS,
  RECARGA_ASSINANTE_1111_RELEASE,
  RECARGA_ASSINANTE_SKU,
  RECARGA_ASSINANTE_VERSION,
  recargaAssinanteBack,
  recargaAssinanteCheckoutAllowed,
  recargaAssinanteCancelar,
  recargaAssinanteSubscriber,
  recargaAssinanteWithParam,
  type RecargaAssinanteProfile,
} from '@/lib/billing/recargaAssinante'

/** O pagamento anterior do mesmo pacote ainda está sendo confirmado: abrir outro cobraria duas vezes quem só quis conferir. */
class PagamentoPendente extends Error {
  constructor() { super('Your last payment is still being confirmed. The credits arrive as soon as it clears.') }
}

type CheckoutEventName = 'checkout_attempted' | 'checkout_auth_required' | 'checkout_started' | 'checkout_failed'

export interface RecargaAssinanteCheckoutDeps {
  recordCheckoutEvent: (name: CheckoutEventName, userId: string | null, metadata: Record<string, unknown>, sessionId?: string) => Promise<void>
  browserSessionIdFrom: (req: NextRequest) => string | undefined
  checkoutFailureReason: (msg: string) => string
  oneTimeIdempotencyKey: (parts: Record<string, unknown>) => string
}

/** Validade da sessão da Stripe: 30 min (o mínimo aceito), contados do FIM da janela de 5 min da chave de repetição. */
export const RECARGA_ASSINANTE_SESSION_TTL_SECONDS = 30 * 60
/** COMPRA-DE-CREDITOS-2812 — a chave de repetição vale 5 min e a Stripe recusa a mesma chave com parâmetro diferente. Com a validade
 *  contada do clique, quem abria o pagamento, voltava e comprava de novo recebia erro. Presa à janela, o segundo clique reabre a mesma sessão. */
export function recargaAssinanteExpiresAt(nowMs: number): number {
  const janela = 5 * 60
  return (Math.floor(nowMs / 1000 / janela) + 1) * janela + RECARGA_ASSINANTE_SESSION_TTL_SECONDS + 60
}

/** GET /api/stripe/checkout?pack=recarga_assinante_1111&back=… → sessão da Stripe (redirect) ou de volta, sem cobrança. */
export async function buildRecargaAssinanteAndRedirect(req: NextRequest, deps: RecargaAssinanteCheckoutDeps): Promise<NextResponse> {
  const appUrl = req.nextUrl.origin
  const back = recargaAssinanteBack(req.nextUrl.searchParams.get('back'))
  const refused = () => NextResponse.redirect(new URL(back, req.url), 303)
  // Interruptor fechado para compra ('off' ou 'internal'): nem login, nem leitura, nem evento.
  if (RECARGA_ASSINANTE_1111_RELEASE !== 'public') return refused()

  const browserSessionId = deps.browserSessionIdFrom(req)
  const fromNotice = req.nextUrl.searchParams.get('recarga_entry') === CREDIT_BALANCE_NOTICE_SURFACE
  const attribution = fromNotice ? { surface: CREDIT_BALANCE_NOTICE_SURFACE } : {}
  // Sem ?credits = o botão; com ?credits = a barra. Quantidade inválida = de volta com erro visível, nunca outro pacote.
  const rawCredits = req.nextUrl.searchParams.get('credits')
  const kind: 'button' | 'slider' = rawCredits === null ? 'button' : 'slider'
  const credits = kind === 'button' ? RECARGA_ASSINANTE_1111.credits : normalizeSliderCredits(rawCredits)
  const unitAmount = kind === 'button' ? RECARGA_ASSINANTE_1111.usdMinor : sliderPriceUsdMinor(credits)
  const skuContext: Record<string, unknown> = { sku: RECARGA_ASSINANTE_SKU, kind, mode: 'payment', currency: 'usd', unit_amount: unitAmount, settlement_currency: 'usd', charge_amount: unitAmount, pack_credits: credits, intent_campaign: RECARGA_ASSINANTE_CAMPAIGN, version: RECARGA_ASSINANTE_VERSION, ...attribution }
  let failureUserId: string | null = null
  async function redirectError(msg: string) {
    await deps.recordCheckoutEvent('checkout_failed', failureUserId, { ...skuContext, stage: 'redirect', reason: deps.checkoutFailureReason(msg) }, browserSessionId)
    return NextResponse.redirect(`${appUrl}${recargaAssinanteWithParam(back, 'checkout_error', encodeURIComponent(msg))}`)
  }
  if (credits === null || unitAmount === null) return redirectError(`Choose between ${CREDIT_SLIDER_MIN} and ${CREDIT_SLIDER_MAX.toLocaleString('en-US')} credits.`)
  if (!process.env.STRIPE_SECRET_KEY) return redirectError('Payment service is not configured. Please contact support.')

  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    await deps.recordCheckoutEvent('checkout_attempted', null, skuContext, browserSessionId)
    await deps.recordCheckoutEvent('checkout_auth_required', null, skuContext, browserSessionId)
    if (req.nextUrl.searchParams.get('resumed') === '1') return redirectError('We could not confirm your sign-in. Please sign in and try again.')
    const resume = `${req.nextUrl.pathname}${req.nextUrl.search}${req.nextUrl.search ? '&' : '?'}resumed=1`
    return NextResponse.redirect(`${appUrl}/login?reason=checkout&redirect=${encodeURIComponent(resume)}`)
  }
  failureUserId = user.id

  // Elegibilidade SÓ com a chave de serviço; qualquer leitura que falha = recusa.
  const svcUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const svcKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!svcUrl || !svcKey) return refused()
  const db = createAdminClient(svcUrl, svcKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: row, error: rowErr } = await db.from('profiles').select('email, stripe_customer_id, stripe_subscription_id, plan, video_credits').eq('id', user.id).maybeSingle()
  const profile = rowErr ? null : (row as RecargaAssinanteProfile | null)
  const eligible = recargaAssinanteSubscriber(profile) // KINEO-ASSINANTE-COMPRA-SEMPRE-1211 [dono 12/11: "TODOS que são sub podendo comprar"] — botão e barra: todo assinante pago, com qualquer saldo (antes o botão exigia saldo zerado)
  const house = releaseVisible(user.email, 'internal') // a casa = a lista EXATA; confere o mesmo caminho do cliente
  if (!recargaAssinanteCheckoutAllowed(RECARGA_ASSINANTE_1111_RELEASE, eligible, house)) return refused()

  const p = row as { email?: string | null; stripe_customer_id?: string | null } & RecargaAssinanteProfile
  skuContext.plan = typeof p.plan === 'string' ? p.plan : null
  skuContext.balance = typeof p.video_credits === 'number' ? p.video_credits : null
  await deps.recordCheckoutEvent('checkout_attempted', user.id, skuContext, browserSessionId)

  const sessionParams: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    line_items: [{ price_data: { currency: 'usd', product_data: { name: `Kineo — +${credits} credits`, description: `One-time payment: ${credits} credits added to your balance. Your plan stays the same.` }, unit_amount: unitAmount }, quantity: 1 }],
    client_reference_id: user.id,
    success_url: `${appUrl}${recargaAssinanteWithParam(recargaAssinanteWithParam(back, 'recarga', 'paid'), 'session_id', '{CHECKOUT_SESSION_ID}')}`,
    cancel_url: `${appUrl}${recargaAssinanteCancelar(req.nextUrl.searchParams.get('from'), back)}`,
    expires_at: recargaAssinanteExpiresAt(Date.now()),
    metadata: {
      supabase_user_id: user.id,
      // metadata.pack é o que o webhook lê; pack_credits = o que a pessoa viu (o webhook concede pela fonte única).
      pack: RECARGA_ASSINANTE_SKU,
      pack_credits: String(credits),
      recarga_kind: kind,
      intent_campaign: RECARGA_ASSINANTE_CAMPAIGN,
      offer_version: RECARGA_ASSINANTE_VERSION,
      ...(fromNotice ? { recarga_entry: CREDIT_BALANCE_NOTICE_SURFACE } : {}),
    },
  }
  if (p?.stripe_customer_id) sessionParams.customer = p.stripe_customer_id
  else sessionParams.customer_email = p?.email ?? user.email ?? undefined

  // Um clique = no máximo uma sessão (a mesma chave devolve a mesma sessão na mesma janela de 5 min da rota).
  const key = deps.oneTimeIdempotencyKey({ sku: RECARGA_ASSINANTE_SKU, kind, user_id: user.id, currency: 'usd', unit_amount: unitAmount, credits, contract_version: RECARGA_ASSINANTE_VERSION, success_url: sessionParams.success_url, cancel_url: sessionParams.cancel_url, expires_at: sessionParams.expires_at, customer: sessionParams.customer ?? null, ...attribution })
  // COMPRA-DE-CREDITOS-2812 — a chave repetida devolve a sessão guardada, mesmo já paga. Quem compra o mesmo pacote de novo logo depois
  // de pagar recebe uma sessão nova; quem só voltou e clicou outra vez recebe a que ainda está aberta.
  async function abreSessao(chave: string): Promise<Stripe.Checkout.Session> {
    let atual = await stripe.checkout.sessions.create(sessionParams, { idempotencyKey: chave })
    // A corrente é sempre a mesma na janela: cada compra igual segue da anterior, e a pendente é vista em qualquer ponto.
    for (let i = 0; i < 40; i++) {
      const guardada = (atual as { lastResponse?: { headers?: Record<string, string> } }).lastResponse?.headers?.['idempotent-replayed'] === 'true'
      if (!guardada) return atual
      const agora = await stripe.checkout.sessions.retrieve(atual.id)
      if (agora.status === 'open' && agora.url) return agora
      if (agora.status === 'complete' && agora.payment_status === 'unpaid') throw new PagamentoPendente()
      atual = await stripe.checkout.sessions.create(sessionParams, { idempotencyKey: `${chave}:${atual.id}` })
    }
    throw new Error('Too many payments in a row')
  }
  let session: Stripe.Checkout.Session
  try {
    session = await abreSessao(key)
  } catch (err) {
    if (err instanceof PagamentoPendente) return redirectError(err.message)
    const msg = err instanceof Error ? err.message : String(err)
    if (!msg.toLowerCase().includes('cannot combine currencies')) return redirectError(`Payment session failed: ${msg || 'Please try again'}`)
    delete sessionParams.customer
    sessionParams.customer_email = p?.email ?? user.email ?? undefined
    try {
      session = await abreSessao(`${key}:email`)
    } catch (retryErr) {
      if (retryErr instanceof PagamentoPendente) return redirectError(retryErr.message)
      const rmsg = retryErr instanceof Error ? retryErr.message : String(retryErr)
      return redirectError(`Payment session failed: ${rmsg || 'Please try again'}`)
    }
  }
  await deps.recordCheckoutEvent('checkout_started', user.id, { ...skuContext, stripe_session_id: session.id }, browserSessionId)
  await writeServerEvent({ name: RECARGA_ASSINANTE_EVENTS.checkoutStarted, userId: user.id, path: '/api/stripe/checkout', metadata: { stripe_session_id: session.id, campaign: RECARGA_ASSINANTE_CAMPAIGN, kind, credits, unit_amount: unitAmount, currency: 'usd', plan: skuContext.plan ?? null, balance: skuContext.balance ?? null, version: RECARGA_ASSINANTE_VERSION, ...attribution } })
  return NextResponse.redirect(session.url!)
}
