import { readEditorJson } from './scenePlanning'
import { JANELA_EM_VOO_MS, type FilmeEmVooLido } from '@/lib/renders/emVoo0912'

async function read(url: string) {
  try {
    const { res, data } = await readEditorJson(signal => fetch(url, { cache: 'no-store', signal }), 5000)
    return res.ok && data && !data.degraded ? data : null
  } catch { return null }
}

// Only a complete pair from the owned, delivered row can replace player evidence.
// Never use the requested duration or the pending claim's quality for this pair.
export function storedDelivery(d: Record<string, unknown> | null) {
  if (d?.state !== 'completed' || typeof d.owner_id !== 'string' || !d.owner_id ||
      typeof d.video_id !== 'string' || !d.video_id || typeof d.render_id !== 'string' || !d.render_id ||
      typeof d.quality_mode !== 'string' || !d.quality_mode.trim() ||
      typeof d.duration !== 'number' || !Number.isFinite(d.duration) || Math.round(d.duration) <= 0) return null
  return { owner: d.owner_id, video: d.video_id, render: d.render_id, quality: d.quality_mode, seconds: Math.round(d.duration) }
}

// A restored render may finish via /status instead of the active probe.
export async function readStoredDelivery(render: string) {
  return storedDelivery(await read('/api/compose/active?renderId=' + encodeURIComponent(render)))
}

/** Only the authenticated, verified generation probe can identify a finished film. */
export async function submittedFilm(id: string, owner: string, source: 'reload' | 'post' = 'reload') {
  if (!owner) return null
  const d = await read('/api/compose/active?generationId=' + encodeURIComponent(id))
  if (d?.generation_id !== id || (d.owner_id != null && d.owner_id !== owner)) return null
  if (d.state === 'removed' || (source === 'reload' && d.state === 'none' && d.render_id)) return { state: 'removed' } as const
  if (source === 'reload' && d.state === 'none' && d.missing === true) return { state: 'missing' } as const
  if (d.state === 'rendering') return { state: 'waiting', starting: d.starting !== false && d.assembling !== true, slow: d.slow === true } as const
  if (d.state === 'failed') return { state: 'failed', content: d.motivo === 'conteudo', error: d.refunded === true ? d.error : null } as const
  if (typeof d.render_id !== 'string' || !d.render_id.trim()) return null
  if (d.state === 'none') return { state: 'composing', render: d.render_id } as const
  if (d.state === 'completed' && typeof d.video_url === 'string' && d.video_url) {
    if (d.owner_id !== owner) return null
    return { state: 'done', title: typeof d.title === 'string' ? d.title.trim() : '', delivery: storedDelivery(d), render: d.render_id, src: d.video_url, video: typeof d.video_id === 'string' ? d.video_id : null } as const
  }
  return null
}

/** Another attempt can only lead back to the same account's recent, in-flight trial.
 * A plan restriction, a zero-use trial or ambiguous concurrent jobs are not proof. */
export async function recentTrialFilm(gate: Record<string, unknown>): Promise<string | null> {
  if (gate.reason !== 'trial_credits_spent' && !(gate.reason === 'trial_ended' &&
    typeof gate.trialCreditsUsed === 'number' && gate.trialCreditsUsed > 0)) return null
  const d = await read('/api/renders/in-flight')
  if (!Array.isArray(d?.films)) return null
  const films = d.films.filter((f: FilmeEmVooLido) => {
    const age = Date.now() - Date.parse(f?.started_at)
    return age >= 0 && age < JANELA_EM_VOO_MS && (f.stage === 'scenes' || f.stage === 'final_cut') &&
      typeof f.id === 'string' && /^[\w-]{8,100}$/.test(f.id)
  })
  return films.length === 1 ? films[0].id : null
}
