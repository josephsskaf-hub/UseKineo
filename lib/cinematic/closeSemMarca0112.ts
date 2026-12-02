// ═══ KINEO-FILTROS-2-3-0112 (d) [dono 01/12 22:47, Mesa do Gemini: "em close de relógio, placa ou documento, entra 'unbranded, no text, no letters'"] ═══
// O close é onde o motor mais inventa marca e letra: o mostrador do relógio ganha logotipo, a placa e o documento ganham palavras sem sentido. A proteção
// de sempre ("no readable text…", superficieSemTexto) vale para a cena inteira; no CLOSE desses objetos o plano leva também a frase curta
// FRASE_CLOSE_SEM_MARCA_0112. PURO e idempotente. Fica fora: plano sem close, close de outra coisa, e o plano que pede letra de propósito (aspas,
// "reads", "says", "written", logo, marca). A frase entra antes da cauda " Mouth closed, no speaking." do Kling 4 (a cauda segue no fim) e nunca
// estoura o teto (sem espaço = o plano de antes).
export const FRASE_CLOSE_SEM_MARCA_0112 = 'Unbranded, no text, no letters.'
const CAUDA_DO_KLING4 = ' Mouth closed, no speaking.'
const CLOSE_RE = /(?<![\p{L}])(?:extreme\s+)?close[-\s]?ups?(?![\p{L}])|(?<![\p{L}])(?:macro|detail|insert|tight)\s+shots?(?![\p{L}])|(?<![\p{L}])(?:plano\s+(?:fechado|detalhe)|primer[ií]simo\s+plano|primeiro\s+plano)(?![\p{L}])/iu
const OBJETO_RE = /(?<![\p{L}])(?:(?:wrist)?watch(?:es)?|wristwatch(?:es)?|clocks?|clock\s+faces?|dials?|signs?|signboards?|signposts?|road\s+signs?|street\s+signs?|plaques?|nameplates?|documents?|papers?|contracts?|certificates?|passports?|id\s+cards?|newspapers?|envelopes?|receipts?|tickets?|files?|dossiers?|rel[óo]gios?|placas?|documentos?|letreros?|carteles?)(?![\p{L}])/iu
/** Pedido de letra de propósito no plano: aí a pessoa escolheu (o mesmo critério de superficieSemTexto). */
const PEDE_LETRA_RE = /["“”]|(?<![\p{L}])(?:says?|saying|reads?|written|writes?|engraved\s+with|logo|logos|brand|branded|branding)(?![\p{L}])/iu
/** A proteção negativa que já vem no plano ("no signs, no labels…") não é objeto da cena. */
const sem = (t: string) => t.replace(/No readable text[^.]*\.(?:\s*If a phone appears[^.]*\.)?/gi, ' ').replace(/\b(?:absolutely\s+)?(?:no|without|never)\b[^,;.]*/giu, ' ')

export function planoComCloseSemMarca0112(plano: string, max?: number): string {
  const antes = String(plano ?? '')
  if (!antes || antes.includes(FRASE_CLOSE_SEM_MARCA_0112)) return antes
  const lido = sem(antes)
  if (!CLOSE_RE.test(lido) || !OBJETO_RE.test(lido) || PEDE_LETRA_RE.test(lido)) return antes
  const comCauda = antes.endsWith(CAUDA_DO_KLING4)
  const corpo = (comCauda ? antes.slice(0, -CAUDA_DO_KLING4.length) : antes).replace(/[\s,]+$/, '')
  const out = `${corpo}${/[.!?]$/.test(corpo) ? '' : '.'} ${FRASE_CLOSE_SEM_MARCA_0112}${comCauda ? CAUDA_DO_KLING4 : ''}`
  return typeof max === 'number' && max > 0 && Array.from(out).length > max ? antes : out
}
