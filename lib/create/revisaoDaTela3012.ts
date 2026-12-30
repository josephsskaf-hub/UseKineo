import { reguaDoServidorNaTela, type ContadorMotor } from '@/lib/contadorVoz'
import type { NarrationLanguage } from '@/lib/textLanguage'
import { guardaDaFala3012 } from './guardaDaFala3012'
import { falaColada3012 } from './palavrasDaPessoa3012'

export const esperaRoteiro = 75_000
export const esperaCinematico = 90_000

// Só o roteiro próprio que traz a faixa inteira pode confirmar o tamanho.
export function temFaixaDoEscritor(r: {
  alreadyStructured?: unknown; narracaoPronta?: unknown; targetSeconds?: unknown; minWords?: unknown; maxWords?: unknown
}, s: number) {
  return r.alreadyStructured === false && !r.narracaoPronta && s > 15 && r.targetSeconds === s &&
    typeof r.minWords === 'number' && Number.isInteger(r.minWords) && r.minWords > 0 &&
    typeof r.maxWords === 'number' && Number.isInteger(r.maxWords) && r.maxWords >= r.minWords
}

export function medirNaTela(script: string, segundos: number, engine: ContadorMotor, language: NarrationLanguage,
  curtas: boolean, aspecto: string, opcoes: readonly number[]) {
  const { rate, persona } = reguaDoServidorNaTela({ engine, script, language, seconds: segundos, curtas })
  return guardaDaFala3012({ fala: falaColada3012(script), segundos, rate, opcoes, persona: persona?.defaultSpeed,
    blocos: engine === 'seedance' && aspecto === '9:16' })
}

export function decisaoDaTela<T extends number>(duration: number, opcoes: readonly T[], medir: (s: number) => ReturnType<typeof medirNaTela>) {
  const medida = medir(duration)
  const curta = medida.motivo === 'curto' ? opcoes.filter(s => s > 15 && s < duration)
    .sort((a,b) => b-a).find(s => !medir(s).motivo) : undefined
  const acao = medida.motivo === 'longo' ? 'alongar_ou_dividir' : medida.motivo === 'curto' ? 'completar' : 'confirmar'
  return { medida, curta, acao }
}
