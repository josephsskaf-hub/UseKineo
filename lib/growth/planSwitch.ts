// KINEO-TROCA-DE-PLANO-2026-09-09 — o lado do cliente da troca de plano.
// Usado pelo /pricing (PricingClient) e pelos cards do app (PricingCards):
// quem já assina não vai ao checkout (que recusa uma segunda assinatura);
// vê "Current plan" no seu e "Switch to X" nos outros, e a troca acontece
// por /api/stripe/change-plan.
export type SwitchableTier = 'starter' | 'basic' | 'pro'
// KINEO-TROCA-BUSINESS-2026-10-10 — o Business (US$ 84) também troca sem cancelar, com regra própria de dinheiro
// (rota /api/stripe/change-plan + lib/billing/trocaBusiness.ts): descer dele vale na renovação. Subir é igual em todos os
// planos (SUBIDA-MES-NOVO-2612): cobra hoje e começa um mês novo. SwitchableTier continua sendo a escada dos 3 cartões
// (mapas Record<SwitchableTier, …> dependem disso); PlanSwitchTier é o que a troca aceita.
export type PlanSwitchTier = SwitchableTier | 'business'

export type PlanSwitchState = {
  subscribed: boolean
  tier: PlanSwitchTier | null
  status: 'trialing' | 'active' | null
  /** TROCA-SOBE-E-DESCE-2612 — a assinatura que esta tela mostra. O pedido de troca volta com ela: se a conta já está em outra, nada é feito e a tela pede nova confirmação. */
  ref?: string | null
}

export const PLAN_SWITCH_EMPTY: PlanSwitchState = { subscribed: false, tier: null, status: null }

export async function fetchPlanSwitchState(): Promise<PlanSwitchState> {
  try {
    const res = await fetch('/api/stripe/change-plan', { cache: 'no-store' })
    if (!res.ok) return PLAN_SWITCH_EMPTY
    const data = (await res.json()) as Partial<PlanSwitchState> & { subscription_ref?: string | null }
    if (!data.subscribed || !data.tier) return PLAN_SWITCH_EMPTY
    return { subscribed: true, tier: data.tier, status: data.status === 'trialing' ? 'trialing' : 'active', ref: data.subscription_ref ?? null }
  } catch {
    return PLAN_SWITCH_EMPTY
  }
}

export function planSwitchLabel(state: PlanSwitchState, tier: PlanSwitchTier, planName: string): string | null {
  if (!state.subscribed) return null
  if (state.tier === tier) return 'Current plan'
  return `Switch to ${planName}`
}

// TROCA-SOBE-E-DESCE-2612 — a confirmação diz os créditos que o servidor vai dar, nunca uma conta da tela: o que já entrou neste mês pago não entra de novo. As frases estão nas línguas do catálogo
// (lib/ui/refinementCopy.json e lib/ui/interface/he.ts).
// SUBIDA-MES-NOVO-2612 — quem sobe paga hoje e começa um mês novo: a pergunta diz o valor de hoje e a nova data, da prévia da própria Stripe, os créditos que entram e com quantos ela fica.
// DESCONTO-DA-SUBIDA-2712 — e o motivo do valor, em uma linha: o que sobrou do plano atual sai do preço, pelos créditos ou pelos dias, o que for menor. A linha diz qual dos dois foi, e quanto.
export const PLAN_SWITCH_COPY = {
  upgrade: 'Switch to {plan}? You pay {today} today and get +{credits} credits now, {total} in total. Your new month starts today, and the next payment is {price} on {date}.',
  offPart: 'You used {used} of {quota} credits this month, so we take off the unused part: {off}.',
  offNone: 'You used all {quota} credits this month, so there is nothing to take off.',
  offDays: 'We take off the days left in your current month: {off}.',
  finish: 'Finish your switch to {plan}? It was already paid, so nothing is charged now. You get +{credits} credits.',
  plain: 'Switch to {plan} for {price}/month? It takes effect now, and the price difference is prorated on your next invoice.',
  alreadyGiven: 'Your plan credits for this month were already added. New ones come at your next renewal.',
  keep: 'You keep the credits you have.',
} as const

export type PlanSwitchCredits = { direction: 'upgrade' | 'downgrade'; creditsToday: number; /** A subida: o que ela cobra hoje, e a nova data. */ upgrade?: BusinessSwitchPreview | null }

