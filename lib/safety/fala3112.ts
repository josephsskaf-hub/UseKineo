import { falaNaReguaDaTela, reguaDoServidorNaTela, type ContadorMotor } from '@/lib/contadorVoz'
import { recusaPorFalaMaior1112 } from '@/lib/durationFollowsScript'
import { isSeedance15 } from '@/lib/durationByEngine'
import type { NarrationLanguage } from '@/lib/textLanguage'

// Mesma régua de excesso da rota. Uma ideia curta não precisa atingir o piso de um roteiro pronto.
export function cabeFalado3112(p: { script: string; seconds: number; engine?: string | null; language: NarrationLanguage; vertical?: string | null }) {
  const engine = isSeedance15(p.engine) ? 'seedance' : String(p.engine).replace(/^cinematic_/, '') as ContadorMotor
  const regua = reguaDoServidorNaTela({ ...p, engine })
  return !recusaPorFalaMaior1112({
    speechSeconds: falaNaReguaDaTela(p.script, regua), requestedSeconds: p.seconds, duracoes: regua.supported ?? [],
  })
}
