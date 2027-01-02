import type { SupabaseClient } from '@supabase/supabase-js'
import { emailFilme2412 } from '@/lib/growth/emailFilmePronto2412'

export async function readyCopy(db: SupabaseClient, user: string, film: string, video?: string) {
  if (!process.env.RESEND_API_KEY) return false
  const { data } = await db.from('profiles').select('email').eq('id', user).maybeSingle()
  if (!data?.email) return false
  const mail = emailFilme2412({
    appUrl: 'https://www.usekineo.com', videoId: video || film, cleanRender: film,
    title: 'Your film without the watermark', depois: '',
  })
  if (!mail) return false
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json',
      'Idempotency-Key': 'clean-' + user + '-' + film },
    body: JSON.stringify({ from: 'Kineo Team <hello@usekineo.com>', to: data.email, reply_to: 'joseph@usekineo.com', ...mail }),
  })
  return response.ok
}
