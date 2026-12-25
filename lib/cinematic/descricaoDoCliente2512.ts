// KINEO-DESCRICAO-DO-CLIENTE-2512 — em 7 de 33 filmes com duas pessoas ou mais o cliente descreveu a pessoa e o motor recebeu outra: menino de 10 anos virou idosa,
// adolescente virou adulto, casal de gatos virou casal de gente. A lista de personagens já lê parte deles; aqui ficam as duas formas que ela não lê:
//   1. o papel antes da idade: "NOME — Protagonista de 15 anos, garoto…";
//   2. a frase corrida ("a lonely 10-year-old boy named Leo"), também depois da letra 600, onde a tela corta o pedido. Só a leitura da APARÊNCIA usa o pedido inteiro;
// O que o cliente escreveu vence o que nós inventamos. Duas descrições diferentes da mesma pessoa = dúvida = nada muda. Quem o cliente não descreveu fica byte a byte.
// Idade nunca é trocada nem arredondada: vai como está escrita. Módulo puro.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { canonicaLiteral, figuraConhecidaJuiz, literalDaCanonica } from '@/lib/cinematic/juizFicha'
import { generoDoNome } from '@/lib/cinematic/elencoEpoca'
import { figuraConhecida } from '@/lib/cinematic/personagemAjuste'
import { apostoDoPedido, nomeadoNoPedido, trechoDescreve } from '@/lib/cinematic/fichaDoPedido'
import { descricaoNaLista2512, linhasDaLista2512, TRACO_2512 } from '@/lib/cinematic/listaDePersonagens2512'

export type ModoDescricaoDoCliente2512 = 'off' | 'public'
/** 'off' = as fichas e as marcações de antes, byte a byte. */
export const DESCRICAO_DO_CLIENTE_2512: ModoDescricaoDoCliente2512 = 'public'
export const DESCRICAO_DO_CLIENTE_2512_VERSAO = 'descricao_do_cliente_2512_v1'
export const TETO = 200

export const limpa = (s: string) => s.replace(/\s+/g, ' ').trim()
export const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const palavra = (s: string, f = 'iu') => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, f)
export const norma = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

// ── quem é: sexo, idade e espécie, para saber se a ficha contradiz o cliente ──
const MULHER = palavra("woman|girl|lady|female|mother|mom|grandmother|grandma|daughter|sister|queen|princess|mulher|menina|garota|moça|senhora|mãe|avó|filha|irmã|rainha|mujer|niña|chica|señora|madre|abuela|hija|hermana|reina")
const HOMEM = palavra("man|boy|guy|male|father|dad|grandfather|grandpa|son|brother|king|prince|homem|menino|garoto|rapaz|senhor|pai|avô|filho|irmão|rei|hombre|niño|chico|señor|padre|abuelo|hijo|hermano|rey")
const CRIANCA = palavra("boy|girl|kid|child|toddler|baby|teen|teenager|teenage|menino|menina|garoto|garota|criança|adolescente|niño|niña|chico|chica")
const VELHO = palavra("old (?:man|woman|lady)|elderly|grandmother|grandfather|grandma|grandpa|avó|avô|idos[oa]|abuel[oa]|ancian[oa]|senhora idosa")
const POR_EXTENSO: Record<string, number> = Object.fromEntries([
  'one um uma uno una', 'two dois duas dos', 'three três tres', 'four quatro cuatro', 'five cinco', 'six seis', 'seven sete siete', 'eight oito ocho', 'nine nove nueve', 'ten dez diez', 'eleven onze once', 'twelve doze doce',
  'thirteen treze trece', 'fourteen catorze quatorze catorce', 'fifteen quinze quince', 'sixteen dezesseis dezasseis dieciséis', 'seventeen dezessete dezassete diecisiete', 'eighteen dezoito dieciocho',
].flatMap((l, i) => l.split(' ').map((p) => [p, i + 1])))
const N = `\\d{1,3}|${Object.keys(POR_EXTENSO).join('|')}`
const IDADE = new RegExp(`(?<![\\p{L}\\p{N}])(${N})(?:[- ]?years?[- ]?old|[- ]?yo(?![\\p{L}])|\\s+anos|\\s+años)(?![\\p{L}])|(?<![\\p{L}\\p{N}])aged\\s+(${N})(?![\\p{L}\\p{N}])`, 'iu')
const numero = (s: string): number => (/^\d+$/.test(s) ? Number(s) : POR_EXTENSO[s.toLowerCase()])
export const idadeEscrita2512 = (t: string): number | null => idadeDe(t)
const idadeDe = (t: string): number | null => { const m = IDADE.exec(t); return m ? numero(m[1] ?? m[2]) : null }
function contradiz(ficha: string, cliente: string): boolean {
  const sexo = (t: string) => (MULHER.test(t) === HOMEM.test(t) ? null : MULHER.test(t))
  const a = sexo(ficha), b = sexo(cliente)
  if (a !== null && b !== null && a !== b) return true
  const ia = idadeDe(ficha), ib = idadeDe(cliente)
  if (ib !== null && ia !== ib) return true
  if (CRIANCA.test(cliente) && !CRIANCA.test(ficha) && sexo(ficha) !== null && ib === null) return true // "niña" e a ficha diz mulher de 30
  return (CRIANCA.test(cliente) && VELHO.test(ficha)) || (VELHO.test(cliente) && CRIANCA.test(ficha))
}

