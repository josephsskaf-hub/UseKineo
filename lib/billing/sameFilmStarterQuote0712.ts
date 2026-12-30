import type { SupabaseClient } from '@supabase/supabase-js'
import { hasIntroOffer } from '@/lib/checkoutPricing'
import { sameFilmReleased } from '@/lib/growth/ofertaMesmoFilme0712'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { MONTHLY_FIRST_MONTH_COUPON_ID, MONTHLY_FIRST_MONTH_PERCENT_OFF, monthlyFirstMonthCouponAccepts, monthlyFirstMonthUsedBy } from './monthlyFirstMonthOffer'

// Read-only quote for the fixed monthly Starter link. Checkout remains responsible for the charge.
// In January the checkout either charges the January price or does not open, and creates its coupon on the first purchase: there is no coupon to look up here.
export async function sameFilmStarterQuote(db: Pick<SupabaseClient, 'from'>, user: { id: string; email?: string }, open: boolean, january = false) {
  if (!sameFilmReleased(contaDaCasaExata(user.email))) return null
  const result = { actor: user.id, eligible: false }
  if (!open || hasIntroOffer('starter', 'usd')) return result
  try {
    const { data: profile, error } = await db.from('profiles')
      .select('plan,has_paid,stripe_customer_id,stripe_subscription_id,paypal_subscription_id')
      .eq('id', user.id).single()
    if (error || !profile || profile.has_paid !== false || profile.plan !== 'free' ||
        profile.stripe_subscription_id || profile.paypal_subscription_id) return result
    const { stripe } = await import('@/lib/stripe')
    if (profile.stripe_customer_id) {
      const customer = await stripe.customers.retrieve(profile.stripe_customer_id)
      if (customer.deleted || customer.metadata?.supabase_user_id !== user.id) return result
      const subs = await stripe.subscriptions.list({ customer: customer.id, status: 'all', limit: 100 })
      if (subs.has_more || monthlyFirstMonthUsedBy(subs.data) || subs.data.some(s =>
        (s.metadata?.supabase_user_id && s.metadata.supabase_user_id !== user.id) ||
        (s.status !== 'canceled' && s.status !== 'incomplete_expired'))) return result
    }
    if (january) return { actor: user.id, eligible: true }
    const coupon = await stripe.coupons.retrieve(MONTHLY_FIRST_MONTH_COUPON_ID)
    return { actor: user.id, eligible: monthlyFirstMonthCouponAccepts(coupon, MONTHLY_FIRST_MONTH_PERCENT_OFF) }
  } catch {
    return result
  }
}
