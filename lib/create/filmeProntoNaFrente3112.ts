import { contaDaCasaExata } from '@/lib/internalAccounts'

export const FILME_PRONTO_NA_FRENTE_3112: 'off' | 'internal' | 'public' = 'internal'

export function filmeNaFrente(email: string | null | undefined) {
  return FILME_PRONTO_NA_FRENTE_3112 === 'public' ||
    (FILME_PRONTO_NA_FRENTE_3112 === 'internal' && contaDaCasaExata(email))
}
