import * as shared from '@/app/api/mcp/chatgpt/route'
import { filmRoute } from '@/lib/mcp/pluginFilmRoute'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 300

export const GET = filmRoute('mcp', shared.GET)
export const DELETE = GET
export const OPTIONS = filmRoute('mcp', shared.OPTIONS)
export const POST = filmRoute('mcp', shared.POST)
