import { custoVidu3112, dadosVidu3112, traduzirVidu3112, type MarcaVidu } from './reservaVidu3112'
import { cancelarGeminiNaFal, pollGeminiTrialVideo, EnvioDoKling4Incerto, submitKling4DaQueda } from './geminiNaEsteira2511'
import { writeServerEvent } from '@/lib/serverEvents'
import { motorCaiu2812 } from './motorCaiu2812'
import { comMotivoDaRecusa2812 } from './recusaDoMotor2812'
import { KLING4_TRIAL_TIMEOUT_MS, pollKling4TrialVideo } from '@/lib/kling4Trial'

type Id = { generationId: string; userId: string; now?: number }
export async function medirVidu3112(a: Id, m: MarcaVidu) {
  await writeServerEvent({ name: 'reserva_vidu_3112', path: '/api/cinematic-clip-status',
    userId: a.userId, sessionId: a.generationId,
    metadata: { generation_id: a.generationId, ...dadosVidu3112(m, a.now ?? Date.now()) } }).catch(() => false)
}

// A corrida Vidu exige o mesmo recibo no status, no resultado e no cancelamento.
export function consultarOmniVidu3112(id: string) {
  return pollGeminiTrialVideo(id, { apiKey: process.env.FAL_KEY ?? '', fetchImpl: async (url, init) => {
    const r = await fetch(url, init)
    const status = String(url).endsWith('/status')
    if (!r.ok && (status || r.status < 500 && r.status !== 400 && r.status !== 422)) return r
    const b = await r.json()
    if (b?.request_id !== undefined && b.request_id !== id) return { ok: false, status: 404 } as Response
    if (status && b?.request_id === id && ['CANCELED', 'CANCELLED'].includes(b.status)) b.status = 'FAILED'
    return { ok: r.ok, status: r.status, json: async () => b } as Response
  } })
}

export function cancelarOmniVidu3112(id: string) {
  return cancelarGeminiNaFal(id, { apiKey: process.env.FAL_KEY ?? '', fetchImpl: async (url, init) => {
    const r = await fetch(url, init)
    if (!r.ok) return r
    const b = await r.json()
    return { ok: b?.request_id === id && ['CANCELED', 'CANCELLED'].includes(b.status) } as Response
  } })
}

// Só um resultado legível do próprio pedido, após COMPLETED, prova vídeo ausente.
// A consulta comum confere os IDs. Erros de transporte nunca viram falha do trabalho.
export async function consultarReserva3112(id: string, idade: number, vidu: boolean, falhaEstruturada = vidu) {
  let vazio = false, vivo = false, cancelado = false, falhaDoMotor = false
  const p = await comMotivoDaRecusa2812(fetchImpl =>
    pollKling4TrialVideo(id, { apiKey: process.env.FAL_KEY ?? '', fetchImpl }), async (url, init) => {
      const alvo = vidu ? String(url).replace('/kling/v4/requests/', '/fal-ai/vidu/requests/') : url
      const r = await fetch(alvo, init)
      if (!r.ok && ![400, 422, 504].includes(r.status)) return r
      const b = await r.json().catch(() => null)
      if (!r.ok && b?.request_id !== undefined && b.request_id !== id) throw new Error('reserva_id_divergente')
      // O 504 estruturado do motor só vale no resultado do ID já concluído.
      if (!r.ok && falhaEstruturada && r.status === 504 && !String(url).endsWith('/status')) {
        falhaDoMotor = !!motorCaiu2812(r.status, b)
      }
      if (r.ok && String(url).endsWith('/status')) {
        vivo = b?.request_id === id && ['IN_QUEUE','IN_PROGRESS'].includes(b.status)
        cancelado = b?.request_id === id && ['CANCELED','CANCELLED'].includes(b.status)
      } else if (b && typeof b === 'object' && !Array.isArray(b) && r.status === 200 &&
          (b.request_id === undefined || b.request_id === id) && !b.video?.url && !b.output?.video?.url) {
        vazio = idade >= KLING4_TRIAL_TIMEOUT_MS
      }
      return { ok: r.ok, status: r.status, json: async () => b } as Response
    })
  if (vazio || cancelado || falhaDoMotor) return { ...p, status: 'failed' as const, vivo: false, cancelado }
  return { ...p, vivo, cancelado }
}

export async function enviarVidu3112(a: Id, entrada: unknown, caminho: MarcaVidu['caminho'], omni: number, onPost?: () => void) {
  const inicio = a.now ?? Date.now()
  const base = { caminho, inicio, segundos: Number((entrada as { duration: number }).duration), omni, vidu: false, kling: false }
  const t = traduzirVidu3112(entrada)
  if (!t.ok) return { marca: custoVidu3112({ ...base, motivo: t.motivo, kling: true }) }
  const { model, input } = t.pedido
  try {
    onPost?.()
    const id = await submitKling4DaQueda(model, input, { apiKey: process.env.FAL_KEY ?? '' })
    return { marca: custoVidu3112({ ...base, vidu: true, id }), input,
      job: { model, requestId: id, submittedAt: new Date(inicio).toISOString() } }
  } catch (e) {
    const recusa = e instanceof EnvioDoKling4Incerto && !e.ambiguo
    const conteudo = e instanceof EnvioDoKling4Incerto && e.conteudo
    return { marca: custoVidu3112({ ...base, fim: conteudo ? 'conteudo' : 'falha_tecnica',
      motivo: recusa ? 'recusado' : 'incerto', vidu: !recusa, kling: recusa && !conteudo }) }
  }
}
