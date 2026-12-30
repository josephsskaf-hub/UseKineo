import * as shared from '@/app/.well-known/oauth-protected-resource/api/mcp/chatgpt/route'
import { reviewRoute } from '@/lib/mcp/pluginReviewRoute'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

export const GET = reviewRoute('plugin', shared.GET)
export const OPTIONS = reviewRoute('plugin', shared.OPTIONS)
