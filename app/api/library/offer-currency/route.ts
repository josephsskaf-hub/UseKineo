import { createClient as createAdminClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { resolvePriceRegion } from '@/lib/checkoutPricing'
import { resolveSettlementCurrency } from '@/lib/settlementCurrency'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET(request: Request) {
  try {
    const { data: { user }, error: authError } = await createClient().auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ settlement_currency: null }, { headers, status: 401 })
    }

    // The Library CTA opens the regular monthly checkout with no forced currency.
    const country = request.headers.get('x-vercel-ip-country') ?? 'US'
    const input = { ipCountry: country, acceptLanguage: request.headers.get('accept-language') }
    const region = resolvePriceRegion(country)
    const geo = resolveSettlementCurrency(input)
    if (geo.currency === 'brl') {
      return NextResponse.json({ settlement_currency: geo.currency, region }, { headers })
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return NextResponse.json({ settlement_currency: null }, { headers })

    // Same account-scoped retry signal used by the monthly checkout. A failed
    // read cannot establish USD, so omit the quote until it is known.
    const admin = createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await admin.from('events').select('id')
      .eq('name', 'checkout_payment_failed')
      .eq('user_id', user.id)
      .eq('metadata->>card_country', 'BR')
      .eq('metadata->>currency', 'usd')
      .limit(1)
    if (error || !Array.isArray(data)) return NextResponse.json({ settlement_currency: null }, { headers })

    const settlement = resolveSettlementCurrency({ ...input, priorBrazilianCardFailure: data.length > 0 })
    return NextResponse.json({ settlement_currency: settlement.currency, region }, { headers })
  } catch {
    return NextResponse.json({ settlement_currency: null }, { headers })
  }
}
