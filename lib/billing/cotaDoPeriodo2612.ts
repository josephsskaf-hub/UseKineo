// TROCA-SOBE-E-DESCE-2612 — quantos créditos uma troca de plano dá: a cota do plano novo menos a MAIOR cota já dada no mesmo período pago, nunca menos que zero. Descer e subir de novo não soma outra vez,
// e subir por etapas soma só o que falta. A maior cota do período mora na metadata da própria assinatura na Stripe, escrita na mesma chamada que troca o plano, com a data até quando o período está
// pago: renovou, a data muda e a conta recomeça. Sem a marca vale a cota do plano em que a conta está. As cotas entram por argumento, na regra com que a assinatura foi vendida.
// SUBIDA-MES-NOVO-2612 (CEO, 26/12) — subir para uma cota que este mês ainda não teve começa um mês novo no dia: a pessoa paga o plano novo menos o que sobrou do atual (descontoDaSubida2712.ts), e o que é do plano no
// saldo vai à cota inteira do novo. Voltar a um plano que ela já teve neste mês não é isso: segue sem cobrança e sem crédito, no mesmo mês.
import { creditosNaRegra, lerRegraDoCredito, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import { DIFERENCA_DEVOLVIDA_EVENTO, diferencaJaDevolvida } from '@/lib/credits/diferencaDevolvida2412'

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
  /** A maior cota já dada neste mês pago. */
  jaDada: number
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
  if (sub.status === 'trialing') return { creditos: 0, jaDada: cotaDeAgora, marca: { [DA_TROCA]: '0' } }
  const ate = pagoAte(sub)
  const marcada = ate !== null && sub.metadata?.[PAGO_ATE] === String(ate) ? inteiro(sub.metadata[COTA]) : null
  const jaDada = Math.max(cotaDeAgora, marcada ?? 0)
  const creditos = Math.max(0, cotaNova - jaDada)
  return { creditos, jaDada, marca: { [COTA]: String(Math.max(jaDada, cotaNova)), [PAGO_ATE]: ate === null ? '' : String(ate), [DA_TROCA]: String(creditos) } }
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

const DIA_S = 86_400
type Banco = { from(tabela: string): any } // eslint-disable-line @typescript-eslint/no-explicit-any
type MesDaAssinatura = { current_period_start: number; latest_invoice?: string | { id?: string; status?: string | null; billing_reason?: string | null; status_transitions?: { paid_at?: number | null } | null } | null }
/**
 * O que uma subida que começa o mês hoje dá, na unidade da conta: a cota nova menos o que ainda sobra da cota deste mês (`sobra`, de `cota`). O gasto do mês sai primeiro da cota do plano, então
 * recarga, presente e o que mais houver no saldo ficam por cima, inteiros. O episódio de uma temporada foi pago da reserva dela, e não conta. O que um filme mais curto devolveu não foi gasto.
 * A renovação completa a cota, não soma: o que saiu do saldo depois da virada e antes de ela entrar era do mês passado, e o gasto conta desde a entrada dela.
 * 'renovando' = a cota deste mês ainda está para entrar (a Stripe não cobrou, ou o aviso dela não chegou): espera, para as duas não se somarem. 'sem pagar' = a cobrança deste mês foi anulada (uma
 * pausa, por exemplo), e não há mês pago de onde descontar. null = não deu para ler.
 */
export async function creditosDaSubida(db: Banco, input: { userId: string; sub: MesDaAssinatura; cotaNova: number; jaDada: number; saldo: number; naConta: RegraDoCredito; agora: number }): Promise<{ ganha: number; cota: number; sobra: number } | 'renovando' | 'sem pagar' | null> {
  const fatura = typeof input.sub.latest_invoice === 'object' ? input.sub.latest_invoice : null
  let entrada = input.sub.current_period_start
  if (fatura?.billing_reason === 'subscription_cycle') {
    if (fatura.status !== 'paid') return fatura.status === 'draft' || fatura.status === 'open' ? 'renovando' : 'sem pagar'
    const entrou = await db.from('stripe_events').select('received_at').eq('id', `renewal_granted:${fatura.id}`).maybeSingle(), paga = fatura.status_transitions?.paid_at
    if (entrou.error) return null
    if (!entrou.data && input.agora - (paga ?? input.agora) < 3 * DIA_S) return 'renovando' // depois disso a Stripe já desistiu de avisar
    entrada = Math.max(entrada, paga ?? 0, Date.parse(entrou.data?.received_at ?? '') / 1000 || 0) // sem a marca, a hora em que a fatura foi paga
  }
  const desde = new Date(entrada * 1000).toISOString()
  const [cobrancas, episodios, devolvidas] = await Promise.all([
    db.from('credit_debits').select('render_id, amount, credit_rule').eq('user_id', input.userId).eq('kind', 'video').is('refunded_at', null).gte('created_at', desde),
    db.from('season_charges').select('render_id').eq('user_id', input.userId).gte('created_at', desde),
    db.from('events').select('metadata').eq('user_id', input.userId).eq('name', DIFERENCA_DEVOLVIDA_EVENTO).gte('created_at', desde),
  ])
  if (cobrancas.error || episodios.error || devolvidas.error) return null
  const daTemporada = new Set((episodios.data as { render_id: string }[]).map((e) => e.render_id))
  const voltou = (ref: string, debito: number) => Math.max(0, ...(devolvidas.data as { metadata: { billing_reference?: unknown } | null }[]).filter((d) => d.metadata?.billing_reference === ref).map((d) => diferencaJaDevolvida(d.metadata, debito)))
  const gastos: Record<RegraDoCredito, number> = { filme: 0, segundo: 0 }
  for (const c of cobrancas.data as { render_id: string; amount: number; credit_rule: string | null }[]) if (!daTemporada.has(c.render_id)) gastos[lerRegraDoCredito(c.credit_rule)] += c.amount - voltou(c.render_id, c.amount)
  const gasto = creditosNaRegra(gastos.filme, 'filme', input.naConta) + creditosNaRegra(gastos.segundo, 'segundo', input.naConta)
  const sobra = Math.min(Math.max(0, input.saldo), Math.max(0, input.jaDada - gasto))
  return { ganha: Math.max(0, input.cotaNova - sobra), cota: input.jaDada, sobra }
}
