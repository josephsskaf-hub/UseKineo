// ═══ KINEO-ESPECIE-DO-BICHO-0212 — o QUE o personagem nomeado é, lido da ideia do cliente, chega à ficha ═══════════════════════════════
//
// Caso real (filme de teste T3, generation d87c98fd, 02/12, filme grátis de 15 s, look animated3d): a ideia dizia "Flippy, a little adventurous
// fish, discovers a colorful coral reef with his fish friends." e o NOSSO escritor devolveu um roteiro que só diz o nome ("Flippy's big find —
// a secret coral reef adventure awaits…"). O leitor do elenco (lib/cinematic/elencoSemantico, lê só o roteiro) pôs Flippy como gente com a ficha
// "Flippy, 's big find, exactly as the author wrote" (tipo 'humano', origem 'autor'); a trava do elenco canônico (elencoCanonico0112
// especieDoPersonagem, que lê pedido + roteiro) deveria ter trocado a ficha para o peixe, mas "fish" não está nas listas de espécies da folha
// (ESPECIES_DA_FOLHA) e o padrão não casou. A folha, os stills e o Gemini Omni desenharam uma raposa laranja nadando.
//
// Este módulo é PURO (sem rede, sem custo): dado o NOME PRÓPRIO de um personagem e o texto do pedido (ideia original + roteiro), devolve a
// espécie que o texto DIZ desse personagem, em inglês, ou null. Formas aceitas (todas fechadas, nada deduzido do nome):
//   EN  "Flippy, a little adventurous fish,"  ·  "Max, a golden retriever."  ·  "a shark named Bruce"  ·  "Luna the owl watches…"
//   PT  "Flippy, um peixinho aventureiro,"  ·  "um peixe chamado Flippy"  ·  "Bolota, o cachorrinho, …"
//   ES  "Flippy, un pececito aventurero,"  ·  "un pez llamado Flippy"
// Na dúvida, null (a ficha fica byte a byte a de hoje): nome com sobrenome (gente real: "Michael Phelps"), espécie com maiúscula (título/marca:
// "the Fish King"), adjetivo de gente ("the human fish"), expressão idiomática ("a night owl", "a loan shark", "a big fish"), duas espécies
// diferentes para o mesmo nome, palavra composta ("cachorro-quente"), e o "Name is a fish" (metáfora de nadador) nunca entra.
// Quem usa: elencoCanonico0112.especieDoPersonagem, como ÚLTIMA fonte (só quando as fontes de antes não acharam nada) — o resto da trava
// (ficha do bicho, âncoras de gente fora, descritor em todo plano, Kling 4/Gemini) já existe e passa a valer para estas espécies.
// Interruptor ESPECIE_DO_BICHO_0212: 'off' = a trava de antes, byte a byte. Guardião: scripts/test-especie-do-bicho-0212.mjs.
import { ESPECIES_DA_FOLHA } from '@/lib/cinematic/folhaDePersonagem'

export const MARCA_ESPECIE_DO_BICHO_0212 = 'KINEO-ESPECIE-DO-BICHO-0212'
export const ESPECIE_DO_BICHO_0212_VERSAO = 'especie_do_bicho_0212_v1'
export type ModoEspecieDoBicho0212 = 'off' | 'public'
export const ESPECIE_DO_BICHO_0212: ModoEspecieDoBicho0212 = 'public'
export const especieDoBichoLigada = (modo: ModoEspecieDoBicho0212 = ESPECIE_DO_BICHO_0212): boolean => modo === 'public'

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const escapaRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const ANTES = '(?<![\\p{L}\\p{N}])'
/** A espécie termina a palavra: nada de letra, número, apóstrofo ou hífen colado ("cachorro-quente", "fish's", "fishermen"). */
const DEPOIS = "(?![\\p{L}\\p{N}'’-])"

