// KINEO-ENQUADRAMENTO-CABE-2612 — o enquadramento automático só entra quando cabe no que a cena mostra.
//
// O defeito (três roteiros nossos, 26/12/2026, lidos no texto final que o motor recebe): o rodízio de câmera escolhe pelo número da cena, sem ler a cena. "Extreme close-up on a telling
// detail of the subject" caía em cima de alguém que se vira para a porta, das luzes que se apagam em volta dela e de alguém que pega uma foto. O motor não consegue mostrar os dois.
//
// A regra é de prova, não de proibição: o plano bem de perto só entra quando a cena é DE uma coisa pequena ou de uma mão; na dúvida, a cena sai sem enquadramento e a ação manda. O plano bem
// aberto só entra na cena que é do lugar ou de quem o atravessa. O que segue alguém pelas costas só entra quando a pessoa anda. Cena que já diz o plano não ganha nenhum.
// Aqui também mora o fecho: "a different place" só quando a última cena é mesmo em outro lugar. Módulo puro, sem import.
export type ModoEnquadramento2612 = 'off' | 'public'
/** 'off' = o rodízio de antes, byte a byte. */
export const ENQUADRAMENTO_CABE_2612: ModoEnquadramento2612 = 'public'
export const ENQUADRAMENTO_CABE_2612_VERSAO = 'enquadramento_cabe_2612_v1'

