// KINEO-BICHO-FALA-2412 — etapa 1 do personagem de desenho que fala: UM personagem por filme (bicho, criatura, máquina, objeto ou gente desenhada), para todos desde 24/12 (dono: "Pode abrir").
// O que mora aqui: a chave própria, quem não é gente (com a espécie), a trava de filhote, a aparência e a voz de cada um. Puro: sem rede, sem banco.
// A chave da folha do desenho (DESENHO_FICHA_ROTA_0312) deixou de abrir a fala: as duas abrem separadas.
import { contaDaCasaExata } from '@/lib/internalAccounts'

export type ModoBichoFala2412 = 'off' | 'internal' | 'public'
/** 'public' = todos. 'internal' = só a lista EXATA da casa. 'off', e o cliente em 'internal' = o filme e a tela de antes, byte a byte. Desfazer = 'internal'. */
export const BICHO_FALA_2412: ModoBichoFala2412 = 'public'
export const bichoFalaLigado2412 = (email: string | null | undefined, modo: ModoBichoFala2412 = BICHO_FALA_2412): boolean =>
  modo === 'public' || (modo === 'internal' && contaDaCasaExata(email))
/** KINEO-DESENHO-FALA-PUBLICO-2412 — quem não é gente fala NESTE filme? O cliente, só no desenho; em filme de foto só a casa (nunca passou por prova paga). */
export const bichoNoFilme2412 = (email: string | null | undefined, desenhado: boolean, modo: ModoBichoFala2412 = BICHO_FALA_2412): boolean =>
  bichoFalaLigado2412(email, modo) && (desenhado || contaDaCasaExata(email))
/** Etapa 2 (dois personagens com bicho no mesmo filme): fechada para todos. */
export type ModoDoisComBicho2412 = 'off' | 'public'
export const DOIS_COM_BICHO_2412: ModoDoisComBicho2412 = 'off'

