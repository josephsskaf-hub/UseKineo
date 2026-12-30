// KINEO-MENSAL-3H-0911 [fundador 09/11: "vai para 30% nas 3 primeiras horas. É isso daí."] — a regra pura do 1º mês com 30% no plano MENSAL.
//
// O QUE É: 30% de desconto na PRIMEIRA fatura do Starter, do Creator ou do Studio mensal (`starter`, `basic`, `pro`), para a conta nova que nunca pagou,
// nas 3 primeiras horas depois de a conta nascer. Da 2ª fatura em diante, preço cheio. Uma vez por conta. Inverte, de propósito e SÓ dentro desta janela,
// a decisão de 04/11 "mensal não tem desconto": fora das 3 h o mensal segue sem desconto nenhum.
//
// O RELÓGIO NÃO É NOVO: é o MESMO da oferta do anual (lib/billing/annualWelcomeOffer.ts) — auth.users.created_at + 3 h, lido no servidor (getUser).
// Nada vem do navegador: não reinicia, não renasce em outra aba, conta que já pagou (has_paid) não entra.
// NÃO EMPILHA: o desconto de parceiro (50% do 1º mês no Creator/Studio mensal) vence; qualquer outro desconto já posto na sessão vence também
// (o servidor só aplica estes 30% quando a sessão ainda não tem `discounts`). Anual, Business, Autopilot e avulsos ficam de fora.
// O CRÉDITO NÃO DEPENDE DO VALOR DA 1ª FATURA: o 1º mês é concedido no checkout.session.completed pelo TIER_CREDITS do plano (o mesmo caminho do
// desconto de parceiro); a renovação paga o preço cheio e renewalCreditsFor dá o grant vigente. Por isso esta oferta NUNCA grava `intro`/`intro_credits`.
// É CUPOM (duration 'once'), não preço inline: o preço da assinatura continua sendo o de lista, então a 2ª fatura sai cheia sem ninguém mexer.
//
// Interruptor único: MONTHLY_FIRST_MONTH_3H_LIVE. false = a oferta some do /pricing, da caixa de presente e do checkout de uma vez.
// Guardião: scripts/test-mensal-3h-0911.mjs.
import { annualWelcomeEndsAtMs, annualWelcomeOpen } from '@/lib/billing/annualWelcomeOffer'

/** O interruptor. false desliga a oferta em todas as telas e no checkout. */
export const MONTHLY_FIRST_MONTH_3H_LIVE = true as boolean
/** O percentual de sempre: as 3 primeiras horas e a oferta de fim de ano. Tela e checkout não leem daqui: o número de cada hora é o de monthlyFirstMonthPercentAt. */
export const MONTHLY_FIRST_MONTH_PERCENT_OFF = 30
/** O cupom na Stripe: id fixo, criado pelo próprio checkout no 1º uso (lib/billing/monthlyFirstMonthCoupon.ts). */
export const MONTHLY_FIRST_MONTH_COUPON_ID = 'KINEO_MONTHLY_3H_30'
export const MONTHLY_FIRST_MONTH_COUPON_NAME = '30% off first month (first 3 hours)'
/** Carimbo na sessão e na assinatura: é por ele que a mesma conta não usa a oferta duas vezes. */
export const MONTHLY_FIRST_MONTH_MARKER = 'monthly_first_month_3h'
export const MONTHLY_FIRST_MONTH_ENDS_AT_KEY = 'monthly_first_month_3h_ends_at'
/** O que /api/offers/annual-welcome devolve em `monthlyOffer` quando a janela desta conta está aberta. */
export const MONTHLY_FIRST_MONTH_OFFER_KIND = 'first_month_3h' as const

const TIERS_DO_MENSAL: readonly string[] = ['starter', 'basic', 'pro']

