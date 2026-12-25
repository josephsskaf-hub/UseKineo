// KINEO-BICHO-SEM-NOME-2512 — o cliente pede uma história de gatos; o nosso roteiro diz "she smiles", a marcação de busca vira "woman" e o filme sai com um casal de gente.
// A espécie que o cliente pediu volta à marcação que NÓS escrevemos, ao plano e à ficha. A fala não muda uma letra.
// Só quando o bicho é o ÚNICO sujeito do pedido. Profissão, parentesco, nome ou qualquer palavra desconhecida no lugar de alguém = dúvida = nada muda. Módulo puro.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { ehCoisa2512, ehQualidade2512 } from '@/lib/cinematic/aberturaSemGente2512'
import { limpa, escapa, palavra, norma, COMPLEMENTO, TETO } from '@/lib/cinematic/descricaoDoCliente2512'
import { generoDoNome } from '@/lib/cinematic/elencoEpoca'
import { canonicaLiteral } from '@/lib/cinematic/juizFicha'
import { TRACO_2512 } from '@/lib/cinematic/listaDePersonagens2512'

export type ModoBichoSemNome2512 = 'off' | 'public'
/** 'off' = as marcações, os planos e as fichas de antes, byte a byte. */
export const BICHO_SEM_NOME_2512: ModoBichoSemNome2512 = 'public'
export const BICHO_SEM_NOME_2512_VERSAO = 'bicho_sem_nome_2512_v1'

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

// ── o bicho é o ÚNICO sujeito? A lista de profissões nunca acaba ("baker", "night guard", "vizinha"), então a pergunta é a inversa: todo artigo do pedido tem de levar
//    ao bicho ou a uma coisa conhecida, e toda frase tem de começar por ele, por pronome ou por coisa conhecida. Palavra que não conhecemos no lugar de alguém = dúvida.
const conjunto = (s: string) => new Set(s.split(/\s+/).filter(Boolean))
const COISA_DE_CASA = conjunto(`home bakery shop store cafe school farm circus theater theatre hospital zoo museum bank hotel world space ocean pond puddle nest den burrow lair cage basket pillow pillows blanket blankets sofa couch
  cushion rug carpet shutters shutter apartment living-room livingroom living forehead muzzle face faces nose paw paws tail ears ear eye eyes mouth head back belly tuft fur hair bangs whiskers wings beak feathers horns mane collar bandana
  scarf hat cap coat cape boots gloves glasses sweater bow ribbon crown backpack umbrella kite balloon balloons ball toy toys gift present song dream dreams wish secret adventure journey trip story tale lesson video film movie short
  cartoon animation clip episode scene scenes style format shot shots music narration narrator voice voiceover subtitles captions sounds background camera movements movement lighting colors colours images image audio carrot banana cheese pizza
  donut cookie apple berry berries fish bone milk breakfast lunch dinner party birthday christmas halloween monday tuesday wednesday thursday friday saturday sunday am pm winter summer spring autumn season seasons week month year spaceship guitar piano drum skateboard bike sled ladder rope net boat
  sandwich butterfly firefly fireflies snowman igloo sandcastle porta janela casa rua noite dia floresta lua mar neve jardim cama sol chuva puerta ventana calle noche bosque luna nieve jardín puertas`)
const QUALIDADE_DE_BICHO = conjunto(`female male adorable cute lovely sweet charming little small tiny big large huge young old baby fluffy furry happy sad sleeping lonely funny brave shy clever tired hungry curious lazy grumpy friendly playful sleepy
  wise silly proud gentle fierce wild smart kind magical ginger tabby spotted striped straight curly bobbed cream amber blond short long round blue-gray blue-grey reddish whole vertical cinematic premium expressive detailed natural realistic
  ambient static smooth beautiful peaceful golden frozen hidden broken favorite favourite lost missing own best 3d 2d`)
const ARTIGO_E_POSSE = conjunto('a an the his her its their another every each this that these those one two three four five um uma uns umas o os a as un una unos unas el la los las seu sua seus suas su sus no na nos nas do da dos das ao del al')
const ABRE_FRASE = conjunto(`she he it they in on at by with when while after before then suddenly finally one once every until as and but so because if now later today tonight there here from under over near inside outside behind create make generate
  produce write use add show include keep give render no into onto through across around toward towards off along past between among about above below style duration format title theme mood ela ele eles elas quando depois então um uma o a no na el la un una en de por`)
