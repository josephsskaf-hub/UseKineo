export type ModoPorta = 'off' | 'casa' | 'all'
export const PORTA_DO_FILME_2912 = 'casa' as ModoPorta

/** Server only. Pass the authenticated account's exact house membership. */
export function portaDoFilmeAtiva(casa: boolean, modo: ModoPorta = PORTA_DO_FILME_2912): boolean {
  return modo === 'all' || (modo === 'casa' && casa)
}
