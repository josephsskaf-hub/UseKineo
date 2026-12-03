import { paisDaListaConfirmado, paisDoRequest } from '@/lib/freeFilmPolicy'
import { CAMINHO_DA_COMPRA_0312 } from './purchasePath0312'

/** A missing session is expected for a visitor. A failed lookup does not identify a visitor. */
export function confirmedVisitor(user: unknown, error?: { name?: string } | null) {
  return !user && (!error || error.name === 'AuthSessionMissingError')
}

export function plansCountry(headers: { get(name: string): string | null }, signedIn: boolean, release: string = CAMINHO_DA_COMPRA_0312) {
  if (release !== 'on' || signedIn) return null
  return paisDaListaConfirmado(paisDoRequest(headers))
}
