import type { SupabaseClient } from '@supabase/supabase-js'
import { emailFooterHtml, emailFooterText, unsubscribeHeaders } from '@/lib/emailSuppression'
import { isDeliverableEmail } from '@/lib/billing/renewalFailedEmail'
import { readBlockedUserIds } from '@/lib/admin/filmNotesRead'
import { isInternalEmail } from '@/lib/internalAccounts'
import { paidFilmWait } from '@/lib/growth/paidFilmWait'
import type { FilmCompleteIntent } from './server'

export async function sendStartFailure(db: SupabaseClient, intent: FilmCompleteIntent, refunded: boolean) {
  const { userId, generationId, id, language } = intent
  const { data, error } = await db.from('profiles').select('email,email_opted_out').eq('id', userId).maybeSingle()
  if (error) throw new Error('film_notice_profile')
  const to = data?.email
  if (!to || data.email_opted_out || isInternalEmail(to) || !isDeliverableEmail(to) ||
      (await readBlockedUserIds(db, [userId])).has(userId)) return
  const key = process.env.RESEND_API_KEY
  if (!key) throw new Error('film_notice_unavailable')
  const copy = paidFilmWait[language === 'pt' || language === 'es' ? language : 'en']
  const message = refunded ? copy.refunded : copy.uncharged
  const link = 'https://www.usekineo.com/film-complete?intent=' + encodeURIComponent(id)
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'Idempotency-Key': 'film-timeout-' + generationId },
    body: JSON.stringify({
      from: 'Kineo Team <hello@usekineo.com>', reply_to: 'support@usekineo.com', to: [to], subject: copy.retry,
      text: message + '\n\n' + link + emailFooterText(userId),
      html: `<p>${message}</p><p><a href="${link}">${copy.retry}</a></p>${emailFooterHtml(userId)}`,
      headers: unsubscribeHeaders(userId),
    }),
  })
  if (!res.ok) throw new Error('film_notice_unavailable')
}