// ── quem não é gente: palavra no singular, lista fechada. As cinco primeiras são a lista de sempre do escritor; as "novas" só valem com a chave.
const ANIMAIS = 'puppy kitten kitty cub foal duckling chick piglet calf fawn joey hatchling lamb cat dog fox owl bear wolf rabbit bunny hare mouse rat bird parrot crow raven eagle hawk falcon pigeon dove duck goose swan chicken hen rooster cow bull ox horse pony donkey mule goat sheep ram pig hog boar camel llama alpaca elephant lion lioness tiger leopard cheetah panther jaguar cougar puma lynx giraffe zebra hippo hippopotamus rhino rhinoceros monkey gorilla ape chimp chimpanzee orangutan baboon sloth koala kangaroo wallaby panda raccoon squirrel chipmunk hedgehog badger otter beaver deer stag moose elk reindeer bat frog toad turtle tortoise snake serpent lizard gecko iguana chameleon crocodile alligator dinosaur fish goldfish shark whale dolphin octopus squid crab lobster shrimp jellyfish starfish seal walrus penguin snail slug ant bee bumblebee wasp butterfly moth spider beetle ladybug caterpillar worm grasshopper cricket firefly dragonfly mosquito flamingo peacock pelican seagull gull toucan ostrich emu vulture woodpecker hummingbird robin sparrow canary turkey yak bison buffalo hamster gerbil ferret mole skunk porcupine armadillo platypus lemur meerkat hyena coyote jackal mongoose weasel stoat'
const CRIATURAS = 'dragon unicorn griffin gryphon phoenix troll goblin ogre ghost monster alien yeti kraken golem sphinx'
const MAQUINAS = 'robot droid computer car truck train locomotive plane airplane jet rocket spaceship ship boat submarine tractor bus bike bicycle scooter drone toaster kettle teapot cup mug lamp clock phone telephone radio television fridge refrigerator oven microwave vacuum chair table sofa couch bed pillow book pencil pen crayon sock shoe boot hat umbrella key door window mirror candle balloon ball kite'
const COMIDA_E_PLANTA = 'cactus sunflower flower rose daisy tulip tree oak pine mushroom leaf seed carrot potato tomato apple banana lemon pear cookie cupcake cake donut doughnut pizza taco egg cheese bread loaf sandwich'
const NATUREZA = 'moon sun star planet comet cloud raindrop snowflake snowman volcano mountain river ocean wave wind stone pebble'
const ANIMAIS_NOVOS = 'anteater ostrich tapir warthog wombat dingo opossum possum gopher groundhog marmot vole shrew newt salamander toucan cockatoo cockatiel macaw parakeet budgie magpie heron stork crane pheasant partridge quail turkey cassowary kiwi puffin albatross salmon trout tuna clownfish pufferfish seahorse stingray eel manatee narwhal orca oyster clam mussel scorpion centipede cockroach termite ladybird poodle bulldog labrador retriever corgi pug husky dachshund chihuahua terrier beagle hound tomcat stallion mare bullfrog'
const CRIATURAS_NOVAS = 'skeleton zombie mummy vampire werewolf witch wizard demon gargoyle gnome elf fairy genie leprechaun minotaur centaur mermaid scarecrow pegasus cyclops hydra kelpie imp goblin'
const MAQUINAS_NOVAS = 'android cyborg laptop tablet printer camera blender mixer dishwasher washer dryer heater fan radiator lantern flashlight lightbulb bulb guitar piano violin drum trumpet backpack suitcase wallet coin spoon fork knife plate bowl pan pot bottle glass jar toothbrush toothpaste soap sponge towel blanket broom mop bucket hammer screwdriver wrench scissors stapler notebook envelope mailbox sofa armchair clock watch ring crown sword shield anchor compass helicopter motorcycle van taxi ambulance puppet toy statue gingerbread'
const COMIDA_E_PLANTA_NOVAS = 'strawberry blueberry raspberry blackberry cherry grape orange lime peach plum apricot mango papaya pineapple coconut watermelon melon kiwi fig avocado olive cucumber zucchini eggplant broccoli cauliflower cabbage lettuce spinach onion garlic pepper chili radish beet turnip pumpkin squash corn pea bean peanut walnut almond acorn chestnut pretzel croissant bagel muffin waffle pancake burger hamburger hotdog fries popcorn sushi burrito noodle dumpling meatball sausage bacon steak butter marshmallow candy lollipop chocolate brownie pie fern bamboo palm bonsai dandelion orchid lily'
const NATUREZA_NOVA = 'asteroid meteor galaxy rainbow lightning tornado hurricane iceberg glacier island waterfall lake rock boulder crystal diamond'
const jogo = (...t: string[]): Set<string> => new Set(t.join(' ').split(' '))
/** A lista de sempre do escritor: decide quem é "bicho ou objeto" no filme do cliente. Não cresce aqui, para o filme do cliente não mudar. */
export const NAO_HUMANO_2511: ReadonlySet<string> = jogo(ANIMAIS, CRIATURAS, MAQUINAS, COMIDA_E_PLANTA, NATUREZA)
const GRUPOS: ReadonlyArray<readonly [GrupoDeQuemFala2412, ReadonlySet<string>]> = [
  ['animal', jogo(ANIMAIS, ANIMAIS_NOVOS)], ['criatura', jogo(CRIATURAS, CRIATURAS_NOVAS)], ['maquina', jogo(MAQUINAS, MAQUINAS_NOVAS)],
  ['comida', jogo(COMIDA_E_PLANTA, COMIDA_E_PLANTA_NOVAS)], ['natureza', jogo(NATUREZA, NATUREZA_NOVA)]]
