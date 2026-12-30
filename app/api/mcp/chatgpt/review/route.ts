import { NextResponse } from 'next/server'
import * as shared from '@/app/api/mcp/chatgpt/route'
import { pluginReview } from '@/lib/mcp/pluginFilma'
import { authenticate } from '@/lib/mcp/pluginMcp'
import { reviewRoute } from '@/lib/mcp/pluginReviewRoute'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 300

export const GET = reviewRoute('plugin', shared.GET)
export const DELETE = GET
export const OPTIONS = reviewRoute('plugin', shared.OPTIONS)

// Unlike the mixed public candidate, the recording server authenticates even
// initialize and discovery. Do this before any legacy handoff can run.
export const POST = reviewRoute('plugin', async req => {
  const headers = shared.OPTIONS().headers
  const auth = await authenticate(req.headers).catch(() => null)
  if (auth?.challenge) {
    headers.set('WWW-Authenticate', auth.challenge)
    return NextResponse.json({ error: 'Sign in to Kineo for review.' }, { status: 401, headers })
  }
  if (!auth?.ctx) {
    const restricted = auth?.restricted
    return NextResponse.json({ error: restricted ? 'This account is not authorized for the Kineo review.' : 'Review access unavailable.' },
      { status: restricted ? 403 : 503, headers })
  }
  return pluginReview.run({ account: auth.ctx }, () => shared.POST(req))
})
