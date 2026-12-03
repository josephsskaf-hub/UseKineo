// KINEO-GEMINI-15S-PUBLICO-0212 [dono 02/12 23:22: "eu quero colocar para os clientes o Gemini, não o H3, eu quero fazer essa mudança agora"]
// O roteiro de 15 s que a NOSSA IA escreve para quem entra na porta do filme padrão (lib/cinematic/filme15sSemH30212: pagante, grátis repetido, casa)
// nasce do tamanho que cabe em 15,5 s de fala. Medido em 02/12 (filmes reais da casa): a voz fala ~2,9 palavras por segundo em inglês; o escritor da tela
// mirava 43 palavras ou mais (44, 48, 49 em três tentativas) e o roteiro de 48 palavras caiu na reserva H3 (18,4 s, nota 3,5); 34 palavras passaram pelo
// Gemini (nota 8,5) mas deixaram ~3 s mudos no fim. Alvo: 40 a 44 palavras em inglês.
// Na porta, roteiro confirmado na tela é verbatim e NUNCA é reescrito depois da aprovação ("Use my script as is"): o que o cliente revisa é o que será
// falado. Por isso a faixa entra no ESCRITOR (antes da revisão), não na rota. Texto colado ou editado pelo cliente segue intocado.
// Módulo PURO (sem banco, sem rede). Guardião: scripts/test-gemini-15s-publico-0212.mjs.
import { K4_PASSO_REAL_MAIS_RAPIDO, faixaDoKling4NoEscritor, type FaixaK4DoEscritor } from '@/lib/kling4TrialScript'
import { isSeedance15, SEEDANCE_SHORT_SECONDS, maxWordsForShortFilm, fatorDoRitmoDoIdioma } from '@/lib/durationByEngine'
import { filme15sSemH3Ligado, type ModoFilme15sSemH30212 } from '@/lib/cinematic/filme15sSemH30212'

/** A faixa medida em inglês (02/12): 40 a 44 palavras = ~13,8 a 15,2 s a 2,9 palavras por segundo. */
export const ESCRITOR_15S_PORTA_MIN_EN_0212 = 40
export const ESCRITOR_15S_PORTA_MAX_EN_0212 = 44

/**
 * A faixa do escritor na porta, por língua. Inglês: 40–44 (a medida). Outra língua: a mesma faixa no passo real da voz dela relativo ao inglês
 * (K4_PASSO_REAL_MAIS_RAPIDO, ou o fator do ritmo da língua), nunca abaixo do piso do portão do 15 s (o piso da faixa do filme grátis) nem acima do
 * que a guarda do filme curto aceita.
 */
export function faixaDoEscritorNaPorta0212(language: string | null | undefined): FaixaK4DoEscritor {
  const lang = typeof language === 'string' && language.trim() ? language.trim().toLowerCase() : 'en'
  const passoEn = K4_PASSO_REAL_MAIS_RAPIDO.en
  const passo = K4_PASSO_REAL_MAIS_RAPIDO[lang] ?? passoEn * fatorDoRitmoDoIdioma(lang)
  const escala = lang === 'en' ? 1 : passo / passoEn
  const pisoDoPortao = faixaDoKling4NoEscritor(lang).min
  const teto = Math.min(maxWordsForShortFilm(SEEDANCE_SHORT_SECONDS, lang), Math.max(pisoDoPortao + 1, Math.floor(ESCRITOR_15S_PORTA_MAX_EN_0212 * escala + 1e-9)))
  const piso = Math.min(teto - 1, Math.max(pisoDoPortao, Math.floor(ESCRITOR_15S_PORTA_MIN_EN_0212 * escala + 1e-9)))
  return { min: piso, max: teto, language: lang, voiceWordsPerSecond: null }
}

/**
 * O pedido ao escritor vai à porta do filme padrão de 15 s? Mesmo motor e duração da rota (seedanceShortFilm: 15 s, Seedance/cinematic_ai), com a chave
 * ligada para esta conta ('public' = todos; 'internal' = só a casa exata). Texto colado fica fora (as palavras da pessoa). O candidato ao 1º filme grátis
 * já tem a faixa dele (lib/kling4TrialScript faixaDoKling4ParaOPedido), que vem antes desta no escritor.
 */
export function faixaDaPortaParaOPedido0212(a: { engine: unknown; seconds: number; language: string; colado: boolean; modo: ModoFilme15sSemH30212; casaExata: boolean }): FaixaK4DoEscritor | null {
  if (a.colado || a.seconds !== SEEDANCE_SHORT_SECONDS) return null
  if (!isSeedance15(typeof a.engine === 'string' ? a.engine : null)) return null
  if (!filme15sSemH3Ligado(a.modo, a.casaExata)) return null
  return faixaDoEscritorNaPorta0212(a.language)
}
