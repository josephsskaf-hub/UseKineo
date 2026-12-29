import { NextRequest, NextResponse } from 'next/server'
import { pluginFilmaEnabled } from '@/lib/mcp/pluginFilma'
import { isPluginHost, pluginResourceMetadata } from '@/lib/mcp/pluginOauth'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

const HEADERS = { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, MCP-Protocol-Version' }

export function OPTIONS(): NextResponse {
  return new NextResponse(null, { status: 204, headers: HEADERS })
}

export function GET(req: NextRequest): NextResponse {
  if (!pluginFilmaEnabled() || !isPluginHost(req.headers)) return NextResponse.json({ error: 'not_found' }, { status: 404, headers: HEADERS })
  return NextResponse.json(pluginResourceMetadata(), { headers: HEADERS })
}
