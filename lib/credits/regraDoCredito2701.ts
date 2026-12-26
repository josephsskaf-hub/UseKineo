// KINEO-CREDITO-POR-SEGUNDO-2612 [dono 26/12/2026: opção A, "um crédito, um segundo"] — as duas regras do filme Standard e quem nasce em qual.
//   'filme'   = a conta de hoje: 15 s = 10 créditos, 30 s = 18, 60 s = 35. Starter com 40 por mês.
//   'segundo' = um crédito por segundo: 15, 30, 60. Starter com 60 por mês.
// Nenhum preço em dólar muda e só o Standard muda (Kling 4, clipe, anúncio, avatar e imagem ficam iguais nas duas).
//
// A data só decide em dois momentos: quando a pessoa abre o caixa e quando a conta grátis nasce. O resultado fica gravado (na assinatura, na conta
// e na resposta assinada do pedido), e daí em diante todo mundo LÊ o que foi gravado. Ninguém pergunta a data de novo: é isso que mantém quem já
// assinava na conta de hoje. O preço de um filme vem de creditCostForDuration(..., regra), em lib/credits/engineCost.ts.
import { TIER_CREDITS, type CheckoutPlanTier } from '@/lib/checkoutPricing'

export type RegraDoCredito = 'filme' | 'segundo'

/** Meia-noite de 1º de janeiro de 2027 em Nova York. */
export const VIRADA_DO_CREDITO_2701_MS = Date.parse('2027-01-01T05:00:00Z')
/** A chave: false = ninguém mais nasce em 'segundo'. Não mexe em quem já comprou nela: essa pessoa continua com o que comprou. */
export const CREDITO_POR_SEGUNDO_2701_LIGADO: boolean = true

/** Leitura segura do que está gravado: só o texto exato 'segundo' muda a conta. Vazio, outro texto ou outro tipo = 'filme'. */
export function lerRegraDoCredito(valor: unknown): RegraDoCredito {
  return valor === 'segundo' ? 'segundo' : 'filme'
}

/** A regra de quem abre o caixa ou cria a conta neste instante. Data que não se lê = 'filme'. */
export function regraDeQuemChega(quandoMs: number, ligado: boolean = CREDITO_POR_SEGUNDO_2701_LIGADO): RegraDoCredito {
  return ligado && quandoMs >= VIRADA_DO_CREDITO_2701_MS ? 'segundo' : 'filme'
}

/**
 * Já assina um plano? Todo caixa liga is_pro ao conceder e desliga quando a assinatura acaba. Plano de cortesia (plan sem is_pro) não é assinatura: compra como quem
 * chega, que é como a Stripe abre o caixa dele. Uma régua só, para a tela e para a compra.
 */
export function jaAssina(conta: { is_pro?: unknown }): boolean {
  return conta.is_pro === true
}

/**
 * A regra que vale se esta conta comprar um plano. Quem chega compra pela regra da hora em que o caixa abriu (`aberta`). Quem já assina fica na da conta: a
 * assinatura que ela já tem não pode mudar de conta no meio. A tela mostra esta regra, e Dodo, PayPal e Apple concedem por ela.
 */
export function regraNaCompra(conta: { regra: RegraDoCredito; assina: boolean }, aberta: RegraDoCredito): RegraDoCredito {
  return conta.assina ? conta.regra : aberta
}

/** O carimbo que viaja na metadata e na resposta assinada. Em 'filme' não vai nada: antes da virada tudo sai igual ao de hoje, byte a byte. */
export function carimboDaRegra(regra: RegraDoCredito): { credit_rule?: 'segundo' } {
  return regra === 'segundo' ? { credit_rule: 'segundo' } : {}
}

/** Créditos por mês do plano. Só o Starter muda: com 40 ele não faria um filme de 60 s. */
export const STARTER_CREDITOS_POR_SEGUNDO_2701 = 60
export function creditosDoPlano(tier: CheckoutPlanTier, regra: RegraDoCredito): number {
  return regra === 'segundo' && tier === 'starter' ? STARTER_CREDITOS_POR_SEGUNDO_2701 : TIER_CREDITS[tier]
}
/** A tabela inteira por regra, para as telas. */
export function creditosDosPlanos(regra: RegraDoCredito): Record<keyof typeof TIER_CREDITS, number> {
  return { ...TIER_CREDITS, starter: creditosDoPlano('starter', regra) }
}

/**
 * A cota do mês de uma assinatura da Stripe, pela metadata dela. Em 'segundo' é a do plano. Sem o carimbo vale `contaDeHoje`, a conta que já existia:
 * ela olha o valor pago para guardar a cota de quem assinou em preços antigos.
 */
export function cotaDaAssinatura(tier: CheckoutPlanTier, metadata: { [chave: string]: unknown } | null | undefined, contaDeHoje: number): number {
  const regra = lerRegraDoCredito(metadata?.credit_rule)
  return regra === 'segundo' ? creditosDoPlano(tier, regra) : contaDeHoje
}
