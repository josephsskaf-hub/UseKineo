// KINEO-TERCEIRA-PESSOA-2512 — o leitor do elenco acha até quatro pessoas e o filme só dá ficha a duas. A terceira ia ao motor só pelo nome ("Vera leans in close"):
// ele inventava um rosto, e outro na cena seguinte, ou repetia o da protagonista. Medido em 18 dias: 6,60 contra 7,50 (mesmo avaliador, 10 filmes de cada lado).
// Aqui a pessoa sem ficha ganha uma aparência curta e FIXA no filme inteiro, só em texto (sem folha, sem chamada nova):
//   · o que o cliente escreveu dela vem antes; o que ele não disse nós completamos, sem contradizer e sem dar idade que ninguém disse;
//   · no Omni vai uma vez no cabeçalho do filme, para os planos que citam a pessoa; no Kling e na imagem vai no plano que a cita, DEPOIS do corte e só se
//     couber: a ação nunca perde uma letra;
//   · a ordem "any other person is replaced by this same character" sai do plano que cita outra pessoa.
// História de uma ou de duas pessoas: nada muda, byte a byte. Módulo puro.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import type { ElencoSemantico, PersonagemSemantico } from '@/lib/cinematic/elencoSemantico'
import { generoDoNome, mesmoPersonagem } from '@/lib/cinematic/elencoEpoca'
import { descricaoNaLista2512 } from '@/lib/cinematic/listaDePersonagens2512'
import { descricaoDoCliente2512, idadeEscrita2512 } from '@/lib/cinematic/descricaoDoCliente2512'
import { figuraConhecida } from '@/lib/cinematic/personagemAjuste'

export type ModoTerceiraPessoa2512 = 'off' | 'public'
/** 'off' = a terceira pessoa segue só pelo nome, como antes, byte a byte. */
export const TERCEIRA_PESSOA_2512: ModoTerceiraPessoa2512 = 'public'
export const TERCEIRA_PESSOA_2512_VERSAO = 'terceira_pessoa_2512_v1'
const MAX_NO_FILME = 4

/** `frases` = da mais completa à mais curta; o plano leva a maior que couber. `semRoupa` = para o plano que já veste a pessoa. */
export interface PessoaSemFicha2512 { nome: string; frases: string[]; semRoupa: string[] }

const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const nomeEm = (nome: string, f = 'u') => new RegExp(`(?<![\\p{L}\\p{N}])${escapa(nome)}(?![\\p{L}\\p{N}])`, f)
const cps = (s: string) => Array.from(s).length
const ROUPA = /(?<!\p{L})(?:wear(?:s|ing)?|dressed|clad|outfit|clothes|clothing|coat|jacket|hoodie|sweater|shirt|t-shirt|blouse|dress|gown|skirt|suit|uniform|robe|cloak|cape|armou?r|apron|vestid[oa]s?|vestindo|veste|usa(?:ndo)?|casaco|jaqueta|camisa|camiseta|saia|terno|roupas?|ropa|abrigo|chaqueta|falda|traje)(?!\p{L})/iu
const CABELO = /(?<!\p{L})(?:hair|haired|[\p{L}]+-haired|bald|braids?|blond\p{L}*|brunette|redhead|cabelos?|cabello|pelo|careca|calv[oa]|loir[oa]|ruiv[oa]|tranças)(?!\p{L})/iu
const CRIANCA = /(?<!\p{L})(?:boy|girl|kid|child|toddler|baby|teen(?:ager)?|teenage|son|daughter|student|menin[oa]|garot[oa]|criança|filh[oa]|niñ[oa]|hij[oa])(?!\p{L})/iu
const CABELOS_DELA = ['straight black hair', 'short red hair', 'long blond hair', 'curly brown hair', 'silver-blond bob hair']
const CABELOS_DELE = ['short blond hair', 'curly black hair', 'straight brown hair', 'short red hair', 'cropped dark hair']
const ROUPAS_DELA = ['a dark green dress', 'a red coat', 'a purple blouse and black skirt', 'a mustard cardigan and long skirt']
const ROUPAS_DELE = ['a green waistcoat and white shirt', 'a rust-coloured jacket', 'a navy sweater', 'a grey shirt and suspenders']
/** Sexo que ninguém disse: cabelo e roupa que servem a qualquer pessoa. */
const CABELOS_NEUTROS = ['short brown hair', 'chin-length black hair', 'wavy dark blond hair']
const ROUPAS_NEUTRAS = ['a dark green coat', 'a mustard sweater and dark trousers', 'a burgundy jacket and grey trousers']
const ROUPAS_COMUNS = ['a plain blue sweater and jeans', 'a plain green t-shirt and trousers', 'a plain yellow hoodie and jeans']
const soma = (s: string) => [...s].reduce((a, c) => (a * 31 + (c.codePointAt(0) ?? 0)) >>> 0, 7)