// ═══ 1. As espécies ═════════════════════════════════════════════════════════════════════════════════════════════════════
/** Bichos que a lista da folha não tem (o peixe do T3 e os seus vizinhos de conto infantil). Disjunta das listas da casa (o guardião confere). */
const BICHOS_NOVOS = [
  'fish', 'goldfish', 'clownfish', 'pufferfish', 'swordfish', 'catfish', 'shark', 'seahorse', 'starfish', 'jellyfish', 'stingray', 'lobster', 'shrimp', 'squid',
  'orca', 'manatee', 'narwhal', 'walrus', 'eel', 'axolotl',
  'bird', 'puffin', 'flamingo', 'peacock', 'pelican', 'seagull', 'gull', 'swan', 'goose', 'gosling', 'pigeon', 'crow', 'raven', 'sparrow',
  'hummingbird', 'ostrich', 'emu', 'toucan', 'woodpecker', 'kiwi bird',
  'kitty', 'pup', 'cub', 'fawn', 'foal', 'piglet', 'lamb', 'calf', 'ox', 'llama', 'alpaca', 'kangaroo', 'sloth', 'hippo', 'hippopotamus', 'rhino',
  'rhinoceros', 'gorilla', 'chimpanzee', 'chimp', 'orangutan', 'cheetah', 'leopard', 'jaguar', 'panther', 'lynx', 'moose', 'reindeer', 'bat', 'beaver',
  'badger', 'skunk', 'ferret', 'porcupine', 'armadillo', 'platypus', 'meerkat', 'lemur', 'mammoth', 'bison', 'buffalo', 'yak', 'chipmunk',
  'ant', 'ladybug', 'caterpillar', 'spider', 'snail', 'worm', 'dragonfly', 'firefly', 'grasshopper', 'beetle',
  'crocodile', 'alligator', 'chameleon', 'iguana', 'gecko', 'toad', 'tadpole', 'salamander', 'tortoise',
] as const
/** Raça de cachorro: a espécie vira "<raça> dog" ("Max, a golden retriever dog"). */
const RACAS = ['retriever', 'labrador', 'poodle', 'beagle', 'corgi', 'husky', 'bulldog', 'dachshund', 'chihuahua', 'terrier', 'spaniel', 'collie', 'dalmatian', 'pug', 'schnauzer', 'rottweiler', 'doberman', 'greyhound', 'pomeranian'] as const
/** Corpo de gente (bruxa, sereia, anjo…) segue gente — a mesma regra do elencoCanonico0112 (CORPO_DE_GENTE). */
const CORPO_DE_GENTE = new Set(['witch', 'wizard', 'giant', 'angel', 'elf', 'dwarf', 'vampire', 'genie', 'fairy', 'mermaid', 'werewolf', 'troll', 'gnome', 'goblin', 'zombie', 'demon', 'ghost'])
const DA_CASA_ANIMAIS = ESPECIES_DA_FOLHA.animais.split('|')
const DA_CASA_CRIATURAS = ESPECIES_DA_FOLHA.criaturas.split('|').filter((c) => !CORPO_DE_GENTE.has(c))
/** PT e ES (singular, diminutivo comum): a palavra do texto → a espécie em inglês. "gata"/"gatinha"/"gato" ficam FORA (gíria de gente bonita). */
const TRADUCAO_PT_ES: Record<string, string> = {
  // peixes e mar
  peixe: 'fish', peixinho: 'fish', pez: 'fish', pececito: 'fish', 'tubarão': 'shark', tubarao: 'shark', 'tiburón': 'shark', tiburon: 'shark',
  polvo: 'octopus', pulpo: 'octopus', baleia: 'whale', ballena: 'whale', golfinho: 'dolphin', 'delfín': 'dolphin', delfin: 'dolphin',
  tartaruga: 'turtle', tartaruguinha: 'turtle', tortuga: 'turtle', caranguejo: 'crab', cangrejo: 'crab', 'cavalo-marinho': 'seahorse', caballito: 'seahorse',
  // casa e fazenda
  cachorro: 'dog', cachorrinho: 'dog', 'cão': 'dog', 'cãozinho': 'dog', perro: 'dog', perrito: 'dog', filhote: 'puppy', cachorrito: 'puppy',
  gatito: 'kitten', coelho: 'rabbit', coelhinho: 'rabbit', conejo: 'rabbit', conejito: 'rabbit', cavalo: 'horse', caballo: 'horse', 'pônei': 'pony', poni: 'pony',
  porquinho: 'pig', cerdito: 'pig', ovelha: 'sheep', ovelhinha: 'sheep', oveja: 'sheep',
  pintinho: 'chick', pollito: 'chick', pato: 'duck', patinho: 'duck', patito: 'duck', hamster: 'hamster',
  // mato e selva
  urso: 'bear', ursinho: 'bear', oso: 'bear', osito: 'bear', raposa: 'fox', raposinha: 'fox', zorro: 'fox', rato: 'mouse', ratinho: 'mouse', 'ratón': 'mouse', raton: 'mouse',
  'leão': 'lion', leao: 'lion', 'leãozinho': 'lion', 'león': 'lion', leon: 'lion', tigre: 'tiger', elefante: 'elephant', elefantinho: 'elephant',
  macaco: 'monkey', macaquinho: 'monkey', mono: 'monkey', girafa: 'giraffe', jirafa: 'giraffe', zebra: 'zebra', lobo: 'wolf', lobinho: 'wolf',
  esquilo: 'squirrel', ardilla: 'squirrel', 'ouriço': 'hedgehog', erizo: 'hedgehog', panda: 'panda', coala: 'koala', 'pinguim': 'penguin', 'pingüino': 'penguin', pinguino: 'penguin',
  sapo: 'frog', sapinho: 'frog', rana: 'frog', abelha: 'bee', abelhinha: 'bee', abeja: 'bee', borboleta: 'butterfly', mariposa: 'butterfly',
  coruja: 'owl', corujinha: 'owl', 'búho': 'owl', buho: 'owl', lechuza: 'owl', passarinho: 'bird', 'pássaro': 'bird', passaro: 'bird', 'pájaro': 'bird', pajaro: 'bird', pajarito: 'bird',
  papagaio: 'parrot', loro: 'parrot', 'águia': 'eagle', aguila: 'eagle', 'águila': 'eagle', joaninha: 'ladybug', 'mariquita': 'ladybug', formiga: 'ant', formiguinha: 'ant', hormiga: 'ant',
  'caracol': 'snail', 'lagarta': 'caterpillar', 'oruga': 'caterpillar', 'jacaré': 'alligator', jacare: 'alligator', cocodrilo: 'crocodile', 'crocodilo': 'crocodile',
  // criaturas (corpo não humano)
  'dragão': 'dragon', dragao: 'dragon', 'dragãozinho': 'dragon', 'dragón': 'dragon', dragon: 'dragon', 'robô': 'robot', robo: 'robot', robozinho: 'robot', robot: 'robot',
  'unicórnio': 'unicorn', unicornio: 'unicorn', dinossauro: 'dinosaur', dinosaurio: 'dinosaur', monstro: 'monster', monstrinho: 'monster', monstruo: 'monster',
}
const ALT = (xs: ReadonlyArray<string>) => [...new Set(xs)].sort((a, b) => b.length - a.length).map(escapaRe).join('|')
const EN_KIND = ALT([...BICHOS_NOVOS, ...RACAS, ...DA_CASA_ANIMAIS, ...DA_CASA_CRIATURAS])
const PT_ES_KIND = ALT(Object.keys(TRADUCAO_PT_ES))
const ANIMAIS_NOVOS = new Set<string>([...BICHOS_NOVOS, ...RACAS.map((r) => `${r} dog`)])

