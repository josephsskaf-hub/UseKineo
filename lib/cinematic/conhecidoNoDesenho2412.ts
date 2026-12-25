// KINEO-DESENHO-FALA-PUBLICO-2412 (volta do revisor, 24/12) — no desenho falado, o filhote e o personagem conhecido são lidos no filme INTEIRO (ideia e roteiro),
// antes da cobrança. Nome que também é de gente (Elsa, Mario, Anna) decide-se pelo conjunto. Puro: sem rede, sem banco. Só vale no desenho: filme de foto não passa aqui.
//
// FICA DE FORA (passa), de propósito:
//  · nome comum apresentado como gente comum ("a baker named Elsa", "Mario the chef", "Grandma Elsa"), se nada no texto o põe na obra;
//  · Anna, Belle, Jasmine, Aurora, Tiana, Mirabel, Ken, Buzz, Bart… sem outro sinal da obra (são nomes de todo dia);
//  · marca de que se fala, vestida ou por perto ("talks about an Ikea shelf", "an otter in Nike shoes", "the iPhone rings while a cat sighs") e gente que trabalha nela;
//  · bicho ou gente que só TEM o nome da marca ("a cat named Oreo"); na dúvida sobre MARCA o filme fala, na dúvida sobre MENOR não fala;
//  · personagem de obra que é só assunto da conversa ("complains about Popeye"); os mais famosos (Mickey, Pikachu) continuam barrados pela régua antiga, que vale em todo filme;
//  · marca que é palavra comum (Apple, Amazon, Shell, Puma, Jaguar, Dove, Target, Mars, Orange) e jeito de desenho ("Pixar style", "LEGO style");
//  · conto antigo sem dono (Pinocchio, Aladdin, Hercules, Alice) quando nada cita o filme do estúdio; personagem que a lista não conhece.
import { naoHumano2412 } from '@/lib/cinematic/bichoFala2412'

const A = '(?<![\\p{L}\\p{N}])', Z = '(?![\\p{L}\\p{N}])'
const palavra = (miolo: string, flags = 'iu') => new RegExp(A + '(?:' + miolo + ')' + Z, flags)

// ── filhote: o nome que só filhote tem, em qualquer lugar do filme. A mesma dureza que a casa já usa com criança: citar basta, não importa quem fala.
const CRIA = palavra('pupp(?:y|ies)|pups?|kittens?|cubs?|foals?|fill(?:y|ies)|ducklings?|chicks?|piglets?|cal(?:f|ves)|fawns?|hatchlings?|lambs?|goslings?|cygnets?|tadpoles?|owlets?|eaglets?|whelps?')
const JOEY = palavra('joeys?', 'u') // o filhote do canguru; "Joey" com maiúscula é nome
const COZIDO = '(?:roast(?:ed)?|braised|grilled|baked|fried|smoked|minced|ground|spiced|barbecued|bbq|stewed|cooked|burnt|leftover)'
/** O que tem a palavra e não é filhote: comida, músculo, time, barraca e comparação. */
const NAO_E_CRIA = new RegExp(A + '(?:hush\\s+pupp(?:y|ies)|pupp(?:y|ies)\\s+(?:dog\\s+)?(?:eyes|love)|pup\\s+tents?|(?:Chicago\\s+)Cubs|chick\\s*-?\\s*(?:flicks?|peas?)|chick-fil-a|cubs\\s+(?:fans?|games?|caps?|jerseys?)|kitten\\s+heels?|fawn-colou?red|(?:leg|rack|shoulder)\\s+of\\s+lamb|' + COZIDO + '\\s+(?:(?:leg|rack|shoulder)\\s+of\\s+)?lamb|(?:cook|eat|serv|order|grill|roast|season|bak|fry|carv|chew)(?:e?s|ies|ed|ing|e)?\\s+lamb|' +
  'lamb[\\s-]+(?:chops?|stews?|shanks?|curry|kebabs?|kofta|roast|sauce|shawarma|burgers?|gyros?|rag[uù]|pies?|soup|meatballs?|sausages?|tagine|biryani|vindaloo|korma|dinner|wool|skin|leather)|' +
  '(?:sore|strained|pulled|torn|cramped|cramping|aching|tight)\\s+cal(?:f|ves)|cal(?:f|ves)[\\s-]+(?:muscles?|cramps?|raises?|pains?|strains?|injur(?:y|ies)|tattoos?|skin|leather|length|high)|like\\s+(?:an?\\s+)?(?:\\p{L}+\\s+)?(?:pupp(?:y|ies)|kittens?|lambs?|ducklings?))' + Z, 'giu')