/** `credits` = a prévia do servidor (previewPlanSwitch). No teste a troca não dá crédito, e a frase não fala deles. */
export function planSwitchConfirmText(state: PlanSwitchState, planName: string, monthlyUsd: string, credits: PlanSwitchCredits | null = null, ui: (text: string) => string = (text) => text): string {
  if (state.status === 'trialing') return `Switch to ${planName} (${monthlyUsd}/month)? Your $1 trial continues; from day 8 you pay ${monthlyUsd}/month for ${planName}.`
  if (credits?.upgrade) return businessSwitchConfirmText(credits.upgrade, planName, ui)
  const text = fill(ui(PLAN_SWITCH_COPY.plain), { plan: planName, price: monthlyUsd })
  return credits ? `${text} ${ui(credits.direction === 'upgrade' && credits.creditsToday === 0 ? PLAN_SWITCH_COPY.alreadyGiven : PLAN_SWITCH_COPY.keep)}` : text
}

/** Preenche {chave} sem regex: um "$" no preço nunca vira retrovisor de replace. */
const fill = (template: string, vars: Record<string, string | number>): string => Object.entries(vars).reduce((text, [key, value]) => text.split(`{${key}}`).join(String(value)), template)

/** TROCA-BONITA-2712 — o que a pergunta mostra, já em números, para quem a desenha: o plano de onde a pessoa sai, o novo e a prévia do servidor. Sem prévia (descer, teste), a pergunta é só o texto. */
export type PlanSwitchAsked = { from: PlanSwitchTier | null; to: PlanSwitchTier; planName: string; preview: BusinessSwitchPreview | null }
/** Quem pergunta: a caixa do navegador, com o texto, ou a caixa do site (components/pricing/TrocaDePlano2712.tsx), com os números. Uma promessa espera a pessoa decidir. */
export type PlanSwitchConfirm = (text: string, asked: PlanSwitchAsked) => boolean | Promise<boolean>
/** Como uma troca acabou. */
export type PlanSwitchOutcome = Awaited<ReturnType<typeof confirmAndSwitchPlan>> | Awaited<ReturnType<typeof confirmAndSwitchBusiness>>

/** O que a pessoa confirmou: a assinatura, o plano de onde sai, os créditos e a cobrança de hoje que a tela mostrou. `resume` = só terminar uma troca que a Stripe já fez, sem pedir nada novo a ela. */
export async function switchPlan(
  tier: SwitchableTier,
  confirmed: { ref?: string | null; from?: PlanSwitchTier | null; credits?: number | null; charge?: unknown; resume?: boolean } = {},
): Promise<{ ok: true; tier: SwitchableTier; credits: number } | { ok: false; error: string; tier?: SwitchableTier }> {
  try {
    const res = await fetch('/api/stripe/change-plan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tier, subscription_ref: confirmed.ref ?? undefined, from: confirmed.from ?? undefined, credits: confirmed.credits ?? undefined, charge: confirmed.charge, resume: confirmed.resume || undefined }),
    })
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; tier?: SwitchableTier; credits?: number }
    if (res.ok && data.ok && data.tier) return { ok: true, tier: data.tier, credits: Number(data.credits ?? 0) }
    return { ok: false, error: data.error ?? `http_${res.status}`, tier: data.tier }
  } catch {
    return { ok: false, error: 'network' }
  }
}

export function planSwitchErrorText(error: string): string {
  switch (error) {
    case 'annual_needs_support': return 'Annual plans are switched by support — email us and we do it the same day.'
    case 'paypal_subscription': return 'Your subscription is on PayPal — email us to switch plans.'
    case 'same_plan': return 'That is already your plan.'
    case 'no_subscription': return 'No active subscription found on this account.'
    // KINEO-TROCA-BUSINESS-2026-10-10 — os motivos da troca do Business (o anual continua pelo suporte, com o motivo certo)
    case 'business_annual_needs_support': return 'Business is billed monthly only. Your plan is annual, so support moves it for you — email support@usekineo.com, no need to cancel.'
    case 'business_after_trial': return 'Business starts after your trial: switch once your first monthly payment goes through.'
    case 'payment_failed': return 'Your card was declined. Nothing changed — update your card in Manage billing and try again.' // SUBIDA-MES-NOVO-2612 — a frase que já está em todas as línguas
    case 'subscription_canceling': return 'Your plan is set to cancel at the end of this period. Resume it in Manage billing before switching.'
    case 'payment_needs_support':
    case 'currency_needs_support':
    case 'schedule_needs_support': return 'This subscription needs a hand from support to switch — email support@usekineo.com and we do it the same day.'
    // TROCA-DE-PLANO-SALDO-2612 — a Stripe trocou e a conta não gravou: o mesmo clique termina, sem nova cobrança (rota /api/stripe/change-plan)
    case 'account_update_pending': return 'Your subscription was switched, but your account has not updated yet. Press the same button again to finish it. You will not be charged twice.'
    // TROCA-SOBE-E-DESCE-2612 — a conta já não é a que a tela mostrava: nada para repetir. A tela lê de novo (planSwitchNeedsRefresh) e a próxima troca é outra confirmação
    case 'subscription_changed': return 'The subscription on your account changed, so this switch was not applied to it. Check your plan before you switch again. If you see two subscriptions, email support@usekineo.com.'
    case 'renewal_in_progress': return 'Your plan is renewing right now, so nothing was changed. Try again in about an hour, after the monthly payment goes through and your new credits are added.' // SUBIDA-MES-NOVO-2612
    case 'confirm_again': return 'Your plan changed after this page was opened, so nothing was done now. Check the plan and confirm again.'
    default: return 'Could not switch the plan right now. Nothing was changed — please try again.'
  }
}

