// KINEO-DUPLA-3-3012 — a conferência. O leitor (elencoDaDupla3012.ts) acha os dois; aqui a ideia INTEIRA é lida de novo, à procura do que mais ela diz deles: o nome na frase seguinte, "the second
// wears a red scarf", "both in green hats", "the dog never answers". O que tem dono certo vai para a folha dele. Sobrou algo sobre os dois sem lugar certo, o código desiste e a chamada antiga decide.
// Esta regra vem antes de todas: sem resposta serve; errado, não. (A revisão de 30/12 achou 9 elencos errados em 40 ideias, e todos eram uma palavra da ideia que o leitor tinha deixado cair.)
// O que é só história (assunto, lugar, humor) fica: o modelo lê a ideia. Puro: sem rede, sem banco.
import { adjetivo } from '@/lib/cinematic/bichoFala2412'
import type { Leitor, Personagem3012 } from '@/lib/cinematic/elencoDaDupla3012'
import { acaoReciproca3012, reciprocidadeSemFala3012 } from '@/lib/cinematic/palavrasDaDupla3012'
import { ACONTECE, ADVERBIO, animado, AOS_PARES, artigo, auxiliar, bicho, CALAR, COISA_FAZ, COM_ALGUEM, CORPO, DA_CENA, DAR, DET, DIRETO, DISPUTA, FALAR, FILME, FEMEA, formas, gente, IRREGULAR, LUGAR_EM, MACHO, MAIUSCULA_COMUM, maiuscula, MATERIAL, NAO_E_NOME, NAO_SE_LEVA, NAO_SE_VE_EM, NOME_E_COISA, OFICIO, PARA, PARENTE, PARTICIPIO, POR_DENTRO, PREPOSICAO, RELACAO, ROUPA, singular, SINGULAR, SUJEITO_NEUTRO, TEMA, TITULO, VERBO, VISTO, VISTO_E_OUTRO } from '@/lib/cinematic/palavrasDaDupla3012'

type Dono = 'a' | 'b' | 'ab'
type Peca = { itens: string[]; fim: number; plural: boolean; comum: boolean }

