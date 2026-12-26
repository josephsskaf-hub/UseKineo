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
const MULHER = String.raw`woman|(?:school|cow|flower|news|show)?girl|tomboy|lady|businesswoman|policewoman|fisherwoman|waitress|seamstress|housewife|bride|aunt|grandma|niece|(?:great-)?(?:grand|step|god)?(?:daughter|mother)|(?:half-|step)?sister|wife|widow|actress|queen|princess|nun`
const HOMEM = String.raw`man|(?:school|cow|news|stable|bell|paper)?boy|gentleman|businessman|policeman|fisherman|fireman|craftsman|watchman|waiter|groom|uncle|grandpa|nephew|(?:great-)?(?:grand|step|god)?(?:son|father)|(?:half-|step)?brother|husband|widower|king|prince|monk`

/** Só a forma fechada conta: um trecho da ficha que é só artigo, adjetivos e QUEM a pessoa é ("a ten-year-old schoolgirl", "her grandson", "tall young woman with…").
 *  Gesto ("helping her grandfather…") ou outra pessoa citada ("beside her grandfather, an elderly man") acaba a leitura: dali em diante pode ser dela. O resto não é prova. */
const PREPOSICAO = /(?:^|\s)(?:with|without|of|whose|who|whom|that|which|in|on|at|by|for|to|from|next|beside|near|behind|aged)(?=\s|$)/i
const QUEM_E = new RegExp(String.raw`^(?:(?:an?|the|his|her|their|my|your|our)\s+)?(?:(?!(?:an?|the|his|her|their|my|your|our|and|or|as|not|like)\s)[\p{L}\d-]+\s+){0,5}?(?:(${MULHER})|(${HOMEM}))$`, 'iu')
const GESTO = /^(?!(?:young|darling|sibling|viking|king)\b)[\p{L}-]+(?:ing|ed|es|ps|ds|ks|ts)\s/iu
const OUTRA_PESSOA = new RegExp(String.raw`(?<![\p{L}])(?:${MULHER}|${HOMEM}|his|her|their|people|person|child(?:ren)?|baby|friends?|couple|family|parents?|siblings?|twins?)(?![\p{L}])`, 'iu')
function quemDizAFicha(ficha: string): { mulher: boolean; homem: boolean } {
  const r = { mulher: false, homem: false }
  for (const frase of String(ficha ?? '').split(/[.;:\n]\s*/)) {
    for (const [n, trecho] of frase.split(/,\s*/).entries()) {
      if (/^an? (?:[\p{L}-]+ ){1,3}person$/u.test(trecho.trim())) continue // "origin: an American person" é a própria pessoa, sem gênero
      if (GESTO.test(trecho)) return r
      const corte = PREPOSICAO.exec(trecho), m = QUEM_E.exec((corte ? trecho.slice(0, corte.index) : trecho).trim())
      if (m?.[1]) r.mulher = true
      if (m?.[2]) r.homem = true
      const resto = corte ? trecho.slice(corte.index) : m ? '' : trecho // o que o trecho diz além de quem a pessoa é
      if (OUTRA_PESSOA.test(resto) || /(?<![\p{L}])\p{Lu}\p{Ll}/u.test(n === 0 && !corte ? '' : resto)) return r
    }
  }
  return r
}

/** A lista de roupa da década sem as peças do outro. `generoDoNome` = a leitura da casa pelo nome. */
export function roupaDeQuem2612(lista: string, ficha: string, generoDoNome: 'man' | 'woman' | null, modo: ModoObjetoERoupa2612 = OBJETO_E_ROUPA_2612): string {
  if (modo !== 'public') return lista
  const dito = quemDizAFicha(ficha), mulher = dito.mulher || generoDoNome === 'woman', homem = dito.homem || generoDoNome === 'man'
  const quem = mulher === homem ? null : mulher ? 'woman' : 'man'
  const i = lista.indexOf(': ')
  if (!quem || i < 0) return lista
  const fora = quem === 'woman' ? DELE : DELA
  const pecas = lista.slice(i + 2).split(/,\s*|\s+and\s+/).map((p) => p.trim()).filter(Boolean)
  const ficam = pecas.filter((p) => !fora.test(p))
  return ficam.length === pecas.length ? lista : ficam.length ? `${lista.slice(0, i)}: ${ficam.join(', ')}` : lista.slice(0, i)
}
