import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'

// LIMITES-2812 — teto de uso por conta em 24 h, contado em `events` (o mesmo desenho do /api/ads/voice). A linha entra antes do gasto e já conta,
// então pedidos juntos não passam do número; acima dele a linha sai, para o clique recusado não ocupar o dia seguinte.
// Sem gravar ou sem contar, deixa passar e registra no log: o teto protege o gasto, não decide quem pode usar.
export const DAILY_CAPS = {
  voice_preview_requested: 20,
  spaces_montage_requested: 40, // os clipes da montagem já foram pagos: o teto só segura uso em série
  voiceover_requested: 40,
  voiceover_prewarm_requested: 40,
} as const

export const DAILY_CAP_MESSAGE = 'Daily limit reached. Please try again tomorrow.'

export async function overDailyCap(userId: string, name: keyof typeof DAILY_CAPS, path: string): Promise<boolean> {
  const passa = (motivo: string) => { console.error(`[daily-cap] ${name} not counted: ${motivo}`); return false }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return passa('not configured')
  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const id = randomUUID()
    const gravou = await db.from('events').insert({ id, user_id: userId, name, path })
    if (gravou.error) return passa(gravou.error.message)
    const desde = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { count, error } = await db.from('events').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('name', name).gte('created_at', desde)
    if (error || typeof count !== 'number') return passa(error?.message ?? 'no count')
    if (count <= DAILY_CAPS[name]) return false
    await db.from('events').delete().eq('id', id)
    return true
  } catch (e) {
    return passa(e instanceof Error ? e.message : String(e))
  }
}
