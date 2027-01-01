import type { SupabaseClient } from '@supabase/supabase-js'
import { filmeNaoVisto } from '@/lib/create/filmeNaoVisto3112'
import { pluginLibraryUrl } from '@/lib/mcp/pluginPlayer'

const WINDOW_MS = 15 * 60_000

export type FilmInHand = {
  summary: string
  latest_film: { status: 'in_progress' | 'ready'; title?: string; library_url: string }
}

const age = (ms: number) => ms < 90_000 ? 'about a minute ago' : `about ${Math.round(ms / 60_000)} minutes ago`

// Someone who comes back to the conversation is looking for the film, not for a balance.
// A film already paid for is answered first. A failed read leaves the answer as it was.
export async function filmInHand(db: SupabaseClient, userId: string, now = Date.now()): Promise<FilmInHand | null> {
  try {
    const since = new Date(now - WINDOW_MS).toISOString()
    const [orders, films] = await Promise.all([
      db.from('events').select('created_at').eq('user_id', userId).eq('name', 'cinematic_submission_claim')
        .in('metadata->>status', ['pending', 'settled']).gte('created_at', since).order('created_at', { ascending: false }).limit(1),
      db.from('videos').select('created_at').eq('user_id', userId).eq('status', 'completed')
        .gte('created_at', since).order('created_at', { ascending: false }).limit(1),
    ])
    if (orders.error || films.error) return null
    const started = Date.parse(orders.data?.[0]?.created_at ?? '')
    const finished = Date.parse(films.data?.[0]?.created_at ?? '')
    if (Number.isFinite(started) && !(finished >= started)) {
      const library_url = pluginLibraryUrl(null)
      return {
        summary: `Your film is being made on Kineo now. It started ${age(now - started)}, usually takes 2 to 4 minutes and is already paid for. It will be here: ${library_url} Ask again in a minute.`,
        latest_film: { status: 'in_progress', library_url },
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
  } catch { return null }
}
