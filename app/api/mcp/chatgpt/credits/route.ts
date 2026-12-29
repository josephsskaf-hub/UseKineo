import { NextResponse } from 'next/server'
import { pluginFilmaEnabled } from '@/lib/mcp/pluginFilma'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

// Informational destination, isolated from navigation, plan links and checkout.
export function GET() {
  if (!pluginFilmaEnabled()) return new NextResponse(null, { status: 404 })
  return new NextResponse(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Film credits · Kineo</title>
<style>body{background:#111316;color:#f5f5f6;font:17px/1.55 system-ui;margin:12vh auto;max-width:30rem;padding:1.3rem}h1{font-size:1.7rem}a{color:#86dfff}</style>
<main><h1>How film credits work</h1>
<p>The length and video engine determine how many credits a film uses. If your available balance is too low, that request does not start.</p>
<p>In your conversation, ask Kineo to check your balance or review a shorter film. You can still prepare and save a narration without rendering.</p>
<p>If a film failed, check its status for a pending credit return before trying again. For help, email <a href="mailto:support@usekineo.com">support@usekineo.com</a> with the job ID. Never send your password.</p></main></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'", 'X-Robots-Tag': 'noindex' } })
}
