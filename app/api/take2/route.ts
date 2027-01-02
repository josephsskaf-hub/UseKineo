import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { accountSuspended } from '@/lib/safety/accountSuspension'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { filmCompleteAdmin } from '@/lib/filmComplete/server'
import { TAKE2_ASSINANTE_0201, take2Enabled, changeText, categories } from '@/lib/freeRedo/take2'
import { record, take } from '@/lib/freeRedo/take2Server'

export const maxDuration = 300
export const dynamic = 'force-dynamic'
const reply = (state: string, status = 200) => NextResponse.json({ state }, { status })
async function handle(req: NextRequest) {
  if (TAKE2_ASSINANTE_0201 === 'off') return reply('hidden',404)
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || accountSuspended(user)) return reply('hidden')
  const house = contaDaCasaExata(user.email)
  if (!take2Enabled(house)) return reply('hidden')
  const video = req.nextUrl.searchParams.get('video')
  if (!video || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(video)) return reply('hidden',400)
  const db = filmCompleteAdmin()
  if (!db) return reply('hidden',503)
  try {
    if (req.method === 'GET') return NextResponse.json(await take(db,user.id,video,house))
    if (req.headers.get('origin') !== req.nextUrl.origin || !req.headers.get('content-type')?.startsWith('application/json')) return reply('hidden',403)
    const body = await req.json()
    if (body?.action === 'shown' || body?.action === 'opened') {
      const { data } = await db.from('videos').select('id').eq('id',video).eq('user_id',user.id).maybeSingle()
      if (data) await record(db,user.id,video,body.action)
      return reply('ok')
    }
    const change = changeText(body?.change)
    const category = categories.includes(body?.category) ? body.category : null
    if (!change) {
      await record(db,user.id,video,'refused',{ reason: 'length' })
      return reply('invalid',422)
    }
    const result = await take(db,user.id,video,house,{ req, change, category })
    if (result.state === 'hidden') await record(db,user.id,video,'refused',{ reason: 'eligibility' })
    return NextResponse.json(result)
  } catch { return reply('retry',503) }
}
export const GET = handle
export const POST = handle
