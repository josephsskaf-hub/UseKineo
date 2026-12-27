import { NextResponse } from 'next/server'
import { serviceClient } from '@/app/api/admin/_shared/db'
import { QUALITY_REFUNDS_2712 } from '@/lib/qualityRefunds2712'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 60
const reply = (body: Record<string, unknown>, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret || request.headers.get('authorization') !== 'Bearer ' + secret) return reply({ ok: false }, 401)
  if (!QUALITY_REFUNDS_2712) return reply({ enabled: false })
  try {
    const db = serviceClient()
    if (!db) return reply({ ok: false }, 503)
    const { data, error } = await db.rpc('return_quality_2712')
    if (error || typeof data?.enabled !== 'boolean' || typeof data.waiting !== 'boolean'
      || !Number.isInteger(data.returned) || data.returned < 0 || data.returned > 5) return reply({ ok: false }, 503)
    return reply({ enabled: data.enabled, returned: data.returned, waiting: data.waiting })
  } catch { return reply({ ok: false }, 503) }
}
