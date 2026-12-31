import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { REFERENCE_MAX_BYTES, sniffReferenceMime } from '@/lib/imageReference'

// Same public media bucket as imageStore. One immutable object per owner and source,
// so a later episode of the original film still finds it after the vendor URL expires.
async function lerImagem(url: string) {
  const res = await fetch(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000) })
  if (!res.ok || !res.body || Number(res.headers.get('content-length')) > REFERENCE_MAX_BYTES) return null
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > REFERENCE_MAX_BYTES) { await reader.cancel(); return null }
    chunks.push(value)
  }
  const bytes = Buffer.concat(chunks)
  const contentType = sniffReferenceMime(bytes)
  return contentType ? { bytes, contentType } : null
}

export async function folhaDoEpisodio3112(db: SupabaseClient, user: string, source: string, dry: boolean) {
  try {
    const u = new URL(source)
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return null
    const bucket = db.storage.from('renders')
    const folder = 'images/' + user + '/episodes/'
    const base = bucket.getPublicUrl(folder).data.publicUrl
    if (source.startsWith(base) && /^[a-f0-9]{64}$/.test(source.slice(base.length))) {
      return await lerImagem(source) ? { url: source, copia: 'existente' } : null
    }
    if (!/(^|\.)fal\.media$/i.test(u.hostname) || !u.pathname.startsWith('/files/')) return null
    const path = folder + createHash('sha256').update(source).digest('hex')
    const url = bucket.getPublicUrl(path).data.publicUrl
    if (await lerImagem(url).catch(() => null)) return { url, copia: 'existente' }
    const img = await lerImagem(source)
    if (!img) return null
    if (dry) return { url: source, copia: 'prevista' }
    const { error } = await bucket.upload(path, img.bytes, { contentType: img.contentType, upsert: false })
    if (!error) return { url, copia: 'feita' }
    // A concurrent request may have won the upload.
    if (await lerImagem(url).catch(() => null)) return { url, copia: 'existente' }
    return null
  } catch { return null }
}
