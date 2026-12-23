// KINEO-APAGAR-CONTA-2312 — POST { receipt } do /admin/exclusoes: marca um pedido de apagar conta como concluído.
// Portão igual ao de todo /api/admin/* (sessão + isAdminEmail ANTES do service role). NÃO apaga nada: só aceita o pedido
// cuja conta já foi apagada (user_id nulo) e tira o e-mail guardado.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

export async function POST(req: Request) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !isAdminEmail(user.email)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const admin = serviceClient()
  if (!admin) return NextResponse.json({ error: 'service unavailable' }, { status: 503 })

  const body = (await req.json().catch(() => null)) as { receipt?: unknown } | null
  const receipt = typeof body?.receipt === 'string' ? body.receipt.trim() : ''
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(receipt)) return NextResponse.json({ error: 'recibo inválido' }, { status: 400 })

  const { data, error } = await admin
    .from('account_deletion_requests')
    .update({ status: 'completed', completed_at: new Date().toISOString(), email: null })
    .eq('id', receipt)
    .eq('status', 'requested')
    .is('user_id', null)
    .select('id')
  if (error) return NextResponse.json({ error: `falha ao gravar (${error.code ?? 'erro'})` }, { status: 500 })
  if (!data?.length) return NextResponse.json({ error: 'a conta ainda existe ou o pedido já foi concluído' }, { status: 409 })
  return NextResponse.json({ ok: true })
}
