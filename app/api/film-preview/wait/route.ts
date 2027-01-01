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
let cache: { until: number; estimates: Promise<{ byDuration: Map<number, Estimates>; reads: number }> } | undefined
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

// The server's own clock: from the accepted order to the finished film. The browser's timeline only reaches us
// when the tab stays open to the end, so it is far too rare to set expectations.
async function delivered(db: import('@supabase/supabase-js').SupabaseClient, since: string) {
  let reads = 1
  const { data: claims, error } = await db.from('events').select('session_id,created_at,duration:metadata->response->duration')
    .eq('name', 'cinematic_submission_claim').eq('metadata->>status', 'settled').gte('created_at', since)
    .order('created_at', { ascending: false }).limit(120)
  const films: { duration: number; seconds: number }[] = []
  if (error || !claims?.length) return { films, reads }
  reads++
  const { data: composes } = await db.from('events').select('session_id,render:metadata->>render_id')
    .eq('name', 'compose_submission_claim').in('session_id', claims.map(c => c.session_id)).limit(240)
  const renders = new Map((composes ?? []).map(c => [c.session_id, c.render]))
  const ids = [...renders.values()].filter(r => typeof r === 'string' && r)
  if (!ids.length) return { films, reads }
  reads++
  const { data: videos } = await db.from('videos').select('render_id,created_at').in('render_id', ids).limit(240)
  const ready = new Map((videos ?? []).map(v => [v.render_id, Date.parse(v.created_at)]))
  for (const c of claims) {
    const seconds = (ready.get(renders.get(c.session_id)) ?? NaN) - Date.parse(c.created_at)
    if (Number.isFinite(c.duration) && seconds > 0 && seconds < 3.6e6) films.push({ duration: Number(c.duration), seconds: seconds / 1000 })
  }
  return { films, reads }
}

// Newest 20 films of the same kind. Longer films are rarer, so they share one pool; a small pool answers with its slowest film.
function typical(films: { duration: number; seconds: number }[], duration: number) {
  const times = films.filter(f => duration > 15 ? f.duration > 15 : f.duration <= 15).slice(0, 20).map(f => f.seconds).sort((a, b) => a - b)
  return times.length < 3 ? null : Math.ceil(times[times.length < 8 ? times.length - 1 : Math.ceil(times.length * 0.75) - 1])
}

async function refresh() {
  const db = service(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
  const since = new Date(Date.now() - 14 * 86400000).toISOString()
  const byDuration = new Map<number, Estimates>()
  for (const duration of durations) {
    byDuration.set(duration, await measure(db, duration, since).catch(() => ({})))
  }
  const { films, reads } = await delivered(db, new Date(Date.now() - 7 * 86400000).toISOString()).catch(() => ({ films: [], reads: 1 }))
  for (const duration of durations) {
    const seconds = typical(films, duration)
    if (seconds !== null) byDuration.set(duration, { ...byDuration.get(duration), standard: seconds, omni: seconds })
  }
  return { byDuration, reads: durations.length + reads }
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
      cache = { estimates: refresh(), until: Date.now() + 600_000 }
      reads = (await cache.estimates).reads
    }
    const motors: Estimates = (await cache.estimates).byDuration.get(duration) ?? {}
    return reply(motors[motor] ?? null, motors, reads)
  } catch { return reply(null) }
}
