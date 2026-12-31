export const OMNI_BLOCO_MIN_SEGUNDOS = 3
export const OMNI_BLOCO_MAX_SEGUNDOS = 15
export const OMNI_MULTIBLOCO_MIN_TOTAL = 16
export const OMNI_MULTIBLOCO_MAX_TOTAL = 60

/**
 * Divide `segundosAlvo` (16..60 s) no menor número de blocos de 3..15 s possível, com durações equilibradas:
 *   · 16..30 s → 2 blocos (ex.: 17 → [9, 8], 18 → [9, 9], 19 → [10, 9], 30 → [15, 15])
 *   · 31..45 s → 3 blocos (ex.: 35 → [12, 12, 11], 45 → [15, 15, 15])
 *   · 46..60 s → 4 blocos (ex.: 54 → [14, 14, 13, 13], 60 → [15, 15, 15, 15])
 * Fora de 16..60 s ou inválido → null.
 */
export function duracoesDosBlocosOmni0612(segundosAlvo: number): number[] | null {
  if (typeof segundosAlvo !== 'number' || !Number.isFinite(segundosAlvo)) return null
  const total = Math.ceil(segundosAlvo - 1e-9)
  if (total < OMNI_MULTIBLOCO_MIN_TOTAL || total > OMNI_MULTIBLOCO_MAX_TOTAL) return null
  const blocos = Math.ceil(total / OMNI_BLOCO_MAX_SEGUNDOS)
  const base = Math.floor(total / blocos)
  const resto = total % blocos
  const out = Array.from({ length: blocos }, (_, i) => base + (i < resto ? 1 : 0))
  if (out.some((d) => d < OMNI_BLOCO_MIN_SEGUNDOS || d > OMNI_BLOCO_MAX_SEGUNDOS)) return null
  return out
}
