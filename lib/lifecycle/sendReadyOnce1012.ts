import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'

// Shared by compose/status and both stranded completion paths. The later
// reminder is a different message. events.id is the existing UUID primary key.
const CLAIM = 'video_ready_email_claim_1012'
const stamps = ['video_ready_email_sent', 'stranded_ready_sent', 'stranded_fast_ready_sent']

export function readyMailId(renderId: string): string {
  const hash = createHash('sha256').update('kineo:ready-email:v1:' + renderId).digest('hex')
  return [hash.slice(0, 8), hash.slice(8, 12), '5' + hash.slice(13, 16), 'a' + hash.slice(17, 20), hash.slice(20, 32)].join('-')
}

export async function sendReadyOnce(
  db: SupabaseClient | null, userId: string, renderId: string,
  send: (key: string) => Promise<Response>,
): Promise<Response | null> {
  const render = renderId?.trim()
  if (!db || !userId || !render) return null
  const id = readyMailId(render)
  try {
    // Also protect completed sends from before this release. Skipped rescue
    // markers are not evidence that a message went out.
    const prior = await db.from('events').select('name,metadata')
      .eq('user_id', userId).eq('metadata->>render_id', render).in('name', stamps)
    if (prior.error || !Array.isArray(prior.data)) {
      console.warn('[ready-email] stamp lookup failed')
      return null
    }
    if (prior.data.some(row => row.name === stamps[0] || row.metadata?.email !== 'skipped')) return null

    const claim = await db.from('events').insert({
      id, user_id: userId, name: CLAIM, metadata: { render_id: render },
    })
    if (claim.error) {
      if (claim.error.code !== '23505') console.warn('[ready-email] reservation failed')
      return null
    }
    // Keep the reservation on timeout, ambiguous response or stamp failure.
    // Only a definite refusal permits another attempt.
    const response = await send('video-ready/' + id)
    if ([400, 401, 403, 422, 429].includes(response.status)) {
      const release = await db.from('events').delete().eq('id', id).eq('name', CLAIM).eq('user_id', userId)
      if (release.error) console.warn('[ready-email] release failed')
    }
    return response
  } catch {
    console.warn('[ready-email] unknown outcome, no automatic retry')
    return null
  }
}
