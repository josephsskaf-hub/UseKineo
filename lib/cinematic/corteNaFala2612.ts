// CORTE-NA-FALA-2612 — a imagem troca na hora em que a voz começa a frase da cena.
//
// No filme de 15 s a voz é gravada antes do vídeo e o tempo de cada palavra fica guardado com ela, mas os cortes eram divididos pela contagem de palavras, sem olhar as pausas:
// em 1 de cada 6 filmes alguma cena entrava mais de 1,5 s fora da frase dela. O motor corta na hora pedida (28 cortes medidos, todos a menos de 0,15 s), então basta pedir a hora certa.
//
// Aqui só a conta, sem rede: acha a palavra em que cada cena começa e devolve segundos inteiros, a soma igual ao clipe, com o piso de sempre. Texto que não bate com a voz = null, e
// quem chamou segue na conta de antes.
export const CORTE_NA_FALA_2612_VERSAO = 'corte_na_fala_2612_v1'
/** 'off' = a divisão pela contagem de palavras, byte a byte. 'public' = todos. */
export const CORTE_NA_FALA_2612: 'off' | 'public' = 'public'
export const corteNaFalaLigado2612 = (modo: 'off' | 'public' = CORTE_NA_FALA_2612): boolean => modo === 'public'

export interface PalavraDaVoz2612 { word: string; start: number; end?: number }

const letras = (t: string) => t.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const SOBRA_MAX = 0.15, ALCANCE = 0.12, COMPARA = 14, BASTA = 4

/** O segundo em que cada fala começa na voz gravada (a primeira é 0), ou null quando o texto e a voz não batem. */
export function iniciosDasFalas2612(falas: readonly string[], palavras: readonly PalavraDaVoz2612[]): number[] | null {
  const textos = falas.map(letras)
  if (!textos.length || textos.some(t => !t)) return null
  // a voz como uma fita só: em que letra cada palavra começa
  let fita = ''
  const marcas: { letra: number; segundo: number }[] = []
  for (const p of palavras) {
    const t = letras(String(p?.word ?? ''))
    if (!t) continue
    if (!Number.isFinite(p.start) || p.start < 0) return null
    marcas.push({ letra: fita.length, segundo: p.start }); fita += t
  }
  const total = textos.reduce((s, t) => s + t.length, 0)
  if (!marcas.length || Math.abs(fita.length - total) > Math.max(8, total * SOBRA_MAX)) return null
  const escala = fita.length / total, alcance = Math.max(10, fita.length * ALCANCE)
  const inicios = [0]
  let antes = 0, anterior = 0
  for (let i = 1; i < textos.length; i++) {
    antes += textos[i - 1].length
    const esperada = antes * escala
    let melhor: { m: { letra: number; segundo: number }; igual: number; longe: number } | null = null
    for (const m of marcas) {
      const longe = Math.abs(m.letra - esperada)
      if (m.letra <= anterior || longe > alcance) continue
      let igual = 0
      while (igual < COMPARA && igual < textos[i].length && fita[m.letra + igual] === textos[i][igual]) igual++
      if (!melhor || igual > melhor.igual || (igual === melhor.igual && longe < melhor.longe)) melhor = { m, igual, longe }
    }
    // palavra que a voz escreveu de outro jeito (número, sigla): vale a mais perto, se estiver mesmo perto
    if (!melhor || (melhor.igual < Math.min(BASTA, textos[i].length) && melhor.longe > Math.max(4, fita.length * 0.05))) return null
    if (melhor.m.segundo <= inicios[i - 1]) return null
    inicios.push(melhor.m.segundo); anterior = melhor.m.letra
  }
  return inicios
}

/** Segundos inteiros de cada cena, com o corte no começo da fala dela. `piso` = o menor plano que o motor aceita aqui. */
export function segundosPelaFala2612(falas: readonly string[], palavras: readonly PalavraDaVoz2612[] | null | undefined, total: number, piso: number): number[] | null {
  if (!palavras?.length || !Number.isInteger(total) || falas.length * piso > total) return null
  const inicios = iniciosDasFalas2612(falas, palavras)
  if (!inicios || inicios[inicios.length - 1] >= total) return null
  const n = falas.length, cortes = [0]
  for (let i = 1; i < n; i++) cortes.push(Math.min(Math.max(Math.round(inicios[i]), cortes[i - 1] + piso), total - piso * (n - i)))
  const segundos = [...cortes, total].slice(1).map((c, i) => c - cortes[i])
  return segundos.every(s => s >= piso) && segundos.reduce((s, x) => s + x, 0) === total ? segundos : null
}
