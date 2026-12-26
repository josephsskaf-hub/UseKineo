// KINEO-OBJETO-DA-HISTORIA-2512 — a ficha do objeto que carrega a história, como a ficha do rosto já faz com a pessoa.
//
// O defeito (filme de teste de 35 s, 25/12/2026): o relojoeiro segura um relógio de bolso, aos 21 s ele vira relógio de pulso, e depois volta. As quatro fotos das cenas mostravam o relógio certo, mas no filme em
// blocos cada bloco recebe só a foto do personagem, e o texto dizia apenas "watch". No vídeo do avião de 1936, pela mesma razão, o motor aberto era o de um carro e a piloto decolou sentada em cima dele.
//
// Como um aderecista faria: UMA leitura do roteiro diz qual é o objeto, como ele é, e (só em veículo, máquina ou instrumento) onde a pessoa fica. O código confere e escreve a MESMA frase na foto de cada cena em
// que ele aparece e no cabeçalho de cada pedido ao gerador de vídeo. O que a leitura não sabe, ou o código não confirma, não entra: null = o filme de sempre, byte a byte.
import { perguntaSemantica, type OpcoesSemanticas } from '@/lib/cinematic/sujeitoObrigatorio'
import { opcoesDoModelo2512 } from '@/lib/cinematic/leitorDoElenco2512'

export const OBJETO_DA_HISTORIA_2512_VERSAO = 'objeto_da_historia_2512_v7'
/** 'off' = nada roda. 'casa' = só pedido da conta da casa com objeto_2512: true, para medir antes de abrir. 'public' = todos os filmes. */
export type ModoObjeto2512 = 'off' | 'casa' | 'public'
export const OBJETO_DA_HISTORIA_2512: ModoObjeto2512 = 'casa'
export const objetoLigado2512 = (casa: boolean, pedido: unknown, modo: ModoObjeto2512 = OBJETO_DA_HISTORIA_2512): boolean => modo === 'public' || (modo === 'casa' && casa && pedido === true)

export interface ObjetoDaHistoria2512 { /** "watch" */ nome: string; /** "an antique gold pocket watch with a white dial" */ visual: string; /** "the pilot sits in the open cockpit" */ uso: string | null; /** a história diz que é um só */ um: boolean; /** as outras palavras das cenas para ele ou para a parte dele: "biplane", "gears" */ palavras: string[]; /** cenas que citam o nome e em que a leitura disse que ele NÃO está: "an empty drawer with no key" */ fora: string[] }

const HISTORIA_MAX = 4000, PLANOS_MAX = 24, PLANO_MAX = 500
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()

export const SISTEMA_OBJETO_2512 = 'You are the props master of a short film. Read the narration and the shots, and decide whether ONE physical object carries the story: the camera sees it in at least two shots, and swapping it for another kind of the same thing would confuse the viewer (a watch, a key, a plane, a letter, a loaf of bread). '
  + 'People, animals, body parts, places, buildings, weather, light, food eaten in passing and crowds of things are not key objects. '
  + '"object": the plain English noun for it, one to three words, as the shots call it ("watch"). null when there is no such object, when several objects matter equally, or when the story turns it into something else on purpose. '
  + '"kind": the exact kind, two to four words ending with that noun, as a collector would name it: "pocket watch" or "wristwatch", never just "watch"; "wooden rowing boat", never just "boat"; "passenger jet plane", never just "plane". Follow the story. Where it is silent, choose the one kind that fits every shot, the period and the place. '
  + '"look": one line for the camera in English, 8 to 24 words, starting with "a", "an" or "one" and containing the kind, then the material and colour of EVERY main part the camera will see: for a wristwatch the case, the dial and the strap; for a plane the body, the wings, the propeller and the wheels or skis; for a bicycle the frame, the saddle and the handlebars. A part you leave out will change from shot to shot. Keep every detail the story gives. Where the story is silent, choose the most ordinary version. '
  + 'Never describe a state that changes in the story (broken, lit, full, dusty, wet). Nothing painted or written on it: no name, no brand, no words, no numbers. '
  + '"one": true only when the story itself says there is exactly one ("one loaf", "the only key"), otherwise false. '
  + '"use": only for a vehicle, a machine or a musical instrument, and only when a shot shows someone riding, driving, piloting or playing it: at most 20 words saying only where that person sits or stands and where the part that matters is, never what the hands do ("the pilot sits in the open cockpit between the wings, and the round engine is at the nose behind the propeller"). Otherwise null. '
  + '"shots": the numbers of all the shots where the camera sees this same object, also when the shot gives it another name or shows only a part of it. '
  + '"names": the other words those shots use for it or for its part, copied exactly ("biplane", "propeller"; "gears"), never the word for another thing near it. Empty when there are none. '
  + '"word": the word the narration itself uses for it, copied exactly in the language of the narration ("llave", "Leiter"), or null when the narration never names it.'
export const ESQUEMA_OBJETO_2512 = { type: 'object', additionalProperties: false, required: ['object', 'kind', 'look', 'one', 'use', 'shots', 'names', 'word'], properties: { object: { type: ['string', 'null'] }, kind: { type: ['string', 'null'] }, look: { type: ['string', 'null'] }, one: { type: 'boolean' }, use: { type: ['string', 'null'] }, shots: { type: 'array', items: { type: 'integer' } }, names: { type: 'array', items: { type: 'string' } }, word: { type: ['string', 'null'] } } } as const

