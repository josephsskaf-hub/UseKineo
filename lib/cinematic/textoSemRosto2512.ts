// KINEO-TEXTO-SEM-ROSTO-2512 — o filme sem rosto continua sem rosto; o que muda é o texto, que saía quebrado ou se contradizia. Medido em 21 filmes de clientes:
//   1. "no people" virava "no people seen from behind as distant silhouettes": a proibição ganhava um complemento e perdia a força;
//   2. "a group of people" virava "a group of a distant silhouetted figure seen from behind";
//   3. "a family smiles, their faces lit gold" virava "a family seen from behind … smiles, their faces lit gold": de costas e de frente na mesma frase.
// Aqui a negação fica inteira, o grupo sai com o seu nome ("a group of people seen from behind") e, quando a pessoa foi posta de costas, o pedaço que pede rosto sai.
// Frase sem pessoa trocada e sem esses casos: byte a byte. Módulo puro.
export type ModoTextoSemRosto2512 = 'off' | 'public'
/** 'off' = o texto de antes, byte a byte. */
export const TEXTO_SEM_ROSTO_2512: ModoTextoSemRosto2512 = 'public'
export const TEXTO_SEM_ROSTO_2512_VERSAO = 'texto_sem_rosto_2512_v1'

const GENTE_PLURAL = 'people|persons|men|women|boys|girls|children|kids|guys|ladies|students|traders|entrepreneurs|businessmen|businesswomen'
const NEGACAO = new RegExp(`\\b(?:no(?:\\s+(?:other|visible|human|living|real))*|without(?:\\s+(?:any|other|visible|showing))*|never\\s+show(?:ing)?|free\\s+of|devoid\\s+of|empty\\s+of)\\s+(?:${GENTE_PLURAL}|person|man|woman|child|crowds?|family)\\b(?:\\s+(?:and|or)\\s+(?:${GENTE_PLURAL}|crowds?)\\b)*`, 'gi')
// "of people", "with a crowd": o substantivo de grupo depois da palavra que pede objeto
const PEDE = 'of|with|between|among|amongst|featuring|showing|shows|depicting|depicts|by|for|from|to|at|beside|behind|near|toward|towards|around|about|watching|follows|following|reveals|revealing|captures|capturing'
const GRUPO = new RegExp(`\\b(${PEDE})\\s+((?:(?:a|an|the|its|some|many|several|two|three|four|five|diverse|small|large|busy|cheering|young|old|other)\\s+){0,3}(?:${GENTE_PLURAL}|crowds?|family)(?:\\s+of\\s+(?:(?:various|different|all|many)\\s+)?(?!(?:the|a|an)\\b)[a-z]+)?)\\b(?!['’]s?\\b)(?!\\s*(?:,|and\\b|or\\b|&|with\\b)\\s*(?:(?:a|an|the)\\s+)?(?:${GENTE_PLURAL}|man|woman|boy|girl|child)\\b)(\\s+(?:seen\\s+)?from\\s+behind)?`, 'gi')
// "a crowd of people": um grupo só, uma vez de costas
const MULTIDAO = new RegExp(`\\b((?:(?:a|an|the)\\s+)?(?:[a-z]+\\s+)?crowds?\\s+of\\s+(?:${GENTE_PLURAL}|fans|spectators|onlookers))\\b`, 'gi')
const marca = (n: number) => `\u0002${String.fromCharCode(0xE100 + n)}\u0002`

/** Antes da troca: a negação e o grupo ficam guardados numa marca que a troca não enxerga. */
export function guardarSemRosto2512(visual: string, modo: ModoTextoSemRosto2512 = TEXTO_SEM_ROSTO_2512): { texto: string; guardados: string[]; deCostas: boolean } {
  const guardados: string[] = []
  if (modo !== 'public') return { texto: visual, guardados, deCostas: false }
  let deCostas = false
  const guarda = (t: string) => (guardados.length < 200 ? marca(guardados.push(t) - 1) : t)
  const texto = String(visual ?? '').replace(NEGACAO, (m: string) => guarda(m))
    .replace(MULTIDAO, (m: string) => { deCostas = true; return guarda(`${m} seen from behind`) })
    .replace(GRUPO, (_m: string, pede: string, grupo: string) => { deCostas = true; return `${pede} ${guarda(`${grupo} seen from behind`)}` })
  return { texto, guardados, deCostas }
}

