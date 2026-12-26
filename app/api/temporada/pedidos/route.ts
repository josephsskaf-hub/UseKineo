// TEMPORADA-2612 (T2) — as temporadas compradas por quem pergunta. `sessao`: a da Stripe que acabou de ser paga; o pedido nasce no aviso dela, e pode levar alguns segundos.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { bancoDaTemporada2612 } from '@/lib/temporada2612/banco'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'
import { meusPedidos } from '@/lib/temporada2612/meus'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const pedido = req.nextUrl.searchParams.get('pedido'), sessao = req.nextUrl.searchParams.get('sessao')
  if ((pedido !== null && !/^[0-9a-f-]{36}$/i.test(pedido)) || (sessao !== null && !/^cs_\w{8,200}$/.test(sessao))) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  // Fechar a venda fecha para quem ainda não comprou. Quem pagou continua vendo os episódios; para os outros, isto não existe.
  const aberta = temporadaVisivel2612(user.email), db = bancoDaTemporada2612(), r = db ? await meusPedidos(db, user.id, { pedido, sessao, pagos: !aberta }) : 'erro'
  if (!aberta && r !== 'erro' && !r.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return r === 'erro' ? NextResponse.json({ error: 'Try again.', reason: 'database' }, { status: 503 }) : NextResponse.json({ pedidos: r }, { headers: { 'Cache-Control': 'private, no-store' } })
}
