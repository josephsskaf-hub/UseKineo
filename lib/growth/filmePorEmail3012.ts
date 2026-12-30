import { createHmac, timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { accountSuspended } from '@/lib/safety/accountSuspension'
import { nomeDoFilme } from '@/lib/library/filmName2312'

const TTL = 30 * 86400_000
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const FILM_COOKIE = 'kineo_ready'
export const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
}

function signature(id: string, owner: string, expires: number) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) return null
  return createHmac('sha256', secret)
    .update(JSON.stringify(['kineo:film-ready:play:v1', id, owner, expires])).digest('base64url')
}

export function chaveDoFilme(id: string, owner: string, now = Date.now()) {
  if (!UUID.test(id) || !UUID.test(owner)) return null
  const expires = now + TTL
  const mac = signature(id, owner, expires)
  return mac && expires + '.' + mac
}

function expiration(key: string, now: number) {
  if (!/^\d{13}\.[A-Za-z0-9_-]{43}$/.test(key)) return null
  const expires = Number(key.slice(0, 13))
  return expires > now && expires <= now + TTL ? expires : null
}

export function chaveValida(id: string, owner: string, key: string, now = Date.now()) {
  const expires = expiration(key, now)
  if (!expires || !UUID.test(id) || !UUID.test(owner)) return false
  const mac = signature(id, owner, expires)
  return !!mac && timingSafeEqual(Buffer.from(key.slice(14)), Buffer.from(mac))
}

// Only the permanent render belonging to this row or its original Creatomate file.
// Never expose the storage path (contains the owner id) or follow redirects.
function source(raw: unknown, base: string, owner: string, render: string) {
  if (typeof raw !== 'string' || typeof render !== 'string' || !/^[\w-]{1,128}$/.test(render)) return null
  let url: URL
  try { url = new URL(raw) } catch { return null }
  if (url.protocol !== 'https:' || url.username || url.password) return null
  if (url.origin === new URL(base).origin &&
      url.pathname === '/storage/v1/object/public/renders/' + owner + '/' + render + '.mp4') return url.href
  if (url.origin === 'https://f002.backblazeb2.com' && /^\/file\/creatomate-[\w-]+\/[\w-]+\.mp4$/.test(url.pathname)
      && url.pathname.endsWith('/' + render + '.mp4')) return url.href
  return null
}

// Recheck the current row and Auth ban at click, page render, playback and watch.
// No user session, editable metadata, transcript, account ID or URL sent to React.
export async function filmePorEmail(id: string, key: string | undefined, viewerId?: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !secret || !key || !UUID.test(id) || !expiration(key, Date.now())) return null
  try {
    const admin = createClient(base, secret, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (url, init) => fetch(url, { ...init, cache: 'no-store' }) },
    })
    const { data: film, error } = await admin.from('videos')
      .select('id,user_id,render_id,title,status,published_via,video_url,final_video_url')
      .eq('id', id).maybeSingle()
    if (error || !film || film.id !== id || film.status !== 'completed' ||
        film.published_via === undefined || ['quarantine', 'blocked', 'deleted'].includes(film.published_via) ||
        !chaveValida(id, film.user_id, key)) return null
    const url = source(film.final_video_url, base, film.user_id, film.render_id)
      ?? source(film.video_url, base, film.user_id, film.render_id)
    if (!url) return null
    const [account, blocked] = await Promise.all([
      admin.auth.admin.getUserById(film.user_id),
      admin.from('events').select('id').eq('user_id', film.user_id)
        .eq('name', 'content_safety_video_checked').eq('metadata->>render_id', film.render_id)
        .eq('metadata->>veredito', 'barrado').limit(1),
    ])
    if (blocked.error || !Array.isArray(blocked.data) || blocked.data.length) return null
    const user = account.data?.user
    if (account.error || !user || user.id !== film.user_id || accountSuspended(user) ||
        ('deleted_at' in user && user.deleted_at)) return null
    if (!expiration(key, Date.now())) return null
    const name = nomeDoFilme({ title: film.title ?? '' })
    const title = name && !/\S+@\S+/.test(name) ? name : 'Your film'
    return { title, url, expires: Number(key.slice(0, 13)), otherAccount: !!viewerId && viewerId !== film.user_id }
  } catch {
    return null
  }
}
