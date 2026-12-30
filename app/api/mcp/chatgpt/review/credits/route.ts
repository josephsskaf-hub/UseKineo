import * as shared from '@/app/api/mcp/chatgpt/credits/route'
import { reviewRoute } from '@/lib/mcp/pluginReviewRoute'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

export const GET = reviewRoute('www', shared.GET)