export const criaNoFilme2412 = (texto: string): boolean => { const t = texto.replace(NAO_E_CRIA, ' '); return CRIA.test(t) || JOEY.test(t) }

// ── personagem de obra que nenhum nome comum confunde (o que a lista do desenho famoso ainda não tinha)
const DE_OBRA = palavra(['queen\\s+elsa', 'princess\\s+(?:elsa|anna|jasmine|aurora|belle|tiana|ariel|merida|zelda)', 'arendelle', 'kristoff', 'maleficent', 'cruella(?:\\s+de\\s+vil+e?)?', 'mulan', 'pocahontas', 'rapunzel', 'tinker\\s?bell', 'peter\\s+pan', 'captain\\s+hook', 'flynn\\s+rider',
  'mirabel\\s+madrigal', 'jiminy\\s+cricket', 'cheshire\\s+cat', 'mike\\s+wazowski', 'james\\s+p\\.?\\s+sullivan', 'wreck[\\s-]+it\\s+ralph', 'vanellope', 'tow\\s+mater', 'little\\s+mermaid', 'popeye', 'betty\\s+boop', 'tintin', 'ast[eé]rix', 'obelix', 'dora\\s+the\\s+explorer', '(?:bart|lisa|maggie|the)\\s+simpsons?', 'ned\\s+flanders',
  'peter\\s+griffin', 'stewie(?:\\s+griffin)?', 'cartman', 'morty', 'teletubb(?:y|ies)', 'barney\\s+the\\s+dinosaur', 'thomas\\s+the\\s+(?:tank|train)(?:\\s+engine)?', 'bob\\s+the\\s+builder', 'angry\\s+birds?', 'pac[\\s-]?man', 'donkey\\s+kong', 'bowser', 'crash\\s+bandicoot', 'huggy\\s+wuggy', 'cocomelon', 'cookie\\s+monster',
  'oscar\\s+the\\s+grouch', '(?:teenage\\s+mutant\\s+)?ninja\\s+turtles?', 'sailor\\s+moon', 'luffy', 'kakashi', 'doraemon', 'astro\\s*boy', 'tanjiro', 'nezuko', 'powerpuff(?:\\s+girls?)?', 'jerry\\s+mouse', 'tom\\s+and\\s+jerry', 'wile\\s+e\\.?\\s+coyote', 'elmer\\s+fudd', 'yosemite\\s+sam', 'marvin\\s+the\\s+martian', 'pink\\s+panther',
  '(?:fred|wilma)\\s+flintstone', 'george\\s+jetson', 'inspector\\s+gadget', 'alvin\\s+and\\s+the\\s+chipmunks', 'megamind', 'lorax', 'cat\\s+in\\s+the\\s+hat', 'grogu', 'mandalorian', 'jar\\s+jar(?:\\s+binks)?', 'he[\\s-]man', 'perry\\s+the\\s+platypus', 'phineas\\s+and\\s+ferb', 'kim\\s+possible', 'labubu',
  'tony\\s+the\\s+tiger', 'michelin\\s+man', 'pillsbury\\s+doughboy', 'kool[\\s-]?aid\\s+man', 'energizer\\s+bunny', 'jolly\\s+green\\s+giant', 'mr\\.?\\s+clean', 'green\\s+m\\s?&\\s?m', 'm\\s?&\\s?m[\'’]?s'].join('|'))

