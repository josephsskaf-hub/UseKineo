// KINEO-ADMIN-NOVO-2312 — um bloco da tela /admin por pedido: dinheiro, caminho, dias, visitas, pessoas, mudancas, semanas ou agora.
// A porta vem antes de qualquer leitura, em todo pedido. Um bloco que falha responde a última leitura boa, com a hora dela.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../../_shared/db'
import { LEITORES, type NomeDoBloco } from '@/lib/admin/painel/leitura'
import { comUltimoBom } from '@/lib/admin/painel/ultimoBom'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 30

const headers = { 'Cache-Control': 'private, no-store' }
// Quem está no site muda o tempo todo: essa cópia dura 5 segundos. As outras, um minuto.
const guardados = new Map(Object.keys(LEITORES).map(nome => [nome, comUltimoBom<unknown>(nome === 'agora' ? 5_000 : undefined)]))

export async function GET(_request: Request, { params }: { params: { bloco: string } }) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !isAdminEmail(user.email)) return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers })
  const guardado = guardados.get(params.bloco)
  if (!guardado) return NextResponse.json({ error: 'Not found' }, { status: 404, headers })
  const db = serviceClient()
  if (!db) return NextResponse.json({ error: 'Unavailable' }, { status: 503, headers })
  try {
    const leitura = await guardado(() => LEITORES[params.bloco as NomeDoBloco](db))
    return NextResponse.json(leitura, { headers })
  } catch (erro) {
    console.warn('[admin/painel]', params.bloco, erro instanceof Error ? erro.message : 'falhou')
    return NextResponse.json({ error: 'Unavailable' }, { status: 503, headers })
  }
}