export type RecusaDoObjeto2512 = 'sem_objeto' | 'nome' | 'ser_vivo' | 'nao_aparece' | 'visual' | 'estado' | 'escrita' | 'cor_da_historia' | 'tipo' | 'uma_cena_so'
const VIVO = /^(?:monkey|donkey|turkey|man|woman|men|women|boy|girl|child|children|kid|baby|person|people|crowd|family|friend|mother|father|king|queen|soldier|pilot|baker|teacher|driver|animal|dog|puppy|cat|kitten|horse|bird|fish|whale|lion|tiger|bear|wolf|fox|rabbit|mouse|elephant|dragon|robot|snake|spider|bee|cow|sheep|duck|owl|monkey|hand|hands|face|eye|eyes|heart|body|hair)$/
/** Bicho ou gente de brinquedo é objeto: "stuffed rabbit", "wooden horse". */
const DE_BRINQUEDO = /\b(?:toy|stuffed|plush|teddy|wooden|paper|origami|rocking|clay|tin|porcelain|carved)\b/
const LUGAR = /^(?:house|home|room|city|town|village|street|road|forest|sea|ocean|lake|river|mountain|sky|building|tower|church|castle|school|shop|store|island|beach|garden|field|desert|space|world|planet|moon|sun|storm|rain|snow|wind|fire|light|night|day)$/
/** O que muda durante a história sai da ficha: "a dusty blue bicycle" seria a bicicleta suja também depois de limpa. */
const ESTADO = /\b(?:broken|cracked|shattered|smashed|torn|burnt|burning|lit|unlit|glowing|empty|full|half-full|repaired|ruined|sunken|melting|bloody|dead|dusty|dirty|muddy|clean|wet|soaked|drenched|frozen)\b/i
const ESCRITA = /\b(?:logo|brand(?:ed)?|text|inscription|inscribed|engraved|initials?|monogram|numbers?|numerals?|label(?:ed|led)?|lettering|written|names?|words?|title|sticker|reads?|says?|sign(?:ed|ature)?|date)\b/i
/** "relógio de metal" pode ser de bolso ou de pulso: nestes nomes a ficha tem de dizer qual. O resto do que vem antes do nome é só tamanho, idade, material ou cor. */
const PEDE_TIPO = /^(?:watch|clock|phone|telephone|plane|airplane|aircraft|boat|ship|train|car|truck|lamp|bag|sword|gun|camera)$/
/** "She fastened the watch on her wrist" não aceita relógio de bolso, e o que sai do colete não é de pulso. */
const CONTRADIZ: ReadonlyArray<readonly [RegExp, RegExp]> = [[/\b(?:wrists?|straps?|strapped|buckles?|buckled)\b/i, /\bpocket ?watch\b/i], [/\b(?:fob|waistcoat|vest) ?(?:pocket|chain)?\b|\bwatch chain\b/i, /\bwrist ?watch\b/i]]
const SO_ENFEITE = /^(?:small|big|large|little|tiny|old|new|ordinary|plain|simple|vintage|antique|classic|round|square|metal|wooden|steel|iron|brass|bronze|copper|leather|glass|plastic|silver|gold|golden|red|blue|green|yellow|orange|purple|pink|white|black|brown|gray|grey|beige)$/
const CORES = ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'white', 'black', 'brown', 'gold', 'golden', 'silver', 'gray', 'grey', 'bronze', 'copper', 'turquoise', 'beige']
/** A cor na narração em português, espanhol, francês, alemão e italiano. */
const DE_FORA = [['vermelh[oa]s?|roj[oa]s?|rouges?|rot(?:e[nrsm]?)?|ross[oaie]', 'red'], ['azu(?:l|is|les)|bleue?s?|blau(?:e[nrsm]?)?|blu', 'blue'], ['verdes?|verte?s?|grün(?:e[nrsm]?)?|verdi', 'green'], ['amarel[oa]s?|amarill[oa]s?|jaunes?|gelb(?:e[nrsm]?)?|giall[oaie]', 'yellow'], ['pret[oa]s?|negr[oa]s?|noire?s?|schwarz(?:e[nrsm]?)?|ner[oaie]', 'black'], ['branc[oa]s?|blanc[oa]s?|blanch?e?s?|weiß(?:e[nrsm]?)?|bianc(?:[oa]|h[ie])', 'white'], ['dourad[oa]s?|dorad[oa]s?|dorée?s?|golden(?:e[nrsm]?)?|dorat[oaie]', 'gold'], ['pratead[oa]s?|platead[oa]s?|argentée?s?|silbern(?:e[nrsm]?)?|argentat[oaie]', 'silver'], ['marron(?:s|es)?|castanh[oa]s?|braun(?:e[nrsm]?)?|marrone', 'brown']] as const
const CORES_DE_FORA: ReadonlyArray<readonly [RegExp, string]> = DE_FORA.map(([p, x]) => [new RegExp(`(?<![\\p{L}])(?:${p})(?![\\p{L}])`, 'iu'), x] as const)
const mesmaCor = (x: string) => x.toLowerCase().replace(/^golden$/, 'gold').replace(/^grey$/, 'gray')
const corDe = (s: string): string => { const x = mesmaCor(s); return CORES.includes(x) ? x : (CORES_DE_FORA.find(([re]) => re.test(s))?.[1] ?? x) }
/** A cor presa ao objeto na língua da narração: "a chave vermelha", "die rote Leiter", "the key was red". Entre os dois cabe uma palavra que não abre outra coisa: em "a chave e o lenço azul" o azul é do lenço. */
const ABRE = 'e|y|et|und|and|or|ou|o|a|os|as|um|uma|el|la|los|las|un|una|le|les|une|der|die|das|den|dem|ein|eine|einen|il|lo|gli|i|uno|the|an|his|her|their|its|de|do|da|dos|das|del|du|des|von|vom|di|della|of|in|on|at|to|na|no|en|em|im|am|auf|mit|com|con|avec|with|for|para|por|pour|für|sua|seu|su|sa|son|like|como|comme|wie|não|pas|nicht|not', LIGA = 'was|is|were|are|era|é|es|est|était|war|ist|fue|foi|está|de cor|de color|de couleur'
function coresPresas(historia: string, palavra: string): string[] {
  const cor = [...CORES, ...DE_FORA.map(([p]) => p)].join('|'), p = escapa(palavra), meio = `(?:(?!(?:${ABRE})(?![\\p{L}]))[\\p{L}-]+\\s+)?`
  const antes = new RegExp(`(?<![\\p{L}])(${cor})\\s+${meio}${p}(?![\\p{L}])`, 'giu'), depois = new RegExp(`(?<![\\p{L}])${p}\\s+(?:(?:${LIGA})\\s+)?${meio}(${cor})(?![\\p{L}])`, 'giu')
  return [...historia.matchAll(antes), ...historia.matchAll(depois)].map((m) => corDe(m[1]))
}
const VEICULO = /\b[\w-]*(?:plane|aircraft|helicopter|balloon|airship|glider|rocket|spaceship|car|truck|van|bus|taxi|cab|train|locomotive|tram|bicycle|bike|motorcycle|scooter|tractor|carriage|wagon|cart|sled|sleigh|boat|ship|canoe|kayak|raft|submarine|ferry|sailboat|crane|loom|press|machine|engine|telescope|piano|organ|guitar|violin|cello|harp|drum|accordion|trumpet)s?\b/i
const nucleo = (nome: string) => nome.split(' ').pop() as string
/** O objeto citado no singular: a palavra dele, ou o composto que a própria ficha usa ("biplane" para "plane"; "monkey" não é chave). Plural não: "clocks on the wall" não é o relógio da história.
 *  Nome que também é verbo só conta como nome: "they watch the sun" e "to ring him" não citam o relógio nem o anel. */
