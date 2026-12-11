// KINEO-CORTE-FRASE-VOZ-1012 [CEO 10/12 17:50 · filme acba18f5 nota 5,5, corte cego em "He forfeited $189 million in unvested"]
// Nos dois fallbacks de scaleVoiceoverScript (lib/compose.ts:557-558 e :597), quando o modelo falha ou devolve vazio,
// substitui o corte cego `words.slice(0, targetWords)` por corte na última frase inteira que cabe em targetWords;
// se nenhuma frase inteira couber, corta na última vírgula ou travessão de oração independente e fecha com ponto;
// nunca transforma oração subordinada/inversão restritiva em desfecho, nunca termina em preposição, artigo,
// conjunção, auxiliar/modal solto, número solto ou "$", e devolve '' quando nenhum trecho completo cabe no teto.
// Nasce atrás de chave própria 'internal': cliente externo e 'off' preservam o comportamento anterior byte a byte.
import { joinNarrationTokens, narrationTokens, narrationWordCount } from '@/lib/textLanguage'

export type ModoCorteFraseVoz1012 = 'off' | 'internal' | 'public'
export const CORTE_FRASE_VOZ_1012: ModoCorteFraseVoz1012 = 'public' // KINEO-CONSERTO-LIGA-PARA-TODOS-1112 [dono 11/12 ~13:20: "tem que ligar para todas as contas"]
export const CORTE_FRASE_VOZ_1012_VERSAO = 'corte_frase_voz_1012_v2'

// KINEO-RECUSA-NO-ESCALADOR-1112 [CEO 11/12 09:45, item 6] — a recusa do GPT ("I'm sorry, but I can't assist with that request.") no escalador da voz
// (scaleVoiceoverScript) virava a NARRAÇÃO do filme do cliente: só a casa tinha a guarda, presa ao corte de frase. Chave própria, separada do corte:
// ligada, a recusa conta como a falha do GPT (o mesmo caminho do timeout de sempre daquela conta); resposta que não é recusa fica byte a byte.
export type ModoRecusaNoEscalador1112 = 'off' | 'internal' | 'public'
export const RECUSA_NO_ESCALADOR_1112: ModoRecusaNoEscalador1112 = 'public' // KINEO-CONSERTO-LIGA-PARA-TODOS-1112 [dono 11/12 ~13:20]
export const recusaNoEscaladorLigada1112 = (modo: ModoRecusaNoEscalador1112, contaDaCasa: boolean): boolean =>
  modo === 'public' || (modo === 'internal' && contaDaCasa === true)

export const corteFraseVozLigado1012 = (modo: ModoCorteFraseVoz1012, contaDaCasa: boolean): boolean =>
  modo === 'public' || (modo === 'internal' && contaDaCasa === true)

// Abreviações comuns terminadas em ponto que NÃO encerram frase.
const ABREV_FIM_1012_RE =
  /(?:^|\s)(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|Inc|Corp|Ltd|Co|No|Fig|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|U\.S|U\.K|e\.g|i\.e|a\.m|p\.m)\.$/i
const INICIAL_FIM_1012_RE = /(?:^|\s)[A-Z]\.$/