const PREPOSICAO = conjunto('with by for of to from beside near against like than com de para por con')
const PARENTE = conjunto('boyfriend girlfriend husband wife mate partner namorado namorada marido esposa novio novia')
const DE_PEDRA = /(?<!\p{L})(?:stone|bronze|marble|statue|sculpture|wooden|costume|dressed as|painting)(?!\p{L})/iu
function soOBichoAge(pedido: string): boolean {
  if (DE_PEDRA.test(pedido)) return false
  const ehBicho = (p: string) => new RegExp(`^(?:${BICHO})s?$`, 'iu').test(p)
  const quali = (p: string) => QUALIDADE_DE_BICHO.has(p) || ehQualidade2512(p) || /^\d+(?:-?\p{L}+)?$/u.test(p) || /^\p{L}{3,}(?:ed|ing|ly|ful)$/u.test(p)
  const coisa = (p: string) => [p, p.replace(/s$/u, '')].some((x) => ehCoisa2512(x) || COISA_DE_CASA.has(x))
  const funcao = (p: string) => ARTIGO_E_POSSE.has(p) || PREPOSICAO.has(p) || ABRE_FRASE.has(p)
  const estranha = (p: string | undefined): boolean => !!p && !funcao(p) && !quali(p) && !coisa(p) && !ehBicho(p) && !/^(?:up|down|out|away|off|back|again|together|home|alone|not|never|always|very|too|him|them|afraid|is|are|was|were|has|have|had|be|been)$/u.test(p)
  for (const frase of pedido.split(/[.!?\n:;]+/u)) {
    const ps: string[] = frase.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []
    if (!ps.length) continue
    if (ps.some((p) => /['’]s$/u.test(p) && !ehBicho(p.replace(/['’]s$/u, '')) && !/^(?:it|she|he|that|there|let)['’]s$/u.test(p))) return false // "the baker's cat"
    /** Do artigo ou da preposição em diante: chega ao bicho, ou a uma coisa conhecida, sem passar por palavra que não se conhece? */
    const leva = (i: number, comArtigo: boolean): boolean => {
      let k = i; const estranhas: string[] = []
      for (; k < ps.length && k < i + 8; k++) {
        const p = ps[k]
        if (ehBicho(p)) return estranhas.length <= 1 // "a zany red fox": uma qualidade que não conhecemos
        if (coisa(p) && !(ps[k + 1] && (coisa(ps[k + 1]) || ehBicho(ps[k + 1])))) {
          // "the door opens slowly" é a porta; "the night guard", "the lighthouse keeper" e "the night guards sleep" são gente
          const q = ps[k + 1], s = ps[k + 2]
          const segue = !q || funcao(q) || quali(q) || (/(?:s|ed)$/u.test(q) && (!s || funcao(s) || quali(s) || coisa(s) || ehBicho(s) || /^(?:him|them)$/u.test(s)))
          return estranhas.length === 0 && segue
        }
        if (PARENTE.has(p)) return ps.slice(k + 1, k + 9).some(ehBicho) && ARTIGO_E_POSSE.has(ps[k + 1] ?? '') // "her husband, a brown owl"
        if (coisa(p) || quali(p)) continue
        if (funcao(p)) return !comArtigo || (k > i && estranhas.length === 0 && quali(ps[k - 1]))
        estranhas.push(p)
        if (!comArtigo) return ehBicho(ps[k + 1] ?? '')
      }
      return !comArtigo && estranhas.length === 0
    }
    if ([...frase.toLowerCase().matchAll(/(?<![\p{L}'’-])(\p{L}+(?:s|ed))[ \t]+(?=([\p{L}'’-]+))/gu)].some((m) => estranha(m[1]) && estranha(m[2]))) return false // "teaches villagers", sem vírgula entre os dois
    if (!funcao(ps[0]) && !ehBicho(ps[0]) && !leva(0, true)) return false // "Nurses feed a grey cat"
    for (let i = 0; i < ps.length; i++) {
      if (ARTIGO_E_POSSE.has(ps[i]) && !(ps[i] === 'her' && (i === ps.length - 1 || funcao(ps[i + 1]))) && !leva(i + 1, true)) return false
      if (PREPOSICAO.has(ps[i]) && ps[i + 1] && !ARTIGO_E_POSSE.has(ps[i + 1]) && !(ps[i] === 'to') && !/^(?:him|her|it|them|she|he)$/u.test(ps[i + 1]) && !leva(i + 1, false)) return false // "lives with sailors"
      if (/^(?:when|while|as|because|until|before|after|if|whenever|since|quando|enquanto|cuando|mientras)$/u.test(ps[i]) && ps[i + 1] && !funcao(ps[i + 1]) && !leva(i + 1, false)) return false // "while nurses work"
      if (/^(?:and|or|e|y|ou)$/u.test(ps[i]) && i > 0 && (ehBicho(ps[i - 1]) || coisa(ps[i - 1])) && ps[i + 1] && !funcao(ps[i + 1]) && !quali(ps[i + 1]) && !coisa(ps[i + 1]) && !ehBicho(ps[i + 1]) && !ARTIGO_E_POSSE.has(ps[i + 2] ?? '')) return false // "a cat and sailors"; "walks in and opens the door" é ação
    }
  }
  return true
}

export interface BichoDoPedido2512 { curto: string; descricao: string; especie: string; femea: boolean | null }
/** Os bichos sem nome do pedido (1 ou 2), quando o pedido não tem gente nenhuma. null = não se sabe. */
export function bichosDoPedido2512(pedido: string): BichoDoPedido2512[] | null {
  const t = String(pedido ?? '').replace(/\[[^\]\n]{0,400}\]/g, ' ').slice(0, 4000)
  if (!t.trim() || GENTE_NO_PEDIDO.test(t) || temNome(t) || !soOBichoAge(t)) return null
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
export function roteiroComEspecie2512(roteiro: string, pedido: string | null | undefined, modo: ModoBichoSemNome2512 = BICHO_SEM_NOME_2512): { roteiro: string; bichos: BichoDoPedido2512[] | null } {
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
