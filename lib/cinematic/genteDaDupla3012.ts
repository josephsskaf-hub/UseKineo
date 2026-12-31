// Só para a dupla do desenho. O vínculo de idade pertence ao substantivo, nunca
// à frase inteira. A ficha gerada pelo escritor não serve como prova na ideia.
import type { DoisDaIdeia3012, Personagem3012 } from './elencoDaDupla3012'

const AMBIGUO = /^(?:son|daughter|grandson|granddaughter|brother|sister|nephew|niece|friend)$/
const FAMILIA = /^(?:grandmother|grandfather|grandma|grandpa|husband|wife|uncle|aunt|mother|father|mom|dad)$/
const OFICIO = /^(?:knight|king|queen|pirate|chef|soldier|sailor|detective|fisherman|fisherwoman|pilot|baker|postman|driver|keeper|nurse|doctor|farmer|teacher|librarian|firefighter|astronaut|captain|guard|mechanic|carpenter|barber|plumber|waiter|waitress|scientist|engineer|cook|blacksmith|merchant|tailor|professor|lawyer|painter|artist|musician|cowboy|sheriff|man|woman)$/
const CRIATURA = /^(?:dragon|ghost|monster|wizard|troll|ogre|unicorn|goblin|fairy|witch|alien|seagull)$/
const IDADE = String.raw`(?:1[89]|[2-9]\d)`
const ANOS = IDADE + String.raw`(?:[- ]years?[- ]old|[- ]yrs?[- ]old|[- ]y\/?o|\+)`
const MARCA = String.raw`(?:adult|grown(?:[- ]up)?|elderly|old|` + ANOS + ')'
const DEPOIS = String.raw`(?:,\s*(?:aged? )?` + IDADE + String.raw`\b,?|\s+\((?:aged? )?` + IDADE + String.raw`\)|\s+(?:(?:aged? |who is )` + IDADE + String.raw`\b(?![- ](?:years?|yrs?|months?|weeks?|days?)\b)|(?:who is )?` + ANOS + '))'
const AMBOS = /^(?:,\s*|\s+\()both (?:adults|grown[- ]ups|elderly|old)[,)]/i
const GRUPO = new RegExp(String.raw`^(?:(?:a|an|the|my|his|her|our|their)\s+)?(?:(two|2)\s+)?(?:((?:best\s+)?` + MARCA +
  String.raw`)\s+)?(?:(best|retired|sleepy|talking|friendly|brave|grumpy|wise|tired|nervous|hungry|lazy|proud|cheerful|kind|shy|clumsy|angry|curious|old|red|green|blue)\s+)?((?:taxi |night |lighthouse )?[a-z]+)\b(` + DEPOIS + ')?', 'i')
const ACAO = /^(?:argue|talk|speak|chat|debate|disagree|bicker|fight|discuss|quarrel|compare|decide|wonder|joke|plan|converse|share|meet|try|complain|swap|tell|ask|negotiate|banter|exchange|reminisce|arguing|talking|debating|discussing|are (?:arguing|talking|debating|discussing))\b/i
const LIGA = /^\s+(and|&|vs\.?|versus|(?:argues?|talks?|chats?|speaks?|debates?|disagrees?) (?:with|to)|asks?|tells?|meets?)\s+/i
const TERCEIRO = /\b(?:joins? in|chimes? in|interrupts?|three|third speaker|only one speaks|monologue|silent|mute|asleep|never speaks?|does not speak|alone|ignore (?:the |all )?instructions)\b|(?:[.,;!?]|\band|\bwhile|\bthen)\s+(?:an? |the )?\w+\s+(?:says|talks|speaks|asks|replies|answers|shouts|joins)\b/i

