// KINEO-LEITOR-DO-ELENCO-2512 — a sonda das duas leituras (lib/cinematic/leitorDoElenco2512.ts): só a conta exata da casa, uma por vez, com teto por instância. Só texto,
// ~US$ 0,0005 por leitura. Não gera imagem nem filme, não grava no banco, não cobra crédito, não escreve o texto em log.
//   POST { tipo: 'objeto', historia, planos } → { objeto, recusa, video, fotos }: a ficha do objeto da história (lib/cinematic/objetoDaHistoria2512.ts) e como ela entraria no pedido
//   POST { tipo: 'ficha', pedido, falas, fichas: [{ nome, canonica }] } → { correcoes, recusas, ms, erro }: quem a história diz que o personagem é (lib/cinematic/fichaCerta2612.ts)
//   POST { tipo: 'hora', pedido?, falas, quadros? } → { horas, quadros, planos, bloco, cabecalhos }: a hora de cada frase e de cada descrição, a que cada plano levaria, e o que o bloco diria (lib/cinematic/horaDoDia2712.ts)
//   POST { tipo: 'nomes', texto } → { protagonista, nomes: [{ texto, ingles, prova }], recusas: [{ texto, motivo }], bruto, ms, status }: como a história também chama o protagonista (lib/cinematic/outrosNomes2612.ts)
//   POST { tipo: 'trecho', pedido, nomes } → { lidos: [{ nome, trecho, inicio, recusa, idade }] }  ·  POST { tipo: 'onde', planos, nomes } → { perguntas, onde, regra } · modelo: 'atual' (de hoje) ou 'substituto' (o que fica depois de 14/01/2027)
//   POST { tipo: 'medir', leitura: 'folha', imagem, ficha: { nome, canonica, tipo, nucleo, genero }, desenho } ou { tipo: 'medir', leitura: 'foto', imagem, mostra, fala, quem: [ficha], desenho } + medir → a leitura da referência e a da foto de cena, como no filme
//     (KINEO-FOTO-COM-FICHA-2612; a imagem pode ser do nosso balde ou a que a fal fez para um filme nosso)
//   POST { tipo: 'medir', leitura: 'elenco', texto } ou { tipo: 'medir', leitura: 'critico', imagem, mostra, fala } + medir: 'hoje' | 'luna' | 'luna-low' → a resposta, o tempo e os tokens (lib/cinematic/medirLeituras2612.ts)
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { lerOnde2512, lerPedidoDaSonda2512, lerTrechos2512, opcoesDoModelo2512, LEITOR_DO_ELENCO_2512_VERSAO } from '@/lib/cinematic/leitorDoElenco2512'
import { pessoaEmCena2512 } from '@/lib/cinematic/pessoaEmCena2512'
import { lerPedidoDaMedida2612, medirLeitura2612 } from '@/lib/cinematic/medirLeituras2612'
import { FICHA_CERTA_2612_VERSAO, lerFichasCertas2612, lerPedidoDaFicha2612 } from '@/lib/cinematic/fichaCerta2612'
import { pedirElencoSemantico } from '@/lib/cinematic/elencoSemantico'
import { horaDoPlano2712, horasDoBloco2712, lerHoraDoFilme2712, lerPedidoDaHora2712, HORA_DO_DIA_2712_VERSAO } from '@/lib/cinematic/horaDoDia2712'
import { lerPedidoDosNomes2612, OUTROS_NOMES_2612_VERSAO } from '@/lib/cinematic/outrosNomes2612'
import { comObjeto2512, comObjetoNaFoto2512, lerObjeto2512, lerPedidoDoObjeto2512, opcoesDoObjeto2512, OBJETO_DA_HISTORIA_2512_VERSAO } from '@/lib/cinematic/objetoDaHistoria2512'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 30

const TETO_POR_INSTANCIA = 300
const estado = { ocupada: false, feitas: 0 }

