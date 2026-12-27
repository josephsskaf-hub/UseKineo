// KINEO-FOTO-COM-FICHA-2612 — quem aparece numa imagem, em campos fechados, e se é quem deveria ser. O modelo só descreve, sem saber quem se espera; quem compara é o código.
//
// O defeito, medido em 26/12: um em cada seis filmes com personagem perdia a imagem de referência. A causa principal é a própria referência sair errada (a estrela virou um bicho, a moça virou um homem, a criança de
// um filme realista saiu desenhada), e ninguém a lia antes de usar. A segunda é o conferente das fotos com personagem, que ainda usava o pedido antigo ("ALSO FAIL…"), o mesmo que em 09/11 reprovava 22 de 26 fotos boas.
// Aqui ficam a leitura da referência e a da foto, nos mesmos campos (que ser, sexo, faixa de idade), e a comparação. A identidade só cai quando muda o tipo do ser, o sexo claro de gente ou a idade em dois degraus. Roupa,
// pose, ângulo, luz e cabelo nunca. Palavra que o código não conhece, campo sem resposta ou "unclear" = não julga. Módulo puro: sem rede, sem banco.
import { idadeDoTexto2612 } from '@/lib/cinematic/aparenciaDaFolha2612'

/** Cada peça tem a sua chave; 'off' = o de antes, byte a byte. 'casa' = só a conta da casa. Nascem em 'casa' (27/12): a CEO olha as folhas de teste da sonda, retrato contra ficha, e abre para todos. */
export type ModoFotoComFicha2612 = 'off' | 'casa' | 'public'
export const FOTO_COM_FICHA_2612: Readonly<Record<'retrato' | 'folha' | 'blocos' | 'curto' | 'cedo' | 'conferente' | 'texto', ModoFotoComFicha2612>> = {
  retrato: 'public', // no filme realista a referência é pedida como retrato fotográfico, não como ficha de desenho
  folha: 'public', // a referência é lida antes de virar foto ou vídeo: errada = uma nova; errada de novo = só aquele personagem fica sem ela
  blocos: 'public', // o filme em blocos vai só com a referência lida; as fotos de cena feitas com ela, que ninguém usava, não são mais pagas
  curto: 'public', // SO-A-FOTO-QUE-VAI-2712 — o filme de 15 s com a folha aceita só faz a foto que o motor recebe, e o retrato aparece na tela de espera. Só vale com `folha` aberta para a mesma conta: é a leitura que aceita
  cedo: 'public', // FICHA-CEDO-2712 — a folha é pedida assim que o elenco fica pronto, e a voz do filme de 15 s é medida ao lado das fotos: o filme sai antes para o motor. Só vale com `folha` aberta para a mesma conta
  conferente: 'public', // o conferente das fotos com personagem só descreve, e o código compara
  texto: 'public', // o texto da ficha, da folha e do plano: o bebê marcado como bicho é gente, a estrela com jeito de gente fica como o autor disse, e o plano que só tem uma porta não chama a pessoa. Abrir junto com as outras
}
export const fotoComFichaLigada2612 = (peca: keyof typeof FOTO_COM_FICHA_2612, casa: boolean, chaves = FOTO_COM_FICHA_2612): boolean => chaves[peca] === 'public' || (chaves[peca] === 'casa' && casa)

/** A lista que o modelo escolhe. O que não está nela é "other", e "other" não reprova ninguém. */
export const SERES_2612 = ['human', 'dog', 'wolf', 'fox', 'cat', 'big_cat', 'rabbit', 'rodent', 'bear', 'horse', 'cow', 'pig', 'sheep_or_goat', 'deer', 'elephant', 'monkey', 'bird', 'fish', 'whale_or_dolphin', 'octopus', 'turtle', 'snake', 'lizard', 'frog', 'insect',
  'dinosaur', 'dragon', 'robot', 'skeleton', 'ghost', 'monster', 'alien', 'fairy_or_elf', 'toy_or_doll', 'thing', 'other'] as const
export type Ser2612 = (typeof SERES_2612)[number]
/** Os degraus da idade: um degrau de diferença é olho; dois é outra pessoa. */
export const IDADES_2612 = ['baby', 'child', 'teen', 'young_adult', 'middle_aged', 'elderly'] as const
type Faixa = readonly [number, number]
export interface Figura2612 { ser: Ser2612 | null; sexo: 'male' | 'female' | null; idade: Faixa | null }
/** O que o modelo descreveu na foto. `figuras` null = não respondeu o campo; [] = disse que não há ninguém. */
export interface FigurasVistas2612 { imagens: number | null; figuras: Figura2612[] | null }

// ═══ As perguntas ═══
const DE_UMA = '{"kind": one of ' + SERES_2612.map((s) => `"${s}"`).join(', ') + ' ("thing" is an object, a plant, food or a star that acts as a character; "other" is any being that is not exactly in this list, such as a raccoon or a giraffe), '
  + '"sex": "male" | "female" | "unclear", "age": ' + IDADES_2612.map((i) => `"${i}"`).join(' | ') + ' | "unclear"}. "sex" and "age" are only for humans, and "unclear" whenever it is not plain to see'
/** O que separa a foto do desenho bem acabado: a criança de filme de animação num parque de verdade é desenho. Só na leitura da folha, onde um engano custa uma imagem barata; o pedido das fotos, já medido, fica como está. */
const DESENHO_BEM_FEITO_2612 = 'a computer-animated person or animal, with the large eyes or the simplified smooth features of an animated film, is "3d_animation" even when its skin, its fur or the place around it looks real'
/** Entra no pedido do conferente no lugar de "é o assunto certo?": quantas imagens foram coladas nesta, e quem aparece. */
export const PERGUNTA_DA_FOTO_2612 = '"pictures":<integer: how many separate pictures are put together in this image; 1 for one ordinary picture, 2 or more when it is split into panels, stacked or side by side>,'
  + `"figures":[<the main figures, the largest first, at most 4: every person, animal, creature or thing that acts as a character, also when only a part of it, its back or its silhouette is visible; [] when there is none>; each one is ${DE_UMA}],`
/** O campo a mais no juiz da folha, que já descreve o resto. */
export const PERGUNTA_DE_QUEM_2612 = ` Also answer "who", about that character, measured only on the picture and never taken from the description: ${DE_UMA}.`
/** A leitura da folha em campos fechados: nada do texto do cliente, nada do que se espera. */
export const PEDIDO_DA_FOLHA_2612 = 'You look at ONE picture of a character made for a film and REPORT only what it shows; do not guess who it is. Reply ONLY with JSON: '
  + '{"medium":"photo"|"3d_animation"|"2d_cartoon_or_anime"|"painting_or_illustration"|"toy_plush_doll_figurine_or_clay"|"other" (how the character is rendered: a real photographed person or animal is "photo"; '
  + `${DESENHO_BEM_FEITO_2612}; a plush toy, doll, figurine or clay model, even when photographed, is "toy_plush_doll_figurine_or_clay"),`
  + `"characters":<integer: how many different characters are in the picture; the same one drawn from several angles counts once>,"who":${DE_UMA}}.`

// ═══ As respostas ═══
const minus = (v: unknown): string => String(v ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_')
const IDADE_ESCRITA: Readonly<Record<string, Faixa>> = { newborn: [0, 0], infant: [0, 0], toddler: [0, 1], kid: [1, 1], preteen: [1, 2], teenager: [2, 2], adolescent: [2, 2], adult: [3, 4], middle_age: [4, 4], old: [5, 5], senior: [5, 5] }
export function lerFigura2612(x: unknown): Figura2612 | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null
  const o = x as Record<string, unknown>, s = minus(o.kind), i = minus(o.age), sexo = minus(o.sex), n = IDADES_2612.indexOf(i as (typeof IDADES_2612)[number])
  const lido = SERES_2612.some((k) => k === s) ? null : seresDaPalavra2612(s.replace(/_/g, ' '))
  return { ser: SERES_2612.find((k) => k === s) ?? (lido?.length === 1 ? lido[0] : null), sexo: /^(?:male|man|boy)$/.test(sexo) ? 'male' : /^(?:female|woman|girl)$/.test(sexo) ? 'female' : null, idade: n >= 0 ? [n, n] : IDADE_ESCRITA[i] ?? null }
}
const objeto = (raw: string): Record<string, unknown> | null => { try { const x = JSON.parse(raw) as unknown; return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null } catch { return null } }
/** Os dois campos da foto, da resposta inteira. Fora do formato = null, e null não julga. */
export function lerFiguras2612(raw: string): FigurasVistas2612 {
  const j = objeto(raw), n = Number(j?.pictures), figuras = Array.isArray(j?.figures) ? (j?.figures as unknown[]).map(lerFigura2612) : null
  return { imagens: Number.isInteger(n) && n >= 0 && n <= 20 ? n : null, figuras: figuras ? figuras.filter((f): f is Figura2612 => f !== null).slice(0, 6) : null }
}
/** O campo da folha ("who"). null = não respondeu. */
export const lerQuem2612 = (raw: string): Figura2612 | null => lerFigura2612(objeto(raw)?.who)

