import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
// TEMPORADA-2612 (T2) — "This episode came out wrong": a fila filma outro, sem custo para a pessoa, e o que ela tem vale até o novo chegar. Dono, episódio e quantos restam são
// conferidos no banco.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { bancoDaTemporada2612 } from '@/lib/temporada2612/banco'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'
import { meusPedidos, pedirRefeito } from '@/lib/temporada2612/meus'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const { data: { user } } = await createClient().auth.getUser()
  if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const b = await req.json().catch(() => null) as { pedido?: unknown; episodio?: unknown } | null, n = b?.episodio
  if (typeof b?.pedido !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.pedido) || typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 12) return NextResponse.json({ error: 'Not found', reason: 'not_this_one' }, { status: 400 })
  const db = bancoDaTemporada2612()
  if (!temporadaVisivel2612(user.email)) {
    // Com a venda fechada, o refeito continua valendo para quem pagou, e só para o que foi pago.
    const pago = db ? await meusPedidos(db, user.id, { pedido: b.pedido, pagos: true }) : 'erro'
    if (pago === 'erro') return NextResponse.json({ error: 'This episode was not sent back.', reason: 'database' }, { status: 503 })
    if (!pago.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  const r = db ? await pedirRefeito(db, user.id, b.pedido, n) : { ok: false as const, motivo: 'database' as const }
  return r.ok ? NextResponse.json({ restam: r.restam }) : NextResponse.json({ error: 'This episode was not sent back.', reason: r.motivo }, { status: r.motivo === 'database' ? 503 : 409 })
}