// ═══ HOLIDAY 2026 (dono 23/12: "A, 30% no mês") — os MESMOS 30% do 1º mês, para quem nunca pagou, até 31/12 23:59 em Nova York (EST, UTC−5) ═══
// Só estica o prazo: planos, preço, crédito, cupom 'once', carimbo e "nunca empilha" continuam os de cima. Vale também para quem compra sem conta.
// O relógio é o do servidor. HOLIDAY_2026_LIVE = false volta às 3 h da conta nova na hora.
export const HOLIDAY_2026_LIVE = true as boolean
export const HOLIDAY_2026_STARTS_AT = '2026-12-23T05:00:00.000Z'
/** Fim EXCLUSIVO: 01/01/2027 00:00 em Nova York. */
export const HOLIDAY_2026_ENDS_AT = '2027-01-01T05:00:00.000Z'
/** O nome que a pessoa lê na página da Stripe. O das 3 h diria um prazo que não é o dela. */
export const HOLIDAY_2026_COUPON_ID = 'KINEO_HOLIDAY_2026_30'
export const HOLIDAY_2026_COUPON_NAME = 'Holiday offer: 30% off first month'
export function holiday2026Open(nowMs: number, live: boolean = HOLIDAY_2026_LIVE): boolean {
  return live === true && nowMs >= Date.parse(HOLIDAY_2026_STARTS_AT) && nowMs < Date.parse(HOLIDAY_2026_ENDS_AT)
}

// ═══ JANUARY 2027 (dono 30/12) — metade do 1º mês, em janeiro inteiro no relógio de Nova York (EST, UTC−5) ═══
// Muda só o percentual e o prazo: planos, preço, crédito, cupom 'once', carimbo, uma vez por conta e "nunca empilha" continuam os de cima. Vale também
// para quem compra sem conta. Emenda na oferta de fim de ano; quando acaba, voltam os 30% das 3 h da conta nova.
// O PERCENTUAL É FUNÇÃO DA HORA DO SERVIDOR. A decisão leva junto o percentual e a campanha: cupom, texto e valor da compra saem da MESMA leitura do
// relógio, e as telas mostram o que /api/offers/annual-welcome respondeu, nunca um número delas.
// Interruptor único: JANUARY_2027_LIVE. false = tudo como era antes desta oferta, janeiro inclusive. Guardião: scripts/test-janeiro-50-3012.mjs.
export const JANUARY_2027_LIVE = true as boolean
/** 01/01/2027 00:00 em Nova York, o mesmo instante em que a oferta de fim de ano acaba. */
export const JANUARY_2027_STARTS_AT = '2027-01-01T05:00:00.000Z'
/** Fim EXCLUSIVO: 01/02/2027 00:00 em Nova York. */
export const JANUARY_2027_ENDS_AT = '2027-02-01T05:00:00.000Z'
export const JANUARY_2027_PERCENT_OFF = 50
/** Cupom próprio. O de 30% nunca entra no lugar dele: seria cobrar mais do que a tela mostrou. */
export const JANUARY_2027_COUPON_ID = 'KINEO_JANUARY_2027_50'
export const JANUARY_2027_COUPON_NAME = 'January offer: 50% off first month'
/** Sem o cupom de janeiro a compra não abre a preço cheio: com ou sem conta, a pessoa volta aos planos e lê isto. */
export const JANUARY_2027_UNAVAILABLE_NOTICE = 'We could not apply the January offer right now. You have not been charged. Please try again.'
export function january2027Open(nowMs: number, live: boolean = JANUARY_2027_LIVE): boolean {
  return live === true && nowMs >= Date.parse(JANUARY_2027_STARTS_AT) && nowMs < Date.parse(JANUARY_2027_ENDS_AT)
}