// Abertura de oração subordinada, inversão restritiva ou adjunto preposicional inicial que depende da oração principal.
const SUBORDINADA_OU_INVERSAO_INICIO_1012_RE =
  /^(?:["'“‘(\[]*\s*)(?:although|though|even\s+though|even\s+if|even\s+when|even\s+after|even\s+before|because|since|while|whilst|whereas|unless|until|till|before|after|when|whenever|wherever|if|whether|once|as\s+soon\s+as|as\s+long\s+as|as\s+far\s+as|as\s+though|as\s+if|as|in\s+case|in\s+order\s+to|so\s+that|provided\s+that|assuming\s+that|given\s+that|despite|in\s+spite\s+of|instead\s+of|rather\s+than|regardless\s+of|without|only\s+after|only\s+when|only\s+if|only\s+by|only\s+then|only\s+once|not\s+only|not\s+until|never\s+before|no\s+sooner|hardly|scarcely|barely|seldom|rarely|little\s+did|under\s+no\s+circumstances|embora|ainda\s+que|mesmo\s+que|mesmo\s+quando|mesmo\s+depois|apesar\s+de|porque|j[áa]\s+que|visto\s+que|enquanto|quando|sempre\s+que|caso|a\s+menos\s+que|a\s+n[ãa]o\s+ser\s+que|antes\s+(?:que|de)|depois\s+(?:que|de)|at[ée]\s+que|assim\s+que|logo\s+que|s[óo]\s+(?:depois|quando)|n[ãa]o\s+(?:apenas|s[óo])|aunque|a\s+pesar\s+de|ya\s+que|puesto\s+que|mientras|cuando|siempre\s+que|despu[ée]s\s+de(?:\s+que)?|hasta\s+que|tan\s+pronto\s+como|s[óo]lo\s+(?:despu[ée]s|cuando)|no\s+s[óo]lo)\b/iu

const ADJUNTO_PREP_INICIO_1012_RE =
  /^(?:["'“‘(\[]*\s*)(?:in|on|at|during|under|over|behind|beside|between|through|across|against|inside|outside|near|from|with|by|for|to|into|upon|beneath|beyond|within|above|below|around|toward|towards|em|no|na|nos|nas|durante|sob|sobre|entre|atrav[ée]s|dentro|fora|perto|para|por|en|durante|bajo|entre|dentro|fuera|cerca|hacia)\b/iu

const PALAVRA_SOLTA_FIM_1012 = new Set([
  // Artigos, determinantes e possessivos (EN / PT / ES)
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'my', 'your', 'his', 'her', 'its', 'our', 'their',
  'some', 'any', 'every', 'each', 'either', 'neither', 'no',
  'o', 'os', 'um', 'uma', 'uns', 'umas', 'meu', 'minha', 'seu', 'sua', 'nosso', 'nossa', 'este', 'esta', 'esse', 'essa', 'aquele', 'aquela',
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'mi', 'tu', 'su',
  // Preposições (EN / PT / ES)
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'into', 'onto', 'over', 'under', 'about',
  'after', 'before', 'between', 'through', 'during', 'without', 'within', 'against', 'among', 'around',
  'behind', 'beside', 'beyond', 'near', 'toward', 'towards', 'upon', 'until', 'till', 'across', 'along',
  'above', 'below', 'per', 'via', 'as', 'than', 'like',
  'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'para', 'por', 'pelo', 'pela', 'com',
  'sem', 'sobre', 'entre', 'até', 'desde', 'contra', 'sob', 'ao', 'aos', 'à', 'às',
  'en', 'del', 'al', 'con', 'sin', 'hacia', 'hasta', 'según',
  // Conjunções soltas (EN / PT / ES)
  'and', 'or', 'but', 'nor', 'so', 'yet', 'if', 'which', 'who', 'whom', 'whose', 'where', 'when', 'while',
  'because', 'although', 'though', 'unless', 'whether',
  'e', 'ou', 'mas', 'que', 'se', 'nem', 'pois', 'porque', 'enquanto', 'quando', 'onde',
  'y', 'pero', 'sino', 'aunque', 'porque', 'cuando', 'donde',
  // Auxiliares, modais e negação soltos no fim (EN / PT / ES — VOLTA 19:01 kineo 3d)
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'do', 'does', 'did', 'have', 'has', 'had',
  'can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must',
  'not', 'never', 'cannot',
  "isn't", "aren't", "wasn't", "weren't", "don't", "doesn't", "didn't",
  "haven't", "hasn't", "hadn't", "won't", "wouldn't", "can't", "couldn't", "shouldn't", "mustn't",
  'é', 'são', 'era', 'eram', 'foi', 'foram', 'ser', 'está', 'estão', 'estava', 'estavam',
  'tem', 'têm', 'tinha', 'tinham', 'vai', 'vão', 'pode', 'podem', 'não', 'nunca',
  'es', 'son', 'fue', 'fueron', 'están', 'tiene', 'tienen', 'puede', 'pueden',
])

const MOEDA_OU_NUMERO_SOLTO_1012_RE = /^(?:(?:US|R|CA|AU)?[$€£¥₹]|[$€£¥₹]?\d[\d.,]*%?)$/i

function tokenFinalProibido1012(tok: string): boolean {
  const limpo = tok.replace(/^["'“‘(\[]+|["'”’)\],;:.—–-]+$/gu, '')
  if (!limpo) return true
  if (/[$€£¥₹]/.test(limpo)) return true
  if (MOEDA_OU_NUMERO_SOLTO_1012_RE.test(limpo)) return true
  return PALAVRA_SOLTA_FIM_1012.has(limpo.toLowerCase())
}

function comecaComSubordinadaOuInversao1012(trecho: string): boolean {
  return SUBORDINADA_OU_INVERSAO_INICIO_1012_RE.test(trecho.trim())
}

function clausulaPausaIncompleta1012(trecho: string): boolean {
  const s = trecho.trim()
  if (!s) return true
  if (!comecaComSubordinadaOuInversao1012(s) && !ADJUNTO_PREP_INICIO_1012_RE.test(s)) return false
  // Se houver pausa interna (ex.: "Although X, the captain kept rowing"), exige núcleo principal depois da primeira vírgula/travessão.
  const pausaInterna = s.search(/(?:,\s+|;\s+|\s+[—–]\s+)/u)
  if (pausaInterna < 0) return true
  const principal = s.slice(pausaInterna).replace(/^[,;:\s—–-]+/u, '').trim()
  return narrationWordCount(principal) < 3
}

function limparCaudaEFecharPonto1012(trecho: string): string {
  let s = trecho.trim().replace(/[,;:\s—–-]+$/u, '').trim()
  if (!s) return ''
  const toks = s.split(/\s+/).filter(Boolean)
  while (toks.length > 0 && tokenFinalProibido1012(toks[toks.length - 1])) {
    toks.pop()
  }
  if (toks.length < 2) return ''
  s = toks.join(' ').replace(/[,;:\s—–-]+$/u, '').trim()
  if (!s) return ''
  return /[.!?…]["'”’)\]]?$/u.test(s) ? s : `${s}.`
}

/**
 * Devolve a primeira frase inteira de `texto` (ignorando abreviações/iniciais), ou '' se não houver fim de frase.
 * Usada como saída explícita em `scaleVoiceoverScript` (:597) quando nenhum trecho completo cabe no teto.
 */
export function primeiraFraseInteira1012(texto: string): string {
  const limpo = String(texto ?? '').replace(/\s+/g, ' ').trim()
  if (!limpo) return ''
  const fimFraseRe = /[.!?…]["'”’)\]]?(?=\s+|$)/gu
  for (const m of limpo.matchAll(fimFraseRe)) {
    const fimIdx = (m.index ?? 0) + m[0].length
    const candidato = limpo.slice(0, fimIdx).trim()
    if (m[0][0] === '.') {
      const semAspas = candidato.replace(/["'”’)\]]+$/u, '')
      if (ABREV_FIM_1012_RE.test(semAspas)) continue
      const depois = limpo.slice(fimIdx).trimStart()
      if (INICIAL_FIM_1012_RE.test(semAspas) && /^[A-Z]/.test(depois)) continue
    }
    if (narrationWordCount(candidato) >= 1) return candidato
  }
  return ''
}

/**
 * Corta um trecho de narração dentro de `limitePalavras` preservando fechamento limpo:
 *  1) última frase inteira (. ! ? …) que cabe em `limitePalavras` (ignorando abreviações e decimais);
 *  2) se nenhuma frase inteira couber, última vírgula ou travessão de oração completa/independente que caiba, fechando com ponto;
 *  3) sem pontuação no limite e sem abertura subordinada/inversão, recua até o último token seguro (nunca preposição, artigo,
 *     auxiliar/modal solto, número solto ou "$") e fecha com ponto;
 *  4) se nenhum trecho completo couber no teto (ex.: oração subordinada ou inversão restritiva maior que o teto), devolve ''
 *     para o chamador aplicar a saída explícita (manter `hook` em :557-558 ou a 1ª frase completa em :597).
 */
export function cortarVozEmFraseInteira1012(texto: string, limitePalavras: number): string {
  const limpo = String(texto ?? '').replace(/\s+/g, ' ').trim()
  const teto = Math.max(1, Math.floor(Number.isFinite(limitePalavras) ? limitePalavras : 1))
  if (!limpo) return ''
  const todosTokens = narrationTokens(limpo)
  if (todosTokens.length <= teto) return limpo

  // 1) Última frase inteira que cabe em `teto` palavras
  let melhorFrase = ''
  const fimFraseRe = /[.!?…]["'”’)\]]?(?=\s+|$)/gu
  for (const m of limpo.matchAll(fimFraseRe)) {
    const fimIdx = (m.index ?? 0) + m[0].length
    const candidato = limpo.slice(0, fimIdx).trim()
    if (m[0][0] === '.') {
      const semAspas = candidato.replace(/["'”’)\]]+$/u, '')
      if (ABREV_FIM_1012_RE.test(semAspas)) continue
      const depois = limpo.slice(fimIdx).trimStart()
      if (INICIAL_FIM_1012_RE.test(semAspas) && /^[A-Z]/.test(depois)) continue
    }
    const n = narrationWordCount(candidato)
    if (n > teto) break
    if (n >= 1) melhorFrase = candidato
  }
  if (melhorFrase) return melhorFrase

  // 2) Nenhuma frase inteira coube -> última vírgula ou travessão de oração independente dentro de `teto` palavras
  let melhorClausula = ''
  const pausaRe = /(?:,\s+|;\s+|\s+[—–]\s+|\s+-\s+|[—–])/gu
  for (const m of limpo.matchAll(pausaRe)) {
    const idx = m.index ?? 0
    if (idx <= 0) continue
    const candidato = limpo.slice(0, idx).trim()
    const n = narrationWordCount(candidato)
    if (n > teto) break
    if (n >= 1 && !clausulaPausaIncompleta1012(candidato)) {
      const fechado = limparCaudaEFecharPonto1012(candidato)
      if (fechado && !clausulaPausaIncompleta1012(fechado)) melhorClausula = fechado
    }
  }
  if (melhorClausula) return melhorClausula

  // 3) Sem frase nem pausa completa no limite -> recusa corte cego em oração subordinada/inversão (saída explícita '')
  const recorte = joinNarrationTokens(todosTokens.slice(0, teto))
  if (comecaComSubordinadaOuInversao1012(recorte) || ADJUNTO_PREP_INICIO_1012_RE.test(recorte)) return ''
  return limparCaudaEFecharPonto1012(recorte)
}

/**
 * KINEO-CORTE-FRASE-VOZ-1012 v3 [VOLTA kineo 3d 10/12 23:29: LLM recusado + 115 palavras abertas por subordinada sem pontuação → saíam 115].
 * As frases inteiras do texto (fim em . ! ? …, sem quebrar em abreviação, inicial ou decimal), na ordem.
 */
function frasesInteiras1012(limpo: string): string[] {
  const frases: string[] = []
  let inicio = 0
  const fimFraseRe = /[.!?…]["'”’)\]]?(?=\s+|$)/gu
  for (const m of limpo.matchAll(fimFraseRe)) {
    const fimIdx = (m.index ?? 0) + m[0].length
    const ateAqui = limpo.slice(0, fimIdx).trim()
    if (m[0][0] === '.') {
      const semAspas = ateAqui.replace(/["'”’)\]]+$/u, '')
      if (ABREV_FIM_1012_RE.test(semAspas)) continue
      const depois = limpo.slice(fimIdx).trimStart()
      if (INICIAL_FIM_1012_RE.test(semAspas) && /^[A-Z]/.test(depois)) continue
    }
    const frase = limpo.slice(inicio, fimIdx).trim()
    if (frase) frases.push(frase)
    inicio = fimIdx
  }
  return frases
}

/**
 * KINEO-CORTE-FRASE-VOZ-1012 v3 — quando o começo não cabe inteiro: as frases INTEIRAS seguintes que cabem em `limitePalavras`,
 * do texto da pessoa, na ordem (a 1ª que cabe e as que vêm logo depois dela enquanto couberem). '' quando nenhuma frase inteira cabe.
 * Nunca inventa, nunca corta frase: só pula as frases do começo que sozinhas já passam do teto.
 */
export function frasesInteirasQueCabem1012(texto: string, limitePalavras: number): string {
  const limpo = String(texto ?? '').replace(/\s+/g, ' ').trim()
  const teto = Math.max(1, Math.floor(Number.isFinite(limitePalavras) ? limitePalavras : 1))
  if (!limpo) return ''
  const frases = frasesInteiras1012(limpo)
  for (let i = 0; i < frases.length; i++) {
    let n = narrationWordCount(frases[i])
    if (n < 1 || n > teto) continue
    let j = i + 1
    while (j < frases.length && n + narrationWordCount(frases[j]) <= teto) { n += narrationWordCount(frases[j]); j++ }
    return frases.slice(i, j).join(' ')
  }
  return ''
}

/**
 * KINEO-CORTE-FRASE-VOZ-1012 v3 — a saída do fallback de texto inteiro de `scaleVoiceoverScript` (lib/compose.ts). NUNCA passa de
 * `limitePalavras` e nunca inventa texto. Antes: `cortado || 1ª frase inteira || texto inteiro` — com a 1ª frase (ou o texto todo, sem
 * ponto) acima do teto, saíam 115 palavras para um teto de 37 e o fim da voz era cortado pela imagem. Agora, em ordem:
 *  1) o corte completo do COMEÇO (`cortarVozEmFraseInteira1012`: frase inteira ou oração principal na pausa);
 *  2) nada do começo cabe inteiro → as frases inteiras seguintes que cabem (`frasesInteirasQueCabem1012`);
 *  3) nenhuma frase inteira cabe (ex.: 115 palavras sem ponto) → o começo até o teto, recuado até a última palavra segura (nunca
 *     preposição, artigo, conjunção, auxiliar, número solto ou "$") e fechado com ponto;
 *  4) nem isso (o trecho todo é de palavras proibidas no fim) → os primeiros `limitePalavras` tokens, o corte de antes, no teto.
 */
export function cortarVozNoTeto1012(texto: string, limitePalavras: number): string {
  const limpo = String(texto ?? '').replace(/\s+/g, ' ').trim()
  if (!limpo) return ''
  const teto = Math.max(1, Math.floor(Number.isFinite(limitePalavras) ? limitePalavras : 1))
  const cabe = (s: string) => !!s && narrationWordCount(s) <= teto
  const inteiro = cortarVozEmFraseInteira1012(limpo, teto)
  if (cabe(inteiro)) return inteiro
  const seguintes = frasesInteirasQueCabem1012(limpo, teto)
  if (cabe(seguintes)) return seguintes
  const tokens = narrationTokens(limpo).slice(0, teto)
  const comeco = limparCaudaEFecharPonto1012(joinNarrationTokens(tokens))
  if (cabe(comeco)) return comeco
  return joinNarrationTokens(tokens)
}
