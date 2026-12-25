// KINEO-DESENHO-FALA-PUBLICO-2412 (volta do revisor, 24/12) — no desenho falado, o filhote e o personagem conhecido são lidos no filme INTEIRO (ideia e roteiro),
// antes da cobrança. Nome que também é de gente (Elsa, Mario, Anna) decide-se pelo conjunto. Puro: sem rede, sem banco. Só vale no desenho: filme de foto não passa aqui.
//
// FICA DE FORA (passa), de propósito:
//  · nome comum apresentado como gente comum ("a baker named Elsa", "Mario the chef", "Grandma Elsa"), se nada no texto o põe na obra;
//  · Anna, Belle, Jasmine, Aurora, Tiana, Mirabel, Ken, Buzz, Bart… sem outro sinal da obra (são nomes de todo dia);
//  · marca só citada ou vestida ("an otter in Nike shoes", "a fox drinks a Pepsi", "at the Starbucks store") e gente que trabalha nela ("a Starbucks barista");
//  · marca que é palavra comum (Apple, Amazon, Shell, Puma, Jaguar, Dove, Target, Mars, Orange) e jeito de desenho ("Pixar style", "LEGO style");
//  · conto antigo sem dono (Pinocchio, Aladdin, Hercules, Alice) quando nada cita o filme do estúdio; personagem que a lista não conhece.
import { naoHumano2412 } from '@/lib/cinematic/bichoFala2412'

const A = '(?<![\\p{L}\\p{N}])', Z = '(?![\\p{L}\\p{N}])'
const palavra = (miolo: string, flags = 'iu') => new RegExp(A + '(?:' + miolo + ')' + Z, flags)

