import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
// TEMPORADA-2612 (T2) — o pedido de ensaio da casa, sem pagamento. Pedido criado é filme gravado pela fila, e filme custa: por isso só a conta da casa, só com
// `ensaio: true`, com dois episódios abertos e uma `chave` que não muda se o pedido for repetido. A compra do cliente é outra porta (T3).
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { bancoDaTemporada2612 } from '@/lib/temporada2612/banco'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'
import { criarPedido } from '@/lib/temporada2612/estoque'

export const dynamic = 'force-dynamic'
const ABERTOS_NO_ENSAIO = 2

export async function POST(req: NextRequest) {
  const { data: { user } } = await createClient().auth.getUser()
  if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
  if (!user || !contaDaCasaExata(user.email) || !temporadaVisivel2612(user.email)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const b = await req.json().catch(() => null) as Record<string, unknown> | null
  if (b?.ensaio !== true) return NextResponse.json({ error: 'Rehearsal only.', reason: 'not_a_rehearsal' }, { status: 400 })
  const n = Number(b.abertos), abertos = Number.isInteger(n) && n >= 1 && n <= 12 ? n : ABERTOS_NO_ENSAIO
  const db = bancoDaTemporada2612(), r = db ? await criarPedido(db, user.id, { historia: b.historia, temporada: b.temporada, escolhas: b.escolhas, piloto: b.piloto, abertos, chave: b.chave }) : { ok: false as const, motivo: 'database' as const }
  return r.ok ? NextResponse.json({ pedido: r.id, abertos: r.abertos }) : NextResponse.json({ error: 'This season could not be ordered. Nothing was filmed.', reason: r.motivo }, { status: r.motivo === 'database' ? 503 : r.motivo === 'key' ? 400 : 409 })
}
