// As faturas da Stripe de mentira, como a documentação dela as descreve. Usado pelo mundo da troca de plano (mundo-da-troca-2612.mjs) e pela caixa (caixa-credito-2612.mjs).
//   · o mês de um plano é uma linha 'subscription' sem rateio, e o cupom sai dela, na própria fatura; o cupom de um mês só não fica na assinatura;
//   · trocar de plano no mesmo mês com 'create_prorations' deixa duas linhas de rateio à espera da próxima fatura da assinatura, qualquer que ela seja. O rateio usa o desconto que a assinatura tem naquela
//     hora: com o cupom de um mês só, já usado, sai pelo preço cheio; com um que continua valendo, sai pelo preço com desconto;
//   · billing_cycle_anchor 'now' cobra na hora um mês novo, com tudo o que estava à espera. Com proration_behavior 'none' a Stripe não acrescenta rateio;
//   · add_invoice_items (na troca) e invoice_items (na prévia) entram na mesma fatura, e valor negativo é crédito. O cupom que ainda vale NÃO trata os dois igual: na prévia ele não toca em valor negativo;
//     na troca toca, e só a versão 2026-05-27 da API deixa desligar (docs.stripe.com/changelog/dahlia/2026-05-27/invoice-items-discount-eligibility).
const id = (() => { let n = 0; return (p) => p + ++n })()
const somaDe = (linhas) => linhas.reduce((s, l) => s + l.amount - (l.discount_amounts ?? []).reduce((d, x) => d + x.amount, 0), 0)

/** A linha do mês de um plano. `cupom` = quantos por cento saem dela. */
export const linhaDoMes = (preco, start, end, cupom = 0) => ({ id: id('il_'), type: 'subscription', proration: false, amount: preco, discount_amounts: cupom ? [{ amount: Math.round(preco * cupom / 100), discount: 'di_1' }] : [], period: { start, end }, price: { unit_amount: preco, product: 'prod_plano' } })
const avulsa = (amount, produto, start, discountable) => ({ id: id('il_'), type: 'invoiceitem', proration: false, amount, discountable, discount_amounts: [], period: { start, end: start }, price: produto ? { unit_amount: amount, product: produto } : null })

/** `agora()` em segundos, `mes` = o tamanho de um mês. `cupomDoMes` = o desconto do mês em que a assinatura está, que a fatura de abertura mostra. `previaSeguinte` = a prévia mostra a fatura do mês que vem. */
export function faturasDaStripe({ agora, mes }) {
  const F = {
    esperando: [], faturas: [], cupomDoMes: 0, previaSeguinte: false, sobraNaRecusa: false,
    /** A fatura que abriu o mês, com a linha dele. Escrita só quando alguém precisa: até lá, a assinatura pode mudar de preço na cena. */
    abertura(sub) { return sub.latest_invoice?.lines ?? { data: [linhaDoMes(sub.items.data[0].price.unit_amount, sub.current_period_start, sub.current_period_end, F.cupomDoMes)] } },
    fixa(sub) { if (sub.latest_invoice && typeof sub.latest_invoice === 'object') sub.latest_invoice.lines ??= F.abertura(sub) },
    /** O que uma troca põe em fatura: as linhas de rateio que ela cria, e a fatura inteira se ela cobra na hora. */
    conta(sub, p, avulsas = []) {
      const novo = p.items[0].price_data.unit_amount, velho = sub.items.data[0].price.unit_amount, resta = (sub.current_period_end - agora()) / (sub.current_period_end - sub.current_period_start), mesNovo = p.billing_cycle_anchor === 'now', period = { start: agora(), end: sub.current_period_end }
      const linha = (amount) => ({ id: id('il_'), type: 'invoiceitem', proration: true, amount, discount_amounts: [], period, price: { unit_amount: Math.abs(amount), product: 'prod_plano' } })
      const vale = 1 - (p.discounts === '' ? 0 : sub.cupom ?? 0) / 100, rateio = p.proration_behavior === 'none' ? [] : [linha(-Math.round(velho * vale * resta)), ...(mesNovo ? [] : [linha(Math.round(novo * vale * resta))])], start = agora() + (F.previaSeguinte && p.previa ? mes : 0)
      const cupom = p.discounts === '' ? 0 : sub.cupom ?? 0, comCupom = (l) => (cupom && l.discountable ? { ...l, discount_amounts: [{ amount: Math.round(l.amount * cupom / 100), discount: 'di_1' }] } : l)
      const linhas = [...F.esperando.filter((x) => x.subscription === sub.id).map((x) => x.linha), ...rateio, ...avulsas.map(comCupom), ...(mesNovo ? [linhaDoMes(novo, start, start + mes, cupom)] : [])]
      return { rateio, linhas, total: somaDe(linhas), cobraJa: mesNovo || p.proration_behavior === 'always_invoice', mesNovo, fim: mesNovo ? agora() + mes : sub.current_period_end }
    },
    deixa(sub, linhas) { for (const linha of linhas) F.esperando.push({ id: id('ii_'), subscription: sub.id, linha, date: agora() }) },
    leva(sub) { F.esperando = F.esperando.filter((x) => x.subscription !== sub.id) },
    avulsas: (itens) => (itens ?? []).map((x) => avulsa(x.amount ?? x.price_data.unit_amount * (x.quantity ?? 1), x.price_data?.product, agora(), x.discountable ?? (x.amount === undefined || x.amount > 0))),
    /** O que a rota chama. */
    previa(subs) { return async (p) => { const c = F.conta(subs[p.subscription], { ...p.subscription_details, discounts: p.discounts, previa: true }, F.avulsas(p.invoice_items)); return { amount_due: Math.max(0, c.total), total: c.total, lines: { data: JSON.parse(JSON.stringify(c.linhas)) } } } },
    lista: async ({ subscription, status, limit = 10 }) => ({ data: F.faturas.filter((f) => f.subscription === subscription && (!status || f.status === status)).slice(-limit).reverse() }),
    itens: { list: async ({ pending }) => ({ data: F.esperando.filter(() => pending).map((x) => ({ id: x.id, subscription: x.subscription, date: x.date, amount: x.linha.amount, proration: x.linha.proration, price: x.linha.price })) }), del: async (qual) => { const i = F.esperando.findIndex((x) => x.id === qual); if (i < 0) throw new Error('no such invoice item'); F.esperando.splice(i, 1); return { id: qual, deleted: true } } },
    limpa() { F.esperando = []; F.faturas = []; F.cupomDoMes = 0; F.previaSeguinte = false; F.sobraNaRecusa = false },
  }
  return F
}
