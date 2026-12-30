import { NextRequest, NextResponse } from 'next/server'
import { pluginFilmaEnabled, pluginReview } from '@/lib/mcp/pluginFilma'
import { isPluginHost, pluginOauthEnabled } from '@/lib/mcp/pluginOauth'

// The plugin host serves discovery and MCP. Login and cookies stay on www.
export function reviewRoute(host: 'plugin' | 'www', handler: (req: NextRequest) => NextResponse | Promise<NextResponse>) {
  return (req: NextRequest) => pluginReview.run({}, async () => {
    if (!pluginFilmaEnabled() || !(host === 'plugin' ? isPluginHost(req.headers) : pluginOauthEnabled(req.headers))) {
      return NextResponse.json({ error: 'not_found' }, { status: 404, headers: { 'Cache-Control': 'no-store' } })
    }
    return handler(req)
  })
}
