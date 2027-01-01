import { PERRENGUE_BRL_MINOR } from '@/lib/checkoutPricing'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { regraDaConta } from '@/lib/credits/regraDaConta2701'
import { grantOneTimePackCredits } from '@/lib/payments/grant'
import { tomarVezDoCron } from '@/lib/cronLease'
import { eid, event, read, rows, type DB, type Row } from './db'
import { seconds, SKU } from './offer'
import { launch } from './fulfillment'

export function validPayment(data: Row, order: Row) {
  const md = data.metadata, cart = data.product_cart
  return data.status === 'succeeded' && !data.subscription_id && !data.subscription_ids?.length && !data.refund_status &&
    md?.sku === SKU && md.mode === 'live' && md.order === order.id && md.supabase_user_id === order.user_id &&
    !!data.checkout_session_id && data.checkout_session_id === order.metadata.session &&
    data.currency === 'BRL' && data.billing?.country === 'BR' && (data.payment_method_type ?? data.payment_method) === 'pix' &&
    data.total_amount === PERRENGUE_BRL_MINOR && order.metadata.amount === PERRENGUE_BRL_MINOR &&
    Array.isArray(cart) && cart.length === 1 && cart[0]?.quantity === 1 && !!order.metadata.product && cart[0].product_id === order.metadata.product
}

export async function receive(db: DB, data: Row, user: string, claim: () => Promise<boolean>) {
  const payment = data.payment_id
  const order = await read(rows(db,'open').eq('id',data.metadata.order).eq('user_id',user).single())
  if (!order || !validPayment(data,order) || typeof payment !== 'string' || !payment) throw Error('invalid receipt')
  const id = eid('paid:' + payment)
  if (await read(rows(db,'paid').eq('id',id).maybeSingle())) return
  // grantOneTimePackCredits lê e grava o saldo. Compras simultâneas desta conta precisam esperar ou pedir reenvio.
  const turn = await tomarVezDoCron(db,'br-pack:' + user,60000)
  if (!turn.ok) throw Error('retry pack')
  try {
    const rule = await regraDaConta(db,user)
    if (!rule) throw Error('unknown credit rule')
    const credits = creditCostForDuration('cinematic_ai',true,seconds,rule)
    const reversed = await read(rows(db,'refund').eq('metadata->>payment',payment).limit(1).maybeSingle())
    // A chave de payment_success é por pagamento. Se a confirmação se perder após a escrita,
    // preservar o recibo para conferência no admin, sem repetir uma soma incerta.
    if (!await claim()) {
      if (!await read(rows(db,'paid').eq('id',id).maybeSingle())) throw Error('grant requires review')
      return
    }
    if (!reversed) await grantOneTimePackCredits(db,{ userId: user, credits })
    await event(db,'paid',id,{ order:order.id, payment, credits:reversed ? 0 : credits, internal:order.metadata.internal, attempt:0 },order.session_id,user)
  } finally { await turn.liberar() }
  await launch(db,{id,user_id:user,session_id:order.session_id,metadata:{payment,attempt:0}},order.metadata.text)
}
