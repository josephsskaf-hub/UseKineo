import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import { shelfItem, STORY_SYNC } from '@/lib/create/storyShelf'

export const dynamic = 'force-dynamic'

function reply(status: number, data: object = {}) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

// The session is the only source of identity. Header mismatch means the user
// switched accounts in a different tab before this form could be submitted.
async function handle(req: NextRequest) {
  if (!STORY_SYNC) return reply(404)
  const kind = req.nextUrl.searchParams.get('kind')
  if (kind !== 'series' && kind !== 'character') return reply(400)
  if (req.method !== 'GET' && (req.headers.get('origin') !== req.nextUrl.origin ||
      req.headers.get('content-type')?.split(';')[0] !== 'application/json')) return reply(403)
  try {
    const db = createClient()
    const { data: { user }, error } = await db.auth.getUser()
    if (error || !user) return reply(401)
    if (req.headers.get('x-draft-owner') !== user.id) return reply(403)
    const allowed = isConfirmedFounder(user)
    const columns = 'id,revision,payload'
    const table = () => db.from('story_drafts')
    if (req.method === 'GET') {
      const { data, error } = await table().select(columns).eq('owner_id',user.id).eq('kind',kind)
        .order('updated_at',{ascending:false}).limit(50)
      if (error) return reply(503)
      return reply(200, { items: (data ?? []).map(row => shelfItem(kind,row,allowed)).filter(Boolean) })
    }
    const text = await req.text()
    if (text.length > 16000) return reply(413)
    let body: unknown
    try { body = JSON.parse(text) } catch { return reply(400) }
    const item = shelfItem(kind,body,allowed)
    if (!item) return reply(400)
    const { id, revision, payload } = item
    const row = {payload, revision:revision+1}
    const remove = req.method === 'DELETE'
    if (remove && !revision) return reply(400)
    // Conditional update/delete prevents a stale device overwriting newer edits.
    const query = revision === 0
      ? table().insert({ ...row, id, owner_id:user.id, kind })
      : (remove ? table().delete() : table().update(row))
        .eq('owner_id',user.id).eq('kind',kind).eq('id',id).eq('revision',revision)
    let result = await query.select('id').maybeSingle()
    // Concurrent new drafts may have claimed the same free slot.
    if (!revision && result.error?.code === '23505' && result.error.message?.includes('owner_id_kind_slot')) {
      result = await table().insert({ ...row, id, owner_id:user.id, kind }).select('id').maybeSingle()
    }
    if (result.error?.code === 'K5001') return reply(422)
    if (result.error?.code === 'K5002') return reply(409)
    if (result.error && result.error.code !== '23505') return reply(503)
    if (!result.data) return reply(409)
    return reply(200,{ revision:row.revision })
  } catch { return reply(503) }
}

export const GET = handle
export const PUT = handle
export const DELETE = handle
