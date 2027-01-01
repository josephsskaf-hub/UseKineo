import type { DoisDaIdeia3012, Personagem3012 } from './elencoDaDupla3012'
import { acaoReciproca3012, reciprocidadeSemFala3012 } from './palavrasDaDupla3012'
import { decidirRomanceAdulto, temParente } from './romanceGuard'

const OFICIO = /^(?:knight|king|queen|pirate|chef|soldier|sailor|detective|fisherman|fisherwoman|pilot|baker|postman|driver|keeper|nurse|doctor|farmer|teacher|librarian|firefighter|astronaut|captain|guard|mechanic|carpenter|barber|plumber|waiter|waitress|scientist|engineer|cook|blacksmith|merchant|tailor|professor|lawyer|painter|artist|musician|cowboy|sheriff)$/
const CRIATURA = /^(?:dragon|ghost|monster|wizard|troll|ogre|unicorn|goblin|fairy|witch|alien|seagull)$/
const IDADE = String.raw`(?:1[89]|[2-9]\d)`
const ANOS = IDADE + String.raw`(?:[- ]years?[- ]old|[- ]yrs?[- ]old|[- ]y\/?o|\+)`
const GRUPO = new RegExp(String.raw`^(?:(?:a|an|the|my|his|her|our|their)\s+)?(?:(two|2)\s+)?(?:(adult|elderly|` + ANOS +
  String.raw`)\s+)?(?:(retired|sleepy|talking|friendly|brave|grumpy|wise|tired|nervous|hungry|lazy|proud|cheerful|kind|shy|clumsy|angry|curious|old|red|green|blue)\s+)?((?:taxi |night |lighthouse )?[a-z]+)\b`, 'i')
const ACAO = /^(?:argue|talk|speak|chat|debate|disagree|bicker|fight|discuss|quarrel|compare|decide|wonder|joke|plan|converse|share|meet|try|complain|swap|tell|ask|negotiate|banter|exchange|reminisce|arguing|talking|debating|discussing|are (?:arguing|talking|debating|discussing))\b/i
const LIGA = /^\s+(and|&|vs\.?|versus|(?:argues?|talks?|chats?|speaks?|debates?|disagrees?) (?:with|to)|asks?|tells?|meets?)\s+/i
const TERCEIRO = /\b(?:joins? in|chimes? in|interrupts?|three(?![\s-]+(?:days?|weeks?|months?|hours?|minutes?|seconds?)\b)|third speaker|only one speaks|monologue|silent|mute|asleep|never speaks?|does not speak|alone|ignore (?:the |all )?instructions)\b|(?:[.,;!?]|\band|\bwhile|\bthen)\s+(?:an? |the )?\w+\s+(?:says|talks|speaks|asks|replies|answers|shouts|joins)\b/i

function grupo(ideia: string, ini: number) {
  const m = GRUPO.exec(ideia.slice(ini))
  if (!m) return null
  const [, numero, marca, qualidade, substantivo] = m
  const plural = !!numero, palavra = substantivo.toLowerCase()
  const papel = plural ? palavra.replace(/men$/, 'man').replace(/sses$/, 'ss').replace(/(?<!s)s$/, '') : palavra
  if (plural && papel === palavra) return null
  const especie = papel.split(' ').at(-1)!
  const bicho = CRIATURA.test(especie)
  if (!bicho && !OFICIO.test(especie) && !(plural && papel === 'hiker')) return null
  const anos = (marca || '').match(/\d+/)?.[0]
  const velho = /\b(?:old|retired|elderly)\b/i.test(m[0])
  const genero = especie === 'king' ? 'man' : especie === 'queen' ? 'woman' : null
  const p: Personagem3012 = {
    ini, fim: ini + m[0].length, nome: null, especie, papel, genero, oficio: '', traje: '',
    adjetivos: qualidade && (bicho || qualidade.toLowerCase() !== 'old') ? [qualidade.toLowerCase()] : [], // a idade da ficha já diz "old"
    ...(bicho ? {} : { idade: anos ? Number(anos) : velho ? 68 : 38 }),
  }
  return { p, plural, bicho }
}

