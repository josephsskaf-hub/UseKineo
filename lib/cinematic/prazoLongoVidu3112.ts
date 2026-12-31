import { authorizeCinematicCompletedUrls, expirarLongoVidu3112, type CinematicClaim } from './claim'
import { BLOCO_PERDIDO_EVENTO_2612 } from './blocoPerdido2612'
import { prazoLongo3112 } from './longoNaoCai3112'
import { ehVidu3112 } from './reservaVidu3112'
import { cancelarReservaUmaVez3112, consultarNoPrazo3112 } from './prazoVidu3112'
import { cancelarGeminiNaFal } from './geminiNaEsteira2511'
import { CENA_RETRY_EVENT } from './sceneRetryPolicy'
import { finalizeSceneFailure } from './sceneFailureFinalizer'
import type { Identidade3112 } from './tetoLongo3112'
import { writeServerEvent } from '@/lib/serverEvents'

type Pronto = { requestId: string; model: string; url: string }

// Um recibo perdido não aparece em falRequestIds. A tentativa ainda aponta para o ID antigo.
async function venceu(a: Identidade3112, c: CinematicClaim) {
  if (Date.now() >= prazoLongo3112(c)) return true
  if (Date.now() < prazoLongo3112(c, c.falRequestIds)) return false
  const { data } = await a.db.from('events').select('metadata').eq('user_id', a.userId)
    .eq('session_id', a.generationId).eq('name', CENA_RETRY_EVENT).limit(500)
  return Date.now() >= prazoLongo3112(c, (data ?? []).filter(e => e.metadata.fase === 'envio_3112'
    && e.metadata.passo === 'vidu').map(e => e.metadata.old_request_id))
}

// A aba e a coleta normal já consultaram a fila. A passagem curta só faz essa leitura no vencimento.
export async function encerrarLongo3112(a: Identidade3112, c: CinematicClaim, via: 'aba' | 'robo',
  prontos?: Pronto[], ate?: number) {
  if (!c.response?.ativar_vidu_3112 || c.status !== 'settled' || c.authorizedCompletedUrls.every(Boolean)) return null
  const path = via === 'aba' ? '/api/cinematic-clip-status' : '/api/cron/finish-stranded-renders'
  const pendente = { closed: false, refunded: 0 }
  if (!c.response.prazo_longo_3112) {
    if (!await venceu(a, c)) return null
    const falhas = c.response.terminal_failed_jobs
    const vivos = c.falRequestIds.flatMap((id, i) => {
      const model = c.falModels[i]
      if (!id || c.authorizedCompletedUrls[i] || Array.isArray(falhas) && falhas.some(f => f.requestId === id)) return []
      const motor = ehVidu3112(model) ? 'vidu_q4' as const : model.startsWith('kling/') ? 'kling4' as const : 'omni' as const
      return [{ id, model, motor }]
    })
    if (!prontos) {
      prontos = []
      // Dividir a janela entre os blocos e reservar tempo para cancelar e estornar.
      for (const [i, p] of vivos.entries()) {
        const agora = Date.now()
        if (ate && agora >= ate - 4000) return pendente
        const limite = ate && agora + Math.floor((ate - 4000 - agora) / (vivos.length - i))
        const r = await consultarNoPrazo3112(p, limite)
        if (r.status === 'done' && r.url) prontos.push({ requestId: p.id, model: p.model, url: r.url })
      }
    }
    const novos = prontos.filter(p => !c.authorizedCompletedUrls[c.falRequestIds.indexOf(p.requestId)])
    if (novos.length) {
      const atualizado = await authorizeCinematicCompletedUrls({ ...a, completed: novos })
      if (!atualizado.ok) return pendente
      c = atualizado.claim
      if (c.authorizedCompletedUrls.every(Boolean) || !await venceu(a, c)) return null
    }
    if (ate && Date.now() >= ate - 3000) return pendente
    const fim = await expirarLongoVidu3112(a, c)
    if (!fim.ok) return pendente
    c = fim.claim
    for (const [i, p] of vivos.entries()) {
      if (c.authorizedCompletedUrls[c.falRequestIds.indexOf(p.id)]) continue
      const agora = Date.now()
      const limite = ate && agora + Math.floor((ate - 2000 - agora) / (vivos.length - i))
      await (p.motor === 'omni' ? cancelarGeminiNaFal(p.id, { apiKey: process.env.FAL_KEY ?? '', ate: limite })
        : cancelarReservaUmaVez3112(a, p.id, p.motor === 'vidu_q4', false, limite)).catch(() => false)
    }
  }
  if (ate && Date.now() >= ate) return pendente
  const fim = await finalizeSceneFailure({ ...a, ids: c.falRequestIds, models: c.falModels, allFailed: false })
  if (fim.closed && fim.refunded > 0) {
    const done = c.authorizedCompletedUrls.filter(Boolean).length, total = c.falRequestIds.length
    const evento = { userId: a.userId, sessionId: a.generationId, path }
    await writeServerEvent({ ...evento, name: BLOCO_PERDIDO_EVENTO_2612,
      metadata: { generation_id: a.generationId, prontos: done, total, devolvido: fim.refunded } })
    if (via === 'robo') await writeServerEvent({ ...evento, name: 'credits_refunded',
      metadata: { render_id: c.resolutionReference, amount: fim.refunded, reason: 'provider_failed_refunded',
        why: 'too_few', done, total, dead: total - done, released: true } })
  }
  return fim
}
