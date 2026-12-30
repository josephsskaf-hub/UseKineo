import {
  isAnnualSwitchEvent, isNewSubscriberEvent, isPaidInvoiceEvent, isPayingPlan, normalizePlan,
  paidMonthlyUsdByUser, subscriberMrr, type PaidAmountEvent,
} from '@/app/api/admin/_shared/mrr'
import type { AvisoDeDuas } from '@/lib/billing/duasAssinaturas2612'
import { comCartaoRecusado, DIA_MS } from './contas'

export type AvisoDeSaldo = AvisoDeDuas & {
  payment_id?: string | null
  plan_dropped?: string | null
  environment?: string | null
  tier?: string | null
}

export function planoRecorrente(plano: string | null | undefined) {
  return isPayingPlan(plano) && !normalizePlan(plano).endsWith('_pilot')
}

type Historico = {
  assinantes: { id: string; plan: string | null }[]
  excluidos: ReadonlySet<string>
  pagos: PaidAmountEvent[]
  recusas: { user_id: string | null; created_at: string | null }[]
  saidas: AvisoDeSaldo[]
}

// O mês iniciado em 31 de janeiro termina no último dia de fevereiro, na mesma hora.
function fimDoCiclo(inicio: number, anual: boolean) {
  const fim = new Date(inicio)
  const dia = fim.getUTCDate()
  fim.setUTCMonth(fim.getUTCMonth() + (anual ? 12 : 1), 1)
  const ultimo = new Date(fim)
  ultimo.setUTCMonth(ultimo.getUTCMonth() + 1, 0)
  return fim.setUTCDate(Math.min(dia, ultimo.getUTCDate()))
}

type Pago = PaidAmountEvent & { user_id: string; created_at: string }

function encerraPlano(s: AvisoDeSaldo) {
  return s.name === 'subscription_ended' || (s.name === 'apple_refund' && s.plan_dropped === 'true' && s.environment === 'Production')
}

// As reversões do PayPal não têm user_id. O vínculo é o código da assinatura no pagamento.
function indexarSaidas(saidas: AvisoDeSaldo[]) {
  const porConta = new Map<string, AvisoDeSaldo[]>()
  const paypal = new Map<string, AvisoDeSaldo>()
  for (const s of saidas) {
    if (s.name === 'alternative_payment_reversed' && s.payment_id) paypal.set(s.payment_id, s)
    if (!s.user_id || !encerraPlano(s)) continue
    const lista = porConta.get(s.user_id) ?? []
    lista.push(s)
    porConta.set(s.user_id, lista)
  }
  return (e: Pago) => {
    const m = e.metadata
    const inicio = Date.parse(e.created_at)
    if (m?.paypal_subscription_id) {
      const fim = paypal.get('subscription:' + m.paypal_subscription_id)
      return fim && Date.parse(fim.created_at) >= inicio ? fim : undefined
    }
    let fim: AvisoDeSaldo | undefined
    for (const s of porConta.get(e.user_id) ?? []) {
      if ((s.name === 'apple_refund') !== !!m?.apple_transaction_id) continue
      if (s.nova && m?.stripe_subscription_id && s.nova !== m.stripe_subscription_id) continue
      const quando = Date.parse(s.created_at)
      if (quando >= inicio && (!fim || quando < Date.parse(fim.created_at))) fim = s
    }
    return fim
  }
}

/** Reconstrói a posição no instante do corte. O perfil atual dá a lista elegível,
 * mas quem já voltou ao plano grátis só entra com pagamento e fim comprovados. */
export function dinheiroNoCorte(corte: number, { assinantes, excluidos, pagos, recusas, saidas }: Historico) {
  const planos = new Map(assinantes.map(p => [p.id, p.plan]))
  const ate: Pago[] = []
  const ultimo = new Map<string, Pago>()
  // O preço de tabela sem nenhum pagamento só se aplica a quem está em dia e sem histórico.
  const semHistorico = new Set(planos.keys())
  for (const e of recusas) if (e.user_id) semHistorico.delete(e.user_id)
  for (const s of saidas) {
    if (s.user_id && encerraPlano(s)) semHistorico.delete(s.user_id)
  }
  for (const e of pagos) {
    if (!e.user_id || !e.created_at || excluidos.has(e.user_id)) continue
    if (!isNewSubscriberEvent(e.name, e.metadata) && !isPaidInvoiceEvent(e.name, e.metadata) && !isAnnualSwitchEvent(e.name, e.metadata)) continue
    semHistorico.delete(e.user_id)
    const quando = Date.parse(e.created_at)
    if (quando > corte) continue
    const pago = e as Pago
    ate.push(pago)
    const anterior = ultimo.get(e.user_id)
    if (!anterior || quando >= Date.parse(anterior.created_at)) ultimo.set(e.user_id, pago)
  }

  const recusados = comCartaoRecusado(recusas.filter(r => r.created_at && Date.parse(r.created_at) <= corte), ate)
  const valores = paidMonthlyUsdByUser(ate)
  const fimDaAssinatura = indexarSaidas(saidas)
  const emDia = new Map<string, number>()
  for (const [id, e] of ultimo) {
    if (recusados.has(id)) continue
    const pago = valores.get(id)
    const anual = pago?.billing === 'annual' || e.metadata?.billing === 'annual'
    if (fimDoCiclo(Date.parse(e.created_at), anual) <= corte) continue
    const fim = fimDaAssinatura(e)
    if (fim && Date.parse(fim.created_at) <= corte) continue
    if (!fim && !planos.has(id)) continue
    const plano = (typeof e.metadata?.tier === 'string' ? e.metadata.tier : pago?.tier) ?? planos.get(id) ?? fim?.tier
    if (!planoRecorrente(plano)) continue
    emDia.set(id, subscriberMrr(plano, pago).usd)
  }
  for (const id of semHistorico) {
    const plano = planos.get(id)
    emDia.set(id, subscriberMrr(plano, undefined).usd)
  }
  const mensal = [...emDia.values()].reduce((total, usd) => total + usd, 0)
  return { mensal: Math.round(mensal * 100) / 100, assinantes: emDia.size }
}

export function dinheiroHa7Dias(agora: number, dados: Historico) {
  return dinheiroNoCorte(agora - 7 * DIA_MS, dados)
}