/** A oferta com data aberta agora. null = só as 3 h da conta nova. */
export type MonthlyFirstMonthCampaign = 'january' | 'holiday'
export function monthlyFirstMonthCampaignAt(nowMs: number): MonthlyFirstMonthCampaign | null {
  return january2027Open(nowMs) ? 'january' : holiday2026Open(nowMs) ? 'holiday' : null
}
/** Quanto sai do 1º mês nesta hora. */
export function monthlyFirstMonthPercentAt(nowMs: number): number {
  return january2027Open(nowMs) ? JANUARY_2027_PERCENT_OFF : MONTHLY_FIRST_MONTH_PERCENT_OFF
}
/** O começo e o fim de janeiro: ali uma janela aberta pode não acabar, e sim trocar de percentual. Quem estava com a tela aberta pergunta de novo ao servidor. */
export function monthlyFirstMonthChangesAt(ms: number): boolean {
  return JANUARY_2027_LIVE && (ms === Date.parse(JANUARY_2027_STARTS_AT) || ms === Date.parse(JANUARY_2027_ENDS_AT))
}

/** As frases "same price every month" deixam de ser verdade em janeiro (o 1º mês é a metade). Os e-mails e a tela que as escrevem perguntam aqui antes. */
export function samePriceEveryMonth(nowMs: number): boolean { return !january2027Open(nowMs) }

type JanelaDoPrimeiroMes = { endsAtMs: number | null; percentOff: number; campaign: MonthlyFirstMonthCampaign | null }
/**
 * Até quando vale o desconto desta conta, e de quanto ele é. Janeiro: até o fim de janeiro. Fim de ano: o fim da oferta ou o das 3 h da conta, o que vier
 * depois, sem passar do começo de janeiro (ali o número é outro). Fora das duas: as 3 h da conta. Na 1ª hora depois do fim de uma oferta com data, ainda
 * ele (para o aviso de que acabou), com o percentual que acabou.
 */
function janelaDoPrimeiroMes(accountCreatedAt: unknown, nowMs: number): JanelaDoPrimeiroMes {
  const campaign = monthlyFirstMonthCampaignAt(nowMs)
  const conta = annualWelcomeEndsAtMs(accountCreatedAt)
  const fimDeAno = Date.parse(HOLIDAY_2026_ENDS_AT), janeiro = Date.parse(JANUARY_2027_ENDS_AT)
  if (campaign === 'january') return { endsAtMs: janeiro, percentOff: monthlyFirstMonthPercentAt(nowMs), campaign }
  const acabouAgora = (live: boolean, fim: number) => live && nowMs >= fim && nowMs - fim < MONTHLY_FIRST_MONTH_ENDED_NOTICE_MS
  const fim = campaign === 'holiday' || acabouAgora(HOLIDAY_2026_LIVE, fimDeAno) ? fimDeAno : acabouAgora(JANUARY_2027_LIVE, janeiro) ? janeiro : null
  let endsAtMs = fim === null ? conta : Math.max(fim, conta ?? fim)
  const vira = Date.parse(JANUARY_2027_STARTS_AT)
  if (JANUARY_2027_LIVE && endsAtMs !== null && nowMs < vira) endsAtMs = Math.min(endsAtMs, vira)
  return { endsAtMs, percentOff: monthlyFirstMonthPercentAt(endsAtMs !== null && nowMs >= endsAtMs ? endsAtMs - 1 : nowMs), campaign }
}
/** Starter, Creator e Studio. Business, Autopilot e Autopilot Lite não. */
export function monthlyFirstMonthCoversTier(tier: string): boolean { return TIERS_DO_MENSAL.includes(tier) }

export type MonthlyFirstMonthReason =
  | 'applied'
  | 'switch_off'
  | 'plan_shape'
  | 'signed_out'
  | 'already_paid'
  | 'window_closed'
  | 'card_trial'
  | 'private_promo'
  | 'affiliate_offer'
  | 'other_discount'
  | 'used_before'
  | 'coupon_unavailable'

export type MonthlyFirstMonthDecision = {
  apply: boolean
  reason: MonthlyFirstMonthReason
  endsAtMs: number | null
  /** O percentual desta janela: o de agora, se ela está aberta; o que valia, se ela já acabou. */
  percentOff: number
  /** A oferta com data que decidiu (é ela que escolhe o cupom). null = as 3 h da conta nova. */
  campaign: MonthlyFirstMonthCampaign | null
}

