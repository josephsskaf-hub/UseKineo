// TROCA-SOBE-E-DESCE-2612 — quantos créditos uma troca de plano dá: a cota do plano novo menos a MAIOR cota já dada no mesmo período pago, nunca menos que zero. Descer e subir de novo não soma outra vez,
// e subir por etapas soma só o que falta. A maior cota do período mora na metadata da própria assinatura na Stripe, escrita na mesma chamada que troca o plano, com a data até quando o período está
// pago: renovou, a data muda e a conta recomeça. Sem a marca vale a cota do plano em que a conta está. Puro: as cotas entram por argumento, na regra com que a assinatura foi vendida.
const COTA = 'period_quota'
const PAGO_ATE = 'period_quota_paid_until'
const DA_TROCA = 'plan_change_credits'

export type AssinaturaDoPeriodo = {
  status?: string | null
  metadata?: Record<string, string> | null
  current_period_start?: number | null
  current_period_end?: number | null
  /** Expandida na leitura. Só o id, ou nada = o período está pago. */
  latest_invoice?: string | { status?: string | null; billing_reason?: string | null } | null
}
export type CreditosDaTroca = {
  /** O que a troca dá: agora, ou quando a fatura dela for paga (Business). */
  creditos: number
  /** O que a troca escreve na metadata da assinatura. */
  marca: Record<string, string>
}

const inteiro = (v: unknown): number | null => (typeof v === 'string' && /^\d{1,6}$/.test(v) ? Number(v) : null)

/**
 * Até quando a assinatura está paga. Na virada a Stripe muda as datas na hora e só cobra cerca de uma hora depois. Até cobrar, a cota do período novo não entrou, e o que vale ainda é o anterior,
 * que acabou no instante em que o novo começou.
 */
export function pagoAte(sub: AssinaturaDoPeriodo): number | null {
  const fatura = typeof sub.latest_invoice === 'object' ? sub.latest_invoice : null
  const porCobrar = fatura?.billing_reason === 'subscription_cycle' && fatura.status !== 'paid'
  const data = porCobrar ? sub.current_period_start : sub.current_period_end
  return typeof data === 'number' && data > 0 ? data : null
}

/** `cotaDeAgora` = a do plano em que a conta está; `cotaNova` = a do plano pedido. No teste a troca não dá crédito, e nada é marcado: a cota entra com o primeiro pagamento. */
export function creditosDaTroca(sub: AssinaturaDoPeriodo, cotaDeAgora: number, cotaNova: number): CreditosDaTroca {
  if (sub.status === 'trialing') return { creditos: 0, marca: { [DA_TROCA]: '0' } }
  const ate = pagoAte(sub)
  const marcada = ate !== null && sub.metadata?.[PAGO_ATE] === String(ate) ? inteiro(sub.metadata[COTA]) : null
  const jaDada = Math.max(cotaDeAgora, marcada ?? 0)
  const creditos = Math.max(0, cotaNova - jaDada)
  return { creditos, marca: { [COTA]: String(Math.max(jaDada, cotaNova)), [PAGO_ATE]: ate === null ? '' : String(ate), [DA_TROCA]: String(creditos) } }
}

/**
 * O que ficou por dar numa troca que parou entre a Stripe e a conta: o número que ela mesma escreveu na assinatura, porque a maior cota do período já foi trocada pela dela. Nunca mais que a
 * diferença entre os dois planos, que é também o que vale numa troca de antes desta regra.
 */
export function creditosDaTrocaParada(sub: AssinaturaDoPeriodo, cotaDeAntes: number, cotaNova: number): number {
  if (sub.status === 'trialing') return 0
  const diferenca = Math.max(0, cotaNova - cotaDeAntes)
  return Math.min(diferenca, inteiro(sub.metadata?.[DA_TROCA]) ?? diferenca)
}
