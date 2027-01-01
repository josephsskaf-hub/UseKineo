import { NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { createClient as admin } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { uuidDeHex } from '@/lib/filaQuedaFal'
import { leituraValida0101, ligado0101, peneira0101 } from '@/lib/cinematic/filmeCalado0101'
import { lerFilmeCalado0101 } from '@/lib/cinematic/lerFilmeCalado0101'

const EVENTO = 'leitura_filme_calado_0101'
const LIMITE_24H = 20
const hash = (texto: string) => createHash('sha256').update(texto).digest('hex')

export async function POST(req: Request) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !ligado0101(contaDaCasaExata(user.email))) return new NextResponse(null, { status: 404 })
  const { ideia, generationId } = await req.json().catch(() => null) ?? {}
  if (typeof ideia !== 'string' || ideia.length > 20_000 ||
      typeof generationId !== 'string' || !/^[a-zA-Z0-9_-]{8,100}$/.test(generationId)) {
    return new NextResponse(null, { status: 400 })
  }
  if (!peneira0101(ideia)) return NextResponse.json({ narration: 'keep', captions: 'keep' })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json(null)
  try {
    const db = admin(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const id = uuidDeHex(hash(JSON.stringify([EVENTO, user.id, generationId])))
    const resumo = hash(ideia)
    // A chave única reserva a leitura antes de consultar o modelo, inclusive em abas diferentes.
    const { error } = await db.from('events').insert({ id, user_id: user.id, name: EVENTO,
      path: '/api/filme-calado', session_id: generationId, metadata: { resumo } })
    if (error) {
      if (error.code !== '23505') return NextResponse.json(null)
      const { data } = await db.from('events').select('metadata').eq('id', id)
        .eq('user_id', user.id).eq('name', EVENTO).maybeSingle()
      return NextResponse.json(data?.metadata?.resumo === resumo ? leituraValida0101(data.metadata.leitura) : null)
    }
    const desde = new Date(Date.now() - 86_400_000).toISOString()
    const uso = await db.from('events').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('name', EVENTO).gte('created_at', desde)
    if (uso.error || typeof uso.count !== 'number' || uso.count > LIMITE_24H) {
      await db.from('events').delete().eq('id', id)
      return new NextResponse(null, { status: uso.error || uso.count == null ? 503 : 429 })
    }
    const leitura = await lerFilmeCalado0101(ideia).catch(() => null)
    await db.from('events').update({ metadata: { resumo, leitura } }).eq('id', id)
    return NextResponse.json(leitura)
  } catch { return NextResponse.json(null) }
}
