import { createClient as createServiceClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import { settingsFromDelivery } from '@/lib/library/episodeLookServer'
import type { EpisodeSettings } from '@/lib/growth/episodeGuide'
import { readCartoonMemory } from '@/lib/library/cartoonSequelServer'

// Read older entries only when selected. The current episode travels with the page.
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store' // rota só-GET no Next 14.2: sem isto, a leitura do banco fica guardada até a próxima publicação
export async function GET(request: Request) {
  const reply = (body: unknown, status = 200) => Response.json(body,
    { status, headers: { 'Cache-Control': 'private, no-store' } })
  const params = new URL(request.url).searchParams
  const id = params.get('video')
  if (params.getAll('video').length !== 1 || params.getAll('include').length > 1 || !id || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)) return reply(null, 400)
  try {
    const db = createClient()
    const { data: { user } } = await db.auth.getUser()
    if (!user) return reply(null, 401)
    const { data, error } = await db.from('videos').select('render_id,video_url,enhanced_url')
      .eq('user_id', user.id).eq('id', id).eq('status', 'completed').maybeSingle()
    if (error || !data?.render_id || !(data.video_url || data.enhanced_url)) return reply(null, 404)
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return reply(null, 503)
    const reader = createServiceClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    // Reuse the same verified receipt. Older callers still receive cartoon or null.
    const includeSetup = params.get('include') === 'setup'
    let settings: EpisodeSettings | undefined
    const cartoon = await readCartoonMemory(reader, user.id, data.render_id, key, isConfirmedFounder(user),
      includeSetup ? claim => {
        const verified = settingsFromDelivery(claim)
        if (!verified) return
        const { engine, seconds, language, aspect, look } = verified
        settings = { engine, seconds, language, aspect, look, ...(verified.voiceMode === 'characters' ? { voiceMode: 'characters' } : {}) }
      } : undefined)
    // Reopen only the caller's own completed episode. Do not put media URLs in a draft.
    if (params.get('include') === 'playback') {
      return reply({ owner: user.id, id, source: data.enhanced_url || data.video_url, cartoon })
    }
    return reply(includeSetup ? { cartoon, settings } : cartoon)
  } catch { return reply(null, 503) }
}