/** A espécie (em inglês) que esta camada pode devolver é BICHO (e não criatura)? Só as espécies novas: as da casa seguem as listas da casa. */
export function bichoNovo0212(especie: string): boolean {
  return ANIMAIS_NOVOS.has(limpa(especie).toLowerCase())
}
/** A frase já diz alguma espécie (da casa, nova ou PT/ES, singular ou plural)? "a small animal"/"a creature" não dizem. */
const ESPECIE_NA_FRASE_RE = new RegExp(`${ANTES}(?:${EN_KIND}|${PT_ES_KIND})(?:s|es)?(?![\\p{L}\\p{N}])`, 'iu')
export function temEspecieNaFrase0212(frase: string): boolean {
  return ESPECIE_NA_FRASE_RE.test(limpa(frase))
}
/** As listas (para o guardião provar a disjunção com as listas da casa). */
export const ESPECIES_NOVAS_0212: ReadonlyArray<string> = [...ANIMAIS_NOVOS]

const paraIngles = (w: string): string => {
  const k = w.toLowerCase()
  if (Object.prototype.hasOwnProperty.call(TRADUCAO_PT_ES, k)) return TRADUCAO_PT_ES[k]
  if ((RACAS as ReadonlyArray<string>).includes(k)) return `${k} dog`
  return k
}

