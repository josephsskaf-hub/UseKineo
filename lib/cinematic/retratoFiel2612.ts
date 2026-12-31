// KINEO-FICHA-FIEL-2612 — a pessoa do filme é a que o cliente escreveu. A ideia dizia "She wears an olive work shirt with rolled sleeves" e o motor lia "1960s dress: shift dresses, beehive,
// bouffant hair"; a pele e as maçãs do rosto sumiam porque o leitor só aceitava palavras de uma lista, e a outra ficha parava no meio ("with rolled."). Aqui se lê a FRASE inteira:
// quem é o dono dela (o nome, ou "She" depois do nome), até onde vai a descrição (o verbo da cena para) e o que ela diz: idade, corpo e roupa, palavra por palavra.
// Depois a ficha é UMA: o que o cliente escreveu, e da década só o que ele não escreveu. Módulo puro: sem rede, sem banco. Dúvida sobre o dono = a ficha fica como estava.
import { PERSONAGEM_MAX_PERSONAGENS, type FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { ateACena2612, ehPalavraDeGente2612 } from '@/lib/cinematic/fichaLimpa2612'
import { generoDoNome, pistasDaEpoca, type Epoca } from '@/lib/cinematic/elencoEpoca'
import { travarEstiloDaFicha } from '@/lib/cinematic/elencoTrava'
import { figuraConhecida } from '@/lib/cinematic/personagemAjuste'
import type { StyleAnchor } from '@/lib/cinematic/sceneStyle'
import { roupaDeQuem2612 } from '@/lib/cinematic/roupaDaDecada2612'
import { DO_PEDIDO_2612, FICHA_FIEL_2612, type ModoFichaFiel2612 } from '@/lib/cinematic/fichaFielChave2612'

export const FICHAS_POR_FILME_2612 = PERSONAGEM_MAX_PERSONAGENS
export const FICHA_FIEL_2612_VERSAO = 'ficha_fiel_2612_v1'

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim(), escapa = (s: string) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')
const pal = (s: string, f = 'iu') => new RegExp('(?<![\\p{L}\\p{N}])(?:' + s + ')(?![\\p{L}\\p{N}])', f)
const ROUPA = pal('shirts?|t-shirts?|tees?|blouses?|(?:tank|crop|halter|silk|lace|knit|cotton)\\s+tops?|sweaters?|jumpers?|cardigans?|hoodies?|sweatshirts?|jackets?|blazers?|coats?|overcoats?|raincoats?|peacoats?|trench coats?|parkas?|vests?|waistcoats?|suits?|tuxedos?|spacesuits?|jumpsuits?|dress|dresses|gowns?|skirts?|trousers|pants|jeans|shorts|leggings|overalls|dungarees|uniforme?s?|scrubs|robes?|kimonos?|saris?|sarees?|kaftans?|tunics?|cloaks?|capes?|ponchos?|shawls?|scarf|scarves|ties?|bow ties?|gloves?|boots?|shoes?|sneakers|sandals|heels|hats?|caps?|beanies?|berets?|helmets?|hoods?|hijabs?|turbans?|veils?|aprons?|pajamas|pyjamas|swimsuits?|bikinis?|armou?r|costumes?|outfits?|clothes|clothing|denim|rags|' +
  'camisas?|camisetas?|blusas?|casacos?|jaquetas?|ternos?|vestidos?|saias?|calças?|jalecos?|avental|chapéus?|bonés?|cachecol|botas?|sapatos?|chaquetas?|abrigos?|faldas?|pantalon(?:es)?|trajes?|sombreros?|bufandas?|zapatos?|chemises?|vestes?|manteaux?|robes?|pantalons?|chapeaux?|écharpes?|mäntel|mantel|kleid(?:er)?|jacken?|hemd(?:en)?|schuhe?|pullover|mützen?|handschuhe?|stiefel|schals?|röcke|blusen?|anzug|anzüge|hüte|jupes?|costumes?|chaussures?|bottes?|gants?|bonnets?|cravates?|blousons?|guantes|gorras?|corbatas?|suéter(?:es)?|vaqueros|luvas?|gorros?|moletom|gravatas?|tênis|sandálias?|macacão|macacões|capas?|pijamas?|giacc(?:a|he)|cappott[oi]|vestit[oi]|camici[ae]|pantaloni|scarpe|stivali|cappell[oi]|gonn[ae]|maglion[ei]|guanti|sciarp[ae]|divis[ae]')
const CABELO = pal('hair|haired|[\\p{L}]+-haired|curls|curly|braids?|braided|ponytails?|pigtails?|buns?|bald|balding|afro|dreadlocks|locs|bangs|fringe|pixie cut|bob|crew cut|buzz cut|mohawk|shaved head|blonde?|brunette|redhead|cabelos?|careca|tranças?|cachos|calv[oa]|pelo|rubi[oa]|loir[oa]|cheveux|chauve|tresses?|haare|haar|glatze|zöpfe|capelli')
/** O corpo: pele, rosto, olhos, porte, barba, marca. */
const CORPO = pal('skin|skinned|[\\p{L}]+-skinned|face|faced|[\\p{L}]+-faced|eyes?|eyed|[\\p{L}]+-eyed|eyebrows?|cheekbones?|cheeks?|nose|lips?|jaw|jawline|chin|freckles?|freckled|scars?|wrinkles?|beard|bearded|moustache|mustache|goatee|stubble|clean-shaven|unshaven|hairy|glasses|tattoos?|build|figure|body|teeth|dimples?|complexion|complexioned|hands|shoulders|tall|short|slim|slender|thin|skinny|stocky|heavyset|plump|chubby|muscular|petite|lean|lanky|pregnant|pale|tan|tanned|black|white|asian|latina|latino|african|indian|arab|' +
  'pele|rosto|olhos|barba|bigode|sardas|óculos|alt[oa]|magr[oa]|gord[oa]|negr[oa]|branc[oa]|piel|ojos|cara|bigote|pecas|gafas|delgad[oa]|flac[oa]|peau|visage|yeux|barbe|moustache|lunettes|haut|augen|gesicht|bart|brille')
const NUMERO = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?'
const IDADE = new RegExp('(?<![\\p{L}\\p{N}])(?:(?:about|around|approximately|almost|nearly)\\s+)?(?:(?:\\d{1,3}|' + NUMERO + ')(?:-|\\s)years?(?:-|\\s)old|aged\\s+(?:\\d{1,3}|' + NUMERO + ')|in\\s+(?:her|his|their)\\s+(?:early\\s+|mid(?:dle)?[\\s-]+|late\\s+)?(?:teens|twenties|thirties|forties|fifties|sixties|seventies|eighties|nineties)|(?:de|com)?\\s?\\d{1,3}\\s+(?:anos|años|ans|jahre(?:\\s+alt)?|anni))(?![\\p{L}\\p{N}])', 'iu')
const SO_ANOS = new RegExp('^(?:\\d{1,3}|' + NUMERO + ')(?=\\s*(?:,|and\\b|$))', 'iu')
const E = '(?:is|are|was|é|era|es|est|était|ist|war|è)', ARTIGO = '(?:an?|the|one|um|uma|un|una|une|ein|eine|einen|uno|il|le|la|el|o|der|die|das)'
const VESTE = '(?:wears?|wore|(?:is|are)\\s+wearing|was\\s+wearing|is\\s+dressed\\s+in|was\\s+dressed\\s+in|dresses\\s+in|veste|usa|vestia|usava|está\\s+vestindo|está\\s+usando|viste|lleva|vestía|llevaba|porte|portait|trägt|trug|indossa)'
const TEM = '(?:has|have|had|tem|tinha|tiene|tenía|hat|hatte)'
const ELA = '(?:she|ela|ella|elle|sie|lei)', ELE = '(?:he|ele|él|il|er|lui)', ELES = '(?:they)'
/** Depois daqui não é mais a pessoa: outra oração. */
const OUTRA_ORACAO = /\s+(?:who|that|which|when|while|because|but|so|until|before|after|where|since|if|quando|enquanto|porque|mas|que|cuando|mientras|pero|qui|quand|mais|weil|aber|als|used|once|as\s+(?:she|he|they|it|the|an?|her|his|if|though)|to(?!\s+(?:(?:her|his|their|its|the)\s+)?(?:mid-?\s?)?(?:\p{L}+\s+)?(?:knees?|ankles?|floor|ground|waist|toes?|feet|neck|chin|chest|elbows?|wrists?|shoulders?|thighs?|calf|calves|hips?|throat|top|hem|brim|collar)(?![\p{L}])))\s.*$|,\s*(?:der|die|das)\s.*$/iu
/** "in a blue coat standing in a dark room": o que ela FAZ não é o que ela veste. Cicatriz que desce e trança que cai continuam sendo ela. */
const FAZENDO = /\s+(?:standing|sitting|walking|waiting|looking|staring|gazing|holding|carrying|reading|writing|working|living|kneeling|lying|sleeping|driving|riding|crying|smiling|laughing|leaning|searching|playing|talking|speaking|watching|fighting|hiding|hunting|trying|cooking|baking|singing|dancing|travell?ing|returning|entering|leaving|arriving|exploring|chasing|fleeing|flying|swimming|climbing|crossing|opening|closing|running(?!\s+(?:down|across|along|over|through|from)\s+(?:his|her|their|the|one)\s+(?:\p{L}+\s+)?(?:cheek|face|arm|neck|eye|eyebrow|jaw|forehead|nose|chest|back|leg|hand|chin|lip|temple)s?)|em\s+pé|de\s+pie|parad[oa]|sentad[oa]|andando|correndo|corriendo|olhando|mirando|segurando|sosteniendo|caminhando|caminando|esperando|debout|assise?)(?![\p{L}]).*$/iu

/** Negação e desejo antes da descrição: "without wearing a hat", "is not a tall woman", "hates wearing red". O que não é, não entra. */
const NAO_E = /(?:^|[^\p{L}])(?:not|never|no\s+longer|without|instead\s+of|rather\s+than|stop(?:s|ped)?|quit|hates?|hated|avoids?|avoided|refuses?|refused|dislikes?|dreams?\s+of|dreamed\s+of|imagines?|imagined|wants?|wanted|wishes|wished|used|\p{L}+n['’]t|não|nunca|jamais|sem|deixou\s+de|odeia|sin|odia|nada\s+de|sans|pas|ohne|nicht|nie|kein(?:e|en|er|em)?)(?:\s+(?:even|ever|really|always|to|a|be|been|being|by|about|from|mais|más|plus|mehr)){0,2}\s*$/iu
const COMECA_LUGAR = /^(?:at|on|from|near|inside|outside|behind|under|over|between|among|about|into|onto|by|beside|above|below|across|around|through|na|no|nas|nos|em|en|sur|dans|chez|auf|im|am|beim|zu)(?![\p{L}])/iu
const COMECA_NEGANDO = /^(?:as\s+\p{L}+\s+as|like|once|formerly|not|never|no\s+longer|neither|nothing|anything\s+but|não|nunca|nem|nunca|nicht|kein(?:e|en|er|em)?|pas|jamais)(?![\p{L}])/iu
/** Os verbos que só querem dizer vestir. Todo outro ("usa uma lanterna", "lleva una caja", "porte une valise", "trägt eine Kiste") também é carregar: só conta com roupa ou acessório depois. */
const SO_DE_VESTIR = /^(?:wears?|wore|wearing|(?:is|are|was)\s+wearing|(?:is|was)\s+dressed\s+in|dresses\s+in|veste|vestia|está\s+vestindo|viste|vestía|indossa)(?=\s)/iu, NAO_SE_VESTE = /^(?:an?\s+)?(?:\p{L}+\s+)?(?:smile|grin|frown|expression|look|mask\s+of\s+\p{L}+)(?![\p{L}])/iu
const ACESSORIO = pal('glasses|sunglasses|necklaces?|earrings?|rings?|bracelets?|watch|crown|tiara|headphones|backpack|belt|mask|eyepatch|badge|óculos|colar|brincos?|anel|pulseira|relógio|coroa|mochila|cinto|máscara|gafas|collar|aretes|pendientes|anillo|reloj|corona|cinturón|lunettes|collier|bague|montre|couronne|ceinture|masque|brille|kette|ring|gürtel|krone|maske')
/** Roupa, cabelo ou traço do corpo: é da pessoa. */
export const ehDaPessoa2612 = (t: string): boolean => temRoupa(t) || temCabelo(t) || CORPO.test(t)
/** Só brinco, óculos, anel: enfeita, não veste. A roupa de verdade continua faltando. */
export const soAcessorio2612 = (t: string): boolean => ACESSORIO.test(t) && !temRoupa(t)
/** Onde cada peça fica. O figurino da ficha é o primeiro que o pedido veste: a peça seguinte só entra onde ainda não há nada ("a red coat" + "heavy boots"), nunca por cima ("a school uniform" + "pink pajamas"). */
const NO_CORPO: ReadonlyArray<readonly [string, RegExp]> = [
  ['pes', pal('boots?|shoes?|sneakers|sandals|heels|slippers|flip-flops|botas?|sapatos?|tênis|sandálias?|zapatos?|chaussures?|bottes?|schuhe?|stiefel|scarpe|stivali')],
  ['cabeca', pal('hats?|caps?|beanies?|berets?|helmets?|hoods?|hijabs?|turbans?|veils?|chapéus?|bonés?|gorros?|gorras?|sombreros?|chapeaux?|bonnets?|mützen?|hüte|hut|cappell[oi]')],
  ['pescoco', pal('scarf|scarves|ties?|bow ties?|cachecol|bufandas?|gravatas?|corbatas?|écharpes?|cravates?|schals?|sciarp[ae]')], ['maos', pal('gloves?|luvas?|guantes|gants?|handschuhe?|guanti')],
  ['por_cima', pal('jackets?|blazers?|coats?|overcoats?|raincoats?|peacoats?|trench coats?|parkas?|cloaks?|capes?|ponchos?|shawls?|vests?|waistcoats?|cardigans?|casacos?|jaquetas?|capas?|chaquetas?|abrigos?|vestes?|manteaux?|blousons?|mäntel|mantel|jacken?|giacc(?:a|he)|cappott[oi]')],
  ['avental', pal('aprons?|avental|aventais|delantal|tablier|schürze')],
  ['tronco', pal('shirts?|t-shirts?|tees?|blouses?|tops?|sweaters?|jumpers?|hoodies?|sweatshirts?|camisas?|camisetas?|blusas?|suéter(?:es)?|moletom|chemises?|pulls?|hemd(?:en)?|blusen?|pullover|camici[ae]|maglion[ei]')],
  ['pernas', pal('skirts?|trousers|pants|jeans|shorts|leggings|saias?|calças?|faldas?|pantalon(?:es)?|vaqueros|jupes?|pantalons?|hosen?|rock|röcke|pantaloni|gonn[ae]')],
]
/** Vestido, uniforme, terno, pijama, trapos, "all black": veste o corpo todo. */
const partesDoCorpo = (peca: string): Set<string> => {
  if (soAcessorio2612(peca)) return new Set()
  const s = new Set(NO_CORPO.filter(([, re]) => re.test(peca)).map(([n]) => n)), resto = NO_CORPO.reduce((x, [, re]) => x.replace(new RegExp('(?:(?<![\\p{L}])(?:suit|dress|tuxedo|uniform|pajama|pyjama)\\s+)?' + re.source, 'giu'), ' '), peca) // "a suit jacket", "dress shoes": o nome da frente só diz de que tipo é a peça
  if (!s.size || temRoupa(resto)) { s.add('tronco'); s.add('pernas') }
  return s
}
const cabeJunto = (ja: readonly string[], nova: string): boolean => { const ocupado = new Set(ja.flatMap((p) => [...partesDoCorpo(p)])); return ![...partesDoCorpo(nova)].some((p) => ocupado.has(p)) }
/** De outra frase, só as peças que cabem: "a wool hat and pink pajamas" sobre o uniforme deixa o chapéu. O pedaço sem peça ("and silver buttons") segue com a peça dele. */
function pecasQueCabem(ja: readonly string[], nova: string): string | null {
  // "a black and white scarf": o pedaço sem peça, antes ou depois, é da peça vizinha
  const soltas: string[] = [], dePeca = (p: string) => temRoupa(p) || ACESSORIO.test(p)
  for (const p of nova.split(/,\s+(?:and\s+)?|\s+(?:and|e|y|et|und)\s+/iu)) if (soltas.length && (!dePeca(p) || !dePeca(soltas[soltas.length - 1]))) soltas[soltas.length - 1] += ' and ' + p; else soltas.push(p)
  const ficam = soltas.filter((p) => cabeJunto(ja, p))
  return ficam.length === soltas.length ? nova : ficam.join(' and ') || null
}
/** A roupa que o verbo diz, ou null: o objeto do verbo ambíguo tem de ser de vestir. */
const roupaDoVerbo = (verbo: string, d: string): string | null => (!d || NAO_SE_VESTE.test(d) || COMECA_NEGANDO.test(d) || (!SO_DE_VESTIR.test(verbo.trim() + ' ') && !temRoupa(d) && !ACESSORIO.test(d)) ? null : 'wearing ' + d)

/** "is in a black car" é lugar; "is in a red coat" e "is in her thirties" descrevem. */
const predicadoDescreve = (p: string): boolean => !COMECA_NEGANDO.test(p) && !COMECA_LUGAR.test(p) && (!/^in\s/iu.test(p) || temRoupa(p.split(/,\s+/)[0]) || IDADE.test(p.split(/,\s+/)[0]))

export interface Retrato2612 { nome: string; idade: string | null; corpo: string | null; roupa: string | null }
/** Palavra que é roupa numa língua e outra coisa em inglês ("rock band", "a small hut", "a garden hose", "pull"): só conta na língua dela. */
const ROUPA_NA_LINGUA = [/(?<![\p{L}])(?:ein|eine|einen|einem|der|die|das|den|dem|und|mit|trägt|trug|\p{Ll}+(?:en|er|es|em))\s+(?:\p{Ll}+\s+){0,2}(?:Rock|Hut|Hosen?)(?![\p{L}])/u, /(?<![\p{L}])(?:un|le|son|des|ses|les)\s+(?:\p{L}+\s+)?pulls?(?![\p{L}])/iu]
/** A loja, a fábrica e o bolso não são a roupa: "in a coat factory", "a hat shop". */
const DE_COISA = pal('shops?|stores?|factory|factories|company|companies|designers?|makers?|racks?|hooks?|closets?|boutiques?|brands?|models?|sellers?|salesm[ae]n|store|departments?|hangers?')
const temRoupa = (t: string) => { const m = ROUPA.exec(t); return ROUPA_NA_LINGUA.some((re) => re.test(t)) || (!!m && !(DE_COISA.exec(t.slice(m.index + m[0].length))?.index === 1 && !ROUPA.test(t.slice(m.index + m[0].length)))) }, temCabelo = (t: string) => CABELO.test(t)
export { temRoupa as temRoupaEscrita3112 }
/** A frase até onde ela ainda descreve: para no verbo da cena e na oração seguinte, sem deixar ligação solta no fim. */
const soDescricao = (t: string): string => ateACena2612(limpa(t).replace(/\s+who\s+(?:wears|is\s+wearing)\s+/iu, ', wearing ').replace(OUTRA_ORACAO, '').replace(FAZENDO, '')).replace(/^(?:and|e|y|et|und)\s+/iu, '').replace(/[\s,;:.–—-]+$/u, '').replace(/\s+(?:and|or|with|in|of|a|an|the|her|his|wearing|e|y|et|und|com|con)$/iu, '').trim()
const semArtigo = (t: string) => t.replace(new RegExp('^' + ARTIGO + '\\s+', 'iu'), '')
/** O trecho aberto por "with" ou "wearing", inteiro, se ele fala mesmo de corpo, cabelo ou roupa. null = não fala. */
export function descricaoInteira2612(trecho: string, modo: ModoFichaFiel2612 = FICHA_FIEL_2612): string | null {
  if (modo !== 'public') return null
  const d = soDescricao(trecho)
  return d.split(' ').length >= 2 && (temRoupa(d) || temCabelo(d) || CORPO.test(d)) ? d : null
}
/** Os pedaços entre vírgulas, enquanto ainda descrevem a pessoa. O primeiro que não descreve fecha. */
function pedacosQueDescrevem(t: string, primeiroSolto: boolean): string[] {
  const saida: string[] = []
  for (const [i, p0] of t.split(/,\s+/).entries()) {
    const p = soDescricao(p0), inteiro = p === p0.trim().replace(/[\s.]+$/u, '')
    const diz = /^(?:wearing|dressed\s+in)\s/iu.test(p) || IDADE.test(p) || temRoupa(p) || temCabelo(p) || CORPO.test(p) || ACESSORIO.test(p) || (i === 0 && primeiroSolto && ehPalavraDeGente2612(p))
    // "is 45, tired, in a wrinkled white shirt": o estado no meio não fecha a descrição; uma oração fecha
    if (p && !diz && inteiro && (i > 0 || !primeiroSolto) && /^(?:and\s+)?\p{L}+(?:\s+\p{L}+)?$/iu.test(p)) continue
    if (!p || !diz) break
    saida.push(p)
    if (!inteiro) break
  }
  return saida
}
/** Junta as peças num retrato: a idade sai do corpo quando está sozinha; a roupa é o que vem de "wearing". */
function partes(pedacos: readonly string[]): { idade: string | null; corpo: string[]; roupa: string[] } {
  const r = { idade: null as string | null, corpo: [] as string[], roupa: [] as string[] }
  for (const p of pedacos) {
    const idade = IDADE.exec(p)
    if (idade && idade[0].trim().length >= p.length - 1) { r.idade ??= idade[0].trim(); continue }
    const v = /^(.*?)[,\s]*\b(?:and\s+)?(?:wearing|dressed\s+in|vestindo|usando|vestid[oa]\s+(?:de|com|con)|vistiendo|llevando|portant)\s+(.+)$/iu.exec(p)
    if (v && NAO_E.test(v[1])) { const so = v[1].replace(NAO_E, '').trim(); if (so) r.corpo.push(so); continue }
    if (v) { if (v[1].trim()) r.corpo.push(v[1].trim()); r.roupa.push(v[2].trim()); continue }
    const em = /^(.*?)\s*\bin\s+((?:an?|the|his|her)\s+.+)$/iu.exec(p)
    if (em && temRoupa(em[2]) && !temRoupa(em[1])) { if (em[1].trim()) r.corpo.push(em[1].trim()); r.roupa.push(em[2].trim()); continue }
    if ((temRoupa(p) || ACESSORIO.test(p)) && !temCabelo(p) && !CORPO.test(p) && !ehPalavraDeGente2612(p)) r.roupa.push(p); else r.corpo.push(p)
  }
  return r
}
const generoEscrito = (t: string): 'man' | 'woman' | null => {
  const ela = pal('woman|girl|lady|mother|daughter|sister|wife|widow|grandmother|mulher|menina|moça|mujer|niña|chica|femme|fille|frau|mädchen').test(t), ele = pal('man|boy|guy|gentleman|father|son|brother|husband|grandfather|homem|menino|hombre|niño|chico|homme|garçon|mann|junge').test(t)
  return ela === ele ? null : ela ? 'woman' : 'man'
}

/** Depois desta frase, "she", "he" ou "they" ainda é o dono? Só se ela não traz outra pessoa que o pronome possa ser: "Clara visits her mother. She wears…" não se sabe de quem é. */
type Pronomes2612 = { woman: boolean; man: boolean; plural: boolean }
const VARIOS = pal('twins?|triplets|children|kids|sons|daughters|brothers|sisters|parents|friends|men|women|boys|girls|people|couple|family|team|crew|students|soldiers|two|three|four|five|both|others?|filhos|filhas|crianças|amigos|hijos|niños|amigos|enfants|amis|kinder|freunde')
function soODono(frase: string, nome: string, ehDele: boolean): Pronomes2612 {
  // hora e quantidade não são gente: "wakes up at 6 am", "walks 3 miles"
  const resto = frase.replace(pal(escapa(nome), 'gu'), ' ').replace(/\d+|(?<![\p{L}])(?:years?|anos?|años?|ans|jahre)(?![\p{L}])/giu, ' '), maiusculas = [...resto.matchAll(/(?<=(?<![\p{L}])([\p{Ll}]+),?\s)\p{Lu}\p{Ll}{2,}/gu)], outrosNomes = maiusculas.map((m) => generoDoNome(m[0]))
  // "meets Dora": nome que a tabela não conhece pode ser qualquer um dos dois; depois de "in", "at", "the" costuma ser lugar ou data
  const alemao = /(?<![\p{L}])(?:ist|und|mit|ein|eine|einen|einem|trägt|hat|der|das)(?![\p{L}])/u.test(resto), desconhecido = !alemao && maiusculas.some((m) => !generoDoNome(m[0]) && !/(?<![\p{L}])(?:an?|the|her|his|their|its|one|um|uma|o|un|una|el|la)\s+(?:[\p{Ll}-]+\s+){0,3}$/iu.test(resto.slice(0, m.index)) && !/^(?:in|at|on|from|of|near|the|to|every|last|next|this|since|until|by|em|no|na|de|do|da|en|el|la|à|au|im|am)$/iu.test(m[1]))
  const plural = !VARIOS.test(resto) && !outrosNomes.some(Boolean) && !desconhecido
  // "Clara is a woman with…": as palavras de gente falam dela mesma
  const gente = ehDele ? null : generoEscrito(resto), semGenero = !ehDele && ehPalavraDeGente2612(resto) && !gente
  const livre = (g: 'man' | 'woman') => gente !== g && !semGenero && !desconhecido && !outrosNomes.includes(g)
  return { woman: livre('woman'), man: livre('man'), plural: plural && !gente && !semGenero }
}

/** O que o texto escreve de cada nome, com a palavra dele. Só os nomes pedidos; quem não é descrito não volta. */
export function retratosEscritos2612(texto: string, nomes: readonly string[]): Retrato2612[] {
  const lista = nomes.map(limpa).filter((n) => /^\p{Lu}/u.test(n))
  const junto = new Map(lista.map((n) => [n, { idade: null as string | null, corpo: [] as string[], roupa: [] as string[], genero: generoDoNome(n) }]))
  let troca = false, vestidoAntes = new Map<string, readonly string[]>()
  const antesDaFrase = (x: { roupa: string[] }): readonly string[] => { for (const [n, y] of junto) if (y === x) return vestidoAntes.get(n) ?? []; return [] }
  const poe = (nome: string, pedacos: readonly string[]) => {
    const x = junto.get(nome), p = partes(pedacos)
    if (!x) return
    x.idade ??= p.idade
    // a primeira descrição do corpo manda; a segunda só entra se traz o que falta
    for (const c of p.corpo) if (!x.corpo.some((y) => y.toLowerCase().includes(c.toLowerCase()))) x.corpo.push(c)
    // as peças se somam ("earrings" e depois "a red coat"); a mesma peça dita outra vez não repete, e a roupa que ela troca depois ("later she wears…") não entra na ficha
    for (const r of p.roupa) if (!x.roupa.some((y) => y.toLowerCase().includes(r.toLowerCase()) )) {
      // a mesma frase descreve um figurino só; o conflito é com o que OUTRA frase já vestiu
      const cabe = troca && antesDaFrase(x).some((y) => !soAcessorio2612(y)) ? null : pecasQueCabem(antesDaFrase(x), r)
      if (cabe) x.roupa.push(cabe)
    }
    x.genero ??= generoEscrito(p.corpo.join(' '))
  }
  const blocos = String(texto ?? '').replace(/\r\n?/g, '\n').split(/[\[\]\n]/u).map((b) => b.replace(/^\s*(?:pexels|visual|scene)\s*:\s*/iu, ''))
  let dono: string | null = null, vale: Pronomes2612 = { woman: true, man: true, plural: true }
  // "has a beard and wears a coat", "wears a coat, and his beard is long": cada parte é uma descrição; "Kai (19, blue hair)" é o aposto do Kai
  const emPartes = (b: string) => b.replace(/(?<=\p{Ll}):\s+(?=\p{Ll})/gu, ', ').replace(/(\p{Lu}[\p{L}'’-]+)\s+\(([^()]{3,160})\)/gu, '$1, $2,').split(/(?<=[.!?;])\s+|,?\s+and\s+(?=(?:his|her|their)\s+(?:\p{Ll}+\s+){1,2}(?:is|are)\s)/u)
    .map((x) => x.replace(/,?\s+(?:and|e|y|et|und)\s+(?:(?:she|he|they)\s+)?(wears|is\s+wearing|is\s+dressed\s+in|veste|usa|lleva|viste|porte|trägt)\s+([^,.;]*)/giu, (_m, verbo: string, d: string) => { const r = roupaDoVerbo(verbo, d); return r ? ', ' + r : '' }).replace(/,?\s+and\s+(?:(?:she|he|they)\s+)?has\s+/giu, ', with '))
  for (const bloco of blocos) for (const frase0 of emPartes(bloco)) {
    const frase = limpa(frase0).replace(/[.!?;,]+$/u, '').replace(/^(?:his|her|their)(?=\s)/u, (w) => w[0].toUpperCase() + w.slice(1))
    if (!frase) continue
    vestidoAntes = new Map([...junto].map(([n, y]) => [n, [...y.corpo.filter(temRoupa), ...y.roupa]]))
    troca = /^(?:now|then|later|after|afterwards|finally|eventually|by\s+(?:day|night)|at\s+(?:night|work|home|the)|in\s+the\s+(?:end|morning|evening)|the\s+next|one\s+day|years?\s+later|agora|depois|mais\s+tarde|ahora|después|ensuite|plus\s+tard|später|dann)(?![\p{L}])|^(?:at|in|on|during|for|by|after|before|when|once|until)\s[^,]{2,40},/iu.test(frase)
    const citados = lista.filter((n) => pal(escapa(n), 'u').test(frase)).sort((a, b) => frase.indexOf(a) - frase.indexOf(b))
    for (const nome of citados) {
      const N = escapa(nome), outros = lista.filter((n) => n !== nome)
      const ateOutro = (t: string) => { let f = t; for (const o of outros) { const m = pal(escapa(o), 'u').exec(f); if (m) f = f.slice(0, m.index).replace(/[\s,]+(?:and|with|e|y|et|und|to|near|beside)?\s*$/iu, '') } return f }
      const eh = new RegExp('(?<![\\p{L}\\p{N}])' + N + '\\s+' + E + '\\s+(.+)$', 'u').exec(frase)
      if (eh && predicadoDescreve(eh[1])) { const t = ateOutro(eh[1]), so = SO_ANOS.exec(t); poe(nome, so ? [so[0] + ' years old', ...pedacosQueDescrevem(t.slice(so[0].length).replace(/^[\s,]+(?:and\s+)?/iu, ''), false)] : pedacosQueDescrevem(t, true)) }
      const aposto = new RegExp('(?<![\\p{L}\\p{N}])' + N + '(?:\\s+\\p{Lu}[\\p{L}’\'-]+)?,\\s+(.+)$', 'u').exec(frase)
      if (aposto && !/^(?:and|or|e|y|et|und)\s/iu.test(aposto[1])) poe(nome, pedacosQueDescrevem(ateOutro(aposto[1]).replace(/^(\d{1,3})(?=,|$)/u, '$1 years old'), true))
      const chamado = new RegExp('(?<![\\p{L}])' + ARTIGO + '\\s+([^,.;:]{2,120}?)\\s+(?:named|called|chamad[oa]|llamad[oa]|nommée?|namens)\\s+' + N + '(?![\\p{L}\\p{N}])(.*)$', 'iu').exec(frase)
      if (chamado && ehPalavraDeGente2612(chamado[1])) poe(nome, [...pedacosQueDescrevem(chamado[1].replace(new RegExp('^.*(?<![\\p{L}])' + ARTIGO + '\\s+', 'iu'), ''), true), ...(/^\s*,?\s*(?:with|wearing|in|com|con|avec|mit)\s/iu.test(chamado[2]) ? pedacosQueDescrevem(ateOutro(chamado[2]).replace(/^[\s,]+/, ''), false) : [])])
      const veste = new RegExp('(?<![\\p{L}\\p{N}])' + N + '\\s+(' + VESTE + ')\\s+(.+)$', 'u').exec(frase)
      { const r = veste ? roupaDoVerbo(veste[1], soDescricao(ateOutro(veste[2]))) : null; if (r) poe(nome, [r]) }
      // "Nina walks in wearing a silver dress": a roupa é de quem a frase fala, se ela só fala de um
      const chega = !eh && !aposto && !veste && citados.length === 1 && !ehPalavraDeGente2612(frase.replace(pal(N, 'gu'), ' ').replace(/\d+/gu, ' ')) ? /\s(?:wearing|dressed\s+in)\s+(.+)$/iu.exec(frase) : null
      if (chega && !(frase.slice(0, chega.index + 1).split(/,\s*/u).pop() ?? '').split(/(?<=\s)/u).some((_p, i, l) => NAO_E.test(l.slice(0, i + 1).join('')))) { const r = roupaDoVerbo('wearing', soDescricao(chega[1])); if (r) poe(nome, [r]) }
      const tem = new RegExp('(?<![\\p{L}\\p{N}])' + N + '\\s+' + TEM + '\\s+(.+)$', 'u').exec(frase)
      if (tem) { const d = soDescricao(ateOutro(tem[1])); if (!COMECA_NEGANDO.test(d) && (temCabelo(d) || CORPO.test(d))) poe(nome, ['with ' + d]) }
      // "June works the night shift alone at a radio station, 29 years old": a idade solta entre vírgulas é de quem a frase fala
      const solta = citados.length === 1 ? new RegExp(',\\s+(' + IDADE.source + ')(?=\\s*(?:,|$))', 'iu').exec(frase) : null
      if (solta) poe(nome, [limpa(solta[1])])
    }
    if (citados.length) { dono = new RegExp('^(?:\\p{L}+,\\s+)?' + escapa(citados[0]) + '(?![\\p{L}\\p{N}])', 'u').test(frase) || citados.length === 1 ? citados[0] : null; if (dono) vale = soODono(frase, dono, new RegExp('(?<![\\p{L}\\p{N}])' + escapa(dono) + '(?:\\s+' + E + '\\s|,\\s)', 'u').test(frase)); continue }
    if (!dono) continue
    const x = junto.get(dono)!, g = x.genero, valia = vale
    // toda frase pode trazer gente nova, também a que começa por "She": a dúvida nasce aqui e segue para as próximas
    { const semPronome = frase.replace(/^\p{L}+\s+/u, ''), agora = soODono(new RegExp('^(?:' + ELA + '|' + ELE + '|' + ELES + ')\\s', 'iu').test(frase) ? semPronome : frase, dono, new RegExp('^(?:' + ELA + '|' + ELE + '|' + ELES + ')\\s+' + E + '\\s', 'iu').test(frase)); vale = { woman: vale.woman && agora.woman, man: vale.man && agora.man, plural: vale.plural && agora.plural } }
    const semSujeito = /^(?:Veste|Usa|Lleva|Viste|Tem|Tiene|É|Es)\s/u.test(frase) && valia.woman && valia.man
    const pron = new RegExp('^(?:(?:now|today|tonight|usually|by\\s+(?:day|night)|at\\s+(?:work|night|home)),?\\s+)?(' + ELA + '|' + ELE + '|' + ELES + ')\\s+(.+)$', 'iu').exec(frase) ?? (semSujeito ? [frase, 'they', frase[0].toLowerCase() + frase.slice(1)] as unknown as RegExpExecArray : null), poss = /^(her|his|their)\s+(.+?)\s+(is|are|was|were)\s+(.+)$/iu.exec(frase)
    const deQuem = (w: string): 'man' | 'woman' | null => (new RegExp('^(?:' + ELA + '|her)$', 'iu').test(w) ? 'woman' : new RegExp('^(?:' + ELE + '|his)$', 'iu').test(w) ? 'man' : null)
    if (pron || poss) {
      const gp = deQuem((pron ?? poss)![1])
      if (gp ? !valia[gp] : !valia.plural && !semSujeito) continue // "They wear blue uniforms" depois dos gêmeos: não é dela
      if (g && gp && g !== gp) continue // "He wears…" depois da June: é de outro
      if (pron) {
        x.genero ??= gp
        const v = new RegExp('^(?:also\\s+|always\\s+)?(' + VESTE + ')\\s+(.+)$', 'iu').exec(pron[2]), t = new RegExp('^(?:also\\s+)?' + TEM + '\\s+(.+)$', 'iu').exec(pron[2]), s = new RegExp('^' + E + '\\s+(.+)$', 'iu').exec(pron[2])
        if (v) { const r = roupaDoVerbo(v[1], soDescricao(v[2])); if (r) poe(dono, [r]) }
        else if (t) { const d = soDescricao(t[1]); if (!COMECA_NEGANDO.test(d) && (temCabelo(d) || CORPO.test(d))) poe(dono, d.split(/\s+and\s+wears\s+/iu).map((y, i) => (i ? 'wearing ' : 'with ') + y)) }
        else if (s && predicadoDescreve(s[1])) { const so = SO_ANOS.exec(s[1]); poe(dono, so ? [so[0] + ' years old', ...pedacosQueDescrevem(s[1].slice(so[0].length).replace(/^[\s,]+(?:and\s+)?/iu, ''), false)] : pedacosQueDescrevem(s[1], true)) }
      } else if (poss && !COMECA_NEGANDO.test(poss[4])) { const parte = poss[2] + ' ' + poss[4]; if (temCabelo(poss[2]) || CORPO.test(poss[2])) poe(dono, ['with ' + soDescricao(poss[4]) + ' ' + poss[2]]); else if (temRoupa(poss[2]) && temRoupa(parte)) poe(dono, ['wearing ' + soDescricao(poss[4]) + ' ' + poss[2]]) }
      continue
    }
  }
  return lista.flatMap((nome): Retrato2612[] => {
    const x = junto.get(nome)!
    // a peça com gente vem primeiro; a que só diz o papel ("night clerk") sai quando outra já diz quem é
    const comGente = x.corpo.filter((c) => ehPalavraDeGente2612(c)), descreve = (c: string) => temCabelo(c) || CORPO.test(c) || IDADE.test(c)
    const cabeca = comGente.find(descreve) ?? comGente[0], resto = x.corpo.filter((c) => c !== cabeca && (descreve(c) || temRoupa(c)))
    const corpo = [cabeca ?? '', ...resto.map((c, i) => (i === 0 && cabeca && !/\bwith\b/iu.test(cabeca) && !/^with\b/iu.test(c) ? 'with ' + c : cabeca && /\bwith\b/iu.test(cabeca) ? c.replace(/^with\s+/iu, '') : c))].filter(Boolean)
    const roupa = x.roupa.map((r) => r.replace(/^(?:wearing|with)\s+/iu, '')).filter(Boolean)
    const idade = x.idade && !IDADE.test(corpo.join(', ')) ? x.idade : null
    if (!idade && !roupa.length && !corpo.some((c) => descreve(c) || temRoupa(c))) return []
    return [{ nome, idade, corpo: corpo.join(', ').replace(/, with /gu, ' with ') || null, roupa: roupa.join(', ') || null }]
  })
}

/** A frase única da pessoa: corpo, idade e roupa. Item inteiro ou nada; nunca corta no meio. */
export const RETRATO_MAX_LETRAS_2612 = 420
export function fraseDoRetrato2612(r: Retrato2612): string {
  const junta = (corpo: string | null, roupa: string | null) => [corpo, r.idade, roupa ? 'wearing ' + roupa : null].filter(Boolean).join(', ')
  let corpo = r.corpo, roupa = r.roupa
  const menos = (t: string) => t.replace(/(?:,\s+(?:and\s+)?|\s+and\s+)(?:(?!,\s|\sand\s).)+$/iu, '')
  while (Array.from(junta(corpo, roupa)).length > RETRATO_MAX_LETRAS_2612) {
    const c = corpo ? menos(corpo) : '', v = roupa ? menos(roupa) : ''
    if (roupa && v !== roupa) roupa = v; else if (corpo && c !== corpo) corpo = c; else break
  }
  return junta(corpo, roupa)
}

const MARCA_PEDIDO = DO_PEDIDO_2612, MARCA_EPOCA = 'period look:'
/** Da década, só o que falta: com a roupa escrita, nenhuma roupa; com o cabelo escrito, nenhum penteado. */
export function fraseDaEpoca2612(epoca: Epoca, tem: { roupa: boolean; cabelo: boolean }, pessoa: { nome: string; ficha: string; genero: 'man' | 'woman' | null; comOrigem?: boolean }): string {
  const quando = epoca.ano !== null ? String(epoca.ano) : 'the ' + epoca.rotulo
  if (tem.roupa && tem.cabelo) return MARCA_EPOCA + ' true to ' + quando
  if (tem.roupa) return MARCA_EPOCA + ' true to ' + quando + ', with a period-accurate ' + epoca.rotulo + ' hairstyle'
  if (pessoa.comOrigem) return MARCA_EPOCA + ' a person of ' + quando + ' with period-accurate ' + epoca.rotulo + ' clothing true to their own place and role'
  const lista = roupaDeQuem2612(pistasDaEpoca(epoca).roupa, { ficha: pessoa.ficha, nome: pessoa.nome, genero: pessoa.genero, generoDoNome: generoDoNome(pessoa.nome) }), i = lista.indexOf(': ')
  const pecas = i < 0 ? [] : lista.slice(i + 2).split(/,\s*|\s+and\s+/).map((p) => p.trim()).filter((p) => p && !/\b(?:hair|hairstyles?|beehive|bouffant|afros?|sideburns|perms?|permed|mullets?|bobs?|curls|braids|beards?|moustaches?|mustaches?)\b/iu.test(p))
  return MARCA_EPOCA + ' a person of ' + quando + ' with period-accurate ' + epoca.rotulo + ' clothing' + (pecas.length ? ' (' + lista.slice(0, i) + ': ' + pecas.join(', ') + ')' : '')
}

// O aposto inteiro já tem dono. Sobrevive às cópias da ficha, nunca ao JSON
// do cliente ou da herança. Repartir "hair in a bun" inventava "wearing a bun".
export const SEM_RETRATO_2912 = Symbol('semRetrato2912')
export const APOSTO_DO_AUTOR_2912 = Symbol('apostoDoAutor2912')
type Ficha = Pick<FichaDePersonagem, 'nome' | 'tipo' | 'canonica' | 'genero' | 'origem'> & { [APOSTO_DO_AUTOR_2912]?: string; [SEM_RETRATO_2912]?: boolean }
/** A ficha com o que o cliente escreveu no lugar do que nós inventamos. O que ele não escreveu fica como estava. */
export function fichaFiel2612<F extends Ficha>(f: F, r: Retrato2612 | null, epoca: Epoca | null, sozinho = true): F {
  if (f.tipo !== 'humano' || (f.origem as string) === 'mitica' || !r) return f
  const partesDaFicha = f.canonica.split('; '), nossas = partesDaFicha.slice(1).filter((p) => !p.startsWith(MARCA_PEDIDO) && !/^exactly as the author wrote/iu.test(p))
  const antes = limpa(partesDaFicha[0]).replace(new RegExp('^' + escapa(f.nome) + ',?\\s*', 'u'), '').replace(/,?\s*exactly as the author(?:\s+wrote(?::\s*"[^"]*")?)?/giu, '').trim()
  const roupaNossa = /\b(?:wearing|dressed in)\s+(.+)$/iu.exec(antes)?.[1] ?? null, corpoNosso = antes.replace(/,?\s*(?:and\s+)?\b(?:wearing|dressed in)\s+.+$/iu, '').trim()
  // sem corpo escrito, o nosso fica, menos a idade que o cliente corrigiu
  const corpo = r.corpo ?? (corpoNosso && !/^a person$/iu.test(corpoNosso) ? (r.idade ? limpa(corpoNosso.replace(/\s+in\s+(?:their|her|his)\s+(?:early\s+|mid-?\s*|late\s+)?\p{L}+(?=\s|,|$)/giu, '').replace(IDADE, ' ')).replace(/\s+,/gu, ',').replace(/\b(an?)\s+(?=,|$)/giu, '') : corpoNosso) : null)
  const roupa = r.roupa && !soAcessorio2612(r.roupa) ? r.roupa : r.corpo && temRoupa(r.corpo) ? r.roupa : [roupaNossa && r.roupa && roupaNossa.toLowerCase().includes(r.roupa.toLowerCase()) ? null : roupaNossa, r.roupa].filter(Boolean).join(' and ') || null
  const literal = f[APOSTO_DO_AUTOR_2912]
  const frase = literal ? [literal, r.idade, r.roupa ? 'wearing ' + r.roupa : null].filter(Boolean).join(', ')
    : fraseDoRetrato2612({ nome: f.nome, idade: r.idade, corpo, roupa })
  const tem = { roupa: (!!r.roupa && !soAcessorio2612(r.roupa)) || temRoupa(r.corpo ?? ''), cabelo: temCabelo(r.corpo ?? '') }, diz = { roupa: tem.roupa || (!!roupa && !soAcessorio2612(roupa)), cabelo: temCabelo(corpo ?? '') } // a ficha já diz a roupa, dele ou nossa: a lista da década seria uma segunda roupa
  const semRepetir = nossas.flatMap((p) => {
    if (p.startsWith(MARCA_EPOCA)) return []
    // a barba do texto era de quem? com o corpo escrito, vale o que ele diz; mulher não leva o bigode do outro
    if (/^facial hair as written:/iu.test(p) && (r.corpo || (f.genero ?? generoEscrito(antes)) === 'woman' || sozinho === false)) return []
    if (/^dressed for the role:/iu.test(p) && (tem.roupa || roupa)) return []
    if (/^appearance anchors:/iu.test(p)) { const fica = p.slice('appearance anchors:'.length).split(/,\s+/).map((x) => x.trim()).filter((x) => x && !((tem.roupa && (/^wearing/iu.test(x) || temRoupa(x))) || (tem.cabelo && temCabelo(x)) || (r.corpo && /\bskin$/iu.test(x) && /\bskin|Black|African|Asian|Indian\b/u.test(r.corpo)) || (r.idade || IDADE.test(r.corpo ?? '')) && /^\d/u.test(x))); return fica.length ? ['appearance anchors: ' + fica.join(', ')] : [] }
    return [p]
  })
  const linhaDaEpoca = epoca && nossas.some((p) => p.startsWith(MARCA_EPOCA)) ? [fraseDaEpoca2612(epoca, diz, { nome: f.nome, ficha: f.nome + ', ' + frase, genero: f.genero ?? generoEscrito(r.corpo ?? ''), comOrigem: f.canonica.includes('natural features of ') })] : []
  // sem palavra de gente ("with blue eyes"), quem ela é vem do gênero que já se sabe e da idade
  const g = f.genero ?? generoEscrito(r.corpo ?? ''), anos = Number(/\d{1,3}/.exec(IDADE.exec(frase)?.[0] ?? '')?.[0] ?? NaN), gente = ehPalavraDeGente2612(frase.split(/,|\swearing\s/u)[0]) ? '' : (anos <= 12 ? (g === 'woman' ? 'girl' : g === 'man' ? 'boy' : 'child') : g ?? '')
  const canonica = [f.nome + ', ' + (literal ? frase : MARCA_PEDIDO + ' ' + [gente, frase].filter(Boolean).join(/^with\s/iu.test(frase) ? ' ' : ', ')), ...semRepetir, ...linhaDaEpoca].join('; ')
  return canonica === f.canonica ? f : { ...f, canonica, genero: f.genero ?? generoEscrito(r.corpo ?? '') }
}
/** O roteiro repete o acessório do pedido ("round glasses"): entra uma vez só. */
const semDobrar2612 = (s: string | null, p: string | null): string | null => (s && p && s.toLowerCase().includes(p.toLowerCase()) ? s : [s, p].filter(Boolean).join(', ') || null)
export function elencoFiel2612<F extends Ficha>(elenco: readonly F[], a: { pedido: string; roteiro: string; epoca: Epoca | null; estilo?: Pick<StyleAnchor, 'look' | 'lookPhrase'>; modo?: ModoFichaFiel2612 }): { elenco: F[]; mudou: string[] } {
  if ((a.modo ?? FICHA_FIEL_2612) !== 'public') return { elenco: [...elenco], mudou: [] }
  const nomes = elenco.map((f) => f.nome), doPedido = retratosEscritos2612(a.pedido, nomes), doRoteiro = retratosEscritos2612(a.roteiro, nomes), de = (l: readonly Retrato2612[], n: string) => l.find((x) => x.nome === n) ?? null
  const novo = elenco.map((f0) => {
    // A ficha neutra aceita o retrato do pedido. A leitura livre do roteiro
    // poderia atribuir a ela o aposto de outro sujeito.
    const p = de(doPedido, f0.nome)
    const s = f0[SEM_RETRATO_2912] ? null : de(doRoteiro, f0.nome)
    const literal = f0[APOSTO_DO_AUTOR_2912]
    const f = (p || s) && a.estilo && f0.tipo === 'humano' ? travarEstiloDaFicha(f0 as unknown as FichaDePersonagem, a.estilo, a.pedido + '\n' + a.roteiro) as unknown as F : f0
    if (literal) {
      // Só completar com o que o próprio pedido diz fora do aposto.
      const idade = IDADE.test(literal) ? null : p?.idade ?? null
      const roupa = p?.roupa && !temRoupa(literal) && !literal.includes(p.roupa) ? p.roupa : null
      return fichaFiel2612(f, { nome: f.nome, corpo: literal, idade, roupa }, a.epoca, false)
    }
    // o pedido manda; o roteiro só completa o que o pedido não disse
    return fichaFiel2612(f, p || s ? { nome: f.nome, idade: p?.idade ?? (IDADE.test(p?.corpo ?? '') ? null : s?.idade ?? null), corpo: p?.corpo ?? s?.corpo ?? null, roupa: p?.roupa && !soAcessorio2612(p.roupa) ? p.roupa : temRoupa(p?.corpo ?? '') ? p?.roupa ?? null : semDobrar2612(s?.roupa ?? null, p?.roupa ?? null) } : null, a.epoca, elenco.filter((x) => x.tipo === 'humano').length < 2)
  })
  return { elenco: novo, mudou: novo.flatMap((f, i) => (f === elenco[i] ? [] : [f.nome])) }
}
/** Quem o pedido nomeia e descreve, o roteiro mostra e nenhum leitor pôs no elenco ("June" é mês; o segundo personagem sem papel escrito). Nunca passa do máximo da casa; figura conhecida fica com as regras dela. */
export function nomeadosDoPedido2612(pedido: string, roteiro: string, max: number, ja: readonly FichaDePersonagem[], modo: ModoFichaFiel2612 = FICHA_FIEL_2612): FichaDePersonagem[] {
  if (modo !== 'public' || ja.length >= max) return []
  const tem = (n: string) => ja.some((f) => new RegExp('(?<![\\p{L}])' + escapa(n) + '(?![\\p{L}])', 'iu').test(f.nome + ' ' + f.canonica.split(';')[0]))
  const citados = [...new Set([...String(pedido).matchAll(new RegExp("(?<![\\p{L}\\p{N}'’-])\\p{Lu}\\p{Ll}{2,}(?=\\s+" + E + "\\s+[\\p{L}\\d]|,\\s+(?:" + ARTIGO + "\\s|\\d))", 'gu'))].map((m) => m[0]))].filter((n) => !tem(n) && !figuraConhecida(n) && (String(roteiro).match(pal(escapa(n), 'gu')) ?? []).length >= 2)
  return retratosEscritos2612(pedido, citados).filter((r) => r.corpo && ehPalavraDeGente2612(r.corpo)).slice(0, max - ja.length).map((r, i) => ({ nome: r.nome, nucleo: r.nome, tipo: 'humano', canonica: r.nome + ', a person', origem: 'autor', protagonista: i === 0 && ja.length === 0, genero: generoEscrito(r.corpo ?? '') ?? generoDoNome(r.nome) }))
}
