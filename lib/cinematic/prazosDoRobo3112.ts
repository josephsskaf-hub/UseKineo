import type { SupabaseClient } from '@supabase/supabase-js'
import { CINEMATIC_CLAIM_EVENT, loadVerifiedCinematicClaim } from './claim'
import { RESERVA_VIDU_3112 } from './reservaVidu3112'
import { encerrarNoPrazo3112, prazoVidu3112 } from './prazoVidu3112'
import { finalizeSceneFailure } from './sceneFailureFinalizer'
import { writeServerEvent } from '@/lib/serverEvents'
import { encerrarLongo3112 } from './prazoLongoVidu3112'

// Só IDs na triagem. A decisão usa a versão assinada, relida imediatamente antes de agir.
export async function prazosDoRobo3112(db: SupabaseClient, secret: string) {
  if (RESERVA_VIDU_3112 === 'off') return
  const agora = Date.now(), ate = agora + 15_000
  const { data, error } = await db.from('events')
    .select('user_id,session_id').eq('name', CINEMATIC_CLAIM_EVENT).eq('metadata->>status', 'settled')
    .filter('metadata->authorized_completed_urls', 'cs', '[null]')
    .gte('created_at', new Date(agora - 100 * 60_000).toISOString())
    .lte('created_at', new Date(agora - 10 * 60_000).toISOString())
    .or('metadata->response->kling4_trial->>ativar_vidu_3112.eq.true,metadata->response->kling4_trial->vidu_3112.not.is.null,metadata->response->>ativar_vidu_3112.eq.true')
    .order('created_at', { ascending: true }).limit(30)
  if (error || !data) return
  for (const row of data.slice(0, 5)) {
    if (Date.now() >= ate) break
    if (!row.user_id || !row.session_id) continue
    const a = { db, secret, userId: row.user_id, generationId: row.session_id }
    const lida = await loadVerifiedCinematicClaim(a)
    if (Date.now() >= ate) break
    if (!lida.ok || !lida.claim || lida.claim.status !== 'settled') continue
    if (lida.claim.response?.ativar_vidu_3112) {
      await encerrarLongo3112(a, lida.claim, 'robo', undefined, ate)
      continue
    }
    if (Date.now() < prazoVidu3112(lida.claim.response)) continue
    const r = await encerrarNoPrazo3112({ ...a, claim: lida.claim, ate })
    if (Date.now() >= ate) break
    if (r.kind !== 'fallback_empty' || !r.falhaKling) continue
    const fim = await finalizeSceneFailure({ ...a, ids: r.claim.falRequestIds, models: r.claim.falModels,
      failed: [r.falhaKling], allFailed: false })
    if (fim.closed && fim.refunded > 0) await writeServerEvent({ name: 'credits_refunded', userId: a.userId,
      path: '/api/cron/finish-stranded-renders', sessionId: a.generationId,
      metadata: { render_id: r.claim.resolutionReference, amount: fim.refunded, reason: 'provider_failed_refunded',
        why: 'too_few', done: 0, total: 1, dead: 1, released: true } })
  }
}