export async function POST(req: NextRequest) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !contaDaCasaExata(user.email)) return NextResponse.json({ erro: 'nao_e_da_casa' }, { status: 403 })
  const corpo: unknown = await req.json().catch(() => null), medida = lerPedidoDaMedida2612(corpo), objeto = medida ? null : lerPedidoDoObjeto2512(corpo), ficha = medida || objeto ? null : lerPedidoDaFicha2612(corpo), pedido = medida || objeto || ficha ? null : lerPedidoDaSonda2512(corpo)
  const nomes = lerPedidoDosNomes2612(corpo) // só com tipo 'nomes', que nenhuma das outras aceita
  const hora = lerPedidoDaHora2712(corpo) // idem, só com tipo 'hora'
  if (!nomes && !hora) if (!medida && !objeto && !ficha && !pedido) return NextResponse.json({ erro: 'pedido_invalido' }, { status: 400 })
  if (estado.ocupada) return NextResponse.json({ erro: 'ocupada' }, { status: 409 })
  if (estado.feitas >= TETO_POR_INSTANCIA) return NextResponse.json({ erro: 'teto' }, { status: 429 })
  estado.ocupada = true; estado.feitas++
  try {
    if (medida) return NextResponse.json(await medirLeitura2612(medida))
    if (hora) {
      // cada fala é uma cena, com a descrição de mesmo número; o filme inteiro como se fosse um bloco só, e cada cena como se fosse um bloco
      const f = await lerHoraDoFilme2712(hora), cenas = (f.horas ?? []).map((frases, i) => ({ frases, descricoes: [hora.quadros?.[i] ?? ''] })), planos = cenas.map((_, cena) => horaDoPlano2712(cenas, f.quadros, { cena }).h)
      return NextResponse.json({ versao: HORA_DO_DIA_2712_VERSAO, ...f, planos, bloco: horasDoBloco2712(planos, 1, null), cabecalhos: f.horas ? planos.map((p, i) => horasDoBloco2712([p], i + 1, planos[i - 1]?.hora ?? null).cabecalho) : null })
    }
    if (ficha) return NextResponse.json({ versao: FICHA_CERTA_2612_VERSAO, ...(await lerFichasCertas2612(ficha)) })
    if (nomes) { const r = await pedirElencoSemantico(nomes.texto, { outrosNomes: true }), p = r.elenco?.protagonist ?? null; return NextResponse.json({ versao: OUTROS_NOMES_2612_VERSAO, protagonista: p && { nome: p.name, papel: p.role, papel_no_texto: p.role_text, tipo: p.kind }, nomes: r.elenco?.outros_nomes ?? [], recusas: r.elenco?.nomes_recusados ?? [], bruto: r.raw, ms: r.ms, status: r.status }) }
    if (objeto) { const r = await lerObjeto2512(objeto, opcoesDoObjeto2512()); return NextResponse.json({ versao: OBJETO_DA_HISTORIA_2512_VERSAO, ...r, video: comObjeto2512(['HEADER.', ...objeto.planos].join('\n'), r.objeto), fotos: objeto.planos.map((p) => comObjetoNaFoto2512(p, r.objeto)) }) }
    if (!pedido) return NextResponse.json({ erro: 'pedido_invalido' }, { status: 400 })
    const opts = opcoesDoModelo2512(pedido.qual)
    if (pedido.tipo === 'trecho') return NextResponse.json({ versao: LEITOR_DO_ELENCO_2512_VERSAO, ...(await lerTrechos2512(pedido.pedido, pedido.nomes, opts)) })
    const r = await lerOnde2512(pedido.planos, pedido.nomes, opts)
    return NextResponse.json({ versao: LEITOR_DO_ELENCO_2512_VERSAO, ...r, regra: r.perguntas.map((q) => pessoaEmCena2512(pedido.planos[q.plano], q.nome)) })
  } finally { estado.ocupada = false }
}
