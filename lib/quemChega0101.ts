/** Quem entra em cena tem aparência própria, escrita igual do começo ao fim. */
export const QUEM_CHEGA_0101: 'off' | 'internal' | 'public' = 'internal'
export const chegadas0101 = ['person', 'animal', 'robot', 'none'] as const
export type Chegada0101 = typeof chegadas0101[number]

export function quemChega0101(casa: boolean | undefined, modo: typeof QUEM_CHEGA_0101 = QUEM_CHEGA_0101) {
  return modo === 'public' || (modo === 'internal' && casa === true)
}
