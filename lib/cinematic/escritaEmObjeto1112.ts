// KINEO-ESCRITA-EM-OBJETO-1112 [CEO 11/12 19:06: "escrita em objeto é sua"; defeito TEXTO_NA_TELA_ERRADO em 3 de 3 longos de cliente de 11/12]
// O motor desenha letras em objeto da cena e erra ("will you / marry me?" riscado, "I hope he you me ma", calendário embaralhado). Lido no pedido
// REAL (cinematic_submission_claim → scene_prompts): os planos que vêm do planejador já levam a proteção do filmQuality ("no readable text…,
// writing out of focus and unreadable"); o buraco é o plano feito da PRÓPRIA FRASE da narração ("Depict this exact action and setting: <frase>",
// desdobrarGrupoPorFrase0612 / promptDoPlanoFalado0912): ele vai sem proteção e leva as aspas da narração direto ao pedido de imagem —
// c38b31d9 bloco 3: 'The note: "Emma, will you marry me?" crossed out.' e '"I hope he makes you happy."', exatamente os dois textos errados.
// A tentativa anterior (gemini/cena-sem-letreiro-1112 @ 1743a70ac) só acrescentava "No text, no letters, no signage" e deixava no pedido o
// que o plano mandava escrever: "a placa diz SAÍDA" + "No text" = contradição (VOLTA do kineo 3d 17:39).
//
// A regra, por PLANO (linha "a-b s (shot n, hard cut): …" do pedido do bloco):
//  1. ESCRITA (aspas presas a verbo de escrita, ao objeto com dois-pontos, ou CAIXA ALTA depois de reads/says/diz) sai do pedido de imagem.
//     A palavra continua na voz e na legenda; a imagem mostra o objeto, não a página.
//  2. FALA (aspas soltas: o que alguém diz) nunca vai à imagem; se o plano era só a fala, a imagem mostra o momento, sem escrita.
//  3. Plano com objeto de escrita (ou com escrita tirada) e sem a proteção do planejador recebe uma cláusula curta: escrita borrada.
//  4. O LIMITE — texto que o cliente PEDIU legível: se a NARRAÇÃO diz as mesmas palavras e são até 4 (placa "SAÍDA", manchete curta que é o
//     ponto da cena), o texto FICA e o plano diz que só aquelas palavras são legíveis, escritas exatamente — sem a proibição geral, sem
//     contradição. Com mais de 4 palavras o motor não escreve direito: sai do pedido e fica CONTADO (textoPedidoLongo, no response do claim),
//     para o revisor e a CEO verem — nunca vira borrão em silêncio.
// Chave 'public' (regra do dono 11/12: conserto nasce para todas as contas); 'off' = o pedido de antes, byte a byte.

// KINEO-ESCRITA-ASPAS-1112 [sonda da CEO 11/12 20:07 sobre 7b182c3f1] — três ajustes, mesma chave:
//  a. NOME entre aspas não é fala: depois de named/called/known as/nicknamed/dubbed/chamado/conhecido como/apelidado, as palavras ficam no
//     plano SEM as aspas ('A weathered boat named "Sea Witch" rocks' → 'A weathered boat named Sea Witch rocks'), nunca "named rocks".
//  b. VERBO que parece objeto de escrita não chama a cláusula: "She signs the contract", "He notes the time", "He books a flight", "three high
//     notes", "letter carrier".
//  c. (VOLTA do kineo 3d 20:07) fala ≠ escrita pelo SUJEITO; texto pedido legível substitui a proteção geral; o teto reserva o ponto.

// KINEO-CENA-COM-ACAO-1112 [CEO 20:07: "quando a cláusula não cabe em 512, o corpo é cortado pelo fim. Entra na regra da peça (i): a ação nunca é
// cortada"] — antes do corte, 1º a ficha do personagem encurta, 2º o vínculo da referência (chave CENA_COM_ACAO_1112; 'off' = o corte de antes).
import { cenaComAcaoLigada1112, encurtaFichasAteCaber1112, vinculoCurto1112 } from './cenaComAcao1112'

