// KINEO-EMBALAGEM-DO-MATERIAL-2612 — "Every bottle, box and package is one plain solid colour" existe para o rótulo não ganhar letra, mas mandava PINTAR a garrafa de vidro do roteiro.
// Quando o texto diz de que material o objeto é, a frase manda manter o material e a cor, sem impressão. Sem material escrito, a frase de sempre.
// Módulo puro.
export type ModoEmbalagemDoMaterial2612 = 'off' | 'public'
/** 'off' = a frase de antes, byte a byte. */
export const EMBALAGEM_DO_MATERIAL_LIGADA_2612: ModoEmbalagemDoMaterial2612 = 'public'
export const EMBALAGEM_DO_MATERIAL_2612 = 'every bottle, box and package keeps its described material and colour, unprinted'

const RECIPIENTE = '(?:bottles?|jars?|flasks?|vials?|box|boxes|packages?|cans|tins|cartons?)'
const MATERIAL = '(?:glass|crystal|clay|ceramic|porcelain|wooden|leather|brass|copper|silver|golden|velvet|wicker)'
/** Só adjetivo cabe entre o material e o objeto: "glass and a box" e "glass on the box" não são caixa de vidro. */
const ADJETIVO = '(?:(?!(?:and|or|a|an|the|with|on|in|near|of|by|from|to|for|under|over|beside|behind)\\s)[a-z-]+\\s+){0,2}'
const COM_MATERIAL = new RegExp(`\\b${MATERIAL}\\s+${ADJETIVO}${RECIPIENTE}\\b|\\b${RECIPIENTE}\\s+(?:made\\s+)?of\\s+${ADJETIVO}${MATERIAL}\\b`, 'i')
/** O texto diz de que material é a garrafa, a caixa ou o pote? */
export const recipienteComMaterial2612 = (texto: string, modo: ModoEmbalagemDoMaterial2612 = EMBALAGEM_DO_MATERIAL_LIGADA_2612): boolean => modo === 'public' && COM_MATERIAL.test(String(texto ?? ''))