const VERBO_ANTES = "to|they|we|you|i|he|she|it|who|people|can|could|will|would|must|let's", VERBO_DEPOIS = 'the|an?|his|her|their|its|it|him|them|this|that|us|me|you'
const formasDe = (nome: string, visual = '', palavras: readonly string[] = []): string[] => { const n = nucleo(nome); return [...new Set([n, ...palavras, ...(visual.toLowerCase().match(/[a-z-]+/g) ?? []).filter((w) => w.length > n.length && w.endsWith(n) && !VIVO.test(w))])] }
const cita = (nome: string, visual = '', palavras: readonly string[] = []) => {
  const formas = formasDe(nome, visual, palavras)
  return new RegExp(`(?<![\\p{L}\\p{N}'’-])(?<!(?<![\\p{L}])(?:${VERBO_ANTES})\\s)(?:${formas.map(escapa).join('|')})(?![\\p{L}\\p{N}-])(?!\\s+(?:${VERBO_DEPOIS})(?![\\p{L}]))`, 'iu')
}
/** "no key", "without the key", "the key is gone": a cena fala dele para dizer que ele não está. */
const AUSENTE_ANTES = /(?<![\p{L}])(?:no|without|missing|lost|stolen|vanished|absent)(?:\s+(?:a|an|any|the|his|her|their|its|single))?(?:\s+[\p{L}-]+)?\s*$/iu, AUSENTE_DEPOIS = /^\s+(?:(?:is|are|was|were|has|have|had)\s+)?(?:now\s+|already\s+|been\s+)*(?:gone|missing|lost|stolen|absent|vanished|disappeared|nowhere|not\s+(?:there|here|in))(?![\p{L}])/iu
/** Alguma menção ao objeto nesta cena que não seja para dizer que ele falta? */
function mostra(texto: string, re: RegExp): boolean {
  const g = new RegExp(re.source, 'giu')
  for (const m of texto.matchAll(g)) if (!AUSENTE_ANTES.test(texto.slice(0, m.index)) && !AUSENTE_DEPOIS.test(texto.slice(m.index + m[0].length))) return true
  return false
}
const inteira = (p: string) => new RegExp(`(?<![\\p{L}\\p{N}-])${escapa(p)}(?![\\p{L}\\p{N}-])`, 'iu')
/** A linha da ficha como vai para o pedido: sem "and no visible marks" (dizer o que não há chama o que não há), sem o estado que muda e com o tipo exato que a leitura deu à parte. */
function visualPronto(look: unknown, tipo: string, nome: string): string {
  let v = limpa(look).replace(/[.\s]+$/, '').replace(/(?:,|\s+(?:and|with|but))\s+(?:with\s+)?no\s+[a-z][a-z ,-]*$/i, '')
  const semEstado = v.replace(new RegExp(`${ESTADO.source},?\\s+(?=[a-z])`, 'gi'), '')
  if (semEstado !== v) v = semEstado.replace(/^an? (?=[a-z])/i, (m, i: number, s: string) => (/^(?:[aeio](?!ne\b)|u(?!ni|se)|hour)/i.test(s.slice(i + m.length)) ? 'an ' : 'a '))
  const n = nucleo(nome), faltam = tipo.split(' ').filter((w) => w !== n && !inteira(w).test(v))
  const completa = !tipo || !faltam.length || !tipo.endsWith(n) ? v : tipo.split(' ').pop() === n ? v.replace(inteira(n), `${faltam.join(' ')} ${n}`) : v.replace(inteira(n), faltam.join(' '))
  return completa.replace(/^an (?=[b-df-gj-np-tv-z])/i, 'a ').replace(/^a (?=(?:[aei]|o(?!ne\b)))/i, 'an ')
}

