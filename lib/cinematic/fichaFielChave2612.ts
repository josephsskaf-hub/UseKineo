// KINEO-FICHA-FIEL-2612 — a chave, num módulo só dela: a folha, o retrato e o plano leem daqui.
export type ModoFichaFiel2612 = 'off' | 'public'
/** 'off' = as fichas, as fotos e os planos de antes, byte a byte. */
export const FICHA_FIEL_2612: ModoFichaFiel2612 = 'public'
/** A marca da ficha escrita com as palavras do pedido. */
export const DO_PEDIDO_2612 = 'as the request describes:'
