import { deriveStyleAnchor, lineArtBrief15, type StyleLook } from './sceneStyle'
import { textoDoLook } from './textoDoLook2712'
import { decidirRomanceAdulto } from './romanceGuard'
import { parseUserScript } from '../scriptParser'

export type FilmLook = 'photoreal' | 'animated3d' | 'anime'
export type FilmLookMode = 'off' | 'internal'
export const FILM_LOOK_2511: FilmLookMode = 'internal'

export function filmLookEnabled(internal: boolean, mode: FilmLookMode = FILM_LOOK_2511): boolean {
  return mode === 'internal' && internal
}

export interface ModoDoPedido2712 { /** "Use my script as is": o texto já é o roteiro */ comoEsta?: boolean; /** 15 s no Standard, narrado: o traço 2D pedido no fim do texto */ traco15?: boolean; casalAberto0101?: boolean }
/** ESTILO-MOSTRADO-2712 — o estilo que o servidor vai dar a este pedido, pela mesma função dele (a rota: deriveStyleAnchor(textoDoLook(roteiro, ideia, pedido inteiro)), e o traço 2D dos 15 s).
 *  Com a ideia na caixa o roteiro ainda não existe, e quem decide é só ela: "an animated fox" solto não é pedido de desenho no servidor, e aqui também não. */
export function estiloDoServidor2712(text: string, modo: ModoDoPedido2712 = {}): StyleLook {
  const roteiro = modo.comoEsta === true || parseUserScript(text).hasMarkers
  if (modo.traco15 && lineArtBrief15(text, text, true)) return 'illustration'
  return deriveStyleAnchor(roteiro ? textoDoLook(text, undefined) : textoDoLook('', text, text)).look
}
/** Os cartões da tela. Preto e branco é filmagem; ilustração é desenho. */
const CARTAO_2712: Record<StyleLook, FilmLook> = { photoreal: 'photoreal', noir: 'photoreal', animated3d: 'animated3d', illustration: 'animated3d', anime: 'anime' }
/** `pede`: o que o texto pede. `vai`: o padrão do servidor antes da leitura de estilo ou da escolha explícita. */
export function leituraDoEstilo2712(text: string, modo: ModoDoPedido2712 = {}): { pede: FilmLook; vai: FilmLook } {
  const pede = CARTAO_2712[estiloDoServidor2712(text, modo)]
  return { pede, vai: pede !== 'photoreal' && !(modo.casalAberto0101 && pede === 'animated3d') && decidirRomanceAdulto(text).ativo ? 'photoreal' : pede }
}
export function suggestedFilmLook(text: string, modo: ModoDoPedido2712 = {}): FilmLook {
  return leituraDoEstilo2712(text, modo).vai
}
