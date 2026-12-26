// KINEO-LEGENDA-SEM-PISCADA-2512 — nenhum pedaço de legenda fica na tela menos do que o olho lê.
//
// O defeito (filme de teste de 35 s, 25/12/2026): "…paid for with the story…" saiu "PAID" por 0,04 s e depois "FOR WITH THE STORY". O pedaço de quatro palavras terminava em "the"; a regra da palavra-função
// (KINEO-LEGENDA-SEM-QUEBRA-1511) desceu "for with the" e a primeira palavra ficou sozinha. Quem assiste lê a frase sem uma palavra. Outras causas dão no mesmo: duas palavras medidas no mesmo instante, ou a
// última palavra colada no fim do áudio.
//
// O conserto, depois de todas as regras de corte: o pedaço curto se junta ao vizinho da MESMA frase, primeiro o seguinte e depois o anterior, até uma palavra acima do teto e sem passar das linhas da pílula.
// O que não muda nunca: a fala, a ordem, o tempo de cada palavra, e o corte no fim da frase (o "IT IT'S CALLED" de julho). Sem vizinho que sirva, fica como estava. Sem pedaço curto, devolve o MESMO array: o
// filme sai byte a byte como antes.

/** Menos que isto na tela é piscada: uma palavra curta pede perto disso para ser lida. */
export const PISCADA_MINIMA_S_2512 = 0.4

export type PalavraDoPedaco2512 = { word: string; start: number; end: number; sentenceEnd?: boolean; quebraLegenda?: boolean }

export function semPiscada2512<T extends PalavraDoPedaco2512>(pedacos: T[][], a: {
  /** fim da janela da legenda, em segundos: é quando o último pedaço sai da tela */
  fim: number
  /** quanto a tela atrasa cada pedaço depois do primeiro: o último perde isto do tempo dele */
  atraso: number
  maxPalavras: number
  /** cabe na pílula? */
  cabe: (palavras: readonly T[]) => boolean
  /** a mesma palavra para a trava do gaguejo ("the | the"), que tira a primeira de um pedaço de duas ou mais */
  igual: (a: string, b: string) => boolean
  /** silêncio, em segundos, que separa duas frases no corte: por cima dele ninguém junta, senão a palavra aparece antes de ser dita */
  pausa: number
  /** os dois lados juntos se leem como se liam separados? (espaço entre palavras de alfabetos diferentes, e o sentido da leitura) */
  combina: (a: readonly T[], b: readonly T[]) => boolean
}): T[][] {
  const g = pedacos.slice()
  const fechaAFrase = (p: readonly T[]) => { const u = p[p.length - 1]; return u.sentenceEnd === true || u.quebraLegenda === true || /[.!?…؟۔।。！？]["'”’»)\]」』]*$/u.test((u.word ?? '').trim()) }
  const visivel = (i: number) => (g[i + 1]?.[0]?.start ?? a.fim - (i > 0 ? a.atraso : 0)) - g[i][0].start
  const serve = (p: readonly T[]) => p.length <= a.maxPalavras + 1 && a.cabe(p)
  // o vizinho se compara também como ele iria à tela sozinho: a trava do gaguejo tira a repetida do começo dele, e aí o sentido da leitura pode ser outro ("AI | AI عام")
  const emendam = (x: readonly T[], y: readonly T[]) => y[0].start - x[x.length - 1].end < a.pausa && a.combina(x, y) && (y.length < 2 || !a.igual(x[x.length - 1].word, y[0].word) || a.combina(x, y.slice(1)))
  let mudou = false
  for (let i = 0; i < g.length; i++) {
    if (!g[i].length || !(visivel(i) < PISCADA_MINIMA_S_2512)) continue
    const antes = g[i - 1], depois = g[i + 1]
    // palavra sozinha repetida de propósito ("very | very") continua sozinha: com companhia, a trava do gaguejo a tiraria da tela. Vale para a deste pedaço e para a do anterior.
    const repetida = (k: number) => g[k]?.length === 1 && !!g[k - 1]?.length && a.igual(g[k - 1][g[k - 1].length - 1].word, g[k][0].word)
    if (depois?.length && !repetida(i) && !fechaAFrase(g[i]) && emendam(g[i], depois) && serve([...g[i], ...depois])) { g.splice(i, 2, [...g[i], ...depois]); mudou = true; i--; continue }
    if (antes?.length && !repetida(i - 1) && !fechaAFrase(antes) && emendam(antes, g[i]) && serve([...antes, ...g[i]])) { g.splice(i - 1, 2, [...antes, ...g[i]]); mudou = true; i-- }
  }
  return mudou ? g : pedacos
}
