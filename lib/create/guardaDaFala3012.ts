import { narrationFitAt, type SpeechRate } from '@/lib/speechRate'
import { minCoverageFor } from '@/lib/narrationFit'
import { narrationWordCount } from '@/lib/textLanguage'
import { recusaPorFalaMaior1112 } from '@/lib/durationFollowsScript'
import { maxPalavrasDoMultiBloco0912, reguaDoMultiBloco0912 } from '@/lib/cinematic/reguaMultiBloco0912'

export type Medida3012 = {
  fala: string
  segundos: number
  rate: SpeechRate
  opcoes: readonly number[]
  blocos?: boolean
  persona?: number | null
}

// Both the speech floor before debit and the image ceiling after debit matter.
// Test the actual rate of each proposed speed. Never change the selected duration.
export function guardaDaFala3012(p: Medida3012, recuperar = false) {
  const { fala, segundos, rate, opcoes } = p
  const palavras = narrationWordCount(fala)
  const tokens = fala.trim().split(/\s+/).filter(Boolean).length
  function medir(ritmo: SpeechRate) {
    const fit = narrationFitAt(fala, segundos, ritmo)
    const piso = Math.ceil(segundos * minCoverageFor(segundos) * ritmo.wordsPerSecond)
    const longa = recusaPorFalaMaior1112({ speechSeconds: fit.speech, requestedSeconds: segundos, duracoes: opcoes })
    const pps = p.blocos ? reguaDoMultiBloco0912({ ehMultiBloco: true, family: ritmo.family,
      language: ritmo.language, speed: ritmo.speed, personaSpeed: p.persona }) : null
    const teto = pps && maxPalavrasDoMultiBloco0912({ segundos, palavrasPorSegundo: pps })
    const motivo = longa || (teto != null && tokens > teto) ? 'longo' as const : fit.ok ? null : 'curto' as const
    return { motivo, fit, piso, palavras, segundos, ritmo, teto, longa }
  }
  const base = medir(rate)
  if (!base.motivo || segundos <= 15 || rate.speed !== 1 || rate.family !== 'classic') return base
  // Resolve a small mismatch with the measured image without waiting for
  // another confirmation. Only try a slower voice on a confirmed request.
  if (!recuperar && (base.longa || base.motivo === 'curto')) return base
  for (let i = 1; i <= 12; i++) {
    const speed = (100 + (base.motivo === 'curto' ? -i : i)) / 100
    const teste = medir({ ...rate, speed, wordsPerSecond: Math.round(rate.wordsPerSecond * speed * 100) / 100 })
    if (!teste.motivo) return teste
  }
  return base
}

export function alarme3012(motivo: 'curto' | 'longo' | 'expansao' | 'preco', colado: boolean,
  m: Pick<ReturnType<typeof guardaDaFala3012>, 'palavras' | 'piso' | 'segundos'>, escondida: boolean) {
  return { motivo, colado, palavras: m.palavras, piso: m.piso, segundos: m.segundos, aba_escondida: escondida }
}
