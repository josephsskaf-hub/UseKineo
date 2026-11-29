import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie', 'X-Robots-Tag': 'noindex, noimageindex' }
  const { data: { user }, error } = await createClient().auth.getUser()
  if (error || !isConfirmedFounder(user)) return new Response(null, { status: 404, headers })
  const portrait = await readFile(join(process.cwd(), 'lib/kidsCartoon/cora.webp'))
  return new Response(new Uint8Array(portrait), { headers: { ...headers, 'Content-Type': 'image/webp' } })
}
