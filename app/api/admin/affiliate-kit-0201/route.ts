import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdmin, type SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { readAll } from '@/lib/supabase/readAll'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import { loadLifecycleSuppression } from '@/lib/lifecycle/suppression'
import { claimEmailSlot, recordResendResponse } from '@/lib/email/quota'
import { emailFooterHtml, emailFooterText, unsubscribeHeaders } from '@/lib/emailSuppression'
import { availableKitFilms } from '@/lib/affiliateKit0201'
import {
  KIT_START, KIT_CLAIM, KIT_WEEK, kitEmail, kitEmailHtml, kitId, kitRecipients, normalizedEmail, splitKit,
  type Groups, type Partner, type Profile,
} from '@/lib/affiliateKitEmail0201'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 300

const route = '/api/admin/affiliate-kit-0201'
const sender = 'joseph@usekineo.com'
const kind = 'affiliate_kit_0201'
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

async function eligible(admin: SupabaseClient, users?: string[]) {
  const { data } = await readAll<Partner>(() => {
    const q = admin.from('affiliates').select('id,user_id,email,code,status,commission_rate,created_at')
    return users ? q.in('user_id', users) : q
  }, { route, table: 'affiliates' })
  const partners = data ?? []
  const profiles: Profile[] = []
  const referred = new Set<string>()
  const blocked = new Set<string>()
  for (let i = 0; i < partners.length; i += 80) {
    const part = partners.slice(i, i + 80)
    const ids = part.map(p => p.user_id).filter(Boolean)
    const [owners, referrals, claims, suppression] = await Promise.all([
      readAll<Profile>(() => admin.from('profiles').select('id,email,email_opted_out').in('id', ids), { route, table: 'profiles' }),
      readAll<{ affiliate_id: string }>(() => admin.from('affiliate_referrals').select('id,affiliate_id')
        .in('affiliate_id', part.map(p => p.id)), { route, table: 'affiliate_referrals' }),
      readAll<{ user_id: string }>(() => admin.from('events').select('id,user_id').eq('name', KIT_CLAIM)
        .in('user_id', ids), { route, table: 'events' }),
      loadLifecycleSuppression(admin, ids),
    ])
    if (suppression.degraded || suppression.eventsDegraded) throw new Error('Unavailable')
    profiles.push(...owners.data ?? [])
    for (const r of referrals.data ?? []) referred.add(r.affiliate_id)
    for (const c of claims.data ?? []) blocked.add(c.user_id)
    for (const id of ids) if (suppression.isSuppressed(id)) blocked.add(id)
  }
  return kitRecipients(partners, profiles, referred, blocked)
}

async function campaign(req?: NextRequest) {
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !isConfirmedFounder(user)) return json({ error: 'Forbidden' }, 403)
    const key = process.env.RESEND_API_KEY
    if (req) {
      if (req.headers.get('origin') !== req.nextUrl.origin) return json({ error: 'Forbidden' }, 403)
      if ((process.env.AFILIADO_KIT_EMAIL_0201 ?? 'off') !== 'on') return json({ error: 'Disabled' }, 403)
      if (!key || !availableKitFilms.some(f => f.id === 'bears-pie')) return json({ error: 'Campaign not ready' }, 409)
    }
    const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } })
    const people = await eligible(admin)
    // One immutable draw, anchored to the database clock on the first live POST.
    // The roster contains only opaque claim IDs. GET never starts the clock.
    const startId = kitId(KIT_START)
    const start = await admin.from('events').select('created_at,metadata').eq('id', startId).eq('name', KIT_START).maybeSingle()
    if (start.error) throw new Error()
    const groups: Groups = start.data ? start.data.metadata : splitKit(people)
    const now = people.filter(p => groups.now.includes(kitId(p.user_id)))
    const later = people.filter(p => groups.later.includes(kitId(p.user_id)))
    if (!req) return json({
      now: now.length, later: later.length,
      example: kitEmail('Alex', { commission_rate: 0.3, created_at: '2026-12-01' }),
    })
    if (!start.data && now.length) {
      const saved = await admin.from('events').insert({ id: startId, name: KIT_START, path: route, metadata: groups })
      if (saved.error) return json({ error: 'Draw unavailable' }, 409)
    }

    const due = start.data && Date.now() >= Date.parse(start.data.created_at) + KIT_WEEK
    const batch = due ? later : now
    let accepted = 0
    for (const person of batch) {
      const id = person.user_id
      const account = await admin.auth.admin.getUserById(id)
      const current = account.data.user
      if (account.error || !current || normalizedEmail(current.email) !== person.email) continue
      const [fresh] = await eligible(admin, [id])
      if (!fresh || fresh.email !== person.email || fresh.id !== person.id) continue
      const quota = await claimEmailSlot({ kind, priority: 'growth', admin })
      if (!quota.allowed || quota.degraded) return json({ accepted, error: 'Quota unavailable' }, 409)
      const claimId = kitId(id)
      // Permanent PK before Resend, even on timeout or ambiguous acceptance.
      const claim = await admin.from('events').insert({
        id: claimId, name: KIT_CLAIM, user_id: id, path: route, metadata: { group: due ? 'later' : 'now' },
      })
      if (claim.error?.code === '23505') continue
      if (claim.error) throw new Error()
      const letter = kitEmail(current.user_metadata?.full_name ?? current.user_metadata?.name, fresh)
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(10000),
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': claimId },
        body: JSON.stringify({
          from: sender, reply_to: sender, to: [fresh.email], subject: letter.subject,
          text: letter.text + emailFooterText(id), html: kitEmailHtml(letter) + emailFooterHtml(id),
          headers: unsubscribeHeaders(id),
        }),
      })
      await recordResendResponse({ kind, priority: 'growth', userId: id, res, admin })
      if (!res.ok) return json({ accepted, error: 'Provider rejected message. Review reservation.' }, 502)
      accepted++
      await new Promise(resolve => setTimeout(resolve, 650))
    }
    return json({ accepted, group: due ? 'later' : 'now' })
  } catch {
    return json({ error: 'Campaign unavailable. Review reservations before retrying.' }, 503)
  }
}

export function GET() { return campaign() }
export function POST(req: NextRequest) { return campaign(req) }
