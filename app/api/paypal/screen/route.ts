import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { paypalAdminClient } from '@/lib/paypal'
import { paypalPlanMinor, type PayPalTier } from '@/lib/paypalCatalog'
import { paypalAudience, paypalMetric, paypalQuote } from '@/lib/payments/paypalScreen0101'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

async function screen(req: NextRequest, metric = false) {
  const hidden = () => NextResponse.json({ enabled: false }, { headers: { 'Cache-Control': 'private, no-store' } })
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error && error.name !== 'AuthSessionMissingError') return hidden()
    const db = paypalAdminClient()
    const audience = await paypalAudience(req, db, user)
    if (!audience) return hidden()
    if (metric && req.headers.get('sec-fetch-site') === 'same-origin') {
      const { name, tier, billing } = await req.json()
      if (['paypal_button_shown', 'paypal_button_clicked'].includes(name) &&
          ['starter', 'basic', 'pro'].includes(tier) && billing === 'monthly')
        await paypalMetric(req, db, name, { country: audience.country, tier, billing })
    }
    const tiers: PayPalTier[] = ['starter', 'basic', 'pro']
    const usdFirst: Partial<Record<PayPalTier, number>> | undefined = audience.internalUsd && user && !metric ? {} : undefined
    if (usdFirst && user) {
      for (const tier of tiers) {
        const quote = await paypalQuote(req, user.id, tier, true)
        if (quote?.settlement !== 'usd' || quote.full !== paypalPlanMinor(tier, 'monthly')) return hidden()
        usdFirst[tier] = quote.first
      }
    }
    const prices = Object.fromEntries(tiers.map(tier =>
      [tier, { monthly: paypalPlanMinor(tier, 'monthly') }]))
    return NextResponse.json({ enabled: true, paid: audience.paid, prices, usdFirst }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch { return hidden() }
}

export function GET(req: NextRequest) { return screen(req) }
export function POST(req: NextRequest) { return screen(req, true) }