// ═══ Que ser é: as palavras do texto ═══
const QUASE_GENTE: readonly Ser2612[] = ['human', 'fairy_or_elf', 'monster', 'ghost']
/** Palavra → os seres que servem para ela. Só inglês (a ficha é escrita em inglês) e só o que é inequívoco; o resto não julga. */
const PALAVRAS: ReadonlyArray<readonly [string, readonly Ser2612[]]> = [
  ['person|people|human|man|men|woman|women|boy|girl|lady|gentleman|guy|kid|child|children|baby|infant|newborn|toddler|teen|teenager|twins?|student|captain|soldier|knight|king|queen|prince|princess|farmer|fisherman|sailor|pilot|doctor|nurse|teacher|scientist|detective|explorer|astronaut|pirate|cowboy|monk|nun|priest|keeper|operator|hunter|miner|engineer|chef|baker|cook|artist|painter|writer|singer|dancer|mother|father|mom|dad|(?:grand)?(?:son|daughter|mother|father|child)|grandma|grandpa|sister|brother|aunt|uncle|wife|husband|villager|warrior|librarian|guard|officer|driver|shepherd|merchant|thief|widow|bride|groom|clockmaker|watchmaker|businessman|businesswoman|worker|neighbou?r|stranger', ['human']],
  ['puppy|puppies|dog|doggy|hound|bulldog|poodle|labrador|retriever|husky|dachshund|corgi|terrier|collie|beagle|chihuahua', ['dog']], ['wolf|wolves', ['wolf']], ['fox|foxes', ['fox']], ['kitten|kitty|cat', ['cat']], ['lion|lioness|tiger|tigress|leopard|panther|jaguar|cheetah|lynx', ['big_cat']],
  ['bunny|bunnies|rabbit|hare', ['rabbit']], ['mouse|mice|hamster|squirrel|chipmunk|rat|gerbil', ['rodent']], ['bear|panda', ['bear']], ['horse|pony|ponies|zebra|donkey|foal|stallion|mare', ['horse']], ['cow|bull|calf|ox|buffalo', ['cow']], ['pig|piglet|boar', ['pig']], ['sheep|goat|lamb|ram', ['sheep_or_goat']], ['deer|fawn|reindeer|moose|elk', ['deer']],
  ['elephant|mammoth', ['elephant']], ['monkey|chimpanzee|chimp|gorilla|orangutan|ape|macaque|baboon', ['monkey']], ['bird|owl|duck|duckling|penguin|chicken|chick|hen|rooster|parrot|eagle|hawk|crow|raven|sparrow|swan|goose|flamingo|pigeon|peacock|toucan', ['bird']], ['fish|goldfish|shark|clownfish|tuna|salmon', ['fish']], ['whale|dolphin|orca', ['whale_or_dolphin']], ['octopus|squid', ['octopus']],
  ['turtle|tortoise', ['turtle']], ['snake|cobra|python|viper', ['snake']], ['lizard|gecko|iguana|chameleon|crocodile|alligator', ['lizard']], ['frog|toad', ['frog']], ['bee|butterfly|butterflies|ant|beetle|ladybug|firefly|dragonfly|caterpillar|spider|grasshopper|cricket', ['insect']],
  ['dinosaur|dino|t-rex|trex|raptor|triceratops|brachiosaurus', ['dinosaur']], ['dragon', ['dragon']], ['robot', ['robot']], ['android|cyborg|humanoid', ['robot', 'human']], ['skeleton', ['skeleton']], ['unicorn|pegasus|centaur', ['horse', 'monster', 'human']], ['snowman|scarecrow|gingerbread|stickman|stick figure|puppet|doll|teddy|toy|statue|mannequin', ['toy_or_doll']],
  ['ghost|spirit|phantom', ['ghost', 'human']], ['alien|extraterrestrial', ['alien']], ['monster|ogre|goblin|troll|yeti|golem|beast|gargoyle', ['monster']], ['fairy|fairies|elf|elves|gnome|dwarf|leprechaun|witch|wizard|sorcerer|vampire|zombie|genie|angel|giant|goddess|god|demon|devil|werewolf', QUASE_GENTE], ['mermaid|merman', ['human', 'fairy_or_elf', 'fish']],
  ['star|moon|sun|cloud|raindrop|snowflake|leaf|flower|tree|mushroom|rock|stone|pebble|candle|lantern|lamp|kite|balloon|book|clock|teapot|teacup|umbrella|pencil|crayon|sock|banana|apple|strawberry|pineapple|carrot|potato|tomato|onion|pumpkin|watermelon|avocado|lemon|pear|peach|cookie|cupcake|donut|pizza|train|truck|bus|car|boat', ['thing']],
]
const inteira = (p: string, flags = 'iu') => new RegExp(`(?<![\\p{L}-])(?:${p})s?(?![\\p{L}-])`, flags)
const GENTE = PALAVRAS[0][0]
/** Para quem foi marcado como bicho, só estas palavras dizem que ele é gente. Ofício não diz: "a shepherd" é o cão pastor, "a guard" é o cão de guarda, "a kid" é o cabrito. */
const GENTE_CERTA = 'person|people|human|man|men|woman|women|boy|girl|child|children|baby|infant|newborn|toddler|teen|teenager'
/** A raça de cão que leva nome de ofício ou de esporte. "A shepherd with his dog", marcado como gente, não passa por aqui. */
const RACA_DE_CAO = /(?<![\p{L}-])(?:(?:german|australian|belgian|anatolian|caucasian|dutch|shetland|swiss|english|border)\s+(?:shepherd|sheepdog|collie)s?|(?:german|english|irish|gordon|shorthaired|wirehaired|brindle|fawn)\s+(?:boxer|setter|pointer)s?)(?![\p{L}-])/giu
/** Os seres que as palavras de um trecho dizem. null = nenhuma conhecida, ou mais de um ser ("robot dog", "strawberry girl"): não julga. O tipo da ficha só desempata: "a baby elephant" marcado como bicho é o elefante, "an
 *  apple farmer" marcado como gente é gente. Marcado como gente e só com nome de bicho ou de coisa ("a dog trainer", "a rock star") = não julga. Fora de gente, a palavra de gente só vale no fim do trecho, onde está o
 *  ser: "a newborn baby" é um bebê, e em "a baby capybara" ou "a king penguin" ela só diz como o bicho é.
 *  Palavra de dois sentidos: "kite" marcada como bicho é a ave, e nenhuma coisa ("star", "leaf", "peach") diz o que um bicho é. Ficam fora da lista, e não julgam: crane, seal, bat, mole, turkey, orange, rose, lily, daisy,
 *  robin, jay, boxer, pointer e setter sozinhos. */
