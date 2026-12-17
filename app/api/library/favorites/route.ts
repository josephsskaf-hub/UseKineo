import { createHash } from 'node:crypto'
import { createClient as createAdmin } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

const NAME = 'library_favorite_v1'
const PATH = '/api/library/favorites'
const PAGE = 500
const uuid = (id: unknown): id is string => typeof id === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)

// One private state record per owner + asset, following the existing account
// memory convention. No client-supplied event IDs, titles, URLs or session IDs.
function key(owner: string, asset: string) {
  const h = createHash('sha256').update(NAME + ':' + owner + ':' + asset).digest('hex')
  return h.slice(0,8)+'-'+h.slice(8,12)+'-8'+h.slice(13,16)+'-a'+h.slice(17,20)+'-'+h.slice(20,32)
}

function reply(status: number, body: object = {}) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

async function handle(req: Request) {
  const write = req.method === 'PUT'
  if (write && (req.headers.get('origin') !== new URL(req.url).origin ||
    req.headers.get('content-type')?.split(';')[0] !== 'application/json')) return reply(403)
  try {
    const db = createClient()
    const { data: { user }, error } = await db.auth.getUser()
    if (error || !user) return reply(401)
    const owner = user.id
    if (req.headers.get('x-library-owner') !== owner) return reply(403)
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !secret) return reply(503)
    const admin = createAdmin(url,secret,{auth:{persistSession:false,autoRefreshToken:false}})
    const own = () => admin.from('events').select('id,metadata')
      .eq('user_id',owner).eq('name',NAME).eq('path',PATH)
    if (!write) {
      const favorites: string[] = []
      let cursor = ''
      for (;;) {
        const query = own().order('id').limit(PAGE)
        const page = await (cursor ? query.gt('id',cursor) : query)
        if (page.error || !page.data) return reply(503)
        for (const row of page.data) {
          const asset = row.metadata?.asset
          if (row.metadata?.starred === true && uuid(asset) && row.id === key(owner,asset)) favorites.push(asset)
        }
        if (page.data.length < PAGE) break
        cursor = page.data[page.data.length-1].id
      }
      return reply(200,{owner,favorites})
    }

    const raw = await req.text()
    if (raw.length > 3200) return reply(413)
    let body
    try { body = JSON.parse(raw) } catch { return reply(400) }
    const importing = Array.isArray(body?.legacy)
    if (!importing && (!uuid(body?.id) || typeof body?.starred !== 'boolean')) return reply(400)
    const ids: string[] = importing ? body.legacy : [body.id]
    if (!ids.length || ids.length > 50 || !ids.every(uuid)) return reply(400)

    // The old list is shared across browsers' logins. Confirm every ID using
    // the signed-in client and its RLS before touching the server-side store.
    const left = new Set(ids)
    const verified = new Set<string>()
    for (const table of ['videos','images','audios']) {
      const found = await db.from(table).select('id').eq('user_id',owner).in('id',[...left])
      if (found.error) return reply(503)
      for (const row of found.data ?? []) {
        if (left.delete(row.id)) verified.add(row.id)
      }
      if (!left.size) break
    }
    if (!verified.size) return importing ? reply(200,{owner,accepted:[]}) : reply(404,{missing:true})
    const rows = [...verified].map(asset => ({
      id:key(owner,asset), user_id:owner, name:NAME, path:PATH, session_id:null,
      metadata:{asset,starred:importing || body.starred},
    }))
    // A removal is a saved 'false'. Legacy imports are insert-only so a stale
    // browser can never put back a star removed on another device.
    const saved = await admin.from('events').upsert(rows,{onConflict:'id',ignoreDuplicates:importing})
    if (saved.error) return reply(503)
    return reply(200,{owner,accepted:[...verified]})
  } catch { return reply(503) }
}

export const GET = handle
export const PUT = handle