export type ModoEscritaEmObjeto1112 = 'off' | 'internal' | 'public'
export const ESCRITA_EM_OBJETO_1112: ModoEscritaEmObjeto1112 = 'public'
export const ESCRITA_EM_OBJETO_1112_VERSAO = 'escrita_em_objeto_1112_v4' // v2: KINEO-ESCRITA-VOLTA-1112 · v3: KINEO-ESCRITA-V3-1112 · v4: KINEO-ESCRITA-V4-1112
export const MAX_PALAVRAS_LEGIVEIS_1112 = 4
export const CLAUSULA_ESCRITA_BORRADA_1112 = 'Any writing in this shot stays blurred, never legible.'
export const ACAO_SEM_A_FALA_1112 = 'the moment itself, without any visible writing'
export const clausulaSoEssasPalavras1112 = (palavras: string[]): string =>
  `Only ${palavras.map((p) => `"${p}"`).join(' and ')} ${palavras.length > 1 ? 'are' : 'is'} legible, spelled exactly; any other writing stays blurred.`

export function escritaEmObjetoLigada1112(modo: ModoEscritaEmObjeto1112 = ESCRITA_EM_OBJETO_1112, casaExata = false): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata)
}

export type ContagemEscrita1112 = { planosComObjeto: number; textosTirados: number; textosPedidosLegiveis: number; textoPedidoLongo: number }
export const contagemVazia1112 = (): ContagemEscrita1112 => ({ planosComObjeto: 0, textosTirados: 0, textosPedidosLegiveis: 0, textoPedidoLongo: 0 })
export const somaContagem1112 = (a: ContagemEscrita1112, b: ContagemEscrita1112): ContagemEscrita1112 => ({
  planosComObjeto: a.planosComObjeto + b.planosComObjeto, textosTirados: a.textosTirados + b.textosTirados,
  textosPedidosLegiveis: a.textosPedidosLegiveis + b.textosPedidosLegiveis, textoPedidoLongo: a.textoPedidoLongo + b.textoPedidoLongo,
})

// Objetos que carregam escrita (EN e PT). "letters/labels/signage" de uma PROTEÇÃO ("no readable text, letters…") não contam: as proteções
// saem do texto antes da busca.
const OBJETO_DE_ESCRITA_1112_RE = /\b(?:notes?|letters?|notebooks?|diar(?:y|ies)|journals?|calendars?|books?|pages?|newspapers?|headlines?|magazines?|posters?|signs?|signboards?|signage|placards?|banners?|billboards?|labels?|menus?|whiteboards?|chalkboards?|blackboards?|screens?|monitors?|laptops?|(?:smart)?phones?|tablets?|scoreboards?|documents?|contracts?|envelopes?|receipts?|tickets?|certificates?|plaques?|storefronts?|computers?|arcade|bilhetes?|cartas?|cadernos?|di[áa]rios?|calend[áa]rios?|livros?|p[áa]ginas?|jornal|jornais|manchetes?|revistas?|cartaz(?:es)?|placas?|letreiros?|outdoors?|r[óo]tulos?|etiquetas?|card[áa]pios?|lousas?|telas?|monitores|celulares?|computadores?|documentos?|contratos?|recibos?|ingressos?|certificados?)\b/iu
const PROTECAO_1112_RE = /\bno\s+[^.]*?\b(?:text|letters|signage|subtitles|captions|labels)\b[^.]*\.?|\bon[-\s]?screen\b|\bwithout\s+[^.]*?\b(?:text|letters|signage|writing)\b[^.]*\.?|\bsem\s+[^.]*?\b(?:texto|letras|letreiro)\b[^.]*\.?/giu
// A proteção que o planejador já põe (filmQuality): a cláusula não repete
// (b) KINEO-ESCRITA-ASPAS-1112 — o verbo e o sentido não escrito saem da BUSCA do objeto (o plano não muda)
const VERBO_COM_CARA_DE_OBJETO_1112 = String.raw`(?:signs|notes|books|labels|pages|screens|posts|menus)`
const FALSO_OBJETO_PRONOME_1112_RE = new RegExp(String.raw`\b(?:he|she|it|they|we|i|you|who|someone|everyone|nobody|ele|ela)\s+(?:(?:quickly|carefully|slowly|quietly|then|also|finally|calmly|silently)\s+)?${VERBO_COM_CARA_DE_OBJETO_1112}\b`, 'giu')
const FALSO_OBJETO_NOME_1112_RE = new RegExp(String.raw`\b(?!(?:The|A|An|His|Her|Their|Its|Our|My|Your|This|That|These|Those|Every|Each|No|Some|Old|New|Two|Three|Four|Five|Many)\b)[A-Z][a-z]+\s+(?:(?:quickly|carefully|slowly|quietly|then|also|finally|calmly|silently)\s+)?${VERBO_COM_CARA_DE_OBJETO_1112}(?=\s+(?:the|a|an|his|her|their|its|our|my|your|this|that|these|those|down|up|to|with|in|on|for|him|them|it|something|everything)\b)`, 'gu') // nome + verbo + objeto: "Emma notes the time"; "Sticky notes cover…" é objeto
const FALSO_OBJETO_SENTIDO_1112_RE = /\b(?:high|low|musical|piano|guitar|violin|bass|deep|sour|flat|sharp|soft|ringing|haunting)\s+notes?\b|\bnotes?\s+of\s+(?:music|the\s+(?:song|melody|tune|piano|violin|guitar))\b|\bletter\s+(?:carriers?|openers?)\b|\bscreen\s+door\b/giu
const semFalsoObjeto1112 = (s: string): string =>
  s.replace(FALSO_OBJETO_PRONOME_1112_RE, ' ').replace(FALSO_OBJETO_NOME_1112_RE, ' ').replace(FALSO_OBJETO_SENTIDO_1112_RE, ' ')