// ── 1. o papel antes da idade ──
const PAPEL_COM_IDADE = /^(?:(?:the\s+)?(?:main character|protagonist|hero(?:ine)?|villain|antagonist|lead)|(?:o\s+|a\s+)?(?:protagonista|personagem principal|vil[ãa]o?|antagonista|her[óo]i|hero[ií]na)|(?:el\s+|la\s+)?(?:personaje principal|villan[oa]|h[ée]roe))(?:\s+principal)?\s*(?:,?\s*(?:de\s+|aged\s+)?(\d{1,3}(?:\s*(?:anos|años)|[- ]years?[- ]old)?))?\s*[,:–—-]\s*/iu
const SER_NO_COMECO = /^(?:(?:an?|um|uma|un|una)\s+)?(?:[\p{L}\p{N}'’-]+\s+){0,3}?(?:man|woman|boy|girl|kid|child|teen|teenager|creature|being|entity|dragon|robot|monster|homem|mulher|menino|menina|garoto|garota|rapaz|moça|jovem|criança|criatura|entidade|dragão|robô|monstro|hombre|mujer|niño|niña|chico|chica|joven|criatura|entidad|monstruo)(?:\s+[\p{L}-]+){0,3}?(?=\s*[,.;]|$|\s+(?:with|wearing|com|con|vestindo|usando)\s)/iu
function papelAntesDaIdade(pedido: string, nome: string): string[] {
  return linhasDaLista2512(pedido, nome).flatMap(({ corpo }) => {
    const m = PAPEL_COM_IDADE.exec(corpo)
    if (!m) return []
    const frase = limpa(corpo.slice(m[0].length)).split(/(?<=[.;])\s+/u)[0].replace(/[\s.,;:]+$/u, '')
    if (!SER_NO_COMECO.test(frase) || !TRACO_2512.test(frase)) return []
    const idade = limpa(m[1] ?? '')
    return [limpa(idade && idadeDe(frase) === null ? `${/\D/.test(idade) ? idade : `${idade} years old`}, ${frase}` : frase)]
  })
}

// ── 2. a frase corrida ──
/** "um menino de 10 anos chamado Leo", "una niña llamada Ana, de ocho años". */
const chamado = (nome: string) => new RegExp(`(?<![\\p{L}\\p{N}])(um|uma|un|una|o|a|el|la)\\s+([^.,;:!?()\\n"“”]{2,120}?)\\s+(?:chamad[oa]|llamad[oa])\\s+${escapa(nome)}(?![\\p{L}\\p{N}-])(?:,\\s*de\\s+((?:${N})\\s+(?:anos|años)))?`, 'giu')
/** "Leo is a 10-year-old boy with curly hair." / "Leo é um menino de 10 anos." */
const ehUm = (nome: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escapa(nome)}\\s+(?:is|was|é|era|es)\\s+(an?|um|uma|un|una)\\s+([^,.;:!?\\n()"“”]{3,160})(?=[,.;:!?\\n]|$)`, 'giu')
const EM_PT_ES = /^(?:[\p{L}-]+\s+){0,2}(?:menin[oa]|garot[oa]|rapaz|moça|homem|mulher|jovem|criança|senhora?|niñ[oa]|chic[oa]|hombre|mujer|joven|ancian[oa])(?:\s+(?:de\s+[\p{L}\d]+\s+(?:anos|años)|[\p{L}-]+)){0,2}$/iu
const TRACOS_DO_CORPO = 'hair|bangs|braids?|curls|freckles|beard|moustache|mustache|eyes|skin|fur|muzzle|mane|tail|ears|stripes|spots|whiskers|wings|horns|collar|coat|raincoat|jacket|hoodie|sweater|shirt|t-shirt|dress|skirt|suit|robe|cloak|cape|armou?r|hat|cap|helmet|mask|scarf|apron|overalls|jeans|pants|trousers|shorts|boots|sneakers|shoes|glasses'
/** "with straight bobbed hair, bangs and large blue-gray eyes": só traço atrás de traço; o verbo que vem depois fica de fora. */
export const COMPLEMENTO = new RegExp(`^\\s+(?:with|wearing)\\s+(?:[\\p{L}\\d'’-]+\\s+){0,4}?(?:${TRACOS_DO_CORPO})(?![\\p{L}])(?:(?:\\s*,\\s*(?:and\\s+)?|\\s+and\\s+)(?:(?!(?:and|then|she|he|they|who|while)\\s)[\\p{L}\\d'’-]+\\s+){0,4}?(?:${TRACOS_DO_CORPO})(?![\\p{L}]))*`, 'iu')
/** A idade colada ao nome: "ten-year-old Leo", "Leo, 10, finds", "Leo (10)", "Leo, aged ten". */
function idadesColadas(pedido: string, nome: string): string[] {
  const n = escapa(nome), fim = '(?![\\p{L}\\p{N}-])'
  return [new RegExp(`(?<![\\p{L}\\p{N}])(${N})[- ]years?[- ]old\\s+(?:boy\\s+|girl\\s+)?${n}${fim}`, 'giu'), new RegExp(`(?<![\\p{L}\\p{N}])${n}(?:,\\s*|\\s*\\()(?:aged\\s+|de\\s+)?(${N})(?:\\s+(?:anos|años|years?\\s+old)|[- ]years?[- ]old)?\\s*[,).](?!\\s*(?:${N})(?![\\p{L}]))`, 'giu')]
    .flatMap((re) => [...pedido.matchAll(re)].map((m) => `${numero(m[1])}-year-old`))
}
function fraseCorrida(pedido: string, f: FichaDePersonagem, outros: readonly string[]): string[] {
  const saida: string[] = []
  for (const frase of pedido.split(/(?<=[.!?])\s+|\n+/u)) {
    if (!frase.includes(f.nome)) continue
    const nomeado = nomeadoNoPedido(frase, f, outros)
    if (nomeado) { const depois = frase.slice(frase.indexOf(f.nome, frase.indexOf(nomeado)) + f.nome.length), c = COMPLEMENTO.exec(depois)?.[0]; saida.push(limpa(nomeado + (c ?? ''))) }
    const aposto = apostoDoPedido(frase, f, outros)
    if (aposto) saida.push(aposto)
    for (const m of frase.matchAll(ehUm(f.nome))) { const t = limpa(m[2]); if (trechoDescreve(t, m[1], f) || (f.tipo === 'humano' && EM_PT_ES.test(t))) saida.push(t) }
    if (f.tipo === 'humano') for (const m of frase.matchAll(chamado(f.nome))) { const t = limpa(m[2]); if (trechoDescreve(t, m[1], f) || EM_PT_ES.test(t)) saida.push(limpa(m[3] ? `${t} de ${m[3]}` : t)) }
  }
  return saida
}

/** O que o cliente escreveu desta pessoa, ou null (não descreveu, ou descreveu de dois jeitos). */
export function descricaoDoCliente2512(pedido: string, f: FichaDePersonagem, outros: readonly string[] = [], modo: ModoDescricaoDoCliente2512 = DESCRICAO_DO_CLIENTE_2512): string | null {
  if (modo !== 'public' || !pedido || !/^\p{Lu}/u.test(f.nome) || descricaoNaLista2512(pedido, f.nome, outros)) return null
  const lidas = [...papelAntesDaIdade(pedido, f.nome), ...fraseCorrida(pedido, f, outros)].filter((t) => !outros.some((o) => o && o !== f.nome && palavra(escapa(o), 'u').test(t)))
  const idades = [...new Set([...idadesColadas(pedido, f.nome), ...lidas.flatMap((t) => (idadeDe(t) === null ? [] : [`${idadeDe(t)}-year-old`]))])]
  if (idades.length > 1) return null // duas idades: dúvida
  const unicas = lidas.filter((t, i) => !lidas.some((u, k) => k !== i && (norma(u).includes(norma(t)) && (norma(u) !== norma(t) || k < i)))) // a mais completa
  if (unicas.length > 1 || (!unicas.length && !idades.length)) return null
  const d = unicas.length && (idadeDe(unicas[0]) !== null || !idades.length) ? unicas[0] : limpa(`${idades[0]} ${unicas[0] ?? ''}`)
  if (d.length <= TETO) return d
  const v = d.slice(0, TETO).lastIndexOf(',')
  return v < 30 ? null : d.slice(0, v)
}

/** O elenco com as palavras do cliente. `trocas` = [ficha de antes, ficha nova]. Nunca mexe no objeto recebido. */
export function elencoComDescricaoDoCliente2512(ideiaDaTela: unknown, elenco: readonly FichaDePersonagem[], inteiro?: string | null): { elenco: FichaDePersonagem[]; trocas: Array<[string, string]> } {
  const pedido = String((typeof inteiro === 'string' && inteiro) || (typeof ideiaDaTela === 'string' ? ideiaDaTela : '')).replace(/\r\n?/g, '\n').replace(/\[[^\]\n]{0,400}\]/g, ' ').replace(/\*{2,}/g, '').slice(0, 4000)
  const nomes = elenco.map((f) => f.nome), trocas: Array<[string, string]> = []
  const saida = elenco.map((f) => {
    if ((f.origem as string) === 'mitica' || figuraConhecidaJuiz(f.nome) || figuraConhecida(f.nome)) return { ...f }
    const d = descricaoDoCliente2512(pedido, f, nomes)
    if (!d) return { ...f }
    const jaTem = norma(literalDaCanonica(f.canonica) ?? '')
    if (norma(f.canonica).includes(norma(d)) || (jaTem && jaTem.includes(norma(d)))) return { ...f }
    if (!contradiz(f.canonica, d) && !TRACO_2512.test(d)) return { ...f } // não acrescenta nada ao que já ia
    const canonica = canonicaLiteral(f, d, null, null)
    trocas.push([f.canonica, canonica])
    return { ...f, canonica, origem: 'autor' as FichaDePersonagem['origem'], genero: MULHER.test(d) === HOMEM.test(d) ? f.genero : MULHER.test(d) ? 'woman' as const : 'man' as const }
  })
  return { elenco: saida, trocas }
}
