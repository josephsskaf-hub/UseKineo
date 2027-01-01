import type { SupabaseClient } from '@supabase/supabase-js'
import { filmeNaoVisto } from '@/lib/create/filmeNaoVisto3112'
import { pluginLibraryUrl } from '@/lib/mcp/pluginPlayer'

// Past this, an order without a film is no longer announced as being made.
const WINDOW_MS = 10 * 60_000
const READ_MS = 2_500

export type FilmInHand = {
  summary: string
  latest_film: { status: 'in_progress' | 'ready'; title?: string; library_url: string }
}

const age = (ms: number) => ms < 90_000 ? 'about a minute ago' : `about ${Math.round(ms / 60_000)} minutes ago`

// Someone who comes back to the conversation is looking for the film, not for a balance.
// A film already paid for is answered first. A slow or failed read leaves the answer as it was.
export async function filmInHand(db: SupabaseClient, userId: string, now = Date.now()): Promise<FilmInHand | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<null>(resolve => { timer = setTimeout(resolve, READ_MS, null) })
  try { return await Promise.race([read(db, userId, now), late]) }
  catch { return null }
  finally { clearTimeout(timer) }
}

async function read(db: SupabaseClient, userId: string, now: number): Promise<FilmInHand | null> {
  // Settled means accepted by the engine and debited. The film is found through its own order.
  const orders = await db.from('events').select('created_at,session_id').eq('user_id', userId).eq('name', 'cinematic_submission_claim')
    .eq('metadata->>status', 'settled').gte('created_at', new Date(now - WINDOW_MS).toISOString())
    .order('created_at', { ascending: false }).limit(1)
  if (orders.error) return null
  const order = orders.data?.[0]
  if (order) {
    const renders = await db.from('events').select('metadata->>render_id').eq('user_id', userId).eq('name', 'compose_submission_claim')
      .eq('session_id', order.session_id).limit(5)
    if (renders.error) return null
    const ids = (renders.data as Array<{ render_id?: unknown }> ?? []).map(r => r.render_id).filter((id): id is string => typeof id === 'string' && id !== 'undefined')
    const films = ids.length ? await db.from('videos').select('id').eq('user_id', userId).eq('status', 'completed').in('render_id', ids).limit(1) : null
    if (films?.error) return null
    if (!films?.data?.length) {
      const started = Date.parse(order.created_at)
      const library_url = pluginLibraryUrl(null)
      return {
        summary: `Your film is being made on Kineo now. It started ${age(now - started)}, usually takes 2 to 4 minutes and needs no more credits. It will be here: ${library_url} Ask again in a minute.`,
        latest_film: { status: 'in_progress', library_url },
      }
    }
  }
  const film = await filmeNaoVisto(db, userId)
  if (!film) return null
  const library_url = pluginLibraryUrl(film.id)
  const title = film.title?.slice(0, 120)
  return {
    summary: `Your film${title ? ` “${title}”` : ''} is ready to watch: ${library_url}`,
    latest_film: { status: 'ready', ...(title ? { title } : {}), library_url },
  }
}
