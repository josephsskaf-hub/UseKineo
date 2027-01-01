import { createClient } from '@/lib/supabase/server'
import { isConfirmedFounder, isInternalEmail } from '@/lib/internalAccounts'
import { available, day, rules } from './offer'

export async function access(country: string | null, resume = false) {
  if (country !== 'BR' || (!resume && day() > rules.through)) return null
  const { data: { user } } = await createClient().auth.getUser()
  if (!available(country, isConfirmedFounder(user))) return null
  return { user, internal: isInternalEmail(user?.email) }
}