/** Depois destes erros a tela está velha: ela lê o estado de novo antes de oferecer outra troca. */
export const planSwitchNeedsRefresh = (error: string): boolean => error === 'subscription_changed' || error === 'confirm_again' || error === 'same_plan'

/**
 * TROCA-SOBE-E-DESCE-2612 — a troca entre Starter, Creator e Studio inteira para a tela: prévia do servidor → confirmação com os números → troca.
 * `unfinished` = o plano de uma tentativa que trocou a assinatura e não gravou a conta. Apertar o mesmo botão só termina aquela: sem nova pergunta, e sem pedir nada novo à Stripe.
 */
export async function confirmAndSwitchPlan(input: {
  state: PlanSwitchState
  tier: SwitchableTier
  planName: string
  monthlyUsd: string
  unfinished: SwitchableTier | null
  ui: (text: string) => string
  confirm: PlanSwitchConfirm
  onConfirmed?: () => void
}): Promise<{ status: 'cancelled' } | { status: 'done'; tier: SwitchableTier; credits: number } | { status: 'error'; error: string; unfinished: SwitchableTier | null }> {
  const { state, tier } = input
  const resume = input.unfinished === tier
  let credits: number | null = null
  let charge: unknown
  if (!resume) {
    const preview = state.status === 'trialing' ? null : await previewPlanSwitch(tier, state.ref)
    if (preview && !preview.ok) return { status: 'error', error: preview.error, unfinished: null }
    const asked: PlanSwitchAsked = { from: state.tier, to: tier, planName: input.planName, preview: preview?.upgrade ?? null }
    if (!(await input.confirm(planSwitchConfirmText(state, input.planName, input.monthlyUsd, preview, input.ui), asked))) return { status: 'cancelled' }
    credits = preview ? preview.creditsToday : null
    charge = preview?.upgrade?.charge
    input.onConfirmed?.()
  }
  const result = await switchPlan(tier, { ref: state.ref, from: state.tier, credits, charge, resume })
  if (result.ok) return { status: 'done', tier: result.tier, credits: result.credits }
  return { status: 'error', error: result.error, unfinished: unfinishedAfter(result, resume ? tier : null) }
}

/** O plano que ficou por terminar depois de um erro da troca. Um erro passageiro não apaga o que já estava por terminar. */
export function unfinishedAfter(result: { error: string; tier?: SwitchableTier }, before: SwitchableTier | null): SwitchableTier | null {
  if (result.error === 'account_update_pending') return result.tier ?? before
  return planSwitchNeedsRefresh(result.error) ? null : before
}

// ═══ KINEO-TROCA-BUSINESS-2026-10-10 — a prévia do que muda no dinheiro: toda subida, e a descida do Business ════════

export type BusinessSwitchPreview = {
  direction: 'upgrade' | 'downgrade'
  /** TROCA-SOBE-E-DESCE-2612 — o plano de onde o servidor contou a troca. Volta na confirmação, junto com os créditos. */
  from?: string | null
  /** TROCA-SOBE-E-DESCE-2612 — a subida já foi cobrada numa tentativa de antes, e só falta a conta acompanhar. */
  alreadyPaid?: boolean
  /** TROCA-SOBE-E-DESCE-2612 — a cobrança de hoje como o servidor a mandou. Volta igual na confirmação, e ele só cobra se ela ainda for essa. */
  charge?: unknown
  currency: string
  /** O que a Stripe cobra AGORA (o plano novo menos o que sobrou do atual; 0 na descida). */
  chargedNowMinor: number
  /** O preço mensal do plano de destino. */
  monthlyMinor: number
  /** Subida: créditos que entram com o pagamento de hoje, e o saldo com eles. Descida: 0. */
  creditsAfterPayment: number
  creditsTotal?: number
  /** Subida: a nova data de renovação. */
  renewsAt?: string | null
  /** Subida: o que sai do preço de hoje, se a conta foi pelos créditos ou pelos dias, e quantos créditos do plano ela usou neste mês. */
  off?: { minor: number; by: 'credits' | 'days'; used: number; quota: number } | null
  /** Descida: a cota mensal do plano novo, a partir da renovação. */
  creditsPerMonth: number
  /** Descida: quando o plano novo começa (fim do período pago). */
  effectiveAt: string | null
}

