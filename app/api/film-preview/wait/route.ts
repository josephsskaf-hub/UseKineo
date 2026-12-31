import { NextRequest, NextResponse } from 'next/server'
import { createClient as service } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { recordedFilmEngine } from '@/lib/engineLabel'
import { esperaAtiva3112, normal3112 } from '@/lib/espera3112'
import { eventoEspera2912 } from '@/lib/esperaDoFilme2912'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
type Estimates = Record<string, number | null>
const cache = new Map<number, { until: number; estimates: Promise<Estimates> }>()
const reply = (seconds: number | null, motors?: Estimates) => NextResponse.json({ seconds, motors }, { headers: { 'Cache-Control': 'private, no-store' } })

// One bounded index range for all providers. Keep in-flight requests together too.
async function measure(duration: number): Promise<Estimates> {
  const db = service(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
  const { data, error } = await db.from('events')
    .select('motor:metadata->motor,duracao:metadata->duracao,ate_resposta_ms:metadata->ate_resposta_ms,pedido_ms:metadata->pedido_ms')
    .eq('name', eventoEspera2912)
    .gte('created_at', new Date(Date.now() - 14 * 86400000).toISOString()).order('created_at', { ascending: false }).limit(500)
  if (error) throw error
  const rows = (data ?? []).filter(row => row.duracao === duration)
  const engines = new Set(['standard'])
  for (const row of rows) {
    const id = typeof row.motor === 'string' ? recordedFilmEngine(row.motor) : null
    if (id && !id.startsWith('mixed:')) engines.add(id)
  }
  return Object.fromEntries([...engines].map(id => [id, normal3112(rows, id, duration)]))
}

export async function GET(req: NextRequest) {
  try {
    const selected = req.nextUrl.searchParams.get('motor')
    const motor = selected === 'standard' ? selected : recordedFilmEngine(selected)
    const duration = Number(req.nextUrl.searchParams.get('duration'))
    if (!motor || motor.startsWith('mixed:') || !Number.isInteger(duration) || duration < 1 || duration > 60) return reply(null)
    const { data: { user } } = await createClient().auth.getUser()
    if (!user || !esperaAtiva3112(contaDaCasaExata(user.email))) return reply(null)
    let saved = cache.get(duration)
    if (!saved || saved.until <= Date.now()) {
      saved = { estimates: measure(duration), until: Date.now() + 600_000 }
      cache.set(duration, saved)
      saved.estimates.catch(() => { if (cache.get(duration) === saved) cache.delete(duration) })
    }
    const motors = await saved.estimates
    return reply(motors[motor] ?? null, motors)
  } catch { return reply(null) }
}
