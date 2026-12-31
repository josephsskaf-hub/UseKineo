// GET /api/film-preview/first?g=<geração> → { fotos: [{ cena, url }], fora: [url] }: as fotos do próprio filme que já passaram na conferência, enquanto o pedido
// ainda está sendo feito (lib/growth/fotosDaEspera2712.ts). Só quem fez o pedido lê. Só leitura: não gera, não cobra, não grava.
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { FOTOS_DA_ESPERA_2712, fotosAprovadas2712, OUVE_A_HISTORIA_2912, type Historia2912 } from '@/lib/growth/fotosDaEspera2712'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 10

const diz = (fotos: unknown[], status = 200, fora: string[] = [], historia?: Historia2912 | null) => NextResponse.json({ fotos, fora, ...(historia ? { historia } : {}) }, { status, headers: { 'Cache-Control': 'private, no-store, max-age=0' } })

export async function GET(req: NextRequest) {
  try {
    const g = req.nextUrl.searchParams.get('g') ?? ''
    if (!FOTOS_DA_ESPERA_2712 || !/^[0-9a-f-]{16,64}$/i.test(g)) return diz([], 400)
    const { data: { user } } = await createClient().auth.getUser()
    if (!user) return diz([], 401)
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, chave = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !chave) return diz([], 503)
    const db = createServiceClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } })
    // Em paralelo com as fotos, fora do caminho do despacho e da montagem.
    const line = req.headers?.get('X-Story-Preview') === 'line'
    const ouvir = line || (OUVE_A_HISTORIA_2912 !== 'off' && req.headers?.get('X-Story-Preview') === '1')
    const voz = ouvir ? import('@/lib/ouveHistoriaServer2912')
      .then(m => m.historiaDoDono2912(db, chave, user, g, line)).catch(() => null) : null
    const { data, error } = await db
      .from('events').select('metadata').eq('session_id', g).eq('user_id', user.id).eq('name', 'cinematic_still_critic')
      .order('created_at', { ascending: true }).limit(60)
    if (error) return diz([], 503)
    const lidas = fotosAprovadas2712(data ?? [])
    if (!voz) return diz(lidas.fotos, 200, lidas.fora)
    let limite: ReturnType<typeof setTimeout> | undefined
    try {
      const historia = await Promise.race([voz, new Promise<null>(resolve => { limite = setTimeout(() => resolve(null), 1200) })])
      return diz(lidas.fotos, 200, lidas.fora, historia)
    } finally { clearTimeout(limite) }
  } catch {
    return diz([], 503)
  }
}