export type GrupoDeQuemFala2412 = 'animal' | 'criatura' | 'maquina' | 'comida' | 'natureza'
const IRREGULAR: Record<string, string> = { mice: 'mouse', geese: 'goose', cacti: 'cactus', oxen: 'ox', wolves: 'wolf', leaves: 'leaf', loaves: 'loaf', octopi: 'octopus', calves: 'calf', knives: 'knife', elves: 'elf', werewolves: 'werewolf' }
const grupoDaPalavra = (w: string): GrupoDeQuemFala2412 | null => GRUPOS.find(([, g]) => g.has(w))?.[0] ?? null
/** A palavra no singular e o grupo dela, ou null (não é bicho, criatura nem objeto da lista). */
export function naoHumano2412(palavra: string): { palavra: string; grupo: GrupoDeQuemFala2412 } | null {
  const w = palavra.toLowerCase().replace(/['’]s$/, ''), formas = [w, IRREGULAR[w], w.replace(/ies$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, '')]
  for (const f of formas) { const grupo = f ? grupoDaPalavra(f) : null; if (f && grupo) return { palavra: f, grupo } }
  return null
}
const palavrasDe = (t: string): string[] => t.match(/[\p{L}'’]+/gu) ?? []
/** "a mouse chef" e "a fox detective" são o bicho; "a dog trainer", "a ship captain" e "a lion man" são gente. */
const GENTE_QUE_LIDA_COM = /^(?:trainer|walker|groomer|breeder|catcher|sitter|keeper|owner|lover|whisperer|hunter|doctor|vet|veterinarian|farmer|driver|captain|pilot|rider|jockey|tamer|handler|herder|seller|vendor|dealer|rescuer|charmer|watcher|merchant|slayer|buster|expert|photographer|\p{L}*(?:man|woman|monger)|lady|guy|mother|father|mom|dad|grandm\p{L}+|grandp\p{L}+|aunt|uncle)s?$/iu
/** "a robot waiter" é o robô; "a robot engineer" é a pessoa que faz robôs. */
const GENTE_QUE_FAZ_ROBO = /^(?:engineer|scientist|mechanic|builder|maker|designer|inventor|programmer|technician|repair\p{L}*|teacher|professor)s?$/iu
export const bichoComOficio2412 = (papel: string): boolean => {
  const ws = palavrasDe(papel), ultima = ws.pop() ?? '', antes = naoHumano2412(ws.pop() ?? '')
  if (!antes || GENTE_QUE_LIDA_COM.test(ultima)) return false
  return antes.grupo === 'animal' || antes.grupo === 'criatura' || (/^(?:robot|droid|android|cyborg)$/.test(antes.palavra) && !GENTE_QUE_FAZ_ROBO.test(ultima))
}
export const citaNaoHumano2412 = (texto: string): boolean => palavrasDe(texto).some((w) => naoHumano2412(w) !== null)

// ── filhote não fala: o nome do filhote, "baby", e também "little", "small" e "young" colados nele. Na dúvida, não fala.
const FILHOTE = '(?:pupp(?:y|ies)|pups?|kittens?|kitt(?:y|ies)|cubs?|foals?|colts?|fill(?:y|ies)|ducklings?|chicks?|piglets?|cal(?:f|ves)|fawns?|joeys?|hatchlings?|lambs?|kids?|goslings?|cygnets?|tadpoles?|owlets?|eaglets?|whelps?|seedlings?|saplings?|' +
  'bab(?:y|ies)|infants?|newborns?|(?:newly|just)[\\s-]+(?:hatched|born)|juniors?|juveniles?|teen\\p{L}*|adolescents?|children|child|boys?|girls?|sons?|daughters?|students?|pupils?|little|small|tiny|teeny|wee|young(?:er|est|ster)?|orphan(?:ed|s)?)'
const FILHOTE_RE = new RegExp('(?<![\\p{L}])' + FILHOTE + '(?![\\p{L}])', 'iu')
export const dizFilhote2412 = (texto: string): boolean => FILHOTE_RE.test(texto)
/** O que a ideia diz DELE: no trecho antes ("a baby fox"), colado ("a fox cub") ou logo depois ("a fox, still a cub", "a fox who is just a baby"), e os pais dele. */
export function filhoteNaIdeia2412(ideia: string, trecho: string, papel: string): boolean {
  if (dizFilhote2412(trecho) || dizFilhote2412(papel)) return true
  const p = '(?<![\\p{L}\\p{N}])' + papel.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + '(?:s|es)?'
  const nome = '(?:\\s+(?:named|called)\\s+\\p{Lu}[\\p{L}\'’-]*)?'
  return new RegExp(p + '[\\s-]+' + FILHOTE + '(?![\\p{L}])', 'iu').test(ideia)
    || new RegExp(p + nome + '\\s*(?:[,(—–]\\s*|\\s(?:(?:who|that)\\s+)?(?:is|was)\\s+)(?:(?:still|just|only|barely|really)\\s+)*(?:(?:an?|the)\\s+)?(?:[\\p{L}-]+\\s+){0,2}?' + FILHOTE + '(?![\\p{L}])', 'iu').test(ideia)
    || /(?<![\p{L}])(?:its|his|her|their)\s+(?:mom|mommy|mum|mummy|mother|father|dad|daddy|parents)(?![\p{L}])/iu.test(ideia)
}

/** A cena que só acontece na infância, mesmo sem dizer "filhote": 1º dia de aula, 1º dente, aniversário até os 17, recreio. */
const ORDINAL_DE_MENOR = '(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|1st|2nd|3rd|(?:[4-9]|1[0-7])th)'
const INFANCIA_RE = new RegExp('(?<![\\p{L}\\p{N}])(?:first\\s+days?\\s+(?:of|at|in)\\s+(?:\\p{L}+\\s+){0,2}(?:school|class|daycare)|(?:first|baby|milk|loose)\\s+(?:tooth|teeth)|tooth\\s+fairy|first\\s+(?:steps|words?)|' +
  ORDINAL_DE_MENOR + '[\\s-]+(?:birthday|grade(?:r|rs)?)|(?:goes|go|going|went|walks|walking|off|back)\\s+to\\s+school|(?:after|at)\\s+school|school\\s+(?:bus|play|yard|bully|bullies)|recess|playgrounds?|classmates?|learn(?:s|ing)?\\s+to\\s+(?:walk|talk|fly|swim|read|crawl|hunt)|(?:grow|grows|growing)\\s+up|bedtime)(?![\\p{L}])', 'iu')
/** Palavra que lembra criança, escola ou criação de filho em qualquer lugar da ideia. Brinquedo, boneca e Papai Noel ficam de fora: são personagens de desenho. */
const LEMBRA_MENOR_RE = new RegExp('(?<![\\p{L}\\p{N}])(?:kindergart\\p{L}*|pre-?school\\p{L}*|nurser(?:y|ies)|daycare|pediatric\\p{L}*|puberty|homework|class(?:es|room|rooms|mates?)?|school\\p{L}*|college|campus|students?|pupils?|freshm[ae]n|sophomores?|prom|(?:boy|girl|cub)\\s+scouts?|cadets?|apprentices?|interns?|trainees?|' +
  'grandsons?|granddaughters?|grandchild\\p{L}*|grandkid\\p{L}*|nephews?|nieces?|stepsons?|stepdaughters?|god(?:son|daughter|child)\\p{L}*|orphan\\p{L}*|foster|adopt\\p{L}*|babysit\\p{L}*|nann(?:y|ies)|custody|tucks?\\s+in|crib|cradle|stroller|crayons?|sandbox|playdate|sleepover|lullab\\p{L}*|lemonade\\s+stand|trick[\\s-]or[\\s-]treat\\p{L}*|' +
  '(?:little|small|tiny|wee|baby|young(?:er|est)?|kid)\\s+(?:\\p{L}+\\s+)?(?:ones?|brothers?|sisters?|siblings?|twins?|friends?|partners?|neighbou?rs?|strangers?|cousins?|guys?|man|men|woman|women|lad(?:y|ies)|fellas?|person|people))(?![\\p{L}])', 'iu')
export const cenaDeInfancia2412 = (texto: string): boolean => INFANCIA_RE.test(texto) || LEMBRA_MENOR_RE.test(texto)

/** A fala que soa de criança ("Mom, look!", "my tooth fell out", "when I grow up"): o filme não sai falado. */
const FALA_DE_CRIANCA = new RegExp('(?<![\\p{L}\\p{N}])(?:mommy|mummy|daddy|(?:tooth|teeth)\\s+(?:just\\s+)?fell|fell\\s+out|my\\s+(?:first\\s+)?(?:tooth|teeth|toys?|teacher|homework|class|crayons?|babysitter|bedtime)|homework|bedtime|recess|when\\s+I(?:\\s+grow|[\'’]m)\\s+(?:up|big|older)|grown-?ups?)(?![\\p{L}\\p{N}])' +
  '|(?:^|[.!?,:\\n]\\s*)(?:mom|mum|mama|dad|papa|grandma|grandpa|granny|teacher|miss)\\s*[,!?.]', 'imu')
export const soaDeCrianca2412 = (roteiro: string): boolean => FALA_DE_CRIANCA.test(roteiro)

/** Um nome próprio que a ideia não prende a um bicho nem a um adulto ("a fox tells Mia about a shell"): Mia pode ser criança. Na dúvida, não fala. Valem o nome colado
 *  em quem é bicho ou adulto ("a fox named Rusty", "Rusty the fox"), a cidade depois de "in/at/near" e palavras de estilo, de povo e de calendário. */
const NOME = "\\p{Lu}[\\p{L}'’-]*"
const NAO_E_NOME = /^(?:I|AI|TV|DIY|UFO|USA|US|UK|NYC|LA|OK|CGI|Pixar|Disney|DreamWorks|Dreamworks|Ghibli|Anime|Cartoon|Short|Shorts|YouTube|TikTok|Reel|Reels|Instagram|English|American|British|French|German|Italian|Spanish|Mexican|Greek|Irish|Scottish|Russian|Japanese|Chinese|Korean|Indian|Egyptian|Viking|Victorian|Arctic|Antarctic|Earth|Mars|Venus|Jupiter|Saturn|Christmas|Halloween|Easter|Thanksgiving|Valentine|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|January|February|July|September|October|November|December)$/u
/** Bicho, flor e fruta que também é nome de menina ou de menino: sozinho no começo da frase, conta como nome. */
const NOME_DE_GENTE_TAMBEM = /^(?:lily|rose|daisy|violet|olive|ivy|robin|jay|amber|ruby|pepper|ginger|star|river|basil|jasmine|iris|poppy|holly|hazel|willow|cherry|clementine|berry|sky|leo|dash|ash|coral|pearl|opal|crystal|fern|sage|lark|wren|birdie|bunny|kitty|teddy|bear|buck|colt|drake|jack|rocky|cliff|rock|stone|heath|forest|brook|dawn|melody|harmony|angel|marina|gem|jewel|diamond|cricket|bee|bird|peach|plum|apple|olive|pip|herb|reed|oak|ash|rain|storm|breeze|summer|autumn|winter|venus|luna)$/iu
const COMECA_FRASE = /^(?:A|An|The|This|That|These|Those|Two|Three|One|Some|Every|Each|My|Our|Your|His|Her|Its|Their|It|He|She|They|We|You|When|After|Before|While|Until|Once|At|In|On|By|For|From|With|Without|Inside|Outside|Under|Near|Behind|Deep|Late|Early|How|Why|What|Where|Who|If|Imagine|Make|Create|Tell|Show|Write|Generate|Animate|Film|Video|Scene|Episode|Story|Style|There|Then|But|And|So|Now|Meanwhile|Suddenly|Finally|Only)$/u
export function nomeSolto2412(ideia: string, ehAdulto: (palavra: string) => boolean): boolean {
  const seguro = (w: string | undefined): boolean => !!w && (naoHumano2412(w) !== null || ehAdulto(w))
  const nomes = new Set<string>()
  for (const m of ideia.matchAll(new RegExp('(\\p{L}+)(?:,?\\s+(?:is\\s+)?(?:named|called)\\s+|,\\s*|\\s+)(' + NOME + '(?:\\s+' + NOME + ')?)', 'gu'))) if (seguro(m[1]) && !/^\p{Lu}/u.test(m[1])) m[2].split(/\s+/).forEach((n) => nomes.add(n))
  for (const m of ideia.matchAll(new RegExp('(' + NOME + ')(?:,\\s*|\\s+)(?:the|an?)\\s+(?:\\p{L}+\\s+){0,3}?(\\p{L}+)', 'gu'))) if (seguro(m[2])) nomes.add(m[1])
  const semLugar = ideia.replace(new RegExp('(?<![\\p{L}])(?:in|at|near)\\s+(?:the\\s+)?' + NOME + '(?:\\s+' + NOME + ')*(?![\\p{L}\'’])', 'gu'), (m) => (/['’]s?$/u.test(m) ? m : ' '))
  return semLugar.split(/[.!?:;\n"“”|]+/).some((frase) => (frase.match(/[\p{L}\p{N}'’-]+/gu) ?? []).some((w, i, ws) => {
    const limpo = w.replace(/['’]s?$/u, '')
    if (!/^\p{Lu}/u.test(limpo) || nomes.has(limpo) || NAO_E_NOME.test(limpo)) return false
    if (i > 0) return !/^(?:an?|the)$/iu.test(ws[i - 1]) // "the Moon", "a Roman robot"; "visits Lily" é nome, mesmo sendo flor
    // no começo da frase todo mundo tem maiúscula: valem palavra de começo, bicho que não é nome de gente e adjetivo colado no bicho ("Grumpy owl")
    return !(COMECA_FRASE.test(limpo) || (seguro(limpo) && !NOME_DE_GENTE_TAMBEM.test(limpo)) || (adjetivo(limpo) && seguro(ws.slice(1, 4).find((x) => !adjetivo(x)))))
  }))
}

/** Desenho famoso: nem com o nome sozinho, nem com o nome comum ao lado da espécie ("a duck called Donald"). Só no modo de um personagem: a lista do cliente não muda. */
const DESENHO_FAMOSO = new RegExp('(?<![\\p{L}\\p{N}])(?:' + ['mickey', 'minnie mouse', 'donald duck', 'daisy duck', 'daffy', 'scrooge mcduck', 'bugs bunny', 'roger rabbit', 'peter rabbit', 'judy hopps', 'nick wilde', 'simba', 'mufasa', 'pumbaa', 'baloo', 'bambi', 'dumbo', 'finding nemo', 'winnie[\\s-]+the[\\s-]+pooh', 'pooh', 'tigger', 'eeyore', 'paddington', 'kung fu panda', 'puss in boots', 'scooby(?:[\\s-]+doo)?', 'snoopy', 'garfield', 'tweety', 'felix the cat', 'hello kitty', 'peppa', 'bluey', 'olaf', 'wall[\\s-]?e', 'optimus prime', 'megatron', 'r2[\\s-]?d2', 'c[\\s-]?3po', 'baymax', 'toothless', 'minions?', 'grinch', 'smurfs?', 'jack skellington', 'sponge\\s?bob', 'squidward', 'patrick star', 'kermit', 'miss piggy', 'groot', 'yoda', 'gollum', 'dobby', 'chewbacca', 'ratatouille', 'stuart little', 'mike wazowski', 'lightning mcqueen', 'buzz lightyear', 'shrek', 'pikachu', 'pok[eé]mon', 'totoro', 'sonic the hedgehog', 'knuckles the echidna', 'charizard', 'godzilla', 'king kong', 'bender rodriguez', 'gumball', 'my little pony', 'paw patrol', 'marge simpson', 'homer simpson'].join('|') + ')(?![\\p{L}\\p{N}])', 'iu')
const PARES_FAMOSOS: ReadonlyArray<readonly [RegExp, string]> = [[/\b(?:Donald|Daisy|Howard)\b/, 'duck'], [/\b(?:Bugs|Judy|Roger|Peter|Thumper)\b/, 'rabbit bunny hare'], [/\b(?:Tom|Sylvester|Felix|Salem)\b/, 'cat'], [/\b(?:Jerry|Minnie|Remy|Stuart)\b/, 'mouse rat'],
  [/\b(?:Pluto|Goofy|Brian|Toto)\b/, 'dog'], [/\b(?:Nala|Scar|Alex|Aslan)\b/, 'lion'], [/\b(?:Nemo|Dory|Marlin)\b/, 'fish clownfish'], [/\b(?:Po)\b/, 'panda'], [/\b(?:Yogi|Winnie|Ted)\b/, 'bear'], [/\b(?:Porky|Peppa)\b/, 'pig'], [/\b(?:Bender|Bumblebee)\b/, 'robot'],
  [/\b(?:Rocket)\b/, 'raccoon'], [/\b(?:Casper)\b/, 'ghost'], [/\b(?:Sebastian)\b/, 'crab'], [/\b(?:Mushu|Spyro|Smaug|Drogon)\b/, 'dragon'], [/\b(?:Sid)\b/, 'sloth'], [/\b(?:Woody)\b/, 'woodpecker'], [/\b(?:Sonic)\b/, 'hedgehog'], [/\b(?:Kaa)\b/, 'snake'], [/\b(?:Timon)\b/, 'meerkat']]
export const desenhoFamoso2412 = (texto: string): boolean => {
  if (DESENHO_FAMOSO.test(texto)) return true
  const especies = new Set(palavrasDe(texto).map((w) => naoHumano2412(w)?.palavra).filter(Boolean))
  return PARES_FAMOSOS.some(([nome, quais]) => nome.test(texto) && quais.split(' ').some((q) => especies.has(q)))
}

// ── a personalidade que a própria ideia escreve ("an old and grumpy owl"): entra na aparência e manda na voz, acima do jeito da espécie.
const IDOSO = /(?<![\p{L}])(?:old|older|elderly|ancient|retired)(?![\p{L}])/iu
const JEITOS: ReadonlyArray<readonly [RegExp, string, string]> = [
  [/^(?:grumpy|cranky|grouchy|crabby|bitter)$/i, 'gruff', 'grumpy and short-tempered'], [/^(?:angry|furious|mad|fierce)$/i, 'rough', 'angry and sharp'],
  [/^(?:evil|wicked|villain|villainous|sinister|scary|creepy)$/i, 'dark', 'cold and menacing'], [/^(?:sleepy|lazy|tired|bored)$/i, 'low', 'lazy and slow'],
  [/^(?:shy|timid|quiet)$/i, 'soft', 'shy and hesitant'], [/^(?:nervous|anxious|scared|worried|paranoid)$/i, 'thin', 'nervous and fast'],
  [/^(?:sad|lonely|heartbroken|gloomy)$/i, 'soft', 'sad and slow'], [/^(?:clever|sly|cunning|sarcastic|ironic|sneaky)$/i, 'smooth', 'sly and ironic'],
  [/^(?:wise|calm|patient)$/i, 'calm', 'slow and wise'], [/^(?:proud|brave|bold|noble|royal)$/i, 'strong', 'proud and steady'],
  [/^(?:cheerful|happy|joyful|friendly|kind|optimistic)$/i, 'bright', 'cheerful and light'], [/^(?:funny|silly|goofy|clumsy|crazy|playful)$/i, 'bright', 'silly and playful'],
  [/^(?:giant|huge|big|massive|enormous)$/i, 'deep', 'heavy and slow']]
const COR_OU_CORPO = /^(?:old|older|elderly|ancient|retired|red|orange|yellow|green|blue|purple|pink|brown|black|white|gray|grey|golden|silver|striped|spotted|fluffy|furry|fat|skinny|tall|rusty|wooden|metal)$/i
const adjetivo = (w: string): boolean => COR_OU_CORPO.test(w) || JEITOS.some(([re]) => re.test(w))
/** Os adjetivos da ideia que descrevem quem fala, na ordem em que aparecem: antes do papel e logo depois dele ("who is old and grumpy"). */
export function adjetivosDaIdeia2412(ideia: string, trecho: string, papel: string): string[] {
  const p = papel.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')
  const depois = new RegExp('(?<![\\p{L}\\p{N}])' + p + '(?:s|es)?\\s*(?:,\\s*|\\s(?:who|that)\\s+(?:is|was)\\s+|\\s(?:is|was)\\s+)((?:[\\p{L}]+(?:,\\s*|\\s+)){0,4}[\\p{L}]+)', 'iu').exec(ideia)?.[1] ?? ''
  return [...new Set([...palavrasDe(trecho), ...palavrasDe(papel), ...palavrasDe(depois)].map((w) => w.toLowerCase()).filter(adjetivo))].slice(0, 3)
}

/** "Otter, an adult male otter with sleek brown fur and a red scarf": sem vírgula por dentro, a espécie por último, para o leitor do filme cortar no lugar certo.
 *  Sem aparência válida do modelo, um acessório fixo: a folha sempre recebe algo para repetir de um plano ao outro. */
export function apostoDoBicho2412(rotulo: string, papel: string, a: { genero: 'man' | 'woman' | null; traje: string; adjetivos: readonly string[] }): string {
  const traje = a.traje.replace(/(?<![\p{L}])(?:little|small|tiny|teeny|wee)\s+/giu, '') // o tamanho do acessório não é idade
  const ws = palavrasDe(papel.toLowerCase().split(/\s+(?:with|in|on|of|from|at)\s/)[0]), i = ws.map((w) => naoHumano2412(w) !== null).lastIndexOf(true), nh = naoHumano2412(ws[i] ?? '')
  const especie = nh?.palavra ?? ws[ws.length - 1] ?? 'character'
  const outras = ws.filter((w, k) => k !== i && !adjetivo(w)), adj = a.adjetivos.filter((w) => w !== especie)
  const adulto = nh?.grupo === 'animal' && !adj.some((w) => IDOSO.test(w)) ? ['adult'] : []
  const sexo = nh?.grupo === 'animal' && a.genero ? [a.genero === 'man' ? 'male' : 'female'] : []
  const miolo = [...adj, ...adulto, ...sexo, ...outras, especie].join(' ')
  return `${rotulo}, ${/^[aeiou]/i.test(miolo) ? 'an' : 'a'} ${miolo} with ${traje && !dizFilhote2412(traje) ? traje : 'a bright red scarf'}`
}
/** A cabeça do aposto: "Otter, an adult male otter with…" = "adult male otter". */
const cabecaDoAposto = (canonica: string): string => {
  const depois = canonica.replace(/^[^,]*,\s*/u, '').split(',')[0].replace(/^(?:a|an|the)\s+/iu, '')
  return depois.split(/\s+(?:with|in|on|of|from|at|who|that|wearing|holding|named|called)(?![\p{L}])/iu)[0].trim()
}
/** A espécie de quem fala pela ficha, só pela ÚLTIMA palavra da cabeça ("a dog trainer" é gente) e nunca quando há idade de gente escrita. null = trate como gente. */
export function especieDaFicha2412(canonica: string): { palavra: string; grupo: GrupoDeQuemFala2412; tipo: 'animal' | 'criatura' } | null {
  if (!canonica.includes(',') || /(?<![\p{N}])\d{1,3}[\s-]*(?:years?|yrs?)(?![\p{L}])/iu.test(canonica)) return null
  const nh = naoHumano2412(cabecaDoAposto(canonica).split(/\s+/).pop() ?? '')
  return nh ? { ...nh, tipo: nh.grupo === 'animal' ? 'animal' : 'criatura' } : null
}
/** Filhote ou pequeno na ficha de quem fala: o nome, a espécie e a cabeça do aposto (o "small" de um acessório não conta). */
export const fichaDeFilhote2412 = (f: { nome?: unknown; nucleo?: unknown; canonica?: unknown } | null | undefined): boolean =>
  dizFilhote2412([f?.nome, f?.nucleo, cabecaDoAposto(String(f?.canonica ?? ''))].map((x) => String(x ?? '')).join(' | '))

// ── a voz de cada um: [timbre, jeito]. Nunca sotaque, nunca nome de pessoa ou de personagem conhecido.
const ESPECIES: ReadonlyArray<readonly [string, string, string]> = [
  ['bear elephant lion tiger hippo hippopotamus rhino rhinoceros gorilla whale walrus bull ox bison buffalo yak moose dinosaur crocodile alligator shark dragon ogre troll golem yeti kraken minotaur cyclops truck train locomotive tractor ship oak tree volcano mountain ocean boulder', 'deep, warm', 'slow and heavy'],
  ['mouse rat vole shrew squirrel chipmunk hamster gerbil bird sparrow robin canary hummingbird parakeet budgie bee bumblebee ant ladybug butterfly firefly cricket grasshopper mosquito fairy', 'light, high', 'quick and lively'],
  ['fox crow raven magpie weasel stoat ferret coyote jackal snake serpent vampire', 'smooth', 'clever and ironic'],
  ['cat tomcat lynx panther leopard jaguar puma cougar cheetah sloth camel llama', 'dry, low', 'lazy and unimpressed'],
  ['dog poodle bulldog labrador retriever corgi pug husky dachshund chihuahua terrier beagle hound horse pony', 'warm, open', 'lively and eager'],
  ['owl turtle tortoise wizard sphinx moon', 'calm, mellow', 'slow and wise'],
  ['ghost skeleton zombie mummy scarecrow gargoyle', 'dry, hollow', 'playful and deadpan'],
  ['duck goose rooster hen chicken turkey parrot cockatoo macaw seagull gull pelican goblin imp', 'raspy, bright', 'loud and talkative']]
const GRUPO: Record<GrupoDeQuemFala2412, readonly [string, string]> = {
  animal: ['clear, warm, slightly raspy', 'playful and quick'], criatura: ['rich, unusual', 'theatrical'], maquina: ['light metallic', 'precise, with an even, marked rhythm'],
  comida: ['light, bright', 'cheerful and bouncy'], natureza: ['soft, wide', 'calm and slow'] }
/** A voz de quem não é gente. A palavra da ideia (na ficha) vence a espécie: "an old grumpy owl" soa velha e ranzinza, não sábia. */
export function vozDoBicho2412(f: { canonica?: unknown; genero?: unknown } | null | undefined): string {
  const canonica = String(f?.canonica ?? ''), e = especieDaFicha2412(canonica), cabeca = palavrasDe(cabecaDoAposto(canonica))
  const daEspecie = ESPECIES.find(([lista]) => lista.split(' ').includes(e?.palavra ?? ''))
  const jeito = cabeca.flatMap((w) => JEITOS.filter(([re]) => re.test(w))).slice(0, 2)
  const base = daEspecie ? [daEspecie[1], daEspecie[2]] : GRUPO[e?.grupo ?? 'animal']
  const metal = e?.grupo === 'maquina' && jeito.length ? 'light metallic, ' : ''
  const timbre = jeito.length ? metal + jeito[0][1] : base[0], ritmo = jeito.length ? jeito.map((j) => j[2]).join(', ') : base[1]
  const velho = IDOSO.test(cabeca.join(' ')), genero = f?.genero === 'man' ? " man's" : f?.genero === 'woman' ? " woman's" : ''
  return `speaks in a ${timbre} ${velho ? 'older' : 'adult'} cartoon${genero} voice, ${ritmo}${velho && !/slow/.test(ritmo) ? ', unhurried' : ''}`
}
