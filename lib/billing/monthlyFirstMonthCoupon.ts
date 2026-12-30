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

/** A sessão não abriu porque o cupom sumiu da Stripe (apagado à mão depois de conferido aqui). Quem chama confere de novo e tenta uma vez. */
export function firstMonthCouponGone(error: unknown): boolean {
  const e = error as { message?: unknown; param?: unknown } | null
  return faltando(error) && /coupon/i.test(`${typeof e?.param === 'string' ? e.param : ''} ${typeof e?.message === 'string' ? e.message : ''}`)
}

/** Quanto este servidor confia no que conferiu: apagado ou trocado à mão na Stripe, um cupom não passa disso. */
export const COUPON_CHECKED_MS = 5 * 60_000
/** Em janeiro a falta do cupom fecha a compra: a falha segura as próximas perguntas por este tempo, para dez cliques não virarem sessenta chamadas. */
export const COUPON_FAILED_MS = 20_000

/** O que a Stripe tem com este id: o nosso, outra coisa, ou não deu para saber. */
type Achado = 'nosso' | 'outro' | 'sem_resposta'
type Memoria = { emCurso: Promise<string | null> | null; achado: Achado | null; ate: number }
const memorias = new WeakMap<MonthlyFirstMonthCouponStripe, Map<string, Memoria>>()
const semCupomAte = new WeakMap<MonthlyFirstMonthCouponStripe, number>()

async function garantir(client: MonthlyFirstMonthCouponStripe, id: string, name: string, percentOff: number): Promise<Achado> {
  const eNosso = (cupom: unknown): Achado => (monthlyFirstMonthCouponAccepts(cupom as Parameters<typeof monthlyFirstMonthCouponAccepts>[0], percentOff) ? 'nosso' : 'outro')
  try {
    return eNosso(await client.coupons.retrieve(id))
  } catch (error) {
    if (!faltando(error)) return 'sem_resposta'
  }
  try {
    const criado = await client.coupons.create({
      id,
      percent_off: percentOff,
      duration: 'once',
      name,
    })
    return eNosso(criado)
  } catch {
    // Outra requisição criou o mesmo cupom no meio: lê de novo.
    try {
      const corrida = await client.coupons.retrieve(id)
      return eNosso(corrida)
    } catch {
      return 'sem_resposta'
    }
  }
}

/** Uma pergunta à Stripe a cada COUPON_CHECKED_MS por servidor; quem chega no meio espera a mesma. `recheck` pergunta agora. */
async function garantido(client: MonthlyFirstMonthCouponStripe, id: string, name: string, percentOff: number, recheck: boolean): Promise<string | null> {
  const doCliente = memorias.get(client) ?? new Map<string, Memoria>()
  memorias.set(client, doCliente)
  const m = doCliente.get(id) ?? { emCurso: null, achado: null, ate: 0 }
  doCliente.set(id, m)
  if (m.emCurso) return m.emCurso
  if (!recheck && m.achado && Date.now() < m.ate) return m.achado === 'nosso' ? id : null
  m.emCurso = garantir(client, id, name, percentOff).then((achado) => {
    // Sem resposta, o que já foi conferido continua valendo mais um pouco: um soluço da Stripe não tira o desconto de ninguém. Se o cupom tiver sumido, a sessão diz.
    if (achado === 'sem_resposta' && m.achado === 'nosso' && !recheck) { m.ate = Date.now() + COUPON_FAILED_MS; return id }
    m.achado = achado === 'sem_resposta' ? null : achado
    m.ate = Date.now() + COUPON_CHECKED_MS
    return achado === 'nosso' ? id : null
  }).finally(() => { m.emCurso = null })
  return m.emCurso
}

/**
 * O id do cupom pronto para `discounts`, ou null (a compra segue a preço cheio; em janeiro, não abre). `campaign` é a da decisão desta compra, não uma nova
 * leitura do relógio: na virada, o cupom é o do percentual que a decisão levou. Na oferta de fim de ano muda só o nome que a Stripe mostra; sem ele, o das
 * 3 h dá o mesmo desconto. Em janeiro, se este id estiver ocupado por outra coisa na Stripe, um segundo igual a ele.
 * `recheck`: não confia no que este servidor lembra (a rota da casa, o cron e a compra que ouviu da Stripe que o cupom não existe).
 */
export async function ensureMonthlyFirstMonthCoupon(client: MonthlyFirstMonthCouponStripe = stripe, campaign: MonthlyFirstMonthCampaign | null = monthlyFirstMonthCampaignAt(Date.now()), { recheck = false }: { recheck?: boolean } = {}): Promise<string | null> {
  const cupom = (id: string, name: string, percentOff: number) => garantido(client, id, name, percentOff, recheck)
  if (campaign === 'january') {
    if (!recheck && Date.now() < (semCupomAte.get(client) ?? 0)) return null
    const id = (await cupom(JANUARY_2027_COUPON_ID, JANUARY_2027_COUPON_NAME, JANUARY_2027_PERCENT_OFF)) ??
      (await cupom(JANUARY_2027_COUPON_ID + '_B', JANUARY_2027_COUPON_NAME, JANUARY_2027_PERCENT_OFF))
    semCupomAte.set(client, id ? 0 : Date.now() + COUPON_FAILED_MS)
    return id
  }
  return (campaign === 'holiday' ? await cupom(HOLIDAY_2026_COUPON_ID, HOLIDAY_2026_COUPON_NAME, MONTHLY_FIRST_MONTH_PERCENT_OFF) : null) ??
    cupom(MONTHLY_FIRST_MONTH_COUPON_ID, MONTHLY_FIRST_MONTH_COUPON_NAME, MONTHLY_FIRST_MONTH_PERCENT_OFF)
}
