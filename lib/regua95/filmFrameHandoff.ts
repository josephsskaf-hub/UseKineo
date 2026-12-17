import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto'
import { PIXEL_FRAMES, pickEvenly, type Frame } from '@/lib/regua95/pixelScore'

// Reuse the one-frame-per-second extraction of the final MP4. The compose URL
// may change after upload, so bind to the render, video and owner together.
// Never persist another plaintext set of URLs in nota_auto or log this packet.
export const HANDOFF_MS = 3 * 60 * 60_000
type Target = { key: string; user_id: string; render_id?: string | null }
function scope(e: Target) {
  const secret = process.env.CRON_SECRET
  if (!secret || !e.key || !e.user_id || !e.render_id) return null
  return {
    key: createHmac('sha256', secret).update('kineo/film-frame-handoff/v1').digest(),
    aad: Buffer.from(JSON.stringify([e.user_id, e.key, e.render_id])),
  }
}

function safeFrame(url: unknown): url is string {
  return typeof url === 'string' && url.length <= 700 &&
    /^https:\/\/(?:[a-z0-9-]+\.)*fal\.media\/files\/[a-zA-Z0-9_./-]+$/.test(url) && !url.includes('..')
}

export function sealFilmFrames(e: Target, images: readonly { url?: unknown; file_size?: unknown }[], now = Date.now()): string | null {
  try {
    const binding = scope(e)
    if (!binding || images.length > 120) return null
    const usable: Frame[] = []
    const seen = new Set<string>()
    images.forEach((im, t) => {
      if (!safeFrame(im?.url) || seen.has(im.url)) return
      seen.add(im.url)
      usable.push({ url: im.url, t, bytes: typeof im.file_size === 'number' && im.file_size > 0 ? im.file_size : null })
    })
    if (usable.length < PIXEL_FRAMES) return null
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', binding.key, iv)
    cipher.setAAD(binding.aad)
    const data = cipher.update(JSON.stringify({ now, frames: pickEvenly(usable, PIXEL_FRAMES) }), 'utf8')
    return Buffer.concat([iv, data, cipher.final(), cipher.getAuthTag()]).toString('base64url')
  } catch { return null }
}

export function openFilmFrames(e: Target, packet: unknown, now = Date.now()): Frame[] | null {
  try {
    const binding = scope(e)
    if (!binding || typeof packet !== 'string' || packet.length > 10000 || !/^[\w-]+$/.test(packet)) return null
    const data = Buffer.from(packet, 'base64url')
    const reader = createDecipheriv('aes-256-gcm', binding.key, data.subarray(0, 12))
    reader.setAAD(binding.aad)
    reader.setAuthTag(data.subarray(-16))
    const value = JSON.parse(Buffer.concat([reader.update(data.subarray(12, -16)), reader.final()]).toString('utf8'))
    if (!Number.isFinite(value.now) || value.now > now || now - value.now >= HANDOFF_MS) return null
    const frames: Frame[] = value.frames
    if (!Array.isArray(frames) || frames.length !== PIXEL_FRAMES ||
        !frames.every(f => safeFrame(f.url)) || new Set(frames.map(f => f.url)).size !== PIXEL_FRAMES) return null
    return frames
  } catch { return null }
}