/** "$37.42" · "R$ 199,90" — sem depender de lib de preço (este módulo roda cru no guardião). */
export function switchMoneyLabel(currency: string, minor: number): string {
  const value = (Math.max(0, Math.round(minor)) / 100).toFixed(2)
  return String(currency).toLowerCase() === 'brl' ? `R$ ${value.replace('.', ',')}` : `$${value}`
}

export function switchDateLabel(iso: string | null): string {
  const t = iso ? Date.parse(iso) : NaN
  if (!Number.isFinite(t)) return 'the end of your current billing period'
  return new Date(t).toLocaleDateString((typeof document !== 'undefined' && document.documentElement?.lang) || 'en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** POST { tier, preview: true }: o que a troca faria, sem trocar nada. */
async function askPreview(tier: PlanSwitchTier, ref: string | null | undefined): Promise<{ ok: true; direction: 'upgrade' | 'downgrade'; data: Record<string, unknown> } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/stripe/change-plan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tier, preview: true, subscription_ref: ref ?? undefined }),
    })
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
    if (!res.ok || data.ok !== true || (data.direction !== 'upgrade' && data.direction !== 'downgrade')) {
      return { ok: false, error: typeof data.error === 'string' ? data.error : `http_${res.status}` }
    }
    return { ok: true, direction: data.direction, data }
  } catch {
    return { ok: false, error: 'network' }
  }
}

/** TROCA-SOBE-E-DESCE-2612 — os créditos que a troca entre Starter, Creator e Studio dá hoje, contados pelo servidor. */
export async function previewPlanSwitch(tier: SwitchableTier, ref?: string | null): Promise<({ ok: true } & PlanSwitchCredits) | { ok: false; error: string }> {
  const asked = await askPreview(tier, ref)
  if (!asked.ok) return asked
  const creditsToday = asked.data.credits_today
  if (typeof creditsToday !== 'number' || !Number.isFinite(creditsToday)) return { ok: false, error: 'preview_failed' }
  const subida = asked.data.charge || asked.data.already_paid === true
  return { ok: true, direction: asked.direction, creditsToday: Math.max(0, Math.floor(creditsToday)), upgrade: subida ? previewOf(asked.data, asked.direction) : null }
}

function previewOf(data: Record<string, unknown>, direction: 'upgrade' | 'downgrade'): BusinessSwitchPreview {
  const credits = Number(data.credits_today ?? 0)
  return {
    direction,
    from: typeof data.from === 'string' ? data.from : null,
    alreadyPaid: data.already_paid === true,
    charge: data.charge,
    currency: typeof data.currency === 'string' ? data.currency : 'usd',
    chargedNowMinor: Number(data.charged_now_minor ?? 0),
    monthlyMinor: Number(data.monthly_minor ?? 0),
    creditsAfterPayment: credits,
    creditsTotal: credits + Number(data.credits_now ?? 0),
    renewsAt: typeof data.renews_at === 'string' ? data.renews_at : null,
    off: Number(data.credits_quota) > 0 ? { minor: Number(data.discount_minor ?? 0), by: data.discount_by === 'days' ? 'days' : 'credits', used: Number(data.credits_used ?? 0), quota: Number(data.credits_quota) } : null,
    creditsPerMonth: Number(data.credits_per_month ?? 0),
    effectiveAt: typeof data.effective_at === 'string' ? data.effective_at : null,
  }
}

/** A prévia da troca de ou para o Business. */
export async function previewBusinessSwitch(tier: PlanSwitchTier, ref?: string | null): Promise<{ ok: true; preview: BusinessSwitchPreview } | { ok: false; error: string }> {
  const asked = await askPreview(tier, ref)
  return asked.ok ? { ok: true, preview: previewOf(asked.data, asked.direction) } : asked
}