// ═══ 2. As guardas ══════════════════════════════════════════════════════════════════════════════════════════════════════
/** Adjetivo que diz gente ou comparação: "the human fish", "a fish-like swimmer", "a real-life shark". */
const ADJ_DE_GENTE_RE = /^(?:human|humanoid|half|were|real|real-life|like|literal|metaphorical|nicknamed|so-called|proverbial)$|-(?:like|shaped|faced)$/i
/** Expressões em que o bicho é jeito de gente. A espécie (com os adjetivos) que TERMINA numa delas = null. */
const IDIOMAS = [
  'night owl', 'lone wolf', 'black sheep', 'early bird', 'busy bee', 'social butterfly', 'party animal', 'cool cat', 'fat cat', 'scaredy cat', 'copy cat',
  'guinea pig', 'big fish', 'cold fish', 'odd fish', 'queer fish', 'strange fish', 'card shark', 'loan shark', 'pool shark', 'dark horse', 'eager beaver',
  'top dog', 'lucky dog', 'old dog', 'sea dog', 'hot dog', 'lame duck', 'sitting duck', 'ugly duckling', 'sly fox', 'silver fox', 'mama bear', 'teddy bear',
  'paper tiger', 'tiger mom', 'road hog', 'gym rat', 'lab rat', 'pack rat', 'mall rat', 'rug rat', 'dirty rat', 'silly goose', 'old bat', 'snake in', 'wolf in', 'bull in',
]
const idiomatica = (adjs: string, kind: string) => { const t = limpa(`${adjs} ${kind}`).toLowerCase(); return IDIOMAS.some((i) => t === i || t.endsWith(` ${i}`)) }
/** O que vem depois da espécie e FECHA a frase do personagem (a mesma régua do elencoCanonico0112 FECHO: "Sam, a dog trainer" não fecha). */
const FECHO_EN = "(?=\\s*(?:[,.;:!?)\\n—–]|$)|\\s+(?:named|called|who|that|wearing|in\\s+(?:a|an|his|her|its))\\b|\\s+with\\s+(?!(?:a|an|the|his|her)?\\s*(?:[\\p{L}-]+\\s+){0,2}?(?:heart|soul|mind|spirit|attitude|temper|personality|passion|dream|courage|will|grit|nerves?)\\b))"
const FECHO_PT_ES = '(?=\\s*(?:[,.;:!?)\\n—–]|$)|\\s+(?:chamad[oa]|llamad[oa]|que|com|con|de\\s+(?:nome|nombre))\\b)'
/** "Luna the owl watches…": o verbo de ação de conto (lista fechada) também fecha a forma "Nome the <espécie>". "Tony the shark negotiates" não. */
const VERBO_DE_CONTO = 'swims|swam|flies|flew|barks|barked|meows|meowed|hops|hopped|runs|ran|explores|explored|discovers|discovered|finds|found|wakes|woke|loves|loved|lives|lived|wants|wanted|dreams|dreamed|dreamt|goes|went|sets|searches|searched|meets|met|learns|learned|tries|tried|helps|helped|plays|played|saves|saved|jumps|jumped|chases|chased|looks|looked|watches|watched|sees|saw|gets|got|becomes|became|hides|hid|sleeps|slept|eats|ate|sings|sang|dances|danced|climbs|climbed|walks|walked|wanders|wandered|travels|traveled|travelled|returns|returned|escapes|escaped|dives|dove|dived|splashes|splashed|waddles|waddled|crawls|crawled|roars|roared|squeaks|squeaked|chirps|chirped|sniffs|sniffed|digs|dug|builds|built|follows|followed|gathers|gathered|journeys|journeyed|ventures|ventured|sets\\s+off|wonders|wondered|spots|spotted|notices|noticed|rescues|rescued'
/** Até 3 adjetivos minúsculos antes da espécie (EN); até 2 depois (PT/ES). Nunca palavra de ligação. */
const ADJ_EN = "((?:(?!(?:and|or|of|with|in|on|at|to|from|by|for|as|is|was|who|that|named|called)\\s)\\p{Ll}[\\p{Ll}'-]*,?\\s+){0,3}?)"
const ADJ_PT_ES_ANTES = '((?:(?!(?:e|y|o|a|de|do|da|que|com|con|chamad[oa]|llamad[oa])\\s)\\p{Ll}[\\p{Ll}-]*\\s+){0,2}?)'
const ADJ_PT_ES_DEPOIS = '((?:\\s+(?!(?:e|y|de|do|da|que|com|con|chamad[oa]|llamad[oa])(?![\\p{L}]))\\p{Ll}[\\p{Ll}-]*){0,2}?)'

