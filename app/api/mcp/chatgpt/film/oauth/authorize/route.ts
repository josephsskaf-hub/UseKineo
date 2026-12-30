import * as shared from '@/app/api/mcp/chatgpt/oauth/authorize/route'
import { filmRoute } from '@/lib/mcp/pluginFilmRoute'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 10

export const GET = filmRoute('www', shared.GET)
export const POST = filmRoute('www', shared.POST)
