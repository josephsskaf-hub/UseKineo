import { NextRequest, NextResponse } from 'next/server'
import { createClient as service } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { recordedFilmEngine } from '@/lib/engineLabel'
import { esperaAtiva3112, normal3112 } from '@/lib/espera3112'
import { eventoEspera2912 } from '@/lib/esperaDoFilme2912'

export const dynamic = 'force-dynamic'
const cache = new Map<string, { until: number; seconds: number | null }>()
const reply = (seconds: number | null) => NextResponse.json({ seconds }, { headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(req: NextRequest) {
  try {
    const selected = req.nextUrl.searchParams.get('motor')
    const motor = selected === 'standard' ? selected : recordedFilmEngine(selected)
    const duration = Number(req.nextUrl.searchParams.get('duration'))
    if (!motor || motor.startsWith('mixed:') || !Number.isInteger(duration) || duration < 1 || duration > 60) return reply(null)
    const { data: { user } } = await createClient().auth.getUser()
    if (!user || !esperaAtiva3112(contaDaCasaExata(user.email))) return reply(null)
    const key = motor + '/' + duration
    const saved = cache.get(key)
    if (saved && saved.until > Date.now()) return reply(saved.seconds)
    const db = service(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
    const query = db.from('events')
      .select('motor:metadata->motor,duracao:metadata->duracao,ate_resposta_ms:metadata->ate_resposta_ms,pedido_ms:metadata->pedido_ms')
      .eq('name', eventoEspera2912).eq('metadata->>duracao', String(duration))
      .gte('created_at', new Date(Date.now() - 14 * 86400000).toISOString()).order('created_at', { ascending: false }).limit(500)
    const { data, error } = await (motor === 'standard' ? query : query.eq('metadata->>motor', motor))
    if (error) return reply(null)
    const seconds = normal3112(data ?? [], motor, duration)
    cache.set(key, { seconds, until: Date.now() + 300000 })
    return reply(seconds)
  } catch { return reply(null) }
}
