// TEMPORADA-2612 — GET: a oferta da temporada para a Library e para os planos (a caixa de Film a recebe junto do próximo episódio). Só leitura; qualquer falha responde "nada".
import { NextRequest } from 'next/server'
import { proximoDaPessoa } from '@/lib/create/proximoNaCaixaServidor2612'
import { createClient } from '@/lib/supabase/server'
import { bancoDaTemporada2612 } from '@/lib/temporada2612/banco'
import { ofertaDaPessoa } from '@/lib/temporada2612/ofertaServidor'
import { LUGARES, type Lugar, type Oferta } from '@/lib/temporada2612/portas'
import { portaAberta2612 } from '@/lib/temporada2612/portasAbertas'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store' // rota só-GET no Next 14.2: sem isto, a leitura do banco fica guardada até a próxima publicação
export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const responder = (oferta: Oferta | null, dono: string | null = null, status = 200) => Response.json({ oferta, dono }, { status, headers: { 'Cache-Control': 'private, no-store' } })
  const lugar = LUGARES.find(l => l === req.nextUrl.searchParams.get('place')) as Lugar | undefined
  try {
    const db = createClient(), { data: { user } } = await db.auth.getUser()
    if (!user || !lugar || !portaAberta2612(lugar, user.email)) return responder(null, null, 404)
    const servico = bancoDaTemporada2612(), chave = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!servico || !chave) return responder(null, user.id)
    const oferta = await ofertaDaPessoa(servico, user.id, await proximoDaPessoa({ db, servico, chave, userId: user.id }))
    // Na Library o cartão fala da história dela: sem uma, não há cartão. Nos planos a linha vale para qualquer pessoa.
    return responder(oferta && (oferta.historia || lugar === 'plans') ? oferta : null, user.id)
  } catch (e) {
    console.warn('[temporada/oferta]', e instanceof Error ? e.message : String(e))
    return responder(null)
  }
}
