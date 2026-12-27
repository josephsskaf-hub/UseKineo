// KINEO-SONDA-DA-FOLHA-2511 — a sonda da folha (lib/cinematic/sondaDaFolha2511.ts): só a lista exata da casa, uma por vez, sem repetir o mesmo pedido.
//   POST { nome, tipo, genero?, canonica, look_phrase, filme_fotorreal, sem_nome, seed } → { prompt, url, descricao, especie, leitura, veredito, custo_usd, erro }
//   POST { modo: 'ler', url, nome, tipo, canonica, filme_fotorreal, aparencia? } → { url, descricao, especie, leitura, veredito, custo_usd, erro }   [volta 3: só ler, ≈ US$ 0,0006]
// Não grava no banco, não cobra crédito, não gera filme. A folha vai ao nosso bucket (a URL da fal expira); o modo "só ler" só aceita URL do nosso bucket.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateCinematicSceneStill } from '@/lib/hollywood/anchors'
import { gerarStillOuRetrato2612 } from '@/lib/cinematic/folhaDoObjetoServer2612' // KINEO-FOTO-COM-FICHA-2612 — com `retrato: true`, a folha sai como no filme realista; sem ele, o pedido de sempre, para comparar os dois
import { persistFastStill } from '@/lib/fastAiScene'
import { formaNaSonda, lerAFolha } from '@/lib/cinematic/juizDaFolha2411'
import { admitirSonda, chaveDaLeitura, chaveDaSonda, lerPedidoDaSonda, lerPedidoDeLeitura, liberarSonda, novoEstadoDaSonda, rodarLeituraDaSonda, rodarSondaDaFolha } from '@/lib/cinematic/sondaDaFolha2511'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 60

const estado = novoEstadoDaSonda()
const RECUSA: Record<string, number> = { nao_e_da_casa: 403, ocupada: 409, repetida: 409, teto: 429 }

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const corpo = await req.json().catch(() => null)
  if (!user) return NextResponse.json({ erro: 'nao_e_da_casa' }, { status: 403 })
  const ler = (descricao: string, url: string, aparencia = false /* KINEO-FOTOS-QUE-COMBINAM-2612 */) => aparencia ? lerAFolha(descricao, url, { forma: formaNaSonda(), aparencia: true }) : lerAFolha(descricao, url, { forma: formaNaSonda() }) // a sonda pergunta a forma; o filme não
  if (corpo && typeof corpo === 'object' && (corpo as { modo?: unknown }).modo === 'ler') {
    const leitura = lerPedidoDeLeitura(corpo, process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
    if (!leitura) return NextResponse.json({ erro: 'pedido_invalido' }, { status: 400 })
    const admissaoLeitura = admitirSonda(estado, user.email, chaveDaLeitura(leitura), 'ler')
    if (admissaoLeitura !== 'ok') return NextResponse.json({ erro: admissaoLeitura }, { status: RECUSA[admissaoLeitura] ?? 400 })
    try {
      const r = await rodarLeituraDaSonda(leitura, { ler })
      return NextResponse.json(r, { status: r.erro ? 502 : 200 })
    } finally {
      liberarSonda(estado)
    }
  }
  const pedido = lerPedidoDaSonda(corpo)
  if (!pedido) return NextResponse.json({ erro: 'pedido_invalido' }, { status: 400 })
  const admissao = admitirSonda(estado, user.email, chaveDaSonda(pedido) + ((corpo as { retrato?: unknown }).retrato === true ? '|retrato' : ''))
  if (admissao !== 'ok') return NextResponse.json({ erro: admissao }, { status: RECUSA[admissao] ?? 400 })
  try {
    const daCasa2612 = (corpo as { retrato?: unknown }).retrato === true, historia2612 = (corpo as { historia?: unknown }).historia // KINEO-FOTO-COM-FICHA-2612
    const r = await rodarSondaDaFolha(daCasa2612 ? { ...pedido, historia: typeof historia2612 === 'string' ? historia2612.slice(0, 500) : '' } : pedido, {
      gerar: (prompt, seed) => (corpo as { retrato?: unknown }).retrato === true ? gerarStillOuRetrato2612({ scenePrompt: prompt, styleSuffix: '', seed, pollWindowMs: 25_000, aspect: '9:16', casa2612: true })
        : generateCinematicSceneStill({ scenePrompt: prompt, styleSuffix: '', seed, pollWindowMs: 25_000, aspect: '9:16' }),
      guardar: (url) => persistFastStill(url, 10_000),
      ler,
    })
    return NextResponse.json(r, { status: r.erro ? 502 : 200 })
  } finally {
    liberarSonda(estado)
  }
}
