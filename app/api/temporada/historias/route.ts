// TEMPORADA-2612 (T2) — as histórias prontas que ainda não foram vendidas: título, linha e piloto. Só para quem vê a temporada.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { bancoDaTemporada2612 } from '@/lib/temporada2612/banco'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'
import { historiasProntas } from '@/lib/temporada2612/estoque'
import { precosDeAgora } from '@/lib/temporada2612/precos'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { data: { user } } = await createClient().auth.getUser()
  if (!temporadaVisivel2612(user?.email)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ historias: await historiasProntas(bancoDaTemporada2612()), precos: precosDeAgora() }, { headers: { 'Cache-Control': 'private, no-store' } })
}
