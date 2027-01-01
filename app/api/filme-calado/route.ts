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
  const fim = Date.now() + 4_000
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !ligado0101(contaDaCasaExata(user.email))) return new NextResponse(null, { status: 404 })
  const { ideia, generationId, fechar } = await req.json().catch(() => null) ?? {}
  if (typeof ideia !== 'string' || ideia.length > 20_000 ||
      typeof generationId !== 'string' || !/^[a-zA-Z0-9_-]{8,100}$/.test(generationId)) {
    return new NextResponse(null, { status: 400 })
  }
  if (!peneira0101(ideia)) return NextResponse.json({ narration: 'keep', captions: 'keep', music: 'keep' })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return NextResponse.json(null)
  try {
    const db = admin(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const id = uuidDeHex(hash(JSON.stringify([EVENTO, user.id, generationId])))
    const resumo = hash(ideia)
    const evento = { id, user_id: user.id, name: EVENTO, path: '/api/filme-calado', session_id: generationId }
    // Só a reserva em curso tem fim. Tanto o leitor quanto o envio só podem
    // substituir essa reserva uma vez. O perdedor devolve a decisão gravada.
    async function concluir(leitura: ReturnType<typeof leituraValida0101>) {
      const gravado = await db.from('events').update({ metadata: { resumo, leitura } })
        .eq('id', id).eq('user_id', evento.user_id).eq('name', EVENTO)
        .eq('metadata->>resumo', resumo).not('metadata->>fim', 'is', null)
        .select('metadata').maybeSingle()
      const resultado = gravado.data ?? (await db.from('events').select('metadata')
        .eq('id', id).eq('user_id', evento.user_id).maybeSingle()).data
      const meta = resultado?.metadata
      if (!meta || (meta.resumo === resumo && !('leitura' in meta))) return new NextResponse(null, { status: 503 })
      return NextResponse.json(meta.resumo === resumo ? leituraValida0101(meta.leitura) : null)
    }
    if (fechar === true) {
      // O navegador pode ter desistido antes mesmo de a reserva chegar.
      // Nesse caso ocupa o mesmo id sem consumir a cota de leituras.
      const fimSemReserva = await db.from('events').insert({ ...evento, name: EVENTO + '_sem_reserva',
        metadata: { resumo, leitura: null } })
      if (!fimSemReserva.error) return NextResponse.json(null)
      if (fimSemReserva.error.code !== '23505') return new NextResponse(null, { status: 503 })
      return await concluir(null)
    }
    // A chave única reserva a leitura antes de consultar o modelo, inclusive em abas diferentes.
    const { error } = await db.from('events').insert({ ...evento, metadata: { resumo, fim } })
    if (error) {
      if (error.code !== '23505') return NextResponse.json(null)
      // A reserva precede o resultado. Só a presença de leitura (inclusive null) conclui a tentativa.
      while (Date.now() < fim) {
        const { data } = await db.from('events').select('metadata').eq('id', id)
          .eq('user_id', user.id).eq('name', EVENTO).maybeSingle()
        const meta = data?.metadata
        if (meta?.resumo !== resumo) return NextResponse.json(null)
        if ('leitura' in meta) return NextResponse.json(leituraValida0101(meta.leitura))
        const restante = Math.min(fim, meta.fim ?? fim) - Date.now()
        if (!(restante > 0)) break
        await new Promise(resolve => setTimeout(resolve, Math.min(120, restante)))
      }
      return NextResponse.json(null, { status: 202 })
    }
    const desde = new Date(Date.now() - 86_400_000).toISOString()
    const uso = await db.from('events').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('name', EVENTO).gte('created_at', desde)
    if (uso.error || typeof uso.count !== 'number' || uso.count > LIMITE_24H) {
      await db.from('events').delete().eq('id', id)
      return new NextResponse(null, { status: uso.error || uso.count == null ? 503 : 429 })
    }
    const restante = fim - Date.now()
    const leitura = restante > 0 ? await lerFilmeCalado0101(ideia, { timeoutMs: restante }).catch(() => null) : null
    return await concluir(leitura)
  } catch { return new NextResponse(null, { status: 503 }) }
}
