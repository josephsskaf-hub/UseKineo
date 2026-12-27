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
}
type Fatura = { status?: string | null; lines?: { data: Linha[] } | null }
const UMA_HORA_S = 3600

/**
 * O que a pessoa pagou pelo plano deste mês: a linha do mês na fatura PAGA que o abriu, já sem o cupom (o de um mês só não está mais na assinatura, mas está na fatura).
 * null = nenhuma destas faturas abriu este mês e está paga.
 */
export function pagoPeloMes(faturas: (Fatura | string | null | undefined)[], mes: { current_period_end: number }): number | null {
  for (const fatura of faturas) {
    const linha = typeof fatura === 'object' && fatura?.status === 'paid' ? fatura.lines?.data.find((l) => l.type === 'subscription' && !l.proration && Math.abs(l.period.end - mes.current_period_end) < UMA_HORA_S) : undefined
    if (linha) return Math.max(0, linha.amount - (linha.discount_amounts ?? []).reduce((soma, d) => soma + d.amount, 0))
  }
  return null
}

type Espera = { amount: number; proration?: boolean; date?: number; price?: { product?: string | { id: string } | null } | null }
/** A linha avulsa é do produto do ajuste (PLAN_ADJUSTMENT)? */
export const doAjuste = (item: Espera, ajuste: string): boolean => !item.proration && (typeof item.price?.product === 'string' ? item.price.product : item.price?.product?.id) === ajuste
/** O que já espera a próxima fatura: `rateio` = o acerto de trocas de antes neste mês (menor que zero = a devolver), e `desde` = quando foi a primeira; `nosso` = um desconto desta conta que sobrou de uma tentativa recusada. */
export function esperandoFatura(itens: Espera[], ajuste: string): { rateio: number; nosso: number; desde?: number } {
  const soma = (vale: (item: Espera) => boolean) => itens.reduce((total, item) => (vale(item) ? total + item.amount : total), 0), trocas = itens.filter((item) => item.proration)
  return { rateio: soma((item) => item.proration === true), nosso: soma((item) => doAjuste(item, ajuste)), ...(trocas.length ? { desde: Math.min(...trocas.map((item) => item.date ?? 0)) } : {}) }
}

/**
 * O desconto, em centavos, a linha que o leva à fatura, e qual das duas partes foi a menor. `dias` e `creditos` = a fração que sobrou de cada um, de 0 a 1. O acerto de uma descida neste mês já devolve
 * dias, então entra na parte dos dias e sai da fatura por esta mesma linha: a soma do que volta nunca passa da parte dos créditos que sobrou. E a parte dos dias nunca passa do que ela pagou pelo mês, contado
 * pelos dias que faltavam quando ela desceu (`diasNaDescida`; sem descida, os de agora): a Stripe acerta a descida pelo preço cheio, mesmo de quem entrou com cupom.
 */
export function descontoDaSubida(input: { pago: number; preco: number; dias: number; diasNaDescida: number; creditos: number; rateio?: number; nosso?: number }): { desconto: number; linha: number; por: 'credits' | 'days' } {
  const fracao = (v: number) => (v > 0 ? Math.min(1, v) : 0), rateio = input.rateio ?? 0
  const pelosDias = rateio > 0 ? input.preco * fracao(input.dias) : Math.min(input.preco * fracao(input.dias) - rateio, input.pago * fracao(input.diasNaDescida)), pelosCreditos = (input.pago + Math.max(0, rateio)) * fracao(input.creditos)
  const desconto = Math.round(Math.min(pelosDias, pelosCreditos))
  return { desconto, linha: Math.max(0, -rateio) - desconto - (input.nosso ?? 0), por: input.pago > 0 && input.creditos < 1 && pelosCreditos <= pelosDias ? 'credits' : 'days' }
}
