// KINEO-HD1080-2412 — imagem em 1080p de verdade no Gemini Omni em blocos (16 a 60 s).
// Schema da fal lido em 24/12/2026 (google/gemini-omni-flash/v1.2, os três endpoints): resolution '360p' | '720p' | '1080p' | '4k'.
// 720p US$ 0,0819/s · 1080p US$ 0,1229/s. Quem pode pedir e quanto paga: lib/create/hd1080Filme2412.ts.
import { OMNI_USD_POR_SEGUNDO_720P } from '@/lib/cinematic/omniMultiBloco0612'

export const OMNI_USD_POR_SEGUNDO_1080P_2412 = 0.1229

/** Troca só o campo resolution de um pedido 720p do Gemini Omni; o resto do objeto e o original ficam intactos. */
export function entradaEm1080_2412<T extends Record<string, unknown>>(entrada: T, model: string, ligado: boolean): T {
  if (!ligado || !model.startsWith('google/gemini-omni-flash/v1.2/') || entrada.resolution !== '720p') return entrada
  return { ...entrada, resolution: '1080p' }
}

/** Custo previsto do filme com os segundos de imagem em 1080p. */
export function custoEm1080_2412(custo720Usd: number, segundos: number, ligado: boolean): number {
  if (!ligado) return custo720Usd
  return Math.round((custo720Usd + segundos * (OMNI_USD_POR_SEGUNDO_1080P_2412 - OMNI_USD_POR_SEGUNDO_720P)) * 10_000) / 10_000
}
