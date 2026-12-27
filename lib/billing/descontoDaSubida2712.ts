// DESCONTO-DA-SUBIDA-2712 (CEO, 27/12) — quanto sai do preço de quem sobe de plano. A pessoa paga hoje o plano novo cheio menos o que sobrou do plano atual: a MENOR das duas partes que sobraram, a dos
// dias ou a dos créditos do plano, sobre o que ela pagou por este mês. Usou metade dos créditos no primeiro dia: desconta metade. Usou tudo: paga o plano novo inteiro. Não usou nada: desconta os dias.
// Recarga, presente e temporada não entram na conta: a sobra é só da cota do plano (cotaDoPeriodo2612.ts).
// A Stripe não faz rateio nesta troca (proration_behavior 'none'). O desconto é uma linha nossa, no mesmo pedido que muda o plano, e é o único. Puro e sem rede: a pergunta e a cobrança chamam esta conta.

type Linha = {
  amount: number
  proration?: boolean
  type?: string
  period: { start: number; end: number }
  discount_amounts?: { amount: number }[] | null
  price?: { unit_amount?: number | null } | null
}
type Fatura = { lines?: { data: Linha[] } | null }
const UMA_HORA_S = 3600

/**
 * O que a pessoa pagou pelo plano deste mês: a linha do mês na fatura que o abriu, já sem o cupom (o de um mês só não está mais na assinatura, mas está na fatura). `cheio` = o preço dela antes do cupom.
 * null = nenhuma destas faturas abriu este mês.
 */
export function pagoPeloMes(faturas: (Fatura | string | null | undefined)[], mes: { current_period_end: number }): { pago: number; cheio: number } | null {
  for (const fatura of faturas) {
    const linha = typeof fatura === 'object' ? fatura?.lines?.data.find((l) => l.type === 'subscription' && !l.proration && Math.abs(l.period.end - mes.current_period_end) < UMA_HORA_S) : undefined
    if (linha) return { pago: Math.max(0, linha.amount - (linha.discount_amounts ?? []).reduce((soma, d) => soma + d.amount, 0)), cheio: linha.price?.unit_amount ?? linha.amount }
  }
  return null
}

type Espera = { amount: number; proration?: boolean; price?: { product?: string | { id: string } | null } | null }
/** A linha avulsa é do produto do ajuste (PLAN_ADJUSTMENT)? */
export const doAjuste = (item: Espera, ajuste: string): boolean => !item.proration && (typeof item.price?.product === 'string' ? item.price.product : item.price?.product?.id) === ajuste
/** O que já espera a próxima fatura: `rateio` = o acerto de trocas de antes neste mês (menor que zero = a devolver); `nosso` = um desconto desta conta que sobrou de uma tentativa recusada. */
export function esperandoFatura(itens: Espera[], ajuste: string): { rateio: number; nosso: number } {
  const soma = (vale: (item: Espera) => boolean) => itens.reduce((total, item) => (vale(item) ? total + item.amount : total), 0)
  return { rateio: soma((item) => item.proration === true), nosso: soma((item) => doAjuste(item, ajuste)) }
}

/**
 * O desconto, em centavos, a linha que o leva à fatura, e qual das duas partes foi a menor. `dias` e `creditos` = a fração que sobrou de cada um, de 0 a 1. O acerto de uma descida neste mês já devolve
 * dias, então entra na parte dos dias e sai da fatura por esta mesma linha: a soma do que volta nunca passa da parte dos créditos que sobrou.
 */
export function descontoDaSubida(input: { pago: number; precoAtual: number; dias: number; creditos: number; rateio?: number; nosso?: number }): { desconto: number; linha: number; por: 'credits' | 'days' } {
  const fracao = (v: number) => (v > 0 ? Math.min(1, v) : 0), rateio = input.rateio ?? 0
  const pelosDias = input.precoAtual * fracao(input.dias) + Math.max(0, -rateio), pelosCreditos = (input.pago + Math.max(0, rateio)) * fracao(input.creditos)
  const desconto = Math.round(Math.min(pelosDias, pelosCreditos))
  return { desconto, linha: Math.max(0, -rateio) - desconto - (input.nosso ?? 0), por: pelosCreditos <= pelosDias ? 'credits' : 'days' }
}
