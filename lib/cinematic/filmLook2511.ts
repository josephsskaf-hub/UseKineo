import { deriveStyleAnchor, looksLikeDrawnRequest } from './sceneStyle'
import { formatoDoPedidoInteiro2612 } from './formatoInteiro2612' // KINEO-FORMATO-DO-PEDIDO-INTEIRO-2612 — a tela marca o que o servidor vai fazer

export type FilmLook = 'photoreal' | 'animated3d' | 'anime'
export type FilmLookMode = 'off' | 'internal'
export const FILM_LOOK_2511: FilmLookMode = 'internal'

export function filmLookEnabled(internal: boolean, mode: FilmLookMode = FILM_LOOK_2511): boolean {
  return mode === 'internal' && internal
}

export function suggestedFilmLook(text: string): FilmLook {
  if (deriveStyleAnchor(text).look === 'anime') return 'anime'
  if (looksLikeDrawnRequest(text)) return 'animated3d'
  const inteiro = formatoDoPedidoInteiro2612(text)
  return !inteiro ? 'photoreal' : inteiro === 'anime style' ? 'anime' : 'animated3d'
}