/** A cor do próprio objeto na ficha: a que vem antes do nome; sem ela, a que vem logo depois, antes do primeiro "with"; por último, a do corpo ou da pintura. Em "a red biplane with a silver propeller" é red. */
function coresDoCorpo(visual: string, n: string): string[] {
  const ate = new RegExp(`^.*?[\\p{L}-]*${escapa(n)}(?![\\p{L}\\p{N}-])`, 'iu').exec(visual)?.[0] ?? visual, resto = visual.slice(ate.length), [perto, ...partes] = resto.split(/\s+with\s+/i)
  const cores = (s: string) => CORES.filter((x) => inteira(x).test(s)).map(mesmaCor), corpo = new RegExp(`(?<![\\p{L}])(${CORES.join('|')})(?:\\s+and\\s+(${CORES.join('|')}))?\\s+(?:[\\p{L}-]+\\s+)?(?:body|paint|finish|frame|hull|shell|case|casing|panels?)(?![\\p{L}])`, 'giu')
  for (const s of [ate, perto]) if (cores(s).length) return cores(s)
  return [...partes.join(' with ').matchAll(corpo)].flatMap((m) => [m[1], m[2]].filter(Boolean).map(mesmaCor))
}

/** O material, com os parentes: "metal" aceita aço e latão, "fabric" aceita lona e seda. */
const MATERIAL: ReadonlyArray<readonly [string, string]> = [['leather', 'leather'], ['wood(?:en)?|oak|pine|walnut|mahogany|bamboo', 'wood'], ['metal(?:lic)?', 'metal'], ['steel', 'steel'], ['iron', 'iron'], ['brass', 'brass'], ['bronze', 'bronze'], ['copper', 'copper'], ['tin', 'tin'], ['alumini?um', 'aluminum'], ['gold(?:en)?', 'gold'], ['silver', 'silver'], ['glass|crystal', 'glass'], ['plastic', 'plastic'], ['paper|cardboard', 'paper'], ['stone|marble', 'stone'], ['clay|porcelain|ceramic', 'clay'], ['fabric|cloth', 'fabric'], ['canvas', 'canvas'], ['cotton', 'cotton'], ['silk', 'silk'], ['velvet', 'velvet'], ['wool(?:l?en)?', 'wool'], ['nylon', 'nylon'], ['rubber', 'rubber'], ['straw|wicker', 'straw']]
const METAIS = ['metal', 'steel', 'iron', 'brass', 'bronze', 'copper', 'tin', 'aluminum', 'gold', 'silver'], PANOS = ['fabric', 'canvas', 'cotton', 'silk', 'velvet', 'wool', 'nylon']
const materiais = (t: string): string[] => MATERIAL.filter(([re]) => new RegExp(`(?<![\\p{L}])(?:${re})(?![\\p{L}])`, 'iu').test(t)).map(([, m]) => m)
const mesmoMaterial = (a: string, b: string): boolean => a === b || [METAIS, PANOS].some((g) => g.includes(a) && g.includes(b) && (a === g[0] || b === g[0])) || [['silver', 'steel'], ['silver', 'aluminum'], ['silver', 'tin'], ['gold', 'brass']].some((p) => p.includes(a) && p.includes(b))
/** A mesma peça com outro nome; a peça que também é parte do corpo ("black hands", "white face") fica de fora; e "glass case" pode ser a vitrine: nela só a cor conta. */
const PECA_TAMBEM: readonly string[][] = [['strap', 'band', 'wristband', 'bracelet'], ['saddle', 'seat']]
const DO_CORPO = /^(?:hands?|faces?|arms?|legs?|heads?|backs?|eyes?|mouths?|necks?|foot|feet|body|sides?|parts?|details?|marks?|edges?)$/, SO_A_COR = /^(?:cases?|box(?:es)?|covers?|lids?)$/
const CORTA = /(?<![\p{L}])(?:the|an?|his|her|their|its|my|our|and|or|but|of|with|in|on|to|from|by|for|as|near|under|behind|beside|against|into)(?![\p{L}])/iu
/** A história dá outra cor ou outro material a uma peça que a ficha descreve? "the red leather strap of her watch" contra "a brown leather strap"; "a paper boat" contra "a wooden rowing boat". Peça de que a história não fala, ou de que a ficha não diz a cor, passa. */
function pecaContradiz(visual: string, texto: string, n: string): boolean {
  const [antes, ...depois] = visual.split(/\s+with\s+/i), cores = (t: string) => CORES.filter((x) => inteira(x).test(t)).map(mesmaCor)
  return [antes, ...depois.join(', ').split(/\s*,\s*(?:and\s+)?|\s+and\s+/i)].some((p, i) => {
    const peca = i ? (/([\p{L}-]{3,})$/u.exec(p.trim())?.[1] ?? '').toLowerCase() : n
    if (!peca || (i && DO_CORPO.test(peca))) return false
    const raiz = (x: string) => x.replace(/(?<=[sxzh])es$|(?<=[^s])s$/, ''), nomes = (PECA_TAMBEM.find((g) => g.includes(raiz(peca))) ?? [raiz(peca)]).map(escapa).join('|')
    const dela = `[\\p{L}-]*(?:${nomes})(?:e?s)?(?![\\p{L}\\p{N}-])(?!\\s+(?:rack|holder|box|shop|store|stand|case|cabinet|drawer|hook|chain|ring|maker|shelf|race|show)(?![\\p{L}]))`
    const dizem = [...[...texto.matchAll(new RegExp(`((?:[\\p{L}-]+\\s+){1,3})${dela}`, 'giu'))].map((m) => m[1].split(CORTA).pop() ?? ''), ...[...texto.matchAll(new RegExp(`${dela}(?:\\s+of\\s+(?:the|his|her|their|its|an?)\\s+[\\p{L}-]+)?\\s+(?:(?:is|was|are|were)\\s+(?:made\\s+(?:of|from|in)\\s+)?|(?:made|cut|sewn|carved|built)\\s+(?:of|from|in|out\\s+of)\\s+|in\\s+)((?:[\\p{L}-]+\\s*){1,3})`, 'giu'))].map((m) => m[1].split(CORTA)[0])]
    const daFicha = cores(p), feito = materiais(p)
    return dizem.some((d) => { const c = cores(d), m = i && SO_A_COR.test(peca) ? [] : materiais(d); return (daFicha.length > 0 && c.length > 0 && !c.some((x) => daFicha.includes(x))) || (feito.length > 0 && m.length > 0 && !m.some((x) => feito.some((y) => mesmoMaterial(x, y)))) })
  })
}

