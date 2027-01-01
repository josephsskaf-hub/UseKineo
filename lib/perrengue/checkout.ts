import { BRAND_URL } from '@/lib/brandIdentity'
import { dodoApiKey, dodoBaseUrl, dodoMode, postDodoCheckoutSession } from '@/lib/dodo'
import { PERRENGUE_BRL_MINOR } from '@/lib/checkoutPricing'
import { DODO_PRODUCT_BR, SKU } from './offer'
import { event, Notice, type DB, type Row } from './db'

export function checkoutBody(order: string, user: string, email: string, product: string) {
  const url = BRAND_URL + '/perrengue?pedido=' + order
  return {
    product_cart: [{ product_id: product, quantity: 1 }],
    customer: { email }, billing_address: { country: 'BR' }, billing_currency: 'BRL',
    allowed_payment_method_types: ['pix'], customization: { force_language: 'pt' },
    feature_flags: { allow_currency_selection: false, allow_customer_editing_country: false,
      allow_customer_editing_email: false, allow_editing_addons: false, allow_discount_code: false, redirect_immediately: true },
    return_url: url, cancel_url: url + '&voltei=1',
    metadata: { sku: SKU, order, supabase_user_id: user, mode: dodoMode() },
  }
}

export function exactQuote(quote: Row, product: string) {
  const cart = quote.product_cart
  return quote.billing_country === 'BR' && quote.currency === 'BRL' &&
    quote.current_breakup?.total_amount === PERRENGUE_BRL_MINOR && !quote.recurring_breakup &&
    Array.isArray(cart) && cart.length === 1 && cart[0]?.product_id === product &&
    cart[0].is_subscription === false && cart[0].quantity === 1
}

export async function openCheckout(db: DB, order: string, text: string, actor: string, user: string, email: string, internal: boolean) {
  const key = dodoApiKey(), product = DODO_PRODUCT_BR.trim()
  if (!key || !product || dodoMode() !== 'live' || !process.env.CRON_SECRET || !process.env.DODO_WEBHOOK_SECRET)
    throw new Notice('O Pix ainda não está disponível. Sua história continua aqui.')
  const body = checkoutBody(order, user, email, product)
  const response = await fetch(dodoBaseUrl() + '/checkouts/preview', {
    method: 'POST', body: JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
  })
  if (!response.ok || !exactQuote(await response.json(), product))
    throw new Notice('Não conseguimos confirmar o preço. Nenhum pagamento foi aberto.')
  const session = await postDodoCheckoutSession(key, { ...body, metadata: { ...body.metadata, browser_session_id: actor, ip_country: 'BR' } })
  // O navegador só recebe o endereço depois de a história e o dono estarem ligados à sessão.
  await event(db, 'open', order, { text, product, session: session.sessionId, internal,
    url: session.checkoutUrl, amount: PERRENGUE_BRL_MINOR }, actor, user)
  return session.checkoutUrl
}
