// Os dois conectores usam os mesmos handlers, com política por caminho.
export { OPTIONS, POST } from '@/app/api/mcp/studio/oauth/register/route'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 10
