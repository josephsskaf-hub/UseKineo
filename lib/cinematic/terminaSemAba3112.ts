import { contaDaCasaExata } from '@/lib/internalAccounts'

export type Modo3112 = 'off' | 'internal' | 'public'
export const TERMINA_SEM_A_ABA_3112: Modo3112 = 'internal'

export function habilitado3112(email?: string | null, modo: Modo3112 = TERMINA_SEM_A_ABA_3112) {
  return modo === 'public' || (modo === 'internal' && contaDaCasaExata(email))
}
