/** 'founder' = our own accounts only, to read real texts first. 'public' = every customer. 'off' = the card as it was. */
export type Liberacao = 'off' | 'founder' | 'public'
export const CONTINUACAO_RELEASE_2412 = 'founder' as Liberacao
export const continuacaoVisivel = (r: Liberacao, casa: boolean): boolean => r === 'public' || (r === 'founder' && casa)
/** The card only asks for the scenes once every customer can have them. */
export const CONTINUACAO_NA_TELA_2412 = (CONTINUACAO_RELEASE_2412 as Liberacao) === 'public'
