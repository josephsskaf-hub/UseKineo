import { createClient } from '@/lib/supabase/server'
import { canCheckoutFilm, filmCompleteAdmin, loadFilmCompleteIntent } from '@/lib/filmComplete/server'
import { secondSummary } from '@/lib/filmComplete/secondFilm0101'
import { FILM_COMPLETE_INTENT_EVENT } from '@/lib/growth/filmComplete'
import { mostraRoteiro } from '@/lib/library/roteiroPronto0201'
import { decideSexualContentRefusal } from '@/lib/contentPolicy/sexualContent'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export async function GET() {
  const reply = (draft: { actor: string; id: string; line: string } | null = null) =>
    Response.json({ draft }, { headers: { 'Cache-Control': 'private, no-store' } })
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !user || !mostraRoteiro(user)) return reply()
    const db = filmCompleteAdmin()
    if (!db) return reply()
    // Only the second-film writer saves this private intent, after checking both idea and script.
    const latest = await db.from('events').select('id').eq('user_id', user.id)
      .eq('name', FILM_COMPLETE_INTENT_EVENT).eq('path', '/api/film-complete/second')
      .eq('metadata->>surface', 'second_film').order('created_at', { ascending: false }).limit(1).maybeSingle()
    if (latest.error || !latest.data?.id) return reply()
    const order = await loadFilmCompleteIntent(db, user.id, latest.data.id)
    if (!order || !canCheckoutFilm(order, user.id) || order.metadata.preview_refused) return reply()
    const second = secondSummary(order)
    if (!second || !second.scenes.every(s => s.trim() && order.script.includes(s)) ||
        decideSexualContentRefusal([second.idea, second.title, order.script].join('\n')).refuse) return reply()
    const profile = await db.from('profiles').select('plan,has_paid').eq('id', user.id).maybeSingle()
    if (profile.error || profile.data?.plan !== 'free' || profile.data.has_paid !== false) return reply()
    const first = second.scenes[0].trim()
    const line = first.match(/^.*?[.!?。！？؟۔।…]+["'”’»)]*(?=\s|$)/u)?.[0] ?? first
    return reply({ actor: user.id, id: order.id, line })
  } catch { return reply() }
}
