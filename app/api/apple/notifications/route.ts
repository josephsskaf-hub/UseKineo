// KINEO-COMPRA-APPLE-2312 — avisos da App Store (Server Notifications V2). Sem sessão: vale a assinatura da Apple.
import { NextRequest, NextResponse } from 'next/server'
import { MAX_NOTICE_BODY, handleNotification } from '@/lib/payments/apple/apply'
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
  if (Number(req.headers.get('content-length') ?? 0) > MAX_NOTICE_BODY) return reply({ error: 'invalid_body' }, 400)
  const text = await req.text()
  if (text.length > MAX_NOTICE_BODY) return reply({ error: 'invalid_body' }, 400)
  let body: { signedPayload?: unknown } | null = null
  try { body = JSON.parse(text) } catch { /* corpo que não é JSON cai no 400 abaixo */ }

  const admin = appleAdmin()
  if (!admin) return reply({ error: 'try_again' }, 503)
  const result = await handleNotification(body?.signedPayload, appleDeps(admin, '/api/apple/notifications'))
  return reply(result.body, result.status)
}
