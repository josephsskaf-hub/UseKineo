'use client'

import dynamic from '@/components/CargaLocal'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import { MRR_CONVERSION_ENABLED, paidOnlyEntry } from '@/lib/offers/mrrAttribution'

const PricingPass = dynamic(() => import('./ConversionUpgrade').then(m => m.PricingPass), 'PricingPass')

export function ConversionPricingEntry() {
  const [eligible, setEligible] = useState(false)
  const checkout = useCheckoutLaunch('mrr_conversion_pricing_pass')
  useEffect(() => {
    if (!MRR_CONVERSION_ENABLED) return
    let alive = true
    const client = createClient()
    void client.auth.getUser().then(async ({ data }) => {
      if (!data.user) return
      const { data: profile, error } = await client.from('profiles').select('trial_status,has_paid,plan').eq('id', data.user.id).single()
      if (alive && !error) setEligible(paidOnlyEntry(profile))
    }).catch(() => {})
    return () => { alive = false }
  }, [])
  if (!MRR_CONVERSION_ENABLED || !eligible) return null
  return <PricingPass checkout={checkout} />
}
