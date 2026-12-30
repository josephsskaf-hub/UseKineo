import * as shared from '@/app/api/mcp/chatgpt/credits/route'
import { filmRoute } from '@/lib/mcp/pluginFilmRoute'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

export const GET = filmRoute('www', shared.GET)
