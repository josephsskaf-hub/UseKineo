// KINEO-CREDITO-VITRINE-2612 — os números de um e-mail que fala com UMA pessoa: o filme que ela já fez, contado no plano que ela levaria se assinasse agora.
//
// O filme pago na conta de hoje passa a custar outro preço em quem assina depois da virada. "Filmes como este por mês" usa esse preço novo e os créditos do
// plano à venda; o que ela gastou continua sendo o que ela gastou. Só o filme Standard muda: os outros motores custam o mesmo nas duas regras.
// PURO: quem lê a regra da conta é lib/credits/regraDaConta2701.ts (regrasDoEmail).
import type { CheckoutTier } from '@/lib/checkoutPricing'
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { creditosDosPlanos, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'

/** `conta` = a regra de quem lê; `compra` = a do plano que ela levaria (a dela mesma, se já assina); `presente` = a do crédito por opinião (lib/filmFeedback.ts). */
export interface RegrasDoEmail { conta: RegraDoCredito; compra: RegraDoCredito; presente: RegraDoCredito }
export interface FilmeFeito { custo: unknown; qualidade?: string | null; segundos?: unknown }
/** `custo` = o preço do mesmo filme no plano à venda (null = não se sabe). */
export interface VendaDoFilme { custo: number | null; creditos: Readonly<Record<CheckoutTier, number>> }

const DURACOES = [15, 30, 35, 45, 60, 90] as const
const preco = (segundos: number, regra: RegraDoCredito): number => creditCostForDuration('cinematic_ai', true, segundos, regra)
const numero = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 1 ? v : null)

/** undefined = a conta de hoje, sem nada para mudar: quem recebe usa os números de sempre. */
export function filmeNaCompra(filme: FilmeFeito, { conta, compra }: Pick<RegrasDoEmail, 'conta' | 'compra'>): VendaDoFilme | undefined {
  if (conta === 'filme' && compra === 'filme') return undefined
  const creditos = creditosDosPlanos(compra), pago = numero(filme.custo)
  // motor sem nome conta como Standard: o preço novo é o maior, e a frase nunca promete mais filmes do que cabem
  if (pago === null || conta === compra || (filme.qualidade && filme.qualidade !== 'cinematic_ai')) return { custo: pago, creditos }
  const exata = DURACOES.find((s) => preco(s, conta) === pago)
  if (exata) return { custo: preco(exata, compra), creditos }
  // preço de outra época ou com extra: o maior entre o da duração mais perto e o mesmo gasto na proporção da regra nova
  const s = numero(filme.segundos) ?? 60, perto = DURACOES.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a))
  return { custo: Math.max(preco(perto, compra), Math.ceil(pago * preco(60, compra) / preco(60, conta))), creditos }
}

/** O menor filme que esta pessoa pode pedir agora: 15 s de Standard, pela regra dela. */
export const menorFilme = (conta: RegraDoCredito): number => preco(15, conta)

/** O que o rodapé do "seu filme está pronto" recebe a mais. Vazio na conta de hoje. */
export function numerosDoRodape(filme: FilmeFeito, regras: Pick<RegrasDoEmail, 'conta' | 'compra'>): { venda?: VendaDoFilme; proximoFilme?: number } {
  const venda = filmeNaCompra(filme, regras)
  return venda ? { venda, proximoFilme: menorFilme(regras.conta) } : {}
}
