// KINEO-TERCEIRA-PESSOA-2512 — o leitor do elenco acha até quatro pessoas e o filme só dá ficha a duas. A terceira ia ao motor só pelo nome ("Vera leans in close"):
// ele inventava um rosto, e outro na cena seguinte, ou repetia o da protagonista. Medido em 18 dias: 6,60 contra 7,50 (mesmo avaliador, 10 filmes de cada lado).
// Aqui a pessoa sem ficha ganha uma aparência curta e FIXA no filme inteiro, só em texto (sem folha, sem chamada nova):
//   · o que o cliente escreveu dela vem antes; o que ele não disse nós completamos, sem contradizer e sem dar idade que ninguém disse;
//   · o que inventamos nunca diz de onde ela é: cabelo só pela forma, sem cor; quem a separa das outras é a COR DA ROUPA. Avó, avô e idoso têm cabelo grisalho. Freira,
//     monge, cavaleiro, policial têm a roupa do papel, e não a nossa;
//   · no Omni vai uma vez no cabeçalho do filme, para os planos que citam a pessoa; no Kling e na imagem vai no plano que a cita, DEPOIS do corte e só se
//     couber: a ação nunca perde uma letra;
//   · a ordem "any other person is replaced by this same character" sai do plano que cita outra pessoa.
// História de uma ou de duas pessoas: nada muda, byte a byte. Módulo puro.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { pessoaEmCena2512 } from '@/lib/cinematic/pessoaEmCena2512'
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
const CRIANCA = /(?<!\p{L})(?:boy|girl|kid|child|toddler|baby|teen(?:ager)?|teenage|menin[oa]|garot[oa]|criança|niñ[oa])(?!\p{L})/iu
const CABELOS_DELA = ['long hair worn loose', 'hair tied back in a ponytail', 'hair in a neat bun', 'shoulder-length hair', 'short hair']
const CABELOS_DELE = ['very short hair', 'short hair combed back', 'short side-parted hair', 'thick short hair']
/** Sexo que ninguém disse: serve a qualquer pessoa. */
const CABELOS_NEUTROS = ['short hair', 'shoulder-length hair', 'hair tied back']
const CORES = ['green', 'yellow', 'purple', 'blue', 'orange', 'white', 'burgundy', 'grey', 'red']
const PECAS = { adulto: ['shirt', 'jacket', 'sweater'], menor: ['t-shirt and trousers', 'sweater and trousers', 'hoodie and trousers'] }
const IDOSO = /(?<!\p{L})(?:elderly|(?:great-)?grand(?:ma|pa|mother|father|parent)\p{L}*|granny|idos[oa]|avó|avô|vovó|vovô|ancian[oa]|abuel[oa])(?!\p{L})|(?<!\p{L})elder$/iu
/** "Old friend" e "old classmate" são de longa data, não de idade: "old" só vale colado a quem a pessoa é. Professor e vizinho ficam na dúvida, e na dúvida ninguém envelhece. */
const VELHO = /(?<![\p{L}-])(?:old|velh[oa]|viej[oa])\s+(?:man|woman|lady|gentleman|couple|widow|widower|hermit|sage|master|fisherman|fisherwoman|sailor|farmer|shepherd|blacksmith|carpenter|lighthouse keeper|innkeeper|gardener|baker|tailor|king|queen|monk|nun|priest|wizard|witch|captain|homem|mulher|senhor|senhora|pescador|marinheiro|hombre|mujer|señor|señora|marinero)$/iu
const DELA = /(?<!\p{L})(?:woman|girl|lady|mother|mom|grandm\p{L}*|granny|daughter|sister|wife|aunt|queen|princess|nun|waitress|actress|witch|bride|niece|mulher|mãe|avó|filha|irmã|rainha|freira|mujer|madre|abuela|hija|hermana|reina|monja)(?!\p{L})/iu
const DELE = /(?<!\p{L})(?:man|boy|father|dad|grandf\p{L}*|grandpa|son|brother|husband|uncle|king|prince|monk|waiter|actor|wizard|groom|nephew|fisherman|homem|pai|avô|filho|irmão|rei|monge|hombre|padre|abuelo|hijo|hermano|rey|monje)(?!\p{L})/iu
/** Filho, filha e estudante podem ter 6 ou 40 anos: a frase não diz homem, mulher nem criança. */
const IDADE_INCERTA = /(?<!\p{L})(?:sister|brother|sibling|cousin|friend|classmate|schoolmate|playmate|bully|irmã|irmão|amig[oa]|herman[oa]|prim[oa]|son|daughter|student|pupil|filh[oa]|estudante|alun[oa]|hij[oa]|grandson|granddaughter|niece|nephew)(?!\p{L})/iu
/** O papel que já traz a roupa: dizê-lo basta. */
const COM_ROUPA_PROPRIA = /(?<!\p{L})(nun|monk|priest|bishop|imam|rabbi|knight|samurai|ninja|soldier|general|guard|police officer|policeman|policewoman|cop|sheriff|firefighter|fireman|nurse|doctor|surgeon|astronaut|pilot|chef|cook|king|queen|prince|princess|emperor|empress|pharaoh|wizard|witch|pirate|cowboy|clown|judge|bride|groom|diver|boxer|superhero|gladiator|viking|sailor|geisha|sultan|maid|butler|jockey|ballerina|ghost|spirit|angel|demon|devil|vampire|zombie|werewolf|skeleton|mummy|alien|mermaid|fairy|elf|dwarf|giant|goddess|god|robot|android|cyborg|ogre|troll|goblin)(?!\p{L})/iu
const EM_INGLES: Record<string, string> = { freira: 'nun', monja: 'nun', monge: 'monk', monje: 'monk', padre: 'priest', cavaleiro: 'knight', caballero: 'knight', soldado: 'soldier', policial: 'police officer', policía: 'police officer', bombeiro: 'firefighter', bombero: 'firefighter', enfermeira: 'nurse', enfermeiro: 'nurse', enfermera: 'nurse', enfermero: 'nurse', médico: 'doctor', médica: 'doctor', astronauta: 'astronaut', rei: 'king', rey: 'king', rainha: 'queen', reina: 'queen', bruxa: 'witch', bruja: 'witch', pirata: 'pirate', fantasma: 'ghost', anjo: 'angel', ángel: 'angel', vampiro: 'vampire', vampira: 'vampire', robô: 'robot', fada: 'fairy', sereia: 'mermaid', sirena: 'mermaid', marinheiro: 'sailor', marinero: 'sailor' }
/** Já foi, finge ser ou quer ser: não veste a roupa do papel. */
const NAO_VESTE = /(?<!\p{L})(?:former|ex|retired|fake|false|disguised|undercover|aspiring|future|would-be|wannabe|failed|impostor|aposentad[oa]|jubilad[oa]|fals[oa]|wants|dreams|training|student)(?!\p{L})/iu
/** O núcleo do papel: "wife of a police officer" → "wife"; "the king's daughter" → "daughter"; "mother of a 5-year-old boy" → "mother". O que vem depois é de outra pessoa. */
const nucleo = (s: string | null | undefined): string => String(s ?? '').split(/[,;:(—–]|\s(?:of|from|in|at|to|for|who|that|with|by|and|on|de|do|da|del|dos|das|que|com|con|para)\s/iu)[0].replace(/^.*['’]s\s+/iu, '').replace(/^\s*(?:the|an?|her|his|their|my|o|a|os|as|um|uma|el|la|un|una)\s+/iu, '').trim()
/** O papel é o fim do núcleo ("head nurse"), não uma palavra solta no meio ("chess king fan"). */
const noFim = (re: RegExp, s: string): string | null => { const m = [...s.matchAll(new RegExp(re.source, 'giu'))].pop(); return m && m.index + m[0].length === s.length ? m[1].toLowerCase() : null }
const ADULTO = /(?<!\p{L})(?:man|woman|lady|gentleman|mother|father|mom|dad|wife|husband|widow|widower|aunt|uncle|homem|mulher|mãe|pai|esposa|marido|hombre|mujer|madre)(?!\p{L})/iu
/** O papel que diz o que ela faz, sem roupa certa: entra na frase, e a cor da roupa é nossa. */
const OFICIO = /(?<!\p{L})(teacher|professor|fisherman|fisherwoman|farmer|baker|blacksmith|carpenter|detective|scientist|student|librarian|shopkeeper|gardener|painter|writer|musician|singer|driver|merchant|hunter|shepherd|messenger|thief|journalist|photographer|tailor|lighthouse keeper|innkeeper|inventor|explorer|neighbou?r|stranger|traveler|traveller)(?!\p{L})/iu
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
    const dito = frasesDe(texto, nome), nucleos = [nucleo(p.role_text), nucleo(p.role)].filter(Boolean), papel = nucleos.join(' ; '), eDele = nucleo(dele)
    const idade = idadeEscrita2512(p.age_text ?? '') ?? idadeEscrita2512(dele ?? '') ?? nucleos.map((n) => idadeEscrita2512(n)).find((n) => n !== null) ?? null
    const sexo = p.gender ?? (DELA.test(papel) !== DELE.test(papel) ? (DELA.test(papel) ? 'female' : 'male') : generoDoNome(nome) === 'woman' ? 'female' : generoDoNome(nome) === 'man' ? 'male' : null)
    const menor = idade !== null ? idade < 18 : CRIANCA.test(`${papel} ; ${eDele}`)
    const idoso = !menor && (idade !== null ? idade >= 60 : [...nucleos, eDele].some((n) => IDOSO.test(n) || VELHO.test(n)))
    const quem = `${idoso ? 'elderly ' : ''}${sexo === 'female' ? (menor ? 'girl' : 'woman') : sexo === 'male' ? (menor ? 'boy' : 'man') : menor ? 'child' : 'person'}`
    const diz = (re: RegExp) => nucleos.map((n) => noFim(re, n) ?? (re === COM_ROUPA_PROPRIA ? EM_INGLES[n.toLowerCase().split(/\s+/u).find((w) => EM_INGLES[w]) ?? ''] ?? null : null)).find(Boolean) ?? null
    /** "drag queen", "witch doctor", "security guard": o papel vai inteiro, como foi dito; a última palavra sozinha seria outra pessoa. */
    const inteiro = (f: string | null) => { const n = f && nucleos.find((x) => noFim(COM_ROUPA_PROPRIA, x) === f); return !n ? f : n.toLowerCase().replace(/(?<![\p{L}-])(?:old|elderly|\d{1,3}[- ]years?[- ]old)\s+/giu, '').split(/\s+/u).slice(-3).join(' ') }
    const farda = menor || NAO_VESTE.test(`${p.role ?? ''} ${p.role_text ?? ''}`) ? null : inteiro(diz(COM_ROUPA_PROPRIA)), oficio = menor || farda ? null : diz(OFICIO)
    const emDuvida = idade === null && !menor && !idoso && !farda && (IDADE_INCERTA.test(papel) || (!oficio && !ADULTO.test(`${papel} ${eDele}`) && a.elenco.some((f) => CRIANCA.test(f.canonica) || (idadeEscrita2512(f.canonica) ?? 99) < 18)))
    const um = (s: string) => `${/^[aeiou]|^(?:8|11|18)/iu.test(s) ? 'an' : 'a'} ${s}`, comIdade = idade !== null ? `${idade}-year-old ` : ''
    if (farda) { const x = `${nome} is ${um(`${comIdade}${idoso ? 'elderly ' : ''}${farda}`)}${idoso && !CABELO.test(dito) ? ' with grey hair' : ''}.`; return [{ nome, frases: [x], semRoupa: [x] }] }
    const base = `${nome} is ${um(comIdade + quem.replace(idade !== null ? 'elderly ' : /$^/, ''))}${oficio ? `, ${um(oficio)},` : ''}`
    const forma = CABELO.test(dito) ? '' : escolhe(sexo === 'male' ? CABELOS_DELE : sexo === 'female' ? CABELOS_DELA : CABELOS_NEUTROS, nome, usados), cabelo = forma && idoso ? 'grey hair' : forma
    const cor = escolhe(CORES, nome, usados), peca = PECAS[menor ? 'menor' : 'adulto'][soma(nome) % 3]
    const roupa = ROUPA.test(dito) ? '' : a.roupaDaEpoca ? a.roupaDaEpoca : `a plain ${cor} ${peca}`
    usados += ` ${forma} ${roupa}`
    const comCabelo = cabelo ? `${base} with ${cabelo}` : base.replace(/,$/u, '')
    if (emDuvida) { const x = [cabelo && `has ${cabelo}`, roupa && `wears ${roupa}`].filter(Boolean), so = cabelo ? [`${nome} has ${cabelo}.`] : []; return x.length ? [{ nome, frases: [...new Set([`${nome} ${x.join(' and ')}.`, ...so])], semRoupa: so }] : [] }
    const semRoupa = [...new Set([`${comCabelo}.`, `${base.replace(/,$/u, '')}.`])].filter((x) => x !== `${nome} is a person.`) // "is a person" sozinho não diz nada
    return [{ nome, frases: roupa ? [`${comCabelo}, wearing ${roupa}.`, ...semRoupa] : semRoupa, semRoupa }]
  })
}