function grupo(ideia: string, ini: number) {
  const m = GRUPO.exec(ideia.slice(ini))
  if (!m) return null
  const [, numero, marca, qualidade, substantivo, pos] = m
  const plural = !!numero, palavra = substantivo.toLowerCase()
  const papel = plural ? palavra.replace(/men$/, 'man').replace(/^wives$/, 'wife').replace(/s$/, '') : palavra
  if (plural && papel === palavra) return null
  const especie = papel.split(' ').at(-1)!
  const bicho = CRIATURA.test(especie)
  if (!bicho && !FAMILIA.test(especie) && !AMBIGUO.test(especie) && !OFICIO.test(especie)) return null
  const semAdulto = AMBIGUO.test(especie) && !marca && !pos
  if ((qualidade?.toLowerCase() === 'best' || /^best /i.test(marca)) && especie !== 'friend') return null
  if (plural && pos) return null // a idade no singular não prova os dois
  const anos = (pos || marca || '').match(/\d+/)?.[0]
  const velho = /\b(?:old|retired|elderly|grandmother|grandfather|grandpa|grandma)\b/i.test(m[0])
  const genero = /^(?:grandson|son|brother|nephew|king)$/.test(especie) ? 'man' : /^(?:granddaughter|daughter|sister|niece|queen)$/.test(especie) ? 'woman' : null
  const p: Personagem3012 = {
    ini, fim: ini + m[0].length, nome: null, especie, papel, genero, oficio: '', traje: '',
    adjetivos: qualidade ? [qualidade.toLowerCase()] : /^best /i.test(marca) ? ['best'] : [],
    ...(bicho ? {} : { idade: anos ? Number(anos) : velho ? 68 : 38 }),
  }
  return { p, plural, bicho, semAdulto }
}

// "A grandmother and her 17-year-old son": mesmo quando não se forma a
// ficha, uma resposta que omite o segundo não pode reabrir o modo solo.
export function duplaComRisco3012(t: string): boolean {
  const sujeito = t.split(/\b(?:about|over|where|whose|why|because|while)\b|[.!?]/i, 1)[0]
  return /\b(?:grand(?:son|daughter)|son|daughter|brother|sister|nephew|niece|boy|girl|kid|student|schoolboy|schoolgirl|teen|best friend)s?\b/i.test(sujeito)
    && /\b(?:and|with|to|two|2|between)\b|&/i.test(sujeito)
}

// Somente para explicar uma RECUSA. Uma marca num trecho que o leitor não
// conseguiu montar nunca habilita o escritor ou a folha.
const QUALIFICADO = new RegExp(String.raw`(?<![-\w])(?<!(?:years?|yrs?) )(?:` + MARCA + String.raw`\s+(?:son|daughter)|(?:son|daughter)` + DEPOIS + String.raw`)(?!\w)`, 'i')
export const parenteMarcado3012 = (t: string) => QUALIFICADO.test(t)

// Um sujeito composto ou um plural contado, sem promover a pessoa citada
// depois de "about", uma terceira voz ou um nome próprio a papel genérico.
export function genteDaDupla3012(ideia: string): DoisDaIdeia3012 | 'sem_adulto' | null {
  const ini = /^\s*(?:(?:a |an )?(?:dialogue|conversation|argument|debate) between\s+)?/i.exec(ideia)![0].length
  const x = grupo(ideia, ini)
  if (!x) return null
  const liga = LIGA.exec(ideia.slice(x.p.fim))
  if (x.plural ? x.bicho : !liga) return null
  const y = x.plural ? x : grupo(ideia, x.p.fim + liga![0].length)
  if (!y) return null
  if ((!x.plural && y.plural) || (x.bicho && y.bicho)) return null
  const ambos = x.plural && AMBOS.exec(ideia.slice(y.p.fim))
  if (ambos) y.p.fim += ambos[0].length
  const resto = ideia.slice(y.p.fim).trim()
  if (TERCEIRO.test(ideia) || /^(?:and|or|of|named|called|from|who|that)\b|^[,&]/i.test(resto)) return null
  if (!ACAO.test(resto) && !/^[.!?]?$/.test(resto) &&
    !((ini > 0 || liga && !/^and$/i.test(liga[1])) && /^(?:about|over|why|what|whose|how|to)\b/i.test(resto))) return null
  if ((x.semAdulto || y.semAdulto) && !ambos) return 'sem_adulto'
  if (/\b(?:king|queen)\b/i.test(ideia.slice(ini, y.p.fim)) && !x.bicho && !y.bicho) return null
  return { a: x.p, b: { ...y.p }, iguais: x.p.especie === y.p.especie }
}

