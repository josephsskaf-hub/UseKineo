// KINEO-VOLUME-DA-FALA-2612 — a cópia do som nivelado no nosso bucket: a URL da fal expira, e o filme pode ser remontado depois.
import { footageAdminClient } from '@/lib/userFootage'
import type { GuardarAudio2612 } from '@/lib/cinematic/volumeDaFala2612'

const BUCKET = 'renders', MAX_BYTES = 12 * 1024 * 1024
export const guardarFalaNivelada2612: GuardarAudio2612 = async ({ userId, nome, origem }) => {
  try {
    const res = await fetch(origem, { signal: AbortSignal.timeout(20_000), cache: 'no-store' })
    if (!res.ok) return null
    const bytes = new Uint8Array(await res.arrayBuffer())
    if (bytes.byteLength < 1000 || bytes.byteLength > MAX_BYTES) return null
    const wav = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46, admin = footageAdminClient(), caminho = `${userId}/${nome}.${wav ? 'wav' : 'mp3'}`
    const { error } = await admin.storage.from(BUCKET).upload(caminho, bytes, { contentType: wav ? 'audio/wav' : 'audio/mpeg', upsert: true })
    return error ? null : admin.storage.from(BUCKET).getPublicUrl(caminho).data?.publicUrl ?? null
  } catch {
    return null
  }
}
