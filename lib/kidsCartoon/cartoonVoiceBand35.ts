import { KIDS_NARRATION_VERTICAL } from './kidsCartoon'
import { selectPersonaForScript } from '@/lib/narration/niche-mapping'
import { generoDoNarradorPedido } from '@/lib/narration/generoDoNarrador0112'
import { minCoverageFor } from '@/lib/narrationFit'
import { speechRateFor } from '@/lib/speechRate'
import { CAPACIDADE_NATURAL_DA_VOZ_1112, RECUSA_FALA_MAIOR_FATOR_1112 } from '@/lib/durationFollowsScript'

// The 35s or 60s Cartoon goes to cinematic as verbatim, with its own narration vertical.
export function cartoonVoiceBand35(text: string, language: string, seconds: 35 | 60 = 35) {
  const persona = selectPersonaForScript(text, KIDS_NARRATION_VERTICAL, 'cinematic',
    language as Parameters<typeof selectPersonaForScript>[3], generoDoNarradorPedido(text))
  const rate = speechRateFor({ family: 'classic', language, voice: persona.voice, personaSpeed: persona.defaultSpeed })
  const words = seconds * rate.wordsPerSecond
  return {
    min: Math.ceil(words * minCoverageFor(seconds)),
    max: Math.floor(words * CAPACIDADE_NATURAL_DA_VOZ_1112),
    aceita: Math.floor(words * RECUSA_FALA_MAIOR_FATOR_1112),
  }
}
