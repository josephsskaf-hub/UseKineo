// EPISODIO-NA-CAIXA-2612 — GET: o próximo episódio já escrito da pessoa, para a caixa de Film. Só leitura; qualquer falha responde "nada".
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { PROXIMO_NA_CAIXA_2612, TEMPORADA_DA_HISTORIA_2612, type ProximoNaCaixa } from '@/lib/create/proximoNaCaixa2612'
import { proximoDaPessoa } from '@/lib/create/proximoNaCaixaServidor2612'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  // `dono` diz de quem é a resposta: a tela só usa a da conta que está nela.
  const responder = (proximo: ProximoNaCaixa | null, status = 200, dono: string | null = null) => Response.json({ proximo, dono }, { status, headers: { 'Cache-Control': 'private, no-store' } })
  if (PROXIMO_NA_CAIXA_2612 !== 'public') return responder(null)
  try {
    const db = createClient()
    const { data: { user } } = await db.auth.getUser()
    if (!user) return responder(null, 401)
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, chave = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !chave) return responder(null)
    const servico = createServiceClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } })
    const proximo = await proximoDaPessoa({ db, servico, chave, userId: user.id })
    return responder(proximo && TEMPORADA_DA_HISTORIA_2612 === 'public' && temporadaVisivel2612(user.email) ? { ...proximo, temporada: true } : proximo, 200, user.id)
  } catch (e) {
    console.warn('[create/next-episode]', e instanceof Error ? e.message : String(e))
    return responder(null)
  }
}
