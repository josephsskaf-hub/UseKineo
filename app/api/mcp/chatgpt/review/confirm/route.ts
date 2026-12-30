import * as shared from '@/app/api/mcp/chatgpt/confirm/route'
import { reviewRoute } from '@/lib/mcp/pluginReviewRoute'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

export const GET = reviewRoute('www', shared.GET)
export const POST = reviewRoute('www', shared.POST)
