import { alertReport } from '@/lib/safety/reportAlerts'
import { createHmac, randomBytes } from 'node:crypto'
import { isIP } from 'node:net'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { serviceClient } from '@/app/api/admin/_shared/db'
import { parseReport } from '@/lib/safety/report'
import { claimEmailSlot, recordResendResponse } from '@/lib/email/quota'

type Db = NonNullable<ReturnType<typeof serviceClient>>
const fail = (status: number, reason: string) => NextResponse.json({ reason }, { status })
const unavailable = () => fail(503, 'not_recorded')
const ok = (code: string) => NextResponse.json({ ok: true, code })

async function notify(admin: Db, id: string, code: string) {
  const key = process.env.RESEND_API_KEY
  const notice = { admin, kind: 'content_report', priority: 'product' as const }
  if (!key || !(await claimEmailSlot(notice)).allowed) return false
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(5000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'Idempotency-Key': 'report-' + id },
    body: JSON.stringify({
      from: 'Kineo <hello@usekineo.com>', to: 'support@usekineo.com', reply_to: 'support@usekineo.com',
      subject: 'Kineo · Content report ' + code,
      text: 'Review ' + code + ' within 24 hours. https://www.usekineo.com/admin/denuncias',
    }),
  })
  await recordResendResponse({ ...notice, res }).catch(() => undefined)
  return res.ok
}

export async function POST(req: Request) {
  try {
    const input = parseReport(await req.json().catch(() => null))
    if (!input) return fail(400, 'invalid')
    const token = req.headers.get('authorization')
    const bearer = token?.match(/^Bearer (\S+)$/i)?.[1]
    if (token && !bearer) return fail(401, 'unauthorized')
    const { data: { user }, error } = await createClient().auth.getUser(bearer)
    if (error && error.name !== 'AuthSessionMissingError') {
      if (error.status === 401 || error.status === 403 || error.code === 'bad_jwt') return fail(401, 'unauthorized')
      return unavailable()
    }
    if (!user && (token || input.from !== 'site')) return fail(401, 'unauthorized')
    const admin = serviceClient()
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!admin || !secret) return unavailable()
    const ip = (req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '').split(',')[0].trim()
    if (!user && !isIP(ip)) return unavailable()

    let own = false
    if (input.film_id) {
      const film = await admin.from('videos').select('user_id,published_at').eq('id', input.film_id).maybeSingle()
      if (film.error) return unavailable()
      own = !!user && film.data?.user_id === user.id
      if (!film.data || (!own && !film.data.published_at)) return fail(400, 'invalid')
    }

    // One opaque key per actor and UTC day. The events PK arbitrates races
    // across workers, including the last free slot and concurrent retries.
    const day = new Date().toISOString().slice(0, 10)
    const digest = (s: string) => createHmac('sha256', secret).update('report:' + day + ':' + s).digest('hex')
    const actor = digest(user ? 'account:' + user.id : 'address:' + ip)
    for (let retry = 0; retry <= 20; retry++) {
      let q = admin.from('events').select('metadata').eq('name', 'content_report')
        .gte('created_at', day + 'T00:00:00Z').limit(20)
      q = user ? q.eq('user_id', user.id) : q.eq('session_id', actor).is('user_id', null)
      const prior = await q
      if (prior.error || !prior.data) return unavailable()
      const duplicate = prior.data.find(({ metadata: m }) =>
        m.kind === input.kind && m.film_id === input.film_id && m.details === input.details)
      if (duplicate) return ok(duplicate.metadata.code)
      if (prior.data.length >= 20) return fail(429, 'too_many_reports')

      const id = digest(actor + ':' + prior.data.length).slice(0, 32)
        .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5')
      const code = 'K-' + randomBytes(3).toString('hex').toUpperCase()
      const saved = await admin.from('events').insert({
        id, name: 'content_report', path: '/api/report', user_id: user?.id ?? null,
        session_id: actor, metadata: { code, ...input, own },
      }).select('id').single()
      if (saved.error?.code === '23505') continue
      if (saved.error || saved.data?.id !== id) return unavailable()
      if (!await notify(admin, id, code).catch(() => false)) {
        await alertReport(admin, { id, code }, 'mail_failed').catch(() => {
          console.error('[report] support notification and alert failed', code)
        })
      }
      return ok(code)
    }
  } catch { /* Never acknowledge an unconfirmed write. */ }
  return unavailable()
}
