// KINEO-CORTE-FRASE-VOZ-1012 [CEO 10/12 17:50 · filme acba18f5 nota 5,5, corte cego em "He forfeited $189 million in unvested"]
// Nos dois fallbacks de scaleVoiceoverScript (lib/compose.ts:557-558 e :597), quando o modelo falha ou devolve vazio,
// substitui o corte cego `words.slice(0, targetWords)` por corte na última frase inteira que cabe em targetWords;
// se nenhuma frase inteira couber, corta na última vírgula ou travessão e fecha com ponto;
// nunca termina em preposição, artigo, conjunção, número solto ou símbolo de moeda ("$").
// Nasce atrás de chave própria 'internal': cliente externo e 'off' preservam o comportamento anterior byte a byte.
import { joinNarrationTokens, narrationTokens, narrationWordCount } from '@/lib/textLanguage'

export type ModoCorteFraseVoz1012 = 'off' | 'internal' | 'public'
export const CORTE_FRASE_VOZ_1012: ModoCorteFraseVoz1012 = 'internal'
export const CORTE_FRASE_VOZ_1012_VERSAO = 'corte_frase_voz_1012_v1'

export const corteFraseVozLigado1012 = (modo: ModoCorteFraseVoz1012, contaDaCasa: boolean): boolean =>
  modo === 'public' || (modo === 'internal' && contaDaCasa === true)

// Abreviações comuns terminadas em ponto que NÃO encerram frase.
const ABREV_FIM_1012_RE =
  /(?:^|\s)(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|Inc|Corp|Ltd|Co|No|Fig|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|U\.S|U\.K|e\.g|i\.e|a\.m|p\.m)\.$/i
const INICIAL_FIM_1012_RE = /(?:^|\s)[A-Z]\.$/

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
])

const MOEDA_OU_NUMERO_SOLTO_1012_RE = /^(?:(?:US|R|CA|AU)?[$€£¥₹]|[$€£¥₹]?\d[\d.,]*%?)$/i

function tokenFinalProibido1012(tok: string): boolean {
  const limpo = tok.replace(/^["'“‘(\[]+|["'”’)\],;:.—–-]+$/gu, '')
  if (!limpo) return true
  if (/[$€£¥₹]/.test(limpo)) return true
  if (MOEDA_OU_NUMERO_SOLTO_1012_RE.test(limpo)) return true
  return PALAVRA_SOLTA_FIM_1012.has(limpo.toLowerCase())
}

function limparCaudaEFecharPonto1012(trecho: string): string {
  let s = trecho.trim().replace(/[,;:\s—–-]+$/u, '').trim()
  if (!s) return ''
  const toks = s.split(/\s+/).filter(Boolean)
  while (toks.length > 0 && tokenFinalProibido1012(toks[toks.length - 1])) {
    toks.pop()
  }
  if (!toks.length) return ''
  s = toks.join(' ').replace(/[,;:\s—–-]+$/u, '').trim()
  if (!s) return ''
  return /[.!?…]["'”’)\]]?$/u.test(s) ? s : `${s}.`
}

/**
 * Corta um trecho de narração dentro de `limitePalavras` preservando fechamento limpo:
 *  1) última frase inteira (. ! ? …) que cabe em `limitePalavras` (ignorando abreviações e decimais);
 *  2) se nenhuma frase inteira couber, última vírgula ou travessão que caiba, sem cauda proibida, fechando com ponto;
 *  3) sem pontuação no limite, recua até o último token seguro (nunca preposição, artigo, número solto ou "$") e fecha com ponto.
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

  // 2) Nenhuma frase inteira coube -> última vírgula ou travessão dentro de `teto` palavras, fechando com ponto
  let melhorClausula = ''
  const pausaRe = /(?:,\s+|;\s+|\s+[—–]\s+|\s+-\s+|[—–])/gu
  for (const m of limpo.matchAll(pausaRe)) {
    const idx = m.index ?? 0
    if (idx <= 0) continue
    const candidato = limpo.slice(0, idx).trim()
    const n = narrationWordCount(candidato)
    if (n > teto) break
    if (n >= 1) {
      const fechado = limparCaudaEFecharPonto1012(candidato)
      if (fechado) melhorClausula = fechado
    }
  }
  if (melhorClausula) return melhorClausula

  // 3) Sem frase nem pausa no limite -> corta até `teto` palavras, remove cauda proibida e fecha com ponto
  const recorte = joinNarrationTokens(todosTokens.slice(0, teto))
  return limparCaudaEFecharPonto1012(recorte)
}