/** Quem cala, quem não está lá, quem fala pelos dois, e a própria pessoa em cena ("I'm the referee"). Dito na ideia, decide a chamada antiga. */
const CALADO = [/\b(?:silent(?:ly)?|silence|mute|muted|speechless|asleep|unconscious|imaginary|mime|voicemail|monologue|one-sided|ventriloquist|narrat\w*|voiceover|voice-over)\b/, /\b(?:never|doesn't|don't|didn't|won't|can't|cannot|couldn't|wouldn't|not|refuses? to|refusing to|unable to|without|(?<!not |n't |never )(?:stops?|stopped|quits?)|too \w+ to)\s+(?:even |ever |really |actually |bother to |want to )*(?:answer|reply|respond|speak|talk|say|utter)(?:s|ing)?\b/,
  /\b(?:says?|said|hears?|gets?|got|gives?|with)\s+(?:back |absolutely |almost )?(?:nothing|no (?:reply|answer|response|sound|comment)|not a word|zero)\b/, /\b(?:not a|without a|without|no) (?:single )?(?:word|words|reply|answer|response|sound|peep|comment)\b/, /\bonly\s+(?:the\s+)?[\w'-]+\s+(?:ever\s+)?(?:speaks|talks|answers|says|is talking|is speaking|gets to talk|does the talking)\b/, /\b(?:only|just) (?:ever )?hear\b/, /\ball (?:of )?the talking\b/,
  /\b(?:to|with) (?:himself|herself|itself|themselves|nobody|no one)\b/, /\b(?:lost|loses?|losing|no|own) (?:his |her |its |their )?voice\b/, /\bignor(?:e|es|ed|ing)\b/, /\b(?:keeps?|stays?|remains?|goes|went|is|are) (?:very |totally |completely )?(?:quiet|silent|mum)\b/, /\bno ?(?:one|body) (?:ever |else )?(?:answers?|repl(?:y|ies)|responds?|listens?|hears?|cares?)\b/, /\bleft (?:\w+ ){0,3}ago\b/, /\b(?:talks?|speaks?|answers?) for (?:both|him|her|them|the two)\b/, /\b(?:all|just|only) (?:a|in (?:his|her|its)) (?:dream|head|mind|imagination)\b/, /\bpretend(?:s|ing)?\b/, /\bboth (?:sides|parts|voices)\b/, /\b(?:just|only|simply)\s+(?:stands?|stares?|sits?|blinks?|nods?|shrugs?|smiles?|watch(?:es)?|listens?|looks?|lies|floats?|hangs?)\b/, /\bnobody (?:is )?there\b/, /\bwrong number\b/, /\bget (?:a|one) word in\b/,
  /\bi(?:'m| am) (?:the|an?|their|his|her|in the middle|stuck)\b/, /\bi (?:just |then |always |finally |try to |have to |had to |end up )*(?:tell|told|ask|asked|say|said|yell|answer|answered|explain|interrupt|join|step in|walk in|referee|narrate|laugh|argue|agree|stop them|calm)\b/]
/** Um nome, uma idade ou uma peça que a leitura não pôs em ninguém. */
const SEM_LUGAR = /\b(?:made (?:out )?(?:of|from)|(?<!standing |balancing )(?:on|over|around) (?:his|her|its|their|one) (?:left |right |other )?(?:head|neck|back|eye|ear|nose|beak|tail|wing|arm|leg|paw|foot|claw|chest|shoulder|cheek|chin|side)|named|nicknamed|dubbed|aka|a\.k\.a|respectively|matching|identical|whose name|names? (?:is|are|of)|name's|goes by|answers? to [\w'-]+$|(?:put|puts|putting|try|tries|trying|tried|slips?|pulls?|has|have|had|leaves?|keeps?) (?:it|them|one|those|these) on|known as|work(?:s|ing)? (?:\w+ ){0,3}as|for a living|by (?:trade|profession)|(?:teach\w*|taught|practices|studies|coaches) (?:math|law|medicine|art|music|history|science|english|spanish|french|yoga|ballet|piano|guitar|karate|school|college|class\w*|kindergarten|chemistry|physics|biology|geography|dance|cooking|swimming|soccer|football|baseball|basketball|tennis)|in the (?:army|navy|marines|military|air force|circus|band)|on the (?:police )?force|pushing (?:\d+|\w+ty|a hundred)|(?<!about |over |whether |of )(?:who|that) (?:teaches|drives|sells|delivers|coaches|manages|repairs|fixes|bakes|cuts|flies|cooks|paints|writes|acts|cleans|builds)|(?:who|that) (?:runs|owns) an?|\w+-?sized|shaped|\w+-?colou?red|same (?:size|colou?r|shape|height)|years? old|\w+-year-old|aged \d+|in (?:his|her|their) \w+ties|(?:puts?|putting|tr(?:y|ies|ying)) on|(?:takes?|taking|took|shows?|showing) off|has on|have on|so (?:does|is|has|do|are|have|was)|(?:does|is|has|do|are|have) too(?= ?(?:[.,;!?]|$|and |but ))|likewise|ditto|same (?:goes|for|with)|just like (?:the|his|her|him|them)|(?:runs?|owns?|drives?|manages?|operates?|works? at) (?:an?|the|his|her|their) (?:[\w-]+ )?(?:bakery|taxi|cab|bus|truck|train|van|limo|tractor|forklift|restaurant|shop|store|salon|cafe|diner|bar|pub|hotel|motel|farm|clinic|school|gym|bank|hospital|stall|stand|studio|kitchen|garage|museum|library|zoo|circus|company|business)|on (?:\w+ )?(?:skates|rollerblades|stilts|crutches|skis|snowshoes|heels|tiptoes?))\b/
/** O que já se usa ou se segura para fazer isto: "shares her umbrella", "adjusts his monocle". */
const NA_MAO = formas('share adjust lift raise tip wave hold show open close shake swing hug polish straighten lower lend')
/** O que se segura ou se leva fazendo isto aparece no desenho: posto na folha, ou o código desiste. */
const SEGURA = formas('hold carry clutch hug drag lug haul wield grip cradle balance sip smoke wave swing push pull squeeze chew'), EMPURRA = formas('push pull swing squeeze drag')
/** Carregar é sempre com alguma coisa na mão, mesmo sem artigo: "carries flowers". */
const LEVA = formas('hold carry clutch cradle lug haul wield')
/** Dormir e só ouvir não é conversar. */
const DORME = formas('sleep snore nap doze'), OUVE = formas('listen nod stare blink yawn shrug watch smile')
/** Com maiúscula e nunca nome de alguém aqui: sigla, língua, nacionalidade. */
const SO_SIGLA = /^(?:i|tv|ufo|wifi|wi-fi|gps|atm|bbq|pj|ok|lol|3d|2d|ai|usa|us|uk|nyc|la|english|french|italian|spanish|german|mexican|chinese|japanese|american|british|hawaiian|swiss|greek|russian|indian|canadian|texan)$/
const ANIMA = /^(?:scarecrow|statue|mannequin|doll|puppet|snowman)$/

/** Os dois, com o que a ideia diz deles em outro ponto posto no lugar; null = ficou algo sem lugar, ou não há certeza de que os dois falam. `lado` = "X and Y", um ao lado do outro. */
export function comCerteza3012({ T, w, cru, comMaiuscula }: Leitor, texto: string, lidos: readonly [Personagem3012, Personagem3012], lado: boolean): [Personagem3012, Personagem3012] | null {
  if (/["“”]/.test(texto)) return null // a pessoa já escreveu fala: quem disse o quê é da chamada antiga
  let e = 0
  const p = { a: { ...lidos[0], adjetivos: [...lidos[0].adjetivos] }, b: { ...lidos[1], adjetivos: [...lidos[1].adjetivos] } }, N = T.length
  const especieIgual = p.a.especie === p.b.especie, juntoIgual = p.a.ini === p.b.ini
  /** O que já tem lugar. */
  const posto = T.map((t) => [p.a, p.b].some((x) => t.ini >= x.ini && t.fim <= x.fim))
  const por = (de: number, ate: number): number => { for (let i = de; i < ate; i++) posto[i] = true; return ate }
  const depois = (x: Personagem3012): number => { let i = N; while (i > 0 && T[i - 1].ini >= x.fim) i--; return i }
  const acao = depois(p.b)
  const reciproca = lado && !juntoIgual && w(depois(p.a)) === 'and' && acao < N && acaoReciproca3012(texto.slice(T[acao].ini))
  if (reciproca && reciprocidadeSemFala3012(texto)) return null
  const ponto = (i: number): boolean => i < 0 || i >= N || /^[.!?;:\n]$/.test(cru(i)), pausa = (i: number): boolean => i < 0 || i >= N || T[i].p
  let falhou = false
  /** Onde acaba cada peça lida: o que vem colado nela ("that says boss", "on every finger") ainda é dela. */
  const fins = new Set((['a', 'b'] as const).filter((d) => p[d].traje).map((d) => depois(p[d])))

  // ── a quem a ideia se refere ──
  const partes = (x: Personagem3012): string[] => (x.nome ?? '').toLowerCase().split(' ').filter(Boolean)
  const nomeDe = (i: number, x: Personagem3012): number => { // onde acaba o nome dele a partir de `i`, ou 0
    const n = partes(x), k = w(i) in TITULO ? i + 1 : i
    return !n.length ? 0 : n.every((q, j) => w(k + j) === q) ? k + n.length : w(k) === n[0] ? k + 1 : 0
  }
  let umJaFoi = false, conferindo = false
  const sexo = (d: 'a' | 'b'): 'man' | 'woman' | null => p[d].genero ?? (MACHO.test(p[d].especie) ? 'man' : FEMEA.test(p[d].especie) ? 'woman' : null)
  /** "he", "she", "it": quem é, quando só um dos dois apareceu até ali, ou quando o sexo dos dois é dito. */
  function pronome(i: number): 'a' | 'b' | null {
    const x = w(i).replace(/'s$/, ''), g = x === 'he' ? 'man' : x === 'she' ? 'woman' : null, ate = juntoIgual ? [] : (['a', 'b'] as const).filter((d) => p[d].ini < T[i].ini)
    if (ate.length === 1) { if (g && (sexo(ate[0]) ?? g) !== g) return null; if (g && !conferindo) p[ate[0]].genero = g; return ate[0] }
    if (!g || ate.length !== 2) return null
    const [sa, sb] = [sexo('a'), sexo('b')], ambos = /\bhe\b/.test(tudo) && /\bshe\b/.test(tudo)
    if (sa && sb) return sa === sb ? null : sa === g ? 'a' : 'b'
    return ambos && sa ? (sa === g ? 'a' : 'b') : ambos && sb ? (sb === g ? 'b' : 'a') : null
  }
  const tudo = T.map((t) => t.w.replace(/'s$/, '')).join(' ')
  /** "the white one", "the big one": o primeiro que se descreve assim é o primeiro dos dois iguais. */
  const apelidos = new Map<string, 'a' | 'b'>()
  /** O nome, "the rabbit", "the second one", "both". `s` = veio com 's ("the fox's", "Bean's"). */
  function quem(i: number): { d: Dono; fim: number; s: boolean } | null {
    const s = /'s$/.test(w(i)), nu = w(i).replace(/'s$/, '')
    for (const d of ['a', 'b'] as const) { const f = nomeDe(i, p[d]); if (f) return { d, fim: f, s: false }; if (s && partes(p[d]).includes(nu)) return { d, fim: i + 1, s: true } }
    if (/^(?:both|they|they're|each)$/.test(w(i))) { let k = i + 1; if (w(k) === 'of' && /^(?:them|the)$/.test(w(k + 1))) k += 2; if (/^(?:both|each)$/.test(w(k))) k++; return { d: 'ab', fim: k, s: w(i) === "they're" } }
    const the = /^(?:the|this|that|our|my)$/.test(w(i)), k = the ? i + 1 : i, x = w(k).replace(/'s$/, ''), ss = /'s$/.test(w(k)), um = (j: number): number => (/^(?:one|ones)$/.test(w(j)) || bicho(w(j))?.palavra === p.a.especie ? j + 1 : j)
    if (the && /^(?:first|former)$/.test(x)) return { d: 'a', fim: um(k + 1), s: ss }
    if (the && /^(?:second|latter)$/.test(x)) return { d: 'b', fim: um(k + 1), s: ss }
    if (especieIgual && x === 'one' && !the) { let f = k + 1; if (w(f) === 'of') { if (w(f + 1) !== 'them' && bicho(w(f + 2))?.palavra !== p.a.especie) return null; f += w(f + 1) === 'them' ? 2 : 3 } // "one of the ducks" é outro
      const d = umJaFoi ? 'b' : 'a'; return { d, fim: f, s: ss } }
    if (especieIgual && (x === 'other' || (w(i) === 'another' && x === 'another'))) return { d: 'b', fim: um(k + 1), s: ss }
    if (/^(?:he|she|it)(?:'s)?$/.test(w(i))) { const d = pronome(i); return d && { d, fim: i + 1, s } }
    if (especieIgual) { // "the white one wears a bell"
      const q = the && VISTO.has(w(k)) && !/^(?:young|younger)$/.test(w(k)) ? (/^one$/.test(w(k + 1)) || bicho(w(k + 1))?.palavra === p.a.especie ? 1 : 0) : 0, cor = w(k)
      if (!q) return null
      if (conferindo && !apelidos.has(cor) && !p.a.adjetivos.includes(cor) && !p.b.adjetivos.includes(cor)) return null
      const tem = (['a', 'b'] as const).filter((d) => p[d].adjetivos.includes(cor)), d = tem.length === 1 ? tem[0] : tem.length ? null : apelidos.get(cor) ?? (apelidos.size === 0 && !umJaFoi ? 'a' : apelidos.size === 1 ? 'b' : null)
      if (d && !tem.length) { apelidos.set(cor, d); p[d].adjetivos.push(cor) }
      return d && { d, fim: k + 2, s: false }
    }
    let j = k
    while (j < k + 4 && (p.a.adjetivos.includes(w(j)) || p.b.adjetivos.includes(w(j)) || p.a.papel.split(' ').slice(0, -1).includes(w(j)) || p.b.papel.split(' ').slice(0, -1).includes(w(j)))) j++
    const e = bicho(w(j).replace(/'s$/, ''))?.palavra, d = e === p.a.especie ? 'a' : e === p.b.especie ? 'b' : null
    return d && (the || pausa(i - 1) || /^(?:and|but|while)$/.test(w(i - 1))) ? { d, fim: j + 1, s: /'s$/.test(w(j)) } : null
  }

  /** Um verbo conjugado em `i`: da lista, ou uma palavra que ninguém conhece no lugar de verbo ("boos"). */
  const conjuga = (i: number): boolean => i > 0 && i < N && !T[i].p && !DET.has(w(i - 1)) && !/^(?:to|ever|most|very)$/.test(w(i - 1)) && (SINGULAR.has(w(i)) || (auxiliar(w(i)) && !/^(?:both|each)$/.test(w(i)))
    || (/[^s'u]s$/.test(w(i)) && !VERBO.has(w(i)) && !PARA.has(w(i)) && !bicho(w(i)) && !ROUPA.has(w(i)) && !CORPO.has(w(i)) && !SUJEITO_NEUTRO.has(w(i)) && !NAO_SE_VE_EM.has(singular(w(i))) && !adjetivo(w(i - 1)) && !VISTO.has(w(i - 1)) && !/^(?:two|three|four|five|six|seven|eight|nine|ten|\d+)$/.test(w(i - 1)) && (pausa(i + 1) || DET.has(w(i + 1)) || PARA.has(w(i + 1)) || ADVERBIO.has(w(i + 1)))))
  /** "and from the back seat a possum says hi": a oração que começa em `de`. `cab` = quem age; -1 = um dos dois, ou um "he", "it", "there". null = não é oração. */
  function oracao(de: number): { cab: number; v: number } | null {
    let k = de
    for (let n = 0; n < 6; n++) { // o que vem antes de quem age: "suddenly", "in the end", "from the back seat"
      if (!pausa(k) && ((k === de && !DET.has(w(k)) && !VERBO.has(w(k)) && !PREPOSICAO.has(w(k)) && !posto[k] && !bicho(w(k)) && !comMaiuscula(k + 1) && (DET.has(w(k + 1)) || /^(?:some|every|any)(?:body|one)$/.test(w(k + 1))) && !/^(?:who|that|which|what|he|she|it|they|we|you|i|there|not|both)$/.test(w(k))) || ADVERBIO.has(w(k)) || /ly$/.test(w(k)) || /^(?:then|now|meanwhile|later|soon|eventually|and|just|even|maybe|one day|suddenly)$/.test(w(k)))) k++
      else if (PREPOSICAO.has(w(k)) && w(k) !== 'to') { k++; if (DET.has(w(k))) k++; while (!pausa(k) && !DET.has(w(k)) && !PREPOSICAO.has(w(k)) && !comMaiuscula(k) && !conjuga(k) && !/^(?:somebody|someone|everybody|everyone|he|she|it|they|one)$/.test(w(k))) k++ }
      else break
    }
    if (pausa(k)) return null
    if (posto[k]) return { cab: -1, v: k }
    const r = quem(k); if (r || /^(?:he|she|it|they|we|you|i|who|that|which|there|this|what|both|neither|nobody|none|everything|nothing|he's|she's|it's|they're|there's|that's)$/.test(w(k))) { for (let j = r?.fim ?? k + 1; j < k + 6 && !pausa(j); j++) if (conjuga(j) || VERBO.has(w(j)) || (/[^s]s$/.test(w(j)) && DET.has(w(j + 1)))) return { cab: -1, v: j }; return r ? null : { cab: -1, v: k } }
    if ((VERBO.has(w(k)) && !DET.has(w(k)) && !bicho(w(k))) || (auxiliar(w(k)) && k > 0 && !pausa(k - 1))) return { cab: -1, v: k } // "and laugh", "and have a lot to talk about": quem age é quem já agia
    let j = DET.has(w(k)) ? k + 1 : k, cab = -2
    for (; j < k + 9 && !pausa(j) && !posto[j] && !/^(?:about|over|whether|why|how|what)$/.test(w(j)); j++) {
      if (j > k && ((conjuga(j) && (SINGULAR.has(w(j)) || auxiliar(w(j)) || DET.has(w(k)) || comMaiuscula(k) || /^(?:some|every|any)(?:body|one)$/.test(w(k)))) || (cab >= 0 && /s$/.test(w(cab)) && VERBO.has(w(j)) && !DET.has(w(j - 1)) && !PREPOSICAO.has(w(j - 1))))) return { cab: cab === -2 ? j - 1 : cab, v: j }
      if (PREPOSICAO.has(w(j)) || /^(?:who|that|which|and)$/.test(w(j))) { if (cab === -2) cab = j - 1 } else if (/^(?:but|while|when|until|because|so|if)$/.test(w(j))) return null
    }
    return null
  }

  /** Por dentro, ou o que lhe aconteceu: "is jealous", "is caught". Palavra que não se conhece ("is armored") não entra aqui. */
  const dentro = (y: string): boolean => POR_DENTRO.has(y) || (!VISTO.has(y) && y !== 'retired' && ((VERBO.has(y) && /ed$/.test(y)) || IRREGULAR.has(y) || PARTICIPIO.has(y)))
  // ── o que ela diz ──
  type Solto = { nome: string; fim: number }
  /** Um nome a partir de `k`. Depois de "named" serve qualquer palavra; fora daí, só com maiúscula. */
  function nomeSolto(k: number, chamado = false): Solto | null {
    const ini = w(k) in TITULO && comMaiuscula(k + 1) ? k + 1 : k
    let j = ini
    while (j < ini + 3 && comMaiuscula(j) && !(j > ini && VERBO.has(w(j)))) j++
    if (j === ini && chamado && /^[a-z][a-z'-]+$/.test(w(j)) && !PARA.has(w(j)) && !DET.has(w(j))) { if (w(j) in TITULO || !(pausa(j + 1) || PARA.has(w(j + 1)) || VERBO.has(w(j + 1)) || ADVERBIO.has(w(j + 1)) || w(j + 1) === 'respectively')) return null; j++ } // "the fox is called mary jane": até onde vai o nome?
    if (j === ini || (!chamado && j === ini + 1 && bicho(w(ini)) && !NOME_E_COISA.has(w(ini)))) return null
    return { nome: T.slice(ini, j).map((t) => (/\p{Ll}/u.test(t.cru.slice(1)) && /^\p{Lu}/u.test(t.cru) ? t.cru : maiuscula(t.cru))).join(' '), fim: j }
  }
  const doisNomes = (k: number, chamado: boolean): [Solto, Solto] | null => { const x = nomeSolto(k, chamado), y = x && w(x.fim) === 'and' ? nomeSolto(x.fim + 1, chamado) : null; return x && y ? [x, y] : null }
  const batizar = (d: 'a' | 'b', nome: string): void => { if (p[d].nome && p[d].nome!.toLowerCase() !== nome.toLowerCase()) falhou = true; else p[d].nome = nome }
  /** "a red hat", "matching green hats", "a blue cap and boots". `livre` = depois de "wears", qualquer coisa é roupa. */
  function pecas(k: number, livre: boolean): Peca | null {
    if (/^(?:no|either|neither|zero)$/.test(w(k))) return null
    let j = k, comum = false, numero = ''
    for (; /^(?:a|an|the|his|her|its|their|some|matching|identical|similar|same|actual|real|two|three|four|eight|pair|of)$/.test(w(j)); j++) { if (/^(?:matching|identical|similar|same)$/.test(w(j))) comum = true; if (/^(?:two|three|four|eight)$/.test(w(j))) numero = w(j) + ' ' }
    let q = j, cab = -1
    for (; q < j + 6 && q < N && !T[q].p && !PARA.has(w(q)) && !DET.has(w(q)) && !ADVERBIO.has(w(q)); q++) {
      if (cab < 0 && /^(?:wearing|holding|carrying|named|called|dressed)$/.test(w(q))) return null // "a vest and | a parrot wearing sunglasses"
      if (cab >= 0 && !ROUPA.has(w(q)) && !CORPO.has(w(q)) && (VERBO.has(w(q)) || /ly$/.test(w(q)))) break
      if (q > j && livre && cab < 0 && SINGULAR.has(w(q)) && !ROUPA.has(w(q))) break
      if (ROUPA.has(w(q)) || CORPO.has(w(q))) cab = q
    }
    if (cab >= 0 && q > cab + 1) return null // "a bad hair day": a palavra que manda é outra
    if (cab < 0) { if (!livre || q === j) return null; cab = q - 1 }
    const ws = T.slice(j, cab + 1).map((t) => t.cru.toLowerCase().replace(/^hawaiian$/, 'Hawaiian')), ult = w(cab), conta = !numero && !/^an?$/.test(w(k)) && !AOS_PARES.has(ult) && singular(ult) !== ult && !/^(?:clothes|scars|dents|cracks|stickers|dimples|sprinkles)$/.test(ult)
    if (conta) ws[ws.length - 1] = singular(ult)
    const nu = ws.join(' '), um = numero ? numero + nu : AOS_PARES.has(ult) || (singular(ult) !== ult && !conta) || /^(?:makeup|lipstick|luggage|clothing|jewelry|rust|frosting|icing|hair|fur|armor)$/.test(ult) ? nu : artigo(nu) + ' ' + nu
    let fim = cab + 1, onde = ''
    if (/^(?:on|around|over|in)$/.test(w(fim)) && /^(?:his|her|its|their|the|one)$/.test(w(fim + 1)) && (CORPO.has(w(fim + 2)) || /^(?:head|neck|back|mouth|hand|hands|lap)$/.test(w(fim + 2)))) { onde = ' ' + w(fim) + (w(fim + 1) === 'one' ? ' one ' : ' the ') + w(fim + 2); fim += 3 } // "a plastic bag on her head"
    if (w(fim) === 'of') { let f = DET.has(w(fim + 1)) ? fim + 2 : fim + 1; const de = f; while (f < de + 3 && !pausa(f) && !PARA.has(w(f)) && !DET.has(w(f)) && !(f > de && VERBO.has(w(f)))) f++; if (f === de) return null; onde += ' ' + T.slice(fim, f).map((t) => t.w).join(' '); fim = f }
    if (cru(fim) === ',' && /^an?$/.test(w(fim + 1)) && [2, 3, 4].some((n) => w(fim + n) === 'one')) return null // "a hat, a straw one"
    const segue = w(fim) === 'and' && !quem(fim + 1), mais = segue ? pecas(fim + 1, false) ?? (DET.has(w(fim + 1)) && !oracao(fim + 1) ? pecas(fim + 1, true) : null) : null
    if ((segue && DET.has(w(fim + 1)) && !mais && !oracao(fim + 1)) || (cru(fim) === ',' && /^(?:a|an|his|her|its)$/.test(w(fim + 1)) && !oracao(fim + 1) && !quem(fim + 1))) return null // a lista não acabou, e o resto não se entende
    if (mais && mais.plural !== conta) return null
    fins.add(mais ? mais.fim : fim)
    return mais ? { itens: [um + onde, ...mais.itens], fim: mais.fim, plural: conta, comum: comum || mais.comum } : { itens: [um + onde], fim, plural: conta, comum }
  }
  const cabeca = (peca: string): string => singular(peca.split(/ of | (?:on|around|over|in) (?:the|one) /)[0].split(' ').at(-1)!)
  function vestir(d: Dono, itens: readonly string[]): void {
    for (const x of d === 'ab' ? (['a', 'b'] as const) : [d]) for (const peca of itens) {
      const tem = p[x].traje.split(/ and /).filter(Boolean)
      if (tem.some((t) => cabeca(t) === cabeca(peca))) { if (!tem.includes(peca)) falhou = true } else p[x].traje = [...tem, peca].join(' and ')
    }
  }
  function pintar(d: Dono, vistos: readonly string[]): void {
    for (const x of d === 'ab' ? (['a', 'b'] as const) : [d]) { p[x].adjetivos.push(...vistos.filter((v) => !p[x].adjetivos.includes(v))); if (p[x].adjetivos.length > 5) falhou = true }
  }
  /** "black", "tall and thin", "loud and chrome": devolve o fim e o que se vê; null = há uma palavra que não se conhece. */
  function jeitos(k: number): { vistos: string[]; fim: number } | null {
    const vistos: string[] = []
    let j = k, achou = 0
    for (;;) {
      if (/^(?:covered|wrapped|soaked|stained|dripping|dressed|crowned|armored)$/.test(w(j)) || (/^(?:painted|injured|wounded)$/.test(w(j)) && !VISTO.has(w(j + 1)))) return null // "covered in mud", "dressed for a wedding": o que cobre também se vê
      while (/^(?:very|really|so|super|extra|slightly|kind|of|a|bit|pretty|quite|also|both|rather|totally|completely)$/.test(w(j)) && !T[j]?.p) j++
      const tom = /^(?:bright|dark|light|pale|deep|brand|neon)$/.test(w(j)) && VISTO.has(w(j + 1))
      if (tom) { vistos.push(w(j), w(j + 1)); j += 2 } else if (VISTO.has(w(j))) vistos.push(w(j++)); else if (POR_DENTRO.has(w(j)) || (dentro(w(j)) && /ed$/.test(w(j)) && !PREPOSICAO.has(w(j + 1)))) j++; else return achou ? { vistos, fim: j } : null
      achou++
      const liga = w(j) === 'and' || w(j) === 'but' ? 1 : cru(j) === ',' && w(j + 1) !== 'and' ? 1 : cru(j) === ',' ? 2 : 0, x = w(j + liga)
      if (!liga || !(VISTO.has(x) || POR_DENTRO.has(x) || /^(?:very|really|so|bright|dark|light|brand)$/.test(x)) || quem(j + liga)) return { vistos, fim: j }
      j += liga
    }
  }
  /** "a chef", "a retired pilot": só o ofício conhecido. */
  function oficio(k: number, plural: boolean): { nome: string; fim: number } | null {
    let j = DET.has(w(k)) ? k + 1 : k
    if (!DET.has(w(k)) && !plural) return null
    const ini = j
    while (j < ini + 4 && !pausa(j) && !PARA.has(w(j)) && !DET.has(w(j)) && !(j > ini && VERBO.has(w(j)) && !OFICIO.has(w(j)))) j++
    const ult = singular(w(j - 1))
    if (j === ini || !(OFICIO.has(ult) || (ult === 'agent' && j > ini + 1))) return null
    return { nome: [...T.slice(ini, j - 1).map((t) => t.w), ult].join(' '), fim: j }
  }
  type Tipo = 'nome' | 'roupa' | 'leva' | 'fantasia' | 'jeito' | 'oficio'
  /** O valor dito a partir de `k`, posto em quem é. 0 = não se entende. */
  function dar(d: Dono, tipo: Tipo, k: number): number {
    if (tipo === 'nome') {
      if (d === 'ab') { const n = doisNomes(k, true); if (!n) return 0; batizar('a', n[0].nome); batizar('b', n[1].nome); const f = n[1].fim; return w(f) === 'respectively' ? f + 1 : cru(f) === ',' && w(f + 1) === 'respectively' ? f + 2 : f }
      const n = nomeSolto(k, true); if (!n || (w(n.fim) === 'and' && nomeSolto(n.fim + 1) && !quem(n.fim + 1))) return 0
      batizar(d, n.nome); return n.fim
    }
    if (tipo === 'fantasia') { const x = /^an?$/.test(w(k)) && !pausa(k + 1) ? k + 1 : 0; if (!x) return 0; let f = x; while (f < x + 3 && !pausa(f) && !PARA.has(w(f)) && !DET.has(w(f)) && !(f > x && VERBO.has(w(f)))) f++; const o = T.slice(x, f).map((t) => t.w).join(' '); vestir(d, [artigo(o) + ' ' + o + ' costume']); return f }
    if (tipo === 'roupa' || tipo === 'leva') {
      if (/^(?:hold|holds|holding|carry|carries|carrying)$/.test(w(k - 1))) { let c = DET.has(w(k)) ? k + 1 : k; while (!pausa(c + 1) && !PARA.has(w(c + 1)) && !VERBO.has(w(c + 1)) && c < k + 4) c++; if (NAO_SE_LEVA.test(w(c)) || NAO_SE_VE_EM.has(w(c)) || (w(k) === 'the' && !ROUPA.has(w(c)))) return 0 }
      const q = pecas(k, tipo === 'roupa'); if (!q || (d !== 'ab' && q.plural) || (d === 'ab' && !q.plural && !q.comum && w(k) !== 'a' && w(k) !== 'an' && !AOS_PARES.has(q.itens[0].split(' ').at(-1)!))) return 0
      vestir(d, q.itens); return q.fim
    }
    if (tipo === 'oficio') { const o = oficio(k, d === 'ab'); if (!o) return 0; for (const x of d === 'ab' ? (['a', 'b'] as const) : [d]) { if (p[x].oficio && p[x].oficio !== o.nome) falhou = true; p[x].oficio = o.nome } return o.fim }
    const j = jeitos(k); if (!j || RELACAO.test(w(j.fim))) return 0 // "They are old friends": velha é a amizade
    pintar(d, j.vistos); return j.fim
  }
  /** Uma oração que descreve um dos dois, a partir de `i`: "the owl is called Pearl", "Mint wears a blue scarf", "one is black". Devolve onde ela acaba e o tipo, ou null. */
  function descreve(i: number, antes: Tipo | null, r = quem(i)): { fim: number; tipo: Tipo } | null {
    if (!r) return null
    let k = r.fim, tipo: Tipo | null = null
    while (/^(?:both|just|also|each|now|always|usually|currently|already)$/.test(w(k))) k++
    if (antes && cru(k) === ',' && DET.has(w(k + 1))) k++ // "the first wears a crown; the second, a helmet"
    const x = w(k), ser = r.s || /^(?:is|are)$/.test(x), v = r.s ? k : k + 1, soIt = /^it(?:'s)?$/.test(w(i))
    let y = v; while (/^(?:both|just|also|each|now|always|usually|currently|already)$/.test(w(y))) y++
    if (r.s && x === 'name' && /^(?:is)$/.test(w(k + 1))) { tipo = 'nome'; k += 2 }
    else if (ser && /^(?:named|called)$/.test(w(y))) { tipo = 'nome'; k = y + 1 }
    else if (/^(?:goes|go)$/.test(x) && w(k + 1) === 'by') { tipo = 'nome'; k += 2 }
    else if (/^answers?$/.test(x) && w(k + 1) === 'to' && comMaiuscula(k + 2)) { tipo = 'nome'; k += 2 }
    else if (ser && /^(?:wearing|sporting)$/.test(w(y))) { tipo = 'roupa'; k = y + 1 }
    else if (ser && w(y) === 'dressed' && /^(?:in|as)$/.test(w(y + 1))) { tipo = w(y + 1) === 'in' ? 'roupa' : 'fantasia'; k = y + 2 }
    else if (ser && /^(?:carrying|holding)$/.test(w(y))) { tipo = 'roupa'; k = y + 1 }
    else if (ser && w(y) === 'in') { tipo = 'leva'; k = y + 1 }
    else if (/^(?:wears?|sports?)$/.test(x)) { tipo = 'roupa'; k++ }
    else if (/^(?:carr(?:y|ies)|holds?)$/.test(x)) { tipo = 'roupa'; k++ }
    else if (/^(?:has|have)$/.test(x)) { tipo = 'leva'; k += w(k + 1) === 'got' || w(k + 1) === 'on' ? 2 : 1 }
    else if (/^works?$/.test(x) && w(k + 1) === 'as') { tipo = 'oficio'; k += 2 }
    else if (ser && (DET.has(w(y)) || (r.d === 'ab' && oficio(y, true)))) { tipo = 'oficio'; k = y }
    else if (ser && comMaiuscula(y) && !VISTO.has(w(y)) && !POR_DENTRO.has(w(y))) { tipo = 'nome'; k = y } // "The possum is Dale"
    else if (ser && comMaiuscula(y)) return null // "The fox is Red.": nome ou cor?
    else if (ser) { tipo = 'jeito'; k = y }
    else if (/^looks?$/.test(x) && jeitos(k + 1)?.vistos.length) { tipo = 'jeito'; k++ } // "the pillow looks old"
    else if (/^(?:one|another|the|each|both)$/.test(w(i)) && r.fim > i && /^(?:in|with|wearing|holding|carrying)$/.test(x) && (r.d !== 'ab' || i < r.fim)) { tipo = /ing$/.test(x) ? 'roupa' : 'leva'; k++ } // "one in a black hat, the other in a red scarf"
    else if (/^(?:one|another|the)$/.test(w(i)) && especieIgual && VISTO.has(x)) { const j = jeitos(k); if (!j || !(pausa(j.fim) || /^(?:and|but|one|with|in|who)$/.test(w(j.fim)))) return null; tipo = 'jeito' } // "one silver, one plastic"; em "one long argument", não
    else if (antes && (DET.has(x) || antes === 'nome' || antes === 'jeito')) tipo = antes // "the first wears a black hat, the second a red scarf"
    if (!tipo || (soIt && tipo !== 'roupa' && tipo !== 'leva')) return null // "it" também é o tempo e a hora
    let fim = dar(r.d, tipo, k)
    if (!fim) return null
    if (tipo === 'leva' && w(fim) === 'on' && pausa(fim + 1)) fim++ // "has a chef hat on"
    if (w(i) === 'one') umJaFoi = true
    por(Math.min(i, r.fim), fim)
    e = Math.max(e, e === r.fim ? fim : e)
    return { fim, tipo }
  }

  // ── primeiro o que vem colado na apresentação ──
  e = Math.max(depois(p.a), depois(p.b))
  if (lado) {
    { const k = cru(e) === ',' && w(e + 1) === 'respectively' ? e + 1 : e; if (w(k) === 'respectively') e = por(e, cru(k + 1) === ',' ? k + 2 : k + 1) }
    { const k = cru(e) === ',' ? e + 1 : e, k2 = /^(?:in|with|wearing|carrying|holding)$/.test(w(k)) ? k + 1 : w(k) === 'dressed' && w(k + 1) === 'in' ? k + 2 : 0, q = k2 ? pecas(k2, false) : null, f = q ? (cru(q.fim) === ',' ? q.fim + 1 : q.fim) : 0
      if (q && q.itens.length === 2 && !q.plural && w(f) === 'respectively' && !juntoIgual) { vestir('a', [q.itens[0]]); vestir('b', [q.itens[1]]); e = por(e, cru(f + 1) === ',' ? f + 2 : f + 1) } }
    // "two rabbits named Hazel and Clover", "two penguins, Gus and Lou,", "the dog and the cat, named Atlas and Echo respectively,"
    const abre = /^[,(:—–-]$/.test(cru(e)), k0 = abre ? e + 1 : e, chama = /^(?:named|called)$/.test(w(k0)), n = chama || abre || (juntoIgual && comMaiuscula(k0)) ? doisNomes(chama ? k0 + 1 : k0, chama) : null
    if (n && !p.a.nome && !p.b.nome) {
      batizar('a', n[0].nome); batizar('b', n[1].nome)
      let f = n[1].fim; if (cru(f) === ',' && w(f + 1) === 'respectively') f++; if (w(f) === 'respectively') f++
      e = por(e, /^[,)—–-]$/.test(cru(f)) ? f + 1 : f)
    } else if (!p.a.nome && p.b.nome && w(e) === 'and') { // "a dog and a cat named Rex and Milo argue": um nome para cada um
      const m = nomeSolto(e + 1), f = m ? (w(m.fim) === 'respectively' ? m.fim + 1 : m.fim) : 0
      if (m && !/^(?:the|is)$/.test(w(f)) && !(cru(f) === ',' && DET.has(w(f + 1)))) { p.a.nome = p.b.nome; p.b.nome = m.nome; e = por(e, f) }
    }
    // "in matching green hats", "both wearing red scarves": a roupa dos dois
    const k1 = cru(e) === ',' ? e + 1 : e, cada = /^(?:both|each|all)$/.test(w(k1)), k2 = cada ? k1 + 1 : k1, intro = /^(?:in|with|wearing|sporting|carrying|holding)$/.test(w(k2)) ? k2 + 1 : w(k2) === 'dressed' && w(k2 + 1) === 'in' ? k2 + 2 : 0
    const q = intro ? pecas(intro, /^(?:wearing|sporting|dressed)$/.test(w(k2))) : null
    if (q && (q.plural || q.comum || cada) && !p.a.traje && !p.b.traje) { vestir('ab', q.itens); e = por(e, cru(q.fim) === ',' ? q.fim + 1 : q.fim) }
    // "a crow and a frog in red boots": as botas podem ser dos dois
    if (!juntoIgual && !p.a.traje && p.b.traje && AOS_PARES.has(p.b.traje.split(' ').at(-1)!)) return null
  }
  if (!juntoIgual) for (const d of ['a', 'b'] as const) if (!p[d].nome) {
    const k = depois(p[d]), v = cru(k) === ',' ? k + 1 : k, n = cru(k) === ',' ? nomeSolto(k + 1) : null, dela = w(v) === 'whose' && w(v + 1) === 'name' && w(v + 2) === 'is' ? nomeSolto(v + 3, true) : null
    if (n && (cru(n.fim) === ',' || ponto(n.fim))) { batizar(d, n.nome); por(k, cru(n.fim) === ',' ? n.fim + 1 : n.fim) } // "a beaver, Doug, tells…"
    else if (dela) { batizar(d, dela.nome); por(k, cru(dela.fim) === ',' ? dela.fim + 1 : dela.fim) } // "the fox, whose name is Everett,"
  }
  for (const d of ['a', 'b'] as const) { // "Agatha the owl, a retired librarian with half moon glasses,"
    const k = depois(p[d]), o = cru(k) === ',' && !juntoIgual ? oficio(k + 1, false) : null, q = o && /^(?:with|in|wearing)$/.test(w(o.fim)) ? pecas(o.fim + 1, false) : null, f = q?.fim ?? o?.fim ?? 0
    if (o && (cru(f) === ',' || ponto(f)) && !p[d].oficio) { p[d].oficio = o.nome; if (q) vestir(d, q.itens); por(k, cru(f) === ',' ? f + 1 : f) }
  }
  for (const d of ['a', 'b'] as const) { // "a mouse who works as a salesman", "a hen who is a judge"
    const k = depois(p[d]), v = cru(k) === ',' ? k + 1 : k, o = /^(?:who|that)$/.test(w(v)) ? (/^works?$/.test(w(v + 1)) && w(v + 2) === 'as' ? oficio(v + 3, false) : w(v + 1) === 'is' ? oficio(v + 2, false) : null) : null
    if (o && !p[d].oficio && !juntoIgual) { p[d].oficio = o.nome; por(k, cru(k) === ',' && cru(o.fim) === ',' ? o.fim + 1 : o.fim) }
  }
  // "two cats, a black one and a white one,"
  if (juntoIgual && /^[,(:—–-]$/.test(cru(e))) {
    const um = (k: number): { vistos: string[]; fim: number } | null => { const j = /^(?:a|an|one)$/.test(w(k)) ? jeitos(k + 1) : w(k) === 'the' && w(k + 1) === 'other' ? jeitos(k + 2) : null; return j && j.vistos.length ? { vistos: j.vistos, fim: w(j.fim) === 'one' ? j.fim + 1 : j.fim } : null }
    const x = um(e + 1), y = x && w(cru(x.fim) === ',' ? x.fim + 1 : x.fim) === 'and' ? um(x.fim + (cru(x.fim) === ',' ? 2 : 1)) : x && cru(x.fim) === ',' ? um(x.fim + 1) : null
    if (x && y && pausa(y.fim)) { pintar('a', x.vistos); pintar('b', y.vistos); e = por(e, ponto(y.fim) ? y.fim : y.fim + 1) }
  }
  // "The dentist, a hummingbird,", "Two retired boxers, a kangaroo and a crab,"
  for (const d of ['a', 'b'] as const) { const de = T.findIndex((t) => t.ini >= p[d].ini); if (cru(de - 1) !== ',' || juntoIgual) continue
    for (let k = de - 2; k >= Math.max(0, de - 6) && !pausa(k); k--) if (/^(?:the|a|an|two)$/.test(w(k))) { const o = oficio(k, false); if (o && o.fim === de - 1 && (w(k) === 'two') === (lado && d === 'a')) { for (const x of w(k) === 'two' ? (['a', 'b'] as const) : [d]) { if (p[x].oficio) falhou = true; p[x].oficio = o.nome } por(k, de) } break } }
  // ── depois, as orações que descrevem um deles: primeiro as que começam na própria apresentação ("The fox is called Jasper") ──
  for (const d of ['a', 'b'] as const) if (!juntoIgual) {
    let k = depois(p[d]); while (k < N && posto[k]) k++
    const v = cru(k) === ',' ? k + 1 : k
    // "a fridge, which is huge,", "a cow that has a brown spot over one eye"
    if (/^(?:who|that|which)$/.test(w(v))) { const x = descreve(v, null, { d, fim: v + 1, s: false }); if (x) { por(k, x.fim); if (cru(k) === ',' && cru(x.fim) === ',') por(x.fim, x.fim + 1); continue } }
    // "a crow as black as coal", "a raccoon, small and gray, tells…"
    if (w(k) === 'as' && VISTO.has(w(k + 1)) && w(k + 2) === 'as') { let f = DET.has(w(k + 3)) ? k + 4 : k + 3; const de = f; while (f < de + 3 && !pausa(f) && !PARA.has(w(f)) && !DET.has(w(f)) && !(f > de && VERBO.has(w(f)))) f++; if (f > de) { pintar(d, [w(k + 1)]); por(k, f); continue } }
    if (cru(k) === ',') { const j = jeitos(k + 1); if (j && j.vistos.length && (cru(j.fim) === ',' || ponto(j.fim))) { if (lado && d === 'b') return null // "a rabbit and a skunk, old and purple,"
        pintar(d, j.vistos); por(k, cru(j.fim) === ',' ? j.fim + 1 : j.fim); continue } }
    // "a bucket made of metal"
    const m = w(k) === 'made' ? (w(k + 1) === 'of' ? k + 2 : w(k + 1) === 'out' && w(k + 2) === 'of' ? k + 3 : 0) : 0
    if (m && MATERIAL[w(m)]) { pintar(d, [MATERIAL[w(m)]]); por(k, m + 1); continue }
    // "mop (old)", "Milton (penguin, wool mittens)": o que está entre parênteses é todo dele
    if (cru(k) === '(') { let f = k + 1; while (f < N && cru(f) !== ')') { if (/^(?:with|in|wearing|holding|carrying)$/.test(w(f))) f++; const j = jeitos(f), q = j?.vistos.length ? null : pecas(f, false), n = q || j ? null : nomeSolto(f), x = j?.vistos.length ? j.fim : q ? q.fim : n && !p[d].nome ? n.fim : 0; if (!x) return null; if (j?.vistos.length) pintar(d, j.vistos); else if (q) vestir(d, q.itens); else batizar(d, n!.nome); f = cru(x) === ',' || w(x) === 'and' ? x + 1 : x; if (f === x && cru(x) !== ')') return null } if (f >= N) return null; por(k, f + 1) }
  }
  if (lado) descreve(e, null, { d: 'ab', fim: e, s: false })
  else for (const d of ['a', 'b'] as const) descreve(depois(p[d]), null, { d, fim: depois(p[d]), s: false })
  /** "Hazel offers to share her umbrella", "adjusts his gold monocle": a peça é de quem age, e está com ele. */
  const naMao = (d: Dono, de: number): void => { if (d !== 'ab') for (let k = de; k < de + 5 && !pausa(k); k++) if (NA_MAO.has(w(k))) { const m = w(k + 1) === 'off' ? k + 2 : k + 1, q = /^(?:his|her|its)$/.test(w(m)) ? pecas(m, false) : null; if (q && !q.plural && !CORPO.has(cabeca(q.itens[0]))) { vestir(d, q.itens); por(w(k + 1) === 'off' ? k : m, q.fim) } return } }
  if (!lado) for (const d of ['a', 'b'] as const) naMao(d, depois(p[d]))
  let peca = ''
  for (let i = 0, antes: Tipo | null = null; i < N; i++) {
    if (/^calls?$/.test(w(i)) && !posto[i]) { const r = quem(i + 1), n = r && r.d !== 'ab' && !r.s ? nomeSolto(r.fim, true) : null; const r2 = n && w(n.fim) === 'and' ? quem(n.fim + 1) : null, n2 = r2 && r2.d !== 'ab' && !r2.s ? nomeSolto(r2.fim, true) : null
      if (r && n && r2 && n2 && r.d !== r2.d && pausa(n2.fim)) { batizar(r.d as 'a' | 'b', n.nome); batizar(r2.d as 'a' | 'b', n2.nome); por(i, n2.fim) } else if (r && n && pausa(n.fim)) { batizar(r.d as 'a' | 'b', n.nome); por(i, n.fim) } } // "everybody calls the goat Duke", "Call the panda Estelle and the kangaroo Burt"
    if (posto[i] || !(i === 0 || (T[i - 1].p && cru(i - 1) !== '(') || /^(?:and|but|while|whereas|because|since|so|then)$/.test(w(i - 1)))) { if (ponto(i) && cru(i) !== ';') antes = null; continue }
    if (T[i].p) continue
    // "give the boot a little hat", "put a cape on the fox", "dress the fox in a red coat"
    if (/^(?:give|put|dress)$/.test(w(i)) && (ponto(i - 1) || /^(?:and|please|also|oh|then)$/.test(w(i - 1)) || cru(i - 1) === ',')) {
      const r0 = w(i) === 'put' ? null : quem(i + 1), q = w(i) === 'give' && r0 ? pecas(r0.fim, false) : w(i) === 'dress' && r0 && w(r0.fim) === 'in' ? pecas(r0.fim + 1, true) : w(i) === 'put' ? pecas(i + 1, false) : null, r1 = w(i) === 'put' && q && w(q.fim) === 'on' ? quem(q.fim + 1) : r0
      if (r1 && q && !r1.s && !(r1.d === 'ab' ? !q.plural && !q.comum : q.plural)) { vestir(r1.d, q.itens); i = por(i, w(i) === 'put' ? r1.fim : q.fim) - 1; continue }
    }
    // "the camel's tie is red, and the rhino's is green"
    { const r = quem(i), m = r && r.s && r.d !== 'ab' && ROUPA.has(w(r.fim)) && !CORPO.has(w(r.fim)) && w(r.fim + 1) === 'is' ? w(r.fim) : r && r.s && peca && w(r.fim) === 'is' ? peca : '', k = r && m ? (w(r.fim) === 'is' ? r.fim + 1 : r.fim + 2) : 0, j = k ? jeitos(k) : null
      if (r && j && j.vistos.length) { const o = [...j.vistos, m].join(' '); vestir(r.d, [AOS_PARES.has(m) ? o : artigo(o) + ' ' + o]); peca = m; i = por(i, j.fim) - 1; continue } }
    if (/^(?:only|just)$/.test(w(i)) && quem(i + 1)) { const x = descreve(i + 1, null); if (x) { por(i, i + 1); i = x.fim - 1; continue } } // "only the donkey wears sneakers"
    // "Jasper is the fox and Pearl is the owl", "their names are Stan and Dolores"
    const n = nomeSolto(i), r = n && (w(n.fim) === 'is' || cru(n.fim) === ',') && w(n.fim + 1) === 'the' ? quem(n.fim + 1) : null
    if (n && r && cru(n.fim) === ',' && r.d !== 'ab' && !p[r.d].nome && !r.s && cru(r.fim) === ',') { batizar(r.d, n.nome); i = por(i, r.fim + 1) - 1; continue } // "Jasper, the fox, wins"
    if (n && r && w(n.fim) === 'is' && r.d !== 'ab' && !p[r.d].nome && !r.s) { batizar(r.d, n.nome); i = por(i, r.fim) - 1; continue }
    if (/^(?:their|the)$/.test(w(i)) && w(i + 1) === 'names' && w(i + 2) === 'are') { const f = dar('ab', 'nome', i + 3); if (f) { i = por(i, f) - 1; continue } }
    const x = descreve(i, antes)
    if (x) {
      const r = quem(i); antes = x.tipo; i = x.fim - 1
      if (r) while (w(i + 1) === 'and' && /^(?:is|are|has|have|wears?|carr(?:y|ies)|holds?|works?)$/.test(w(i + 2))) { const y = descreve(i + 2, null, { d: r.d, fim: i + 2, s: false }); if (!y) break; por(i + 1, i + 2); i = y.fim - 1 } // "the second is short and has a yellow scarf"
      continue
    }
    const s = quem(i)
    if (s && !s.s && /^an?$/.test(w(s.fim)) && !posto[s.fim]) return null // "…, Vernon a notch in his ear": o verbo ficou na oração de antes
    if (s && !s.s) naMao(s.d, s.fim)
  }
  const titulo = (x: Personagem3012): boolean => partes(x).length > 1 && (gente(partes(x)[0]) || /^(?:deputy|king|queen|prince|princess|baron|baroness|count|countess|duke|duchess|general|colonel|major|lieutenant|corporal|private|agent|father|sister|brother|mother|granny|gramps|auntie|cousin|farmer|baker|pastor|reverend|mayor|senator|governor|president|saint|big|little|old|ol)$/.test(partes(x)[0]))
  if (falhou || titulo(p.a) || titulo(p.b) || p.a.nome && p.b.nome && p.a.nome.toLowerCase() === p.b.nome.toLowerCase()) return null

  // ── e o que sobrou: tudo tem de ser história, e nada sobre os dois ──
  conferindo = true
  // "while a snail watches from the fence", "while the neighbors sleep": cena, e quem está nela não fala
  for (let i = 0; i < N; i++) if (!posto[i] && /^(?:while|as)$/.test(w(i)) && DET.has(w(i + 1)) && !quem(i + 1)) {
    let k = i + 2; while (k < i + 6 && !pausa(k) && !(k > i + 2 && (CALAR.has(w(k)) || w(k) === 'pretends' || w(k) === 'pretend' || auxiliar(w(k))))) k++
    if (CALAR.has(w(k)) || (/^pretends?$/.test(w(k)) && w(k + 1) === 'to' && CALAR.has(w(k + 2))) || (/^(?:is|are)$/.test(w(k)) && (CALAR.has(w(k + 1)) || w(k + 1) === 'asleep'))) { let f = k; while (!pausa(f) && !/^(?:and|but)$/.test(w(f))) f++; por(i, f) }
  }
  const livre = (i: number): boolean => i >= 0 && i < N && !posto[i] && !T[i].p
  // "ignore each other" por si só não impõe silêncio. O restante da ideia continua valendo.
  const resto = T.map((t, i) => (posto[i] || (reciproca && i === acao && t.w === 'ignore') ? ' ' : t.p ? ' ' + t.cru + ' ' : ' ' + t.w)).join('').replace(/\s+/g, ' ')
  if (CALADO.some((re) => re.test(resto)) || SEM_LUGAR.test(resto)) return null
  /** Aqui acaba uma oração e começa outra: "about lunch | and a possum laughs". Em "about lunch and dinner", não. */
  const ondeFica = (k: number): boolean => w(k) === 'where' && /^(?:about|over|on|of|know|knows|forgot|forgets|remember|remembers|ask|asks|asking|wonder|wonders|discuss|debate|decide|out|see|tell|tells|explain|explains)$/.test(w(k - 1)) // "disagree about where the ice went": é assunto
  const fronteira = (k: number): boolean => !ondeFica(k) && (/^(?:but|while|when|then|because|though|although|so)$/.test(w(k)) || /^[—–(-]$/.test(cru(k)) || ((cru(k) === ',' || /^(?:and|or|as|until|till|since|before|after|if|unless|once|whenever|where)$/.test(w(k))) && oracao(k + 1) !== null))
  /** O assunto da conversa: depois de "about", "whether", "who is…" nada é dito de certo sobre os dois. Uma oração nova sobre um deles acaba o assunto. */
  const emAssunto = (i: number): boolean => {
    for (let k = i - 1; k >= 0 && !ponto(k); k--) {
      if (posto[k]) return false // "brags about his night to a bear | who snores": o bear acabou o assunto
      // Em "teach each other new tricks", o adjetivo descreve o que se ensina.
      if (reciproca && k === acao + 2 && i === k + 1 && VISTO.has(w(i)) && !pausa(i + 1) && !PARA.has(w(i + 1))) return true
      if (reciproca && k === acao + 3 && w(k) === 'for' && /ing$/.test(w(k + 1))) return true // "blame each other for waking everyone up"
      if (/^(?:about|over|whether|why|how|what)$/.test(w(k)) || ondeFica(k) || (w(k) === 'whose' && !posto[k - 1] && !(cru(k - 1) === ',' && posto[k - 2])) || (w(k) === 'which' && cru(k - 1) !== ',' && !posto[k - 1]) || (/^(?:who|whoever)$/.test(w(k)) && (ponto(k - 1) || VERBO.has(w(k - 1)) || PREPOSICAO.has(w(k - 1))))) return true
      if (fronteira(k)) return false
    }
    return ponto(i - 1) && /^(?:who|which|what|whose|how|why)$/.test(w(i))
  }
  /** Dentro do que alguém diz ou pensa ("tells a bagel that holes are a lifestyle"): outro sujeito ali não está em cena. */
  const contado = (i: number): boolean => { for (let k = i - 1; k > 0 && !ponto(k); k--) if (/^(?:that|if|whether|how|why|what)$/.test(w(k)) && (posto[k - 1] || deles(k - 1) || VERBO.has(w(k - 1)))) return true; else if (fronteira(k)) return false; return false }
  const para = (k: number): boolean => pausa(k) || PARA.has(w(k)) || DET.has(w(k)) || auxiliar(w(k)) || ADVERBIO.has(w(k))
  /** Onde começa o nome em que `i` está, com o artigo: "the same blue | suitcase". */
  const inicio = (i: number): number => { let s = i; while (s > 0 && !para(s - 1) && !posto[s - 1] && (!VERBO.has(w(s - 1)) || (s > 1 && DET.has(w(s - 2))))) s--; return s > 0 && DET.has(w(s - 1)) ? s - 1 : s }
  const nossa = (x: string): boolean => [p.a.especie, p.b.especie].includes(bicho(x.replace(/'s$/, ''))?.palavra ?? ''), nosso = (x: string): boolean => [...partes(p.a), ...partes(p.b)].includes(x.replace(/'s$/, ''))
  /** A palavra que manda nele: "suitcase" em "blue suitcase", "trainer" em "dog trainer", "race" em "big race". */
  const manda = (i: number): number => { let k = i; while (!para(k + 1) && !posto[k + 1] && !((nossa(w(k)) || bicho(w(k))) && conjuga(k + 1)) && !/ly$/.test(w(k + 1)) && !(VERBO.has(w(k + 1)) && !bicho(w(k + 1)) && !ROUPA.has(w(k + 1)) && !(DET.has(w(k - 1)) && VISTO.has(w(k)))) && !(/[^s'u]s$/.test(w(k + 1)) && SINGULAR.has(w(k + 1)))) k++; return k }
  /** "finds it | with his nose": depois do verbo e do objeto, o que vem é como ele fez. */
  const objeto = (i: number): boolean => /^(?:it|them|him|her)$/.test(w(i)) && VERBO.has(w(i - 1))
  const deles = (i: number): boolean => i >= 0 && i < N && (posto[i] || nossa(w(i)) || nosso(w(i)) || /^(?:he|she|it|they|both|one|other|each|first|second|who|that|which|him|her|them|neither|hers|his|theirs)$/.test(w(i)) || /^(?:he|she|it|they|who|that)'(?:s|re)$/.test(w(i)))
  /** O sujeito de um verbo, pulando o advérbio: "he just | is". */
  const sujeito = (i: number): number => { let k = i - 1; while (k > 0 && /^(?:just|also|both|still|never|always|now|really|finally|clearly|only|secretly|actually|already|usually|currently|sometimes|often|even)$/.test(w(k)) && !pausa(k - 1)) k--; return k }
  /** O que vem depois de "is" ou "has", pulando "very", "not", "a bit". */
  const adiante = (i: number): number => { let k = i + 1; while (/^(?:not|very|really|so|too|pretty|quite|always|never|still|already|just|almost|also|both|now|finally|clearly|actually|only|even|kind|bit|more|most|less|secretly|totally|exactly)$/.test(w(k)) || (w(k) === 'a' && w(k + 1) === 'bit') || (w(k) === 'of' && w(k - 1) === 'kind')) k++; return k }
  /** Esta palavra está aqui como verbo? "to watch his nuts", "the bell rings"; em "museum guard", não. */
  const verbo = (i: number): boolean => { const x = w(i - 1); return VERBO.has(w(i)) && !DET.has(x) && !/'s$/.test(x) && !/^(?:his|her|its|their)$/.test(x) && (x === 'to' || auxiliar(x) || pausa(i - 1) || deles(i - 1) || ADVERBIO.has(x) || /ly$/.test(x) || /^(?:and|but|or|then|not|never|please|let|lets|make|makes)$/.test(x) || (/[^s]s$/.test(x) && !SINGULAR.has(w(i))) || (SINGULAR.has(w(i)) && !adjetivo(x) && !PREPOSICAO.has(x))) }
  const TOPICO = /^(?:about|over|of|like|than|for|from)$/, LIGA = /^(?:is|are|was|were|be|been|isn't|aren't|wasn't|weren't|looks?|seems?|becomes?|became|turns?|turned|gets?|got|goes|went|stays?|painted|dyed)$/
  /** "is very | red", "loud and | chrome": o predicado de um deles. */
  const predicado = (i: number): boolean => { let k = i - 1; while (k > 0 && (VISTO.has(w(k)) || POR_DENTRO.has(w(k)) || /^(?:and|very|really|so|too|a|bit|kind|of|not|now|also|both|all|more|most)$/.test(w(k)) || cru(k) === ',')) k--; return (LIGA.test(w(k)) && deles(sujeito(k))) || /^(?:he|she|it|they|who|that)'(?:s|re)$/.test(w(k)) || (/'s$/.test(w(k)) && deles(k) && k === i - 1) }
  /** Outro alguém: só como assunto ou como coisa em que se mexe ("laugh at a scarecrow"); com quem se fala, ou quem age, seria o terceiro. */
  const calado = (i: number, t: string, s: number): boolean => {
    const depoisDele = manda(i) + 1
    if (/^(?:who|that|which)$/.test(w(depoisDele)) && !emAssunto(i) && !CALAR.has(w(depoisDele + 1))) return false // "behind a parrot that has opinions too"
    if ((/^(?:with|by|through|via)$/.test(t) && !contado(i)) || /^(?:see|visit|consult|find|bring|take|follow|join|need|send|hear|get|want|enter|cue|add|come|arrive|appear|emerge|walk|fly|run|bump|include)(?:s|es|ing)?$|^(?:saw|found|brought|took|sent|heard|got|came|into|across|upon)$/.test(t)) return false
    return (emAssunto(i) && !/^(?:by|with)$/.test(t)) || contado(i) || TOPICO.test(t) || TEMA.has(t) || (VERBO.has(t) && !auxiliar(t) && !DIRETO.has(t) && !COM_ALGUEM.has(t) && !FALAR.has(t) && !DAR.has(t)) || (PREPOSICAO.has(t) && t !== 'with' && !FALAR.has(w(s - 2)))
  }

  for (let i = 0; i < N; i++) {
    if (cru(i) === ':' && !posto[i]) { // "CAT: …" é um roteiro já escrito; "Cat vs dog: who…", "Funny skit: …" e "Midnight at a truck stop: …", não
      { let de = i; while (de > 0 && !ponto(de - 1)) de--; const antesDele = T.slice(de, i).filter((t) => !t.p); if (antesDele.length > 2 && antesDele.some((t) => PREPOSICAO.has(t.w)) && !T.slice(de, i).some((t, k) => posto[de + k] || bicho(t.w) || gente(t.w) || quem(de + k) || (k > 0 && comMaiuscula(de + k)))) continue }
      for (let k = i - 1; k >= 0 && !ponto(k); k--) if (!posto[k] && !T[k].p && !FILME.has(w(k)) && !PARA.has(w(k)) && !DET.has(w(k)) && !NAO_E_NOME.has(w(k)) && !adjetivo(w(k))) return null
      continue
    }
    if (!livre(i)) continue
    const x = w(i), antes = w(i - 1), segue = w(i + 1), s = inicio(i), t = w(s - 1), assunto = emAssunto(i), m = manda(i)
    if (x in TITULO && !posto[i + 1]) { const r = quem(i + 1), [g, o] = TITULO[x]; if (r && r.d !== 'ab') { const q = p[r.d]; if ((o && q.oficio && q.oficio !== o) || (g && q.genero && q.genero !== g)) return null; q.oficio ||= o; q.genero ??= g } }
    // "April", "Friday", "Paris": mês, dia e lugar no lugar deles; fora dali podem ser o nome de alguém
    if (/^\p{Lu}/u.test(cru(i)) && MAIUSCULA_COMUM.has(x) && !SO_SIGLA.test(x) && !((PREPOSICAO.has(antes) && !(/^(?:of|about|with|like|to|from|for)$/.test(antes) && /^(?:april|may|june|august|friday|wednesday|valentine|easter|paris|london|rome|york|florida|california|america|asia|earth|venus|mars|jupiter|saturn)$/.test(x) && !/^(?:month|end|middle|start|beginning|first|last|day|week|weather|rest|streets?|king|queen|trip|flight|way|move|moving|flying|going|back)$/.test(w(i - 2)))) || DET.has(antes) || MAIUSCULA_COMUM.has(antes) || /^(?:last|next|this|every|early|late|merry|happy|one|visit|visits|visiting|leave|leaves|leaving|reach|reaches|hates?|loves?|celebrates?|discuss|plan|plans|planning|spend|spends)$/.test(antes)
      || /^(?:morning|afternoon|evening|night|tree|party|dinner|lunch|time|day|days|eve|cookies?|lights?|city|york|bound|weather|rain|sun)$/.test(segue))) return null
    if (cru(i + 1) === ',' && w(i + 2) === 'the' && ponto(i - 1)) { const r = quem(i + 2); if (r && r.d !== 'ab' && cru(r.fim) === ',') return null } // "Will, the fox, wins"
    if (x === 'called' && !assunto && (posto[i - 1] || deles(i - 1) || /^(?:is|was|are|were)$/.test(antes)) && !DET.has(segue) && !quem(i + 1)) return null // "a fox called will"
    // um nome que ninguém recebeu
    if (/^\p{Lu}/u.test(cru(i)) && !MAIUSCULA_COMUM.has(x) && !MAIUSCULA_COMUM.has(singular(x)) && !/^i'/.test(x) && !(/'s$/.test(x) && PREPOSICAO.has(t)) && !quem(i) && !(x in TITULO && quem(i + 1))) {
      if (ponto(i - 1) && !DET.has(x) && !PARA.has(x) && !/(?:ly|ing)$/.test(x) && (VERBO.has(x) || bicho(x) !== null || adjetivo(x)) && (/^(?:is|was|has|does)$/.test(segue) || SINGULAR.has(segue) || cru(i + 1) === ',')) return null // "Bob wins.", "Olive, …"
      if (!ponto(i - 1) && !(DET.has(antes) && deles(i)) && !(TOPICO.test(t) && !deles(i + 1))) return null
    }
    // "wears", "in a toga": o que se usa
    const nega = /\b(?:never|not|\w+n't|stop|stopped)\b/.test(T.slice(Math.max(0, i - 3), i).map((y) => y.w).join(' '))
    if (/^(?:wear(?:s|ing)?|wore|worn|dressed|disguised|dons|sporting|sports|makeover)$/.test(x) && !(assunto && (nega || /^who(?:ever)?$/.test(antes))) && !(antes === 'to' && /^(?:wants?|hopes?|wishes|refuses?|hates?)$/.test(w(i - 2)))) return null
    if ((ROUPA.has(x) || CORPO.has(x)) && !nossa(x) && !verbo(i) && (m === i || ROUPA.has(w(m)) || CORPO.has(w(m)))) {
      const pedaco = T.slice(s, i).map((y) => y.w), dalguem = pedaco.some((y) => /'s$/.test(y) || /^(?:his|her|its|their)$/.test(y)), visto = pedaco.some((y) => VISTO.has(y))
      if (DA_CENA.has(x) && !dalguem && DET.has(w(s)) && VERBO.has(t) && !SEGURA.has(t) && !LEVA.has(t) && !/^(?:lift|rais|tip|wav|show|shak|polish|lend|read|blow|us|sound|strum)/.test(t) && !/^(?:ha(?:s|d|ve)|wear\w*|swap\w*|trad\w+|grab\w*|take\w*|took|get\w*|got|play\w*|bring\w*|brought)$/.test(t) && !/^(?:his|her|its|their)$/.test(w(s))) { /* é da cena */ }
      else if (/^(?:under|behind|inside|into|beneath)$/.test(t) && /^(?:an?|the)$/.test(w(s)) && !posto[s - 2] && !deles(s - 2) && !pausa(s - 2) && !VERBO.has(w(s - 2)) && !auxiliar(w(s - 2))) { /* "hides the pie under a hat" */ }
      else if (t === 'with' && CORPO.has(x) && dalguem && !visto && !posto[s - 2] && (!deles(s - 2) || objeto(s - 2)) && !pausa(s - 2)) { /* "catches the board with his shell" */ }
      else if (!ROUPA.has(x)) { if ((visto && (dalguem || pausa(s - 1) || t === 'and')) || /^(?:has|have|had|with|got|missing|compare|compares|comparing|show|shows|showing)$/.test(t) || (t === 'off' && /^show/.test(w(s - 2)))) return null }
      else if (/^(?:in|with)$/.test(t)) { const k = s - 2, e = bicho(w(k)); if (k < 0 || posto[k] || deles(k) || !((e && (animado(e.palavra) || ANIMA.test(e.palavra))) || gente(w(k)))) return null } // "the new scarecrow in a purple hat"
      else if (dalguem || !(TOPICO.test(t) || t === 'without' || DISPUTA.has(t) || (assunto && !/^(?:has|have|had)$/.test(t)) || (posto[s - 1] && /\b(?:sell|sells|selling|offer|offers|show|shows|buy|buys)\b/.test(T.slice(Math.max(0, s - 6), s).map((y) => y.w).join(' '))))) return null
    }
    if (nossa(x) && m === i && !assunto && !contado(i) && T.slice(s, i).some((y) => !DET.has(y.w) && !POR_DENTRO.has(y.w) && !p.a.adjetivos.includes(y.w) && !p.b.adjetivos.includes(y.w) && !p.a.papel.split(' ').includes(y.w) && !p.b.papel.split(' ').includes(y.w) && !/^(?:poor|same|other|first|second|whole|very|dear|little|two)$|'s$/.test(y.w))) return null // "the bespectacled skunk wins"
    if ((ROUPA.has(x) || CORPO.has(x)) && t === 'whose') return null // "argue over whose hat is uglier": os dois têm um
    if (/^(?:size|shape|height|weight|colou?r)$/.test(x) && !assunto && !TOPICO.test(t) && !/^(?:his|her|its|their)$/.test(w(s))) return null // "a mushroom the size of a plate"
    if (/^(?:every|some|any)(?:body|one)$/.test(x) && !assunto && !contado(i) && (VERBO.has(segue) || auxiliar(segue) || PREPOSICAO.has(segue))) return null // "everybody at the table gets a line"
    if (ROUPA.has(x) && !assunto && (m === i || singular(x) !== x) && /^(?:swap|trade|exchange|switch|share|match|borrow|steal|lend|compare|model|admire|compliment|insult|flaunt|off)(?:s|ing|es|ped|d|ed)?$/.test(t)) return null // "they swap hats"
    if (VISTO.has(x) && assunto && !/(?:er|est)$/.test(x) && (predicado(i) || /\bbe (?:so |too |very |that )?$/.test(T.slice(Math.max(0, i - 3), i).map((y) => y.w + ' ').join(''))) && !/\b(?:who|whether|which|whoever)\b/.test(T.slice(Math.max(0, i - 8), i).map((y) => y.w).join(' '))) return null
    // como são: "the fox is red", "the red one", "one black, one white"
    if (VISTO.has(x) && RELACAO.test(w(m)) && /s$/.test(w(m)) && /^(?:are|were|as|be|become|became|stay)$/.test(t) && !DET.has(w(s))) continue
    if (VISTO.has(x) && !assunto && ((!VISTO_E_OUTRO.has(x) && (m === i || VISTO.has(w(m)))) || /^(?:fellow|guy|fella|thing|creature|animal|critter|beast|chap|buddy|pal|gentleman|veteran|newcomer|duo|pair|couple|friend)s?$/.test(w(m)) || (/^(?:make|makes|making|made|paint|paints|color|colors|turn|turns|want|wants)$/.test(w(sujeito(i))) && m === i) || (m === i && deles(sujeito(i))) || predicado(i) || /^ones?$/.test(w(m)) || /^ones?$/.test(segue) || (nossa(w(m)) && m !== i && !posto[m]) || posto[i - 1] || (cru(i - 1) === ',' && posto[i - 2]) || (/^(?:one|other|first|second|both|all)$/.test(antes) && m === i) || (/^(?:as|so)$/.test(antes) && segue === 'as'))) return null
    // sexo e parentesco, gente, outro bicho, outra coisa que age
    if (m === i && !verbo(i)) {
      const amigos = RELACAO.test(x) && /s$/.test(x) && (pausa(s - 1) || /^(?:are|as|become|be|stay|remain|were)$/.test(t)) && !DET.has(w(s)), e = bicho(x.replace(/'s$/, ''))
      if (gente(x) && !nosso(x) && !amigos && !(calado(i, t, s) && !PARENTE.test(x)) && !(PARENTE.test(x) && assunto)) return null
      if (e && nossa(x) && !nosso(x)) { const antesDele = [p.a, p.b].some((y) => y.especie === e.palavra && T[i].fim <= y.ini); if ((/^(?:a|an)$/.test(w(s)) && !antesDele) || /^(?:another|two|three|other|second|third|some|every)$/.test(w(s)) || /^(?:another|other|third)$/.test(antes)) return null }
      else if (e && !nossa(x) && (animado(e.palavra) || ANIMA.test(e.palavra))) { if (!calado(i, t, s)) return null }
      else if (e && !nossa(x) && T.slice(s, i).some((y) => /^(?:talking|speaking|chatty|singing|whispering|shouting|angry|jealous|nosy)$/.test(y.w))) return null // "find a talking coin"
      else if (e && !nossa(x)) { const comeca = pausa(s - 1) || /^(?:and|but|while|when|until|then|because|so|that|if|as)$/.test(t); if ((/^(?:with|to|at)$/.test(t) && FALAR.has(w(s - 2)) && !(t === 'at' && LUGAR_EM.has(x))) || (DIRETO.has(t) && !/^answer/.test(t)) || (comeca && VERBO.has(segue) && !COISA_FAZ.has(segue) && !auxiliar(segue))) return null }
    }
    if (LEVA.has(x) && !assunto && !contado(i) && !posto[i + 1] && !quem(i + 1) && !pausa(i + 1) && !(PARA.has(segue) && !DET.has(segue)) && !ADVERBIO.has(segue) && !NAO_SE_VE_EM.has(w(manda(DET.has(segue) ? i + 2 : i + 1))) && !NAO_SE_LEVA.test(w(manda(DET.has(segue) ? i + 2 : i + 1)))) return null // "carries flowers"
    if (/ing$/.test(x) && SEGURA.has(x) && !assunto && !contado(i) && (pausa(i - 1) || posto[i - 1]) && DET.has(segue) && !posto[i + 1] && !quem(i + 1)) return null // ", waving a spoon"
    if (/^(?:sip|drink|slurp|eat|munch|snack)(?:s|ing)?$/.test(x) && !assunto && /\b(?:from|out of|in) (?:a|an|his|her|its|their) /.test(T.slice(i, i + 9).map((y) => y.w).join(' '))) return null // "sips tea from a blue cup"
    if (SEGURA.has(x) && !(LEVA.has(x) && NAO_SE_LEVA.test(w(manda(i + 2)))) && !(/^(?:sip|chew)/.test(x) && segue === 'the') && !(EMPURRA.has(x) && !/ing$/.test(x) && /^(?:the|an?)$/.test(segue)) && !assunto && !contado(i) && deles(sujeito(i)) && (DET.has(segue) || /^(?:two|three|his|her|its|their)$/.test(segue)) && !posto[i + 1] && !quem(i + 1)) return null
    if ((DORME.has(x) || (OUVE.has(x) && !(lado && !SINGULAR.has(x)))) && antes !== 'to' && !assunto && !contado(i) && (deles(sujeito(i)) || (auxiliar(antes) && deles(sujeito(i - 1)))) && !/^(?:they|both|we)$/.test(w(sujeito(i))) && !/^(?:never|not|cannot|\w+n't)$/.test(antes)) return null
    // "has a job as a librarian", "is hired as a judge": o ofício dito de lado
    if (x === 'as' && !assunto && (DET.has(segue) || OFICIO.has(singular(segue))) && (OFICIO.has(singular(w(manda(DET.has(segue) ? i + 2 : i + 1)))) || gente(w(manda(DET.has(segue) ? i + 2 : i + 1))))) return null
    // o que eles são e o que eles têm
    const v = adiante(i), y = w(v), contrai = /^(?:he|she|it|they|who|that)'(?:s|re)$/.test(x) || (/'s$/.test(x) && deles(i) && /^(?:\w+ing|\w+ed|not|so|very|in|a|an)$/.test(segue))
    if (!assunto && ((/^(?:is|are|was|were|isn't|aren't|wasn't|weren't|looks|look|seems|seem|becomes|became)$/.test(x) && deles(sujeito(i)) && !(w(sujeito(i)) === 'it' && pausa(sujeito(i) - 1) && /^(?:late|early|dark|cold|hot|warm|raining|snowing|pouring|freezing|midnight|noon|morning|night|time|over|about|like|all|just|christmas|halloween|monday|friday|sunday|saturday|day|always|winter|summer|spring|fall)$/.test(w(adiante(i))))) || contrai)) {
      const n = DET.has(y) ? manda(v + 1) : v
      if (!(pausa(v) || (/ing$/.test(y) && y !== 'missing' && !VISTO.has(y)) || dentro(y) || PREPOSICAO.has(y) || ADVERBIO.has(y) || (/ly$/.test(y) && (VISTO.has(w(v + 1)) || POR_DENTRO.has(w(v + 1)) || /(?:ed|ing|en)$/.test(w(v + 1)))) || /^(?:about|going|supposed|here|there|gone|when|who|that|because|what|where|how|why|to|both|or|and|but|back|forward)$/.test(y) || (DET.has(y) && (RELACAO.test(w(n)) || NAO_SE_VE_EM.has(w(n)))) || (RELACAO.test(y) && /s$/.test(y)) || (RELACAO.test(w(manda(v))) && /s$/.test(w(manda(v)))))) return null
    }
    if (!assunto && /^(?:has|have|had)$/.test(x) && deles(sujeito(i))) {
      const n = DET.has(y) || adjetivo(y) || /^(?:no|two|three|different|bad|good|big)$/.test(y) ? manda(v + 1) : manda(v)
      if (!(/^(?:to|been|not|had|got)$/.test(y) || (dentro(y) && !POR_DENTRO.has(y)) || NAO_SE_VE_EM.has(w(n)) || NAO_SE_VE_EM.has(singular(w(n))))) return null
    }
    // "with a losing ticket", "in a onesie": fora do que se conhece, pode ser de um deles
    if ((/^(?:with|in|carrying|holding)$/.test(x) || (x === 'missing' && DET.has(segue))) && !DET.has(antes) && !posto[i + 1] && !quem(i + 1)) {
      const n = manda(DET.has(segue) || /^(?:two|three|four|no|each|\d+)$/.test(segue) ? i + 2 : i + 1), h = w(n), hs = singular(h)
      const lugar = x === 'in' && (LUGAR_EM.has(h) || LUGAR_EM.has(hs) || /^(?:front|\d+)$/.test(segue) || (segue === 'the' && !ROUPA.has(h) && !VISTO.has(h) && !posto[i - 1]) || PARA.has(segue) || /ing$/.test(segue) || gente(h)), junto = x === 'with' && (/^(?:each|one|him|her|them|it)$/.test(segue) || NAO_SE_VE_EM.has(h) || NAO_SE_VE_EM.has(hs) || (bicho(h) !== null && !posto[i - 1] && !pausa(i - 1)))
      const deOutro = x === 'in' ? !posto[i - 1] && !deles(i - 1) && !pausa(i - 1) && !PARA.has(antes) && !VERBO.has(antes) && !VISTO.has(antes) && !/ly$/.test(antes) && DET.has(w(inicio(i - 1))) && !CORPO.has(h) && !CORPO.has(hs) && !/^(?:hands?|mouth|tow|lap|head|arms?|grip|pocket)$/.test(h) : x === 'with' && (/^(?:help|helps|problem|trouble|issue|wrong)$/.test(antes) || (/^(?:his|her|its|their)$/.test(segue) && n === i + 2 && CORPO.has(h) && !posto[i - 1] && (!deles(i - 1) || objeto(i - 1)) && !pausa(i - 1))) // "the hair in his soup", "help with his math homework"
      // "with riddles" modifica a ação recíproca. Pessoas, animais e acessórios continuam pelas regras próprias.
      if (reciproca && i === acao + 3 && x === 'with' && !gente(h) && !bicho(h) && !ROUPA.has(h) && !CORPO.has(h)) continue
      if (!lugar && !junto && !deOutro && !ROUPA.has(h)) return null
    }
    // depois de um detalhe já lido, "and a tin thermos" ou ", a silver cane" ainda é da lista
    if ((x === 'and' || x === 'plus') && posto[i - 1] && DET.has(segue) && !posto[i + 1] && !quem(i + 1) && !oracao(i + 1)) return null
    // o que um deles ajeita, segura ou exibe, com uma palavra que não se conhece: "adjusts his whatever", "rocks a mullet"
    if (deles(sujeito(i)) && /^(?:a|an|his|her|its)$/.test(segue) && !posto[i + 1] && !quem(i + 1) && !assunto && !contado(i) && ((NA_MAO.has(x) && /^(?:his|her|its)$/.test(segue) && !CORPO.has(w(i + 2)) && !/^(?:hands?|fists?|fingers?|mind|voice|breath)$/.test(w(i + 2))) || (!VERBO.has(x) && !PARA.has(x) && !auxiliar(x) && !ADVERBIO.has(x) && /[^s]s$/.test(x)))) return null
    // "one", "the other", "the first": só como quem faz alguma coisa
    if (/^(?:one|ones|other|others|first|second|former|latter|each|same|both)$/.test(x) && !assunto) {
      if (/^(?:ones|former|latter)$/.test(x) || (x === 'one' && /^an?$/.test(w(s)))) return null
      if ((/^(?:first|second|same|one|other)$/.test(x) && m !== i) || (x === 'each' && segue === 'other') || antes === 'each' || antes === 'another' || (x === 'one' && segue === 'another')) continue // "first date", "the same boat"
      const k = x === 'one' && segue === 'of' ? i + 3 : i + 1
      if (!(VERBO.has(w(k)) || auxiliar(w(k)) || /(?:ed|s)$/.test(w(k)) || pausa(k) || w(k) === 'of')) return null
    }
  }
  // "whispering about the teapot, but she heard them": o assunto, chamado de "she", passou a agir
  if (lado) for (let i = 1; i < N; i++) if (livre(i) && /^(?:he|she|it)$/.test(w(i)) && (pausa(i - 1) || /^(?:and|but|until|then|when|so|because)$/.test(w(i - 1))) && T.slice(0, i).some((t, k) => !posto[k] && bicho(t.w) && !nossa(t.w) && manda(k) === k && !verbo(k))) return null
  for (const f of fins) if (f < N && posto[f - 1] && !posto[f] && !T[f].p) {
    const x = w(f), ate = [1, 2, 3, 4].findIndex((n) => pausa(f + n) || (n > 1 && PARA.has(w(f + n)))), perto = T.slice(f + 1, f + 1 + (ate < 0 ? 4 : ate)).map((t) => t.w)
    if (/^(?:that|which|with|of|made|covered|shaped|or|plus|inside|upside|like|without|minus|full|worn|tied|pinned|held)$|(?:wards|ways)$/.test(x) || (/^(?:on|over|under|around|across|in|through|atop)$/.test(x) && (/^(?:each|every|one|both|top|crooked)$|(?:wards|ways)$/.test(w(f + 1)) || perto.some((y) => ROUPA.has(y) || CORPO.has(y))))) return null
  }
  // ── a posição também fala: entre os dois, logo depois de cada um e no lugar de sujeito, só o que se conhece ──
  if (lado && !juntoIgual) { // "Fork, spoon and knife": o do meio também é da lista
    const de = depois(p.a), ate = T.findIndex((t) => t.ini >= p.b.ini)
    for (let k = de; k < ate; k++) if (cru(k) === ',' && !posto[k + 1] && k + 1 < ate) { const x = w(k + 1); if (!/^(?:and|who|that|which|very|so|still|now|also|both)$/.test(x) && !POR_DENTRO.has(x) && !PREPOSICAO.has(x) && !/(?:ed|ing)$/.test(x) && !IRREGULAR.has(x)) return null }
  }
  for (const d of ['a', 'b'] as const) {
    let k = depois(p[d]); while (k < N && posto[k]) k++
    const x = w(k), y = w(k + 1); if (k >= N || !x) continue
    if (reciproca && k === acao) continue
    if (cru(k) === ',' && /^(?:a|an|the|two|both|all|just|your|our)$/.test(y) && !quem(k + 1)) { let f = k + 2; while (f < k + 9 && f < N && !T[f].p && !VERBO.has(w(f)) && !auxiliar(w(f))) f++; if ((f >= N || cru(f) === ',' || ponto(f)) && !T.slice(k + 1, f).some((_, j) => posto[k + 1 + j])) return null } // ", a retired cook,"
    if (T[k].p) continue
    const dita = !lado && d === 'b' && DET.has(x) && /\b(?:sell|offer|show|give|tell|ask|buy|lend|teach|bring|send|read|write|promise|owe|hand|rent)(?:s|es|ing)?$|\b(?:told|gave|sold|taught)$/.test(w(T.findIndex((t) => t.ini >= p.b.ini) - 1)) // "sells a duck an umbrella"
    if (DET.has(x) && x !== 'that' ? !dita : /^(?:as|of|than|like)$/.test(x) ? !(x === 'as' && /^(?:if|though|the|they|he|she|it)$/.test(y)) && !(x === 'like' && lado) && !(x === 'of' && !lado && d === 'b' && /^(?:accus|warn|remind|convinc|inform|suspect)/.test(w(T.findIndex((t) => t.ini >= p.b.ini) - 1))) : /(?:ed|ing)$/.test(x) ? !VERBO.has(x) && !POR_DENTRO.has(x) && !/^(?:having|being|doing)$/.test(x) : !PARA.has(x) && !VERBO.has(x) && !ADVERBIO.has(x) && !auxiliar(x) && !/ly$/.test(x) && !(/[^s'u]s$/.test(x) && !juntoIgual && !bicho(x)) && !(lado && PREPOSICAO.has(y))) return null
    if (x === 'without' && (CORPO.has(w(k + 2)) || CORPO.has(y))) return null
  }
  // cada oração tem quem age nela. Se não é um dos dois, pode ser um terceiro que fala: só passa a coisa ou o tempo fazendo o que coisa faz ("the parade ends", "the castle is new")
  for (let c = 0; c < N; c++) {
    if (T[c].p || !(pausa(c - 1) || /^(?:and|or|but|until|till|while|when|whenever|then|because|so|after|before|as|if|where|once|unless|though|although|since)$/.test(w(c - 1)))) continue
    if (ondeFica(c - 1) || (w(c - 1) === 'so' && !DET.has(w(c)) && !comMaiuscula(c) && !quem(c) && !/(?:body|one)$/.test(w(c)))) continue // "laughs so hard he falls"
    const o = oracao(c); if (!o || o.cab < 0 || posto[o.cab] || nossa(w(o.cab)) || nosso(w(o.cab))) continue
    if (/^(?:can|could|would|will)$/.test(w(c)) && /^(?:you|we|i)$/.test(w(c + 1))) continue // "can you do a rooster apologizing to a pig"
    if (w(c - 1) === 'if' && (posto[c - 2] || deles(c - 2) || VERBO.has(w(c - 2)))) continue // "asks if stripes are in"
    if (FILME.has(w(o.cab)) && /^(?:is|has|shows|features|stars)$/.test(w(o.v))) continue // "My cartoon is a horse explaining…"
    const x = w(o.cab), coisa = SUJEITO_NEUTRO.has(x) || ROUPA.has(x) || CORPO.has(x) || /^(?:his|her|its|their)$/.test(w(inicio(o.cab))) && !gente(x) || (bicho(x) !== null && !animado(bicho(x)!.palavra) && !ANIMA.test(x))
    let v = o.v; while (/^(?:start|begin|keep|try|want|stop|continue)(?:s|ed|ing)?$|^(?:began|kept|tries|tried)$/.test(w(v))) { v++; while (w(v) === 'to' || ADVERBIO.has(w(v)) || /ly$/.test(w(v))) v++ }
    const y = w(adiante(v)), estado = /^(?:is|are|was|were|isn't|aren't|wasn't)$/.test(w(v)) && (!y || pausa(adiante(v)) || PREPOSICAO.has(y) || /(?:ed|en)$/.test(y) || VISTO.has(y) || POR_DENTRO.has(y) || (/ing$/.test(y) && ACONTECE.has(y)) || /^(?:exhaust|annoy|bor|terrify|amaz|shock|surpris|embarrass|disgust|deafen|confus|frustrat|relax|freez|boil|miss)ing$/.test(y) || ADVERBIO.has(y) || IRREGULAR.has(y) || PARTICIPIO.has(y))
    if (!coisa || !(estado || (ACONTECE.has(w(v)) && v - o.v < 4))) return null
  }
  return [p.a, p.b]
}
