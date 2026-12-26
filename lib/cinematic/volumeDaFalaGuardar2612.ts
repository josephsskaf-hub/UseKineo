// KINEO-VOLUME-DA-FALA-2612 — a cópia do som nivelado no nosso bucket: a URL da fal expira, e o filme pode ser remontado depois. Lê a duração nos mesmos bytes: som curto ou ilegível não substitui o do clipe.
import { footageAdminClient } from '@/lib/userFootage'
import { estimateMp3DurationSeconds } from '@/lib/compose'
import type { GuardarAudio2612 } from '@/lib/cinematic/volumeDaFala2612'

const BUCKET = 'renders', MAX_BYTES = 12 * 1024 * 1024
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
  const mp3 = b.length > 1000 && (b.toString('latin1', 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) // camada 3
  return mp3 ? { segundos: estimateMp3DurationSeconds(b), tipo: 'mp3' } : null
}
export const guardarFalaNivelada2612: GuardarAudio2612 = async ({ userId, nome, origem }) => {
  try {
    const res = await fetch(origem, { signal: AbortSignal.timeout(20_000), cache: 'no-store' })
    if (!res.ok) return null
    const bytes = Buffer.from(await res.arrayBuffer()), lido = bytes.length <= MAX_BYTES ? segundosDoSom2612(bytes) : null
    if (!lido) return null
    const admin = footageAdminClient(), caminho = `${userId}/${nome}.${lido.tipo}`
    const { error } = await admin.storage.from(BUCKET).upload(caminho, bytes, { contentType: lido.tipo === 'wav' ? 'audio/wav' : 'audio/mpeg', upsert: true })
    const url = error ? null : admin.storage.from(BUCKET).getPublicUrl(caminho).data?.publicUrl
    return url ? { url, segundos: lido.segundos } : null
  } catch {
    return null
  }
}
