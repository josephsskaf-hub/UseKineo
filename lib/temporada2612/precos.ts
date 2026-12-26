// TEMPORADA-2612 (T2) — os preços como a tela os mostra. Nascem com a página e se releem com a lista: se a tabela mudar com a página aberta, o preço novo entra sem recarregar nada.
import { precoDaTemporada2612 } from './compra'
import { TAMANHOS } from './regras'

/** O texto é o que a pessoa vê; os centavos voltam com o clique, e o servidor confere se ainda é esse o preço. */
export type Preco = { texto: string; centavos: number }
/** Por número de episódios. Tamanho sem preço não tem botão. */
export type Precos = Partial<Record<number, Preco>>
export const precosDeAgora = (): Precos => Object.fromEntries(TAMANHOS.flatMap(n => { const p = precoDaTemporada2612(n); return p ? [[n, p]] : [] }))
/** O que a tela aceita do servidor. null = a resposta não traz preços, e ficam os que já estavam. */
export function lerPrecos(x: unknown): Precos | null {
  const p = (x as { precos?: unknown } | null)?.precos as Record<string, { texto?: unknown; centavos?: unknown } | undefined> | null | undefined
  if (!p || typeof p !== 'object') return null
  return Object.fromEntries(TAMANHOS.flatMap(n => { const y = p[n]; return typeof y?.texto === 'string' && y.texto && typeof y.centavos === 'number' && Number.isInteger(y.centavos) && y.centavos > 0 ? [[n, { texto: y.texto, centavos: y.centavos }]] : [] }))
}
