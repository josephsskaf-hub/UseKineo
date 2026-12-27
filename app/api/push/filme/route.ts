// O toque no aviso "Your film is ready" abre o filme mais novo da conta. O aviso vai sem conteúdo (public/sw.js), então quem acha o filme é o servidor.
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { writeServerEvent } from '@/lib/serverEvents'
import { REVELACAO_PATH } from '@/lib/growth/filmeProntoAviso0912'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

const ORIGEM = 'utm_source=film_ready_push&utm_medium=push&utm_campaign=film_ready'
/** O aviso expira em um dia no servidor de avisos; a folga cobre quem toca nele mais tarde. */
const JANELA_MS = 3 * 24 * 60 * 60 * 1000

export async function GET(req: NextRequest) {
  let userId: string | null = null, filme: string | null = null
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    userId = user?.id ?? null
    if (userId) {
      const { data } = await supabase.from('videos').select('id').eq('user_id', userId).eq('status', 'completed')
        .gte('created_at', new Date(Date.now() - JANELA_MS).toISOString()).order('created_at', { ascending: false }).limit(1).maybeSingle()
      filme = typeof data?.id === 'string' ? data.id : null
    }
  } catch { /* sem leitura: a Library mostra o mais novo primeiro */ }
  try {
    await writeServerEvent({ name: 'film_ready_push_clicked', userId, path: '/api/push/filme', sessionId: cookies().get('kineo_event_session_id')?.value ?? null, metadata: { video_id: filme, signed_in: Boolean(userId) } })
  } catch { /* o contador é enfeite; o caminho até o filme não é */ }
  const destino = filme ? `${REVELACAO_PATH}?v=${encodeURIComponent(filme)}&${ORIGEM}` : `/library?${ORIGEM}`
  return NextResponse.redirect(req.nextUrl.origin + (userId ? destino : `/login?redirect=${encodeURIComponent(destino)}`), 302)
}
