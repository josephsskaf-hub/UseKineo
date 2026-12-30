import * as shared from '@/app/api/mcp/chatgpt/oauth/register/route'
import { filmRoute } from '@/lib/mcp/pluginFilmRoute'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 10

export const POST = filmRoute('www', shared.POST)
export const OPTIONS = filmRoute('www', shared.OPTIONS)
