// KINEO-VOLUME-DA-FALA-2612 — a cópia do som nivelado no nosso bucket: a URL da fal expira, e o filme pode ser remontado depois. Lê a duração nos mesmos bytes: som curto ou ilegível não substitui o do clipe.
import { footageAdminClient } from '@/lib/userFootage'
import type { GuardarAudio2612 } from '@/lib/cinematic/volumeDaFala2612'

const BUCKET = 'renders', MAX_BYTES = 12 * 1024 * 1024
const TAXA: Readonly<Record<number, readonly [number, number, number]>> = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] }
const KBPS_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], KBPS_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
/** Os segundos de um MP3, só pelos quadros: cada um tem de começar onde o anterior acaba, todos na mesma taxa, e juntos cobrir quase o arquivo todo [GPT e Gemini 26/12: "ID3" seguido de zeros contava como 15 s,
 *  pela conta do tamanho do arquivo]. null = não é um MP3 que toque. */
export function segundosDoMp3PorQuadros2612(b: Buffer, quadro?: (segundo: number, offset: number) => void): number | null {
  let o = b.length > 10 && b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] & 0x7f) << 21 | (b[7] & 0x7f) << 14 | (b[8] & 0x7f) << 7 | (b[9] & 0x7f)) : 0, segundos = 0, quadros = 0, taxa = 0, cobertos = 0
  const inicio = o
  while (o + 4 <= b.length) {
    if (b[o] !== 0xff || (b[o + 1] & 0xe6) !== 0xe2) break // camada 3
    const versao = (b[o + 1] >> 3) & 3, kbps = (versao === 3 ? KBPS_V1 : KBPS_V2)[b[o + 2] >> 4], hz = TAXA[versao]?.[(b[o + 2] >> 2) & 3]
    if (!kbps || !hz || (taxa && hz !== taxa)) break
    const amostras = versao === 3 ? 1152 : 576, tamanho = Math.floor((amostras / 8 * kbps * 1000) / hz) + ((b[o + 2] >> 1) & 1)
    if (o + tamanho > b.length) break
    quadro?.(segundos, o)
    taxa = hz; segundos += amostras / hz; quadros += 1; cobertos += tamanho; o += tamanho
  }
  return quadros >= 10 && cobertos >= (b.length - inicio) * 0.95 ? segundos : null // no fim cabem a etiqueta ID3v1 e um quadro cortado
}
/** WAV pelo cabeçalho, MP3 pelos quadros. null = outra coisa (página de erro, MP4, arquivo cortado). */
export function segundosDoSom2612(b: Buffer): { segundos: number; tipo: 'wav' | 'mp3' } | null {
  if (b.length > 44 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WAVE') {
    let porSegundo = 0
    for (let o = 12; o + 8 <= b.length;) {
      const id = b.toString('latin1', o, o + 4), n = b.readUInt32LE(o + 4)
      if (id === 'fmt ' && o + 24 <= b.length) porSegundo = b.readUInt32LE(o + 16)
      else if (id === 'data') return porSegundo > 0 ? { segundos: Math.min(n, b.length - o - 8) / porSegundo, tipo: 'wav' } : null
      o += 8 + n + (n & 1)
    }
    return null
  }
  const segundos = segundosDoMp3PorQuadros2612(b)
  return segundos === null ? null : { segundos, tipo: 'mp3' }
}
export const guardarFalaNivelada2612: GuardarAudio2612 = async ({ userId, nome, origem, signal }) => {
  try {
    const res = await fetch(origem, { signal: signal ?? AbortSignal.timeout(20_000), cache: 'no-store' })
    if (!res.ok) return null
    const bytes = Buffer.from(await res.arrayBuffer()), lido = bytes.length <= MAX_BYTES ? segundosDoSom2612(bytes) : null
    if (!lido || signal?.aborted) return null
    const admin = footageAdminClient(), caminho = `${userId}/${nome}.${lido.tipo}`
    const { error } = await admin.storage.from(BUCKET).upload(caminho, bytes, { contentType: lido.tipo === 'wav' ? 'audio/wav' : 'audio/mpeg', upsert: true })
    const url = error ? null : admin.storage.from(BUCKET).getPublicUrl(caminho).data?.publicUrl
    return url ? { url, segundos: lido.segundos } : null
  } catch {
    return null
  }
}
