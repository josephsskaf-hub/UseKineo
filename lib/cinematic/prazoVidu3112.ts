import { authorizeCinematicCompletedUrls, expirarFilmeVidu3112, transicaoMotor2912, type CinematicClaim } from './claim'
import { RESERVA_VIDU_3112, custoVidu3112, ehVidu3112, type MarcaVidu } from './reservaVidu3112'
import { acertarTeto2912, cancelarKling2912, usaTeto2912, type Motor2912 } from './motorCaiu2912'
import { GEMINI_TETO_FILA_MS, cancelarGeminiNaFal } from './geminiNaEsteira2511'
import { id3112, type Identidade3112 } from './tetoLongo3112'
import { KLING4_TRIAL_TIMEOUT_MS, pollKling4TrialVideo } from '../kling4Trial'
import { K4_ESPERA_EXTRA_MS } from '../kling4TrialReserva1911'
import { gravarSeloDoFilmeGratis2511 } from '@/lib/kling4TrialBudget'
import type { Kling4TrialAdvance } from '../kling4TrialAsyncStatus'
import { writeServerEvent } from '@/lib/serverEvents'

type Args = Identidade3112 & { claim: CinematicClaim; now?: number; ate?: number }
type Motor = 'omni' | 'vidu_q4' | 'kling4'
type Pedido = { id: string; motor: Motor }
const limite = Math.min(GEMINI_TETO_FILA_MS, KLING4_TRIAL_TIMEOUT_MS + K4_ESPERA_EXTRA_MS, 720_000)

export function prazoVidu3112(response: Record<string, unknown> | null | undefined) {
  const m = response?.kling4_trial as Record<string, unknown> | undefined
  if (RESERVA_VIDU_3112 === 'off' || response?.duration !== 15 || m?.engine_used !== 'kling4' ||
      (!m.vidu_3112 && !m.ativar_vidu_3112) || m.fallback_started) return Infinity
  const inicio = Date.parse(String(m.primeiro_envio_3112 ?? m.submitted_at))
  return Number.isFinite(inicio) ? inicio + limite : Infinity
}

// A tentativa dos oito minutos e a rodada final compartilham o mesmo ID.
export async function cancelarReservaUmaVez3112(a: Identidade3112, id: string, vidu: boolean, confirmar = true, ate?: number) {
  const r = await a.db.from('events').insert({ id: id3112(a, 0, 'cancelar_reserva', id),
    name: 'cancelamento_reserva_3112', path: '/api/cinematic-clip-status',
    user_id: a.userId, session_id: a.generationId, metadata: { vidu } })
  if (r.error) return false
  return cancelarKling2912(id, vidu, confirmar, ate)
}

function pedidos(c: CinematicClaim, motor?: Motor2912): Pedido[] {
  const id = c.falRequestIds[0]!
  if (ehVidu3112(c.falModels[0])) return [{ id, motor: 'vidu_q4' }]
  if (c.falModels[0].startsWith('kling/v4/')) return [{ id, motor: 'kling4' }]
  const lista: Pedido[] = []
  const chance = motor?.segundaChance
  if (!chance || chance.estado === 'aceito') lista.push({ id: chance ? chance.id : id, motor: 'omni' })
  if (motor?.kling && !(chance?.estado === 'aceito' && chance.klingFalhou)) {
    lista.push({ id: motor.kling, motor: motor.vidu?.id === motor.kling ? 'vidu_q4' : 'kling4' })
  }
  return lista
}

// Uma última leitura limitada, sem reenvio. O leitor confere o ID e exige HTTPS.
export function consultarNoPrazo3112(p: Pedido, ate?: number) {
  const sinal = AbortSignal.timeout(ate ? Math.max(1, Math.min(3000, ate - Date.now())) : 3000)
  const rota = p.motor === 'omni' ? 'google/gemini-omni-flash' : p.motor === 'vidu_q4' ? 'fal-ai/vidu' : 'kling/v4'
  return pollKling4TrialVideo(p.id, { apiKey: process.env.FAL_KEY ?? '',
    fetchImpl: (url, init) => fetch(String(url).replace('/kling/v4/', '/' + rota + '/'), { ...init, signal: sinal }) })
}

export async function encerrarNoPrazo3112(a: Args): Promise<Kling4TrialAdvance> {
  const c = a.claim, id = c.falRequestIds[0]!
  const m = c.response!.kling4_trial as Record<string, unknown>
  const falha = (claim: CinematicClaim): Kling4TrialAdvance => ({ kind: 'fallback_empty', claim,
    falhaKling: { requestId: id, model: c.falModels[0] } })
  const pendente = { kind: 'pending' as const, claim: c }
  if (!id || c.status !== 'settled' || m.original_request_id !== id) return pendente
  if (c.authorizedCompletedUrls[0]) return { kind: 'kling_done', claim: c, url: c.authorizedCompletedUrls[0] }
  if (m.prazo_final_3112) return falha(c)
  const motor = m.motor_2912 as Motor2912 | undefined
  const v = m.vidu_3112 as MarcaVidu | undefined
  const tentativas = pedidos(c, motor)
  const lidos = await Promise.all(tentativas.map(async p => ({ ...p, ...await consultarNoPrazo3112(p, a.ate) })))
  if (a.ate && Date.now() >= a.ate - 3000) return pendente
  const pronto = lidos.find(p => p.status === 'done' && p.url)
  const custo = v?.cost_usd ?? custoVidu3112({ caminho: 'queda', inicio: 0, segundos: 15,
    omni: motor?.reenvio === 'aceito' || motor?.reenvio === 'incerto' ? 2 : 1, vidu: false, kling: false }).cost_usd
  const salvo = pronto?.url
    ? motor && c.falModels[0].startsWith('google/')
      ? await transicaoMotor2912(a, { ...motor, vencedor: pronto.motor }, { url: pronto.url })
      : await authorizeCinematicCompletedUrls({ ...a, completed: [{ requestId: id, model: c.falModels[0], url: pronto.url }] })
    : await expirarFilmeVidu3112(a, custo)
  if (!salvo.ok) return pendente
  // Apenas o dono da transição pede cancelamento. Não há espera por mudança de estado.
  for (const [i, p] of lidos.entries()) {
    if (p.status === 'failed' || p.status === 'done') continue
    const agora = Date.now()
    const ate = a.ate && agora + Math.floor((a.ate - 2000 - agora) / (lidos.length - i))
    await (p.motor === 'omni' ? cancelarGeminiNaFal(p.id, { apiKey: process.env.FAL_KEY ?? '', ate })
      : cancelarReservaUmaVez3112(a, p.id, p.motor === 'vidu_q4', false, ate)).catch(() => false)
  }
  if (usaTeto2912(m)) await acertarTeto2912(a, !v ? 'omni' : v.omni || v.kling ? 'both' : 'kling4')
  if (pronto?.url) {
    await gravarSeloDoFilmeGratis2511(a.db, { userId: a.userId, jobId: a.generationId, marker: salvo.claim.response?.kling4_trial })
    return { kind: 'kling_done', claim: salvo.claim, url: pronto.url }
  }
  await writeServerEvent({ name: 'reserva_vidu_3112', userId: a.userId, sessionId: a.generationId,
    path: '/api/cinematic-clip-status', metadata: { generation_id: a.generationId, caminho: v?.caminho ?? 'queda',
      fim: 'falha_tecnica', motivo: 'prazo_final', custo_perdido_usd: custo, caiu_no_kling: !!v?.kling,
      dia_envio: new Date(prazoVidu3112(c.response) - limite).toISOString().slice(0,10) } }).catch(() => false)
  return falha(salvo.claim)
}