// (a) KINEO-ESCRITA-ASPAS-1112 — o nome entre aspas depois de "named", "called"…: fica no plano sem as aspas
const NOME_ENTRE_ASPAS_1112_RE = new RegExp(String.raw`\b((?:named|called|call|known\s+as|nicknamed|dubbed|chamad[oa]s?|conhecid[oa]s?\s+(?:como|por)|apelidad[oa]s?(?:\s+de)?)\s+)(?:"([^"\n]{1,60})"|“([^”\n]{1,60})”|‘([^’\n]{1,60})’|'([^'\n]{1,60})'(?=[\s.,;:!?)]|$))`, 'giu')

// LETREIRO-DA-FICHA-2612 — a ficha cita a pessoa entre aspas (`Leo, exactly as the author wrote: "pequeño león llamado Leo"`): é descrição, não letreiro. O "wrote:" casava o verbo de escrita, a narração
// dizia as mesmas palavras, e o pedido mandava escrever "pequeño león llamado Leo" na tela. Enquanto se procura escrita, a citação fica com outras aspas; depois volta igual.
const FICHA_DO_AUTOR_2612_RE = /(\bexactly as the author wrote:\s*)"([^"\n]{1,200})"/gu
const guardaFicha2612 = (s: string): string => s.replace(FICHA_DO_AUTOR_2612_RE, '$1\u2039$2\u203a')
const devolveFicha2612 = (s: string): string => s.replace(/\u2039([^\u203a\n]*)\u203a/gu, '"$1"')

