import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { COMPOSE_CLAIM_EVENT, COMPOSE_CLAIM_PATH } from '@/lib/composeClaim'
import { CINEMATIC_CLAIM_EVENT, CINEMATIC_CLAIM_PATH } from '@/lib/cinematic/claim'
import { FILM_QUALITY_SNAPSHOT_VERSION } from '@/lib/filmComplete/qualityInheritance'
import type { CinemaFilm } from './libraryCinema0912'
import type { ShelfStyle } from './libraryShelf'

// Display filters only. Signed, account-bound lookups still govern continuation.
// Read two small projections concurrently, never one query per card. Never ship
// session IDs, render IDs, prompts, names or receipts in a style hint.
export async function attachShelfStyles(reader: SupabaseClient, owner: string, films: CinemaFilm[], rows: Record<string,unknown>[]) {
  if (!owner || !films.some(f => f.canCheckCartoon)) return
  try {
    const lookup = (fields: string, name: string, path: string, status: string) =>
      reader.from('events').select(fields).eq('user_id',owner).eq('name',name).eq('path',path)
        .eq('metadata->>status',status).order('created_at',{ascending:false}).limit(1000).abortSignal(AbortSignal.timeout(1500))
    const [done, born] = await Promise.all([
      lookup('session_id,render:metadata->>render_id', COMPOSE_CLAIM_EVENT, COMPOSE_CLAIM_PATH,'done'),
      lookup('session_id,lead:metadata->response->kids_cartoon->>character,source:metadata->response->quality_snapshot->>sourceGenerationId,version:metadata->response->quality_snapshot->>version,look:metadata->response->quality_snapshot->style->>look',
        CINEMATIC_CLAIM_EVENT, CINEMATIC_CLAIM_PATH,'settled'),
    ])
    if (done.error || born.error) return
    const styles = new Map<string, ShelfStyle>()
    for (const r of born.data as unknown as Record<string,unknown>[]) {
      if (typeof r.session_id !== 'string' || !r.session_id) continue
      if (r.lead) styles.set(r.session_id, 'Cartoon')
      else if (r.version === FILM_QUALITY_SNAPSHOT_VERSION && r.source === r.session_id) {
        if (r.look === 'anime') styles.set(r.session_id, 'Anime')
        if (r.look === 'animated3d' || r.look === 'illustration') styles.set(r.session_id, 'Cartoon')
        if (r.look === 'photoreal' || r.look === 'noir') styles.set(r.session_id, 'Film')
      }
    }
    const byRender = new Map<string, ShelfStyle>()
    for (const r of done.data as unknown as Record<string,unknown>[]) {
      const style = typeof r.session_id === 'string' && styles.get(r.session_id)
      if (style && typeof r.render === 'string' && r.render) byRender.set(r.render,style)
    }
    films.forEach((film,i) => {
      const render = rows[i]?.render_id
      if (film.canCheckCartoon && typeof render === 'string' && byRender.has(render)) film.shelfStyle = byRender.get(render)
    })
  } catch { /* Unclassified films stay available in All. */ }
}
