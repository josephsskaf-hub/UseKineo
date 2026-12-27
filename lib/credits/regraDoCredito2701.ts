// KINEO-CREDITO-POR-SEGUNDO-2612 [dono 26/12/2026: opção A, "um crédito, um segundo"] — as duas regras do filme Standard e quem nasce em qual.
//   'filme'   = a conta de hoje: 15 s = 10 créditos, 30 s = 18, 60 s = 35. Starter com 40 por mês.
//   'segundo' = um crédito por segundo: 15, 30, 60. Starter com 60 por mês.
// Nenhum preço em dólar muda e só o Standard muda (Kling 4, clipe, anúncio, avatar e imagem ficam iguais nas duas).
//
// A data só decide em dois momentos: quando a pessoa abre o caixa e quando a conta grátis nasce. O resultado fica gravado (na assinatura, na conta
// e na resposta assinada do pedido), e daí em diante todo mundo LÊ o que foi gravado. Ninguém pergunta a data de novo: é isso que mantém quem já
// assinava na conta de hoje. O preço de um filme vem de creditCostForDuration(..., regra), em lib/credits/engineCost.ts.
//
// A virada é uma PUBLICAÇÃO: 'segundo' pede a data e uma versão do site montada depois dela. Páginas prontas, llms.txt, fatos, conector e caixa trocam juntos,
// quando a versão nova entra no ar. Enquanto a versão de antes estiver no ar, nada muda em lugar nenhum.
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

/** Esta versão do site foi montada antes da virada? A hora vem de next.config.js, gravada no código. Sem ela (teste, script solto) vale só o instante. */
function montadaAntesDaVirada(): boolean {
  const montadaEm = process.env.KINEO_MONTADA_EM_MS ?? ''
  return /^\d{13}$/.test(montadaEm) && Number(montadaEm) < VIRADA_DO_CREDITO_2701_MS
}

/** A regra de quem abre o caixa ou cria a conta neste instante. Data que não se lê = 'filme'. */
export function regraDeQuemChega(quandoMs: number, ligado: boolean = CREDITO_POR_SEGUNDO_2701_LIGADO): RegraDoCredito {
  return ligado && quandoMs >= VIRADA_DO_CREDITO_2701_MS && !montadaAntesDaVirada() ? 'segundo' : 'filme'
}

/** Por quanto tempo, a partir da virada, uma aba aberta antes dela ainda compra pela conta que mostrou. */
export const ABA_ANTIGA_VALE_MS = 48 * 60 * 60 * 1000
/**
 * A regra com que um caixa de plano abre (Stripe, Dodo, PayPal). `marca` = o `cr` do endereço, a conta que a página mostrou: o envio dos botões
 * (lib/growth/checkoutSubmit1012.ts) sempre o põe, 'segundo' ou 'filme'. Na versão de antes da virada a marca não muda nada. Na de depois, 'segundo' vale sempre e
 * 'filme' vale por 48 horas, para a aba aberta antes. Sem marca, com outra, ou com 'filme' fora do prazo = null: não se sabe o que a pessoa viu, e nada é cobrado
 * antes de mostrar a ela o que o plano dá hoje.
 */
export function regraNoCaixa(agoraMs: number, marca: string | null | undefined): RegraDoCredito | null {
  if (regraDeQuemChega(agoraMs) === 'filme') return 'filme'
  if (marca === 'segundo') return 'segundo'
  return marca === 'filme' && agoraMs < VIRADA_DO_CREDITO_2701_MS + ABA_ANTIGA_VALE_MS ? 'filme' : null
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
 * assinatura que ela já tem não pode mudar de conta no meio. A tela mostra esta regra, e Dodo, PayPal e Apple vendem por ela.
 */
export function regraNaCompra(conta: { regra: RegraDoCredito; assina: boolean }, aberta: RegraDoCredito): RegraDoCredito {
  return conta.assina ? conta.regra : aberta
}

/**
 * KINEO-COMPRA-APPLE-2712 — a regra de uma compra pela Apple. O app não manda marca nenhuma: o que a Apple assina é a hora da compra, e vale ela, não a hora em que o aviso chega. Antes da virada, por
 * filme. Depois, quem já assina fica na regra da conta, e quem chega compra como no caixa do site, com a conta no lugar da marca da página: conta por segundo leva por segundo, e conta que ainda é por
 * filme leva por filme por mais 48 horas, por causa da tela de planos aberta antes. A tela do app (/api/me/credits) e a concessão (lib/payments/apple/server.ts) perguntam aqui, para nunca discordar.
 */
export function regraNaApple(conta: { regra: RegraDoCredito; assina: boolean }, compradaEmMs: number): RegraDoCredito {
  if (compradaEmMs < VIRADA_DO_CREDITO_2701_MS) return 'filme'
  return regraNaCompra(conta, regraNoCaixa(compradaEmMs, conta.regra) ?? 'segundo')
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
/**
 * Créditos vendidos na regra `da`, postos numa conta que está na regra `na`. A conta só anda de 'filme' para 'segundo': aí os créditos viram ceil(× 60 / 35), a mesma conta do banco
 * (set_credit_rule_2612), e fazem pelo menos os mesmos filmes. É assim que uma compra ou uma renovação vendida por filme entra numa conta que já é por segundo: 40 viram 69.
 */
export function creditosNaRegra(creditos: number, da: RegraDoCredito, na: RegraDoCredito): number {
  return da === 'filme' && na === 'segundo' && creditos > 0 ? Math.ceil((creditos * 60) / 35) : creditos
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
/** A mesma cota, na unidade da conta em que ela entra (`conta` = a regra gravada nela). */
export function cotaNaConta(tier: CheckoutPlanTier, metadata: { [chave: string]: unknown } | null | undefined, contaDeHoje: number, conta: RegraDoCredito): number {
  return creditosNaRegra(cotaDaAssinatura(tier, metadata, contaDeHoje), lerRegraDoCredito(metadata?.credit_rule), conta)
}
