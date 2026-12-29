// KINEO-OBJETO-DA-HISTORIA-2512 — a ficha do objeto que carrega a história, como a ficha do rosto já faz com a pessoa.
//
// O defeito (filme de teste de 35 s, 25/12/2026): o relojoeiro segura um relógio de bolso, aos 21 s ele vira relógio de pulso, e depois volta. As quatro fotos das cenas mostravam o relógio certo, mas no filme em
// blocos cada bloco recebe só a foto do personagem, e o texto dizia apenas "watch". No vídeo do avião de 1936, pela mesma razão, o motor aberto era o de um carro e a piloto decolou sentada em cima dele.
//
// Como um aderecista faria: UMA leitura do roteiro diz qual é o objeto e como ele é (onde a pessoa fica é da cena, nunca da ficha). O código confere e escreve a MESMA frase na foto de cada cena em
// que ele aparece e no cabeçalho de cada pedido ao gerador de vídeo. O que a leitura não sabe, ou o código não confirma, não entra: null = o filme de sempre, byte a byte.
import { perguntaSemantica, type OpcoesSemanticas } from '@/lib/cinematic/sujeitoObrigatorio'
import { opcoesDoModelo2512 } from '@/lib/cinematic/leitorDoElenco2512'

export const OBJETO_DA_HISTORIA_2512_VERSAO = 'objeto_da_historia_2512_v12'
/** 'off' = nada roda. 'casa' = só pedido da conta da casa com objeto_2512: true, para medir antes de abrir. 'public' = todos os filmes. */
export type ModoObjeto2512 = 'off' | 'casa' | 'public'
export const OBJETO_DA_HISTORIA_2512: ModoObjeto2512 = 'casa'
export const objetoLigado2512 = (casa: boolean, pedido: unknown, modo: ModoObjeto2512 = OBJETO_DA_HISTORIA_2512): boolean => modo === 'public' || (modo === 'casa' && casa && pedido === true)

export interface ObjetoDaHistoria2512 { /** "watch" */ nome: string; /** "an antique gold pocket watch with a white dial" */ visual: string; /** a história diz que é um só */ um: boolean; /** as outras palavras das cenas para ele ou para a parte dele: "biplane", "gears" */ palavras: string[]; /** cenas que citam o nome e em que a leitura disse que ele NÃO está: "an empty drawer with no key" */ fora: string[]; /** KINEO-FOTOS-QUE-COMBINAM-2612 — o contrário: cenas em que a leitura o vê e que não o chamam por nome nenhum ("She rewinds the tape", com um gravador). Só existe quando há alguma */ vistas?: string[] }

const HISTORIA_MAX = 4000, PLANOS_MAX = 24, PLANO_MAX = 500
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()

export const SISTEMA_OBJETO_2512 = 'You are the props master of a short film. Read the narration and the shots, and decide whether ONE physical object carries the story: the camera sees it in at least two shots, and swapping it for another kind of the same thing would confuse the viewer (a watch, a key, a plane, a letter, a loaf of bread). '
  + 'People, animals, body parts, places, buildings, weather, light, food eaten in passing and crowds of things are not key objects. '
  + '"object": the plain English noun for it, one to three words, as the shots call it ("watch"). null when there is no such object, when several objects matter equally, or when the story turns it into something else on purpose. '
  + '"kind": the exact kind, two to four words ending with that noun, as a collector would name it: "pocket watch" or "wristwatch", never just "watch"; "wooden rowing boat", never just "boat"; "passenger jet plane", never just "plane". Follow the story. Where it is silent, choose the one kind that fits every shot, the period and the place. '
  + '"look": one line for the camera in English, 8 to 24 words, starting with "a", "an" or "one" and containing the kind, then the material and colour of EVERY main part the camera will see: for a wristwatch the case, the dial and the strap; for a plane the body, the wings, the propeller and the wheels or skis; for a bicycle the frame, the saddle and the handlebars. A part you leave out will change from shot to shot. Leave out a part that the story loses, removes or breaks off. Keep every detail the story gives. Where the story is silent, choose the most ordinary version. '
  + 'Never describe a state that changes in the story (broken, lit, full, dusty, wet). Nothing painted or written on it: no name, no brand, no words, no numbers. '
  + '"one": true only when the story itself says there is exactly one ("one loaf", "the only key"), otherwise false. '
  + '"shots": the numbers of all the shots where the camera sees this same object, also when the shot gives it another name or shows only a part of it. '
  + '"names": the other words those shots use for it or for its part, copied exactly ("biplane", "propeller"; "gears"), never the word for another thing near it. Empty when there are none. '
  + '"word": the word the narration itself uses for it, copied exactly in the language of the narration ("llave", "Leiter"), or null when the narration never names it.'
