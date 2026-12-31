import type { SupabaseClient } from '@supabase/supabase-js'
import { CINEMATIC_CLAIM_EVENT, loadVerifiedCinematicClaim } from './claim'
import { RESERVA_VIDU_3112 } from './reservaVidu3112'
import { encerrarNoPrazo3112, prazoVidu3112 } from './prazoVidu3112'
import { finalizeSceneFailure } from './sceneFailureFinalizer'
import { writeServerEvent } from '@/lib/serverEvents'

// O cron é por minuto. Uma aba recém-fechada ainda tem batimento por 90 s.
// Esta passagem usa a assinatura e o mutex por filme, inclusive com outra montagem em andamento.
export async function prazosDoRobo3112(db: SupabaseClient, secret: string,
  dormir = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))) {
  if (RESERVA_VIDU_3112 === 'off') return
  const agora = Date.now()
  const { data, error } = await db.from('events')
    .select('user_id,session_id,metadata').eq('name', CINEMATIC_CLAIM_EVENT).eq('metadata->>status', 'settled')
    .gte('created_at', new Date(agora - 100 * 60_000).toISOString())
    .or('metadata->response->kling4_trial->>ativar_vidu_3112.eq.true,metadata->response->kling4_trial->vidu_3112.not.is.null')
    .limit(200)
  if (error || !data) return
  const fila = data.map(row => ({ row, prazo: prazoVidu3112(row.metadata?.response) }))
    .filter(x => x.prazo <= agora + 50_000 && !x.row.metadata?.authorized_completed_urls?.[0])
    .sort((a, b) => a.prazo - b.prazo)
  for (const { row, prazo } of fila) {
    if (Date.now() - agora > 80_000) break
    if (!row.user_id || !row.session_id) continue
    const falta = prazo - Date.now()
    if (falta > 0) await dormir(falta)
    const a = { db, secret, userId: row.user_id, generationId: row.session_id }
    const lida = await loadVerifiedCinematicClaim(a)
    if (!lida.ok || !lida.claim || lida.claim.status !== 'settled' ||
        Date.now() < prazoVidu3112(lida.claim.response)) continue
    const r = await encerrarNoPrazo3112({ ...a, claim: lida.claim })
    if (r.kind !== 'fallback_empty' || !r.falhaKling) continue
    const fim = await finalizeSceneFailure({ ...a, ids: r.claim.falRequestIds, models: r.claim.falModels,
      failed: [r.falhaKling], allFailed: false })
    if (fim.closed && fim.refunded > 0) await writeServerEvent({ name: 'credits_refunded', userId: a.userId,
      path: '/api/cron/finish-stranded-renders', sessionId: a.generationId,
      metadata: { render_id: r.claim.resolutionReference, amount: fim.refunded, reason: 'provider_failed_refunded',
        why: 'too_few', done: 0, total: 1, dead: 1, released: true } })
  }
}
