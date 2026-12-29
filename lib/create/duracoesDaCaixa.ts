import { supportedDurationsFor } from '@/lib/durationByEngine'
import { STANDARD_DURATIONS } from '@/lib/standardDurations'

/** O motor que a tela manda quando a pessoa não escolhe nada (sem nome na tela). */
export const MOTOR_PADRAO = 'seedance'
export const ROTULO_PADRAO = 'Standard'
/** As durações que o Studio simples aceita (components/studio/StudioSimples.tsx DURACOES). */
export const DURACOES_DA_CAIXA = STANDARD_DURATIONS

/** As durações do passo Details para o motor: as da caixa que a tabela do servidor aceita (lib/durationByEngine); o Kling 4.0 pago só
 *  nas que ele cobra (15/30/60 — as mesmas que o Studio antigo força quando kling4Availability.paidLive). */
export function duracoesDoMotor(motor: string, kling4Live = false): readonly number[] {
  if (motor === MOTOR_PADRAO) return DURACOES_DA_CAIXA
  const aceitas = supportedDurationsFor(motor)
  if (motor === 'hollywood' && kling4Live) return [15, 30, 60].filter(d => aceitas.includes(d))
  return DURACOES_DA_CAIXA.filter(d => d !== 30 && d !== 45 && aceitas.includes(d))
}

