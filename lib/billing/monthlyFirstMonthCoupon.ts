// KINEO-MENSAL-3H-0911 [fundador 09/11: "vai para 30% nas 3 primeiras horas. É isso daí."] — o cupom dos 30% do 1º mês na Stripe.
// Ninguém cria à mão: o próprio checkout garante o cupom no 1º uso, pelo id fixo MONTHLY_FIRST_MONTH_COUPON_ID, no padrão de ensureAffiliateBaseCoupon
// (lib/affiliateCoupon.ts): lê; se não existe, cria; se outra requisição criou no meio, lê de novo. Idempotente.
// Um cupom com este id que não seja exatamente "30%, uma vez, sem valor fixo, sem restrição de produto" NÃO é usado (null = checkout a preço cheio).
// JANEIRO 2027: cupom próprio de 50%, do mesmo jeito. O de 30% nunca entra no lugar dele, e sem nenhum dos dois a compra não abre (a tela mostrou a metade).
// percent_off não tem moeda: o mesmo cupom vale para a sessão em dólar e para a sessão em reais.
import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import {
  HOLIDAY_2026_COUPON_ID,
  HOLIDAY_2026_COUPON_NAME,
  JANUARY_2027_COUPON_ID,
  JANUARY_2027_COUPON_NAME,
  JANUARY_2027_PERCENT_OFF,
  MONTHLY_FIRST_MONTH_COUPON_ID,
  MONTHLY_FIRST_MONTH_COUPON_NAME,
  MONTHLY_FIRST_MONTH_PERCENT_OFF,
  monthlyFirstMonthCampaignAt,
  monthlyFirstMonthCouponAccepts,
  type MonthlyFirstMonthCampaign,
} from '@/lib/billing/monthlyFirstMonthOffer'

export type MonthlyFirstMonthCouponStripe = Pick<Stripe, 'coupons'>

function faltando(error: unknown): boolean {
  const e = error as { code?: string; statusCode?: number } | null
  return e?.code === 'resource_missing' || e?.statusCode === 404
}

const garantidos = new WeakMap<MonthlyFirstMonthCouponStripe, Map<string, Promise<string | null>>>()

async function garantir(client: MonthlyFirstMonthCouponStripe, id: string, name: string, percentOff: number): Promise<string | null> {
  try {
    const existente = await client.coupons.retrieve(id)
    return monthlyFirstMonthCouponAccepts(existente as Parameters<typeof monthlyFirstMonthCouponAccepts>[0], percentOff) ? id : null
  } catch (error) {
    if (!faltando(error)) return null
  }
  try {
    const criado = await client.coupons.create({
      id,
      percent_off: percentOff,
      duration: 'once',
      name,
    })
    return monthlyFirstMonthCouponAccepts(criado as Parameters<typeof monthlyFirstMonthCouponAccepts>[0], percentOff) ? id : null
  } catch {
    // Outra requisição criou o mesmo cupom no meio: lê de novo.
    try {
      const corrida = await client.coupons.retrieve(id)
      return monthlyFirstMonthCouponAccepts(corrida as Parameters<typeof monthlyFirstMonthCouponAccepts>[0], percentOff) ? id : null
    } catch {
      return null
    }
  }
}

/** Uma leitura por processo quando dá certo; falha não fica guardada. */
async function garantido(client: MonthlyFirstMonthCouponStripe, id: string, name: string, percentOff = MONTHLY_FIRST_MONTH_PERCENT_OFF): Promise<string | null> {
  const doCliente = garantidos.get(client) ?? new Map<string, Promise<string | null>>()
  garantidos.set(client, doCliente)
  const emCurso = doCliente.get(id)
  if (emCurso) return emCurso
  const pendente = garantir(client, id, name, percentOff)
  doCliente.set(id, pendente)
  const pronto = await pendente
  if (!pronto) doCliente.delete(id)
  return pronto
}

/**
 * O id do cupom pronto para `discounts`, ou null (a compra segue a preço cheio; em janeiro, não abre). `campaign` é a da decisão desta compra, não uma nova
 * leitura do relógio: na virada, o cupom é o do percentual que a decisão levou. Na oferta de fim de ano muda só o nome que a Stripe mostra; sem ele, o das
 * 3 h dá o mesmo desconto. Em janeiro, se este id estiver ocupado por outra coisa na Stripe, um segundo igual a ele.
 */
export async function ensureMonthlyFirstMonthCoupon(client: MonthlyFirstMonthCouponStripe = stripe, campaign: MonthlyFirstMonthCampaign | null = monthlyFirstMonthCampaignAt(Date.now())): Promise<string | null> {
  if (campaign === 'january') {
    return (await garantido(client, JANUARY_2027_COUPON_ID, JANUARY_2027_COUPON_NAME, JANUARY_2027_PERCENT_OFF)) ??
      garantido(client, JANUARY_2027_COUPON_ID + '_B', JANUARY_2027_COUPON_NAME, JANUARY_2027_PERCENT_OFF)
  }
  return (campaign === 'holiday' ? await garantido(client, HOLIDAY_2026_COUPON_ID, HOLIDAY_2026_COUPON_NAME) : null) ??
    garantido(client, MONTHLY_FIRST_MONTH_COUPON_ID, MONTHLY_FIRST_MONTH_COUPON_NAME)
}
