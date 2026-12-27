// KINEO-FOTOS-QUE-COMBINAM-2612 — a folha da personagem bate com o texto? O cabelo (até onde chega, volume, cor e tipo) e a idade.
//
// No piloto de 26/12 o texto pedia "short natural curls" e a folha saiu com o cabelo nos ombros. Cada foto de cena obedeceu a um dos dois, e o cabelo dela cresceu no meio do filme. O juiz da folha
// (juizDaFolha2411.ts) perguntava se o traço estava visível, e cachos havia; a idade ele não julgava. Aqui o leitor só MEDE o que a foto mostra, sem ouvir o que se espera, e o código compara com a descrição.
// Só compara o que o texto diz com palavra que o código conhece: na dúvida não julga, e nada muda. Módulo puro: sem rede, sem banco.

const ATE = ['no_hair', 'scalp', 'ears', 'jaw', 'shoulders', 'below_shoulders'] as const
const VOLUME = ['flat', 'medium', 'big'] as const
const COR = ['black', 'brown', 'blonde', 'red', 'grey', 'white', 'other'] as const
const TIPO = ['straight', 'wavy', 'curly', 'braided'] as const
type Ate = (typeof ATE)[number]; type Cor = (typeof COR)[number]; type Tipo = (typeof TIPO)[number]
/** O que o leitor mediu na folha. null = escondido, ou resposta fora do formato: não julga. */
export interface AparenciaVista2612 { ate: Ate | null; volume: (typeof VOLUME)[number] | null; cor: Cor | null; tipo: Tipo | null; idade: readonly [number, number] | null }

/** A pergunta a mais do juiz da folha, só para gente. Não diz o que o texto pede. */
export const PERGUNTA_DA_APARENCIA_2612 = ' Also answer "person_check", measured only on the body in the picture and never taken from the description: {"hair_reaches": '
  + [...ATE, 'hidden'].map((x) => `"${x}"`).join(' | ') + ', "hair_volume": "flat" | "medium" | "big" | "hidden", "hair_colour": ' + [...COR, 'hidden'].map((x) => `"${x}"`).join(' | ')
  + ', "hair_type": "straight" | "wavy" | "curly" | "braided" | "hidden", "age_from": number, "age_to": number}. "hair_reaches" is the lowest point the hair comes down to on the body; "scalp" when it is cropped close to the head all around. '
  + '"hair_volume" is "big" when the hair stands out clearly wider than the face on both sides. "hidden" only when headwear or the framing hides it. "age_from" and "age_to" are the youngest and the oldest this person could be.'

