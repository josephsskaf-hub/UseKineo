import { traduzirVidu3112 } from './reservaVidu3112'
import { enviarVidu3112, medirVidu3112 } from './envioVidu3112'
import { submitKling4DaQueda } from './geminiNaEsteira2511'
import type { Pedido3112 } from './longoNaoCai3112'
import { reservarLongo3112, type Identidade3112 } from './tetoLongo3112'

export function forcarBloco3112(a: Identidade3112) {
  return async (index: number, entrada: Record<string, unknown>, reserva: Pedido3112) => {
    const segundos = Number(entrada.duration)
    if (traduzirVidu3112(entrada).ok && !await reservarLongo3112(a, index, segundos, true)) throw new Error('teto_longo')
    const envio = await enviarVidu3112(a, entrada, 'forcado', 0)
    const marca = { ...envio.marca, bloco: index }
    if (envio.job) return { job: envio.job, inputUsado: envio.input, marca }
    if (!marca.kling || !await reservarLongo3112(a, index, segundos)) {
      await medirVidu3112(a, { ...marca, kling: false, cost_usd: marca.vidu ? segundos * 0.095 : 0 })
      throw new Error('sem_reserva')
    }
    const requestId = await submitKling4DaQueda(reserva.model, reserva.input, { apiKey: process.env.FAL_KEY ?? '' })
    await medirVidu3112(a, marca)
    return { job: { requestId, model: reserva.model, submittedAt: new Date().toISOString() }, inputUsado: reserva.input, marca }
  }
}