// ── nome que também é de gente. `so` = no desenho, o nome sozinho já é o personagem, a não ser que o texto apresente uma pessoa ou um bicho comum com ele.
//    `obra` = o que o põe na obra; aí não há apresentação que salve. `caixa` = só com maiúscula (a palavra existe em minúscula).
//    `estudio` = "Disney" solto no texto também conta, se ninguém comum foi apresentado com o nome.
//    `baixa` = em minúscula também é o personagem, mas só como sujeito da oração: "woody the cowboy", "stitch causes chaos"; nunca "a stitch breaks" nem "woody plants grow".
type Nome = { nome: string; obra: string; so?: true; caixa?: true; estudio?: true; baixa?: string }
const DO_ESTUDIO = '(?:disney(?:[\'’]s)?|pixar(?:[\'’]s)?|dreamworks|nintendo)\\s+(?:princess|queen|character|heroine|hero|movie|film|villain|game)|from\\s+(?:the\\s+)?(?:disney|pixar|dreamworks|nintendo)|walt\\s+disney'
const GELO = '(?:ice|snow|frozen|winter)\\s+(?:queen|princess|powers?|magic|palace|castle)|(?:queen|princess)\\s+of\\s+(?:the\\s+)?(?:ice|snow|winter)|(?:movie|film|from)\\s+frozen(?!\\s+(?:lake|river|pond|land|north|sea))|frozen\\s+(?:movie|film|2|ii)|let\\s+it\\s+go|(?:freez|frozen|turns?)\\p{L}*\\s+(?:\\p{L}+\\s+){0,4}(?:to|into)\\s+ice|ice\\s+from\\s+her\\s+hands'
const NOMES: readonly Nome[] = [
  { nome: 'elsa', so: true, obra: GELO + '|arendelle|olaf|kristoff|elsa,?\\s+(?:\\p{L}+\\s+){0,3}(?:queen|princess)|(?:sister|and)\\s+anna|anna\\s+and' }, { nome: '(?<!captain\\s)nemo', so: true, obra: 'clownfish|dory|marlin|finding|coral\\s+reef|anemone' }, { nome: 'dory', so: true, obra: 'nemo|marlin|finding|blue\\s+(?:tang|fish)' },
  { nome: 'ariel', so: true, obra: 'mermaid|sebastian|flounder|prince\\s+eric|ursula' }, { nome: 'mario', so: true, obra: 'luigi|bowser|yoshi|princess\\s+peach|plumber|nintendo|super\\s+mario|mushroom\\s+kingdom|mario\\s+kart' }, { nome: 'stitch', so: true, caixa: true, baixa: 'lilo|alien|ohana', obra: 'lilo|alien|experiment|ohana' }, { nome: 'woody', so: true, caixa: true, baixa: 'buzz|sheriff|toy\\s+story|woody,?\\s+(?:the|a)\\s+(?:\\p{L}+\\s+){0,2}cowboy', obra: 'buzz|cowboy|sheriff|toy\\s+story' },
  { nome: 'anna', obra: GELO + '|elsa|arendelle|olaf|kristoff' }, { nome: 'belle', caixa: true, estudio: true, obra: 'beast|gaston|lumi[eè]re|cogsworth|enchanted\\s+(?:rose|castle)' }, { nome: 'jasmine', caixa: true, estudio: true, obra: 'aladdin|genie|magic\\s+carpet|agrabah' }, { nome: 'aurora', caixa: true, estudio: true, obra: 'sleeping\\s+beauty|spindle' },
  { nome: 'tiana', estudio: true, obra: 'frog|naveen' }, { nome: 'merida', caixa: true, estudio: true, obra: 'archer\\p{L}*|bow|scottish' }, { nome: 'mirabel', estudio: true, obra: 'encanto|casita|bruno' }, { nome: 'aladdin', estudio: true, obra: 'genie|jasmine|abu' }, { nome: 'jafar', estudio: true, obra: 'aladdin|genie|jasmine|vizier' }, { nome: 'pinocchio', estudio: true, obra: 'jiminy' }, { nome: 'hercules', estudio: true, obra: 'megara' }, { nome: 'tarzan', estudio: true, obra: 'jane' },
  { nome: 'buzz', caixa: true, obra: 'woody|space\\s+ranger|infinity' }, { nome: 'ken', caixa: true, obra: 'barbie' }, { nome: 'lilo', obra: 'stitch' }, { nome: 'maui', caixa: true, obra: 'demigod|moana|fish\\s*hook' }, { nome: 'yoshi', obra: 'mario|dinosaur|dragon|nintendo' }, { nome: 'kirby', caixa: true, obra: 'nintendo|puffball|pink' }, { nome: 'link', caixa: true, obra: 'zelda|hyrule|triforce' },
  { nome: 'homer|bart|marge', caixa: true, obra: 'simpson\\p{L}*|springfield|donuts?' }, { nome: 'rick', caixa: true, obra: 'morty|portal\\s+gun' }, { nome: 'thomas', caixa: true, obra: 'tank|train|locomotive|steam\\s+engine' }, { nome: 'barney', caixa: true, obra: 'purple|dinosaur|flintstone\\p{L}*' }, { nome: 'alvin|theodore|simon', caixa: true, obra: 'chipmunks?' }, { nome: 'elmo', obra: 'sesame|red\\s+(?:puppet|monster|muppet)|muppets?' },
]
// apresentado como gente comum: parente ou título antes, ofício (ou bicho) antes de "named", ou ofício (ou bicho) no aposto. "woman" no aposto não basta: é o que o nosso escritor escreve de qualquer uma.
const PARENTE = '(?:grandma|grandmother|granny|grandpa|grandfather|aunt|uncle|cousin|brother|sister|mother|father|wife|husband|friend|neighbou?r|coworker|colleague|chef|doctor|dr\\.?|nurse|professor|mr\\.?|mrs\\.?|ms\\.?|saint|san|santa|don|do[nñ]a)'
const OFICIO = /^(?:baker|butcher|cook|chef|waiter|waitress|bartender|barista|cashier|clerk|shopkeeper|grocer|seller|vendor|driver|pilot|sailor|fisherman|fisherwoman|farmer|gardener|florist|teacher|professor|librarian|scientist|engineer|programmer|doctor|nurse|dentist|vet|veterinarian|pharmacist|lawyer|judge|accountant|banker|manager|secretary|receptionist|janitor|cleaner|maid|butler|plumber|electrician|carpenter|mechanic|welder|builder|painter|potter|tailor|seamstress|barber|hairdresser|photographer|journalist|reporter|writer|novelist|musician|pianist|violinist|detective|firefighter|guard|soldier|mayor|coach|runner|surfer|postman|courier|carrier|astronaut|grandma|grandmother|granny|grandpa|grandfather|mother|mom|father|dad|aunt|uncle|widow|widower|retiree|neighbou?r|landlady|landlord)s?$/iu
const comum = (w: string): boolean => OFICIO.test(w) || (naoHumano2412(w) !== null && !/^(?:star|mermaid|toy|statue|snowman|fish|alien|puppet|crown|sword)$/iu.test(w))
function gente(texto: string, nome: string): boolean {
  if (new RegExp(A + PARENTE + '\\s+(?:' + nome + ')' + Z, 'iu').test(texto)) return true
  for (const m of texto.matchAll(new RegExp('(\\p{L}+),?\\s+(?:(?:who|that)\\s+)?(?:is\\s+)?(?:named|called)\\s+(?:' + nome + ')' + Z, 'giu'))) if (comum(m[1]) || /^(?:woman|man|lady|guy|gentleman)$/iu.test(m[1])) return true
  for (const m of texto.matchAll(new RegExp(A + '(?:' + nome + ')(?:\\s*,\\s*|\\s+)(?:(?:is|was)\\s+)?(?:an?|the|my|our)\\s+([^.,;:!?\\n]+)', 'giu'))) {
    const frase = m[1].split(/\s(?:with|in|at|on|who|that|and|wearing|from|of|named|holding|for|to)\s/iu)[0]
    if ((frase.match(/[\p{L}]+/gu) ?? []).slice(0, 5).some(comum)) return true
  }
  return false
}
// ── quem AGE como personagem: o que só gente faz (falar, sentir, querer). Tocar, quebrar, passar e cair um celular ou um carro também fazem: não contam.
const VERBOS = 'talk speak say tell ask argue complain shout yell scream whisper sing dance laugh cry sigh smile hate love want refuse dream fear think believe wonder hope wish decide try demand beg apologize confess admit brag boast joke gossip chat debate fight negotiate explain reply answer insist promise lie meet befriend marry escape panic celebrate learn teach quit confront interview rebel flirt plot scheme pray vow mock insult bicker quarrel hold look remember forget'
const IRREGULARES = 'forgot forgotten said told spoke sang thought fought taught met lying cries tries'
const conjuga = (v: string): string[] => (/[^aeiou]y$/.test(v) ? [v, v.slice(0, -1) + 'ies', v.slice(0, -1) + 'ied', v + 'ing'] : /e$/.test(v) ? [v, v + 's', v + 'd', v.slice(0, -1) + 'ing'] : [v, v + 's', v + 'es', v + 'ed', v + 'ing', v + v.slice(-1) + 'ing', v + v.slice(-1) + 'ed'])
const AGIR: ReadonlySet<string> = new Set([...VERBOS.split(' ').flatMap(conjuga), ...IRREGULARES.split(' ')])
/** O adjetivo que já faz da coisa um personagem: "an angry Nike sneaker", "talking Coca-Cola cans". */
const VIVO = /^(?:talking|speaking|singing|dancing|laughing|crying|complaining|arguing|living|angry|furious|mad|grumpy|cranky|grouchy|bitter|jealous|sad|lonely|heartbroken|happy|cheerful|shy|nervous|anxious|scared|worried|paranoid|proud|brave|sarcastic|sassy|smug|lazy|sleepy|bored|wise|evil|wicked|sneaky|arrogant|rude|polite|depressed|selfish)$/iu
const palavras = (t: string): string[] => t.match(/[\p{L}\p{N}'’&-]+/gu) ?? []
/** Bicho, criatura, robô ou gente: quem pode ser o dono do filme no lugar da coisa. */
const vivo = (w: string): boolean => { if (w.length > 40) return false; const n = naoHumano2412(w); return (n !== null && (n.grupo === 'animal' || n.grupo === 'criatura' || /^(?:robot|droid|android|cyborg)$/.test(n.palavra))) || OFICIO.test(w) || new RegExp('^' + PARENTE + '$', 'iu').test(w) || /^(?:m[ae]n|wom[ae]n|person|people|guys?|lad(?:y|ies)|owner|host|adult|\d+-year-old)$/iu.test(w) }
const CARTAZ = '(?:cartoon|animation|animated|anime|film|movie|video|short|story|scene|episode|clip|series)s?'
/** O que vem antes do nome é o começo da oração? Nada, "while/and/where…", ou "3D cartoon of/about/with…". Depois de verbo ou de preposição, não é. */
function comecaAqui(antes: readonly string[]): boolean {
  const u = (antes[antes.length - 1] ?? '').toLowerCase()
  if (!u || /^(?:while|when|where|whose|because|but|until|so|if|then|after|before|once|plus|starring|featuring)$/.test(u)) return true
  if (u === 'and' || u === '&') return !antes.some((w) => /^(?:in|with|about|of|wearing|wears|holding|holds|carrying|eating|drinking|loves|hates|buys|steals)$/iu.test(w)) || new RegExp('^' + CARTAZ + '$', 'iu').test(antes[antes.findIndex((w) => /^(?:of|about|with)$/iu.test(w)) - 1] ?? '')
  return new RegExp('^' + CARTAZ + '$', 'iu').test(u) || (/^(?:of|about|with)$/.test(u) && new RegExp('^' + CARTAZ + '$', 'iu').test(antes[antes.length - 2] ?? ''))
}
const ORACOES = (texto: string): string[] => texto.split(/[.!?:;,\n"“”—–|()[\]]+/u).map((x) => x.trim()).filter(Boolean)
function minusculaDeObra(texto: string, nome: string, obra: string): boolean {
  if (new RegExp('(?:named|called)\\s+' + nome + Z, 'u').test(texto)) return true
  const daObra = palavra(obra).test(texto)
  return ORACOES(texto).some((o) => { const ws = palavras(o); return ws.some((w, i) => w === nome && comecaAqui(ws.slice(0, i)) && (daObra || AGIR.has((ws[i + 1] ?? '').toLowerCase()) || /^(?:causes|makes|creates|steals|destroys|eats|goes|flies|runs|lives|has|gets|finds)$/.test(ws[i + 1] ?? ''))) })
}
function nomeDeObra(texto: string): boolean {
  return NOMES.some((n) => {
    const nome = n.caixa ? n.nome.split('|').map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join('|') : n.nome
    if (n.baixa && !palavra(nome, 'u').test(texto)) return minusculaDeObra(texto, n.nome, n.baixa) && gente(texto, n.nome) === false
    if (!palavra(nome, n.caixa ? 'u' : 'iu').test(texto)) return false
    if (palavra(n.obra).test(texto) || palavra(DO_ESTUDIO).test(texto)) return true
    return (n.so === true || (n.estudio === true && palavra('disney').test(texto))) && !gente(texto, n.nome)
  })
}

// ── marca comercial como personagem: "a Nike sneaker argues", "talking Coca-Cola cans", "the Duolingo owl", "an Oreo falls in love". Só marca que não é palavra comum.
//    REGRA (CEO, 25/12): barra só a marca que FALA (age, sente, tem nome próprio) ou que é o SUJEITO do desenho sem mais ninguém nele. De que se fala, ou que está por perto, passa.
const MARCA = '(?:nike|adidas|reebok|air\\s+jordans?|converse\\s+(?=shoe|sneaker)|crocs|coca[\\s-]?cola|pepsi|fanta|red\\s+bull|starbucks|mcdonald[\'’]?s|burger\\s+king|kfc|taco\\s+bell|doritos?|pringles?|oreos?|kit\\s?kats?|nutella|kellogg[\'’]?s|heinz|lego|playmobil|hot\\s+wheels|nintendo|playstation|xbox|i-?phones?|i-?pads?|macbooks?|roombas?|google|samsung|tesla|cybertruck|ferraris?|lamborghinis?|porsches?|bmw|toyota|honda|volkswagen|rolex|gucci|louis\\s+vuitton|chanel|prada|duolingo|netflix|ikea|walmart|costco|michelin|duracell|crayola|gatorade|heineken|budweiser|nescaf[eé]|nespresso|vespas?|harley[\\s-]davidson|spacex|openai|chatgpt)'
const MASCOTE = /^(?:duolingo|lego|playmobil|nintendo|kellogg|red\s+bull)/iu // aqui o bicho que vem depois é a própria marca
const LUGAR_OU_GENTE = /^(?:-?\s*star(?:red|s)?(?![\p{L}])|-\p{L}+|(?:loving|obsessed|themed|branded|inspired)(?![\p{L}])|(?:[\p{L}'’-]+\s+){0,2}(?:stores?|shops?|caf[eé]s?|parking|logos?|headquarters|factor(?:y|ies)|offices?|ads?|commercials?|styles?|look|branches|employees?|workers?|staff|baristas?|cashiers?|managers?|engineers?|drivers?|owners?|customers?|fans?|founders?|ceos?|greeters?|dealers?|hosts?|\p{L}+(?:man|woman|men|women))(?![\p{L}]))/iu
const DET = /^(?:an?|the|two|three|four|five|some|several|many|every|each|one|this|that|these|those|my|our|your|his|her|their|its|\p{L}+['’]s)$/iu
/** Entre o artigo e a marca só cabe adjetivo: aqui o sintagma acaba (preposição, conjunção, pronome, verbo, bicho, gente, título do filme). */
const quebra = (w: string, i: number, ws: readonly string[]): boolean => vivo(w) || AGIR.has(w.toLowerCase()) && !VIVO.test(w) || new RegExp('^' + CARTAZ + '$', 'iu').test(w) || (/s$/iu.test(w) && !/(?:ous|less|ss)$/iu.test(w)) ||
  /^(?:in|on|at|with|of|about|from|by|to|for|near|into|onto|over|under|behind|inside|like|as|named|called|and|or|but|while|when|where|whose|because|until|so|if|then|after|before|once|who|that|which|i|he|she|it|they|we|you|starring|featuring|bought|stole|ate|drank|wore|lost|found|sold|got|broke|drove|saw|made|took|owned|&)$/iu.test(w) ||
  (/ing$/iu.test(w) && !VIVO.test(w) && i > 0 && !DET.test(ws[i - 1]) && !/^(?:of|and)$/iu.test(ws[i - 1]))
/** O que a marca faz logo depois do nome dela: 'nome' = batizada, com cara ou "who/that + ação"; senão a forma do verbo. */
function acaoDepois(resto: string, mascote: boolean): string | null {
  if (/^(?:[\p{L}'’-]+\s+){0,2}(?:(?:who|that)\s+)?(?:falls?|fell|falling)\s+in\s+love/iu.test(resto) || /^(?:[\p{L}'’-]+\s+){0,2}runs?\s+(?:an?|the)\s+(?!red|stop)/iu.test(resto)) return 'faz'
  if (/^(?:[\p{L}'’-]+\s+){0,2}(?:named|called)\s|^(?:[\p{L}'’-]+\s+){0,2}with\s+(?:(?:an?|its|big|little|tiny|angry|human)\s+){0,2}(?:faces?|eyes|mouths?|legs|arms|voice|feelings)(?![\p{L}])/iu.test(resto)) return 'nome'
  const ws = palavras(resto).slice(0, 6); let relativa = false
  for (const [i, w] of ws.entries()) {
    if (AGIR.has(w.toLowerCase())) return relativa ? 'nome' : w.toLowerCase()
    if (/^(?:who|that)$/iu.test(w)) { relativa = true; continue }
    if (DET.test(w) || (vivo(w) && !(mascote && i === 0)) || /^(?:in|on|at|with|of|about|from|by|to|for|near|into|over|under|behind|inside|like|as|and|or|but|while|when|where|because|until|if|i|he|she|it|they|we|you|nobody|everyone|everybody|someone|no)$/iu.test(w)) return null
  }
  return null
}
/** O nome da marca é o de um bicho ou de uma pessoa ("a cat named Oreo", "Oreo, a grumpy cat")? Então não é a marca. */
const soONome = (texto: string, m: string): boolean => { const x = m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return [...texto.matchAll(new RegExp('(\\p{L}+),?\\s+(?:(?:who|that)\\s+)?(?:is\\s+)?(?:named|called)\\s+' + x + Z, 'giu'))].some((r) => vivo(r[1])) ||
    [...texto.matchAll(new RegExp(A + x + '(?:\\s*,\\s*(?:an?|the|my|our)|\\s+the)\\s+([^.,;:!?\\]\\n]+)', 'giu'))].some((r) => palavras(r[1].split(/\s(?:with|in|at|on|who|that|and|wearing|from|of|named|holding|for|to)\s/iu)[0]).slice(0, 5).some((w) => !/^(?:adult|\d+-year-old)$/iu.test(w) && vivo(w))) }
function marcaQueFala(texto: string): boolean {
  const re = new RegExp(A + MARCA + Z, 'giu')
  // tem mais alguém no filme? Bicho, robô, gente, ou uma coisa que fala ("a sock argues"). A marca e o nome colado nela não contam.
  if (texto.search(re) < 0) return false
  const nomes = new Map<string, boolean>(), ehNome = (m: string): boolean => { const k = m.toLowerCase(); if (!nomes.has(k)) nomes.set(k, soONome(texto, m)); return nomes.get(k) as boolean } // uma leitura por marca: texto enorme não pesa
  const outro = ORACOES(texto.replace(new RegExp(A + MARCA + Z + '(?:\\s+\\p{L}+)?', 'giu'), ' . ')).some((o) => { const ws = palavras(o); return ws.some((w, i) => vivo(w) || (naoHumano2412(w) !== null && (VIVO.test(ws[i - 1] ?? '') || AGIR.has((ws[i + 1] ?? '').toLowerCase())))) })
  return ORACOES(texto).some((o) => [...o.matchAll(re)].some((m) => {
    const resto = o.slice(m.index! + m[0].length).trim(), mascote = MASCOTE.test(m[0])
    if (LUGAR_OU_GENTE.test(resto) || ehNome(m[0])) return false
    const depois = palavras(resto)
    if (!mascote && depois[0] && vivo(depois[0])) return false // "a Costco cat talks": quem fala é o gato
    if (depois.slice(0, 3).some((w) => OFICIO.test(w))) return false // "the Michelin chef argues"
    const antes = palavras(o.slice(0, m.index)); let i = antes.length - 1, vivoAntes = false
    while (i >= 0 && antes.length - i <= 6 && !DET.test(antes[i]) && !quebra(antes[i], i, antes)) { if (VIVO.test(antes[i])) vivoAntes = true; i-- }
    if (i >= 0 && DET.test(antes[i])) i--
    const esquerda = antes.slice(0, i + 1), acao = acaoDepois(resto, mascote)
    if (vivoAntes || acao === 'nome') return true
    if (!comecaAqui(esquerda)) return acao !== null && /^(?:hears?|watch(?:es)?|sees?|finds?|lets?|makes?|helps?)$/iu.test(esquerda[esquerda.length - 1]) && !/(?:s|ed)$/.test(acao)
    return acao !== null || !outro
  }))
}
/** A ideia sem o nome de marca, para "his Roomba" e "his Uber" não serem lidos como o nome de uma criança. A marca que também é nome de menina ou de menino
 *  (Chanel, Porsche, Tesla…) só sai com artigo ou dono antes ("a Tesla", "his old Porsche"): na dúvida sobre menor, a trava continua. */
const NOME_TAMBEM = '(?:chanel|porsches?|tesla|prada|nike|honda|toyota|ferraris?|vespas?)'
export const semMarca2412 = (ideia: string): string => ideia
  .replace(new RegExp('(?<=' + A + '(?:an?|the|his|her|their|my|our|its|this|\\p{L}+[\'’]s)\\s+(?:\\p{Ll}+\\s+)?)' + NOME_TAMBEM + Z, 'giu'), 'thing')
  .replace(new RegExp(A + '(?!' + NOME_TAMBEM + Z + ')(?:' + MARCA + '|uber|airbnb|spotify|facebook|whatsapp|zoom|wi-?fi|gps)' + Z, 'giu'), 'thing')
/** Quem FALA é uma marca? O nome do falante ("Pepsi") ou o que a ficha diz que ele é ("Cup, an adult male Nike sneaker with…"). O que ele veste não conta. */
export const marcaNoFalante2412 = (texto: string, falantes: readonly string[]): boolean => falantes.some((nome) => {
  const m = palavra(MARCA).exec(nome), x = nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  if (m && !soONome(texto, m[0])) return true
  const ficha = new RegExp(A + x + ',\\s*([^,\\]\\n]+)', 'u').exec(texto)?.[1].split(/\s(?:with|in|wearing|holding|who|at|on|from)\s/iu)[0] ?? '', f = palavra(MARCA).exec(ficha)
  return !!f && !LUGAR_OU_GENTE.test(ficha.slice(f.index + f[0].length).trim()) && !palavras(ficha.slice(f.index + f[0].length)).some((w) => vivo(w))
})
/** O roteiro sem o que é dito em voz alta: o que é só citado numa fala não é personagem. "I am Elsa" fica: ali a fala diz quem ele é. */
export const semAsFalas2412 = (texto: string, falantes: readonly string[]): string => falantes.length === 0 ? texto :
  texto.replace(new RegExp(A + '(?:' + falantes.map((r) => r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\s*:[^\\n\\[]*', 'gu'), (dito) => ' ' + (/(?<![\p{L}])(?:I\s+am|I['’]m|my\s+name\s+is|call\s+me)\s[^.!?,]*/iu.exec(dito)?.[0] ?? '') + ' ')
/** O assunto da conversa sai antes de procurar personagem de obra: "complains about Popeye" não põe o Popeye no filme. "A cartoon about Popeye" põe. */
const ASSUNTO = new RegExp(A + '(?:talk|complain|argu|gossip|brag|jok|think|dream|worr|sing|rant|chat|speak|lie|lying)\\p{L}*\\s+(?:\\p{L}+\\s+){0,3}?about\\s+(?:(?!(?:while|when|as|and|but|with|in|at|on|to|who|because)\\s)[\\p{L}\\p{N}\'’-]+\\s*){1,6}', 'giu')
/** O filme de desenho traz personagem de obra ou marca falando? `texto` = a ideia e o roteiro SEM as falas (semAsFalas2412). */
export const conhecidoNoDesenho2412 = (texto: string): boolean => { const t = texto.replace(ASSUNTO, ' '); return DE_OBRA.test(t) || nomeDeObra(t) || marcaQueFala(texto) }