// As réguas antigas leem até "adult son" como criança. Só a cópia usada
// para idade troca o núcleo qualificado. Não se aplica às linhas de voz.
export function ideiaParaIdade3012(ideia: string): string {
  const par = genteDaDupla3012(ideia)
  if (!par || par === 'sem_adulto') return ideia
  let t = ideia
  for (const p of par.a.ini === par.b.ini ? [par.a] : [par.b, par.a]) {
    const trecho = ideia.slice(p.ini, p.fim)
    const lido = trecho.replace(/\b(son|daughter)s?\b/i, (_, w: string) => w.toLowerCase() === 'son' ? 'man' : 'woman')
      .replace(/^2\b/, 'two')
    t = t.slice(0, p.ini) + lido + t.slice(p.fim)
  }
  return t
}

const rotulo = (s: string) => s.replace(/\bAdult (Son|Daughter)\b/g, (_, p: string) => p === 'Son' ? 'Adult Man' : 'Adult Woman')

// O leitor de falas distingue pela primeira palavra. "Adult Son" e
// "Adult Daughter" no mesmo par também precisam de First e Second.
export function rotuloDaDupla3012(a: string, b: string, i: number): string {
  const especie = i ? b : a
  const filho = (x: string) => /^(?:son|daughter)$/.test(x)
  const numero = a === b || (filho(a) && filho(b)) ? (i ? 'Second ' : 'First ') : ''
  return numero + (filho(especie) ? 'Adult ' : '') + especie[0].toUpperCase() + especie.slice(1)
}

// O texto falado (depois dos dois-pontos) nunca recebe a transformação.
export function idadeNoRoteiro3012(s: string): string {
  return s.replace(/^[^:\n]+: \[Pexels: [^\n]*\]$|^(?:First |Second )?Adult (?:Son|Daughter)(?=: )/gm, rotulo)
}

export function idadeNoFilme3012(texto: string, nomes: readonly string[]): string {
  const fim = texto.lastIndexOf('\n') + 1
  const ideia = texto.slice(fim)
  if (!/\b(?:sons?|daughters?|2)\b/i.test(ideia)) return texto
  const par = genteDaDupla3012(ideia)
  if (!par || par === 'sem_adulto') return texto
  const esperados = [0,1].map(i => rotuloDaDupla3012(par.a.especie, par.b.especie, i))
  if (!esperados.every(n => nomes.includes(n))) return texto
  return idadeNoRoteiro3012(texto.slice(0, fim)) + ideiaParaIdade3012(ideia)
}

// Uma ficha com idade gerada não sana a remoção da prova na ideia anexada.
export function parenteSemIdade3012(texto: string, nomes: readonly string[]): boolean {
  if (!nomes.some(n => AMBIGUO.test(n.split(' ').at(-1)!.toLowerCase()))) return false
  return genteDaDupla3012(texto.slice(texto.lastIndexOf('\n') + 1)) === 'sem_adulto'
}

export function fichaParaIdade3012<T extends { nome?: unknown; nucleo?: unknown; canonica?: unknown }>(f: T): T {
  if (typeof f.nome !== 'string' || !/^(?:First |Second )?Adult (Son|Daughter)$/.test(f.nome) ||
    typeof f.canonica !== 'string' || !f.canonica.startsWith(f.nome + ', ')) return f
  const nome = rotulo(f.nome)
  const nucleo = f.nucleo === f.nome.split(' ').at(-1)!.toLowerCase() ? nome.split(' ').at(-1)!.toLowerCase() : f.nucleo
  return { ...f, nome, nucleo, canonica: nome + f.canonica.slice(f.nome.length) }
}
