// CORTE-NA-FALA-2612 — a imagem troca na hora em que a voz começa a frase da cena.
//
// No filme de 15 s a voz é gravada antes do vídeo e o tempo de cada palavra fica guardado com ela, mas os cortes eram divididos pela contagem de palavras, sem olhar as pausas:
// em 1 de cada 5 filmes alguma cena trocava mais de 1 s fora da frase dela. O motor corta na hora pedida (28 cortes medidos, todos a menos de 0,15 s), então basta pedir a hora certa.
//
// Aqui só a conta, sem rede: acha a palavra em que cada cena começa e devolve segundos inteiros, a soma igual ao clipe, com o piso de sempre. Entre todas as divisões possíveis vale a
// de menor erro, então nunca fica pior que a de antes. Texto que não bate com a voz = null, e quem chamou segue na conta de antes.
export const CORTE_NA_FALA_2612_VERSAO = 'corte_na_fala_2612_v2'
/** 'off' = a divisão pela contagem de palavras, byte a byte. 'public' = todos. */
export const CORTE_NA_FALA_2612: 'off' | 'public' = 'public'
export const corteNaFalaLigado2612 = (modo: 'off' | 'public' = CORTE_NA_FALA_2612): boolean => modo === 'public'

export interface PalavraDaVoz2612 { word: string; start: number; end?: number }

const letras = (t: string) => t.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const SOBRA_MAX = 0.15, ALCANCE = 0.12, COMPARA = 14, BASTA = 6, BASTA_SEM_ESPACO = 3, PULA = 3

const iguais = (a: string, b: string) => { let n = 0; while (n < COMPARA && n < a.length && n < b.length && a[n] === b[n]) n++; return n }

/** O segundo em que cada fala começa na voz gravada (a primeira é 0), ou null quando o texto e a voz não batem. */
export function iniciosDasFalas2612(falas: readonly string[], palavras: readonly PalavraDaVoz2612[]): number[] | null {
  const textos = falas.map(f => { const w = f.split(/\s+/u).map(letras).filter(Boolean); return { inteiro: w.join(''), sem: Array.from({ length: PULA + 1 }, (_, k) => w.slice(k).join('')) } })
  if (!textos.length || textos.some(t => !t.inteiro)) return null
  // a voz como uma fita só: em que letra cada palavra começa
  let fita = ''
  const marcas: { texto: string; letra: number; segundo: number }[] = []
  for (const p of palavras) {
    const t = letras(String(p?.word ?? ''))
    if (!t) continue
    if (!Number.isFinite(p.start) || p.start < 0) return null
    marcas.push({ texto: t, letra: fita.length, segundo: p.start }); fita += t
  }
  const total = textos.reduce((s, t) => s + t.inteiro.length, 0)
  if (!marcas.length || Math.abs(fita.length - total) > Math.max(8, total * SOBRA_MAX)) return null
  const escala = fita.length / total, alcance = Math.max(10, fita.length * ALCANCE)
  const inicios = [0]
  let antes = 0, anterior = 0
  for (let i = 1; i < textos.length; i++) {
    antes += textos[i - 1].inteiro.length
    const esperada = antes * escala, { inteiro, sem } = textos[i], minimo = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(inteiro) ? BASTA_SEM_ESPACO : BASTA, basta = Math.min(minimo, inteiro.length)
    let melhor: { segundo: number; letra: number; pontos: number; longe: number } | null = null
    marcas.forEach((m, j) => {
      const longe = Math.abs(m.letra - esperada)
      if (m.letra <= anterior || longe > alcance) return
      // a primeira palavra igual, ou as seguintes iguais quando a voz escreve o começo de outro jeito ("Two" e "2", "Twenty five" e "25") ou perde uma palavra
      let pontos = 0
      for (let a = 0; a <= PULA; a++) for (let b = 0; b <= PULA; b++) {
        const onde = marcas[j + b]; if (!onde || (a > 0 && !sem[a]) || (b > 0 && textos[i - 1].inteiro.endsWith(m.texto))) continue // a última palavra da fala anterior não é um começo escrito de outro jeito
        const n = iguais(sem[a], fita.slice(onde.letra))
        if (n >= (a + b === 0 ? basta : minimo)) pontos = Math.max(pontos, n - 2 * Math.max(a, b) - 3 * Math.abs(a - b))
      }
      if (pontos > 0 && (!melhor || pontos > melhor.pontos || (pontos === melhor.pontos && longe < melhor.longe))) melhor = { segundo: m.segundo, letra: m.letra, pontos, longe }
    })
    const achou = melhor as { segundo: number; letra: number } | null
    if (!achou || achou.segundo <= inicios[i - 1]) return null
    inicios.push(achou.segundo); anterior = achou.letra
  }
  return inicios
}

/** Os cortes inteiros de menor erro para esses inícios: primeiro o pior corte, depois a soma. `piso` = o menor plano que o motor aceita aqui. */
export function cortesDeMenorErro2612(inicios: readonly number[], total: number, piso: number): number[] | null {
  const n = inicios.length
  let melhor: { cortes: number[]; pior: number; soma: number } | null = null
  const anda = (cortes: number[], pior: number, soma: number) => {
    if (melhor && pior > melhor.pior) return
    const i = cortes.length
    if (i === n) { if (!melhor || pior < melhor.pior || soma < melhor.soma) melhor = { cortes, pior, soma }; return }
    for (let c = cortes[i - 1] + piso; c <= total - piso * (n - i); c++) { const erro = Math.round(Math.abs(c - inicios[i]) * 1000) / 1000; anda([...cortes, c], Math.max(pior, erro), soma + erro) }
  }
  anda([0], 0, 0)
  return (melhor as { cortes: number[] } | null)?.cortes ?? null
}

/** Segundos inteiros de cada cena, com o corte no começo da fala dela. */
export function segundosPelaFala2612(falas: readonly string[], palavras: readonly PalavraDaVoz2612[] | null | undefined, total: number, piso: number): number[] | null {
  if (!palavras?.length || !Number.isInteger(total) || falas.length * piso > total) return null
  const inicios = iniciosDasFalas2612(falas, palavras)
  if (!inicios || inicios[inicios.length - 1] >= total) return null
  const cortes = cortesDeMenorErro2612(inicios, total, piso)
  return cortes ? [...cortes, total].slice(1).map((c, i) => c - cortes[i]) : null
}