/** Por que o valor de hoje é esse: usou tudo, os dias que faltam, ou os créditos que sobraram. null = não há o que explicar. A pergunta em texto e a caixa do site leem daqui. */
export function switchOffReason(preview: BusinessSwitchPreview): (typeof PLAN_SWITCH_COPY)['offPart' | 'offNone' | 'offDays'] | null {
  const off = preview.alreadyPaid ? null : preview.off, usedAll = off?.by === 'credits' && off.used >= off.quota
  if (!off || (off.minor <= 0 && !usedAll)) return null // nada a tirar por outro motivo (um mês que saiu de graça, por exemplo): só o preço
  return usedAll ? PLAN_SWITCH_COPY.offNone : off.by === 'days' ? PLAN_SWITCH_COPY.offDays : PLAN_SWITCH_COPY.offPart
}

/** A confirmação mostra o que muda no dinheiro e nos créditos — e QUANDO cada coisa acontece. */
export function businessSwitchConfirmText(preview: BusinessSwitchPreview, planName: string, ui: (text: string) => string = (text) => text): string {
  const monthly = switchMoneyLabel(preview.currency, preview.monthlyMinor)
  if (preview.alreadyPaid || preview.direction === 'upgrade') {
    const text = fill(ui(preview.alreadyPaid ? PLAN_SWITCH_COPY.finish : PLAN_SWITCH_COPY.upgrade), {
      plan: planName, price: monthly, today: switchMoneyLabel(preview.currency, preview.chargedNowMinor), credits: preview.creditsAfterPayment, total: preview.creditsTotal ?? preview.creditsAfterPayment, date: switchDateLabel(preview.renewsAt ?? null),
    })
    const why = switchOffReason(preview), off = preview.off
    return why && off ? `${text}\n\n${fill(ui(why), { used: off.used, quota: off.quota, off: switchMoneyLabel(preview.currency, off.minor) })}` : text
  }
  return `Switch to ${planName} (${monthly}/month)? Nothing is charged today. You keep Business and your credits until ${switchDateLabel(preview.effectiveAt)}; from then on you pay ${monthly}/month and get ${preview.creditsPerMonth} credits a month.`
}

export function businessSwitchDoneText(preview: BusinessSwitchPreview, planName: string, credits: number | null = null): string {
  if (preview.direction === 'upgrade') return `Done — you are now on ${planName}.${credits === null ? '' : ` Credits: ${credits}.`}`
  return `Done — you move to ${planName} on ${switchDateLabel(preview.effectiveAt)}. Until then you keep Business.`
}

/** A troca do Business inteira para a tela: prévia → confirmação com os números → troca. */
export async function confirmAndSwitchBusiness(input: {
  tier: PlanSwitchTier
  planName: string
  /** A assinatura que a tela mostra (PlanSwitchState.ref). */
  ref?: string | null
  ui?: (text: string) => string
  confirm: PlanSwitchConfirm
}): Promise<{ status: 'cancelled' } | { status: 'done'; tier: PlanSwitchTier; notice: string; /** null = o servidor não disse o saldo. */ credits: number | null } | { status: 'error'; error: string; notice: string }> {
  const failed = (error: string) => ({ status: 'error' as const, error, notice: planSwitchErrorText(error) })
  const pv = await previewBusinessSwitch(input.tier, input.ref)
  if (!pv.ok) return failed(pv.error)
  const asked: PlanSwitchAsked = { from: (pv.preview.from ?? null) as PlanSwitchTier | null, to: input.tier, planName: input.planName, preview: pv.preview }
  if (!(await input.confirm(businessSwitchConfirmText(pv.preview, input.planName, input.ui), asked))) return { status: 'cancelled' }
  try {
    const res = await fetch('/api/stripe/change-plan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      // TROCA-SOBE-E-DESCE-2612 — o que a pessoa leu vai junto: de qual plano, quantos créditos e quanto paga hoje. Se já não é isso, o servidor não faz nada e pede nova confirmação.
      body: JSON.stringify({ tier: input.tier, subscription_ref: input.ref ?? undefined, from: pv.preview.from ?? undefined, credits: pv.preview.creditsAfterPayment, charge: pv.preview.charge, effective_at: pv.preview.effectiveAt ?? undefined }),
    })
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; tier?: PlanSwitchTier; credits?: number }
    const credits = typeof data.credits === 'number' ? data.credits : null
    if (res.ok && data.ok && data.tier) return { status: 'done', tier: data.tier, notice: businessSwitchDoneText(pv.preview, input.planName, credits), credits }
    return failed(data.error ?? `http_${res.status}`)
  } catch {
    return failed('network')
  }
}