/** Alguma pessoa sem ficha está neste plano? Só citada (a cadeira dela, a carta dele) não conta. */
export const citaPessoaSemFicha2512 = (plano: string | null | undefined, pessoas: readonly PessoaSemFicha2512[]): boolean => pessoas.some((p) => pessoaEmCena2512(plano, p.nome))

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
const ABRE_O_ELENCO = ' OTHER PEOPLE IN THE STORY, each with this same look every time, only in the shots where they are on screen:'
/** O pedido do Omni (cabeçalho na 1ª linha, um plano por linha) com a aparência de quem os planos citam. Nenhum plano muda uma letra. Sem citação, ou já descrita: o mesmo texto. */
export function comPessoasNoFilme2512(pedido: string, pessoas: readonly PessoaSemFicha2512[]): string {
  const k = pedido.indexOf('\n')
  if (!pessoas.length || k < 0 || pedido.includes(ABRE_O_ELENCO)) return pedido
  const planos = pedido.slice(k), faltam = pessoas.filter((p) => pessoaEmCena2512(planos, p.nome) && !p.frases.concat(p.semRoupa).some((f) => planos.includes(f)))
  if (!faltam.length) return pedido
  const frase = (p: PessoaSemFicha2512) => (planos.split('\n').some((l) => nomeEm(p.nome).test(l) && l.split(/(?<=[.!?])\s+/u).some((f) => nomeEm(p.nome).test(f) && ROUPA.test(f))) ? p.semRoupa : p.frases)[0] ?? ''
  const linhas = faltam.map(frase).filter(Boolean)
  return linhas.length ? `${pedido.slice(0, k)}${ABRE_O_ELENCO} ${linhas.join(' ')}${planos}` : pedido
}
/** O plano com a aparência de quem ele cita, sempre a mesma, só se couber em `teto`. Quem não é citado, e plano sem espaço: o mesmo texto. */
export function comPessoas2512(plano: string, pessoas: readonly PessoaSemFicha2512[], teto: number): string {
  if (!pessoas.length) return plano
  const limpo = semPessoas2512(plano, pessoas), citadas = pessoas.filter((p) => pessoaEmCena2512(limpo, p.nome))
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