// ── filhote: o nome que só filhote tem, em qualquer lugar do filme. A mesma dureza que a casa já usa com criança: citar basta, não importa quem fala.
const CRIA = palavra('pupp(?:y|ies)|pups?|kittens?|cubs?|foals?|fill(?:y|ies)|ducklings?|chicks?|piglets?|cal(?:f|ves)|fawns?|hatchlings?|lambs?|goslings?|cygnets?|tadpoles?|owlets?|eaglets?|whelps?')
const JOEY = palavra('joeys?', 'u') // o filhote do canguru; "Joey" com maiúscula é nome
/** O que tem a palavra e não é filhote: comida, músculo, time, barraca e comparação. */
const NAO_E_CRIA = new RegExp(A + '(?:hush\\s+pupp(?:y|ies)|pupp(?:y|ies)\\s+(?:dog\\s+)?(?:eyes|love)|pup\\s+tents?|(?:Chicago\\s+)Cubs|chick\\s*-?\\s*(?:flicks?|peas?)|(?:leg|rack|shoulder)\\s+of\\s+lamb|lamb\\s+(?:chops?|stews?|shanks?|curry|kebabs?|roast|sauce|shawarma)|cal(?:f|ves)\\s+(?:muscles?|cramps?|raises?|pain)|like\\s+(?:an?\\s+)?(?:\\p{L}+\\s+)?(?:pupp(?:y|ies)|kittens?|lambs?|ducklings?))' + Z, 'giu')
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
type Nome = { nome: string; obra: string; so?: true; caixa?: true; estudio?: true }
const DO_ESTUDIO = '(?:disney(?:[\'’]s)?|pixar(?:[\'’]s)?|dreamworks|nintendo)\\s+(?:princess|queen|character|heroine|hero|movie|film|villain|game)|from\\s+(?:the\\s+)?(?:disney|pixar|dreamworks|nintendo)|walt\\s+disney'
const GELO = '(?:ice|snow|frozen|winter)\\s+(?:queen|princess|powers?|magic|palace|castle)|(?:queen|princess)\\s+of\\s+(?:the\\s+)?(?:ice|snow|winter)|(?:movie|film|from)\\s+frozen(?!\\s+(?:lake|river|pond|land|north|sea))|frozen\\s+(?:movie|film|2|ii)|let\\s+it\\s+go|(?:freez|frozen|turns?)\\p{L}*\\s+(?:\\p{L}+\\s+){0,4}(?:to|into)\\s+ice|ice\\s+from\\s+her\\s+hands'
const NOMES: readonly Nome[] = [
  { nome: 'elsa', so: true, obra: GELO + '|arendelle|olaf|kristoff|elsa,?\\s+(?:\\p{L}+\\s+){0,3}(?:queen|princess)|(?:sister|and)\\s+anna|anna\\s+and' }, { nome: '(?<!captain\\s)nemo', so: true, obra: 'clownfish|dory|marlin|finding|coral\\s+reef|anemone' }, { nome: 'dory', so: true, obra: 'nemo|marlin|finding|blue\\s+(?:tang|fish)' },
  { nome: 'ariel', so: true, obra: 'mermaid|sebastian|flounder|prince\\s+eric|ursula' }, { nome: 'mario', so: true, obra: 'luigi|bowser|yoshi|princess\\s+peach|plumber|nintendo|super\\s+mario|mushroom\\s+kingdom|mario\\s+kart' }, { nome: 'stitch', so: true, caixa: true, obra: 'lilo|alien|experiment|ohana' }, { nome: 'woody', so: true, caixa: true, obra: 'buzz|cowboy|sheriff|toy\\s+story' },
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
function nomeDeObra(texto: string): boolean {
  return NOMES.some((n) => {
    const nome = n.caixa ? n.nome.split('|').map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join('|') : n.nome
    if (!palavra(nome, n.caixa ? 'u' : 'iu').test(texto)) return false
    if (palavra(n.obra).test(texto) || palavra(DO_ESTUDIO).test(texto)) return true
    return (n.so === true || (n.estudio === true && palavra('disney').test(texto))) && !gente(texto, n.nome)
  })
}

// ── marca comercial como personagem: "a Nike sneaker argues", "the Duolingo owl", "an Oreo falls in love". Só marca que não é palavra comum.
const MARCA = '(?:nike|adidas|reebok|air\\s+jordans?|converse\\s+(?=shoe|sneaker)|crocs|coca[\\s-]?cola|pepsi|fanta|red\\s+bull|starbucks|mcdonald[\'’]?s|burger\\s+king|kfc|taco\\s+bell|doritos?|pringles?|oreos?|kit\\s?kats?|nutella|kellogg[\'’]?s|heinz|lego|playmobil|hot\\s+wheels|nintendo|playstation|xbox|i-?phones?|i-?pads?|macbooks?|roombas?|google|samsung|tesla|cybertruck|ferraris?|lamborghinis?|porsches?|bmw|toyota|honda|volkswagen|rolex|gucci|louis\\s+vuitton|chanel|prada|duolingo|netflix|ikea|walmart|costco|michelin|duracell|crayola|gatorade|heineken|budweiser|nescaf[eé]|nespresso|vespas?|harley[\\s-]davidson|spacex|openai|chatgpt)'
// o lugar de quem age: no começo da oração ("two angry Nike sneakers argue"), depois do estilo ("3D cartoon of a…") ou de "named/as/about". No meio ("steals a Pepsi", "in Nike shoes") é só citada.
const DET = '(?:an?|the|two|three|my|this|one)', SINTAGMA = DET + '\\s+(?:(?!' + DET + '\\s|named\\s)[\\p{L}-]+\\s+){0,2}'
const AGE = new RegExp('(?:^|(?:^|\\s)(?:cartoon|animation|animated|anime|film|movie|video|short|story|scene|style|3d|of|about|starring|named|called|as)\\s+)(?:' + SINTAGMA + 'and\\s+)?(' + SINTAGMA + ')?$', 'iu')
const LUGAR_OU_GENTE = /^(?:[\p{L}'’-]+\s+)?(?:stores?|shops?|caf[eé]s?|parking|logos?|headquarters|factor(?:y|ies)|offices?|ads?|commercials?|styles?|look|branches|employees?|workers?|staff|baristas?|cashiers?|managers?|engineers?|drivers?|owners?|customers?|fans?|founders?|ceos?|\p{L}+(?:man|woman|men|women))(?![\p{L}])/iu
/** Entre o artigo e a marca só cabe adjetivo: com bicho, ofício, gente, preposição ou verbo no meio ("an otter in Nike", "the baker wears Nike"), a marca é só citada. */
const ehQuemAge = (m: RegExpExecArray | null): boolean => m !== null && !(m[1]?.match(/[\p{L}-]+/gu) ?? []).some((w) => comum(w) || /^(?:man|woman|person|guy|lady|people|in|with|on|at|from|by|to|for|near|wear\p{L}*|hold\p{L}*|buy\p{L}*|lov(?:es|ing)|steals?|drinks?|eats?)$/iu.test(w))
function marcaQueFala(texto: string): boolean {
  return texto.split(/[.!?:;,\n"“”—–|()[\]]+|\s(?=(?:while|when|where|who)\s)/iu).some((parte) => [...parte.trim().matchAll(new RegExp(A + MARCA + Z, 'giu'))].some((m) =>
    ehQuemAge(AGE.exec(parte.trim().slice(0, m.index))) && !LUGAR_OU_GENTE.test(parte.trim().slice(m.index! + m[0].length).trim())))
}
/** O filme de desenho traz personagem de obra ou marca falando? `semFalas` = o texto sem o que é dito em voz alta: a marca citada numa fala não é personagem. */
export const conhecidoNoDesenho2412 = (texto: string, semFalas: string = texto): boolean => DE_OBRA.test(texto) || nomeDeObra(texto) || marcaQueFala(semFalas)