function escolhe(lista: readonly string[], nome: string, usados: string): string {
  const ini = soma(nome) % lista.length
  for (let k = 0; k < lista.length; k++) { const v = lista[(ini + k) % lista.length]; if (!usados.includes(v)) return v }
  return lista[ini]
}
/** As frases do texto que falam desta pessoa. */
const frasesDe = (texto: string, nome: string) => texto.split(/(?<=[.!?])\s+|\n+/u).filter((f) => nomeEm(nome, 'iu').test(f)).join(' ')
/** "A, b, c" → ["A, b, c", "A, b", "A"], sem nunca cortar antes da idade. */
function encurta(d: string): string[] {
  const p = d.split(/,\s*/u), idade = p.findIndex((x) => idadeEscrita2512(x) !== null), piso = Math.max(1, idade + 1)
  return Array.from({ length: Math.max(1, p.length - piso + 1) }, (_, i) => p.slice(0, p.length - i).join(', '))
}

/** As pessoas da história sem ficha (a 3ª e a 4ª; a 2ª também, se o elenco só levou uma). [] = história de até duas pessoas, ou sem leitura. */
export function pessoasSemFicha2512(a: {
  lidos: ElencoSemantico | null | undefined; elenco: readonly FichaDePersonagem[]; pedido: string | null | undefined; roteiro: string; roupaDaEpoca?: string | null
}, modo: ModoTerceiraPessoa2512 = TERCEIRA_PESSOA_2512): PessoaSemFicha2512[] {
  if (modo !== 'public' || !a.lidos || a.elenco.length === 0) return []
  const todos = [a.lidos.protagonist, ...a.lidos.supporting].filter((p): p is PersonagemSemantico => !!p?.name && /^\p{Lu}/u.test(p.name))
  const fora = todos.filter((p, i) => !a.elenco.some((f) => mesmoPersonagem(f.nome, p.name!)) && todos.findIndex((q) => q.name === p.name) === i && !figuraConhecida(p.name!))
  if (a.elenco.length + fora.length < 3) return []
  const texto = `${a.pedido ?? ''}\n${a.roteiro.replace(/\[[^\]\n]*\]/g, ' ')}`, nomes = [...a.elenco.map((f) => f.nome), ...fora.map((p) => p.name!)]
  let usados = a.elenco.map((f) => f.canonica).join(' ')
  return fora.slice(0, MAX_NO_FILME - Math.min(a.elenco.length, 2)).flatMap((p): PessoaSemFicha2512[] => {
    const nome = p.name!, ficha = { nome, nucleo: nome, tipo: 'humano', origem: 'modelo', canonica: nome, protagonista: false, genero: null } as FichaDePersonagem
    const pedido = String(a.pedido ?? '').replace(/\r\n?/g, '\n').replace(/\*{2,}/g, '')
    const dele = descricaoNaLista2512(pedido, nome, nomes) ?? descricaoDoCliente2512(pedido, ficha, nomes)
    if (dele && (CABELO.test(dele) || ROUPA.test(dele))) { const f = encurta(dele).map((d) => `${nome}: ${d}.`); return [{ nome, frases: f, semRoupa: f }] } // o cliente descreveu: só as palavras dele
    if (p.kind !== 'human') { const esp = p.species && p.species !== 'human' ? p.species : null; return esp ? [{ nome, frases: [`${nome} is a ${esp}.`], semRoupa: [`${nome} is a ${esp}.`] }] : [] }
    const dito = frasesDe(texto, nome), idade = idadeEscrita2512(p.age_text ?? '') ?? idadeEscrita2512(dele ?? ''), sexo = p.gender ?? (generoDoNome(nome) === 'woman' ? 'female' : generoDoNome(nome) === 'man' ? 'male' : null)
    const menor = idade !== null ? idade < 18 : CRIANCA.test(`${p.role ?? ''} ${p.role_text ?? ''} ${dele ?? ''}`)
    const quem = sexo === 'female' ? (menor ? 'girl' : 'woman') : sexo === 'male' ? (menor ? 'boy' : 'man') : menor ? 'child' : 'person'
    const base = `${nome} is a${idade !== null ? (/^(?:8|11|18)/.test(String(idade)) ? 'n' : '') + ` ${idade}-year-old` : ''} ${quem}`
    const cabelo = CABELO.test(dito) ? '' : escolhe(sexo === 'male' ? CABELOS_DELE : sexo === 'female' ? CABELOS_DELA : CABELOS_NEUTROS, nome, usados)
    const roupa = ROUPA.test(dito) ? '' : a.roupaDaEpoca ? a.roupaDaEpoca : escolhe(menor ? ROUPAS_COMUNS : sexo === 'male' ? ROUPAS_DELE : sexo === 'female' ? ROUPAS_DELA : ROUPAS_NEUTRAS, nome, usados)
    usados += ` ${cabelo} ${roupa}`
    const comCabelo = cabelo ? `${base} with ${cabelo}` : base
    const semRoupa = [...new Set([`${comCabelo}.`, `${base}.`])].filter((x) => x !== `${nome} is a person.`) // "is a person" sozinho não diz nada
    return [{ nome, frases: roupa ? [`${comCabelo}, wearing ${roupa}.`, ...semRoupa] : semRoupa, semRoupa }]
  })
}

