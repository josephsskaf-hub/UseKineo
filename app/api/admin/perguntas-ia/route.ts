import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '@/app/api/admin/_shared/db'
import { openQuestion, PRIVATE } from '@/lib/growth/perguntaServer0201'
import type { AnswerRow } from '@/lib/growth/pergunta0201'

export const dynamic = 'force-dynamic'
const reply = (rows: AnswerRow[], status = 200) => Response.json({ rows }, {
  status, headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
})
// Same definition as lib/admin/painel/primeiroPago. Account signals, not a payment.
const seen = ['video_ready_viewed', 'premiere_ready_seen', 'film_reveal_played_5s', 'film15_free_film_watched']
export async function GET() {
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !user || !isAdminEmail(user.email)) return reply([], 403)
    const db = serviceClient()
    if (!db) return reply([], 503)
    const result = await db.from('events').select('user_id,metadata,created_at')
      .eq('name', PRIVATE).eq('metadata->>answered', 'true').eq('metadata->>internal','false')
      .order('created_at', { ascending: false }).limit(30)
    if (result.error) return reply([], 503)
    const list = result.data
    if (!list.length) return reply([])
    const viewed = new Set<string>(), opened = new Set<string>()
    const since = new Map(list.map(r => [r.user_id, r.metadata.since || r.created_at]))
    for (let from = 0; ; from += 500) {
      const signals = await db.from('events').select('user_id,name,created_at')
        .in('user_id', [...since.keys()]).in('name', [...seen, 'checkout_started'])
        .gte('created_at', [...since.values()].sort()[0]).order('id').range(from,from + 499)
      if (signals.error) return reply([], 503)
      for (const e of signals.data) {
        if (Date.parse(e.created_at) < Date.parse(since.get(e.user_id))) continue
        if (seen.includes(e.name)) viewed.add(e.user_id)
        if (e.name === 'checkout_started') opened.add(e.user_id)
      }
      if (signals.data.length < 500) break
    }
    return reply(list.map(({ user_id, metadata }) => ({
      text: openQuestion(user_id, metadata.packet), page: metadata.page, country: metadata.country,
      seen: viewed.has(user_id), checkout: opened.has(user_id),
    })))
  } catch { return reply([], 503) }
}
