// KINEO-COMPRA-APPLE-2312 — o app do iPhone entrega a compra. Só encerra a transação na Apple quando recebe 200.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { MAX_TRANSACTION_BODY, handleSignedTransaction } from '@/lib/payments/apple/apply'
import { daRedeDaApple } from '@/lib/payments/apple/contaDeTeste' // KINEO-COMPRA-APPLE-2712
import { appleAdmin, appleDeps } from '@/lib/payments/apple/server'
import { applePurchaseEnabled } from '@/lib/payments/apple/viva'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 30

const reply = (body: Record<string, unknown>, status: number) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: NextRequest) {
  if (!applePurchaseEnabled()) return reply({ error: 'not_found' }, 404)
  if (Number(req.headers.get('content-length') ?? 0) > MAX_TRANSACTION_BODY) return reply({ error: 'invalid_body' }, 400)
  const { data: { user } } = await createClient().auth.getUser()
  if (!user) return reply({ error: 'sign_in' }, 401)
  if ((req.headers.get('x-draft-owner') ?? '').toLowerCase() !== user.id.toLowerCase()) return reply({ error: 'other_account' }, 403)

  const text = await req.text()
  if (text.length > MAX_TRANSACTION_BODY) return reply({ error: 'invalid_body' }, 400)
  let body: { signedTransaction?: unknown } | null = null
  try { body = JSON.parse(text) } catch { /* corpo que não é JSON cai no 400 abaixo */ }

  const admin = appleAdmin()
  if (!admin) return reply({ error: 'try_again' }, 503)
  const result = await handleSignedTransaction(body?.signedTransaction, user.id, appleDeps(admin, '/api/apple/transactions', { redeDaApple: daRedeDaApple(req.headers) }))
  return reply(result.body, result.status)
}
