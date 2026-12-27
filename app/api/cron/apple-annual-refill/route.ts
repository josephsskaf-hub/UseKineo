// KINEO-COMPRA-APPLE-2312 — rotina diária da Apple: (1) quem pagou o ano recebe os créditos de cada mês, nas mesmas datas de
// lib/billing/annualRefill.ts; (2) assinatura com o prazo vencido e sem aviso da Apple é encerrada.
// Ensaio por padrão; só escreve com ?confirm=SEND (o vercel.json agenda com o token). A trava e o "uma vez só" são do banco.
import { NextRequest, NextResponse } from 'next/server'
import { annualRefillDueMonths } from '@/lib/billing/annualRefill'
import { appleProduct } from '@/lib/payments/apple/catalog'
import { appleAdmin, cotaDaRenovacaoApple } from '@/lib/payments/apple/server'
import { applePurchaseEnabled, appleSubAlive } from '@/lib/payments/apple/viva'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 60

const PAGE = 500
const MAX_WRITES = 200

type Row = {
  environment: string; original_transaction_id: string; product_id: string; yearly: boolean; status: string
  period_started_at: string; expires_at: string; grace_until: string | null; last_transaction_id: string; user_id: string | null
}

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!applePurchaseEnabled()) return NextResponse.json({ skipped: 'disabled' })
  const write = req.nextUrl.searchParams.get('confirm') === 'SEND'
  const admin = appleAdmin()
  if (!admin) return NextResponse.json({ error: 'Supabase admin env missing' }, { status: 500 })

  const now = Date.now()
  const refills: Record<string, unknown>[] = []
  const expired: Record<string, unknown>[] = []
  const failed: Record<string, unknown>[] = []
  let scanned = 0
  let writes = 0

  const call = async (name: string, args: Record<string, unknown>) => {
    if (!write) return { state: 'planned' }
    if (writes >= MAX_WRITES) return { state: 'run_cap' }
    writes++
    const { data, error } = await admin.rpc(name, args)
    if (error) {
      failed.push({ name, original: args.p_original_id, code: error.code })
      return { state: 'failed' }
    }
    return data as { state: string }
  }

  // A lista inteira antes de escrever: encerrar uma linha no meio da paginação faria pular outra.
  const rows: Row[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from('apple_subscriptions')
      .select('environment, original_transaction_id, product_id, yearly, status, period_started_at, expires_at, grace_until, last_transaction_id, user_id')
      .in('status', ['active', 'grace', 'retry'])
      .order('environment')
      .order('original_transaction_id')
      .range(from, from + PAGE - 1)
    if (error) return NextResponse.json({ error: 'apple_subscriptions read failed', code: error.code }, { status: 500 })
    rows.push(...((data ?? []) as Row[]))
    if ((data ?? []).length < PAGE) break
  }

  for (const row of rows) {
    scanned++
    const ref = { environment: row.environment, original: row.original_transaction_id }
    const args = { p_environment: row.environment, p_original_id: row.original_transaction_id }
    if (!appleSubAlive(row, now)) {
      const r = await call('apple_expire_due', args) as { state: string; dropped?: boolean }
      expired.push({ ...ref, ...r })
      if (row.environment === 'Sandbox' && r.dropped) await call('apple_sandbox_back_2712', { p_original_id: row.original_transaction_id }) // KINEO-COMPRA-APPLE-2712
      continue
    }
    const product = appleProduct(row.product_id)
    if (!row.yearly || row.environment !== 'Production' || !row.user_id || !product || row.status === 'retry' || Date.parse(row.expires_at) <= now) continue
    const due = annualRefillDueMonths(Math.floor(Date.parse(row.period_started_at) / 1000), now)
    if (due.length === 0) continue
    const keys = due.map((month) => `${row.environment}/${row.last_transaction_id}/${month}`)
    const { data: done, error } = await admin.from('apple_grants').select('key').in('key', keys)
    if (error) { failed.push({ ...ref, code: error.code }); continue }
    const feitas = new Set((done ?? []).map((g: { key: string }) => g.key))
    if (keys.every((key) => feitas.has(key))) continue
    // KINEO-CREDITO-POR-SEGUNDO-2612 — a recarga do mês dá a cota da regra com que a assinatura foi vendida, na unidade da conta; sem ler, fica para a próxima rodada.
    // KINEO-COMPRA-APPLE-2712 — o banco confere a unidade com a conta travada: se ela mudou desde a leitura ('changed'), nada entra, e a próxima rodada conta de novo.
    const cota = await cotaDaRenovacaoApple(admin, row.user_id, product, ref).catch(() => null)
    if (cota === null) { failed.push({ ...ref, code: 'credit_rule_unavailable' }); continue }
    for (const [i, month] of due.entries()) {
      if (feitas.has(keys[i])) continue
      const r = await call('apple_refill_month_2712', { ...args, p_month: month, p_credits: cota.creditos, p_unit: cota.unidade })
      if (r.state === 'changed') failed.push({ ...ref, month, code: 'credit_rule_changed' })
      else refills.push({ ...ref, month, credits: cota.creditos, state: r.state })
    }
  }

  return NextResponse.json({ mode: write ? 'write' : 'dry_run', scanned, refills, expired, failed }, { status: failed.length ? 500 : 200 })
}
