import { custoVidu3112, dadosVidu3112, traduzirVidu3112, type MarcaVidu } from './reservaVidu3112'
import { EnvioDoKling4Incerto, submitKling4DaQueda } from './geminiNaEsteira2511'
import { writeServerEvent } from '@/lib/serverEvents'
import { motorCaiu2812 } from './motorCaiu2812'
import { comMotivoDaRecusa2812 } from './recusaDoMotor2812'
import { pollKling4TrialVideo } from '@/lib/kling4Trial'

type Id = { generationId: string; userId: string; now?: number }
export async function medirVidu3112(a: Id, m: MarcaVidu) {
  await writeServerEvent({ name: 'reserva_vidu_3112', path: '/api/cinematic-clip-status',
    userId: a.userId, sessionId: a.generationId,
    metadata: { generation_id: a.generationId, ...dadosVidu3112(m, a.now ?? Date.now()) } }).catch(() => false)
}

export const consultarVidu3112 = (id: string) => comMotivoDaRecusa2812(fetchImpl =>
  pollKling4TrialVideo(id, { apiKey: process.env.FAL_KEY ?? '', fetchImpl, vidu3112: true }), async (url, init) => {
    const r = await fetch(url, init)
    if (r.status < 500 || String(url).endsWith('/status')) return r
    // Só o resultado de um COMPLETED com id verificado e erro estruturado é terminal.
    const corpo = await r.json().catch(() => null)
    if (!motorCaiu2812(r.status, corpo)) return r
    return { ok: false, status: 422, json: async () => corpo } as Response
  })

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
