import { createClient } from '@/lib/supabase/server'
import { serviceClient } from '@/app/api/admin/_shared/db'
import { contaDaCasaExata, isInternalEmail } from '@/lib/internalAccounts'
import { paisDoRequest } from '@/lib/freeFilmPolicy'
import { PERGUNTA_DA_IA_0201 } from '@/lib/growth/pergunta0201'
import { saveSurvey, surveyState } from '@/lib/growth/perguntaServer0201'

export const dynamic = 'force-dynamic'
const reply = (step: string, landing = 'home', status = 200) =>
  Response.json({ step, landing }, { status, headers: { 'Cache-Control': 'private, no-store' } })

async function run(req?: Request) {
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !user || PERGUNTA_DA_IA_0201 === 'off' ||
      (PERGUNTA_DA_IA_0201 === 'internal' && !contaDaCasaExata(user.email))) return reply('done')
    const db = serviceClient()
    if (!db) return reply('done', 'home', 503)
    const state = await surveyState(db, user.id)
    if (!req) return reply(state.step, state.landing)
    if (!req.headers.get('content-type')?.startsWith('application/json')) return reply('done','home',400)
    const body = await req.json()
    if (body?.actor !== user.id) return reply('done','home',403)
    return reply(await saveSurvey(db, user.id, state, body, paisDoRequest(req.headers), isInternalEmail(user.email)), state.landing)
  } catch { return reply('done', 'home', 503) }
}
export function GET() { return run() }
export function POST(req: Request) { return run(req) }
