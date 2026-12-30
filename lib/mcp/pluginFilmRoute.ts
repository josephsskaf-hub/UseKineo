import { NextRequest, NextResponse } from 'next/server'
import { pluginFilmaEnabled, pluginReview } from '@/lib/mcp/pluginFilma'
import { isPluginHost, pluginOauthEnabled } from '@/lib/mcp/pluginOauth'

// Only the MCP transport remains available in off mode, with the original two tools.
export function filmRoute(host: 'mcp' | 'discovery' | 'www', handler: (req: NextRequest) => NextResponse | Promise<NextResponse>) {
  return (req: NextRequest) => pluginReview.run({ film: true }, async () => {
    const allowed = host === 'www' ? pluginOauthEnabled(req.headers)
      : isPluginHost(req.headers) && (host === 'mcp' || pluginFilmaEnabled())
    if (!allowed) return NextResponse.json({ error: 'not_found' }, { status: 404, headers: { 'Cache-Control': 'no-store' } })
    return handler(req)
  })
}