export function lerAparencia2612(x: unknown): AparenciaVista2612 | null {
  const o = x && typeof x === 'object' ? (x as Record<string, unknown>) : null
  if (!o) return null
  const um = <T extends string>(v: unknown, lista: readonly T[]): T | null => { const t = String(v ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_').replace(/^gray$/, 'grey').replace(/^blond$/, 'blonde'); return lista.find((y) => y === t) ?? null }
  const n = (v: unknown): number | null => (typeof v === 'number' || (typeof v === 'string' && /^\d{1,3}$/.test(v.trim())) ? (Number(v) >= 0 && Number(v) <= 110 ? Math.round(Number(v)) : null) : null)
  const de = n(o.age_from), a = n(o.age_to)
  return { ate: um(o.hair_reaches, ATE), volume: um(o.hair_volume, VOLUME), cor: um(o.hair_colour, COR), tipo: um(o.hair_type, TIPO), idade: de !== null && a !== null && de <= a && a - de <= 40 ? [de, a] : null }
}

/** O "person_check" da resposta inteira do modelo. null = não mediu. */
export function aparenciaDaResposta2612(raw: string): AparenciaVista2612 | null { try { return lerAparencia2612((JSON.parse(raw) as { person_check?: unknown } | null)?.person_check) } catch { return null } }

// ═══ O que o TEXTO diz ═══
const LONGO = 'waist-length|hip-length|knee-length|floor-length|long', MEDIO = 'shoulder-length|collar-length|medium-length|mid-length', CURTO = 'chin-length|jaw-length|ear-length|short', RENTE = 'close-cropped|closely cropped|cropped|buzzed|shaved|shaven'
/** A cor escrita e as que a foto pode mostrar por ela, com a luz do estúdio. A mais longa primeiro: "strawberry blonde" não é "blonde". */
const CORES: ReadonlyArray<readonly [string, readonly Cor[]]> = [['salt-and-pepper', ['grey', 'black', 'white']], ['strawberry[- ]blonde?', ['blonde', 'red']], ['(?:dirty|dark)[- ]blonde?', ['blonde', 'brown']], ['(?:white|platinum|ash|golden|honey|light|pale)[- ]blonde?', ['blonde', 'white']], ['(?:light|golden)[- ]brown|sandy|honey', ['brown', 'blonde']], ['reddish[- ]brown', ['red', 'brown']], ['dark[- ]brown', ['brown', 'black']], ['jet[- ]black|raven|black', ['black', 'brown']],
  ['chestnut|auburn|copper', ['red', 'brown']], ['brown|brunette', ['brown', 'black']], ['platinum|blonde?|golden', ['blonde', 'white']], ['ginger|red', ['red']], ['silver|gr[ae]y', ['grey', 'white']], ['snow-white|white', ['white', 'grey']], ['dark', ['black', 'brown']], ['blue|green|pink|purple|teal|turquoise|violet|orange', ['other']]]
const TIPOS: ReadonlyArray<readonly [string, Tipo]> = [['curly|coily|kinky|frizzy|curls|coils|ringlets|afro', 'curly'], ['wavy|waves', 'wavy'], ['straight|sleek', 'straight']]
/** Palavra que pode vir junto e não diz comprimento, cor nem tipo. Fora desta lista a frase para ali. */
const NEUTRA = 'very|slightly|rather|neatly|tightly|naturally|natural|thick|thin|fine|full|messy|untidy|tousled|unruly|wild|neat|tidy|shiny|glossy|silky|soft|loose|tight|combed|slicked-back|swept-back|side-parted|parted|layered|feathered|shaggy|fluffy|bushy|receding|thinning|choppy|matted|dyed|bright|pale|light|deep|rich|big|large|huge|voluminous|round|small|braided'
const PRESO = 'braids?|plaits?|ponytails?|pigtails?|buns?|top-?knots?|knots?|dreadlocks|dreads|locs|cornrows|updo|chignon|mohawk|undercut'
const ADJ = [LONGO, MEDIO, CURTO, RENTE, 'bald', ...CORES.map(([p]) => p), 'curly|coily|kinky|frizzy|wavy|straight|sleek', NEUTRA].join('|')
const NOME = `hair|curls|coils|ringlets|waves|locks|afro|bob|pixie cut|buzz cut|crew cut|head(?<=(?:shaved|shaven|bald) head)|${PRESO}`
const CAUDA = `(?:(?:falling|hanging|reaching|flowing|down|all the way)\\s+)*(?:to|past|below|over)\\s+(?:her|his|their|the)\\s+(?:waist|hips?|knees?|back|chest|shoulders?|chin|jaw|ears?|neck)|cut\\s+(?:very\\s+)?short|(?:(?:tied|pulled|pinned|gathered|worn|braided|twisted)\\s+(?:(?:back|up|high|low|loosely)\\s+)*)?in(?:to)?\\s+(?:(?:an?|two|one|long|tight|loose|high|low|messy|neat|small|single)\\s+)*(?:${PRESO})|(?:tied|pulled|pinned|gathered)\\s+(?:back|up)`
const FRASE = new RegExp(`(?<![\\p{L}-])((?:(?:${ADJ})(?:\\s*,\\s*|\\s+and\\s+|\\s+))*)(${NOME})(?![\\p{L}-])(?:\\s+(${CAUDA})(?![\\p{L}-]))?`, 'iu')
/** "long-haired", "a blonde woman", "a bald man": diz a mesma coisa sem a palavra cabelo. */
const ADJETIVO = new RegExp(`(?<![\\p{L}-])((?:(?:${LONGO}|${CURTO}|${CORES.map(([p]) => p).join('|')}|curly|wavy|straight)-)+haired|completely bald|bald|blonde?(?=\\s+(?:woman|man|girl|boy|lady|person))|brunette|redhead)(?![\\p{L}-])`, 'iu')
/** As outras línguas da casa: só o comprimento. Entre o cabelo e o comprimento só cabem cor e tipo: em "cabelo e vestido longo" o longo é do vestido. */
const ENTRE = '(?:(?:muito|muy|très|sehr|molto|e|y|et|und|pret[oa]s?|castanh[oa]s?|loir[oa]s?|ruiv[oa]s?|branc[oa]s?|grisalh[oa]s?|lis[oa]s?|ondulad[oa]s?|cachead[oa]s?|cresp[oa]s?|escur[oa]s?|negr[oa]s?|castañ[oa]s?|rubi[oa]s?|canos[oa]s?|rizad[oa]s?|oscur[oa]s?|noirs|bruns|blonds|roux|blancs|gris|lisses|bouclés|frisés|neri|castani|biondi|rossi|bianchi|grigi|lisci|ricci|mossi|schwarze[mnrs]?|braune[mnrs]?|blonde[mnrs]?|rote[mnrs]?|graue[mnrs]?|weiße[mnrs]?|glatte[mnrs]?|lockige[mnrs]?)\\s+){0,3}'
const DE_FORA = new RegExp(`(?<![\\p{L}])(?:(?:cabelos?|pelo|cabellos?|melena|cheveux|capelli)\\s+${ENTRE}(curt[oa]s?|curtinh[oa]s?|cort[oai]s?|courts|raspad[oa]s?|rapad[oa]s?|ras|rasés|rasati|comprid[oa]s?|long[oa]s?|larg[oa]s?|longs|lunghi)|(kurze[mnrs]?|lange[mnrs]?)\\s+${ENTRE}(?:Haare?n?|Locken))(?![\\p{L}])`, 'iu')

type Comprimento = 'sem' | 'rente' | 'curto' | 'medio' | 'longo'
/** O cabelo que o texto pede. `trecho` = a frase inteira, letra por letra; `solto` = é um adjetivo ("bald"), que não se troca por uma frase no mesmo lugar; `cheio` = o texto pede volume. */
export interface CabeloDoTexto2612 { trecho: string; solto: boolean; comprimento: Comprimento | null; cheio: boolean; cores: readonly Cor[]; cor: string; tipo: Tipo | null }
/** O corpo vem antes da roupa: "wearing a coat with long black fur" não fala do cabelo. Sem nada no corpo, vale o texto inteiro ("a girl wearing a red dress, with long hair"). */
const soOCorpo = (d: string): string => d.split(/(?<![\p{L}])(?:wearing|dressed in)(?![\p{L}])/iu)[0]
const tem = (t: string, p: string): string => new RegExp(`(?<![\\p{L}-])(?:${p})(?![\\p{L}-])`, 'iu').exec(t)?.[0] ?? ''
export const cabeloDoTexto2612 = (descricao: string): CabeloDoTexto2612 | null => cabeloNoTrecho(soOCorpo(String(descricao ?? ''))) ?? cabeloNoTrecho(String(descricao ?? ''))
function cabeloNoTrecho(d: string): CabeloDoTexto2612 | null {
  const fora = DE_FORA.exec(d)
  if (fora) { const c = (fora[1] ?? fora[2]).toLowerCase(); return { trecho: fora[0], solto: false, comprimento: /^ra[sp]/.test(c) ? 'rente' : /^(?:c[ou]rt|court|kurz)/.test(c) ? 'curto' : 'longo', cheio: false, cores: [], cor: '', tipo: null } }
  const todas = [...d.matchAll(new RegExp(FRASE.source, 'giu'))], m = todas.find((x) => x[1] || x[3]) ?? null, a = m ? null : ADJETIVO.exec(d)
  if (!m && !a) return null
  const trecho = (m ? m[0] : (a as RegExpExecArray)[0]).trim(), t = trecho.replace(/-haired$/i, '').replace(/(?<=(?:long|short|curly|wavy|straight|black|brown|blonde?|red|gr[ae]y|silver|white|dark))-(?=(?:curly|wavy|straight|black|brown|blonde?|red|white|dark)\b)/gi, ' ')
  // duas frases de cabelo que não dizem o mesmo ("long on top, short at the sides"; a trança e a franja): na dúvida, só a cor
  const passa = /(?:past|below|over)\s+(?:her|his|their|the)\s+shoulders?$/i.test(t), longo = tem(t, LONGO) || passa || /(?:waist|hips?|knees?|back|chest)$/i.test(t), curto = tem(t, CURTO) || /cut (?:very )?short$|(?:chin|jaw|ears?)$/i.test(t) || tem(t, 'bob'), rente = tem(t, `${RENTE}|buzz cut|crew cut|pixie cut`), medio = tem(t, MEDIO) || (!passa && /(?:shoulders?|neck)$/i.test(t))
  const preso = !!tem(t, `${PRESO}|tied|pulled|pinned|gathered`) || todas.filter((x) => tem(x[0], `${LONGO}|${MEDIO}|${CURTO}|${RENTE}`)).length > 1
  const ditos = [longo && 'longo', medio && 'medio', rente ? 'rente' : curto && 'curto'].filter(Boolean) as Comprimento[]
  const comprimento = /^(?:completely )?bald/i.test(t) ? 'sem' : preso || ditos.length !== 1 ? null : ditos[0]
  // duas cores ("black and white hair", "dark brown hair with grey") valem as duas; cor que só aparece dentro de outra maior já saiu com ela
  let resto = t; const cores: Cor[] = [], nomes: string[] = []
  // com mechas ("gray-streaked dark hair", "black hair with silver streaks") a foto pode mostrar uma cor ou a outra: a cor não julga
  const mechas = !!m && /streak|fleck|highlight|tipped|ombr[eé]|balayage|two-tone|roots/i.test(d.slice(Math.max(0, m.index - 24), m.index + m[0].length + 44))
  if (!mechas) for (const [p, quais] of CORES) { const achada = tem(resto, p); if (achada) { cores.push(...quais); nomes.push(achada); resto = resto.replace(achada, ' ') } }
  const tipos = TIPOS.filter(([p]) => tem(t, p)).map(([, x]) => x)
  return { trecho, solto: !m, comprimento, cheio: !!tem(t, 'big|large|huge|voluminous|full|thick|fluffy|bushy|wild|unruly|afro'), cores: [...new Set(cores)], cor: nomes.join(' and '), tipo: tipos.length === 1 && !preso ? tipos[0] : null }
}

const POR_EXTENSO = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], DEZENAS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const NUMERO = `\\d{1,3}|(?:${DEZENAS.join('|')})(?:[- ](?:${POR_EXTENSO.slice(1, 10).join('|')}))?|${[...POR_EXTENSO].reverse().join('|')}`
const valor = (t: string): number => { const x = t.toLowerCase(); if (/^\d/.test(x)) return Number(x); const [d, u] = x.split(/[- ]/), k = DEZENAS.indexOf(d); return k < 0 ? POR_EXTENSO.indexOf(d) : (k + 2) * 10 + (u ? POR_EXTENSO.indexOf(u) : 0) }
const IDADE = new RegExp(`(?<![\\p{L}\\p{N}])(?:(${NUMERO})(-|\\s)years?(?:-|\\s)old|aged\\s+(${NUMERO})|(\\d{1,3})\\s+(?:anos|años|ans|anni|jahre(?:\\s+alt)?))(?![\\p{L}\\p{N}])`, 'iu')
const DECADA = /(?<![\p{L}])in\s+(?:her|his|their)\s+(?:(early|mid|late)[\s-]+)?(teens|twenties|thirties|forties|fifties|sixties|seventies|eighties|nineties)(?![\p{L}])/iu
/** Sem número: faixas largas, só para o erro grosso (a criança que saiu adulta). */
const EM_PALAVRAS: ReadonlyArray<readonly [string, readonly [number, number]]> = [['toddler', [1, 4]], ['(?:little|small) (?:girl|boy)|child|kid', [3, 12]], ['teenage(?:r|d)?|teen', [13, 19]], ['middle-aged', [40, 60]], ['elderly|(?:very |stooped )?old (?:man|woman|lady)', [65, 100]], ['young (?:man|woman|lady)', [17, 36]]]
/** A idade que o texto pede. trecho vazio = dita em palavras, que ninguém troca por número. */
export interface IdadeDoTexto2612 { trecho: string; de: number; ate: number }
export const idadeDoTexto2612 = (descricao: string): IdadeDoTexto2612 | null => idadeNoTrecho(soOCorpo(String(descricao ?? ''))) ?? idadeNoTrecho(String(descricao ?? ''))
function idadeNoTrecho(d: string): IdadeDoTexto2612 | null {
  const n = IDADE.exec(d)
  if (n) { const v = valor((n[1] ?? n[3] ?? n[4]).trim()); return v >= 0 && v <= 110 ? { trecho: n[0], de: v, ate: v } : null }
  const k = DECADA.exec(d)
  if (k) { const b = k[2].toLowerCase() === 'teens' ? 10 : (DEZENAS.findIndex((x) => x.slice(0, -1) === k[2].toLowerCase().replace(/ies$/, '')) + 2) * 10, [x, y] = k[1] ? ({ early: [0, 3], mid: [4, 6], late: [7, 9] } as const)[k[1].toLowerCase() as 'early' | 'mid' | 'late'] : [b === 10 ? 3 : 0, 9]; return { trecho: k[0], de: b + x, ate: b + y } }
  const p = EM_PALAVRAS.find(([re]) => tem(d, re))
  return p ? { trecho: '', de: p[1][0], ate: p[1][1] } : null
}

// ═══ A comparação ═══
/** Os pontos do corpo que cada comprimento aceita. "Curto" não aceita cabelo grande, mesmo que não desça: um black power largo não é "short natural curls". */
const SERVE: Record<Comprimento, readonly Ate[]> = { sem: ['no_hair', 'scalp'], rente: ['no_hair', 'scalp', 'ears'], curto: ['scalp', 'ears', 'jaw'], medio: ['jaw', 'shoulders', 'below_shoulders'], longo: ['shoulders', 'below_shoulders'] }
export type EixoDaAparencia2612 = 'cabelo' | 'idade' | 'roupa'
/** O que não bateu, e a frase que pede o certo à folha nova (sempre positiva: o motor desenha o que é nomeado). */
export interface FaltaNaAparencia2612 { eixo: EixoDaAparencia2612; pede: string }
export function faltaNaAparencia2612(descricao: string, vista: AparenciaVista2612 | null | undefined): FaltaNaAparencia2612[] {
  if (!vista) return []
  const falta: FaltaNaAparencia2612[] = [], c = cabeloDoTexto2612(descricao), i = idadeDoTexto2612(descricao)
  if (c) {
    // com fone ou chapéu as orelhas ficam cobertas, e com cachecol ou capuz também o pescoço: pedir para mostrá-los tiraria a peça da folha
    const pede: string[] = [], pescoco = tem(descricao, 'scar(?:f|ves)|hood(?:ie|ed)?|hijab|niqab|veil|shawl|turtleneck|balaclava|(?:diving|space)?[- ]?helmet') ? 'with the outline of the head in plain view' : tem(descricao, 'headphones?|headset|earmuffs?|earphones?|hat|cap|beret|beanie|bonnet|turban|crown|headscarf|bandana|goggles') ? 'with the whole neck in plain view' : 'with both ears and the whole neck in plain view'
    if (c.comprimento && vista.ate && (!SERVE[c.comprimento].includes(vista.ate) || ((c.comprimento === 'curto' || c.comprimento === 'rente') && !c.cheio && vista.volume === 'big')))
      pede.push(c.comprimento === 'sem' ? 'The head is completely bald, bare skin from the forehead to the neck.' : c.comprimento === 'rente' ? `The hair is cropped down to the scalp all around, ${c.trecho}, ${pescoco}.` : c.comprimento === 'curto' ? `The hair is cut short and lies close to the head all around, ${c.trecho}, ${pescoco}.`
        : c.comprimento === 'medio' ? `The hair comes down to the shoulders: ${c.trecho}.` : `The hair is long and comes down well past the shoulders: ${c.trecho}.`)
    if (c.cores.length && vista.cor && vista.ate !== 'no_hair' && !c.cores.includes(vista.cor)) pede.push(`The hair is plainly ${c.cor}.`)
    // liso com cacho, ou cacho com liso; onda fica no meio e passa
    if (c.tipo && c.tipo !== 'wavy' && vista.tipo && vista.tipo !== 'wavy' && vista.ate !== 'no_hair' && vista.tipo !== c.tipo) pede.push(`The hair is ${c.tipo}.`)
    if (pede.length) falta.push({ eixo: 'cabelo', pede: pede.join(' ') })
  }
  if (i && vista.idade) {
    const longe = Math.max(0, vista.idade[0] - i.ate, i.de - vista.idade[1]), folga = i.ate <= 12 ? 3 : i.ate <= 19 ? 5 : i.de >= 60 ? 12 : 9
    if (longe > folga) falta.push({ eixo: 'idade', pede: `The face, the skin and the body are clearly those of a person ${i.de === i.ate ? i.de : `${i.de} to ${Math.min(i.ate, 85)}`} years old.` })
  }
  return falta
}

// ═══ A roupa no texto ═══
/** O pedaço que traz uma destas palavras fala do corpo: nunca sai junto com a roupa. */
const DO_CORPO = 'hair|haired|curls?|braids?|plaits?|ponytails?|pigtails?|buns?|locs|dreadlocks|afro|beards?|bearded|mou?staches?|sideburns|stubble|eyes?|eyed|eyebrows?|eyelashes|skin|skinned|complexion|faces?|faced|cheeks?|cheekbones|nose|lips?|mouth|teeth|smile|chin|jaw|forehead|scars?|scarred|freckles?|freckled|tattoos?|tattooed|birthmarks?|moles?|dimples?|wrinkles?|build|years?|aged'
const PECA = '(?:t-)?shirts?|blouses?|(?:sun)?dress(?:es)?|skirts?|trousers|pants|jeans|denim|shorts|overalls|dungarees|leggings|tights|stockings|socks|(?:over|rain)?coats?|jackets?|blazers?|(?:waist)?vests?|waistcoats?|sweaters?|jumpers?|cardigans?|hood(?:ie)?s?|(?:space|swim|wet)?suits?|uniforms?|scrubs|robes?|gowns?|tunics?|cloaks?|capes?|shawls?|ponchos?|kimonos?|saris?|togas?|aprons?|boots?|shoes?|sneakers|sandals|slippers|heels|gloves?|mittens|belts?|sash(?:es)?|ties?|(?:head)?scar(?:f|ves)|bandanas?|hats?|caps?|berets?|beanies?|bonnets?|helmets?|crowns?|tiaras?|veils?|hijabs?|turbans?|headbands?|headphones?|headset|(?:sun|eye)?glasses|spectacles|goggles|masks?|necklaces?|earrings?|bracelets?|rings?|watch(?:es)?|brooch(?:es)?|badges?|armou?r|sleeves?|collars?|cuffs?|buttons?|pockets?|zippers?|trims?|linings?|laces?|straps?|hems?|lapels?|patches|epaulettes|embroidery|fringes?|buckles?'
const SO_COR = new RegExp(`^(?:an?\\s+)?(?:${CORES.map(([p]) => p).join('|')}|yellow|navy|beige|cream|tan|olive|khaki)$`, 'iu')
/** Onde está a roupa que o texto veste na pessoa, do começo dela ao fim: o que vem depois de "wearing", e só enquanto é roupa. Em "wearing a red dress, with long black hair and a scar on her chin" é "a red dress".
 *  Palavra que o código não conhece encerra a roupa ali; o corpo logo no começo ("wearing her hair in braids") = null, e ninguém mexe no texto. */
export function roupaDoTexto2612(texto: string): readonly [number, number] | null {
  const m = /(?<![\p{L}])wearing\s+/iu.exec(texto)
  if (!m) return null
  const ini = m.index + m[0].length, partes = texto.slice(ini).split(/[;."“”\n]/)[0].split(/(\s*,\s*(?:(?:and|with)\s+)?|\s+and\s+(?:with\s+)?|\s+with\s+)/i)
  // o núcleo do pedaço vem antes da preposição: "a scarf over his beard" é cachecol, "a scar on her chin" é cicatriz
  const tipo = (p: string): 'corpo' | 'peca' | 'cor' | 'outro' => { const n = p.split(/\s+(?:on|over|under|around|round|across|in|inside|of|at|to|up|down|from|near|behind|beneath|below|above|against|that|which|who|whose)\s/i)[0].trim(); return tem(n, DO_CORPO) ? 'corpo' : /^(?!matching|flowing|fitting)\p{L}+ing\s/iu.test(n) ? 'outro' : tem(n, PECA) ? 'peca' : SO_COR.test(n) ? 'cor' : 'outro' }
  let fim = 0, anda = 0
  for (let k = 0; k < partes.length; k += 2) {
    const t = tipo(partes[k]); anda += (k ? partes[k - 1].length : 0) + partes[k].length
    if (t === 'corpo' || (t === 'outro' && k > 0)) break
    if (t !== 'cor') fim = anda
  }
  return fim ? [ini, ini + texto.slice(ini, ini + fim).trimEnd().length] : null
}

// ═══ A folha que ficou manda no texto ═══
/** O cabelo que a folha mostra, em poucas palavras. null = não dá para dizer. */
export function cabeloVisto2612(v: AparenciaVista2612): string | null {
  if (!v.ate) return null
  if (v.ate === 'no_hair') return 'a completely bald head'
  const como = [v.tipo && v.tipo !== 'braided' ? v.tipo : '', v.cor && v.cor !== 'other' ? v.cor : '', v.tipo === 'braided' ? 'braided hair' : 'hair'].filter(Boolean).join(' '), grande = v.volume === 'big'
  if (v.ate === 'scalp') return `very short ${como} cropped to the scalp`
  if (v.ate === 'ears') return grande ? `a big round head of ${como}` : `short ${como}`
  return v.ate === 'below_shoulders' ? `long ${grande ? 'full ' : ''}${como} past the shoulders` : `${grande ? 'big full ' : ''}${como} down to the ${v.ate}`
}
/** A ficha com o trecho que não bateu trocado pelo que a folha mostra; o resto fica letra por letra. `roupa` = o que se leu da folha. Nada a trocar = a mesma ficha. */
export function fichaDaFolha2612(canonica: string, descricao: string, eixos: readonly EixoDaAparencia2612[], vista: AparenciaVista2612 | null | undefined, roupa?: string | null): string {
  let nova = canonica; const ancora: string[] = [], troca = (de: string, para: string) => { nova = nova.split(de).join(para) }
  if (eixos.includes('cabelo') && vista) {
    const c = cabeloDoTexto2612(descricao), frase = cabeloVisto2612(vista)
    const nome = !!c && /^(?:brunette|redhead)$/i.test(c.trecho)
    // o adjetivo ("bald") sai com a vírgula ou o "and" dele, e o cabelo que se vê entra como âncora; não deu para tirá-lo inteiro, o texto fica como estava
    if (c && frase && canonica.includes(c.trecho)) {
      if (!c.solto) troca(c.trecho, frase)
      else { const sem = nome ? nova.split(c.trecho).join('person') : [`, ${c.trecho}`, `${c.trecho} and `, `${c.trecho}, `, `${c.trecho} `].reduce((t, p) => t.split(p).join(''), nova); if (!sem.includes(c.trecho)) { nova = sem; ancora.push(frase) } }
    }
  }
  if (eixos.includes('idade') && vista?.idade) {
    const i = idadeDoTexto2612(descricao), anos = Math.round((vista.idade[0] + vista.idade[1]) / 2)
    // só entre adultos: a folha que saiu jovem demais nunca faz de um adulto um menor no texto, e a criança da história continua criança
    if (i?.trecho && i.de >= 18 && anos >= 18 && canonica.includes(i.trecho)) troca(i.trecho, /-old$/i.test(i.trecho) ? `${anos}-year-old` : `about ${anos} years old`)
  }
  const vestida = String(roupa ?? '').replace(/^wearing\s+/i, '').trim()
  const onde = eixos.includes('roupa') && vestida ? roupaDoTexto2612(nova) : null
  if (onde) nova = nova.slice(0, onde[0]) + vestida + nova.slice(onde[1])
  if (!ancora.length) return nova
  const [antes, ...depois] = nova.split('; ')
  return [antes, `appearance anchors: ${ancora.join(', ')}`, ...depois].join('; ')
}
