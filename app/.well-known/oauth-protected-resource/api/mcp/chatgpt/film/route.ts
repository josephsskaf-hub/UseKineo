import * as shared from '@/app/.well-known/oauth-protected-resource/api/mcp/chatgpt/route'
import { filmRoute } from '@/lib/mcp/pluginFilmRoute'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

export const GET = filmRoute('discovery', shared.GET)
export const OPTIONS = filmRoute('discovery', shared.OPTIONS)
