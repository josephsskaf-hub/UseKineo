import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
import { randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { caminhoDoArquivo, donoDoCaminho } from '@/lib/downloadNosso'
import { ScreeningRoom } from '@/lib/originals/room'
import { ORIGINALS_PREVIEW } from '@/lib/originals/story'

export const dynamic = 'force-dynamic'
const local = (request: NextRequest) => ORIGINALS_PREVIEW && /^((localhost|127\.0\.0\.1)(:\d+)?)$/.test(request.headers.get('host') ?? '')
const cookie = 'kineo_originals_view'
const headers = { 'Cache-Control':'no-store, private', 'Referrer-Policy':'no-referrer', 'X-Robots-Tag':'noindex, nofollow', 'X-Content-Type-Options':'nosniff' }
const fail = (status=404) => new NextResponse(null,{status,headers})
const rooms = new ScreeningRoom()
const valid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
const toJson = (data:unknown) => NextResponse.json(data,{headers})

export async function POST(req: NextRequest) {
  if (!local(req)) return fail()
  const host = req.headers.get('host')
  if (req.headers.get('origin') !== req.nextUrl.protocol + '//' + host ||
    !req.headers.get('content-type')?.startsWith('application/json')) return fail(403)
  const body = await req.json().catch(()=>null)
  if (!body || typeof body !== 'object') return fail(400)
  const {action,film,token} = body
  if (action === 'watch' || action === 'vote') {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return fail()
    const prior = req.cookies.get(cookie)?.value
    const browser = prior && /^[a-f0-9]{64}$/.test(prior) ? prior : randomBytes(32).toString('hex')
    if (action === 'vote' && (!prior || !Number.isInteger(body.vote))) return fail(400)
    const result = rooms.guest(token,browser,action === 'vote' ? body.vote : undefined)
    if (!result) return fail()
    const res = toJson(result)
    if (action === 'watch') res.cookies.set(cookie,browser,{
      httpOnly:true, secure:req.nextUrl.protocol === 'https:', sameSite:'strict', path:'/api/originals', maxAge:7*86400,
    })
    return res
  }
  if (typeof film !== 'string' || !valid.test(film)) return fail(400)
  const db = createClient()
  const {data:{user}} = await db.auth.getUser()
  if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
  if (!user) return fail(401)
  if (action === 'status') return toJson({room:rooms.status(user.id,film)})
  if (action === 'remove') return rooms.revoke(user.id,film,body.id) ? toJson({room:null}) : fail()
  if (action !== 'start' || body.consent !== true) return fail(400)
  // The browser never chooses the storage location or the owner.
  const {data:row,error} = await db.from('videos').select('final_video_url, video_url')
    .eq('id',film).eq('user_id',user.id).eq('status','completed').maybeSingle()
  if (!row || error) return fail()
  const source = row.final_video_url || row.video_url
  const key = caminhoDoArquivo(source)
  if (!key || !key.endsWith('.mp4') || !donoDoCaminho(key,user.id) ||
    new URL(source).origin !== process.env.NEXT_PUBLIC_SUPABASE_URL) return fail(422)
  const room = rooms.start(user.id,film,new URL(source).origin+'/storage/v1/object/public/renders/'+key,body.title,body.story)
  return room ? toJson({room}) : fail(409)
}

// Authorize every request (including seeks). Never redirect to a permanent URL.
export async function GET(req: NextRequest) {
  if (!local(req)) return fail()
  const source = rooms.source(req.nextUrl.searchParams.get('id') ?? '',req.cookies.get(cookie)?.value ?? '')
  if (!source) return fail()
  const range = req.headers.get('range')
  if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return fail(416)
  const response = await fetch(source,{
    headers:range ? {Range:range} : {}, redirect:'error', cache:'no-store', signal:req.signal,
  }).catch(()=>null)
  if (!response || ![200,206].includes(response.status)) return fail(response?.status === 416 ? 416 : 502)
  const out = new Headers(headers)
  out.set('Content-Type','video/mp4')
  out.set('Cross-Origin-Resource-Policy','same-origin')
  for (const key of ['content-length','content-range','accept-ranges']) {
    const value = response.headers.get(key)
    if (value) out.set(key,value)
  }
  return new NextResponse(response.body,{status:response.status,headers:out})
}
