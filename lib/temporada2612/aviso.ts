// TEMPORADA-2612 (T3) — o aviso de pagamento que a Stripe mandou e não chegou. O original está guardado na conta: o servidor busca e entrega pela mesma porta do site, com
// assinatura. Assim o pedido, o registro da venda, a conversão e a comissão do afiliado nascem num lugar só, e o aviso de verdade, se chegar depois, não faz nada em dobro.
import type Stripe from 'stripe'
import { NextRequest } from 'next/server'

const TIPOS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'], NO_MAXIMO = 500
/** true = o aviso foi achado e o site respondeu que deu certo. */
export async function entregarAviso(stripe: Stripe, s: Pick<Stripe.Checkout.Session, 'id' | 'created'>): Promise<boolean> {
  const segredo = process.env.STRIPE_WEBHOOK_SECRET
  if (!segredo) return false
  let aviso: Stripe.Event | null = null, vistos = 0
  // Meio lento manda dois: o primeiro ainda sem o dinheiro. Vale o que diz pago.
  for await (const e of stripe.events.list({ types: TIPOS, created: { gte: s.created }, limit: 100 })) {
    const o = e.data.object as { id?: string; payment_status?: string }
    if (o.id === s.id && o.payment_status === 'paid') { aviso = e; break }
    if (++vistos >= NO_MAXIMO) break
  }
  if (!aviso) return false
  const corpo = JSON.stringify(aviso), assinatura = stripe.webhooks.generateTestHeaderString({ payload: corpo, secret: segredo })
  const { POST } = await import('@/app/api/stripe/webhook/route')
  const r = await POST(new NextRequest('https://www.usekineo.com/api/stripe/webhook', { method: 'POST', body: corpo, headers: { 'stripe-signature': assinatura } }))
  return r.status === 200
}
