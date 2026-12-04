import type { SupabaseClient } from '@supabase/supabase-js'
import { normalizeEventSessionId } from './checkoutAuthSessionBridge'

/** Enrich only from the earliest recorded landing of this tab before the account was created. */
export async function readSignupLanding(admin: SupabaseClient, id: unknown, userId: string, createdAt: string) {
  const sessionId = normalizeEventSessionId(id)
  const time = Date.parse(createdAt)
  if (!sessionId || !Number.isFinite(time)) return null
  try {
    const { data, error } = await admin.from('events').select('path, metadata, user_id, created_at')
      .eq('name', 'landing_session_started').eq('session_id', sessionId)
      .lte('created_at', new Date(time).toISOString()).order('created_at', { ascending: true }).limit(2)
    const first = data?.[0]
    if (error || !first || (first.user_id && first.user_id !== userId)) return null
    if (data?.[1]?.created_at === first.created_at) return null
    const path = typeof first.path === 'string' ? first.path.split(/[?#]/, 1)[0] : ''
    if (!/^\/(?!\/)/.test(path) || path.length > 256 || /[\\\s\x00-\x1f]/.test(path)) return null
    const source = first.metadata?.source
    return { sessionId, metadata: {
      signup_landing_path: path,
      signup_landing_source: typeof source === 'string' && source.trim() ? source.slice(0, 120) : null,
    } }
  } catch {
    return null
  }
}