/** O plano cita alguma pessoa sem ficha? */
export const citaPessoaSemFicha2512 = (plano: string | null | undefined, pessoas: readonly PessoaSemFicha2512[]): boolean => pessoas.some((p) => nomeEm(p.nome).test(String(plano ?? '')))

const CAUDA = /\s*(?:,?\s*no readable text|No dialogue|Every (?:page|sign|screen|bottle)|Unbranded|Mouth closed, no speaking)/iu
const SOZINHA = /\s*No other characters, no animals, no people, no added props\.?/giu
/** O plano que já abre com "Photoreal film." repete na ficha que a pessoa é real (95 letras). É o que cede o lugar quando a aparência da 3ª pessoa não cabe. */
const REPETE_O_ESTILO = /;\s*a real person filmed in photorealistic live action(?:, natural skin texture(?: and real fabric clothing)?)?(?=[.;])/giu
const semRepetir = (t: string) => (/^Photoreal film\./u.test(t.trim()) ? t.replace(REPETE_O_ESTILO, '') : t)

/** O plano sem as frases que esta camada pôs. */
export function semPessoas2512(plano: string, pessoas: readonly PessoaSemFicha2512[]): string {
  let t = plano
  for (const p of pessoas) for (const f of [...p.frases, ...p.semRoupa]) t = t.split(` ${f}`).join('')
  return t
}
const ABRE_O_ELENCO = ' OTHER PEOPLE IN THE STORY, each with this same look every time, only in the shots that name them:'
/** O pedido do Omni (cabeçalho na 1ª linha, um plano por linha) com a aparência de quem os planos citam. Nenhum plano muda uma letra. Sem citação, ou já descrita: o mesmo texto. */
export function comPessoasNoFilme2512(pedido: string, pessoas: readonly PessoaSemFicha2512[]): string {
  const k = pedido.indexOf('\n')
  if (!pessoas.length || k < 0 || pedido.includes(ABRE_O_ELENCO)) return pedido
  const planos = pedido.slice(k), faltam = pessoas.filter((p) => nomeEm(p.nome).test(planos) && !p.frases.concat(p.semRoupa).some((f) => planos.includes(f)))
  if (!faltam.length) return pedido
  const frase = (p: PessoaSemFicha2512) => (planos.split('\n').some((l) => nomeEm(p.nome).test(l) && l.split(/(?<=[.!?])\s+/u).some((f) => nomeEm(p.nome).test(f) && ROUPA.test(f))) ? p.semRoupa : p.frases)[0] ?? ''
  const linhas = faltam.map(frase).filter(Boolean)
  return linhas.length ? `${pedido.slice(0, k)}${ABRE_O_ELENCO} ${linhas.join(' ')}${planos}` : pedido
}
/** O plano com a aparência de quem ele cita, sempre a mesma, só se couber em `teto`. Quem não é citado, e plano sem espaço: o mesmo texto. */
export function comPessoas2512(plano: string, pessoas: readonly PessoaSemFicha2512[], teto: number): string {
  if (!pessoas.length) return plano
  const limpo = semPessoas2512(plano, pessoas), citadas = pessoas.filter((p) => nomeEm(p.nome).test(limpo))
  if (!citadas.length) return limpo
  let t = limpo.replace(SOZINHA, '')
  for (const p of citadas) {
    const trecho = t.split(/(?<=[.!?])\s+/u).filter((f) => nomeEm(p.nome).test(f)).join(' ')
    const formas = ROUPA.test(trecho) ? p.semRoupa : p.frases, cabe = (onde: string) => formas.find((f) => cps(onde) + cps(f) + 1 <= teto)
    let frase = cabe(t)
    if (frase !== formas[0]) { const folgado = semRepetir(t), melhor = cabe(folgado); if (melhor && melhor !== frase) { t = folgado; frase = melhor } }
    if (!frase) continue
    const k = CAUDA.exec(t)?.index ?? t.length, antes = t.slice(0, k).replace(/[\s,;]+$/u, '')
    t = `${antes}${/[.!?]$/u.test(antes) ? '' : '.'} ${frase}${t.slice(k).replace(/^\s*,?\s*/u, k < t.length ? ' ' : '')}`
    if (cps(t) > teto) return limpo
  }
  return t
}
