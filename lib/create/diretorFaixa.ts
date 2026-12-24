// O tamanho da fala do diretor. Só no servidor: a régua dos filmes em blocos puxa módulos que o navegador não carrega.
// A tela recebe o número pronto junto com as cenas.
import 'server-only'
import { faixaDoRoteiroEmBlocos0912, reguaDoEscritorEmBlocos0912 } from '@/lib/cinematic/reguaMultiBloco0912'
import { maxWordsFor, minWordsFor, writerRateFor } from '@/lib/scriptWriterRate'
import { reguaDoServidorNaTela } from '@/lib/contadorVoz'
import type { NarrationLanguage } from '@/lib/textLanguage'

/** Quantas palavras a voz precisa para encher o filme sem passar do fim. A mesma régua do escritor e do servidor. */
export function faixaDoDiretor(p: { motor: string; segundos: number; language: NarrationLanguage; amostra?: string }): { min: number; max: number } {
  if (p.motor === 'seedance') {
    if (p.segundos <= 15) return { min: minWordsFor(p.segundos, 3.1, 1, p.language), max: maxWordsFor(p.segundos, 3.1, 1, p.language) }
    const pps = reguaDoEscritorEmBlocos0912(p.language)
    const faixa = pps === null ? null : faixaDoRoteiroEmBlocos0912({ segundos: p.segundos, palavrasPorSegundo: pps })
    if (faixa) return { min: faixa.min, max: Math.round(faixa.min * 1.07) }
    const voz = reguaDoServidorNaTela({ engine: 'seedance', script: p.amostra || 'story', language: p.language, seconds: p.segundos }).rate.wordsPerSecond
    return { min: Math.ceil(p.segundos * voz), max: Math.round(p.segundos * voz * 1.08) }
  }
  const { wordsPerSecond } = writerRateFor(p.motor, '', p.language)
  return { min: Math.ceil(p.segundos * wordsPerSecond), max: Math.round(p.segundos * wordsPerSecond * 1.08) }
}
