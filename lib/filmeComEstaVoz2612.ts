// KINEO-FIM-DA-VOZ-2612 — quanto duraria o filme com esta tomada da voz? Quem responde é a montagem de verdade (buildCreatomateSource), sem enviar nada: a duração muda com o tamanho da voz e com o
// instante em que cada bloco começa a ser falado, e uma tomada um pouco mais longa pode dar um filme mais curto. Serve para não trocar uma voz que monta por outra que a rota recusaria por curta.
import { buildCreatomateSource, type ComposeInputs, type WhisperWord } from '@/lib/compose'
import { shortStandardCut } from '@/lib/cinematic/deliveryReview'

/** A grafia da legenda, posta depois, pode mover um pouco a entrada do último bloco. */
export const MARGEM_DO_FILME_2612 = 0.3
export type FilmeDaVoz2612 = Pick<ComposeInputs, 'clipUrls' | 'clipSeconds' | 'clipSpeech' | 'voiceoverScript' | 'duration' | 'aspect' | 'quality' | 'fimDaCasa2612' | 'omniMultiBloco' | 'kling4TrialEngine' | 'kling4TrialClipSeconds' | 'seedanceShortFilm'>

/** true = com esta tomada o filme ficaria abaixo do mínimo assinado, e a rota o recusaria. Só o pedido que tem mínimo assinado é medido. */
export function filmeFicariaCurto2612(claim: Record<string, unknown> | null | undefined, filme: FilmeDaVoz2612, tomada: { segundos: number; palavras: readonly WhisperWord[] }): boolean {
  if (claim?.standard_timing_v1 !== true) return false
  const montado = buildCreatomateSource({ ...filme, voiceoverUrl: 'https://www.usekineo.com/voz.mp3', sceneCaptions: [], realAudioDuration: tomada.segundos, whisperWords: [...tomada.palavras], musicUrl: null, watermark: false })
  return shortStandardCut(claim, Number(montado.duration) - MARGEM_DO_FILME_2612)
}