/** Do uso fica só o lugar: "the rower sits in the middle holding both oars" vira "the rower sits in the middle". As mãos são da cena: o pescador sentado no mesmo barco segura a vara. Sem dizer onde a pessoa fica, não há uso. */
const MAOS = /(?:,\s*|\s+)(?:(?:and|while|with)\s+)?(?:(?:is|are)\s+)?(?:(?:holding|holds?|gripping|grips?|grasping|grasps?|pulling|pulls?|pushing|pushes|turning|turns?|pressing|presses|steering|steers?|rowing|rows?|playing|plays?|pedal(?:s|ing|ling)|(?:both |his |her |their |one )?(?:hands?|arms?|feet|fingers?))(?![\p{L}]))[^,;]*/giu, ONDE = /\b(?:sits?|sitting|seated|stands?|standing|rides?|kneels?|is|are) (?:[a-z]+ly )?(?:in|on|at|inside|behind|between|astride|under|near|next to|facing)\b/i
const soOLugar = (uso: string): string => { const u = uso.replace(MAOS, '').replace(/\s+/g, ' ').replace(/(?:,|\s+(?:and|with|while))\s*$/i, '').trim(); return ONDE.test(u) ? u : '' }

/** O código confere a leitura contra o que o filme tem. Qualquer dúvida = null, com o motivo. */
export function conferirObjeto2512(bruto: unknown, f: { historia: string; planos: readonly string[] }): { objeto: ObjetoDaHistoria2512 | null; recusa: RecusaDoObjeto2512 | null } {
  const o = bruto && typeof bruto === 'object' ? (bruto as Record<string, unknown>) : null, nao = (recusa: RecusaDoObjeto2512) => ({ objeto: null, recusa })
  const nome = limpa(o?.object).toLowerCase().replace(/^(?:the|an?|his|her|their)\s+/, '')
  if (!nome) return nao('sem_objeto')
  if (!/^[a-z][a-z -]{1,29}$/.test(nome) || nome.split(' ').length > 3) return nao('nome')
  const n = nucleo(nome), dito = limpa(o?.kind).toLowerCase().replace(/^(?:the|an?|one)\s+/, ''), tipo = /^[a-z][a-z -]{2,39}$/.test(dito) && dito.split(' ').length <= 5 && dito.endsWith(n) && !ESTADO.test(dito) && !ESCRITA.test(dito) ? dito : ''
  const visual = visualPronto(o?.look, tipo, nome), planos = f.planos.map(limpa), texto = `${limpa(f.historia)} ${planos.join(' ')}`
  const deBrinquedo = DE_BRINQUEDO.test(visual) && (DE_BRINQUEDO.test(nome) || new RegExp(`${DE_BRINQUEDO.source}\\s+(?:[a-z-]+\\s+)?${escapa(n)}(?![\\p{L}])`, 'iu').test(texto))
  if ((VIVO.test(n) && !deBrinquedo) || LUGAR.test(n)) return nao('ser_vivo')
  if (!planos.some((p) => mostra(p, cita(nome, visual)))) return nao('nao_aparece')
  const conta = visual.split(' ').length
  if (!/^(?:an?|one) [a-z][a-z ,'’-]{8,219}$/i.test(visual) || conta < 5 || conta > 32 || !new RegExp(`(?<![\\p{L}])[\\p{L}-]*${escapa(n)}(?![\\p{L}\\p{N}-])`, 'iu').test(visual)) return nao('visual')
  if (ESTADO.test(visual)) return nao('estado')
  if (ESCRITA.test(visual)) return nao('escrita')
  // o tipo: num nome que serve para coisas diferentes, a palavra colada ao nome tem de dizer qual ("pocket watch", "wristwatch"), e não só o material
  if (PEDE_TIPO.test(n)) { const antes = new RegExp(`([\\p{L}-]+)\\s+${escapa(n)}(?![\\p{L}\\p{N}-])`, 'iu').exec(visual)?.[1] ?? 'a', junto = new RegExp(`(?<![\\p{L}])[\\p{L}-]{2,}${escapa(n)}(?![\\p{L}\\p{N}-])`, 'iu').test(visual); if (!junto && (SO_ENFEITE.test(antes) || /^(?:an?|one)$/i.test(antes))) return nao('tipo') }
  if (CONTRADIZ.some(([historia, ficha]) => ficha.test(visual) && historia.test(texto))) return nao('tipo')
  // a cor que a história dá ao objeto manda: "her silver biplane" não vira avião vermelho
  const dita = new RegExp(`(?<![\\p{L}])(${CORES.join('|')})\\s+(?:[\\p{L}-]+\\s+)?[\\p{L}-]*${escapa(n)}(?![\\p{L}\\p{N}-])`, 'iu').exec(texto)?.[1]
  const doCorpo = coresDoCorpo(visual, n)
  if (dita && !doCorpo.includes(mesmaCor(dita))) return nao('cor_da_historia')
  // na língua da narração: a palavra que ela usa para o objeto, e a cor presa a essa palavra. "Um lenço azul e a chave vermelha" não aceita chave azul.
  const palavra = limpa(o?.word), achada = /^[\p{L}][\p{L}' -]{1,29}$/u.test(palavra) && inteira(palavra).test(limpa(f.historia)), presas = achada ? coresPresas(limpa(f.historia), palavra) : []
  if (presas.length && !presas.some((x) => doCorpo.includes(x))) return nao('cor_da_historia')
  // sem cor presa: se a narração fala de cor, ela é de outra coisa ("a chave no bolso e o lenço azul"), e a cor da ficha só vale se estiver escrita nas cenas
  const dasCenas = CORES.filter((x) => inteira(x).test(texto)).map(mesmaCor), traduzidas = achada && palavra.toLowerCase().includes(n) ? [] : [...new Set(CORES_DE_FORA.filter(([re]) => re.test(limpa(f.historia))).map(([, x]) => x))] // narração em inglês não tem cor traduzida: o senhor Rossi não é vermelho
  if (!presas.length && doCorpo.length && traduzidas.length && !doCorpo.some((x) => dasCenas.includes(x))) return nao('cor_da_historia')
  // cada peça que a ficha descreve ("a brown leather strap") respeita a cor e o material que a história dá a ela
  if (pecaContradiz(visual, texto, n)) return nao('cor_da_historia')
  // as outras palavras das cenas para ele: só a que existe nas cenas, e só se toda cena em que ela aparece for uma das que a leitura apontou ("door" do caminhão não vale na porta da padaria)
  const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : []), apontadas = new Set(lista(o?.shots)), palavras = [...new Set(lista(o?.names).map((x) => limpa(x).toLowerCase()))].slice(0, 6)
    .filter((p) => p !== n && p !== `${n}s` && p !== `${n}es` && /^[a-z][a-z -]{2,29}$/.test(p) && p.split(' ').length <= 3 && !VIVO.test(nucleo(p)) && !LUGAR.test(nucleo(p)) && planos.some((q) => inteira(p).test(q)) && planos.every((q, i) => !inteira(p).test(q) || apontadas.has(i + 1)))
  // uma cena só não troca de objeto no meio do filme
  const cenasDele = planos.map((p, i) => ({ p, mostra: mostra(p, cita(nome, visual, palavras)), apontada: apontadas.has(i + 1) })).filter((x) => x.mostra), dentro = cenasDele.filter((x) => x.apontada)
  if (dentro.length < 2) return nao('uma_cena_so')
  const uso = soOLugar(limpa(o?.use).replace(/[.\s]+$/, ''))
  const usoServe = !!uso && uso.split(' ').length <= 26 && /^[a-z][a-z ,'’-]{8,199}$/i.test(uso) && (VEICULO.test(nome) || VEICULO.test(visual)) && !ESCRITA.test(uso)
  return { objeto: { nome, visual, uso: usoServe ? uso : null, um: o?.one === true, palavras, fora: cenasDele.filter((x) => !x.apontada).map((x) => x.p) }, recusa: null }
}

/** O modelo que fica depois de 14/01/2027, uma tentativa, 5 s: quem espera é a foto da primeira cena. */
export const opcoesDoObjeto2512 = (): OpcoesSemanticas => ({ ...opcoesDoModelo2512('substituto'), timeoutMs: 5_000, prazoTotalMs: 5_000, tentativasExtras: 0 })

/** Uma leitura por filme. Nunca lança: sem chave, prazo, formato torto ou dúvida = null, e o filme é o de sempre. */
export async function lerObjeto2512(f: { historia: string; planos: readonly string[] }, opts: OpcoesSemanticas = {}): Promise<{ objeto: ObjetoDaHistoria2512 | null; recusa: RecusaDoObjeto2512 | null; ms: number; erro: string | null }> {
  const planos = f.planos.slice(0, PLANOS_MAX).map((p) => limpa(p).slice(0, PLANO_MAX) || '-'), historia = limpa(f.historia).slice(0, HISTORIA_MAX)
  if (!planos.some((p) => p !== '-') || !historia) return { objeto: null, recusa: null, ms: 0, erro: 'vazio' }
  let recusa: RecusaDoObjeto2512 | null = null
  const r = await perguntaSemantica({ system: SISTEMA_OBJETO_2512, user: `NARRATION:\n${historia}\n\nSHOTS:\n${planos.map((p, i) => `${i + 1}. ${p}`).join('\n')}`, nome: 'objeto', schema: ESQUEMA_OBJETO_2512 as unknown as Record<string, unknown>,
    ler: (x) => { if (!x || typeof x !== 'object' || !('object' in x)) return null; const c = conferirObjeto2512(x, { historia, planos }); recusa = c.recusa; return { objeto: c.objeto } }, maxTokens: 360 }, { timeoutMs: 5_000, prazoTotalMs: 5_000, tentativasExtras: 0, ...opts })
  return { objeto: r.ok ? r.valor.objeto : null, recusa, ms: r.ms, erro: r.ok ? null : r.erro }
}

const MARCA = 'KEY OBJECT:'
/** Onde a pessoa fica só entra quando a cena diz que alguém está usando ESTE objeto: "the driver sits in the cab" poria um motorista no caminhão parado na porta da igreja, e "a mechanic sits on a wooden crate beside the biplane" não é uma piloto. */
const GUIA = 'driv(?:es?|ing)|drove|rid(?:es?|ing)|rode|pilot(?:s|ed|ing)|fl(?:ies|ew|ying)|row(?:s|ed|ing)|paddl(?:es?|ed|ing)|steer(?:s|ed|ing)|sail(?:s|ed|ing)|pedal(?:s|ed|ing)|operat(?:es?|ed|ing)', TOCA = '|play(?:s|ed|ing)', INSTRUMENTO = /(?:piano|organ|guitar|violin|cello|harp|drum|accordion|trumpet)s?$/i, COMANDO = 'cockpit|cab|saddle|controls|helm|wheel|throttle|oars?|handlebars|reins|keys|keyboard|pedals|tiller'
const AO_LADO = "(?:\\s+(?!(?:over|above|past|around|towards?|to|from|beside|near|next|behind|under|beneath|below|across|through|along|into|onto|by|away|off|of|out|with|after|before|and|or|but|while|as|in|on|at)(?![\\p{L}]))[\\p{L}'’-]+){0,3}?\\s+[\\p{L}-]*"
/** A ficha de uso diz onde a pessoa se SENTA: quem está em pé, de joelhos ou deitado na cena não recebe essa ordem ("he stands in the boat and casts his net"). */
const EM_PE = /\b(?:stand(?:s|ing)?|stood|kneel(?:s|ing)?|knelt|crouch(?:es|ing|ed)?|leans? (?:over|out)|leaning (?:over|out)|lies|lying|lay|sleep(?:s|ing)|slept|walks?|walking|dances?|dancing)\b/i
const OUTRO_VEICULO = /\b(?:planes?|airplanes?|aircraft|helicopters?|balloons?|airships?|gliders?|rockets?|cars?|trucks?|vans?|bus(?:es)?|taxis?|trains?|trams?|bicycles?|bikes?|motorcycles?|scooters?|tractors?|carriages?|wagons?|carts?|sleds?|sleighs?|boats?|ships?|canoes?|kayaks?|rafts?|submarines?|ferry|ferries|horses?|donkeys?|camels?|sailboats?)\b/gi
function usando(l: string, o: ObjetoDaHistoria2512): boolean {
  if (EM_PE.test(l)) return false
  const guia = INSTRUMENTO.test(o.nome) ? GUIA + TOCA : GUIA, formas = formasDe(o.nome, o.visual, o.palavras), alvo = formas.map(escapa).join('|'), tem = (re: string, f = 'iu') => new RegExp(re, f).test(l), fim = '(?![\\p{L}\\p{N}-])'
  if (tem(`(?<![\\p{L}])(?:${guia})${AO_LADO}(?:${alvo})${fim}`)) return true
  // o comando (cabine, volante) é deste objeto quando a cena não mostra outro veículo, ou quando ela diz de quem ele é
  const outro = [...l.matchAll(OUTRO_VEICULO)].some((m) => !formas.some((f) => m[0].toLowerCase().replace(/s$/, '').endsWith(f.replace(/s$/, '')))), comando = `(?:${COMANDO})${fim}${outro ? `\\s+of\\s+(?:the|an?|his|her|its|their)\\s+(?:[\\p{L}-]+\\s+){0,3}?[\\p{L}-]*(?:${alvo})${fim}` : ''}`
  if (tem(`(?<![\\p{L}])(?:sits?|sitting|seated|sat|climb(?:s|ed|ing)?)\\s+(?:(?:in|into|on|onto|at|inside|astride)${AO_LADO}(?:(?:${alvo})${fim}|${comando})|behind${AO_LADO}${comando})`)) return true
  if (tem(`(?<![\\p{L}])(?:in|inside)\\s+(?:the|an?|his|her|its|their)\\s+(?:[\\p{L}-]+\\s+)?(?=cockpit|cab)${comando}|(?<![\\p{L}])(?:pulls?|pushes|grips?|works?)\\s+(?:the|his|her|its|both)\\s+(?:[\\p{L}-]+\\s+)?(?=throttle|wheel|oar|controls|handlebars|reins|pedals)${comando}`)) return true
  if (tem(`(?<![\\p{L}])(?:${alvo})\\s+(?:[\\p{L}]+ly\\s+)?(?:takes?\\s+off|took\\s+off|lifts?\\s+off|fl(?:ies|ew|ying)|climbs|races|racing|speeds|glid(?:es|ing)|sails|driv(?:es|ing))${fim}`)) return true
  // sem dizer o quê ("She flies low over the ice"): vale para uma pessoa, e só se a cena não mostra outro veículo
  return tem(`(?<![\\p{L}])(?:[Hh]e|[Ss]he|[Tt]hey|[Tt]he (?:pilot|driver|rider|captain|sailor|cyclist)|(?!(?:The|An?|His|Her|Its|Their)(?![\\p{L}]))[A-Z][\\p{L}]+)\\s+(?:[\\p{L}]+ly\\s+)?(?:${guia}${fim}|(?:takes?|took)\\s+off(?=\\s*(?:$|[.,;!?])|\\s+(?:from|into|over|across|towards?|at|in|on|again|and|as|for|with)(?![\\p{L}])))`, 'u') && !outro
}
const NINGUEM = /\b(?:not|never|nor|neither|refuses?|empty|vacant|unoccupied|unmanned|abandoned|deserted|parked|nobody|no[ -]one|no (?:pilot|driver|rider|player|captain|crew|person|people)|without (?:a |an |its |the |any )?(?:pilot|driver|rider|player|captain|crew|person|people|anyone))\b|n['’]t\b/i
const emUso = (cenas: string, o: ObjetoDaHistoria2512): boolean => cenas.split('\n').some((l) => !NINGUEM.test(l) && usando(l, o))
/** A cena mostra o objeto: cita o nome ou a parte dele, não diz que ele falta e não é uma das que a leitura deixou de fora. */
const estaNaCena = (texto: string, o: ObjetoDaHistoria2512): boolean => mostra(texto, cita(o.nome, o.visual, o.palavras)) && !o.fora.some((p) => limpa(texto).includes(p))
const maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1)
const fichaDoPedido = (o: ObjetoDaHistoria2512): string => ` ${MARCA} wherever the ${o.nome} is seen it is the same one, ${o.visual}. Same kind, shape and colours in every shot.${o.um ? ` Never more than one ${nucleo(o.nome)} in frame.` : ''}`, usoDoPedido = (o: ObjetoDaHistoria2512): string => (o.uso ? ` When someone is using it, ${o.uso}.` : '')
/** O pedido ao gerador de vídeo: a primeira linha é o cabeçalho, as outras são as cenas. A ficha entra no fim do cabeçalho, e só quando alguma cena deste pedido cita o objeto. */
export function comObjeto2512(pedido: string, o: ObjetoDaHistoria2512 | null | undefined, teto = 20_000): string {
  if (!o || typeof pedido !== 'string') return pedido
  const i = pedido.indexOf('\n'), cenas = i < 0 ? '' : pedido.slice(i), ficha = fichaDoPedido(o) + (o.uso && emUso(cenas, o) ? usoDoPedido(o) : '')
  if (pedido.includes(fichaDoPedido(o)) || !cenas.split('\n').some((l) => estaNaCena(l, o))) return pedido
  return pedido.length + ficha.length > teto ? pedido : pedido.slice(0, i) + ficha + cenas
}
/** O pedido sem a ficha, para as conferências que leem o plano. Sai só a linha que nós escrevemos: um "KEY OBJECT:" do texto da pessoa fica. */
export const semObjeto2512 = (pedido: string, o: ObjetoDaHistoria2512 | null | undefined): string => { if (!o) return pedido; const nossa = fichaDoPedido(o); return pedido.includes(nossa + usoDoPedido(o)) ? pedido.replace(nossa + usoDoPedido(o), () => '') : pedido.replace(nossa, () => '') }
/** O começo do pedido da folha do rosto (promptDaFolha, lib/cinematic/folhaDePersonagem.ts): ela mostra a pessoa, e o objeto na mão dela iria parar em toda cena. */
const FOLHA = 'Character reference sheet, exactly one character'
/** A foto de partida de uma cena: a mesma ficha, em uma frase, só na cena que cita o objeto. */
export function comObjetoNaFoto2512(texto: string, o: ObjetoDaHistoria2512 | null | undefined): string {
  if (!o || typeof texto !== 'string' || texto.includes(FOLHA) || !estaNaCena(texto, o) || texto.includes(o.visual)) return texto
  return `${texto.replace(/\s+$/, '')}${/[.!?]\s*$/.test(texto) ? '' : '.'} The ${o.nome} is ${o.visual}.${o.um ? ` Show exactly one ${nucleo(o.nome)}.` : ''}${o.uso && emUso(texto, o) ? ` ${maiuscula(o.uso)}.` : ''}`
}

/** KINEO-CONTA-O-OBJETO-2612 — o que o crítico da foto conta: só na cena que mostra o objeto, e só se a história diz que é um só. */
export const umSoNaCena2612 = (texto: string, o: ObjetoDaHistoria2512 | null | undefined): { umSo?: string } => (o?.um && estaNaCena(texto, o) ? { umSo: nucleo(o.nome) } : {})

/** O pedido da sonda da casa: { tipo: 'objeto', historia, planos }. */
export function lerPedidoDoObjeto2512(b: unknown): { historia: string; planos: string[] } | null {
  const o = b && typeof b === 'object' ? (b as Record<string, unknown>) : null
  if (!o || o.tipo !== 'objeto' || typeof o.historia !== 'string' || !o.historia.trim() || o.historia.length > HISTORIA_MAX) return null
  return Array.isArray(o.planos) && o.planos.length >= 1 && o.planos.length <= PLANOS_MAX && o.planos.every((p) => typeof p === 'string' && !!p.trim() && p.length <= PLANO_MAX) ? { historia: o.historia, planos: o.planos as string[] } : null
}
