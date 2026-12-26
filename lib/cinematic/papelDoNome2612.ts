// KINEO-PAPEL-DO-NOME-2612 — "a young man named Ali walks along a dusty path": o "man" é o Ali, e a conferência de quem está na cena punha junto o outro personagem, "the man". A foto e o filme saíam com dois
// rapazes iguais (filme de cliente, 26/12). A palavra que já descreve alguém COM nome não apresenta mais ninguém: aqui ela sai da cópia em que se procura o personagem sem nome. Sobrou outra ("a man in a
// black cloak"), ele está na cena. Texto puro: o plano que vai ao motor não muda.
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'

export type ModoPapelDoNome2612 = 'off' | 'public'
export const PAPEL_DO_NOME_2612: ModoPapelDoNome2612 = 'public'

type Pessoa = Pick<FichaDePersonagem, 'nome' | 'nucleo'>
const escapa = (s: string) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')
export const temNomeProprio2612 = (f: Pick<FichaDePersonagem, 'nome'>): boolean => /^\p{Lu}/u.test(f.nome) && !/^(?:The|A|An|O|Os|As|El|La|Los|Las|Der|Die|Das|Le|Les|Un|Una|Um|Uma)\s/u.test(f.nome)
/** Um nome pode vir inteiro ou pela primeira parte ("Ali Hassan" → "Ali"). */
const grafias = (nome: string): string[] => [...new Set([nome, ...nome.split(/\s+/).filter((w) => /^\p{Lu}[\p{L}'’-]{1,}$/u.test(w))])].sort((a, b) => b.length - a.length)

/** Artigo, preposição, pronome, ligação e verbo de estado: nenhum deles cabe no meio de uma descrição ("a young boy, meets AN old man", "a boy WHO helps AN old man"). */
const ARTIGO = 'an?|the|his|her|their|its|my|your|our|um|uma|uns|umas|o|os|as|un|una|unos|unas|el|la|los|las|lo|il|gli|ein|eine|einen|einem|einer|der|die|das|den|dem|une|le|les|seu|sua|su|sein|ihr|son|sa'
const FECHADA = ARTIGO + '|this|that|these|those|another|other|every|each|some|any|no|one|two|three|someone|somebody|anyone|nobody|he|she|it|they|him|them|who|whom|whose|which|what|where|when|while|as|if|then|than|and|or|but|nor|so|yet|because|not|is|was|are|were|be|been|has|had|have|do|did|can|could|will|would|may|might|must|to|of|in|on|at|by|for|from|with|without|into|onto|over|under|behind|beside|near|before|after|against|toward|towards|around|through|across|past|between|like|named|called|known|que|quem|quien|qui|wer|e|y|et|und|ou|oder|mas|pero|aber|mais|outro|outra|otro|otra|autre|de|do|da|del|du|des|em|en|no|na|im|com|con|mit|avec|para|por|pour|auf|zu|é|es|ist|est|era|war|était'
/** Uma palavra de descrição: fora da lista acima e sem o -s de verbo ("meets", "helps"); "famous" e "homeless" passam. */
const LIVRE = '(?!(?:' + FECHADA + ")(?![\\p{L}'’-]))(?![\\p{L}-]*(?<!ou|s)s(?![\\p{L}'’-]))[\\p{L}-]+(?!['’])"
const LIVRE_OU_S = '(?!(?:' + FECHADA + ")(?![\\p{L}'’-]))[\\p{L}-]+(?!['’])" // a coisa depois do artigo pode ser plural
const ADJ = '(?:' + LIVRE + ',?\\s+){0,6}?', CHAMADO = '(?:named|called|known\\s+as|nicknamed|by\\s+the\\s+name\\s+of|whose\\s+name\\s+is|chamad[oa]|de\\s+nome|llamad[oa]|de\\s+nombre|namens|genannt|nommée?|appelée?|di\\s+nome|chiamat[oa])'
/** Antes do nome, isto diz que ele é só o ponto de referência: "Next to Ali, a man in a black cloak waits" são dois. */
const REFERENCIA = /(?:^|[^\p{L}])(?:(?:front|ahead|left|right|side|back|top|instead)\s+of|to|beside|behind|near|with|facing|toward|towards|before|after|from|at|by|past|against|around|over|above|opposite|like|unlike|without|and|or|ao|do|da|de|com|perto|junto|atrás|para|e|al|del|con|cerca|detrás|hacia|y|neben|hinter|mit|vor|zu|bei|und|avec|près|derrière|vers|et)\s+(?:the\s+)?$/iu

/** O que um aposto diz depois da palavra: nada, ou "in a white tunic", "with a grey beard", "in his thirties". Termina em roupa, cor, traço ou idade; qualquer outro fim ("in black ran past the alley") pode ser outra pessoa agindo. */
const FIM_DE_APOSTO = 'tunic|robes?|cloak|coat|jacket|shirt|t-shirt|blouse|dress|skirt|suit|tie|vest|sweater|hoodie|cardigan|uniform|armou?r|cape|hood|hat|cap|turban|helmet|scarf|gloves|boots|shoes|sandals|jeans|trousers|pants|shorts|apron|gown|kimono|clothes|clothing|rags|glasses|mask|crown|beard|mustache|moustache|hair|eyes|face|skin|build|curls|braids|scar|freckles|smile|lamp|lantern|bag|backpack|cane|stick|sword|black|white|red|blue|green|yellow|brown|gr[ea]y|gold|silver|purple|orange|pink|beige|teens|twenties|thirties|forties|fifties|sixties|seventies|eighties|old'
/** "in a white tunic", "with a grey beard and a black hat": uma descrição inteira, sem outra pessoa nem verbo no meio. */
const COISA_DELE = '(?:(?:' + ARTIGO + ')\\s+)?(?:' + LIVRE + '\\s+){0,4}?(?:' + FIM_DE_APOSTO + ')(?![\\p{L}])', TRACO = '(?:in|with|wearing|dressed\\s+in|holding|carrying|de|com|con|mit|en|avec)\\s+' + COISA_DELE + '(?:\\s+and\\s+' + COISA_DELE + ')?'
const E_APOSTO = new RegExp('^(?:\\s+from\\s+(?:the\\s+)?\\p{L}+)?(?:\\s+' + TRACO + '){0,3}\\s*$', 'iu')
/** O nome abre a oração ("Ali is a young man", "…sees that Ali is…"). "Behind Ali is a man", "The one following Ali is a man" falam de outro. */
const abreOracao = (antes: string): boolean => /(?:^|[.,;:!?("“”)]|(?:^|[^\p{L}])(?:that|when|while|because|since|although|though|but|que|quando|porque|cuando|dass|weil|wenn|quand))\s*$/iu.test(antes)
/** "As he passes Ali, a man…": a oração é de outro, e o nome é só por onde ele passa. */
const oracaoDeOutro = (antes: string): boolean => /(?:^|[.,;:!?]\s*)(?:as|while|when|after|before|once|until|since|if)\s+[^.,;:!?]*\p{L}\s+$/iu.test(antes) && !/(?:^|[.,;:!?]\s*)(?:as|while|when|after|before|once|until|since|if)\s+$/iu.test(antes)

/** "The young man Ali walks through the market with his dog": depois do nome vem UM verbo, o dele, com objeto, lugar ou modo, e a frase acaba. "The man Ali met yesterday returns", "The man Ali is looking for appears",
 *  "The man Ali knows drank tea" falam de outro homem: sobrou palavra fora dessa forma, ficam os dois. */
const COISA = '(?:the|an?|his|her|their|its|my|your|our)\\s+' + LIVRE_OU_S + '(?:\\s+' + LIVRE + '){0,2}'
const MODO = '(?:\\p{Ll}+ly|away|back|home|down|up|out|off|inside|outside|around|along|alone|again|forward|ahead|there|here|still|together|now|today|tonight|(?:at|in|on|to|by|from|before|until)\\s+(?:home|night|dusk|dawn|noon|midnight|sunset|sunrise|work|school|silence|white|black|red|foot))(?![\\p{L}])'
const LUGAR = '(?:in|on|at|to|into|onto|over|under|behind|beside|near|before|after|against|toward|towards|around|through|across|past|along|down|up|by|with|without|for|from|of|inside|outside|between)\\s+' + COISA
const SO_ELE = new RegExp("^(?:\\s*['’)]|(?:\\s+(?:(?:is|was)(?:\\s+(?:not\\s+)?" + LIVRE + ')?|\\p{Ll}+(?:s|ing))(?![\\p{L}])(?:\\s+' + COISA + ')?|\\s+and\\s+' + COISA + ')?(?:\\s+(?:' + LUGAR + '|' + MODO + '))*\\s*$)', 'u')
/** Passado irregular que caberia no fim de "his brother ___" ou "the market ___": aí é o verbo de outro. */
const PASSADO = /(?<![\p{L}])(?:arose|awoke|ate|bade|bore|beat|dealt|forbade|forgave|leant|overtook|sought|shed|shrank|slew|slung|slunk|sped|stank|strode|strove|trod|undid|upset|withdrew|withstood|became|began|bent|bit|bled|blew|bought|bound|bred|broke|brought|built|burst|came|cast|caught|chose|clung|crept|cut|did|died|dug|drank|drew|drove|fed|fell|felt|fled|flew|flung|forgot|fought|found|froze|gave|got|grew|had|heard|held|hid|hit|hung|kept|knelt|knew|laid|lay|leapt|led|left|let|lit|lost|made|meant|met|paid|put|quit|ran|rang|read|rode|rose|said|sang|sank|sat|saw|sent|set|sewed|shone|shook|shot|shut|slept|slid|sold|spat|spent|split|spoke|spread|sprang|spun|stole|stood|struck|stuck|stung|swam|swept|swore|swung|taught|threw|told|took|tore|understood|went|wept|woke|won|wore|wound|wove|wrote|\p{Ll}{2,}ed)(?![\p{L}])/u
/** O que está antes de "the young man Ali", sem o artigo e os adjetivos. Vazio ou pontuação = é ele quem abre a oração. */
const ARTIGO_E_ADJ = new RegExp('(?:(?<![\\p{L}])(?:an?|the)\\s+)?(?:' + LIVRE + ',?\\s+){0,4}$', 'iu')
const abreComEle = (antes: string): boolean => /(?:^|[.,;:!?("“”)])\s*$/u.test(antes.replace(ARTIGO_E_ADJ, ''))
/** "Close-up of the man Ali is watching", "The man Ali knows.": verbo que pede alguém, sem ninguém depois, fala de quem veio antes. */
const PEDE_OBJETO = /^\s+(?:(?:is|was)\s+(?:not\s+)?)?(?:(?:chas|follow|watch|hunt|fac|fear|hat|lov|lik|know|see|meet|trust|help|sav|seek|find|want|need|call|hir|carr|hold|describ|remember|miss|protect|fight|visit|teach|tell|show|catch|bring|track|spot|notic|recogni[sz]|admir|greet|hug|kiss|push|pull|lift|guard|guid|lead|attack|kill|blam|accus|question|interview|photograph|film|paint|draw|sketch|observ|study|studi|stalk|pursu|rescu|serv|treat|train|feed|warn|thank|invit|address|approach|avoid|confront|ignor|join|pass|touch|block|stop|suspect|respect|obey|owe|beat|hit|punch|describe)(?:[a-z]?ing|e?s|ies))(?![\p{L}])(?!\s+(?:the|an?|his|her|their|its|my|your|our)\s)/u
/** Só ele: a forma inteira, e com verbo conjugado só quando é ele quem abre a oração ("The camera follows the man Ali is chasing" são dois). */
const soUmVerbo = (segue: string, antes: string): boolean => !PEDE_OBJETO.test(segue) && (abreComEle(antes) || !/^\s+(?:is|was|\p{Ll}+s)(?![\p{L}])/u.test(segue)) && SO_ELE.test(segue) && !PASSADO.test(segue.replace(/(?<![\p{L}])(?:the|an?|his|her|their|its|my|your|our)\s+[\p{L}-]+/gu, ' ').replace(/^\s+(?:is|was)\s+(?:not\s+)?\p{Ll}+ed(?![\p{L}])/u, ' '))

/** Verbo de ação conhecido, logo depois do nome: "The man called Ali walks home". */
const AGE = /^\s+(?:is|was|walks|runs|sits|stands|looks|waits|smiles|laughs|cries|weeps|sleeps|wakes|kneels|prays|works|opens|closes|holds|carries|enters|leaves|leans|lies|rides|drives|climbs|jumps|falls|rises|turns|steps|stops|starts|begins|speaks|talks|whispers|shouts|sings|dances|eats|drinks|cooks|reads|writes|paints|plays|digs|builds|fixes|sells|buys|takes|gives|picks|puts|pulls|pushes|throws|catches|finds|sees|watches|hears|meets|follows|faces|greets|hugs|helps|fights|hides|escapes|returns|arrives|travels|sails|swims|flies|lives|dies|wears|stares|gazes|nods|points|reaches|crosses|moves|goes|comes|keeps|tries|wants|knows|learns|discovers|wins|loses|(?:walk|runn|sitt|stand|look|wait|smil|kneel|pray|work|hold|carry|lean|rid|driv|climb|read|writ|wear|star|sleep)ing)(?![\p{L}])/u

/** O texto sem as palavras que só dizem o que alguém com nome é. `nucleo` = a palavra do personagem sem nome ("man"). */
export function semPapelDeQuemTemNome2612(texto: string, nucleo: string, elenco: readonly Pessoa[], modo: ModoPapelDoNome2612 = PAPEL_DO_NOME_2612): string {
  const nomes = elenco.filter(temNomeProprio2612).flatMap((f) => grafias(f.nome))
  if (modo !== 'public' || !nomes.length || !nucleo.trim()) return texto
  const N = '(?:' + nomes.map(escapa).join('|') + ')(?![\\p{L}\\p{N}])', K = '(?<![\\p{L}\\p{N}])' + escapa(nucleo) + '(?![\\p{L}\\p{N}])', tira = (m: string) => m.replace(new RegExp(K, 'giu'), '—')
  let t = texto
  // "a young man named Ali", "a man in a white tunic called Ali"; em "A man in black meets a boy named Ali" o de preto é outro
  t = t.replace(new RegExp(K + '(?:\\s+' + TRACO + '){0,2},?\\s+' + CHAMADO + '\\s+' + N, 'giu'), (m: string, i: number, toda: string) => { // "The man called Ali yesterday", "The man called Ali and left": telefonou; só com o verbo do Ali logo depois é nome ("seconds before the crash" não é verbo)
    const telefonou = new RegExp('\\scalled\\s+' + N, 'u').test(m) && !AGE.test(toda.slice(i + m.length))
    return new RegExp(CHAMADO + '\\s+' + N, 'u').test(m) && !telefonou ? tira(m) : m })
  // "the young man Ali", "King Ali"
  t = t.replace(new RegExp(K + '\\s+' + N, 'giu'), (m: string, i: number, toda: string) => (new RegExp('\\s' + N, 'u').test(m) && soUmVerbo(/^[^.,;:!?]*/u.exec(toda.slice(i + m.length))?.[0] ?? '', toda.slice(0, i)) ? tira(m) : m))
  // a nossa própria ficha: `Ali, exactly as the author wrote: "young man in white"`, "Ali, as the request describes: a young man, …"
  t = t.replace(new RegExp('(?<![\\p{L}\\p{N}])' + N + ',\\s+(?:exactly\\s+as\\s+the\\s+author\\s+wrote|as\\s+the\\s+request\\s+describes)[^:.]{0,20}:\\s*(?:"[^"\\n]{1,200}"|[^.;\\n]{1,200})', 'gu'), tira)
  // "Ali is a young man", "Ali the merchant"
  t = t.replace(new RegExp('(?<![\\p{L}\\p{N}])' + N + '\\s+(?:(?:is|was|é|era|es|ist|war|est|était|è)\\s+(?:(?:now|once|still|already|just|only)\\s+)?(?:an?|the|um|uma|o|a|un|una|el|la|ein|eine|der|die|une|le)|the)\\s+' + ADJ + K, 'giu'), (m: string, ...r: unknown[]) => (new RegExp('^' + N, 'u').test(m) && abreOracao(String(r[1]).slice(0, Number(r[0]))) ? tira(m) : m))
  // "Ali, a young man in a white tunic, walks", "Ali (a young man)": o aposto fecha, e o nome não é só referência do lugar de outro
  t = t.replace(new RegExp('(?<![\\p{L}\\p{N}])' + N + '\\s*[,(]\\s*(?:(?:now|once|still|already)\\s+)?(an?|the|um|uma|o|a|un|una|el|la|ein|eine|der|die|une|le)\\s+' + ADJ + K + '([^.,;:!?()]{0,60})([.,;:!?)]|$)', 'giu'), (m, artigo: string, depois: string, fecha: string, i: number, toda: string) => {
    if (!new RegExp('^' + N, 'u').test(m) || REFERENCIA.test(toda.slice(Math.max(0, i - 24), i)) || oracaoDeOutro(toda.slice(0, i)) || /\p{Ll}ing\s+$/u.test(toda.slice(0, i))) return m
    const segue = toda.slice(i + m.length)
    if (fecha === ',' && /^\s*(?:(?:and|or|e|y|und|et)\s(?!(?:his|her|its|their)\s)|(?:an?|the)\s)/iu.test(segue)) return m // "Ali, the man, and a dog", "Ali, a man, a boy and a dog": uma lista
    if (!E_APOSTO.test(depois)) return m // "Ali, a man in black waves", "…ran past the alley": pode ser outro; fica como estava
    return tira(m)
  })
  return t
}
/** Este personagem sem nome divide a palavra com alguém de nome? Só aí a cópia é feita. */
export const textoParaAchar2612 = (texto: string, ficha: Pessoa, elenco: readonly Pessoa[]): string => (temNomeProprio2612(ficha) ? texto : [...new Set([ficha.nucleo, ficha.nome.replace(/^(?:the|an?)\s+/iu, '')])].filter(Boolean).reduce((t, k) => semPapelDeQuemTemNome2612(t, k, elenco), texto))

/** O bloco "Recurring characters" (sceneStyle) procura o papel por conta própria: aqui saem da lista os papéis cuja única citação nesta cena descreve quem tem nome. O nome vem do começo da ficha do
 *  protagonista ("Ali, a man in…") e dos outros do elenco que o texto escreve com maiúscula. */
export function semQuemSoEmprestaAPalavra2612<P extends { papel: string }>(visual: string, papeis: readonly P[], protagonista: string | null | undefined): P[] {
  const comMaiuscula = (papel: string) => papel.split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '), doProtagonista = /^(\p{Lu}[\p{L}'’-]*(?:\s\p{Lu}[\p{L}'’-]*){0,3}),/u.exec(String(protagonista ?? ''))?.[1] ?? null
  const nomes = [doProtagonista, ...papeis.map((p) => comMaiuscula(p.papel)).filter((n) => new RegExp('(?<![\\p{L}\\p{N}])' + escapa(n) + '(?![\\p{L}\\p{N}])', 'u').test(visual))].filter((n): n is string => !!n && temNomeProprio2612({ nome: n })).map((nome) => ({ nome, nucleo: nome }))
  if (!nomes.length) return [...papeis]
  return papeis.filter((p) => { const k = p.papel.split(/\s+/).pop() ?? '', limpo = semPapelDeQuemTemNome2612(visual, k, nomes.filter((n) => n.nome.toLowerCase() !== p.papel.toLowerCase())); return limpo === visual || new RegExp('(?<![\\p{L}\\p{N}])' + escapa(k) + '(?![\\p{L}\\p{N}])', 'iu').test(limpo) })
}
