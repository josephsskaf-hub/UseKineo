import { linguaDoRoteiro } from '@/lib/linguaDoRoteiro'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { limiteDoRoteiro } from './roteiroLongo'
import { falaLongaDoGratis } from './falaDoFilmeGratis'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { REGRA_DA_VITRINE } from '@/lib/credits/regraDaVitrine2612'
import { duracoesDoMotor, durationOnSwitch } from './motorOpcional'

/** Preview with the Film editor's limits. The editor checks the actual balance. */
export function scriptTiming(text: string, rule = REGRA_DA_VITRINE) {
  const duration = TRIAL_FREE_FILM_SECONDS
  const language = linguaDoRoteiro({ hint: 'en', explicita: false, texto: text, motor: 'seedance' }).language
  const opcoes = duracoesDoMotor('seedance')
  const custo = (s: number) => creditCostForDuration('cinematic_ai', true, s, rule)
  const limit = limiteDoRoteiro({ script: text, engine: 'seedance', duration, language, opcoes, saldo: null, custo })
  const estimate = limit?.falaSegundos ?? falaLongaDoGratis(text, language)?.segundos
  if (!estimate) return null
  const seconds = durationOnSwitch(Math.max(estimate, limit?.segundos ?? 0), opcoes)
  return { estimate, seconds, credits: custo(seconds), split: limit?.tipo === 'divide' || seconds < estimate }
}