/** KINEO-ESPECIE-DO-BICHO-0212 volta 1 [revisão Gemini 02/12: BLOQUEIA 2] — o nome depois de preposição não é o sujeito do aposto: em "Beside Anna, a
 * stray dog wearing a red collar barked." o cão é outro ser. Preposição (EN/PT/ES) logo antes do nome = a forma do aposto não vale. */
const SEM_PREPOSICAO = String.raw`(?<!(?<![\p{L}])(?:beside|besides|with|without|near|behind|beneath|below|above|under|over|from|at|by|past|against|among|between|alongside|around|after|before|toward|towards|into|onto|upon|on|next\s+to|ao\s+lado\s+de|junto\s+a|junto\s+de|perto\s+de|com|sem|atrás\s+de|contra|entre|sob|cerca\s+de|con|sin|hacia|detrás\s+de|al\s+lado\s+de)\s+)`
// "a story about/of Flippy, a little fish" e "meet Flippy, a fish" seguem valendo: about, of, for, to e like ficam fora da lista de propósito.
export const SEM_PREPOSICAO_0212 = SEM_PREPOSICAO

export interface EspecieDaIdeia { especie: string; adjetivos: string[]; forma: 'en_aposto' | 'en_the_verbo' | 'en_named' | 'pt_es_aposto' | 'pt_es_chamado' }

/**
 * A espécie do personagem de NOME PRÓPRIO que o texto (ideia + roteiro) diz, em inglês, ou null. Só um nome de uma palavra com maiúscula
 * ("Flippy", "Max"; nunca "Michael Phelps" nem "the boss"). Todas as frases que dizem o nome são lidas; espécies diferentes = null.
 */
