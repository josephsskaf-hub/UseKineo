// KINEO-LEITOR-DO-ELENCO-2512 — a sonda das duas leituras (lib/cinematic/leitorDoElenco2512.ts): só a conta exata da casa, uma por vez, com teto por instância. Só texto,
// ~US$ 0,0005 por leitura. Não gera imagem nem filme, não grava no banco, não cobra crédito, não escreve o texto em log.
//   POST { tipo: 'trecho', pedido, nomes } → { lidos: [{ nome, trecho, inicio, recusa, idade }] }  ·  POST { tipo: 'onde', planos, nomes } → { perguntas, onde, regra } · modelo: 'atual' (de hoje) ou 'substituto' (o que fica depois de 14/01/2027)
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { lerOnde2512, lerPedidoDaSonda2512, lerTrechos2512, opcoesDoModelo2512, LEITOR_DO_ELENCO_2512_VERSAO } from '@/lib/cinematic/leitorDoElenco2512'
import { pessoaEmCena2512 } from '@/lib/cinematic/pessoaEmCena2512'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 30

const TETO_POR_INSTANCIA = 300
const estado = { ocupada: false, feitas: 0 }

export async function POST(req: NextRequest) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !contaDaCasaExata(user.email)) return NextResponse.json({ erro: 'nao_e_da_casa' }, { status: 403 })
  const pedido = lerPedidoDaSonda2512(await req.json().catch(() => null))
  if (!pedido) return NextResponse.json({ erro: 'pedido_invalido' }, { status: 400 })
  if (estado.ocupada) return NextResponse.json({ erro: 'ocupada' }, { status: 409 })
  if (estado.feitas >= TETO_POR_INSTANCIA) return NextResponse.json({ erro: 'teto' }, { status: 429 })
  estado.ocupada = true; estado.feitas++
  try {
    const opts = opcoesDoModelo2512(pedido.qual)
    if (pedido.tipo === 'trecho') return NextResponse.json({ versao: LEITOR_DO_ELENCO_2512_VERSAO, ...(await lerTrechos2512(pedido.pedido, pedido.nomes, opts)) })
    const r = await lerOnde2512(pedido.planos, pedido.nomes, opts)
    return NextResponse.json({ versao: LEITOR_DO_ELENCO_2512_VERSAO, ...r, regra: r.perguntas.map((q) => pessoaEmCena2512(pedido.planos[q.plano], q.nome)) })
  } finally { estado.ocupada = false }
}
