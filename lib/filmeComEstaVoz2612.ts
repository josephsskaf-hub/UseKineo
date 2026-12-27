// KINEO-FIM-DA-VOZ-2612 — quanto duraria o filme com esta tomada da voz? Quem responde é a montagem de verdade (buildCreatomateSource), sem enviar nada: a duração muda com o tamanho da voz e com o
// instante em que cada bloco começa a ser falado, e uma tomada um pouco mais longa pode dar um filme mais curto. Serve para não trocar uma voz que monta por outra que a rota recusaria por curta.
import { buildCreatomateSource, type ComposeInputs, type WhisperWord } from '@/lib/compose'
import { alinharGrafiaDoRoteiro, marcarFimDeFraseDoRoteiro, roteiroInteiroNaLegenda } from '@/lib/captionScriptSpelling'
import { shortStandardCut } from '@/lib/cinematic/deliveryReview'
import { legendaNaEscritaDoRoteiro } from '@/lib/escritaDaLegenda'
import { restaurarNumerosNaLegenda } from '@/lib/falaNumeros'
import { repartirFim2612 } from '@/lib/fimDaVoz2612'
import type { NarrationLanguage } from '@/lib/textLanguage'

/** Arredondamentos entre este ensaio e a montagem. */
export const MARGEM_DO_FILME_2612 = 0.3
export type FilmeDaVoz2612 = Pick<ComposeInputs, 'clipUrls' | 'clipSeconds' | 'clipSpeech' | 'voiceoverScript' | 'duration' | 'aspect' | 'quality' | 'fimDaCasa2612' | 'omniMultiBloco' | 'kling4TrialEngine' | 'kling4TrialClipSeconds' | 'seedanceShortFilm'>

/** As palavras que a montagem recebe: o que a transcrição ouviu, no texto do roteiro. É a preparação do /api/compose, na mesma ordem (o guardião roda as duas e compara): "vinte e cinco por cento" volta a
 *  ser "25%", e a conta de qual palavra abre o segundo bloco muda com isso. */
export function palavrasDaMontagem2612(palavras: readonly WhisperWord[], segundos: number, roteiro: string, lingua: NarrationLanguage): WhisperWord[] | undefined {
  const lidas = restaurarNumerosNaLegenda(repartirFim2612(roteiro, palavras, segundos, 'public').palavras as WhisperWord[], roteiro, lingua)
  if (!lidas) return undefined
  const grafia = alinharGrafiaDoRoteiro(lidas, roteiro), inteiro = roteiroInteiroNaLegenda(grafia.words, roteiro)
  return legendaNaEscritaDoRoteiro(marcarFimDeFraseDoRoteiro(inteiro.aplicada ? inteiro.words : grafia.words, roteiro), roteiro) as WhisperWord[] | undefined
}

/** true = com esta tomada o filme ficaria abaixo do mínimo assinado, e a rota o recusaria. Só o pedido que tem mínimo assinado é medido. */
export function filmeFicariaCurto2612(claim: Record<string, unknown> | null | undefined, filme: FilmeDaVoz2612, tomada: { segundos: number; palavras: readonly WhisperWord[] }, lingua: NarrationLanguage): boolean {
  if (claim?.standard_timing_v1 !== true) return false
  const curto = (palavras: WhisperWord[] | undefined) => shortStandardCut(claim, Number(buildCreatomateSource({ ...filme, voiceoverUrl: 'https://www.usekineo.com/voz.mp3', sceneCaptions: [], realAudioDuration: tomada.segundos, whisperWords: palavras, musicUrl: null, watermark: false }).duration) - MARGEM_DO_FILME_2612)
  // e também sem palavras: quando a legenda não se confirma, a montagem é refeita só pelo texto do roteiro. A tomada nova só entra se o filme couber nas duas
  return curto(palavrasDaMontagem2612(tomada.palavras, tomada.segundos, filme.voiceoverScript ?? '', lingua)) || curto(undefined)
}
