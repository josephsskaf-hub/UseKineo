// TEMPORADA-2612 — guarda que esta pessoa viu o preço da temporada: uma linha por dia para cada lugar e cada nível do piloto (none, muted, sound), porque quem vê o preço e só depois assiste ao
// piloto precisa contar entre os que assistiram. A régua conta PESSOAS com piloto diferente de none, nunca linhas. Só o servidor grava este nome.
import { NextRequest, NextResponse } from 'next/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { isLikelyBot } from '@/lib/requestIdentity'
import { writeServerEvent } from '@/lib/serverEvents'
import { createClient } from '@/lib/supabase/server'
import { bancoDaTemporada2612 } from '@/lib/temporada2612/banco'
import { precoDaTemporada2612 } from '@/lib/temporada2612/compra'
import { TAMANHOS } from '@/lib/temporada2612/regras'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'
import { EVENTO_PRECO_VISTO, lerVista, type Onde } from '@/lib/temporada2612/viu'

export const dynamic = 'force-dynamic'
const CAMINHO: Record<Onde, string> = { story: '/create/series', season: '/create/series', box: '/create/film', library: '/library', plans: '/pricing' }
const nada = () => new NextResponse(null, { status: 204 })

export async function POST(req: NextRequest) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!temporadaVisivel2612(user?.email)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const v = lerVista(await req.json().catch(() => null), TAMANHOS), preco = v && precoDaTemporada2612(v.episodios)
  if (!v || !preco) return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  const cru = req.cookies.get('kineo_event_session_id')?.value ?? '', visita = /^[\w-]{8,64}$/.test(cru) ? cru : null, db = bancoDaTemporada2612()
  // Robô não vê preço, e sem saber quem é não há pessoa para contar.
  if (!db || isLikelyBot(req.headers.get('user-agent')) || (!user && !visita)) return nada()
  const dia = new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z', q = db.from('events').select('id').eq('name', EVENTO_PRECO_VISTO).gte('created_at', dia).eq('metadata->>pilot', v.piloto).eq('metadata->>place', v.onde)
  const ja = await (user ? q.eq('user_id', user.id) : q.is('user_id', null).eq('session_id', visita!)).limit(1)
  // Não deu para ler: grava. Linha repetida não muda a conta de pessoas; pessoa que falta muda.
  if (!ja.error && (ja.data ?? []).length) return nada()
  const pais = req.headers.get('x-vercel-ip-country')
  await writeServerEvent({ name: EVENTO_PRECO_VISTO, userId: user?.id ?? null, sessionId: visita, path: CAMINHO[v.onde], metadata: { place: v.onde, own_film: v.filme === true, episodes: v.episodios, ready_story: v.onde === 'story', story: v.historia, pilot: v.piloto, usd_minor: preco.centavos, country: pais && /^[A-Z]{2}$/.test(pais) ? pais : null, house: contaDaCasaExata(user?.email) } })
  return nada()
}