export function especieDoBichoNaIdeia(nome: string, texto: string, modo: ModoEspecieDoBicho0212 = ESPECIE_DO_BICHO_0212): EspecieDaIdeia | null {
  if (!especieDoBichoLigada(modo)) return null
  const n = limpa(nome)
  if (!/^\p{Lu}[\p{L}'’-]{1,30}$/u.test(n)) return null // nome com sobrenome, papel ou vazio: na dúvida, nada
  const t = limpa(texto)
  if (!t || !new RegExp(`${ANTES}${escapaRe(n)}(?![\\p{L}\\p{N}])`, 'u').test(t)) return null
  const N = escapaRe(n)
  const SEM_N = '(?![\\p{L}\\p{N}])'
  const padroes: Array<{ re: RegExp; forma: EspecieDaIdeia['forma']; kind: number; adjs: number[] }> = [
    { re: new RegExp(`${SEM_PREPOSICAO}${ANTES}${N}\\s*,\\s+(?:a|an|the)\\s+${ADJ_EN}(${EN_KIND})${DEPOIS}${FECHO_EN}`, 'giu'), forma: 'en_aposto', kind: 2, adjs: [1] },
    { re: new RegExp(`${ANTES}${N}\\s+the\\s+${ADJ_EN}(${EN_KIND})${DEPOIS}(?:${FECHO_EN}|\\s+(?:${VERBO_DE_CONTO})(?![\\p{L}]))`, 'giu'), forma: 'en_the_verbo', kind: 2, adjs: [1] },
    { re: new RegExp(`${ANTES}(?:a|an)\\s+${ADJ_EN}(${EN_KIND})${DEPOIS}\\s+(?:named|called)\\s+${N}${SEM_N}`, 'giu'), forma: 'en_named', kind: 2, adjs: [1] },
    { re: new RegExp(`${SEM_PREPOSICAO}${ANTES}${N}\\s*,\\s+(?:um|uma|o|a|un|una|el|la)\\s+${ADJ_PT_ES_ANTES}(${PT_ES_KIND})${DEPOIS}${ADJ_PT_ES_DEPOIS}${FECHO_PT_ES}`, 'giu'), forma: 'pt_es_aposto', kind: 2, adjs: [1, 3] },
    { re: new RegExp(`${ANTES}(?:um|uma|un|una)\\s+${ADJ_PT_ES_ANTES}(${PT_ES_KIND})${DEPOIS}${ADJ_PT_ES_DEPOIS}\\s+(?:chamad[oa]|llamad[oa])\\s+${N}${SEM_N}`, 'giu'), forma: 'pt_es_chamado', kind: 2, adjs: [1, 3] },
  ]
  const achados: EspecieDaIdeia[] = []
  for (const p of padroes) {
    for (const m of t.matchAll(p.re)) {
      const palavra = m[p.kind]
      if (!palavra || palavra !== palavra.toLowerCase()) return null // "the Fish King", "a Jaguar": título ou marca
      const adjs = p.adjs.map((i) => m[i] ?? '').join(' ')
      const lista = limpa(adjs.replace(/,/g, ' ')).split(' ').filter(Boolean)
      // KINEO-ESPECIE-DO-BICHO-0212 volta 1 [revisão Gemini 02/12: BLOQUEIA 1] — com a flag i, \p{Ll} aceita maiúscula: "Tony, a Wall Street shark," e
      // "Mark, a Detroit lion," passavam. Adjetivo com maiúscula = lugar, marca ou time: na dúvida, nada.
      if (lista.some((a) => a !== a.toLowerCase())) return null
      if (lista.some((a) => ADJ_DE_GENTE_RE.test(a))) return null
      if (idiomatica(lista.join(' '), palavra)) return null
      achados.push({ especie: paraIngles(palavra), adjetivos: lista.map((a) => a.toLowerCase()), forma: p.forma })
    }
  }
  if (achados.length === 0) return null
  if (new Set(achados.map((a) => a.especie)).size > 1) return null // o mesmo nome com duas espécies: na dúvida, nada
  return { ...achados[0], adjetivos: [...new Set(achados.flatMap((a) => a.adjetivos))] }
}