export const ESQUEMA_OBJETO_2512 = { type: 'object', additionalProperties: false, required: ['object', 'kind', 'look', 'one', 'shots', 'names', 'word'], properties: { object: { type: ['string', 'null'] }, kind: { type: ['string', 'null'] }, look: { type: ['string', 'null'] }, one: { type: 'boolean' }, shots: { type: 'array', items: { type: 'integer' } }, names: { type: 'array', items: { type: 'string' } }, word: { type: ['string', 'null'] } } } as const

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
/** "a green glass bottle with a clear glass neck": o vidro da coisa já tem cor, e a parte do mesmo vidro (gargalo, corpo, base) não é transparente. Sai só a palavra. Peça de outro vidro (tampa, rolha) fica como foi descrita. "A green metal lantern with clear glass panes" fica: ali o verde é do metal. */
const VIDRO_COM_COR = new RegExp(`^[^,]*?(?<![\\p{L}])(?:${CORES.join('|')}|amber)\\s+glass\\s+[\\p{L} ]*?\\s+with\\s`, 'iu')
const PARTE_DO_MESMO_VIDRO = /(?<![\p{L}-])(?:clear|transparent|colou?rless)\s+(?=glass\s+(?:[\p{L}-]+\s+)?(?:neck|body|shoulders?|base|bottom|rim|lip|mouth|collar|walls?|sides?)(?![\p{L}-]))/giu
const umVidroSo = (v: string): string => (VIDRO_COM_COR.test(v) ? v.replace(PARTE_DO_MESMO_VIDRO, '') : v)
/** A linha da ficha como vai para o pedido: sem "and no visible marks" (dizer o que não há chama o que não há), sem o estado que muda e com o tipo exato que a leitura deu à parte. */
function visualPronto(look: unknown, tipo: string, nome: string): string {
  let v = limpa(look).replace(/[.\s]+$/, '').replace(/(?:,|\s+(?:and|with|but))\s+(?:with\s+)?no\s+[a-z][a-z ,-]*$/i, '')
  const semEstado = v.replace(new RegExp(`${ESTADO.source},?\\s+(?=[a-z])`, 'gi'), '')
  if (semEstado !== v) v = semEstado.replace(/^an? (?=[a-z])/i, (m, i: number, s: string) => (/^(?:[aeio](?!ne\b)|u(?!ni|se)|hour)/i.test(s.slice(i + m.length)) ? 'an ' : 'a '))
  v = umVidroSo(v)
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
  // "the only golden key among dozens of ordinary keys": é a única dourada, não a única chave. Com o plural na história ou nas cenas, ninguém conta
  const outros = new RegExp(`(?<![\\p{L}])${escapa(n)}(?:s|es)(?![\\p{L}])`, 'iu').test([f.historia, ...planos].join('\n'))
  const vistas = planos.filter((p, i) => p.length > 3 && apontadas.has(i + 1) && !cita(nome, visual, palavras).test(p)) // KINEO-FOTOS-QUE-COMBINAM-2612
  return { objeto: { nome, visual, um: o?.one === true && !outros, palavras, fora: cenasDele.filter((x) => !x.apontada).map((x) => x.p), ...(vistas.length ? { vistas } : {}) }, recusa: null }
}