const DE_COSTAS = /seen from behind|seen in silhouette from behind|silhouetted figures?|seen only as hands/i
const ROSTO = /\b(?:faces?|facial|smil(?:e|es|ing)|grin(?:s|ning)?|frown(?:s|ing)?|eyes?|tears?|expressions?|cheeks?|lips|brows?|gazes? (?:into|at) (?:the )?camera)\b/i

const LY = '(?:\\s+[a-z]+ly)?'
const VERBO = '(?:smiles|smile|smiling|grins|grin|grinning|frowns|frown|frowning)'
/** "smiles at the sunrise" → "looks at the sunrise"; "with a warm smile", "smiles softly and" e "at the camera" saem. */
const semOExpressivo = (p: string): string => p
  .replace(new RegExp(`\\s+(?:with|and)\\s+(?:(?:a|an|the|their|his|her)\\s+)?(?:[a-z-]+\\s+){0,2}(?:smiles?|grins?|frowns?|faces?|expressions?|tears in (?:their|his|her) eyes)(?=$|\\s)`, 'gi'), '')
  .replace(new RegExp(`\\s*\\b${VERBO}${LY}\\s+(?:at|toward|towards|into)\\s+(?:the\\s+)?(?:camera|viewer|lens)\\b`, 'gi'), '')
  .replace(new RegExp(`\\b(smiles|grins|frowns)${LY}\\s+(at|toward|towards)\\b`, 'gi'), 'looks $2')
  .replace(new RegExp(`\\b(smile|grin|frown)${LY}\\s+(at|toward|towards)\\b`, 'gi'), 'look $2')
  .replace(new RegExp(`\\b(smiling|grinning|frowning)${LY}\\s+(at|toward|towards)\\b`, 'gi'), 'looking $2')
  .replace(new RegExp(`(?:^|\\s+)(?:(?:and|while|both)\\s+)?(?:[a-z]+ly\\s+)?${VERBO}\\b${LY}(?:\\s+and(?=\\s+[a-z]))?`, 'gi'), '')
  .replace(/\s{2,}/g, ' ').trim()

/** Depois da troca: devolve o que foi guardado e tira o pedaço que pede o rosto de quem está de costas. */
export function fecharSemRosto2512(trocado: string, g: { guardados: readonly string[]; deCostas: boolean }, original: string, modo: ModoTextoSemRosto2512 = TEXTO_SEM_ROSTO_2512): string {
  if (modo !== 'public') return trocado
  let t = trocado.replace(/\u0002([\uE100-\uE1FF])\u0002/g, (_m: string, c: string) => g.guardados[c.charCodeAt(0) - 0xE100] ?? '')
  if (!(g.deCostas || (DE_COSTAS.test(t) && !DE_COSTAS.test(original))) || !ROSTO.test(t)) return t
  t = t.split(/(?<=[.!?])\s+/).map((frase) => {
    if (new RegExp(`^(?:their|his|her)\\s+(?:[a-z-]+\\s+){0,2}(?:faces?|eyes|smiles?|expressions?|tears)\\b`, 'i').test(frase)) return '' // "Their eyes shine…": frase só do rosto
    if (!DE_COSTAS.test(frase) && !/\b(?:their|his|her)\b/i.test(frase)) return frase
    const fim = /[.!?]+$/.exec(frase)?.[0] ?? ''
    // o rosto sai de dentro de cada pedaço; o pedaço que ainda só fala dele sai inteiro; o 1º (sujeito e ação) fica
    const partes = frase.slice(0, frase.length - fim.length).split(/,\s*/).map(semOExpressivo)
    const ficam = partes.filter((p, i) => p && (i === 0 || !ROSTO.test(p) || DE_COSTAS.test(p) || p.split(/\s+/).length > 9))
    return `${ficam.join(', ')}${fim}`
  }).filter((f) => f.trim()).join(' ')
  return t
}
