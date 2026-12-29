import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { executarProva2912 } from '@/lib/safety/executarProva2912'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 75

const headers = { 'Cache-Control': 'private, no-store' }
const fail = (status: number) => NextResponse.json({ ok: false }, { status, headers })

async function run(origem: 'cron' | 'admin') {
  const db = serviceClient()
  if (!db) return fail(503)
  const result = await executarProva2912(db, origem)
  return NextResponse.json(result, { status: result.ok ? 200 : 503, headers })
}

// GET só para o agendador autenticado. A sessão do navegador não dispara prova por navegação.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return fail(401)
  return run('cron')
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin')
  if ((origin && origin !== new URL(req.url).origin) || req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return fail(403)
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !user) return fail(401)
  if (!isAdminEmail(user.email)) return fail(403)
  return run('admin')
}
