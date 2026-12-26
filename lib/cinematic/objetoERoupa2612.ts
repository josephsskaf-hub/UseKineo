// KINEO-OBJETO-E-ROUPA-2612 — duas frases da casa que desmentiam a cena.
// (1) "Every bottle, box and package is one plain solid colour" existe para o rótulo não ganhar letra, mas mandava PINTAR a garrafa de vidro verde do roteiro.
//     Quando o texto diz de que material o objeto é, a frase manda manter o material e a cor, sem impressão.
// (2) A lista de roupa da década serve homem e mulher ao mesmo tempo ("fedoras, wide-lapel suits, bias-cut dresses"): a ficha de uma mulher pedia chapéu de homem.
//     Quando a ficha ou o nome diz quem é, saem as peças do outro. Só vale o que a ficha diz da própria pessoa: o parente citado e a foto na mão não contam.
//     Sem prova, ou com prova dos dois lados, a lista de sempre.
// Módulo puro.
export type ModoObjetoERoupa2612 = 'off' | 'public'
/** 'off' = as frases de antes, byte a byte. */
export const OBJETO_E_ROUPA_2612: ModoObjetoERoupa2612 = 'public'
export const EMBALAGEM_DO_MATERIAL_2612 = 'every bottle, box and package keeps its described material and colour, unprinted'

const RECIPIENTE = String.raw`(?:bottles?|jars?|flasks?|vials?|box|boxes|packages?|cans|tins|cartons?)`
const MATERIAL = String.raw`(?:glass|crystal|clay|ceramic|porcelain|wooden|leather|brass|copper|silver|golden|velvet|wicker)`
const COM_MATERIAL = new RegExp(String.raw`\b${MATERIAL}\s+(?:[a-z-]+\s+){0,2}${RECIPIENTE}\b|\b${RECIPIENTE}\s+(?:made\s+)?of\s+(?:[a-z-]+\s+){0,2}${MATERIAL}\b`, 'i')
/** O texto diz de que material é a garrafa, a caixa ou o pote? */
export const recipienteComMaterial2612 = (texto: string, modo: ModoObjetoERoupa2612 = OBJETO_E_ROUPA_2612): boolean => modo === 'public' && COM_MATERIAL.test(String(texto ?? ''))

const DELE = /\b(?:fedoras?(?: hats?)?|bowler hats?|top hats?|flat caps?|boaters?|newsboy caps?|waistcoats|frock coats|suits(?: with skinny ties)?|skinny ties|pleated trousers|sideburns)\b/i
const DELA = /\b(?:skirts|dresses|bonnets|cloche hats?|victory-roll hair|beehive|bouffant|permed hair)\b/i
// "her grandson": o possessivo é de outra pessoa, por isso his e her não contam; quem a ficha descreve é o neto
const MULHER = /\b(?:woman|women|(?:school|cow|flower|news|show)?girl|tomboy|lady|businesswoman|policewoman|fisherwoman|waitress|seamstress|housewife|bride|aunt|grandma|niece|she|herself|(?:great-)?(?:grand|step|god)?(?:daughter|mother)|(?:half-|step)?sister|wife|widow|actress|queen|princess|nun)\b/i
const HOMEM = /\b(?:man|men|(?:school|cow|news|stable|bell|paper)?boy|gentleman|businessman|policeman|fisherman|fireman|craftsman|watchman|waiter|groom|uncle|grandpa|nephew|he|himself|(?:great-)?(?:grand|step|god)?(?:son|father)|(?:half-|step)?brother|husband|widower|king|prince|monk)\b/i

/** O que a ficha diz da própria pessoa: o começo de cada trecho, até a preposição ou o gesto. Depois de um gesto ("holding a photograph of…"), o resto da frase é do que ela segura. */
const CORTE = /(?:^|\s)(?:with|without|holding|carrying|clutching|hugging|wearing|of|whose|who|whom|that|which|in|on|at|by|for|to|from|like|next|beside|near|behind|looking|remembering|searching|missing|mourning|waiting|married|named)(?=\s|$)/i
function soDaPessoa(ficha: string): string {
  return String(ficha ?? '').split(/[.;:\n]\s*/).map((frase) => {
    const ditos: string[] = []
    for (const trecho of frase.split(/,\s*/)) {
      const corte = CORTE.exec(trecho)
      ditos.push((corte ? trecho.slice(0, corte.index) : trecho).replace(/\b[\p{L}-]+['’]s\b/gu, ' '))
      if (corte && /^\s*(?:holding|carrying|clutching|hugging|of|whose|who|whom|looking|remembering|searching|missing|mourning|waiting|married|named)/i.test(trecho.slice(corte.index))) break
    }
    return ditos.join(', ')
  }).join('. ')
}

/** A lista de roupa da década sem as peças do outro. `generoDoNome` = a leitura da casa pelo nome. */
export function roupaDeQuem2612(lista: string, ficha: string, generoDoNome: 'man' | 'woman' | null, modo: ModoObjetoERoupa2612 = OBJETO_E_ROUPA_2612): string {
  if (modo !== 'public') return lista
  const t = soDaPessoa(ficha), mulher = MULHER.test(t) || generoDoNome === 'woman', homem = HOMEM.test(t) || generoDoNome === 'man'
  const quem = mulher === homem ? null : mulher ? 'woman' : 'man'
  const i = lista.indexOf(': ')
  if (!quem || i < 0) return lista
  const fora = quem === 'woman' ? DELE : DELA
  const pecas = lista.slice(i + 2).split(/,\s*|\s+and\s+/).map((p) => p.trim()).filter(Boolean)
  const ficam = pecas.filter((p) => !fora.test(p))
  return ficam.length === pecas.length ? lista : ficam.length ? `${lista.slice(0, i)}: ${ficam.join(', ')}` : lista.slice(0, i)
}