/**
 * A decisão do checkout, com a conta já lida no servidor. A ordem dos motivos é a ordem da verificação (o 1º que falha é o que vai para o evento).
 * `affiliateOfferWins`: o desconto de parceiro vale nesta compra (Creator/Studio mensal com link de parceiro) — ele vence.
 * `otherDiscount`: a sessão já tem outro desconto (código pedido, oferta privada…) — nunca empilha.
 * `usedBefore`: esta conta já tem uma assinatura com o carimbo MONTHLY_FIRST_MONTH_MARKER.
 */
export function monthlyFirstMonthDecision(input: {
  live: boolean
  tier: string
  isAnnual: boolean
  signedIn: boolean
  accountCreatedAt: unknown
  hasPaid: boolean | null | undefined
  nowMs: number
  wantsTrial?: boolean
  privatePromo?: boolean
  affiliateOfferWins?: boolean
  otherDiscount?: boolean
  usedBefore?: boolean
}): MonthlyFirstMonthDecision {
  const janela = janelaDoPrimeiroMes(input.accountCreatedAt, input.nowMs)
  const comData = janela.campaign !== null
  const nao = (reason: MonthlyFirstMonthReason): MonthlyFirstMonthDecision => ({ apply: false, reason, ...janela })
  if (input.live !== true) return nao('switch_off')
  if (input.isAnnual !== false || !monthlyFirstMonthCoversTier(input.tier)) return nao('plan_shape')
  if (input.signedIn !== true && !comData) return nao('signed_out')
  if (input.hasPaid === true) return nao('already_paid')
  if (!comData && !annualWelcomeOpen({ accountCreatedAt: input.accountCreatedAt, hasPaid: input.hasPaid, nowMs: input.nowMs })) return nao('window_closed')
  if (input.wantsTrial === true) return nao('card_trial')
  if (input.privatePromo === true) return nao('private_promo')
  if (input.affiliateOfferWins === true) return nao('affiliate_offer')
  if (input.otherDiscount === true) return nao('other_discount')
  if (input.usedBefore === true) return nao('used_before')
  return { apply: true, reason: 'applied', ...janela }
}

/**
 * Para as telas (/pricing e caixa de presente): a janela desta conta está aberta? Mesma régua do checkout, sem o que só a compra sabe
 * (parceiro, cupom, assinatura anterior — esses o checkout confere e, se for o caso, cobra cheio). null = nada na tela.
 */
export function monthlyFirstMonthWindow(input: {
  live: boolean
  signedIn: boolean
  accountCreatedAt: unknown
  hasPaid: boolean | null | undefined
  nowMs: number
}): { endsAtMs: number; percentOff: number; campaign: MonthlyFirstMonthCampaign | null } | null {
  const d = monthlyFirstMonthDecision({ ...input, tier: 'basic', isAnnual: false })
  return d.apply && d.endsAtMs !== null ? { endsAtMs: d.endsAtMs, percentOff: d.percentOff, campaign: d.campaign } : null
}

/**
 * O que uma tela pode acreditar da resposta de /api/offers/annual-welcome: até quando, quanto e se é a oferta de janeiro. A rota só manda o percentual em
 * janeiro; sem ele, vale o de sempre. null = nada na tela.
 */
export type MonthlyFirstMonthAnswer = { nowMs: number; endsAtMs: number; percentOff: number; january: boolean }
export function monthlyFirstMonthAnswer(j: { nowMs?: unknown; monthlyOffer?: unknown; monthlyEndsAtMs?: unknown; monthlyPercentOff?: unknown; monthlyCampaign?: unknown } | null | undefined): MonthlyFirstMonthAnswer | null {
  if (!j || j.monthlyOffer !== MONTHLY_FIRST_MONTH_OFFER_KIND || typeof j.nowMs !== 'number' || typeof j.monthlyEndsAtMs !== 'number') return null
  return { nowMs: j.nowMs, endsAtMs: j.monthlyEndsAtMs, percentOff: typeof j.monthlyPercentOff === 'number' ? j.monthlyPercentOff : MONTHLY_FIRST_MONTH_PERCENT_OFF, january: j.monthlyCampaign === 'january' }
}

