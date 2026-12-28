// KINEO-FICHA-FIEL-2612 — a chave, num módulo só dela: a folha, o retrato e o plano leem daqui.
export type ModoFichaFiel2612 = 'off' | 'public'
/** 'off' = as fichas, as fotos e os planos de antes, byte a byte. */
export const FICHA_FIEL_2612: ModoFichaFiel2612 = 'public'
/** QUEM-FOI-EMBORA-2812 — a ficha sai do plano que diz que a pessoa não está mais ali. 'off' = a regra de antes, letra por letra. */
export const QUEM_FOI_EMBORA_2812: ModoFichaFiel2612 = 'public'
/** A marca da ficha escrita com as palavras do pedido. */
export const DO_PEDIDO_2612 = 'as the request describes:'
