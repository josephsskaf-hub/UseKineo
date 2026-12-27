// KINEO-ASSUNTO-NA-CENA-2612 — "5 strange animals": a cena do segundo bicho perdia a ficha do primeiro (o juiz viu que não era dela) e ganhava no lugar o assunto do pedido, que era o primeiro bicho:
// "Main subject clearly visible in frame: a hoatzin bird standing in a swamp. A pangolin rolls into a ball." A conferência do fim (elencoDaIdeia2612) não pegava, porque procurava "standing" nas cenas.
// A regra: se outra cena já mostra o assunto e esta já mostra outra coisa concreta, a frase não entra aqui. Se nenhuma cena mostra o assunto, ela entra como sempre: é o que garante o assunto no filme.
import { ehPalavraDeGente2612 } from '@/lib/cinematic/fichaLimpa2612'

export type ModoAssuntoNaCena2612 = 'off' | 'public'
export const ASSUNTO_NA_CENA_2612: ModoAssuntoNaCena2612 = 'public'

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim(), escapa = (s: string) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')
const tem = (texto: string, w: string) => new RegExp('(?<![\\p{L}])' + escapa(w) + '(?:s|es)?(?![\\p{L}])', 'iu').test(texto)

// ── o núcleo do assunto ──
const GENERO = /^(?:bird|fish|animal|creature|insect|reptile|mammal|amphibian|beast|shark|whale|monkey|frog|snake|spider|lizard|tree|flower|plant|dinosaur)s?$/iu
const QUALIDADE = /^(?:strange|weird|rare|wild|deadly|dangerous|giant|huge|tiny|small|little|big|large|old|young|baby|cute|beautiful|amazing|bizarre|unusual|exotic|deep|sea|water|land|night|white|black|red|blue|green|yellow|orange|purple|pink|brown|grey|gray|golden|silver|dark|bright|tall|long|short|fast|slow|real|talking|flying|swimming|unknown|mysterious|extinct|living|dead|single|lone|first|last|main|\p{L}+(?:ous|ful|less|ish|ing|ed))$/iu
/** "a hoatzin bird standing in a swamp" → "hoatzin": a espécie quando o nome é genérico; senão o nome ("a giant dragon" → "dragon"). */
export function nucleoDoAssunto2612(frase: string): string {
  const np = limpa(frase).split(/\s(?:with|in|on|at|of|that|who|from|over|under|near|through|inside)\s|[,(]|(?<=(?<![\p{L}])(?!(?:the|two|one)\s)\p{L}{3,})\s\p{L}+ing(?![\p{L}])/iu)[0].split(' '), nome = np[np.length - 1] ?? '', antes = np[np.length - 2] ?? ''
  const n = GENERO.test(nome) && /^\p{L}{4,}$/u.test(antes) && !QUALIDADE.test(antes) ? antes : nome
  return n.toLowerCase().replace(/(?<=(?:x|ch|sh|ss))es$/u, '').replace(/(?<=\p{L}{2}[^s])s$/u, '')
}
/** Os nomes que provam o assunto na cena: a espécie e o próprio nome ("hoatzin", "bird"). */
export const nomesDoAssunto2612 = (frase: string): string[] => { const nome = limpa(frase).split(/\s(?:with|in|on|at|of|that|who|from|over|under|near|through|inside)\s|[,(]/u)[0].toLowerCase().split(' '), n = nucleoDoAssunto2612(frase); return [n, ...nome.filter((w) => GENERO.test(w))].filter((w, i, l) => w.length >= 3 && l.indexOf(w) === i) }

/** "five unusual real animals": o assunto é a lista inteira, e nenhuma cena mostra os cinco. Três irmãos ou cinco lobos não: ali o grupo é quem aparece. */
const LISTA_DE = /^(?:the\s+)?(?:three|four|five|six|seven|eight|nine|ten|[3-9]|1\d|20)\s+(?:[\p{L}-]+\s+){0,4}?(?:animals|creatures|birds|fish(?:es)?|insects|reptiles|mammals|species|beasts|places|locations|countries|cities|islands|things|objects|items|facts|foods|inventions|mysteries|plants|flowers|trees|buildings|machines|vehicles)(?![\p{L}])/iu
export const assuntoELista2612 = (frase: string, modo: ModoAssuntoNaCena2612 = ASSUNTO_NA_CENA_2612): boolean => modo === 'public' && LISTA_DE.test(limpa(frase))
/** A lista não entra em cena que já mostra um dos itens (ou qualquer outra coisa concreta). */
export const listaNaoCabe2612 = (plano: string, frase: string): boolean => assuntoELista2612(frase) && mostraOutraCoisa2612(plano, frase)

// ── a cena já mostra outra coisa? ──
const NAO_E_COISA = /^(?:camera|shot|frame|scene|view|angle|lens|background|foreground|light|lighting|sunlight|moonlight|shadows?|air|moment|end|start|story|detail|details|action|movement|motion|silence|sound|morning|evening|night|day|dawn|dusk|distance|center|middle|side|top|bottom|edge|way|time|look|style|film|animation|subject|viewer|wings?|head|eyes?|face|body|tail|legs?|feet|foot|beak|mouth|teeth|claws?|skin|fur|feathers|hands?|arms?)$/iu
/** O que a cena mostra, sem a frase do assunto, as fichas, o meio e o enquadramento. */
// a linha que vai ao motor: o relógio na frente ("0-5 s (shot 1, hard cut):") e as frases fixas do fim ("no readable text…", "Mouth closed…") também saem, só desta cópia de análise
const soAAcao = (plano: string): string => limpa(plano).replace(/^[\d.]+\s*-\s*[\d.]+\s*s\s*\(shot[^)]*\):\s*/iu, '').split(/\s*(?:no readable text|no legible words|Mouth closed|Same characters where present|Match returning designs|Final shot: finish)/iu)[0].replace(/(?:^|(?<=\.\s))[^.]*\b(?:look in this shot too|never real footage)[^.]*\.\s*/giu, '').replace(/Main subject clearly visible in frame:\s*[^.\n]+\./gu, ' ').replace(/^Film visual medium:[^.]*\.\s*/u, '').replace(/(?:Identity|Visible|consistent design|Named character in this shot):[^\n]*?\.(?=\s|$)/gu, ' ').split(/\b9:16\b/u)[0]
// ═══ ASSUNTO-DE-CATEGORIA-2712 — às vezes o leitor dá ao assunto o nome da categoria: "coffee brewing equipment", "a snack". Nenhuma cena escreve essa palavra; elas mostram "a hand coffee grinder",
// "popcorn". A conferência dava o assunto por ausente e punha a frase na última cena: a ação dela saía do texto e a foto já aprovada era jogada fora.
// A regra, só para coisa sem vida: comida, roupa e móvel têm lista, e uma cena tem de mostrar uma coisa dela ("street food" não se prova com uma rua). Nas outras categorias, vale a palavra própria do
// nome ("coffee" em "coffee brewing equipment"). Sem lista e sem palavra própria ("a product", "an object") = não se sabe, e a frase entra como sempre.
// Só o que é comida em qualquer frase: "orange sneakers", "nuts and bolts", "computer chips", "a traffic jam" e "a satellite dish" não provam nada (a fruta entra no plural, que cor não tem).
const FRUTA_2712 = 'fruit|apples|bananas?|oranges|lemons|limes|grapes?|cherries|strawberry|strawberries|blueberry|blueberries|raspberry|raspberries|peaches|pears|plums|mango(?:es)?|pineapple|watermelon|melons?|papaya|coconut|pomegranate|avocado(?:es)?'
const LEGUME_2712 = 'vegetable|tomato(?:es)?|potato(?:es)?|carrot|onion|garlic|bell peppers?|cucumber|broccoli|cauliflower|cabbage|lettuce|spinach|kale|pumpkin|zucchini|eggplant|celery|radish|mushrooms|corn (?:cob|kernel)|sweet corn|salad'
const BEBIDA_2712 = 'drink|beverage|coffee|tea|juice|smoothie|milk|soda|lemonade|cocktail|wine|beer'
const DOCE_2712 = 'dessert|chocolate|candy|candies|cookie|cake|cupcake|cheesecake|apple pie|pastry|pastries|croissant|donut|pancake|waffle|ice cream|pudding|brownie'
const PETISCO_2712 = 'snack|popcorn|potato chips|french fries|pretzel|walnuts?|cashews?|almonds?|peanuts?|granola'
const PRATO_2712 = 'food|meal|breakfast|lunch|dinner|plate of|bowl of|dish of|bread|sandwich|burger|pizza|pasta|noodles?|rice|soup|stew|salad|fried egg|boiled egg|omelette|cheese|butter|meat|steak|beef|pork|bacon|sausage|shrimp|sushi|taco|burrito|curry|cereal|oatmeal|yogurt|honey'
const FAMILIAS_2712: ReadonlyArray<readonly [RegExp, RegExp]> = ([
  ['fruits?', FRUTA_2712], ['vegetables?', LEGUME_2712], ['produce', `${FRUTA_2712}|${LEGUME_2712}`], ['drinks?|beverages?', BEBIDA_2712], ['desserts?', DOCE_2712], ['snacks?', `${PETISCO_2712}|${DOCE_2712}|${FRUTA_2712}`],
  ['foods?|ingredients?|meals?|dish(?:es)?', [PRATO_2712, FRUTA_2712, LEGUME_2712, DOCE_2712, PETISCO_2712].join('|')],
  ['clothes|clothing|garments?|outfits?', 'shirt|t-shirt|blouse|sweater|hoodie|jacket|(?:rain|over|trench |winter |lab |wool )coat|(?:wears?|wearing|in) (?:an?|his|her|the|their) (?:[\\p{L}-]+ ){0,2}coat|dress|skirt|pants|trousers|jeans|shorts|suit|necktie|bow tie|scarf|hat|baseball cap|gloves?|socks?|shoes?|sneakers?|boots?|sandals?|heels|uniform|kimono|robe'],
  ['furniture', 'chair|armchair|sofa|couch|table|desk|(?<!river |lake |sea |creek |stream |flower |garden |dry |rose )bed(?! of)|shelf|shelves|bookcase|wardrobe|cabinet|drawer|dresser|stool|bench|nightstand'],
] as const).map(([a, b]) => [new RegExp(`^(?:${a})$`, 'iu'), new RegExp(`(?<![\\p{L}])(?:${b})(?:s|es)?(?![\\p{L}])`, 'iu')] as const)
const CATEGORIA_2712 = /^(?:equipment|gear|tools?|devices?|gadgets?|products?|items?|objects?|things?|goods|supplies|accessory|accessories|foods?|vegetables?|fruits?|produce|ingredients?|meals?|dish(?:es)?|drinks?|beverages?|snacks?|desserts?|clothes|clothing|garments?|outfits?|furniture|materials?)$/iu
/** Qualidade que não distingue uma coisa da outra: "medieval", "wooden", "fresh". */
const DISTINGUE_POUCO_2712 = /^(?:medieval|modern|historic(?:al)?|traditional|classic|vintage|antique|wooden|metal(?:lic)?|plastic|electric(?:al)?|electronic|digital|industrial|professional|fresh|healthy|popular|common|basic|simple|special|pair|group|collection|variety|piece|local|organic|seasonal|homemade|delicious|tasty|colorful|warm|comfortable|casual|elegant|stylish|best|better|good|great|nice|cool|heavy|light|large|small|little|huge|tiny|long|short|high|full|same|other|many|much|more|most|some|such|this|that|these|those|every|each|only|main|real|true|different|random|useful|important|necessary|home|house|everyday|daily|type|types|kind|kinds|sort|sorts|style|the|his|her|its|our|your|their|all|any|few|one|two|six|ten|new|old|big|hot|top|own|odd|set)$/iu
/** Qualidade em outro lugar, aqui diz de quem ou para quê é a coisa: "baby clothes", "camping gear". */
const PARA_QUE_2712 = /^(?:baby|sea|water|night|camping|fishing|hunting|cooking|baking|gardening|gaming|climbing|cleaning|painting|sewing|knitting|swimming|diving|riding|skiing|surfing|running|hiking|writing|drawing|welding|brewing)$/iu
/** O assunto é uma categoria e o filme já mostra uma coisa dela: a frase do assunto não entra em cena nenhuma. */
export function categoriaJaAparece2712(planos: readonly string[], frase: string, modo: ModoAssuntoNaCena2612 = ASSUNTO_NA_CENA_2612): boolean {
  const nome = limpa(frase).split(/\s(?:with|in|on|at|of|for|that|who|from|over|under|near|through|inside)\s|[,(]/iu)[0].toLowerCase().split(' '), nucleo = nome[nome.length - 1] ?? ''
  if (modo !== 'public' || !CATEGORIA_2712.test(nucleo)) return false
  const proprias = nome.slice(0, -1).filter((w) => /^\p{L}{3,}$/u.test(w) && !CATEGORIA_2712.test(w) && (!QUALIDADE.test(w) || PARA_QUE_2712.test(w)) && !DISTINGUE_POUCO_2712.test(w)), acoes = planos.map(soAAcao)
  const familia = FAMILIAS_2712.find(([nomeDela]) => nomeDela.test(nucleo))
  const temPropria = acoes.some((a) => proprias.some((w) => tem(a, w)))
  // "dog food", "baby clothes": a lista prova a comida e a roupa, e a palavra própria tem de aparecer em alguma cena.
  return familia ? (proprias.length === 0 || temPropria) && acoes.some((a) => familia[1].test(a)) : temPropria
}

/** Outra cena já mostra o assunto, e esta já mostra outra coisa concreta: a frase do assunto não cabe aqui. */
export const temCenaPropria2612 = (planos: readonly string[], i: number, frase: string, modo: ModoAssuntoNaCena2612 = ASSUNTO_NA_CENA_2612): boolean => { const nomes = nomesDoAssunto2612(frase), cita = (p: string) => nomes.some((n) => tem(soAAcao(p), n)); return modo === 'public' && nomes.length > 0 && !cita(planos[i] ?? '') && planos.some((p, j) => j !== i && cita(p)) && mostraOutraCoisa2612(planos[i] ?? '', frase) }

const DE_CAMERA = /^(?:close-?up|closeup|wide|medium|macro|tracking|low-angle|high-angle|overhead|aerial|slow|push-in|pull-back|pan|tilt|zoom|handheld|static|establishing|extreme|full|over-the-shoulder|photoreal|photorealistic|animated|anime|opening|final|shot|film|main|period|setting|place|blocky|everyone|everybody|respect|hold|keep|show|match|same)$/iu
const NAO_E_SUJEITO = /^(?:it|its|he|his|she|her|hers|they|their|them|this|that|these|those|we|you|i|there|here|then|now|and|but|or|so|as|while|when|where|in|on|at|of|with|from|to|into|over|under|near|by|for|through|across|behind|inside|outside|against|between|around|up|down|no|not|only|all|both|each|every|one|two|three|still|again|the|an?|\p{L}+ly|\p{L}{2,}ing)$/iu
/** O sujeito dito sem artigo no começo da frase: "Pangolins curl…", "Nina walks…", "Wild horses run…". Pronome sozinho ("It opens…") não conta. */
const sujeitoSemArtigo = (frase: string, doAssunto: ReadonlySet<string>): boolean => {
  if (/^\W*(?:his|her|their|its)\s/iu.test(frase)) return ehPalavraDeGente2612(frase.split(/\s+/).slice(1, 3).join(' ').replace(/\s\p{L}+s$/u, '')) // "Her brother waves" é outra pessoa; "Its red eyes blink", não
  const ws = frase.replace(/^[^.]*?\b(?:close-?up|shot|view)\s+of\s+/iu, '').replace(/^[^\p{L}]+/u, '').split(/\s+/).map((w) => w.replace(/[^\p{L}-]/gu, '')).filter(Boolean); let i = 0
  while (i < ws.length - 1 && QUALIDADE.test(ws[i]) && !DE_CAMERA.test(ws[i])) i++ // "Wild horses": a qualidade passa, o nome fica
  const n = ws[i] ?? ''
  if (/^\p{Lu}\p{L}+ly$/u.test(ws[0] ?? '') && /^\p{Ll}+s$/u.test(ws[1] ?? '')) return true // "Emily walks alone"; "Slowly, it turns" e "Slowly the bird turns" não têm verbo logo depois
  return n.length >= 2 && ws.length > 1 && !NAO_E_SUJEITO.test(ws[0]) && !NAO_E_SUJEITO.test(n) && !DE_CAMERA.test(n) && !NAO_E_COISA.test(n) && ![...doAssunto].some((w) => tem(n, w))
}

/** Outra coisa concreta que não é o assunto, nem câmera, nem luz, nem parte do corpo: "an axolotl rests on the lake bed", "Pangolins curl up". "It spreads its wings" não mostra outra coisa. */
export function mostraOutraCoisa2612(plano: string, frase: string): boolean {
  const acao = soAAcao(plano), doAssunto = new Set((frase.toLowerCase().match(/[\p{L}-]{3,}/gu) ?? []))
  if (acao.split(/(?<=[.!?])\s+/u).some((f) => sujeitoSemArtigo(f, doAssunto))) return true
  return [...acao.matchAll(/(?<![\p{L}])(?:an?|the|two|three|several|some)\s+(?=((?:[\p{L}-]+(?:\s+|(?=[.,;:!?]|$))){1,4}))/giu)].some((m) => {
    const ws = m[1].trim().toLowerCase().split(/\s+/), corte = ws.findIndex((w, i) => i > 0 && /^(?:in|on|at|of|with|and|over|under|near|from|to|into|by|as|is|are|its|his|her|the|an?|\p{L}{3,}s|\p{L}+ing)$/iu.test(w)), np = corte > 0 ? ws.slice(0, corte) : ws, n = np[np.length - 1]
    return n.length >= 3 && !np.some((w) => NAO_E_COISA.test(w)) && !QUALIDADE.test(n) && !doAssunto.has(n)
  })
}
