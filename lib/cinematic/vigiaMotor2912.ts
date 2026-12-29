import { loadVerifiedCinematicClaim } from './claim'
import { advanceKling4TrialStatus } from '@/lib/kling4TrialAsyncStatus'
import { SILENCIO_2912 } from './motorCaiu2912'

// A aba pode sair logo após o débito. Este vigia só avança o pedido assinado.
// A montagem, o estorno e a notificação continuam exclusivos dos caminhos de hoje.
export async function vigiaMotor2912(args: Parameters<typeof loadVerifiedCinematicClaim>[0], envio: number,
  dormir = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))) {
  if (!Number.isFinite(envio)) return
  while (Date.now() - envio < 215_000) {
    const agora = Date.now()
    const ate = envio + SILENCIO_2912 - agora
    await dormir(ate > 0 ? Math.min(5000, ate) : 5000)
    const lido = await loadVerifiedCinematicClaim(args)
    if (!lido.ok || !lido.claim) return
    const claim = lido.claim
    const m = claim.response?.kling4_trial as Record<string, unknown> | undefined
    if (claim.status !== 'settled' || !m?.motor_2912 || m.motor_do_clipe !== 'gemini_omni_flash' ||
        claim.authorizedCompletedUrls.some(Boolean) || m.fallback_started) return
    const r = await advanceKling4TrialStatus({ ...args, claim })
    if (r.kind !== 'pending') return
  }
}
