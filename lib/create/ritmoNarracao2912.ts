import { narrationWordCount } from '@/lib/textLanguage'
import { CAPACIDADE_NATURAL_DA_VOZ_1112 } from '@/lib/durationFollowsScript'

export type ModoNarracao = 'off' | 'internal' | 'public'
export const NARRACAO_PRONTA_2812: ModoNarracao = 'internal'
export function narracaoAtiva2912(casa: boolean, modo: ModoNarracao = NARRACAO_PRONTA_2812) {
  return modo === 'public' || (modo === 'internal' && casa)
}

// Standard em inglês, sem pistas nem cartão. As amostras de 27/12 contam também os espaços.
export function vozIngles2912(fala: string) {
  // Os marcadores de imagem unem parágrafos com um espaço. Meça como a voz os recebe.
  fala = fala.replace(/\s+/gu, ' ').trim()
  return Math.max(narrationWordCount(fala, 'en') / 2.85, fala.length / 17)
}

// Só sobre a gravação medida. Fora da tolerância, continua a proteção normal da última frase.
export function acelerarPronta2912(voz: number, s: number) {
  if (s <= 15 || voz <= s || voz > s * CAPACIDADE_NATURAL_DA_VOZ_1112) return null
  return { precisa: true, fator: Math.ceil(1000 * voz / s - 1e-6) / 1000, acimaDoNatural: false, cobreTudo: true }
}

export function ritmo2912(tempo: number, s: number) {
  if (tempo > s * CAPACIDADE_NATURAL_DA_VOZ_1112) return null
  if (tempo > s) return { ordem: 3, speed: 1, ajuste: tempo / s - 1 } // aceleração pela montagem
  for (let passo = 100; passo >= 88; passo--) {
    const speed = passo / 100
    if (tempo / speed >= s * 0.945) return { ordem: passo === 100 ? 1 : 2, speed, ajuste: 1 - speed }
  }
  return tempo / 0.88 >= s - 6 ? { ordem: 4, speed: 0.88, ajuste: 0.12 } : null
}