export function seresDaPalavra2612(texto: string, tipo: string | null = null): readonly Ser2612[] | null {
  const trecho = tipo === 'humano' ? texto : texto.replace(RACA_DE_CAO, ' dog ').replace(OUTRA_COISA, ' ').replace(COMO_O_BICHO_E, ' ')
  const ditos = PALAVRAS.filter(([p, seres]) => !(tipo === 'animal' && seres.includes('thing')) && inteira(p).test(trecho)), gente = ditos.filter(([p]) => p === GENTE), outros = ditos.filter(([p]) => p !== GENTE)
  if (tipo === 'humano') return gente.length ? ['human'] : null
  // "a robot boy", "a fox girl": os dois valem, quem desenha escolhe
  if (outros.length === 1 && gente.length && tipo === 'criatura' && inteira(`(?:${outros[0][0]})\\s+(?:${GENTE})|(?:${GENTE})\\s+(?:${outros[0][0]})`).test(trecho)) return [...new Set<Ser2612>([...outros[0][1], 'human'])]
  if (outros.length) return outros.length === 1 && (!gente.length || tipo !== null) && nucleo(outros[0][0]).test(trecho) ? outros[0][1] : null
  if (tipo === 'criatura') return null // "a shadow hunter", "a mud man": o nome é de gente, e ele não é
  const fim = trecho.split(',')[0].match(/[\p{L}-]+(?=[^\p{L}]*$)/u)?.[0] ?? ''
  return gente.length && inteira(tipo === 'animal' ? GENTE_CERTA : GENTE).test(fim) ? ['human'] : null
}
/** Palavra de gente ou de ser que, na frente de outra, só diz como o bicho é. */
const COMO_O_BICHO_E = /(?<![\p{L}-])(?:giant|dwarf|baby|newborn|infant|teenage|king|queen|emperor|angel|devil|ghost|monk|nurse|guard|soldier|hunter|sailor|lady)\s+(?=\p{L})/giu
/** Nome composto que não é o ser da palavra ("guinea pig", "sea lion", "hot dog", "movie star", "computer mouse"), e boneco ou doce em forma de bicho ("a chocolate bunny"): não julga. Pedir "plainly a pig" trocaria o personagem. */
const OUTRA_COISA = /(?<![\p{L}-])(?:guinea\s+pigs?|sea\s+(?:lion|horse|cow|dog|cat|elephant|mouse|dragon|robin)s?|prairie\s+dogs?|hot\s+dogs?|red\s+pandas?|flying\s+fox(?:es)?|rocking\s+horses?|(?:computer|wireless)\s+(?:mouse|mice)|(?:volkswagen|vw)\s+beetles?|(?:movie|film|rock|pop|tv|sports?|football|basketball|soccer)\s+stars?|(?:gumm[yi]|chocolate|candy|sugar|marzipan|origami|paper|plush|stuffed|wooden|clay|toy|plastic|rubber|ceramic|porcelain|lego|balloon|cardboard)\s+\p{L}+)(?![\p{L}-])/giu
/** Em inglês o ser é a última palavra da expressão: "a small brown bear", "a polar bear cub", "a pear character", "a cat sitting on a wall". Em "a chicken nugget" e "a dragon fruit" ele só diz de que é feito. */
const nucleo = (p: string): RegExp => new RegExp(`(?<![\\p{L}-])(?:${p})s?(?:\\s+(?:[23]d|cartoon|animated|characters?|creature|animal|mascot|hero|mix|cubs?|kits?|pups?|puppy|calf|foal|chicks?|kitten|${GENTE}))*(?:\\s+(?:made|\\p{L}+(?:ing|ed))(?!\\p{L})[^,]*)?[^\\p{L}]*(?:,|$)`, 'iu')
const temPalavra = (t: string): boolean => PALAVRAS.some(([p]) => inteira(p).test(t.replace(RACA_DE_CAO, ' dog ')))
/** Pares que o olho (e o modelo) confunde, sem que a história mude de personagem. */
const PERTO: ReadonlyArray<ReadonlyArray<Ser2612>> = [['dog', 'wolf', 'fox'], ['cat', 'big_cat'], ['rabbit', 'rodent'], ['lizard', 'dinosaur', 'dragon'], ['snake', 'lizard'], ['fish', 'whale_or_dolphin'], ['ghost', 'skeleton', 'robot', 'fairy_or_elf'], ['human', 'fairy_or_elf'], ['horse', 'deer', 'sheep_or_goat', 'cow']]
/** Seres sem cara certa: um monstro pode parecer qualquer bicho, e a estrela de braços e pernas pode parecer um. Só não pode ter virado uma pessoa comum. */
const SEM_CARA_CERTA = new Set<Ser2612>(['monster', 'alien']), CORINGA = new Set<Ser2612>(['other', 'toy_or_doll'])
const vago = (a: Ser2612, b: Ser2612): boolean => CORINGA.has(a) || (SEM_CARA_CERTA.has(a) && b !== 'human')
const combina = (a: Ser2612, b: Ser2612): boolean => a === b || vago(a, b) || vago(b, a) || PERTO.some((g) => g.includes(a) && g.includes(b))

// ═══ O retrato do filme realista ═══
const NAO_E_BICHO = new Set<Ser2612>(['human', 'fairy_or_elf', 'monster', 'ghost', 'alien', 'robot', 'skeleton', 'toy_or_doll', 'thing', 'other'])
const ABRE_A_FOLHA = 'Character reference sheet, exactly one character, nobody else: '
const AS_PALAVRAS_DO_AUTOR = /(?:exactly as the author wrote|as the request describes)\s*:\s*/i
/**
 * O pedido da folha (promptDaFolha), quando o filme é realista e a folha é de gente ou de bicho: vira um retrato de estúdio. "Character reference sheet" é ficha de desenho, e puxa desenho mesmo com "photorealistic" no fim.
 * Olhadas em 26/12, as folhas de filmes realistas: todo adulto saiu em foto, e mais da metade das crianças saiu de desenho animado; delas nasceu a criança de desenho no parque de verdade, reprovada em toda cena.
 * Quem é gente ou bicho vem da marca que a casa põe na ficha (linhaDeEstilo, elencoTrava.ts). Criatura, filme desenhado e pedido que não é de folha: o mesmo texto.
 */
