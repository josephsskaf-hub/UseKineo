import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../../_shared/db'
import { uuid } from '@/lib/safety/report'
import { verFilme } from '@/lib/admin/painel/verFilme0201'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

const headers = { 'Cache-Control': 'private, no-store' }
const falha = (status: number) => Response.json({ ok: false }, { status, headers })

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (error || !user || !isAdminEmail(user.email)) return falha(403)
    if (!uuid.test(params.id)) return falha(404)
    const db = serviceClient()
    if (!db) return falha(503)
    const dados = await verFilme(db, params.id)
    if (dados === 'retido') return falha(423)
    if (!dados) return falha(404)
    return Response.json(dados, { headers })
  } catch {
    return falha(503)
  }
}