/** O 1º mês na moeda dada: o preço menos o percentual, arredondado ao centavo, como a Stripe calcula um cupom percent_off. 900 a 30% → 630 · 4490 a 30% → 3143 · 900 a 50% → 450. */
export function monthlyFirstMonthMinor(fullMinor: number, percentOff: number): number {
  const cheio = Math.max(0, Math.round(fullMinor))
  return cheio - Math.round((cheio * percentOff) / 100)
}

/** O cupom que serve: válido, com este percentual, só a 1ª fatura, sem valor fixo e sem restrição de produto. Qualquer outra coisa com este id não é usada. */
export function monthlyFirstMonthCouponAccepts(coupon: {
  deleted?: boolean | void
  valid?: boolean
  percent_off?: number | null
  amount_off?: number | null
  duration?: string
  applies_to?: { products?: string[] } | null
} | null | undefined, percentOff: number): boolean {
  return Boolean(coupon) && coupon!.deleted !== true && coupon!.valid === true && coupon!.percent_off === percentOff &&
    coupon!.duration === 'once' && !coupon!.amount_off && !coupon!.applies_to?.products?.length
}

/** Carimbo na sessão E na assinatura (a assinatura é o que impede um 2º uso). Nada de `intro`: o grant do 1º mês é o do plano. */
export function monthlyFirstMonthStamp(endsAtMs: number): Record<string, string> {
  return { [MONTHLY_FIRST_MONTH_MARKER]: '1', [MONTHLY_FIRST_MONTH_ENDS_AT_KEY]: new Date(endsAtMs).toISOString() }
}

/** Uma assinatura desta conta já usou a oferta? */
export function monthlyFirstMonthUsedBy(subscriptions: ReadonlyArray<{ metadata?: Record<string, string> | null }>): boolean {
  return subscriptions.some((s) => s.metadata?.[MONTHLY_FIRST_MONTH_MARKER] === '1')
}

/**
 * A página da Stripe com o desconto não passa do fim da janela: expira no fim dela, nunca antes de 40 min da abertura do balde de 5 min
 * (a Stripe exige ≥ 30 min da criação; o balde abre até 5 min antes e sobra folga para a latência) e nunca depois do prazo normal. Determinístico no balde, como o prazo normal (a chave de idempotência inclui o prazo).
 */
export function monthlyFirstMonthSessionExpiresAt(input: { defaultExpiresAtSec: number; endsAtMs: number; bucketStartSec: number }): number {
  const piso = input.bucketStartSec + 40 * 60
  const fimDaJanela = Math.ceil(input.endsAtMs / 1000)
  return Math.min(input.defaultExpiresAtSec, Math.max(fimDaJanela, piso))
}

/** A frase do 1º mês na página da Stripe: o desconto e o preço depois dele. */
export function monthlyFirstMonthSubmitLine(thenPriceLabel: string, percentOff: number): string {
  return `${percentOff}% off your first month, then ${thenPriceLabel}/month.`
}

/** A janela acabou há pouco (até 1 h: quem abriu o /pricing no fim da janela e clicou depois) e a pessoa escolheu um mensal: a página da Stripe diz que este é o preço normal. */
export const MONTHLY_FIRST_MONTH_ENDED_NOTICE_MS = 60 * 60 * 1000
export function monthlyFirstMonthEndedNotice(percentOff: number): string {
  return `Your ${percentOff}% off the first month has ended — this is the regular price.`
}
export function monthlyFirstMonthJustEnded(d: MonthlyFirstMonthDecision, nowMs: number): boolean {
  return d.reason === 'window_closed' && d.endsAtMs !== null && nowMs >= d.endsAtMs && nowMs - d.endsAtMs < MONTHLY_FIRST_MONTH_ENDED_NOTICE_MS
}
