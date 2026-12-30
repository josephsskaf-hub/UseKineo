import type { SupabaseClient } from '@supabase/supabase-js'
import { readAll } from '@/lib/supabase/readAll'
import { viewsOfferPayoutUsd } from '@/lib/affiliateViewsOffer'

export const PAID_VIEWS_ROUTE = '/api/admin/visualizacoes-pagas'
const names = ['paid_views_agreement', 'paid_views_count', 'paid_views_paid'] as const

type Post = { affiliate_code: string; post_url: string }
type Agreement = Post & { platform: string; posted_on: string; count_on: string; rate_usd: number; cap_usd: number }
type Count = Post & { views: number; seen_on: string; final: boolean }
type Payment = Post & { amount_usd: number; paid_on: string; method: string }
export type PaidViewsEvent =
  | { name: 'paid_views_agreement'; metadata: Agreement }
  | { name: 'paid_views_count'; metadata: Count }
  | { name: 'paid_views_paid'; metadata: Payment }
type Row = PaidViewsEvent & { id: string; user_id: string; created_at: string }
type Scope = { userId: string; code: string }
type RecordForPost = { agreement?: Agreement; count?: Count; payment?: Payment }

export type PaidView = {
  url: string
  platform: string
  postedOn: string
  countOn: string
  rateUsd: number
  capUsd: number
  views: number | null
  seenOn: string | null
  amountUsd: number | null
  status: 'counting' | 'final' | 'paid'
  paidOn: string | null
}

// Keep the submitted link for display. Identify the video independently of tracking
// parameters, mobile hosts and alternate links to the same clip.
export function paidPost(value: unknown) {
  if (typeof value !== 'string' || value.length > 2048 || !/^https:\/\//i.test(value) || /[\s\\]/.test(value)) return null
  let url: URL
  try { url = new URL(value) } catch { return null }
  if (url.username || url.password || url.port) return null
  const host = url.hostname.replace(/^(www|m)\./, '')
  const path = url.pathname.replace(/\/$/, '')
  if (host === 'youtube.com') {
    const id = path === '/watch' ? url.searchParams.get('v') : path.match(/^\/(?:shorts|live|embed)\/([\w-]+)$/)?.[1]
    if (id && /^[\w-]+$/.test(id)) return { platform: 'YouTube', key: 'youtube/' + id }
  }
  if (host === 'instagram.com') {
    const id = path.match(/^\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/([\w-]+)$/)?.[1]
    if (id) return { platform: 'Instagram', key: 'instagram/' + id }
  }
  if (host === 'tiktok.com') {
    const id = path.match(/^\/(?:@[\w.]+\/)?video\/(\d+)$/)?.[1]
    if (id) return { platform: 'TikTok', key: 'tiktok/' + id }
  }
  return null
}

export async function readPaidViews(db: SupabaseClient, scope?: Scope) {
  const { data } = await readAll<Row>(() => {
    const query = db.from('events').select('id,user_id,name,metadata,created_at')
      .in('name', [...names]).eq('path', PAID_VIEWS_ROUTE)
    if (scope) query.eq('user_id', scope.userId).eq('metadata->>affiliate_code', scope.code)
    return query.order('created_at', { ascending: true })
  }, { route: scope ? '/api/affiliate/me' : PAID_VIEWS_ROUTE, table: 'events' })

  const posts = new Map<string, RecordForPost>()
  for (const row of data ?? []) {
    const { affiliate_code, post_url } = row.metadata
    if (!row.user_id || !affiliate_code || !paidPost(post_url)) continue
    if (scope && (scope.userId !== row.user_id || scope.code !== affiliate_code)) continue
    const key = JSON.stringify([row.user_id, affiliate_code, post_url])
    const post = posts.get(key) ?? {}
    if (row.name === 'paid_views_agreement') post.agreement = row.metadata
    if (row.name === 'paid_views_paid') post.payment = row.metadata
    // A concurrent preliminary reading cannot supersede the locked final count.
    if (row.name === 'paid_views_count' && !post.count?.final &&
        (row.metadata.final || !post.count || row.metadata.seen_on >= post.count.seen_on)) {
      post.count = row.metadata
    }
    posts.set(key, post)
  }
  const result: { affiliate_code: string; view: PaidView }[] = []
  for (const { agreement, count, payment } of posts.values()) {
    if (!agreement) continue
    result.push({
      affiliate_code: agreement.affiliate_code,
      view: {
        url: agreement.post_url, platform: agreement.platform, postedOn: agreement.posted_on,
        countOn: agreement.count_on, rateUsd: agreement.rate_usd, capUsd: agreement.cap_usd,
        views: count?.views ?? null, seenOn: count?.seen_on ?? null,
        amountUsd: payment?.amount_usd ?? (count ? viewsOfferPayoutUsd(count.views) : null),
        status: payment ? 'paid' : count?.final ? 'final' : 'counting',
        paidOn: payment?.paid_on ?? null,
      },
    })
  }
  return result.sort((a, b) => b.view.postedOn.localeCompare(a.view.postedOn))
}