export function retratoDaFolha2612(pedido: string): string {
  const ini = pedido.indexOf(ABRE_A_FOLHA), pose = pedido.indexOf('Full body visible')
  if (ini < 0 || pose < ini || /not photorealistic/i.test(pedido)) return pedido
  const quem = pedido.slice(ini + ABRE_A_FOLHA.length, pose).trim(), dito = quem.split(/;\s/)[0].replace(AS_PALAVRAS_DO_AUTOR, '').replace(/["“”]/g, ''), gente = /; a real person filmed in photorealistic/i.test(quem), nome = /; a real living ([\p{L} -]+?) filmed in photorealistic/iu.exec(quem)?.[1] ?? null
  if (!gente && !nome) return pedido
  // a espécie da marca pode ser o nome dele ("a real living bento", "a real living cookie"): só vale palavra de bicho que a descrição não desminta. Senão, "animal" basta
  const daMarca = nome ? seresDaPalavra2612(nome) : null, dizem = seresDaPalavra2612(quemEle2612(dito.slice(dito.indexOf(',') + 1)), 'animal'), seres = daMarca && !daMarca.some((s) => NAO_E_BICHO.has(s)) && (!dizem || dizem.some((s) => daMarca.includes(s))) ? daMarca : null
  // "a small group of children": quem está no grupo vem depois do "of"
  const varios = saoVarios2612(dito), deQuem = varios ? dito.replace(/^(?:[\p{L}\d'’-]+\s+){0,3}?(?:group|crowd|gang|band|squad|team|crew|pair|duo|trio|quartet|couple|choir|troupe|tribe|class|bunch|handful)\s+of\s+/iu, '') : dito, comAdulto = varios && partesDe(deQuem.replace(/\s+(?:and|&)\s+/gi, ' + ')).some((p) => (p.match(inteira(GENTE, 'giu')) ?? []).some((w) => !/^(?:humans?|persons?|people|boys?|girls?|child|children|kids?|toddlers?|baby|babies|infants?|newborns?|twins?|teens?|teenagers?|(?:grand)?(?:sons?|daughters?|child|children)|brothers?|sisters?|students?)$/i.test(w))), bicho = seres ? nome : varios ? 'animals' : 'animal'
  // criança: a idade escrita diz; sem ela, a faixa que a casa anotou na ficha; sem as duas, a palavra que diz quem ele é ("a boy", nunca "a mother with her baby boy" nem "a father, holding his baby"). "A girl" sozinha pode
  // ter vinte anos: na dúvida, "person", que serve para todos
  const eu = esperadoDoTexto2612({ nome: '', canonica: dito, tipo: 'humano' }), faixa = /;\s*appearance anchors:\s*(?:\d{1,2}\s*-\s*(\d{1,2})|(baby|infant|toddler|child|kid))(?![\p{L}\d])/iu.exec(quem), ate = !faixa ? null : faixa[2] ? 0 : Number(faixa[1]), partes = partesDe(deQuem.replace(QUALIDADES, (m, a: string) => (temPalavra(ultima(a)) ? m : `${a} `)))
  const crianca = !comAdulto && (eu.idadeEscrita ? (eu.idade?.[1] ?? 9) <= 1 : ate !== null && (ate <= 12 || ate >= 18) ? ate <= 12 : partes.some((p) => (varios ? CRIANCAS : UMA_CRIANCA).test(p)))
  const abre = nome ? `Studio photograph of ${varios ? `real living ${bicho}, only them` : `one real living ${bicho}, exactly one animal, nothing else`}: `
    : `Full-length studio photograph of ${varios ? `real ${crianca ? 'children' : 'people'}, only them` : `one real ${crianca ? 'child' : 'person'}, exactly one person, nobody else`}: `
  const como = nome ? 'Photographed with a real camera: the natural eyes, body and proportions of its species. ' : 'Photographed with a real camera: natural skin, natural eyes and real human proportions, fully dressed. '
  return `${pedido.slice(0, ini)}${abre}${quem} ${como}${pedido.slice(pose)}`
}
/** Os dois primeiros pedaços da descrição, só quem cada um é: "a girl with freckles, smiling" → "a girl", "smiling"; "the hiker followed by wolves" → "the hiker". Sardas, botas, asas e quem está em volta vêm depois. */
const partesDe = (dito: string): string[] => semBebeDeOutro2612(dito.replace(/(?<!\p{L})au[\s-]pair(?!\p{L})/giu, 'nanny').split(VIRGULA).slice(0, 2).map(quemEle2612)).dele.map((p) => p.replace(FAZENDO, ''))
const UMA_CRIANCA = /(?<![\p{L}-])(?:boy|child|kid|toddler|baby|infant|newborn|(?:little|small)\s+girl)(?:\s+about\s.*|\s+\p{L}+ed)?$/iu, CRIANCAS = /(?<![\p{L}-])(?:boys?|child|children|kids?|toddlers?|baby|babies|infants?|newborns?|(?:little|small)\s+girls?)$/iu
/** Quem se chama assim é adulto, diga o que disser o pedaço seguinte. */
const ADULTOS = 'm[ae]n|wom[ae]n|gentleman|lady|father|mother|dad|mom|mum|grand(?:father|mother|pa|ma)|husband|wife|widow(?:er)?|uncle|aunt|parent|adult|elder|bride|groom'
/** Ofício que um bebê não tem. Rei, herdeiro, órfão, irmão e sobrevivente podem ser o próprio bebê da história, e ficam de fora. */
const OFICIOS = 'nurse|nann(?:y|ie)|governess(?:e)?|midwi(?:f|v)e|doula|(?:baby|house)?-?sitter|care-?(?:giver|taker|r)|doctor|physician|surgeon|(?:para)?medic|dentist|vet|\\p{L}+(?:ologist|iatrist|ician|therapist)|therapist|pharmacist|teacher|tutor|professor|coach|trainer|instructor|librarian|counsell?or|worker|volunteer|guardian|priest|pastor|monk|nun|rabbi|imam|soldier|sergeant|captain|officer|(?:police|fire|business|sales|fisher|crafts|camera|states|milk|mail|post|door)(?:m[ae]n|wom[ae]n)|cop|detective|firefighter|guard|driver|pilot|sailor|farmer|shepherd|baker|chef|cook|waiter|waitress(?:e)?|maid|butler|servant|housekeeper|janitor|cleaner|merchant|shopkeeper|scientist|engineer|lawyer|judge|journalist|reporter|photographer|painter|writer|carpenter|mechanic|plumber|tailor|seamstress(?:e)?|barber|hairdresser|miner|blacksmith|sculptor|director|manager|secretary|receptionist|mayor|president|minister|spy|thief|smuggler|hunter|warrior|knight|pirate|witch(?:e)?|wizard'
const BEBES = 'baby|babies|infants?|newborns?|toddlers?', TEM_BEBE = new RegExp(`(?<![\\p{L}-])(?:${BEBES})(?![\\p{L}-])`, 'iu'), TEM_CRIANCA = new RegExp(`(?<![\\p{L}-])(?:${BEBES}|boys?|child|children|kids?|(?:little|small)\\s+girls?)(?![\\p{L}-])`, 'iu')
const GENTE_FEITA = new RegExp(`(?<![\\p{L}-])(?:${ADULTOS}|(${OFICIOS}))s?(?![\\p{L}'’-])`, 'iu')
/** "A nurse tending toddlers", "a pediatrician treats newborn babies": depois de quem é gente feita, o bebê é outro. Com "&" são dois. */
const CUIDA_DO_BEBE = new RegExp(`^(.*?(?<![\\p{L}-])(?:${ADULTOS}|${OFICIOS})s?)(?![\\p{L}'’-])\\s[^&]*(?<![\\p{L}-])(?:${BEBES})(?![\\p{L}-])`, 'iu')
/** "A tram conductor, somebody's newborn in his cap": dois "a" seguidos são dois, seja qual for o ofício. "The heir, a baby wrapped in silk" é um só, e quem está nesta lista pode ser o próprio bebê mesmo com "a". "A small, round baby" é ele. */
const PODE_SER_BEBE = /(?<![\p{L}-])(?:boy|girl|child|children|kid|tot|baby|infant|newborn|toddler|person|human|being|creature|animal|character|figure|hero|heroine|star|angel|cherub|god|goddess|king|queen|prince|princess|emperor|empress|heir|heiress|ruler|noble|orphan|foundling|survivor|victim|patient|refugee|twin|triplet|sibling|(?:grand)?(?:son|daughter|child)|brother|sister|cousin|nephew|niece|boss|leader|one|guest|passenger|stranger|visitor|newcomer)s?$/iu
const OUTRO_BEBE = new RegExp(`^(?:(?:an?|the|his|her|their|its|our|my|two|three|four|five|six|some|many|several)|[\\p{L}-]+['’]s?)\\s.*(?<![\\p{L}-])(?:${BEBES})(?![\\p{L}-])|(?<![\\p{L}-])(?:babies|infants|newborns|toddlers)(?![\\p{L}-])|^(?:${BEBES})\\s+\\S`, 'iu')
/** "A nurse, a crying infant wrapped in a blanket", "a babysitter, tending toddler", "a mother, baby in a sling": o pedaço do bebê não fala dela. `duvida`: fora de "a mother", pode ser brincadeira da história ("the doctor, a baby in a white coat"), e a
 *  idade não é julgada. `papel` é o que a ficha diz que ele é, antes da descrição. O nome próprio não diz: "Hunter, a newborn baby" é o bebê. */
function semBebeDeOutro2612(partes: readonly string[], papel = ''): { dele: string[]; duvida: boolean } {
  const diz = (p: string) => (/^\p{Lu}/u.test(p) && !/^(?:an?|the)\s/i.test(p) ? null : GENTE_FEITA.exec(p)), doPapel = diz(papel), primeiro = doPapel ? -1 : partes.findIndex((p) => !!p && (/^\p{Ll}/u.test(p) || /^(?:an?|the)\s/i.test(p))), um = partes[primeiro] ?? '', feita = doPapel ?? diz(um)
  if (!feita && (!/^an?\s/i.test(um) || PODE_SER_BEBE.test(um))) return { dele: [...partes], duvida: false }
  // a mãe e o velho não são criança nenhuma; o rei e o doutor da história podem ser um menino. E o começo da descrição fala dele, diga a ficha o papel que disser
  const comeco = doPapel ? partes.findIndex((p, i) => i > 0 && !!p) : -1, sai = partes.map((p, i) => i > primeiro && (!feita ? OUTRO_BEBE : feita[1] || i === comeco ? TEM_BEBE : TEM_CRIANCA).test(p))
  return { dele: partes.map((p, i) => (sai[i] ? '' : p)), duvida: (!feita || !!feita[1]) && sai.includes(true) }
}
const EM_VOLTA = new RegExp(`\\s+(?:behind|under|at|near|next|among|between|without|above|below|over|by|for|to|inside|outside|against|around|across|through|along|beside|after|before|off|as)\\s(?!\\d|\\p{L}+(?:[\\s-]\\p{L}+)?[\\s-]years?(?!\\p{L})).*$|(?<=\\p{L}\\s+\\p{L}+)\\s+\\p{L}+(?:ing|ed)\\s+(?:two|three|four|five|some|many|several)\\s.*$`, 'iu')
/** "Children laughing", "a man singing in the rain". Só no retrato: na criatura, "a man eating plant" é uma planta. */
const FAZENDO = new RegExp(`(?<=(?:${GENTE})s?)\\s+\\p{L}+ing(?:\\s.*)?$`, 'iu')
const ultima = (p: string): string => p.match(/[\p{L}-]+$/u)?.[0] ?? ''
const GRUPO = /^(?:twins|triplets|quadruplets|couple|pair|duo|trio|quartet|family|team|crew|group|crowd|gang|band|squad|class|bunch|handful|army|audience|troops|staff|troupe|choir|tribe|clan|pack|herd|flock|swarm|school|litter|colony|pride|siblings|parents|friends|brothers|sisters|men|women|children|kids|people|boys|girls|babies|soldiers)$/i
/** "two old women", "a dozen dancers". "Ten year old boy", "six feet tall" e "two headed dog" são de um só. */
const NUMERO = /^(?:two|three|four|five|six|seven|eight|nine|ten|twelve|several|many|both|twin|triplet|identical|a\s+few|a\s+dozen)\s(?!(?:[\p{L}-]+\s+)?(?:feet|foot|met(?:er|re)s?|years?|inch(?:es)?|headed|faced|eyed|armed|legged|toned?)(?!\p{L}))/iu
/** Plural de verdade: termina em s, e não é "octopus", "walrus", "princess" nem "triceratops". */
const noPlural = (w: string): boolean => /s$/i.test(w) && !/(?:us|is|ss|ceros|ceratops|cyclops)$/i.test(w)
/** Dois ligados por "and": "a mother and her daughter", "the bride and groom", "Cloe and Bia", "the brothers Leon and Max". "A wife and mother" e "a singer and actress" são uma só. */
function saoDois2612(dito: string): boolean {
  if (/^(?:(?:the\s+)?\p{Ll}[\p{L}-]*\s+)?\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)?(?:,\s*\p{Lu}[\p{L}'’-]*)*,?\s+(?:and|&)\s+\p{Lu}/u.test(dito)) return true
  return dito.split(/\s*,\s*/).slice(0, 2).some((p) => {
    // "a boy with a red cap and a girl with braids": o que o primeiro veste sai da frente do segundo
    const m = PAR.exec(quemEle2612(p.replace(/\s+and\s+/gi, ' & ').replace(/\s+(?:with|wearing|in)\s[^&]*(?=&\s+(?:an?|the|his|her|their)\s)/giu, ' '))), sexo = (x: string) => (inteira(ELA).test(x) ? 1 : inteira(ELE).test(x) ? 2 : 0)
    return !!m && (!!m[2] || /&\s+(?:two|three|four|five|six|some|many|several|\d+)\s/i.test(m[0]) || sexo(m[1]) * sexo(m[3]) === 2 || /^(?:(?:grand)?(?:son|daughter|child)|children|baby|kids?)$/i.test(m[3]))
  })
}
const PAR = new RegExp(`(?<![\\p{L}-])(${GENTE}|${OFICIOS})s?\\s+&\\s+((?:his|her|their|the|an?)\\s+)?(?:[\\p{L}\\d-]+\\s+){0,4}?(${GENTE})s?(?![\\p{L}'’-])(?!\\s+(?:star|actor|actress|model|prodigy|psychologist)s?(?!\\p{L}))`, 'iu')
/** A descrição é de vários? Começou com "a", é um só, a não ser que o núcleo seja um grupo ("a couple", "a pack of wolves"). Nome próprio também é um só, até a descrição dizer o número ("the Moura, three brothers"). */
function saoVarios2612(dito: string): boolean {
  const [um = '', dois = ''] = partesDe(dito), ser = (p: string) => GRUPO.test(ultima(p)) || (noPlural(ultima(p)) && temPalavra(ultima(p)))
  if (saoDois2612(dito) || (NUMERO.test(um) && !/^(?:twin|triplet|identical)\s/i.test(um))) return true
  if (/^an?\s/i.test(um)) return GRUPO.test(ultima(um))
  if (GRUPO.test(ultima(um)) || (/^\p{Ll}/u.test(um) && ser(um)) || (/^the\s/i.test(um) && noPlural(ultima(um)))) return true // "Socks" e "James" são nomes, não plural
  return NUMERO.test(dois) ? ser(dois) : /^an?\s/i.test(dois) && GRUPO.test(ultima(dois))
}
/** O retrato de gente: em pé, no quadro alto. */
export const retratoDeGente2612 = (texto: string): boolean => texto.includes('Full-length studio photograph of ')

// ═══ Quem se espera ═══
/** `seres` null = o texto não diz, ou diz dois: não julga. */
export interface Esperado2612 {
  nome: string; seres: readonly Ser2612[] | null; sexo: 'male' | 'female' | null; idade: Faixa | null
  /** a idade está escrita no texto; senão é só a faixa larga do papel ("a man") */ idadeEscrita: boolean
  /** o texto fala de mais de um, ou de alguém junto dele ("two old women", "a shepherd with his dog"): mais de uma figura não é defeito */ varios: boolean
  /** corpo que a história quis assim ("ten heads", "a one-eyed giant"): não é defeito de anatomia */ corpoProprio: boolean
  /** como pedir este personagem a quem desenha */ diz: string
  /** as palavras com que o texto o chama, e o nome dele */ palavras: string; chamado: readonly string[]
}
export interface FichaLida2612 { nome: string; canonica: string; nucleo?: string | null; tipo?: string | null; genero?: string | null }
const ELA = 'female|woman|girl|lady|mother|mom|grandmother|grandma|queen|princess|sister|daughter|granddaughter|aunt|wife|widow|bride|nun|witch|actress|businesswoman|goddess', ELE = 'male|man|boy|gentleman|father|dad|grandfather|grandpa|king|prince|brother|son|grandson|uncle|husband|groom|monk|wizard|businessman|fisherman|cowboy'
const IDADE_DO_PAPEL: ReadonlyArray<readonly [string, Faixa]> = [['baby|infant|newborn', [0, 0]], ['toddler', [0, 1]], ['boy|kid|child', [1, 2]], ['girl', [1, 3]], ['teen|teenager|teenage', [2, 2]], ['student|pupil', [1, 3]], ['grandmother|grandfather|grandma|grandpa|elder', [4, 5]],
  ['man|woman|gentleman|lady|father|mother|mom|dad|husband|wife|widow|king|queen|soldier|captain|doctor|nurse|teacher|scientist|detective|pilot|astronaut|engineer|farmer|baker|chef|businessman|businesswoman|officer|driver|operator|shepherd|fisherman|priest|monk|nun', [3, 5]]]
const degrau = (n: number): number => (n < 3 ? 0 : n < 13 ? 1 : n < 20 ? 2 : n < 40 ? 3 : n < 65 ? 4 : 5)
const VARIOS = /(?<![\p{L}-])(?:herd|flock|pack|swarm|school|trio|duo|two|three|four|five|six|seven|several|many|both|pair|couple|twins|triplets|group|crowd|family|team|siblings|parents|friends|men|women|children|kids|people|brothers|sisters|boys|girls|soldiers|(?:his|her|their|its)\s+(?:\p{L}+\s+){0,2}(?:son|daughter|child|baby|dog|cat|horse|friend|brother|sister|wife|husband|mother|father))(?![\p{L}-])/iu
const CORPO_PROPRIO = /(?<![\p{L}-])(?:(?:three|four|five|six|seven|eight|nine|ten|twelve|hundred|thousand|many|multiple|several|extra|\d{1,4})[- ](?:heads?|headed|arms?|armed|eyes?|eyed|legs?|legged|faces?|faced|hands?)|two[- ](?:heads?|headed|faces?|faced)|one[- ]eyed?|cyclops|headless|faceless|no face|without (?:a )?(?:face|head|arms?|legs?)|half[- ])/iu
/** As marcas que a casa põe depois da descrição ("; a real lion filmed in…", "; drawn in the film's own look…"): falam do filme, não de quem é. */
const descricao = (f: FichaLida2612): string => {
  const c = f.canonica.replace(/\s+/g, ' ').trim(), nome = f.nome.trim()
  return (nome && c.toLowerCase().startsWith(nome.toLowerCase()) ? c.slice(nome.length).replace(/^\s*,\s*/, '') : c).split(/;\s/)[0].replace(/^(?:exactly as the author wrote|as the request describes)\s*:\s*/i, '').replace(/["“”]/g, ' ').replace(/\s+/g, ' ').trim()
}
/** O começo da descrição, antes da roupa e dos traços: "a small, gray donkey with long ears" → "a small, gray donkey". O que vem depois fala de peças, e "a boy with a dog" não é um cachorro. */
const cabeca = (d: string): string => d.split(/\s+(?:with|wearing|dressed|who|whose|that|which|holding|carrying|riding|named|called|in|on|of|and|from|like)\s+|[.;:]/i)[0]
const ARTIGO = 'an?|the|one|his|her|their|its|our|my'
/** O segundo artigo abre outra pessoa ou outro tempo: "holding his baby", "loves her little boy", "once a little girl", "hugging two boys". Depois de "&" são dois ("a mother & her daughter"), e em "a one armed man" ou "the last two men" ainda é ele. */
const OUTRO_ARTIGO = new RegExp(`^((?:(?:${ARTIGO})\\s+)?(?!(?:${ARTIGO})\\s).*?[^\\s&+])\\s+(?:${ARTIGO})\\s.*$|^(?!(?:${ARTIGO}|about|around|aged|nearly|almost|only|just|barely)\\s)(\\p{L}.*?[^\\s&+])\\s+(?:two|three|four|five|six|some|many|several|every|each|all|both)\\s.*$`, 'iu')
const SER = PALAVRAS.map(([p]) => p).join('|'), ATE_QUEM = new RegExp(`^(.*(?<![\\p{L}-])(?:${SER})s?)(?![\\p{L}-])`, 'iu')
/** "A newborn in her arms", "baby on her hip", "a boy by the hand", "toddler in tow": é quem está com ele. "A boy with a bird on his shoulder" continua sendo o menino. */
const COM_ELE = new RegExp(`^(?:(?:${ARTIGO}|two|three|four|five|both)\\s+)?(?:(?!(?:${ARTIGO}|with|wearing|dressed|in|on|of|who|whose|that|which|like|from|&)\\s)[\\p{L}\\d'’-]+\\s+){0,4}?(?:${SER})s?(?:\\s+(?!(?:with|wearing|in|on|of|who|whose|&)\\s)[\\p{L}-]+){0,2}\\s+(?:(?:in|on|under|over|across|against|around|to)\\s+(?:(?:his|her|their|each|one|both)\\s+)?(?:arms?|lap|shoulders?|hips?|chest|neck)|(?:at|by)\\s+(?:(?:his|her|their|the)\\s+)?(?:side|hand|heart)|in\\s+(?:tow|hand)|in\\s+(?:(?:an?|his|her|their|the)\\s+)?(?:[\\p{L}-]+\\s+)?(?:sling|stroller|pram|carrier|buggy|pushchair)|(?:beside|behind|near|around|next\\s+to|in\\s+front\\s+of)\\s+(?:him|her|them|it))(?![\\p{L}-])|^(?:(?!(?:with|wearing|whose|who)\\s)[\\p{L}\\d'’-]+\\s+){1,7}?\\p{L}+ing\\s+(?:him|her|them)(?![\\p{L}-])`, 'iu')
/** "Nursing baby", "protecting children", "chasing rabbits": sem artigo, só o verbo diz que são dois. "Smiling boy" e "talking parrot" são ele mesmo. */
const FAZ_COM_OUTRO = /^(?:hold|carry|hugg|nurs|tend|sooth|burp|swaddl|adopt|deliver|shield|shelter|feed|protect|guard|chas|hunt|herd|watch|rais|teach|guid|push|pull|lead|rid|comfort|cradl|sav|rescu|examin|treat|help|fac|fight|follow|kiss|embrac|lift|bath|wash)ing\s/iu
/** "Whose little boy is sick" e "with her toddler" também não dizem quem ele é; "child of immigrants" é filho, de qualquer idade ("a child of six" é criança). */
const NAO_DIZ_QUEM = /^(?:who|whose|which|that|with|without|where|when|while)\s|^(?:(?:an?|the|only)\s+){0,2}(?:child|kid)\s+of\s+(?!(?:(?:about|only|just)\s+)?(?:\d|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?!\p{L}))/iu
/** O que um pedaço da descrição diz que ELE é, até o que ele veste, segura ou faz. '' = o pedaço fala de outro. */
function quemEle2612(pedaco: string): string {
  const dito = pedaco.trim().replace(/^(?:just|only|simply|now)\s+(?=(?:an?|the)\s)/i, ''), p = CUIDA_DO_BEBE.exec(dito)?.[1] ?? dito, c = cabeca(p).trim().replace(EM_VOLTA, '')
  if (COM_ELE.test(p) || FAZ_COM_OUTRO.test(p) || NAO_DIZ_QUEM.test(p)) return ''
  const corte = OUTRO_ARTIGO.exec(c)
  return corte ? ATE_QUEM.exec(corte[1] ?? corte[2])?.[1] ?? '' : c // "the boy pedals his bike" → "the boy"; "carrying a toddler" → nada
}
/** A descrição inteira, pedaço por pedaço, até onde `cabeca` alcança. A vírgula de "a 2,000-year-old emperor" não separa nada. */
const VIRGULA = /\s*,\s*(?!\d{3}(?!\d))/
const soDele2612 = (d: string, papel = '', nome = ''): { dele: string; duvida: boolean } => {
  const c = cabeca(d), ps = c.split(VIRGULA), { dele, duvida } = semBebeDeOutro2612([/^an?\s/i.test(nome) ? quemEle2612(nome) : '', ...ps.map((p, i) => quemEle2612(i === ps.length - 1 ? p + d.slice(c.length).split(VIRGULA)[0] : p))], papel)
  return { dele: dele.slice(1).filter(Boolean).join(', '), duvida }
}
/** "A small, brave boy", "a brave and curious boy": a qualidade antes da vírgula ou do "and" é dele. */
const QUALIDADES = new RegExp(`^((?:[^,]*,\\s*)?(?:an?|the)\\s+[\\p{L}-]+)(?:\\s*,\\s*(?:and\\s+)?|\\s+and\\s+)(?=(?:(?!(?:${ARTIGO})\\s)[\\p{L}-]+\\s+){0,2}(?:boy|girl|child|kid|toddler|baby)(?![\\p{L}-]|\\s+of\\s))`, 'iu')
/** Quem ele é, sem o que é dos outros: "a queen's guard", "a child psychologist" e "a boy band singer" não são rainha, criança nem menino. */
function semOsOutros(t: string): string {
  const x = t.replace(/[\p{L}-]+(?:s['’]|['’]s)(?=\s)/gu, ' ').replace(/(?<![\p{L}-])(?:boys?|girls?|child|children|kids?|baby|infants?|teens?|teenage|youth|elderly|men|women)\s+(?=(?:bands?|schools?|care|wards?|homes?|hospital|clinic|clubs?|shelter|choir|league|soccer|football|basketball)(?![\p{L}-]))/giu, ' ')
  return inteira(`${GENTE}|male|female`).test(ultima(x.trim())) ? x : x.replace(/(?<![\p{L}-])(?:child|children|kid|baby|infant|teen|boy|girl)\s+(?=[\p{L}-]+(?<!ing)(?<!ed)\s*$)/giu, ' ')
}
/** A idade que é DELE: no começo da descrição, logo depois dele ("a man in his thirties") ou num pedaço só dela ("…, 29 years old, …"). "A man with his 5-year-old son" não tem cinco anos. */
function idadeDele(c: string, d: string, ate: number): Faixa | null {
  // "a 2,000-year-old emperor" não é um bebê: número com milhar não é idade de gente
  const pedacos = [c.replace(/\d+(?:[.,]\d{3})+/g, ' '), d.slice(ate).match(/^\s+in\s+(?:his|her|their)\s+[\p{L}\s-]{4,24}/iu)?.[0] ?? '', ...d.split(/\s*,\s*/).slice(1).filter((x) => /^(?:(?:about|around|aged|roughly|nearly|almost|only|just)\s+)?(?:\d{1,3}|[a-z]+(?:-[a-z]+)?)(?:\s|-)years?(?:\s|-)old$|^aged?\s+\S+$|^in\s+(?:his|her|their)\s/iu.test(x.replace(/\s+(?:with|wearing)\s.*$/i, '')))]
  for (const p of pedacos) { const i = p.trim() ? idadeDoTexto2612(p) : null; if (i) return [degrau(i.de), degrau(i.ate)] }
  const decada = /^\s+in\s+(?:his|her|their)\s+(?:(?:early|mid|late)[\s-]+)?(\d)0s(?!\p{L})/iu.exec(d.slice(ate))
  return decada ? [degrau(Number(decada[1]) * 10), degrau(Number(decada[1]) * 10 + 9)] : null
}
const papelDe = (f: FichaLida2612): string => (f.nucleo ?? '').trim() || f.nome.replace(/^the\s+/i, '')
/** O papel que diz o que ele é. O nome próprio não diz: o guaxinim chamado Cookie não é um biscoito, nem a ouriça chamada Lady é uma mulher. Na criatura, só o nome que é de criatura ("Monster", "Dino"). */
const papelDito = (f: FichaLida2612): string => { const p = papelDe(f), proprio = f.tipo !== 'humano' && /^\p{Lu}/u.test(p) && p.toLowerCase() === f.nome.trim().toLowerCase(); return proprio && !(f.tipo === 'criatura' && inteira(NOME_DE_CRIATURA).test(p)) ? '' : p }
const NOME_DE_CRIATURA = 'monster|dragon|robot|ghost|alien|dino|dinosaur|skeleton|ogre|troll|goblin|yeti|golem|fairy|witch|wizard|unicorn'
export function esperadoDoTexto2612(f: FichaLida2612, sexoDoNome: 'man' | 'woman' | null = null): Esperado2612 {
  const d = descricao(f), tipo = f.tipo ?? null, dele = (t: string): string => (tipo === 'humano' ? semOsOutros(t) : t), inteiro = cabeca(d), papel = papelDe(f), dito = quemEle2612(papelDito(f)), meu = soDele2612(d, dito, f.nome), c = dele(meu.dele)
  // onde está a palavra que diz o ser: a descrição, o papel, e a marca da casa em inglês ("a real living lion filmed in…"), que vale quando o autor escreveu noutra língua. Sem palavra conhecida o tipo da ficha não basta: "the
  // stickman" e "the baby" vêm marcados como bicho, e a fruta "Nilo, la fraise" vem marcada como gente
  const lugares = [c, dele(dito), /; a real living ([\p{L} -]+?) filmed/iu.exec(f.canonica)?.[1] ?? ''].filter(temPalavra)
  // "Rex, a good boy", "Bella, a shepherd": marcado como bicho, a palavra de gente não basta. Vale o papel dele; e só é gente quem é gente na descrição e no papel ("the baby, a newborn baby")
  const soGente = (t: string): boolean => !PALAVRAS.some(([p, s]) => p !== GENTE && !s.includes('thing') && inteira(p).test(t.replace(RACA_DE_CAO, ' dog ')))
  const onde = (tipo === 'animal' ? lugares.find((t) => !soGente(t)) ?? (lugares.length > 1 && lugares.every((t) => seresDaPalavra2612(t, tipo) !== null) ? lugares[0] : undefined) : lugares[0]) ?? '', seres = onde ? seresDaPalavra2612(onde, tipo) : null
  const gente = seres ? seres.includes('human') : tipo === 'humano', lugar = onde || c /* "a female surgeon": o papel não está na lista, o sexo está dito */, ela = inteira(ELA).test(lugar), ele = inteira(ELE).test(lugar), doTexto = ela !== ele ? (ela ? 'female' : 'male') : null
  // o que o texto, a ficha e o primeiro nome dizem do sexo; dois que discordam = não julga (o nome só fala quando o texto cala)
  const ditos = [doTexto, f.genero === 'woman' ? 'female' : f.genero === 'man' ? 'male' : null, doTexto ? null : sexoDoNome === 'woman' ? 'female' : sexoDoNome === 'man' ? 'male' : null].filter((x): x is 'female' | 'male' => x !== null)
  const sexo = gente && ditos.length && ditos.every((x) => x === ditos[0]) ? ditos[0] : null
  const anos = gente ? idadeDele(c, d, inteiro.length) : null, idade = anos ?? (gente && !meu.duvida ? IDADE_DO_PAPEL.find(([p]) => inteira(p).test(onde))?.[1] ?? null : null)
  // "a shepherd with his dog": outro ser, junto dele. "with natural donkey anatomy" fala dele mesmo
  const junto = [...d.matchAll(/(?<!\p{L})(?:with|on|atop|holding|carrying|riding|hugging|leading|walking|feeding|beside|and)\s+(?:his|her|its|their|an?|the|two|three)\s+((?:[\p{L}-]+\s+){0,3}[\p{L}-]+)/giu)].some((m) => PALAVRAS.some(([p, s]) => !s.includes('thing') && !(seres ?? []).some((x) => s.includes(x)) && inteira(p).test(m[1])))
  const plural = /^\p{Ll}[\p{L}-]*[^\Wsuia]s$/u.test(f.nome.trim().split(/\s+/).pop() ?? '')
  return { nome: f.nome, seres, sexo, idade, idadeEscrita: !!anos, varios: junto || plural || VARIOS.test(d) || VARIOS.test(f.nome), corpoProprio: CORPO_PROPRIO.test(d), diz: dizQuem(seres ?? (gente ? ['human'] : null), sexo, idade, onde), palavras: `${f.nome} ${papel} ${c}`.toLowerCase(),
    chamado: [...f.nome.split(/\s+/).filter((p) => /^\p{Lu}/u.test(p)), ...[f.nome, papel].map((x) => x.trim().split(/\s+/).pop() ?? '')].map((x) => x.replace(/[^\p{L}-]/gu, '')).filter((x) => x.length > 2) }
}
const GENTE_POR_IDADE = [['a baby', 'a baby girl', 'a baby boy'], ['a child', 'a little girl', 'a little boy'], ['a teenager', 'a teenage girl', 'a teenage boy'], ['a young adult', 'a young woman', 'a young man'], ['a middle-aged person', 'a middle-aged woman', 'a middle-aged man'], ['an elderly person', 'an elderly woman', 'an elderly man']] as const
/** Faixa de dois degraus: "a boy" é criança, "a young woman" é jovem (nunca adolescente), "a grandmother" é mais velha, e adulto sem mais nada fica sem idade. */
const dizGente = (sexo: 'male' | 'female' | null, idade: Faixa | null): string => {
  const k = sexo === 'female' ? 1 : sexo === 'male' ? 2 : 0, [de, ate] = idade ?? [0, 5]
  if (de === ate) return GENTE_POR_IDADE[de][k]
  if (ate - de === 1 && de !== 3) return de === 4 ? ['an older person', 'an older woman', 'an older man'][k] : GENTE_POR_IDADE[de === 2 ? 3 : 1][k]
  return ['a person', 'a woman', 'a man'][k]
}
const dizSer = (s: Ser2612): string => (s === 'big_cat' ? 'a big wild cat' : s === 'thing' ? 'an object with a face' : s === 'other' ? 'a creature' : `${/^[aeiou]/.test(s) ? 'an' : 'a'} ${s.replace(/_or_.*/, '')}`)
function dizQuem(seres: readonly Ser2612[] | null, sexo: 'male' | 'female' | null, idade: Faixa | null, onde: string): string {
  if (seres?.length === 1 && seres[0] === 'human') return dizGente(sexo, idade)
  const [palavra, p] = (seres ? PALAVRAS.flatMap(([p]) => (p === GENTE ? [] : (onde.replace(COMO_O_BICHO_E, ' ').match(inteira(p)) ?? []).map((x) => [x.toLowerCase(), p]))) : [])[0] ?? []
  const varios = !!palavra && /s$/.test(palavra) && new RegExp(`^(?:${p})$`, 'iu').test(palavra.slice(0, -1))
  return palavra ? `${varios ? '' : /^[aeiou]/i.test(palavra) ? 'an ' : 'a '}${palavra}` : seres?.length === 1 ? dizSer(seres[0]) : ''
}
/** O que a figura vista é, em poucas palavras. */
export const dizFigura2612 = (f: Figura2612): string => (f.ser === 'human' || f.ser === null ? dizGente(f.sexo, f.idade) : dizSer(f.ser))
/** O esperado depois que a folha foi lida e aceita: vale o que o texto diz e o que a folha mostra. O texto calado ("the stranger") passa a exigir quem a folha mostra. */
export function comFolha2612(e: Esperado2612, folha: Figura2612 | null | undefined): Esperado2612 {
  if (!folha) return e
  // o guaxinim que ninguém listou: a folha o mostrou, e gente ou coisa no lugar dele é troca
  const seres = folha.ser === 'other' && !e.seres ? SERES_2612.filter((s) => s !== 'human' && s !== 'thing' && s !== 'fairy_or_elf' && !CORINGA.has(s)) : !folha.ser || CORINGA.has(folha.ser) ? e.seres : e.seres ? [...new Set([...e.seres, folha.ser])] : [folha.ser]
  // idade escrita: vale a escrita e a que a folha mostra; só o papel ("a man"): vale a da folha
  const idade: Faixa | null = !folha.idade ? (e.idadeEscrita ? e.idade : null) : e.idadeEscrita && e.idade ? [Math.min(e.idade[0], folha.idade[0]), Math.max(e.idade[1], folha.idade[1])] : folha.idade
  return { ...e, seres, idade, sexo: e.sexo ?? (seres?.includes('human') ? folha.sexo : null), diz: e.diz || dizFigura2612(folha) }
}

/** O leitor do elenco marca "the baby", "the stickman" e "the skeleton" como bicho, e a folha pedia "on all fours, from head to tail" e "natural fur": o bebê saiu com orelhas e rabo. Troca o tipo só quando a própria palavra
 *  do papel dele diz que ele não é bicho, e a descrição não diz outra coisa; o resto é o mesmo objeto. Num elenco com outro bicho, "the baby" pode ser o filhote dele: fica como está. */
export function tipoPelaPalavra2612<T extends FichaLida2612>(f: T, elenco: ReadonlyArray<FichaLida2612> = []): T {
  if (f.tipo !== 'animal') return f
  const papel = papelDito(f), seres = papel ? seresDaPalavra2612(papel, 'animal') : null
  if (!seres || seres.length !== 1 || !['human', 'toy_or_doll', 'skeleton', 'robot'].includes(seres[0]) || esperadoDoTexto2612(f).seres?.[0] !== seres[0]) return f
  if (seres[0] === 'human' && elenco.some((x) => x.nome !== f.nome && x.tipo === 'animal')) return f
  return { ...f, tipo: seres[0] === 'human' ? 'humano' : 'criatura' }
}

/** Seres que ninguém fotografa: num filme realista eles são sempre computação, e o meio não reprova. A fada e a estrela não entram: num filme realista a fada é gente vestida, e a estrela desenhada é outro filme.
 *  Vale também quando quem olha chama o monstro ou o dragão da história de lagarto: é ele. Gente continua julgada. */
const SEM_FOTO_POSSIVEL = new Set<Ser2612>(['dinosaur', 'dragon', 'robot', 'skeleton', 'ghost', 'monster', 'alien'])
export const meioNaoJulga2612 = (e: Pick<Esperado2612, 'seres'>, visto?: Ser2612 | null): boolean => !!e.seres?.some((s) => SEM_FOTO_POSSIVEL.has(s) && !e.seres?.includes('human') && (visto === undefined || (!!visto && combina(s, visto))))

// ═══ A comparação ═══
export type EixoDaFigura2612 = 'tipo' | 'sexo' | 'idade' | 'ausente'
/** O que muda nesta figura contra quem se espera. [] = é ele, ou não dá para dizer que não é. `desenho`: adulto jovem desenhado parece criança, e um degrau a mais passa. */
export function difere2612(f: Figura2612, e: Pick<Esperado2612, 'seres' | 'sexo' | 'idade'>, desenho = false): EixoDaFigura2612[] {
  const tipo = !!e.seres && !!f.ser && !e.seres.some((s) => combina(s, f.ser as Ser2612)), gente = !tipo && (f.ser === null || f.ser === 'human' || f.ser === 'fairy_or_elf') && (!e.seres || e.seres.includes('human')), eixos: EixoDaFigura2612[] = tipo ? ['tipo'] : []
  const bebe = (x: Faixa | null) => !!x && x[1] === 0
  if (gente && e.sexo && f.sexo && f.sexo !== e.sexo && !bebe(f.idade) && !bebe(e.idade)) eixos.push('sexo')
  if (gente && e.idade && f.idade) { const jovem = desenho && f.idade[1] === 1; if (Math.max(f.idade[0] - e.idade[1], e.idade[0] - f.idade[1]) >= (jovem ? 3 : 2)) eixos.push('idade') }
  return eixos
}
/** A figura que ninguém do elenco é, mas que a própria cena pede ("the boy looks at the lion", "her mother hugs her"): está lá porque foi escrita, e não prova troca. Palavra de grupo ("people", "a crowd") não explica ninguém. */
function citada(f: Figura2612, texto: string, esperados: ReadonlyArray<Esperado2612>): boolean {
  if (f.ser !== null && f.ser !== 'human') return PALAVRAS.some(([p, seres]) => p !== GENTE && seres.some((s) => combina(s, f.ser as Ser2612)) && inteira(p).test(texto))
  return [...texto.matchAll(inteira(GENTE, 'giu'))].map((m) => m[0].toLowerCase()).some((w) => {
    const papel = IDADE_DO_PAPEL.find(([p]) => inteira(p).test(w)), sexo = inteira(ELA).test(w) ? 'female' : inteira(ELE).test(w) ? 'male' : null
    return (!!papel || !!sexo) && !esperados.some((e) => inteira(w.replace(/s$/, '')).test(e.palavras)) && !difere2612(f, { seres: ['human'], sexo, idade: papel?.[1] ?? null }).length
  })
}
export interface Falta2612 { nome: string; eixos: EixoDaFigura2612[]; visto: string }
/**
 * Quem deveria estar na foto e foi trocado. A troca pede prova: tirando quem é de alguém, ninguém na foto é ele E sobra alguém no lugar, que é uma das figuras principais (uma por personagem da cena) ou um bicho/criatura, e que
 * a cena não pediu. Coadjuvante de costas, figurante a mais ou personagem que só não aparece = passa. Foto vazia, com o plano citando a pessoa = "ausente".
 */
export function quemFalta2612(v: FigurasVistas2612, esperados: ReadonlyArray<Esperado2612>, cena: { mostra: string; fala?: string } = { mostra: '' }, desenho = false): Falta2612[] {
  const { figuras } = v, texto = `${cena.mostra} ${cena.fala ?? ''}`.replace(RACA_DE_CAO, ' dog ')
  if (!figuras || !esperados.length) return []
  const cita = (e: Esperado2612) => inteira('he|she|him|her|his|hers|they|them').test(cena.mostra) || e.chamado.some((w) => inteira(w).test(cena.mostra))
  if (!figuras.length) return esperados.filter((e) => !!e.seres && !e.seres.some((s) => CORINGA.has(s) || s === 'thing') && cita(e)).map((e) => ({ nome: e.nome, eixos: ['ausente'], visto: '' }))
  // cada figura é de uma pessoa só: "a moça e o rapaz" com duas moças na foto deixa uma sobrando, e o rapaz faltando
  const dono: Array<number | null> = figuras.map(() => null)
  const acha = (e: number, olhadas: Set<number>): boolean => figuras.some((f, i) => {
    // adulto atrás de duas ou mais figuras maiores é figurante: a moça no fundo da rua não é a personagem, que virou um rapaz. O bebê no colo dos pais é pequeno e é ele
    if (olhadas.has(i) || (f.ser === 'human' && i > esperados.length && (f.idade?.[1] ?? 3) >= 3) || difere2612(f, esperados[e], desenho).length) return false
    olhadas.add(i)
    if (dono[i] !== null && !acha(dono[i] as number, olhadas)) return false
    dono[i] = e
    return true
  })
  const faltando = esperados.filter((_, e) => !acha(e, new Set())), sobras = figuras.map((f, i) => ({ f, i })).filter(({ f, i }) => dono[i] === null && !citada(f, texto, esperados))
  return faltando.flatMap((e) => {
    // uma coisa ("the star") pode estar no céu sem o modelo contá-la como figura: só a figura principal prova a troca
    const [perto] = sobras.filter(({ f, i }) => (e.seres?.includes('thing') ? i === 0 : i < esperados.length || (f.ser !== null && f.ser !== 'human'))).map(({ f }) => ({ f, eixos: difere2612(f, e, desenho) })).filter((x) => x.eixos.length).sort((a, b) => a.eixos.length - b.eixos.length)
    return perto ? [{ nome: e.nome, eixos: perto.eixos, visto: dizFigura2612(perto.f) }] : []
  })
}

// ═══ Para o conferente da foto (criticoStill.ts, que não importa nada) ═══
/** O que o conferente recebe: a pergunta que entra no pedido e quem lê a resposta. */
export interface QuemNaFoto2612 { pergunta: string; ler: (raw: string, desenhado: boolean) => { faltam: Falta2612[]; coladas: boolean; corpoProprio: boolean; meioLivre: boolean; motivo: string } }
/** A cena que mostra a pessoa em outra idade ("young Nadia", "forty years later", "as a child"): ali a idade não julga. */
const OUTRA_IDADE = /(?<![\p{L}-])(?:[Yy]oung(?:er)?|[Oo]ld(?:er)?|[Aa]ged|[Ee]lderly|[Tt]eenage|[Ll]ittle|[Bb]aby)\s+(?=\p{Lu})|(?<!\p{L})(?:(?:years?|decades?)\s+(?:later|earlier|ago|before)|[Ff]lashbacks?|childhood|as\s+an?\s+(?:(?:young|little|small|old)\s+)?(?:child|kid|boy|girl|baby|teen\p{L}*|adult)|when\s+(?:he|she)\s+was|grown\s+(?:up|old))(?!\p{L})/u
/** Quem deveria estar nesta foto. Sem elenco na cena = nada muda no pedido. `lidas` = o que a folha de cada um mostrou, quando foi lida e aceita. */
export function quemNaFoto2612(elenco: ReadonlyArray<FichaLida2612>, cena: { mostra: string; fala?: string }, lidas: ReadonlyMap<string, Figura2612 | null> | null = null, sexoDoNome: (nome: string) => 'man' | 'woman' | null = () => null): { quem?: QuemNaFoto2612; olhar?: Record<string, never> } {
  if (!elenco.length) return {}
  const outraIdade = OUTRA_IDADE.test(`${cena.mostra} ${cena.fala ?? ''}`), esperados = elenco.map((f) => comFolha2612(esperadoDoTexto2612(f, sexoDoNome(f.nome)), lidas?.get(f.nome))).map((e) => (outraIdade ? { ...e, idade: null } : e))
  return { olhar: {}, quem: { pergunta: PERGUNTA_DA_FOTO_2612, ler: (raw, desenhado) => {
    const v = lerFiguras2612(raw), faltam = quemFalta2612(v, esperados, cena, desenhado)
    // a frase que a foto nova lê ("instead of X", "missing X") para pedir X com força
    const motivo = faltam.map((x) => { const diz = esperados.find((e) => e.nome === x.nome)?.diz || 'the character of the story'; return x.visto ? `the picture shows ${x.visto} instead of ${diz}` : `missing ${diz}` }).join('; ')
    return { faltam, coladas: (v.imagens ?? 0) >= 2, corpoProprio: esperados.some((e) => e.corpoProprio), meioLivre: !desenhado && esperados.some((e) => meioNaoJulga2612(e, v.figuras?.[0]?.ser ?? null)), motivo }
  } } }
}

// ═══ De quem a folha sai, depois das fotos ═══
/** A foto serve de reserva para a cena que perdeu a dela? Existe, e o conferente não a reprovou. A que ele não conseguiu ler serve, como antes. */
export const reservaServe2612 = (url: string | null | undefined, cena: number, relatos: ReadonlyArray<{ cena: number; tentativas: ReadonlyArray<{ url: string | null; veredito: string | null }> }>): boolean =>
  !!url && !relatos.some((r) => r.cena === cena && r.tentativas.some((t) => t.url === url && t.veredito === 'FAIL'))
type RelatoComFalta = { tentativas: ReadonlyArray<{ veredito: string; faltam?: ReadonlyArray<{ nome: string; eixos: readonly string[] }> }> }
/** A mesma pessoa trocada em duas cenas: a folha DELA sai, e só ela. A folha que foi lida e bateu com o texto não sai por causa das fotos, e a foto em que ela só não aparece não diz nada da folha. */
export function folhasQueSaem2612(cenas: ReadonlyArray<{ precisa: boolean; relato: RelatoComFalta }>, aceitas: ReadonlySet<string>, minimo = 2): Set<string> {
  const vezes = new Map<string, number>()
  for (const { precisa, relato } of cenas) if (precisa) for (const nome of new Set(relato.tentativas.flatMap((t) => (t.veredito === 'FAIL' ? (t.faltam ?? []).filter((x) => !x.eixos.includes('ausente')).map((x) => x.nome) : [])))) vezes.set(nome, (vezes.get(nome) ?? 0) + 1)
  return new Set([...vezes].filter(([nome, n]) => n >= minimo && !aceitas.has(nome)).map(([nome]) => nome))
}
/** As fotos com personagem de um filme, para o evento: quantas foram olhadas, quantas reprovaram na primeira vez, e por quê. */
export function fotosPorMotivo2612(relatos: ReadonlyArray<{ veredito: string; problemas: readonly string[] }>): { fotos_vistas: number; fotos_reprovadas: number; fotos_reprovadas_por_motivo: Record<string, number> } {
  const vistas = relatos.filter((r) => r.veredito === 'PASS' || r.veredito === 'FAIL'), ruins = vistas.filter((r) => r.veredito === 'FAIL'), porMotivo: Record<string, number> = {}
  for (const r of ruins) for (const p of new Set(r.problemas)) porMotivo[p] = (porMotivo[p] ?? 0) + 1
  return { fotos_vistas: vistas.length, fotos_reprovadas: ruins.length, fotos_reprovadas_por_motivo: porMotivo }
}
