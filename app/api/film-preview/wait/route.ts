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
const durations = [15, 30, 35, 45, 60, 90]
let cache: { until: number; estimates: Promise<Map<number, Estimates>> } | undefined
const reply = (seconds: number | null, motors?: Estimates, reads = 0) => NextResponse.json({ seconds, motors, reads }, { headers: { 'Cache-Control': 'private, no-store' } })

async function measure(db: import('@supabase/supabase-js').SupabaseClient, duration: number, since: string): Promise<Estimates> {
  const { data, error } = await db.from('events')
    .select('motor:metadata->motor,duracao:metadata->duracao,ate_resposta_ms:metadata->ate_resposta_ms,pedido_ms:metadata->pedido_ms')
    .eq('name', eventoEspera2912).eq('metadata->>duracao', String(duration))
    .gte('created_at', since).order('created_at', { ascending: false }).limit(60)
  if (error) throw error
  const rows = (data ?? []).filter(row => row.duracao === duration)
  const engines = new Set(['standard'])
  for (const row of rows) {
    const id = typeof row.motor === 'string' ? recordedFilmEngine(row.motor) : null
    if (id && !id.startsWith('mixed:')) engines.add(id)
  }
  // Every release changes the real wait: the newest films speak first, the full window only fills a gap.
  return Object.fromEntries([...engines].map(id => [id, normal3112(rows.slice(0, 20), id, duration) ?? normal3112(rows, id, duration)]))
}

async function refresh() {
  const db = service(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
  const since = new Date(Date.now() - 14 * 86400000).toISOString()
  const byDuration = new Map<number, Estimates>()
  for (const duration of durations) {
    byDuration.set(duration, await measure(db, duration, since).catch(() => ({})))
  }
  return byDuration
}

export async function GET(req: NextRequest) {
  try {
    const selected = req.nextUrl.searchParams.get('motor')
    const motor = selected === 'standard' ? selected : recordedFilmEngine(selected)
    const duration = Number(req.nextUrl.searchParams.get('duration'))
    if (!motor || motor.startsWith('mixed:') || !durations.includes(duration)) return reply(null)
    const { data: { user } } = await createClient().auth.getUser()
    if (!user || !esperaAtiva3112(contaDaCasaExata(user.email))) return reply(null)
    let reads = 0
    if (!cache || cache.until <= Date.now()) {
      reads = durations.length
      cache = { estimates: refresh(), until: Date.now() + 600_000 }
    }
    const motors: Estimates = (await cache.estimates).get(duration) ?? {}
    return reply(motors[motor] ?? null, motors, reads)
  } catch { return reply(null) }
}
