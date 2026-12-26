// KINEO-EMBALAGEM-DO-MATERIAL-2612 — "Every bottle, box and package is one plain solid colour" existe para o rótulo não ganhar letra, mas mandava PINTAR a garrafa de vidro do roteiro.
// Quando o texto diz de que material o objeto é, a frase manda manter o material e a cor, sem impressão. Sem material escrito, a frase de sempre.
// Módulo puro.
export type ModoEmbalagemDoMaterial2612 = 'off' | 'public'
/** 'off' = a frase de antes, byte a byte. */
export const EMBALAGEM_DO_MATERIAL_LIGADA_2612: ModoEmbalagemDoMaterial2612 = 'public'
export const EMBALAGEM_DO_MATERIAL_2612 = 'every bottle, box and package keeps its described material and colour, unprinted'

const RECIPIENTE = '(?:bottles?|jars?|flasks?|vials?|box|boxes|packages?|cans|tins|cartons?)'
const MATERIAL = '(?:glass|crystal|clay|ceramic|porcelain|wooden|leather|brass|copper|silver|golden|velvet|wicker)'
/** Forma fechada: o material colado ao objeto ("green glass bottle"), no máximo com o uso dele no meio ("glass wine bottle"); ou "made of" e o material. O resto fica com a frase de sempre. */
const USO = '(?:(?:wine|milk|water|beer|whiskey|perfume|medicine|ink|jewelry|music|gift|cigar|storage|little|old)\\s+)?'
const COR = '(?:(?:dark|light|clear|green|blue|brown|amber|red|black|white|thick|old|polished|carved|painted)\\s+){0,2}'
const COM_MATERIAL = new RegExp(`\\b${MATERIAL}\\s+${USO}${RECIPIENTE}\\b|\\b${RECIPIENTE}\\s+made\\s+(?:of|from)\\s+${COR}${MATERIAL}\\b`, 'i')
/** O texto diz de que material é a garrafa, a caixa ou o pote? */
export const recipienteComMaterial2612 = (texto: string, modo: ModoEmbalagemDoMaterial2612 = EMBALAGEM_DO_MATERIAL_LIGADA_2612): boolean => modo === 'public' && COM_MATERIAL.test(String(texto ?? ''))

// ── uma regra só por filme ──
// A cena da garrafa de vidro dizia "keeps its described material and colour", e a cena vizinha, da mesma história, "every bottle… is one plain solid colour": o motor lê as duas.
const LISA = /every bottle, box and package is one plain solid colour/gi
/** Algum texto do filme (as cenas, as partes, o pedido) diz de que material é a garrafa, a caixa ou o pote? */
export const filmeComMaterial2612 = (textos: ReadonlyArray<string | null | undefined>, modo: ModoEmbalagemDoMaterial2612 = EMBALAGEM_DO_MATERIAL_LIGADA_2612): boolean => textos.some((t) => recipienteComMaterial2612(String(t ?? ''), modo))
/** O plano com a regra do filme. `teto` = o limite do motor: se a frase do material não couber, a cor lisa sai do mesmo jeito. */
export function comEmbalagemDoFilme2612(plano: string, temMaterial: boolean, teto = Infinity): string {
  if (!temMaterial || typeof plano !== 'string' || plano.search(LISA) < 0) return plano
  const novo = plano.replace(LISA, (x) => (x[0] === 'E' ? EMBALAGEM_DO_MATERIAL_2612[0].toUpperCase() + EMBALAGEM_DO_MATERIAL_2612.slice(1) : EMBALAGEM_DO_MATERIAL_2612))
  return Array.from(novo).length <= teto ? novo : plano.replace(/\s*every bottle, box and package is one plain solid colour\.?/gi, '')
}
