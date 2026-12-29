import { readEditorJson } from './scenePlanning'
import { JANELA_EM_VOO_MS, type FilmeEmVooLido } from '@/lib/renders/emVoo0912'

async function read(url: string) {
  try {
    const { res, data } = await readEditorJson(signal => fetch(url, { cache: 'no-store', signal }), 5000)
    return res.ok && data && !data.degraded ? data : null
  } catch { return null }
}

/** Only the authenticated, verified generation probe can identify a finished film. */
export async function submittedFilm(id: string) {
  const d = await read('/api/compose/active?generationId=' + encodeURIComponent(id))
  if (d?.generation_id !== id) return null
  if (d.state === 'rendering') return { state: 'waiting' } as const
  if (d.state === 'failed') return { state: 'failed', content: d.motivo === 'conteudo', error: d.refunded === true ? d.error : null } as const
  if (typeof d.render_id !== 'string' || !d.render_id.trim()) return null
  if (d.state === 'none') return { state: 'composing', render: d.render_id } as const
  if (d.state === 'completed' && typeof d.video_url === 'string' && d.video_url) {
    return { state: 'done', render: d.render_id, src: d.video_url, video: typeof d.video_id === 'string' ? d.video_id : null } as const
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
