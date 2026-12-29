import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
// KINEO-CAPA-CONFERIDA-3011 — POST /api/film-preview/covers { urls: string[] } → { capas: [{ url, nitida }] }
// Confere a CAPA de cada cena da prévia do filme (o quadro de referência que a tela já recebe) no omni-moderation, com a régua do filtro de
// nudez (lib/safety/capaDaCena). Só para quem está logado (auth.getUser; nada vem do corpo além das URLs). Não grava, não cobra, não chama a
// fal. Sem OPENAI_API_KEY no ambiente, toda capa volta desfocada. A resposta nunca diz "nítida" sem uma leitura limpa.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { capaNitida, capasParaConferir, cotaDasCapas } from '@/lib/safety/capaDaCena'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

const SEM_CACHE = { 'Cache-Control': 'private, no-store, max-age=0' }
// teto por pessoa nesta instância (cotaDasCapas): o que passa do teto volta desfocado, sem ler
const usoPorPessoa = new Map<string, { em: number; n: number }>()

export async function POST(req: Request) {
  let userId: string | null = null
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
    if (!error && user) userId = user.id
  } catch { /* sem sessão */ }
  if (!userId) return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: SEM_CACHE })

  let corpo: unknown = null
  try { corpo = await req.json() } catch { /* corpo ruim = lista vazia */ }
  const todas = capasParaConferir((corpo as { urls?: unknown } | null)?.urls)
  const temChave = Boolean(process.env.OPENAI_API_KEY)
  if (!temChave || todas.length === 0) {
    return NextResponse.json({ capas: todas.map((url) => ({ url, nitida: false })), conferido: false }, { headers: SEM_CACHE })
  }
  const cota = cotaDasCapas(usoPorPessoa.get(userId), Date.now(), todas.length)
  usoPorPessoa.set(userId, cota.proxima)
  if (usoPorPessoa.size > 5000) usoPorPessoa.clear()
  const urls = todas.slice(0, cota.cabe)
  // o mesmo leitor do filtro de nudez do filme (uma imagem por chamada, 8 s de teto, sem retry); falha = nulls = desfocada
  const { lerQuadroNoModerador } = await import('@/lib/safety/videoNudity')
  const leituras = await Promise.all(urls.map((url) => lerQuadroNoModerador(url)))
  return NextResponse.json({ capas: todas.map((url, i) => ({ url, nitida: i < urls.length && capaNitida(temChave, leituras[i]) })), conferido: true }, { headers: SEM_CACHE })
}
