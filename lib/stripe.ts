import Stripe from 'stripe'
import { createHash } from 'node:crypto'
import { instalarCheckoutSemLink } from '@/lib/stripe/checkoutSemLink'

// Use STRIPE_SECRET_KEY at runtime (not build time).
// Route handlers already guard with `if (!process.env.STRIPE_SECRET_KEY)` before calling stripe methods,
// so passing an empty string here is safe — stripe will never actually be called without the key.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? '', {
  apiVersion: '2024-06-20',
})

// KINEO-SEM-LINK-CHECKOUT-0912 — todo Checkout criado por este cliente sai com wallet_options.link.display='never'
// (a tela "Confirme sua identidade" do Link não intercepta mais o cartão). Detalhes e travas em lib/stripe/checkoutSemLink.ts.
instalarCheckoutSemLink(stripe.checkout.sessions, (s) => createHash('sha256').update(s).digest('hex'))
