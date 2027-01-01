import { writeServerEvent } from '@/lib/serverEvents'
import type { SupabaseClient } from '@supabase/supabase-js'
import { pluginPath, pluginFilmaEnabled } from '@/lib/mcp/pluginFilma'

type Step = 'listed' | 'called' | 'logged_in' | 'confirmed' | 'filmed' | 'viewed'
type Detail = { job_id?: string; tool?: string; ok?: boolean; status?: string; motivo?: string; segundos?: number | null }

// Called after durable delivery, even when the conversation is already closed.
// A client-chosen generation prefix alone is never evidence of attribution.
export async function pluginFilmDelivered(db: SupabaseClient, userId: string, jobId: string) {
  if (!pluginFilmaEnabled() || !jobId.startsWith('gptfilm-')) return
  const { data, error } = await db.from('mcp_studio_jobs').select('dispatch')
    .eq('user_id', userId).eq('generation_id', jobId).maybeSingle()
  if (!error && data?.dispatch?.channel === 'chatgpt_plugin') {
    await pluginEvent('filmed', userId, { job_id: jobId })
  }
}

/** No script, token, prompt, media URL, e-mail, arbitrary client metadata or user agent. */
export async function pluginEvent(step: Step, userId?: string, detail: Detail = {}): Promise<void> {
  if (!pluginFilmaEnabled()) return
  const once = step === 'filmed' || step === 'viewed' || step === 'confirmed'
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    await Promise.race([
      writeServerEvent({
        name: `chatgpt_plugin_${step}`, path: pluginPath(), userId,
        metadata: { channel: 'chatgpt_plugin', ...detail },
        ...(once && detail.job_id ? { sessionId: detail.job_id, dedupeMinutes: 1440 } : {}),
      }),
      new Promise<void>((resolve) => { timer = setTimeout(resolve, 1500) }),
    ])
  } catch {
    // A missed observation must never cause a second render or invalidate login.
  } finally {
    if (timer) clearTimeout(timer)
  }
}