/** O modelo que fica depois de 14/01/2027, uma tentativa, 5 s: quem espera é a foto da primeira cena. */
export const opcoesDoObjeto2512 = (): OpcoesSemanticas => ({ ...opcoesDoModelo2512('substituto'), timeoutMs: 5_000, prazoTotalMs: 5_000, tentativasExtras: 0 })

/** KINEO-OBJETO-DUAS-LEITURAS-2612 — a resposta recusada por um detalhe (faltou a cor da história, veio a carta em vez da garrafa) ganha UMA segunda pergunta, com o motivo. A conferência é a mesma
 *  nas duas. As outras recusas (não há objeto, é um ser vivo) dizem que não há o que travar, e ficam na primeira. Medido em 26/12: 15 de 16 leituras certas; as que faltavam eram destas. */
const RELE_2612: Partial<Record<RecusaDoObjeto2512, string>> = {
  nome: 'the object must be named in one to three plain English words', visual: 'the look must be a plain description of 5 to 32 words that names the object', estado: 'the look describes a state that changes during the story',
  escrita: 'the object or its look is about writing, a page or a printed text', tipo: 'the look does not say which kind of object it is, or it contradicts the story', cor_da_historia: 'the look misses or contradicts the colour or the material that the story or the shots give to the object',
  uma_cena_so: 'fewer than two of the shots you listed show it', nao_aparece: 'no shot shows it',
}
/** Só nestas a resposta certa pode ser OUTRO objeto. Nas demais o objeto estava certo e a descrição não: a segunda conserta aquele, e uma troca não vale. */
const OUTRO_OBJETO_2612: ReadonlySet<RecusaDoObjeto2512> = new Set(['escrita', 'uma_cena_so', 'nao_aparece'])
const PRAZO_DO_OBJETO_MS = 5_000, SEGUNDA_LEITURA_ATE_MS = 3_000
/** As duas respostas falam da mesma coisa? O núcleo do primeiro grupo do nome tem de ser o mesmo: "small velvet ring box" é a caixa, não o anel; "the old watch of his grandfather" é o relógio. */
function mesmoObjeto2612(dita: string, novo: string): boolean {
  const base = (x: string) => nucleo(x.toLowerCase().split(/\s+(?:of|from|with|in|on|at|for|to|by|that|which|who|inside|under|made|and)\s+|[,;(:]/)[0].replace(/^(?:the|an?|his|her|their)\s+/, '').trim()).replace(/(?:es|s)$/, '')
  return !!base(novo) && base(dita) === base(novo)
}

/** Uma leitura por filme, e uma segunda só quando a conferência recusou por um detalhe. Nunca lança: sem chave, prazo, formato torto ou dúvida = null, e o filme é o de sempre. */
export async function lerObjeto2512(f: { historia: string; planos: readonly string[] }, opts: OpcoesSemanticas = {}): Promise<{ objeto: ObjetoDaHistoria2512 | null; recusa: RecusaDoObjeto2512 | null; ms: number; erro: string | null; leituras?: 1 | 2 }> {
  const planos = f.planos.slice(0, PLANOS_MAX).map((p) => limpa(p).slice(0, PLANO_MAX) || '-'), historia = limpa(f.historia).slice(0, HISTORIA_MAX)
  if (!planos.some((p) => p !== '-') || !historia) return { objeto: null, recusa: null, ms: 0, erro: 'vazio' }
  const lido: { recusa: RecusaDoObjeto2512 | null; objeto: string; look: string } = { recusa: null, objeto: '', look: '' }
  const pergunta = (motivo: string, prazoMs: number) => perguntaSemantica({ system: SISTEMA_OBJETO_2512, user: `NARRATION:\n${historia}\n\nSHOTS:\n${planos.map((p, i) => `${i + 1}. ${p}`).join('\n')}${motivo ? `\n\n${motivo}` : ''}`, nome: 'objeto', schema: ESQUEMA_OBJETO_2512 as unknown as Record<string, unknown>,
    ler: (x) => { if (!x || typeof x !== 'object' || !('object' in x)) return null; const c = conferirObjeto2512(x, { historia, planos }), o = x as { object?: unknown; look?: unknown }; lido.recusa = c.recusa; lido.objeto = limpa(o.object).slice(0, 60); lido.look = limpa(o.look).slice(0, 240); return { objeto: c.objeto } }, maxTokens: 360 }, { timeoutMs: 5_000, prazoTotalMs: 5_000, tentativasExtras: 0, ...opts, ...(motivo ? { timeoutMs: prazoMs, prazoTotalMs: prazoMs } : {}) })
  const total = Math.min(PRAZO_DO_OBJETO_MS, opts.prazoTotalMs ?? PRAZO_DO_OBJETO_MS), r = await pergunta('', total), primeira = lido.recusa, dita = lido.objeto, motivo = r.ok && !r.valor.objeto && primeira ? RELE_2612[primeira] : undefined
  if (!motivo || r.ms > SEGUNDA_LEITURA_ATE_MS) return { objeto: r.ok ? r.valor.objeto : null, recusa: primeira, ms: r.ms, erro: r.ok ? null : r.erro, leituras: 1 }
  // as duas cabem no prazo de sempre: quem espera é a foto da primeira cena. A segunda que falha não apaga o que a primeira disse
  const outro = !!primeira && OUTRO_OBJETO_2612.has(primeira)
  const s = await pergunta(`YOUR PREVIOUS ANSWER was "${dita}" (look: "${lido.look}") AND IT WAS REFUSED: ${motivo}. Read the narration and the shots again. ${outro ? 'If another physical object carries the story, answer that one; if none fits, the object is null.' : 'Correct the answer for that same object. Do not change to a different object; if it cannot be corrected, the object is null.'}`, Math.max(1, total - r.ms))
  const novo = s.ok ? s.valor.objeto : null, trocou = novo !== null && !outro && !mesmoObjeto2612(dita, novo.nome)
  return { objeto: trocou ? null : novo, recusa: s.ok && !trocou ? lido.recusa : primeira, ms: r.ms + s.ms, erro: null, leituras: 2 }
}

const MARCA = 'KEY OBJECT:'
/** A cena mostra o objeto: cita o nome ou a parte dele, não diz que ele falta e não é uma das que a leitura deixou de fora. */
/** "watch gears", "the truck door": o nome só diz de quem é a peça. As peças são as da ficha e as que as cenas usam. */
const pecaDepois = (o: ObjetoDaHistoria2512) => new RegExp(`^['’]?s?\\s+(?:${[...new Set([...o.palavras, ...(o.visual.toLowerCase().match(/[a-z-]{3,}/g) ?? []).filter((w) => !/^(?:with|and|the|its|one|two|three|four)$/.test(w))])].map(escapa).join('|')})(?![\\p{L}])`, 'iu')
const citacoes = (texto: string, o: ObjetoDaHistoria2512) => [...texto.matchAll(new RegExp(cita(o.nome, o.visual).source, 'giu'))].map((m) => ({ antes: texto.slice(0, m.index), depois: texto.slice(m.index + m[0].length) }))
const inteiroNaCena = (texto: string, o: ObjetoDaHistoria2512): boolean => { const peca = pecaDepois(o); return citacoes(texto, o).some((c) => !peca.test(c.depois)) }
/** "Macro shot of the gears. No watch in frame.": a cena diz que o objeto não está. Vale para a cena toda: na dúvida, o filme de hoje. */
const negado = (texto: string, o: ObjetoDaHistoria2512): boolean => citacoes(texto, o).some((c) => AUSENTE_ANTES.test(c.antes) || AUSENTE_DEPOIS.test(c.depois))
const estaNaCena = (texto: string, o: ObjetoDaHistoria2512): boolean => mostra(texto, cita(o.nome, o.visual, o.palavras)) && !negado(texto, o) && !o.fora.some((p) => limpa(texto).includes(p))
const umSoNoQuadro = (o: ObjetoDaHistoria2512): string => (o.um ? ` Never more than one ${o.nome} in frame.` : '')
const fichaDoPedido = (o: ObjetoDaHistoria2512): string => ` ${MARCA} wherever the ${o.nome} is seen it is the same one, ${o.visual}. Same kind, shape and colours in every shot.${umSoNoQuadro(o)}`
/** KINEO-FOTOS-QUE-COMBINAM-2612 — a mesma ficha quando a folha do objeto vai junto: ela diz qual imagem é ele, e a imagem manda na marca, na forma, nas peças e nas cores. */
const fichaComFolha2612 = (o: ObjetoDaHistoria2512, ref: number): string => ` ${MARCA} wherever the ${o.nome} is seen it is the one in <IMAGE_REF_${ref}>, ${o.visual}. Same make, shape, parts, colours and materials as that image in every shot; only its place in the frame, its size and the light change.${umSoNoQuadro(o)}`
/** As imagens de referência que o gerador de vídeo aceita num pedido. */
const IMAGENS_DO_MOTOR = 10
/** O pedido de um bloco com a folha do objeto: a imagem entra depois das pessoas (e antes das fotos das cenas, que vêm depois daqui), e a ficha passa a apontar para ela. `naCena` = o objeto está numa cena deste
 *  bloco sem que o texto o cite (a leitura apontou, ou o crítico o viu na foto): a ficha entra mesmo assim, no lugar de sempre. Bloco sem pessoa de referência, sem o objeto, sem endereço https ou sem espaço = o
 *  mesmo pedido, letra por letra. Com o elenco vazio da casa, o objeto pode ser a primeira referência. */
export function comFolhaDoObjeto2612(input: Record<string, unknown>, o: ObjetoDaHistoria2512 | null | undefined, folha: string | null | undefined, naCena = false, teto = 20_000, primeira = false): Record<string, unknown> {
  const ja = Array.isArray(input.image_urls) ? (input.image_urls as unknown[]) : [], prompt = input.prompt, url = String(folha ?? '').trim()
  if (!o || (!ja.length && !primeira) || ja.length >= IMAGENS_DO_MOTOR || ja.includes(url) || !/^https:\/\/\S+$/.test(url) || typeof prompt !== 'string') return input
  const ficha = fichaDoPedido(o), nova = fichaComFolha2612(o, ja.length), i = prompt.indexOf('\n')
  const com = prompt.includes(ficha) ? prompt.replace(ficha, () => nova) : naCena && i > 0 && !o.fora.some((p) => limpa(prompt.slice(i)).includes(p)) ? prompt.slice(0, i) + nova + prompt.slice(i) : prompt
  if (com === prompt || com.length > teto) return input
  if (!ja.length) {
    const { image_url: _abertura, ...semAbertura } = input
    return { ...semAbertura, prompt: com, image_urls: [url] }
  }
  return { ...input, prompt: com, image_urls: [...ja, url] }
}
/** A cena mostra o objeto, pela régua da ficha (a mesma de quem escreve a frase na foto e no pedido). */
export const objetoNaCena2612 = (texto: string, o: ObjetoDaHistoria2512 | null | undefined): boolean => !!o && typeof texto === 'string' && estaNaCena(texto, o)
/** A cena mostra o objeto, ou a leitura o viu nela sem o texto dizer o nome. É a régua da FOTO: "She rewinds the tape" traz o gravador para dentro do quadro, e sem a folha a foto inventa outro. */
export const objetoNaFoto2612 = (texto: string, o: ObjetoDaHistoria2512 | null | undefined): boolean => objetoNaCena2612(texto, o) || (!!o && typeof texto === 'string' && (o.vistas ?? []).some((p) => limpa(texto).includes(p)) && negado(texto, o) === false)
/** O pedido ao gerador de vídeo: a primeira linha é o cabeçalho, as outras são as cenas. A ficha entra no fim do cabeçalho, e só quando alguma cena deste pedido cita o objeto. */
export function comObjeto2512(pedido: string, o: ObjetoDaHistoria2512 | null | undefined, teto = 20_000): string {
  if (!o || typeof pedido !== 'string') return pedido
  const i = pedido.indexOf('\n'), cenas = i < 0 ? '' : pedido.slice(i), ficha = fichaDoPedido(o)
  // o bloco mostra outro exemplar (o carro de corrida de verdade ao lado do de brinquedo): "onde o carro aparecer é o mesmo" valeria para os dois
  if (o.fora.some((p) => limpa(cenas).includes(p))) return pedido
  if (pedido.includes(ficha) || !cenas.split('\n').some((l) => estaNaCena(l, o))) return pedido
  return pedido.length + ficha.length > teto ? pedido : pedido.slice(0, i) + ficha + cenas
}
/** O pedido sem a ficha, para as conferências que leem o plano. Sai só a linha que nós escrevemos: um "KEY OBJECT:" do texto da pessoa fica. */
export const semObjeto2512 = (inteiro: string, o: ObjetoDaHistoria2512 | null | undefined): string => {
  const pedido = o ? Array.from({ length: IMAGENS_DO_MOTOR }, (_, n) => fichaComFolha2612(o, n)).reduce((p, f) => p.replace(f, () => ''), inteiro) : inteiro // KINEO-FOTOS-QUE-COMBINAM-2612 — a ficha que aponta para a folha sai também
  return (o ? pedido.replace(fichaDoPedido(o), () => '') : pedido)
}
/** O começo do pedido da folha do rosto (promptDaFolha, lib/cinematic/folhaDePersonagem.ts): ela mostra a pessoa, e o objeto na mão dela iria parar em toda cena. */
const FOLHA = 'Character reference sheet, exactly one character'
/** KINEO-FOTOS-QUE-COMBINAM-2612 — o começo da frase que diz o que é a última imagem do pedido da foto. Com ela, o pedido já disse tudo do objeto: a frase cita o nome dele, e uma segunda passada daria ordem de
 *  presença a uma cena que não o pede. */
export const FOLHA_NA_FOTO_2612 = 'The last reference image is not a character:'
/** A foto de partida de uma cena: a mesma ficha, em uma frase, só na cena que cita o objeto. A cena que cita só uma peça ("tiny gears") ou outro nome dele não ganha ordem de presença nem de quantidade. */
export function comObjetoNaFoto2512(texto: string, o: ObjetoDaHistoria2512 | null | undefined): string {
  if (!o || typeof texto !== 'string' || texto.includes(FOLHA) || texto.includes(FOLHA_NA_FOTO_2612) || !estaNaCena(texto, o) || texto.includes(o.visual)) return texto
  return `${texto.replace(/\s+$/, '')}${/[.!?]\s*$/.test(texto) ? '' : '.'} ${inteiroNaCena(texto, o) ? `The ${o.nome} is ${o.visual}.${o.um ? ` Show exactly one ${o.nome}.` : ''}` : `If the ${o.nome} is in view, it is ${o.visual}.`}`
}

/** KINEO-CONTA-O-OBJETO-2612 — o que o crítico da foto conta: só na cena que mostra o objeto, e só se a história diz que é um só. */
export const umSoNaCena2612 = (texto: string, o: ObjetoDaHistoria2512 | null | undefined): { umSo?: string } => (o?.um && estaNaCena(texto, o) ? { umSo: o.nome } : {})

/** O pedido da sonda da casa: { tipo: 'objeto', historia, planos }. */
export function lerPedidoDoObjeto2512(b: unknown): { historia: string; planos: string[] } | null {
  const o = b && typeof b === 'object' ? (b as Record<string, unknown>) : null
  if (!o || o.tipo !== 'objeto' || typeof o.historia !== 'string' || !o.historia.trim() || o.historia.length > HISTORIA_MAX) return null
  return Array.isArray(o.planos) && o.planos.length >= 1 && o.planos.length <= PLANOS_MAX && o.planos.every((p) => typeof p === 'string' && !!p.trim() && p.length <= PLANO_MAX) ? { historia: o.historia, planos: o.planos as string[] } : null
}
