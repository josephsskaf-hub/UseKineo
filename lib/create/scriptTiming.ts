import { linguaDoRoteiro } from '@/lib/linguaDoRoteiro'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { limiteDoRoteiro } from './roteiroLongo'
import { falaLongaDoGratis } from './falaDoFilmeGratis'
import { creditCostForDuration } from '@/lib/credits/vitrine2701'
import { duracoesDoMotor, durationOnSwitch } from './motorOpcional'

/** Preview with the Film editor's limits. The editor checks the actual balance. */
export function scriptTiming(text: string) {
  const duration = TRIAL_FREE_FILM_SECONDS
  const language = linguaDoRoteiro({ hint: 'en', explicita: false, texto: text, motor: 'seedance' }).language
  const opcoes = duracoesDoMotor('seedance')
  const custo = (s: number) => creditCostForDuration('cinematic_ai', true, s)
  const limit = limiteDoRoteiro({ script: text, engine: 'seedance', duration, language, opcoes, saldo: null, custo })
  if (limit) return { seconds: limit.segundos, credits: limit.creditos, split: limit.tipo === 'divide' }
  const speech = falaLongaDoGratis(text, language)
  if (!speech) return null
  const seconds = durationOnSwitch(speech.segundos, opcoes)
  return { seconds, credits: custo(seconds), split: seconds < speech.segundos }
}
