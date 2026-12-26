// KINEO-FIM-CASA-2612 — as quatro peças do fim do filme (folga, ordem, bloco perdido, fim da voz) nascem valendo só para a conta da casa. Abrir para todos: trocar 'casa' por 'public' na chave
// de cada uma. Módulo puro.
export type ModoDaChave2612 = 'off' | 'casa' | 'public'
/** Vale para esta conta? `casa` = a conta exata da casa (contaDaCasaExata) ou o registro do filme assinado como da casa. */
export const vale2612 = (modo: ModoDaChave2612, casa: boolean | null | undefined): boolean => modo === 'public' || (modo === 'casa' && casa === true)
/** O modo já resolvido, para as funções que só conhecem ligado e desligado. */
export const modoPara2612 = (modo: ModoDaChave2612, casa: boolean | null | undefined): 'off' | 'public' => (vale2612(modo, casa) ? 'public' : 'off')
