import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '@/app/api/admin/_shared/db'
import { PAID_VIEWS_ROUTE, paidPost, readPaidViews, type PaidViewsEvent } from '@/lib/affiliatePaidViews'
import {
  VIEWS_OFFER_CAP_PER_VIDEO_USD, VIEWS_OFFER_COUNT_AFTER_DAYS, VIEWS_OFFER_PAYOUT_METHODS,
  VIEWS_OFFER_USD_PER_UNIT, viewsOfferPayoutUsd,
} from '@/lib/affiliateViewsOffer'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status })
const unavailable = () => fail('Paid views unavailable', 503)

async function authorized() {
  const { data: { user }, error } = await createClient().auth.getUser()
  return !error && user && isAdminEmail(user.email)
}

export async function GET() {
  try {
    if (!(await authorized())) return fail('Forbidden', 403)
    const db = serviceClient()
    if (!db) return unavailable()
    const posts = await readPaidViews(db)
    return NextResponse.json({ agreements: posts.map(({ affiliate_code, view }) => ({ affiliate_code, ...view })) })
  } catch {
    return unavailable()
  }
}

function validDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value &&
    value <= new Date().toISOString().slice(0, 10)
}

// events.id is the atomic constraint across instances. One agreement, one final
// count and one payment per video. Only interim readings vary with the payload.
function eventId(key: string, event: PaidViewsEvent) {
  const reading = event.name === 'paid_views_count' && !event.metadata.final ? event.metadata : null
  const hex = createHash('sha256').update(JSON.stringify([event.name, key, reading])).digest('hex')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20, 32)].join('-')
}

// Records a manual settlement. This route never initiates a transfer.
export async function POST(req: Request) {
  try {
    if (!(await authorized())) return fail('Forbidden', 403)
    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('Invalid request')
    const { acao, affiliate_code, post_url, posted_on, seen_on, views, paid_on, amount_usd } = body
    const allowed = (fields: string[]) => Object.keys(body).every(k =>
      ['acao', 'affiliate_code', 'post_url', ...fields].includes(k))
    const post = paidPost(post_url)
    if (!post || typeof affiliate_code !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(affiliate_code) ||
        !['acordo', 'contagem', 'pago'].includes(acao)) return fail('Invalid action, affiliate code or post URL')

    const db = serviceClient()
    if (!db) return unavailable()
    const { data: affiliate, error } = await db.from('affiliates').select('user_id,status')
      .eq('code', affiliate_code).maybeSingle()
    if (error) return unavailable()
    if (!affiliate?.user_id || affiliate.status !== 'active') return fail('Active affiliate not found', 404)
    const userId = affiliate.user_id
    let event: PaidViewsEvent
    let closed = false
    if (acao === 'acordo') {
      if (!allowed(['posted_on', 'platform']) || !validDay(posted_on) ||
          (body.platform !== undefined && (typeof body.platform !== 'string' || body.platform.toLowerCase() !== post.platform.toLowerCase()))) {
        return fail('Invalid agreement')
      }
      const date = new Date(posted_on + 'T00:00:00Z')
      date.setUTCDate(date.getUTCDate() + VIEWS_OFFER_COUNT_AFTER_DAYS)
      event = { name: 'paid_views_agreement', metadata: {
        affiliate_code, post_url, platform: post.platform, posted_on, count_on: date.toISOString().slice(0, 10),
        rate_usd: VIEWS_OFFER_USD_PER_UNIT, cap_usd: VIEWS_OFFER_CAP_PER_VIDEO_USD,
      } }
    } else {
      const posts = await readPaidViews(db, { userId, code: affiliate_code })
      const current = posts.find(p => paidPost(p.view.url)?.key === post.key)?.view
      if (!current) return fail('Agreement not found', 404)
      const base = { affiliate_code, post_url: current.url }
      if (acao === 'contagem') {
        if (!allowed(['views', 'seen_on', 'final']) || !Number.isInteger(views) || views < 0 || views > 100_000_000 ||
            !validDay(seen_on) || seen_on < current.postedOn ||
            (body.final !== undefined && typeof body.final !== 'boolean') ||
            (body.final && seen_on < current.countOn)) return fail('Invalid count or date')
        closed = current.status !== 'counting' || (current.seenOn !== null && seen_on < current.seenOn)
        event = { name: 'paid_views_count', metadata: { ...base, views, seen_on, final: body.final ?? false } }
      } else {
        if (current.status === 'counting' || current.views === null || !current.seenOn) return fail('Final count required', 409)
        const due = viewsOfferPayoutUsd(current.views)
        const method = VIEWS_OFFER_PAYOUT_METHODS.split(' or ').find(m =>
          typeof body.method === 'string' && m.toLowerCase() === body.method.toLowerCase())
        if (!allowed(['paid_on', 'method', 'amount_usd']) || !method || !validDay(paid_on) || paid_on < current.seenOn ||
            due <= 0 || (amount_usd !== undefined && amount_usd !== due)) return fail('Invalid settlement')
        closed = current.status === 'paid'
        event = { name: 'paid_views_paid', metadata: { ...base, amount_usd: due, paid_on, method } }
      }
    }

    const id = eventId(post.key, event)
    if (!closed) {
      const saved = await db.from('events').insert({ id, user_id: userId, path: PAID_VIEWS_ROUTE, ...event })
      if (!saved.error) return NextResponse.json({ ok: true })
      if (saved.error.code !== '23505') return unavailable()
    }
    // A retry is successful only for the exact fact already stored by this route.
    const existing = await db.from('events').select('metadata').eq('id', id).eq('name', event.name)
      .eq('path', PAID_VIEWS_ROUTE).eq('user_id', userId).maybeSingle()
    if (existing.error) return unavailable()
    return isDeepStrictEqual(existing.data?.metadata, event.metadata)
      ? NextResponse.json({ ok: true }) : fail('Conflicting or closed record', 409)
  } catch {
    return unavailable()
  }
}
