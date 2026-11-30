// KINEO-CAPA-CONFERIDA-3011 — POST /api/film-preview/covers { urls: string[] } → { capas: [{ url, nitida }] }
// Confere a CAPA de cada cena da prévia do filme (o quadro de referência que a tela já recebe) no omni-moderation, com a régua do filtro de
// nudez (lib/safety/capaDaCena). Só para quem está logado (auth.getUser; nada vem do corpo além das URLs). Não grava, não cobra, não chama a
// fal. Sem OPENAI_API_KEY no ambiente, toda capa volta desfocada. A resposta nunca diz "nítida" sem uma leitura limpa.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { capaNitida, capasParaConferir } from '@/lib/safety/capaDaCena'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

const SEM_CACHE = { 'Cache-Control': 'private, no-store, max-age=0' }

export async function POST(req: Request) {
  let userId: string | null = null
  try {
    const { data: { user }, error } = await createClient().auth.getUser()
    if (!error && user) userId = user.id
  } catch { /* sem sessão */ }
  if (!userId) return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: SEM_CACHE })

  let corpo: unknown = null
  try { corpo = await req.json() } catch { /* corpo ruim = lista vazia */ }
  const urls = capasParaConferir((corpo as { urls?: unknown } | null)?.urls)
  const temChave = Boolean(process.env.OPENAI_API_KEY)
  if (!temChave || urls.length === 0) {
    return NextResponse.json({ capas: urls.map((url) => ({ url, nitida: false })), conferido: false }, { headers: SEM_CACHE })
  }
  // o mesmo leitor do filtro de nudez do filme (uma imagem por chamada, 8 s de teto, sem retry); falha = nulls = desfocada
  const { lerQuadroNoModerador } = await import('@/lib/safety/videoNudity')
  const leituras = await Promise.all(urls.map((url) => lerQuadroNoModerador(url)))
  return NextResponse.json({ capas: urls.map((url, i) => ({ url, nitida: capaNitida(temChave, leituras[i]) })), conferido: true }, { headers: SEM_CACHE })
}