// (1) KINEO-ESCRITA-VOLTA-1112 [VOLTA do kineo 3d 20:07, CEO 20:27] — says/said/diz é ESCRITA só quando o sujeito é objeto de escrita ("The sign
// by the door says EXIT"); gente ou bicho que fala ("Jo says 'I am home'") é FALA: a citação sai da imagem e nunca vira texto legível.
const VERBO_DE_FALA_1112_RE = /\b(?:says?|saying|said|diz(?:endo)?)\b/iu
const SUJEITO_QUE_FALA_1112_RE = /^\s*(?:(?:and|then|now|e|ent[ãa]o)\s+)?(?:he|she|they|we|i|you|someone|everyone|nobody|ele|ela|eles|elas|algu[ée]m|todos)\b/iu
// KINEO-ESCRITA-V3-1112 [VOLTA do kineo 3d 21:07 + sonda da CEO, CEO 21:36] — o objeto de escrita tem de SER o sujeito de says/diz: o núcleo do
// sintagma logo antes do verbo, tirados os complementos de lugar ("by the door", "da porta", "on the phone"). Objeto que é complemento de outro
// verbo ("Jo holds a note … and says", "Mom reads the letter and says", "O menino segura o cartaz e diz") não conta. Na dúvida é FALA.
const COMPLEMENTO_DE_LUGAR_1112_RE = /\s+(?:on|in|at|by|near|with|from|of|over|under|above|below|behind|beside|inside|outside|across|along|against|next\s+to|on\s+top\s+of|da|do|das|dos|de|na|no|nas|nos|em|sobre|perto\s+d[aoe]s?|ao\s+lado\s+d[aoe]s?|acima\s+d[aoe]s?|atr[áa]s\s+d[aoe]s?|junto\s+(?:[àa]s?|aos?|d[aoe]s?)|[àa]s|à|aos?|pel[ao]s?|entre|sob|com)(?:\s+(?:the|a|an|his|her|their|its|this|that|one|o|a|os|as|um|uma|sua|seu))?(?:\s+(?!(?:and|e|but|mas|then)(?=\s|$))[\p{L}\p{N}'’-]+){1,3}\s*$/iu
const ADVERBIO_ANTES_DO_VERBO_1112_RE = /\s+(?:still|clearly|now|also|simply|only|just|boldly|plainly|ainda|claramente|agora|tamb[ée]m|s[óo])\s*$/iu
function sujeitoEhEscrita1112(antes: string): boolean {
  let sintagma = (antes.split(/[.;!?]\s/u).pop() ?? '').replace(PROTECAO_1112_RE, ' ').replace(/[\s,:]+$/u, '')
  if (SUJEITO_QUE_FALA_1112_RE.test(sintagma)) return false
  sintagma = sintagma.replace(ADVERBIO_ANTES_DO_VERBO_1112_RE, '')
  for (let i = 0; i < 3; i++) { const sem = sintagma.replace(COMPLEMENTO_DE_LUGAR_1112_RE, ''); if (sem === sintagma) break; sintagma = sem }
  const nucleo = /([\p{L}'’-]+)\s*$/u.exec(sintagma)?.[1] ?? ''
  if (!nucleo) return false // "… and says": o núcleo é "and" (coordenada), não objeto: fala
  return new RegExp(`^(?:${OBJETO_DE_ESCRITA_1112_RE.source.replace(/^\\b|\\b$/g, '')})$`, 'iu').test(nucleo)
}
// (3) KINEO-ESCRITA-V3-1112 — o verbo de fala sem a citação: com "and" depois sai junto do "and"; no fim da frase sai sozinho; antes de
// complemento ("says to Mom") fica, sem a citação
function semFala1112(m: string, depois: string, tiraCitacao: (x: string) => string): string {
  if (/^\s+(?:and|e)\s/iu.test(depois)) return '\u0000'
  if (/^\s*(?:[.!?…;]|$)/u.test(depois)) return '\u0001' // no fim: sai o verbo, e o "and" que vinha antes dele
  return tiraCitacao(m).replace(/[\s:,]+$/u, '')
}
// (2) KINEO-ESCRITA-VOLTA-1112 — com texto pedido legível, a exceção SUBSTITUI a proteção geral daquele plano (nunca as duas juntas)
const PROIBICAO_DE_TEXTO_1112_RES: ReadonlyArray<RegExp> = [
  /\bNo (?:readable )?text\b[^.]*\.(?:\s*If a phone appears[^.]*\.)?/gu,
  /\bNo (?:text|letters|signage|writing)(?:,\s*no (?:text|letters|signage|writing))*[^.]*\./gu,
  /,?\s*\bno readable text\b[^.;]*/giu,
  /,?\s*\bno legible words\b[^.;]*/giu,
  /,?\s*\b(?:any\s+)?writing (?:stays\s+)?out of focus and unreadable\b/giu,
]
const semProibicaoDeTexto1112 = (s: string): string =>
  PROIBICAO_DE_TEXTO_1112_RES.reduce((acc, re) => acc.replace(re, ' '), s).replace(/\s+([,.;:!?])/g, '$1').replace(/([.;])\s*[.;]/g, '$1').replace(/\s{2,}/g, ' ').trim()

const JA_PROTEGIDO_1112_RE = /\bno readable text\b|\bout of focus and unreadable\b|\bnever legible\b/iu

const VERBO_ESCRITA_1112 = String.raw`(?:reads?|reading|says?|saying|said|written|writes?|wrote|inscribed|engraved|carved|printed|labell?ed|titled|spelling|spells|scrawled|(?:with|bearing|showing)\s+the\s+(?:words?|message|text|title|headline)|diz(?:endo)?|escrit[oa]s?|com\s+os\s+dizeres|com\s+a\s+(?:frase|palavra|mensagem))`
const ASPAS_1112 = String.raw`(?:"([^"\n]{1,160})"|“([^”\n]{1,160})”|‘([^’\n]{1,160})’|(?<=[\s:(])'([^'\n]{1,160})'(?=[\s.,;:!?)]|$))`
const OBJETO_PALAVRA_1112 = String.raw`(?:note|letter|card|sign|label|poster|banner|headline|message|page|screen|notebook|diary|journal|bilhete|carta|placa|cartaz|faixa|manchete|mensagem|p[áa]gina|tela|caderno|di[áa]rio)`
const ESCRITA_COM_VERBO_1112_RE = new RegExp(String.raw`(?:,\s*)?(?:\b(?:that|which|que)\s+)?\b${VERBO_ESCRITA_1112}\s*[:,]?\s*${ASPAS_1112}`, 'giu')
const ESCRITA_COM_DOIS_PONTOS_1112_RE = new RegExp(String.raw`\b(${OBJETO_PALAVRA_1112})\s*:\s*${ASPAS_1112}`, 'giu')
const ASPAS_SOLTAS_1112_RE = new RegExp(ASPAS_1112, 'gu')
const CAIXA_ALTA_1112_RE = /(?:,\s*)?(?:\b(?:that|which|que)\s+)?\b(?:reads?|says?|diz(?:endo)?)\s+((?:[A-ZÀ-ÖØ-Þ0-9][A-ZÀ-ÖØ-Þ0-9!?'’&-]*)(?:\s+[A-ZÀ-ÖØ-Þ0-9][A-ZÀ-ÖØ-Þ0-9!?'’&-]*){0,7})(?=\s|[.,;:]|$)/gu

const normaliza = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()
const contaPalavras = (s: string) => normaliza(s).split(' ').filter(Boolean).length
const cps = (s: string) => Array.from(s).length

/** Uma linha de plano (só o texto do plano, sem o "a-b s (shot n, hard cut): "). */
export function escritaEmObjetoNoPlano1112(plano: string, narracao: string, teto = 512): { plano: string; contagem: ContagemEscrita1112 } {
  const c = contagemVazia1112()
  const narr = ` ${normaliza(narracao)} `
  const legiveis: string[] = []
  let escritaVista = false
  const fica = (bruto: string): boolean => { // ESCRITA: fica legível só se a narração diz as mesmas palavras e são até 4
    escritaVista = true
    const n = normaliza(bruto)
    if (!n) return false
    const pedido = narr.includes(` ${n} `)
    if (pedido && contaPalavras(bruto) <= MAX_PALAVRAS_LEGIVEIS_1112) { if (!legiveis.includes(bruto.trim())) legiveis.push(bruto.trim()); return true }
    if (pedido) c.textoPedidoLongo++
    c.textosTirados++
    return false
  }
  let t = guardaFicha2612(plano)
  t = t.replace(NOME_ENTRE_ASPAS_1112_RE, (m, antes, a, b, d, e) => `${antes}${String(a ?? b ?? d ?? e ?? '').trim()}`) // (a) KINEO-ESCRITA-ASPAS-1112
  t = t.replace(ESCRITA_COM_DOIS_PONTOS_1112_RE, (m, obj, a, b, d, e) => (fica(a ?? b ?? d ?? e ?? '') ? m : `${obj}: its handwritten words`))
  t = t.replace(ESCRITA_COM_VERBO_1112_RE, (m, a, b, d, e, off: number, s: string) => {
    if (VERBO_DE_FALA_1112_RE.test(m) && !sujeitoEhEscrita1112(s.slice(0, off))) { c.textosTirados++; return semFala1112(m, s.slice(off + m.length), (x) => x.replace(new RegExp(ASPAS_1112, 'u'), '')) } // (1) fala: 'Jo says "I am home" and drops' → 'Jo drops'
    return fica(a ?? b ?? d ?? e ?? '') ? m : ''
  })
  t = t.replace(CAIXA_ALTA_1112_RE, (m, caps, off: number, s: string) => {
    if (!/[A-ZÀ-ÖØ-Þ]{2,}/u.test(caps)) return m
    if (!sujeitoEhEscrita1112(s.slice(0, off))) { c.textosTirados++; return semFala1112(m, s.slice(off + m.length), (x) => x.slice(0, x.length - caps.length)) } // (1) fala em caixa alta
    return fica(caps) ? m : ''
  })
  t = t.replace(/\u0000\s+(?:and|e)\s+/gu, ' ') // (1) o verbo de fala e o 'and' seguinte saem juntos
  // KINEO-ESCRITA-V4-1112 [sonda da CEO 21:44] — sem o 'and' antes, a frase fica só com o sujeito ('Depict…: Jo.'): o plano ganha o momento
  t = t.replace(/,?\s+(?:and|e)\s+\u0001/gu, '').replace(/\s*\u0001/gu, `, ${ACAO_SEM_A_FALA_1112}`) // (3) o verbo de fala no fim da frase sai com o 'and' de antes
  // FALA: as aspas soltas saem da imagem (ficam na voz e na legenda); as que a ESCRITA guardou legíveis ficam
  t = t.replace(ASPAS_SOLTAS_1112_RE, (m, a, b, d, e) => { const q = String(a ?? b ?? d ?? e ?? '').trim(); if (legiveis.includes(q)) return m; c.textosTirados++; return '' })
  t = devolveFicha2612(t)
  const mexeu = t !== plano
  if (!mexeu && !escritaVista) {
    const semProt0 = semFalsoObjeto1112(plano.replace(PROTECAO_1112_RE, ' ')) // (b) KINEO-ESCRITA-ASPAS-1112
    if (!OBJETO_DE_ESCRITA_1112_RE.test(semProt0)) return { plano, contagem: c } // nada a ver com escrita: byte a byte
  }
  if (mexeu) t = t.replace(/\s+([,.;:!?])/g, '$1').replace(/,\s*([.;])/g, '$1').replace(/\s{2,}/g, ' ').trim()
  // a frase que era só a fala citada ficou vazia: a imagem mostra o momento, sem escrita
  t = t.replace(/(Depict this exact action and setting:)[\s.]*(?=Mouth closed|$|\S+ \(<IMAGE_REF_|\S+ \(the person)/u, `$1 ${ACAO_SEM_A_FALA_1112}. `).replace(/\s{2,}/g, ' ').trim()

  const temObjeto = OBJETO_DE_ESCRITA_1112_RE.test(semFalsoObjeto1112(t.replace(PROTECAO_1112_RE, ' '))) // (b) KINEO-ESCRITA-ASPAS-1112
  if (temObjeto) c.planosComObjeto++
  c.textosPedidosLegiveis = legiveis.length
  if (legiveis.length > 0) t = semProibicaoDeTexto1112(t) // (2) KINEO-ESCRITA-VOLTA-1112
  // (2) KINEO-ESCRITA-V3-1112 — idempotente só com a MESMA decisão: se agora há texto pedido legível e o plano veio com o borrão (ou outra lista
  // legível) de uma passada anterior (o juiz reescreveu "The wooden sign reads EXIT"), a cláusula velha sai e a nova entra
  if (legiveis.length > 0) {
    if (t.includes(clausulaSoEssasPalavras1112(legiveis))) return { plano: t, contagem: c }
    t = t.replace(CLAUSULAS_1112_RE, '').replace(/\s{2,}/g, ' ').trim()
  } else if (t.includes('legible, spelled exactly; any other writing stays blurred.') || t.includes(CLAUSULA_ESCRITA_BORRADA_1112)) return { plano: t, contagem: c } // idempotente
  const precisaClausula = legiveis.length > 0 || ((temObjeto || escritaVista || c.textosTirados > 0) && !JA_PROTEGIDO_1112_RE.test(t))
  if (!precisaClausula) return { plano: mexeu ? t : plano, contagem: c }
  const clausula = legiveis.length > 0 ? clausulaSoEssasPalavras1112(legiveis) : CLAUSULA_ESCRITA_BORRADA_1112
  // a cláusula entra antes de "Mouth closed, no speaking." (que fica no fim) e dentro do teto do plano
  const boca = /\s*Mouth closed, no speaking\.\s*$/u.exec(t)
  const corpo = boca ? t.slice(0, boca.index) : t
  const cauda = boca ? ' Mouth closed, no speaking.' : ''
  const espaco = teto - cps(cauda) - cps(clausula) - 1
  let corpoCabe = corpo.replace(/\s+$/u, '')
  const ponto = (s: string) => (/[.!?]$/u.test(s) ? 0 : 1) // (3) KINEO-ESCRITA-VOLTA-1112: o ponto que entra depois também conta no teto
  // KINEO-CENA-COM-ACAO-1112 — a ação nunca é cortada para a cláusula caber: 1º a ficha encurta, 2º o vínculo da referência
  if (cps(corpoCabe) + ponto(corpoCabe) > espaco && cenaComAcaoLigada1112()) {
    corpoCabe = encurtaFichasAteCaber1112(corpoCabe, espaco - 1).texto
    if (cps(corpoCabe) + ponto(corpoCabe) > espaco) corpoCabe = vinculoCurto1112(corpoCabe)
  }
  if (cps(corpoCabe) + ponto(corpoCabe) > espaco) {
    const cortado = Array.from(corpoCabe).slice(0, Math.max(0, espaco - 1)).join('')
    const fronteira = Math.max(cortado.lastIndexOf('. '), cortado.lastIndexOf(', '), cortado.lastIndexOf('; '))
    corpoCabe = (fronteira > espaco * 0.6 ? cortado.slice(0, fronteira) : cortado.replace(/\s+\S*$/u, '')).replace(/[,;:\s]+$/u, '')
  }
  const comPonto = /[.!?]$/u.test(corpoCabe) ? corpoCabe : `${corpoCabe}.`
  return { plano: `${comPonto} ${clausula}${cauda}`, contagem: c }
}

const LINHA_DO_PLANO_1112_RE = /^(\d+(?:\.\d+)?-\d+(?:\.\d+)?\s+s\s+\(shot\s+\d+,\s+hard\s+cut\):\s)(.*)$/u
const CLAUSULAS_1112_RE = /\s*(?:Any writing in this shot stays blurred, never legible\.|Only "[^"]+"(?: and "[^"]+")* (?:is|are) legible, spelled exactly; any other writing stays blurred\.)/gu

/** O pedido inteiro de um bloco: cada linha de plano passa pela regra; o cabeçalho só perde o texto a escrever (sem cláusula). */
export function escritaEmObjetoNoBloco1112(
  promptBloco: string,
  narracao: string,
  opts: { modo?: ModoEscritaEmObjeto1112; casaExata?: boolean; tetoDoPlano?: number } = {},
): { prompt: string; contagem: ContagemEscrita1112 } {
  if (!escritaEmObjetoLigada1112(opts.modo ?? ESCRITA_EM_OBJETO_1112, opts.casaExata === true)) return { prompt: promptBloco, contagem: contagemVazia1112() }
  let total = contagemVazia1112()
  const linhas = promptBloco.split('\n').map((linha, i) => {
    const m = LINHA_DO_PLANO_1112_RE.exec(linha)
    if (m) {
      const r = escritaEmObjetoNoPlano1112(m[2], narracao, opts.tetoDoPlano ?? 512)
      total = somaContagem1112(total, r.contagem)
      return m[1] + r.plano
    }
    if (i === 0) {
      // o cabeçalho ("CONTINUING IMMEDIATELY AFTER: …") pode carregar o texto do plano anterior: sai pela mesma decisão, sem cláusula
      const r = escritaEmObjetoNoPlano1112(linha, narracao, Number.MAX_SAFE_INTEGER)
      if (r.contagem.textosTirados === 0) return linha
      total = somaContagem1112(total, { ...contagemVazia1112(), textosTirados: r.contagem.textosTirados, textoPedidoLongo: r.contagem.textoPedidoLongo })
      return r.plano.replace(CLAUSULAS_1112_RE, '')
    }
    return linha
  })
  return { prompt: linhas.join('\n'), contagem: total }
}
