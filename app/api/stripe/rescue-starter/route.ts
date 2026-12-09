// ═══ KINEO-RENOVACAO-RECUSADA-0812 — POST da troca para o Starter (botão da página /account/keep-going) ═══
// O usuário vem SÓ de auth.getUser (a sessão); o resto é lib/billing/starterRescueServer.ts (runStarterRescue).
// Sem corpo: não há parâmetro que mude o que é cobrado — preço e plano são do servidor.
import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { runStarterRescue } from '@/lib/billing/starterRescueServer'
import { STARTER_RESCUE_LIVE } from '@/lib/billing/starterRescue'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  if (!STARTER_RESCUE_LIVE) return NextResponse.json({ error: 'switch_off', nothing_changed: true }, { status: 409 })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const svc = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !svc || !process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: 'env_missing', nothing_changed: true }, { status: 500 })
  const admin = createAdminClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } })
  try {
    const out = await runStarterRescue({ admin, userId: user.id })
    return NextResponse.json(out.body, { status: out.status })
  } catch (err) {
    console.error('[stripe/rescue-starter] threw:', err instanceof Error ? err.message : String(err))
    return NextResponse.json({ error: 'unexpected', nothing_changed: null }, { status: 500 })
  }
}
