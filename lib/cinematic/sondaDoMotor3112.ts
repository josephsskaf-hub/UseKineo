import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { cancelarGeminiNaFal, pollGeminiTrialVideo, submitGeminiTrialVideo, type EntradaDoGemini } from './geminiNaEsteira2511'
import { falhaOmni3112, lerSinais3112, SONDA_3112 } from './ondaDoMotor3112'

const MIN = 60_000
const entrada: EntradaDoGemini = {
  image_urls: ['https://www.usekineo.com/kids-cartoon/dino.webp'],
  prompt: 'The cartoon dinosaur blinks slowly. Static camera, soft daylight.',
  duration: 3, resolution: '720p', aspect_ratio: '9:16',
}
type Registro = {
  dia: string; tentativas: number; diaAcertos?: string; acertos: number; inicio: number; envio: number
  estado: 'enviando' | 'voo' | 'ok' | 'falha' | 'inconclusiva'
  recibo?: string; erro?: string
}
const diaUTC = (t: number) => new Date(t).toISOString().slice(0, 10)

// Cada tentativa tem exatamente uma sucessora possível, mesmo na virada UTC.
// O INSERT é a trava. O estado 'enviando' já ocupa a vaga antes do POST.
function chave(anterior?: string) {
  const h = createHash('sha256').update(SONDA_3112 + ':' + (anterior ?? 'primeira')).digest('hex')
  return [h.slice(0,8), h.slice(8,12), h.slice(12,16), h.slice(16,20), h.slice(20,32)].join('-')
}

export async function sondar3112(db: SupabaseClient, apiKey: string) {
  const agora = Date.now()
  const leitura = await lerSinais3112(db, agora)
  if (!leitura || !apiKey) return 'indisponivel'
  if (leitura.desde === null && !leitura.pendente) return 'normal'

  const { data: anterior, error } = await db.from('events').select('id,created_at,metadata')
    .eq('name', SONDA_3112).order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (error) return 'indisponivel'
  const m = anterior?.metadata as Registro | undefined
  const fim = Date.parse(anterior?.created_at)
  if (anterior && (!m || !Number.isFinite(fim) || !Number.isFinite(m.envio) || !Number.isInteger(m.tentativas) ||
      !Number.isInteger(m.acertos) || m.dia !== diaUTC(m.envio))) return 'indisponivel'
  // Outra execução já avançou entre as leituras. Não agir sobre uma foto antiga.
  if ((leitura.sonda || fim >= agora - 180 * MIN) &&
      (anterior?.id !== leitura.sonda || m?.estado !== leitura.estado)) return 'concorrente'

  const salvar = async (id: string, antes: Registro, depois: Registro, hora: number) => {
    const r = await db.from('events').update({ metadata: depois, created_at: new Date(hora).toISOString() })
      .eq('id', id).eq('name', SONDA_3112).eq('metadata->>estado', antes.estado).select('id').maybeSingle()
    return !r.error && r.data?.id === id
  }
  if (m && (m.estado === 'enviando' || m.estado === 'voo')) {
    const vence = m.envio + 4 * MIN
    const r = m.recibo && agora < vence ? await pollGeminiTrialVideo(m.recibo, { apiKey }) : null
    const hora = Date.now()
    const expirou = hora >= vence
    if (!expirou && r?.status !== 'failed' && r?.status !== 'done') return 'aguardando'
    const { recibo, ...base } = m
    const resultado: Registro = { ...base, estado: 'inconclusiva' }
    if (!expirou && r?.status === 'done' && r.url) {
      resultado.estado = 'ok'
      // Uma tentativa às 23:59 UTC pode terminar no dia seguinte.
      resultado.diaAcertos = diaUTC(hora)
      if (resultado.diaAcertos !== m.dia) resultado.acertos = 0
      resultado.acertos++
    } else if (!expirou && r?.status === 'failed' && falhaOmni3112(r.erro)) {
      resultado.estado = 'falha'
      resultado.erro = r.erro.slice(0, 8)
    }
    if (expirou && recibo) await cancelarGeminiNaFal(recibo, { apiKey }).catch(() => false)
    if (!await salvar(anterior!.id, m, resultado, hora)) return 'concorrente'
    return resultado.estado
  }

  if (leitura.desde === null) return 'normal'
  const intervalo = agora - leitura.desde >= 60 * MIN ? 8 : 4
  if (m && m.estado !== 'ok' && fim >= leitura.desde && agora - fim < intervalo * MIN) return 'intervalo'
  const dia = diaUTC(agora)
  const tentativas = m?.dia === dia ? m.tentativas : 0
  const acertos = m && (m.diaAcertos ?? m.dia) === dia ? m.acertos : 0
  if (acertos >= 8 || tentativas >= 200) return 'teto'
  const id = chave(anterior?.id)
  const reserva: Registro = { dia, tentativas: tentativas + 1, acertos, inicio: leitura.desde, envio: agora, estado: 'enviando' }
  const inseriu = await db.from('events').insert({ id, name: SONDA_3112, path: '/api/cron/sonda-do-motor',
    metadata: reserva, created_at: new Date(agora).toISOString() })
  if (inseriu.error) return inseriu.error.code === '23505' ? 'concorrente' : 'indisponivel'
  const job = await submitGeminiTrialVideo(entrada, { apiKey }).catch(() => null)
  // Recibo incerto ou processo morto: nunca repetir o envio. A próxima rodada respeita os quatro minutos.
  if (!job) return 'sem_recibo'
  if (!await salvar(id, reserva, { ...reserva, estado: 'voo', recibo: job.requestId }, agora)) {
    await cancelarGeminiNaFal(job.requestId, { apiKey }).catch(() => false)
    return 'indisponivel'
  }
  return 'enviada'
}