/** O que vem no plano e não é a cena: moldura, ficha, época, proteção de texto, vínculo com a foto. */
const NAO_E_CENA = /^(?:film visual medium|(?:photoreal|3d animated|anime|illustrated) film\b|photorealistic|opening shot:|9:16|16:9|identity:|the same (?:main )?character|main character|main subject|period setting|people in the shot|everyone shown|every (?:bottle|page|screen|sign|comic|storefront|board)|any writing|no readable|no people|mouth closed|place:|setting (?:as|of)|lighting as|the board is|characters act|same )|reference image|<image_ref_|consistent design|^lead character:|exactly as the author wrote/i
export function cenaDoPlano2612(plano: string): string {
  return String(plano ?? '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).map((f) => f.replace(/^[\s,.;]+/, '').replace(/^(?:final moment of the story|medium detail shot of the action described in this scene)[^.]*?(?:showing how it ends|in this scene),\s*/i, ''))
    .filter((f) => f && !NAO_E_CENA.test(f)).join(' ').trim()
}

const COISA = '(?:hands?|fingers?|fingertips?|fists?|eyes?|lips|tears?|rings?|coins?|keys?|watch|letters?|notes?|pages?|photos?|photographs?|pictures?|envelopes?|tickets?|maps?|books?|diary|diaries|notebooks?|buttons?|needles?|threads?|flames?|candles?|matches|seeds?|drops?|petals?|flowers?|lea(?:f|ves)|feathers?|shells?|gems?|jewels?|necklaces?|lockets?|bracelets?|pens?|pencils?|brush(?:es)?|cups?|mugs?|spoons?|spoonful|kni(?:fe|ves)|forks?|plates?|loa(?:f|ves)|bread|slices?|apples?|eggs?|bullets?|badges?|medals?|padlocks?|gears?|cogs?|screws?|levers?|switch(?:es)?|dials?|knobs?|phones?|smartphones?|reels?|bottles?|jars?|vials?|toys?|dolls?|insects?|ants?|bees?|butterfly|butterflies|spiders?|sauce|ink|seals?|footprints?|warning light)'
/** A cena abre pela coisa: "a silver ring resting in white sand", "wrinkled fingers hover above piano keys". Quem abre com nome de gente nunca casa. */
const DE_COISA = new RegExp(`^(?:close view of\\s+)?(?:(?:a|an|the|one|two|three|some|his|her|their)\\s+)?(?:[a-z][a-z'-]*\\s+){0,4}?${COISA}(?![a-z-])`)
const TEM_COISA = new RegExp(`(?<![a-z-])${COISA}(?![a-z-])`, 'i')
const MAO = /^(?:(?:a|an|the|one|two|his|her|their)\s+)?(?:[a-z][a-z'-]*\s+){0,4}?(?:hands?|fingers?|fingertips?|fists?)(?![a-z-])/
const GENTE = /(?<![a-z-])(?:man|men|woman|women|boys?|girls?|child|children|kids?|baby|people|person|crowd|figures?|soldiers?|couple|family|friends?|he|she|they|dogs?|cats?|horses?|birds?)(?![a-z-])/i
const v = (raizes: string) => raizes.split(' ').map((r) => `${r}(?:s|es|ed|ing)?`).join('|')
/** O corpo que age: virar, andar, pegar, sentar, entrar. */
const CORPO = new RegExp(`(?<![a-z-])(?:${v('turn walk step climb follow enter pick lift grab reach pull push throw toss catch open carry hold rais lower drop stand kneel lean bend look stare gaz watch jump leap march rush hurr crawl danc fight wav smil laugh cry play chop pour serv mix paint work march rid driv row sail float fall land kick hug kiss wrap wip knock search hid point sleep wak')}|turning|goes|going|went|runs?|running|ran|sits?|sitting|sat|lies|lying|swims?|swimming|flies|flying|carries|hurries|rides?|riding|drives?|driving|holding|hides?|hiding|dances?|dancing|gazes?|gazing|raises?|raising|serves?|serving|waves?|waving|wipes?|wiping|wakes?|waking|smiles?|smiling|puts?|putting|takes?|taking|gives?|giving|sets|setting|places|placing|unrolls?|unrolling|writes|writing|reads|reading|touches|touching|presses|pressing)(?![a-z-])`, 'i')
const ANDA = /(?<![a-z-])(?:(?:walk|run|rid|climb|follow|hurr|step|strid|march|chas|driv|swim|sail|rush|crawl|wander)[a-z]*|fly|flying|(?<!^)flies|rows|rowing|cross(?:es|ing)?(?! (?:her|his|their|your|both|arms|legs|fingers)(?![a-z-])))(?![a-z-])/i
/** O lugar ou a luz que muda: a cena é do ambiente. */
const AMBIENTE = /(?<![a-z-])(?:(?:go|goes|going|turn|turns|grow|grows|fall|falls)\s+(?:completely\s+|slowly\s+)?(?:dark|black|off|out|dim|silent)|every|all|whole|around)(?![a-z-])/i
/** O roteiro já diz de onde se olha. O resto dos planos (close-up, wide shot…) quem reconhece é planoQueACenaJaTem (cenaKling4). */
export const PLANO_DITO_2612 = /\b(?:close[- ]?ups?|(?:wide|medium|long|full|aerial|drone|tracking|macro|detail|establishing|low[- ]angle|high[- ]angle|crane|pov)\s+(?:shot|view|angle)|seen\s+from|viewed\s+from|from\s+(?:above|below|behind\s+(?:her|him|them))|over\s+(?:the|his|her|their)\s+shoulders?|bird'?s[- ]eye|top-down|point[- ]of[- ]view)\b/i

/** Maiúscula que não é artigo: "Nils lights a huge lamp". Pode ser gente. */
const COMECA_COM_NOME = /^(?!(?:A|An|The|One|Two|Three|Some|His|Her|Their)\s)[A-Z]/
/** Depois da coisa, só onde ela está ou como está: "on a table", "wrapped in a cloth". "The letter burns", "a flower field" e "a ring of fire" não são um detalhe parado. */
const PARADA = /^(?:$|[.,]|\s+(?:(?:rests|lies|sits|hangs|waits|glows|shines|gleams)\s+(?:on|in|under|beside|against|inside|between|near|above|from)|on|in|with|under|beside|against|inside|between|near|next to|above|below|wrapped|resting|lying|hanging|held|covered|dripping|glowing|blinking|shining|sitting on|of (?:a|an|the|his|her|their|two|(?:[a-z]+ ){0,3}?(?:bread|cake|paper|sauce|soup|honey|water|blood|ink)))(?![a-z-]))/
const FORCA = /(?<![a-z-])(?:grab|pull|push|throw|drag|hit|punch|slam|smash|strangl|swing|shov|yank|climb|wav)[a-z]*(?![a-z-])/
const OUTRA_HISTORIA = /(?<![a-z-])(?:as|while|when|until|crowd|crowded|field|fields|city|village|horizon|mountain|mountains)(?![a-z-])/
/** O cabeçalho de câmera desta cena. Quem corrige a ação reconhece a cena pelo enquadramento do número dela; a que a regra deixou SEM enquadramento é reconhecida só pelo meio.
 *  Enquadramento que falta por outro motivo (não coube no limite, foi reescrito) continua sem ser reconhecido, como antes: ''. */
export function cabecalhoDaCena2612(plano: string, meio: string, eixo: string): string {
  const inteiro = `${meio}${eixo}. `
  if (plano.startsWith(inteiro)) return inteiro
  const resto = plano.startsWith(meio) ? plano.slice(meio.length) : ''
  return resto && !PLANO_DITO_2612.test(resto) && !enquadramentoCabe2612(eixo, resto) ? meio : '' // plano escrito pelo roteiro nunca é mexido
}
/** O assunto da cena é uma coisa pequena e parada, ou uma mão? */
export function cenaDeDetalhe2612(cena: string): boolean {
  const c = String(cena ?? '').trim().replace(/[.\s]+$/, '')
  if (COMECA_COM_NOME.test(c)) return false // pode ser um nome: na dúvida, não é a coisa
  const t = c.toLowerCase(), abre = DE_COISA.exec(t)?.[0]
  if (!abre) return false
  const antes = abre.replace(/\S+$/, ''), [depois, ...outrasFrases] = t.slice(abre.length).split(/(?<=[.!?;])\s+/), resto = outrasFrases.join(' ')
  if (CORPO.test(resto) || GENTE.test(resto) || ANDA.test(resto)) return false // "A photo on a table. Nora picks it up and runs outside."
  if (GENTE.test(antes) || CORPO.test(antes) || AMBIENTE.test(t) || OUTRA_HISTORIA.test(depois)) return false
  if (GENTE.test(depois)) return false
  return PARADA.test(depois) || (MAO.test(t) && !FORCA.test(depois)) // a mão que toca é detalhe; a que agarra e puxa é a cena inteira
}

/** "a vast environment": o quarto, a cozinha e a cela não são. */
const AMPLO = /(?<![a-z-])(?:beach|shore|sea|ocean|lake|river|forest|woods|jungle|desert|mountains?|hills?|valley|canyon|cliffs?|field|meadow|snow|sky|streets?|road|highway|bridge|square|market|park|city|village|town|farm|harbou?r|port|airport|station|stadium|arena|theatre|theater|cathedral|church|castle|palace|warehouse|cemetery|graveyard|planet|space|horizon)(?![a-z-])/i, APERTADO = /(?<![a-z-])(?:small|tiny|cramped|narrow|room|bedroom|bathroom|kitchen|cell|cabin|corridor|hallway|staircase|stairs|elevator|office|attic|basement|cellar|closet|tent)(?![a-z-])/i
/** A cena é do lugar: diz onde é, e ninguém mexe em nada nela, ou alguém a atravessa. */
const cenaAberta = (cena: string): boolean => AMPLO.test(cena) && !APERTADO.test(cena) && !TEM_COISA.test(cena) && (ANDA.test(cena) || !(CORPO.test(cena) || GENTE.test(cena) || COMECA_COM_NOME.test(cena)))
const PERTO = /^(?:extreme close-up|close-up|top-down close-up)/i, ABERTO = /^(?:wide|ground-level)/i, PELAS_COSTAS = /^rear three-quarter/i, DE_CORPO = /^(?:low-angle|tracking)/i, BEM_CLARO = /^clear well-lit/i
/** O enquadramento automático `eixo` cabe na cena que este plano mostra? */
export function enquadramentoCabe2612(eixo: string, plano: string, modo: ModoEnquadramento2612 = ENQUADRAMENTO_CABE_2612): boolean {
  if (modo !== 'public') return true
  const cena = cenaDoPlano2612(plano)
  if (PLANO_DITO_2612.test(cena)) return false
  if (PERTO.test(eixo)) return cenaDeDetalhe2612(cena)
  if (ABERTO.test(eixo)) return cenaAberta(cena) // "subject small against a vast environment" não cabe em quem limpa a janela
  if (DE_CORPO.test(eixo)) return !cenaDeDetalhe2612(cena)
  if (PELAS_COSTAS.test(eixo)) return ANDA.test(cena)
  if (BEM_CLARO.test(eixo)) return !/(?<![a-z-])(?:go|goes|going|turn|turns)\s+(?:completely\s+)?(?:dark|black|off|out)(?![a-z-])/i.test(cena)
  return true
}

// ── o fecho ──
export const FECHO_MESMO_LUGAR_2612 = 'final moment of the story, a different angle from the opening shot, showing how it ends'
/** Só a forma nova, no começo da ação (a outra é de filmQuality). */
export const FECHO_MESMO_LUGAR_RE_2612 = /^final moment of the story[,.:;]\s*a different angle from the opening shot[,.:;]\s*showing how it ends[,.:;]?\s*/i
/** As duas formas do fecho, com a pontuação que o corte deixa. */
export const FECHO_RE_2612 = /final moment of the story[,.:;]\s*a different (?:place and )?angle from the opening shot[,.:;]\s*showing how it ends[,.:;]?\s*/i
/** Lugares por vizinhança: a padaria e a porta da loja, o barco e o convés são o mesmo lugar para este fim. Corredor, escada e porta existem em todo prédio e não provam nada. */
const VIZINHANCAS = [
  'beach|shore|river ?bank|river|lake|sea|ocean|waves|boat|ship|deck|harbou?r|port|submarine|lighthouse|bridge',
  'house|home|kitchen|bedroom|bathroom|living room|attic|cellar|garden|porch|cabin|castle|palace|hotel|motel',
  'kitchen|restaurant|cafe|bar|bakery|shop|store|workshop|market',
  'street|alley|road|highway|bridge|square|market|park|playground|city|village|town',
  'forest|woods|jungle|desert|mountains?|hill|cave|field|meadow|farm|barn|stable|camp|tent|cabin|snow',
  'school|classroom|library', 'office|factory|warehouse|garage', 'hospital', 'church|temple|cemetery|graveyard', 'museum|theatre|theater|stage|cinema', 'stadium|arena|gym', 'prison|cell(?! ?phone)|courtroom',
  'station|platform|train|railway|tracks?', 'airport|plane', 'space station|spaceship|on the moon|planet',
]
const LUGARES = new RegExp(`(?<![a-z-])(?:${VIZINHANCAS.join('|')})(?![a-z-])`, 'gi')
/** Só o lugar onde a cena ACONTECE ("in a small bakery"); "under the moon", "near the lake" e "a plane flies by" não dizem onde ela é. */
const ONDE = new RegExp(`(?<![a-z-])(?:in|on|at|inside|into|onto|through|across|along|down|up|around|within)\\s+(?:(?!near\\b|under\\b|toward|from\\b|with\\b)[a-z'-]+\\s+){0,4}?(${VIZINHANCAS.join('|').replace('on the moon', 'moon')})(?![a-z-])`, 'gi')
const vizinhancasDe = (plano: string) => { const ditos = [...cenaDoPlano2612(plano).toLowerCase().replace(/space station/g, 'spaceship').matchAll(ONDE)].map((m) => (m[1] === 'moon' ? 'on the moon' : m[1])); return new Set(ditos.flatMap((x) => VIZINHANCAS.flatMap((z, i) => (new RegExp(`^(?:${z})$`).test(x) ? [i] : [])))) }
/** Só com prova: as duas cenas dizem onde são, e os lugares não são vizinhos. */
export function mudouDeLugar2612(primeira: string, ultima: string): boolean {
  const a = vizinhancasDe(primeira), b = vizinhancasDe(ultima)
  return a.size > 0 && b.size > 0 && ![...b].some((x) => a.has(x))
}
/** O começo do plano sem a frase do fecho: numa cena de duas partes, só a última é o fim da história. */
export const semFecho2612 = (texto: string, modo: ModoEnquadramento2612 = ENQUADRAMENTO_CABE_2612): string => (modo === 'public' ? texto.replace(FECHO_RE_2612, '') : texto)
