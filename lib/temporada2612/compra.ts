// TEMPORADA-2612 (T3) — a compra da temporada como a tela a conhece: uma vez só, com o preço da tabela única. Sem banco e sem Stripe: este arquivo vai para o navegador.
import { SEASON_PRICES_USD_MINOR } from '@/lib/checkoutPricing'

/** Vai em metadata.pack. O aviso da Stripe reconhece a compra por aqui, nunca pelo valor: US$ 49 também é o preço de outro pacote. */
export const PACOTE_DA_TEMPORADA = 'season_2612'
export const TELA_DA_TEMPORADA = '/create/series'
export type MotivoDaCompra = 'sign_in' | 'closed' | 'season' | 'voice' | 'photo' | 'face' | 'not_allowed' | 'famous' | 'story_sold' | 'story_held' | 'story_changed' | 'price_changed' | 'story_unavailable' | 'payment' | 'database'

/** O preço em dólar para a tela. null = esse tamanho não está à venda. */
export function precoDaTemporada2612(episodios: number): { centavos: number; texto: string } | null {
  const c = Object.prototype.hasOwnProperty.call(SEASON_PRICES_USD_MINOR, episodios) ? SEASON_PRICES_USD_MINOR[episodios as keyof typeof SEASON_PRICES_USD_MINOR] : null
  return c === null ? null : { centavos: c, texto: '$' + (c % 100 ? (c / 100).toFixed(2) : String(c / 100)) }
}
/** Para onde o navegador vai depois de o carrinho estar guardado. O endereço leva também o que ela viu, preço e versão da história: se outra aba mudar a compra depois, este link
 *  não leva ao conteúdo novo sem ela ver. */
export const paginaDoPagamento = (carrinho: string, visto: number, versao: string | null): string => `/api/stripe/checkout?pack=${PACOTE_DA_TEMPORADA}&cart=${carrinho}&visto=${visto}${versao ? `&versao=${versao}` : ''}`

type Sessao = { mode?: string | null; metadata?: Record<string, string> | null }
export const ehCompraDaTemporada = (s: Sessao | null | undefined): boolean => s?.mode === 'payment' && s.metadata?.pack === PACOTE_DA_TEMPORADA
export const ehNumero = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
