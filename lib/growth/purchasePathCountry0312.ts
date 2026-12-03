import { paisDaListaConfirmado, paisDoRequest } from '@/lib/freeFilmPolicy'
import { CAMINHO_DA_COMPRA_0312 } from './purchasePath0312'

export function plansCountry(headers: { get(name: string): string | null }, signedIn: boolean, release: string = CAMINHO_DA_COMPRA_0312) {
  if (release !== 'on' || signedIn) return null
  return paisDaListaConfirmado(paisDoRequest(headers))
}