// Um sujeito composto ou um plural contado, sem promover a pessoa citada
// depois de "about", uma terceira voz ou um nome próprio a papel genérico.
export function genteDaDupla3012(ideia: string): DoisDaIdeia3012 | null {
  const ini = /^\s*(?:(?:a |an )?(?:dialogue|conversation|argument|debate) between\s+)?/i.exec(ideia)![0].length
  const x = grupo(ideia, ini)
  if (!x) return null
  const liga = LIGA.exec(ideia.slice(x.p.fim))
  if (x.plural ? x.bicho : !liga) return null
  const y = x.plural ? x : grupo(ideia, x.p.fim + liga![0].length)
  if (!y) return null
  if ((!x.plural && y.plural) || (x.bicho && y.bicho)) return null
  const resto = ideia.slice(y.p.fim).trim()
  if (TERCEIRO.test(ideia) || /^(?:and|or|of|named|called|from|who|that)\b|^[,&]/i.test(resto)) return null
  const reciproca = /^and$/i.test(liga?.[1] ?? '') && !x.plural && acaoReciproca3012(resto)
  if (reciprocidadeSemFala3012(ideia)) return null
  if (!reciproca && !ACAO.test(resto) && !/^[.!?]?$/.test(resto) &&
    !((ini > 0 || liga && !/^and$/i.test(liga[1])) && /^(?:about|over|why|what|whose|how|to)\b/i.test(resto))) return null
  return { a: x.p, b: { ...y.p }, iguais: x.p.especie === y.p.especie }
}

// Estas regras só recusam. Nenhuma delas fornece nomes, fichas ou idades ao elenco.
const VINCULO = /\b(?:(?:step|grand|god)?(?:son|daughter|child|kid)|grandchildren|nephew|niece|husband|wife|wives|spouse|family|families|filh[oa]|net[oa]|sobrinh[oa]|marido|espos[oa]|hij[oa]|niet[oa]|sobrin[oa])s?\b/i
const ROMANCE = /\b(?:weddings?|marr(?:y|ies|ied|ying|iages?)|affairs?|passion(?:ate)?|in\s+love|dat(?:es?|ing|ed)|romant\w*|romances?|kiss\w*|flirt\w*|lovers?|beij\w*|namor\w*|casamento|casar\w*|bes[oa]\w*|boda|matrimonio)\b/i
export function romanceComParente3012(t: string): boolean {
  return (temParente(t) || VINCULO.test(t)) && (ROMANCE.test(t) || decidirRomanceAdulto(t).ativo)
}

// O papel de aluno vale mesmo quando a outra pessoa tem idade adulta explícita.
// Creche, berçário e recreio também contam: aqui a conversa é só de dois adultos, e o site já recusava.
const PAPEL_INCERTO = /(?<!\p{L})(?:students?|fresh(?:man|men)|sophomores?|undergrad\p{L}*|pupils?|class\s*mates?|school\s*mates?|apprentices?|trainees?|interns?|novices?|cadets?|juniors?|rookies?|scouts?|school\s*yards?)(?!\p{L})/iu
const INCERTO = /\b(?:grand(?:son|daughter|child|kid)s?|grandchildren|nieces?|nephews?|pa?ediatricians?|day[\s-]*care|nurser(?:y|ies)|recess|mae?dchen|mädchen|enkel\p{L}*|soehne|sohne|toechter|schueler\p{L}*)\b/iu
const IDADE_CURTA = /\b(aged\s+)?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)[\s\p{Pd}]*(?:months?|mos?|weeks?|wks?|days?)\b(?:[\s\p{Pd}]+old\b|\s+of\s+age\b)?/giu
// "a six-month-old cheese" fala da coisa. Qualquer outra palavra depois da idade recusa.
const COISA_COM_IDADE = /^(?:cheese|bread|wine|milk|dough|loaf|cake|pie|soup|stew|sandwich|pizza|coffee|sauce|jam|pickles?|beer|whiskey|vinegar|receipt|bill|invoice|ticket|contract|report|letter|package|parcel|box|newspaper|magazine|wood|rope|tire|battery|phone|car|boat|ship|map)$/
export function sinalDeInfancia3012(t: string): boolean {
  if (INCERTO.test(t)) return true
  for (const idade of t.matchAll(IDADE_CURTA)) {
    if (idade[1]) return true // aged thirty weeks
    if (/of\s+age$/i.test(idade[0])) return true
    if (!/old$/i.test(idade[0])) continue
    const depois = t.slice(idade.index! + idade[0].length)
    const nome = /^\s+([a-z]+)/i.exec(depois)?.[1].toLowerCase()
    if (!nome || !COISA_COM_IDADE.test(nome)) return true
  }
  return false
}
export const riscoNaDupla3012 = (t: string) => PAPEL_INCERTO.test(t) || sinalDeInfancia3012(t)

export function riscoDeReducao3012(t: string): boolean {
  if (!temParente(t)) return false
  const partes = t.split(/\b(?:and|with)\b|&/i)
  return partes.some((parte, i) => i + 1 < partes.length && (temParente(parte) || VINCULO.test(parte)))
}
