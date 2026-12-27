// OLHO-QUE-ENXERGA-2712 — a sonda do leitor de imagem (lib/cinematic/olhoDaFal2712.ts), para medir quem enxerga melhor antes de trocar o conferente das fotos.
//   POST { leitor, imagem, sistema, texto, gasto, detalhe?, pensa?, max_tokens? } → { conteudo, usd, gasto, ms, status, tokens, erro }
// Só o fundador confirmado, uma olhada por vez, só imagem que a fal fez para filme nosso, ou uma dessas girada ou colada no navegador (JPEG ou PNG dentro do pedido, até 1,5 MB, sem gravar em lugar nenhum). Gasta o saldo da fal (de US$ 0,0004 a US$ 0,005 por olhada) e para em US$ 0,30: pela conta de quem chama e pela deste servidor.
// Não gera imagem nem filme, não grava no banco, não cobra crédito e não escreve a imagem nem o texto em log.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import { cabeNoTeto2712, lerPedidoDoOlho2712, olharPelaFal2712 } from '@/lib/cinematic/olhoDaFal2712'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 30

const estado = { ocupada: false, gasto: 0 }
const diz = (corpo: Record<string, unknown>, status = 200) => NextResponse.json(corpo, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !isConfirmedFounder(user)) return diz({ erro: 'so_o_dono' }, 403)
  const pedido = lerPedidoDoOlho2712(await req.json().catch(() => null))
  if (!pedido) return diz({ erro: 'pedido_invalido' }, 400)
  if (estado.ocupada) return diz({ erro: 'ocupada' }, 409)
  if (!cabeNoTeto2712(Math.max(pedido.gasto, estado.gasto))) return diz({ erro: 'teto', gasto: Math.max(pedido.gasto, estado.gasto) }, 429)
  estado.ocupada = true
  try {
    const r = await olharPelaFal2712(pedido, { timeoutMs: 20_000 })
    estado.gasto += r.usd
    return diz({ ...r, gasto: pedido.gasto + r.usd }, r.conteudo === null ? 502 : 200)
  } finally { estado.ocupada = false }
}
