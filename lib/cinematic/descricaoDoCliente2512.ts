// KINEO-DESCRICAO-DO-CLIENTE-2512 — em 7 de 33 filmes com duas pessoas ou mais o cliente descreveu a pessoa e o motor recebeu outra: menino de 10 anos virou idosa,
// adolescente virou adulto, casal de gatos virou casal de gente. A lista de personagens já lê parte deles; aqui ficam as três formas que ela não lê:
//   1. o papel antes da idade: "NOME — Protagonista de 15 anos, garoto…";
//   2. a frase corrida ("a lonely 10-year-old boy named Leo"), também depois da letra 600, onde a tela corta o pedido. Só a leitura da APARÊNCIA usa o pedido inteiro;
//   3. o bicho sem nome: o nosso roteiro diz "she smiles" e a marcação de busca vira "woman". A espécie que o cliente pediu volta à marcação e ao plano.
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
const TETO = 200

const limpa = (s: string) => s.replace(/\s+/g, ' ').trim()
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const palavra = (s: string, f = 'iu') => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, f)
const norma = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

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
const SER_NO_COMECO = /^(?:(?:an?|um|uma|un|una)\s+)?(?:[\p{L}\p{N}'’-]+\s+){0,3}?(?:man|woman|boy|girl|kid|child|teen|teenager|creature|being|entity|dragon|robot|monster|homem|mulher|menino|menina|garoto|garota|rapaz|moça|jovem|criança|criatura|entidade|dragão|robô|monstro|hombre|mujer|niño|niña|chico|chica|joven|criatura|entidad|monstruo)(?:\s+[\p{L}-]+){0,3}(?=\s*[,.;]|$)/iu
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
const COMPLEMENTO = new RegExp(`^\\s+(?:with|wearing)\\s+(?:[\\p{L}\\d'’-]+\\s+){0,4}?(?:${TRACOS_DO_CORPO})(?![\\p{L}])(?:(?:\\s*,\\s*(?:and\\s+)?|\\s+and\\s+)(?:(?!(?:and|then|she|he|they|who|while)\\s)[\\p{L}\\d'’-]+\\s+){0,4}?(?:${TRACOS_DO_CORPO})(?![\\p{L}]))*`, 'iu')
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

// ── 3. a espécie que o cliente pediu ──
const BICHO = 'cat|kitten|dog|puppy|fox|bear|rabbit|bunny|mouse|rat|hamster|owl|duck|penguin|lion|lioness|tiger|wolf|deer|horse|pony|pig|cow|sheep|goat|chicken|rooster|parrot|bird|squirrel|hedgehog|raccoon|panda|koala|otter|frog|turtle|elephant|giraffe|zebra|monkey|dolphin|whale|dragon|dinosaur|robot|alien|monster|gato|gata|cachorro|cachorra|raposa|urso|coelho|coelha|perro|perra|zorro|oso|conejo'
const GENTE_NO_PEDIDO = palavra('man|men|woman|women|boys?|girls?|persons?|people|humans?|kids?|child|children|lad(?:y|ies)|guys?|owner|farmer|teacher|grandm\\p{L}*|grandp\\p{L}*|homens?|mulher(?:es)?|menin[oa]s?|garot[oa]s?|pessoas?|crianças?|don[oa]|hombres?|mujer(?:es)?|niñ[oa]s?|personas?|gente|dueñ[oa]|I|my|me|we|our|you|your|eu|meu|minha|yo|mi')
const DIA_OU_MES = /^(?:mon|tues|wednes|thurs|fri|satur|sun)day$|^(?:january|february|march|april|may|june|july|august|september|october|november|december|christmas|halloween)$/iu
/** Alguém com nome ("Emma feeds a black cat"): há gente na história, e o bicho não toma o lugar dela. */
const temNome = (t: string): boolean => [...t.matchAll(/\p{Lu}\p{Ll}{2,}/gu)].some((m) => !DIA_OU_MES.test(m[0]) && (/[\p{Ll},;]\s$/u.test(t.slice(Math.max(0, (m.index ?? 0) - 2), m.index)) || generoDoNome(m[0]) !== null))
  || /(?:^|[.!?\n]\s*)(?!(?:An?|The|This|That|It|She|He|One|Each|Every|Uma?|Una?|El|La|O|Os|As)\s)\p{Lu}\p{Ll}+\s+\p{Ll}{2,}s\s/u.test(t) // "Zorin feeds a black cat": nome que a lista não conhece
const FEMEA = palavra('female|she|her|hers|girlfriend|wife|mother|mom|lioness|gata|cachorra|coelha|perra|ela|ella|fêmea|namorada|esposa|hembra|novia')
const MACHO = palavra('male|he|his|him|boyfriend|husband|father|dad|ele|él|macho|namorado|marido|novio|esposo')
const NAO_E_QUALIDADE = palavra('an?|the|and|or|of|is|are|was|with|in|on|at|to|her|his|its|like|um|uma|un|una|o|a|e|y|de|que')
const VAZIO = palavra('adorable|cute|lovely|beautiful|sweet|charming|little|small|tiny|big|large|young|old|fluffy|happy|sad|sleeping|lonely|funny')

export interface BichoDoPedido2512 { curto: string; descricao: string; especie: string; femea: boolean | null }
/** Os bichos sem nome do pedido (1 ou 2), quando o pedido não tem gente nenhuma. null = não se sabe. */
export function bichosDoPedido2512(pedido: string): BichoDoPedido2512[] | null {
  const t = String(pedido ?? '').replace(/\[[^\]\n]{0,400}\]/g, ' ').slice(0, 4000)
  if (!t.trim() || GENTE_NO_PEDIDO.test(t) || temNome(t)) return null
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(an?|um|uma|un|una)\\s+((?:[\\p{L}\\d'’-]+\\s+){0,6}?)(${BICHO})(?![\\p{L}\\p{N}])`, 'giu')
  const achados = [...t.matchAll(re)].filter((m) => !NAO_E_QUALIDADE.test(m[2]) && !/\p{Lu}/u.test(m[2]))
  if (achados.length < 1 || achados.length > 2) return null
  const bichos = achados.map((m): BichoDoPedido2512 => {
    const qual = limpa(m[2]), depois = t.slice((m.index ?? 0) + m[0].length), antes = t.slice(Math.max(0, (m.index ?? 0) - 40), m.index), especie = m[3].toLowerCase()
    const compl = COMPLEMENTO.exec(depois)?.[0] ?? '', perto = `${qual} ${especie} ${/,\s*$/.test(antes) ? antes.split(/[.;]/).pop()!.split(/\s+/).slice(-3).join(' ') : ''}`
    const f = FEMEA.test(perto.replace(/\b(?:her|his)\b/giu, '')), h = MACHO.test(perto.replace(/\b(?:her|his)\b/giu, ''))
    const essencial = qual.split(' ').filter((w) => w && !VAZIO.test(w)).slice(-3).join(' ')
    return { especie, curto: limpa(`${essencial} ${especie}`), descricao: limpa(`${qual} ${especie}${compl}`).slice(0, TETO), femea: f === h ? null : f }
  })
  const [a, b] = bichos
  if (!b) { if (a.femea === null && FEMEA.test(t) !== MACHO.test(t)) a.femea = FEMEA.test(t); return bichos }
  if (a.femea !== null && b.femea === null) b.femea = !a.femea
  if (b.femea !== null && a.femea === null) a.femea = !b.femea
  return a.femea === null || a.femea === b.femea || a.curto === b.curto ? null : bichos
}

const ADJ_DE_GENTE = '(?:(?:young|elderly|adult|beautiful|smiling|happy|sad|old|middle-aged)\\s+)?'
const DE_MULHER = new RegExp(`(?<![\\p{L}\\p{N}])(an?\\s+|one\\s+)?${ADJ_DE_GENTE}(?:woman|lady|girl)(['’]s)?(?![\\p{L}\\p{N}])`, 'giu')
const DE_HOMEM = new RegExp(`(?<![\\p{L}\\p{N}])(an?\\s+|one\\s+)?${ADJ_DE_GENTE}(?:man|guy|boy)(['’]s)?(?![\\p{L}\\p{N}])`, 'giu')
const DE_PESSOA = new RegExp(`(?<![\\p{L}\\p{N}])(an?\\s+|one\\s+)?${ADJ_DE_GENTE}(?:person)(['’]s)?(?![\\p{L}\\p{N}])`, 'giu')
const DO_CASAL = /(?<![\p{L}\p{N}])(an?\s+|the\s+)?(?:young\s+|happy\s+)?(?:couple|two people)(?![\p{L}\p{N}])/giu
/** O texto de imagem com o bicho no lugar da pessoa que NÓS pusemos. Sem saber quem é quem, o mesmo texto.
 *  `comTraco` = no plano, o segundo bicho leva a descrição inteira na 1ª vez: só o primeiro tem ficha. */
export function comEspecie2512(texto: string, bichos: readonly BichoDoPedido2512[] | null, comTraco = false): string {
  let t = String(texto ?? '')
  if (!bichos?.length) return t
  const um = (b: BichoDoPedido2512) => (_m: string, artigo: string | undefined, posse: string | undefined) => `${artigo ? (/^[aeiou]/i.test(b.curto) ? 'an ' : 'a ') : ''}${b.curto}${posse ?? ''}`
  if (bichos.length === 1) {
    if (DE_MULHER.test(t) && DE_HOMEM.test(t)) { DE_MULHER.lastIndex = 0; DE_HOMEM.lastIndex = 0; return t }
    DE_MULHER.lastIndex = 0; DE_HOMEM.lastIndex = 0
    return t.replace(DE_MULHER, um(bichos[0])).replace(DE_HOMEM, um(bichos[0])).replace(DE_PESSOA, um(bichos[0]))
  }
  const ela = bichos.find((b) => b.femea)!, ele = bichos.find((b) => b.femea === false)!
  t = t.replace(DE_MULHER, um(ela)).replace(DE_HOMEM, um(ele))
  t = t.replace(DO_CASAL, () => `the ${ela.curto} and the ${ele.curto}`)
  const { curto, descricao } = bichos[1]
  if (!comTraco || t === texto || descricao === curto || !t.includes(curto)) return t
  const solto = new RegExp(`${escapa(curto)}(?!['’]s|[\\p{L}])`, 'u')
  return solto.test(t) ? t.replace(solto, () => descricao) : `${t.trim().replace(/[.\s]+$/u, '')}. The ${curto}: ${descricao}.` // "owl's forehead": o traço vai numa frase própria
}
/** O roteiro que nós escrevemos, com a espécie certa SÓ nas marcações de busca. A fala não muda uma letra. */
export function roteiroComEspecie2512(roteiro: string, pedido: string | null | undefined, modo: ModoDescricaoDoCliente2512 = DESCRICAO_DO_CLIENTE_2512): { roteiro: string; bichos: BichoDoPedido2512[] | null } {
  const igual = { roteiro, bichos: null }
  if (modo !== 'public' || !pedido || norma(pedido) === norma(roteiro)) return igual
  const bichos = bichosDoPedido2512(pedido)
  if (!bichos) return igual
  const fala = roteiro.replace(/\[[^\]\n]*\]/g, ' ')
  if (GENTE_NO_PEDIDO.test(fala)) return igual // a voz fala de gente: o roteiro pode ter pessoa mesmo
  // a nossa marcação é curta ("woman smiling in bed"); longa ou com cabelo e roupa de gente, foi o cliente que a escreveu no roteiro: fica
  if ((roteiro.match(/\[[^\]\n]*\]/g) ?? []).some((m) => GENTE_NO_PEDIDO.test(m) && ((m.match(/[\p{L}\d'’-]+/gu) ?? []).length > 10 || /(?<!\p{L})(?:blond\p{L}*|brunette|redhead|same)(?!\p{L})/iu.test(m) || TRACO_2512.test(m)))) return igual
  const novo = roteiro.replace(/\[[^\]\n]{0,400}\]/g, (m) => comEspecie2512(m, bichos))
  return novo === roteiro ? igual : { roteiro: novo, bichos }
}
/** A ficha do bicho com a descrição do cliente. Só fichas sem nome próprio da mesma espécie; duas da mesma espécie se separam pelo sexo ou pela cor. */
export function elencoComBichos2512(elenco: readonly FichaDePersonagem[], bichos: readonly BichoDoPedido2512[] | null): { elenco: FichaDePersonagem[]; trocas: Array<[string, string]> } {
  const trocas: Array<[string, string]> = []
  if (!bichos?.length) return { elenco: elenco.map((f) => ({ ...f })), trocas }
  const livres = [...bichos]
  const saida = elenco.map((f) => {
    if (/^\p{Lu}/u.test(f.nome) || f.tipo === 'humano') return { ...f }
    const i = livres.findIndex((b) => palavra(b.especie).test(`${f.nome} ${f.nucleo}`) && (livres.length === 1 || norma(f.canonica + ' ' + f.nome).includes(norma(b.curto).split(' ')[0])))
    const b = livres[i < 0 && livres.some((x) => palavra(x.especie).test(`${f.nome} ${f.nucleo}`)) ? 0 : i]
    if (!b) return { ...f }
    livres.splice(livres.indexOf(b), 1)
    const canonica = canonicaLiteral(f, b.descricao, null, null)
    trocas.push([f.canonica, canonica])
    return { ...f, canonica, origem: 'autor' as FichaDePersonagem['origem'] }
  })
  return { elenco: saida, trocas }
}
