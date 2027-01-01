import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { ligado0101 } from '@/lib/cinematic/filmeCalado0101'
import { lerFilmeCalado0101 } from '@/lib/cinematic/lerFilmeCalado0101'

export async function POST(req: Request) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !ligado0101(contaDaCasaExata(user.email))) return new NextResponse(null, { status: 404 })
  const ideia = (await req.json().catch(() => null))?.ideia
  if (typeof ideia !== 'string' || ideia.length > 20_000) return new NextResponse(null, { status: 400 })
  return NextResponse.json(await lerFilmeCalado0101(ideia).catch(() => null))
}
