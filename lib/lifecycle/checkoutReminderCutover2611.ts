import type { SupabaseClient } from '@supabase/supabase-js'

const CUTOVER_ID = '9c8b61b5-e258-4603-bc9b-c86c80f32611'
const CUTOVER_EVENT = 'checkout_reminder_cutover_2611'
const CUTOVER_PATH = '/internal/checkout-reminder-cutover-2611'

export async function checkoutReminderAuthority(admin: SupabaseClient): Promise<'legacy' | 'reminder' | 'unknown'> {
  try {
    const { data, error } = await admin.from('events').select('id')
      .eq('id', CUTOVER_ID).eq('name', CUTOVER_EVENT).eq('path', CUTOVER_PATH)
      .is('user_id', null).abortSignal(AbortSignal.timeout(4000)).maybeSingle()
    return error ? 'unknown' : data ? 'reminder' : 'legacy'
  } catch {
    return 'unknown'
  }
}
