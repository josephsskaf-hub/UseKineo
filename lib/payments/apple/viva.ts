// KINEO-COMPRA-APPLE-2312 — a chave da compra pela Apple e a pergunta "esta conta já paga pela Apple?".
// Chave desligada = nenhuma leitura das tabelas novas.
import { isCourtesyLevel } from '@/lib/courtesy' // KINEO-COMPRA-APPLE-2712
import { applePurchaseEnabled } from './chave'
export { applePurchaseEnabled }

export const APPLE_ALREADY_SUBSCRIBED = 'You already subscribe through Apple. Manage your plan in your iPhone Settings, under Subscriptions.'

const DIA = 86_400_000
/** Espelho de public.apple_sub_alive: 'active' tem 7 dias de folga para o aviso de renovação chegar. */
export const APPLE_ACTIVE_SLACK_MS = 7 * DIA

export type AppleSubState = { status: string; expires_at: string; grace_until: string | null }

export function appleSubAlive(sub: AppleSubState, nowMs: number): boolean {
  const fim = Date.parse(sub.expires_at)
  const carencia = sub.grace_until ? Date.parse(sub.grace_until) : fim
  if (!Number.isFinite(fim)) return false
  if (sub.status === 'active') return fim + APPLE_ACTIVE_SLACK_MS > nowMs
  if (sub.status === 'grace') return Math.max(fim, Number.isFinite(carencia) ? carencia : fim) > nowMs
  if (sub.status === 'retry') return fim > nowMs
  return false
}

type Leitor = { from: (table: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any
type Servidor = Leitor & { rpc: (nome: string, args: Record<string, unknown>) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

export async function servidorDaApple(): Promise<Servidor | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  const { createClient } = await import('@supabase/supabase-js')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

async function lerViva(banco: Leitor, userId: string, nowMs: number): Promise<boolean> {
  const { data, error } = await banco
    .from('apple_subscriptions')
    .select('status, expires_at, grace_until')
    .eq('user_id', userId)
    .in('status', ['active', 'grace', 'retry'])
  if (error) throw new Error(error.message)
  return ((data ?? []) as AppleSubState[]).some((sub) => appleSubAlive(sub, nowMs))
}

/**
 * Reenvio da ativação da Stripe ou da Dodo: a conta já tem ESTE vínculo e está paga, mas o plano gravado é outro. Com a Apple viva é o gatilho do
 * banco segurando o maior plano, então a concessão já foi feita. Leitura que falha lança: na dúvida, quem cobra reenvia, e nada soma duas vezes.
 */
export async function applePlanOnTop(admin: unknown, userId: string, row: { sameSubscription: boolean; isPro: unknown }): Promise<boolean> {
  if (!applePurchaseEnabled() || !row.sameSubscription || row.isPro !== true) return false
  return lerViva(admin as Leitor, userId, Date.now())
}

/** true = tem assinatura viva da Apple. Leitura que falha não fecha o caixa: devolve false e registra no log. */
export async function hasLiveAppleSubscription(userId: string, leitor?: Leitor | null, nowMs: number = Date.now()): Promise<boolean> {
  if (!applePurchaseEnabled()) return false
  try {
    const banco = leitor === undefined ? await servidorDaApple() : leitor
    if (!banco) return false
    return await lerViva(banco, userId, nowMs)
  } catch (error) {
    console.error('[apple] live subscription lookup failed:', error instanceof Error ? error.message : 'unknown')
    return false
  }
}

/** O que diz se uma conta com plano paga por ele no site. */
export type ContaQuePaga = { is_pro?: unknown; stripe_subscription_id?: unknown; paypal_subscription_id?: unknown; dodo_subscription_id?: unknown; paddle_subscription_id?: unknown }
/** KINEO-COMPRA-APPLE-2712 — tem plano de cortesia e não paga: nenhum caixa a ligou (is_pro) e nenhuma assinatura está anotada. Sem ler a conta, ou com qualquer vínculo, paga no site, como sempre. */
const soCortesia = (plan: string, conta: ContaQuePaga | null | undefined): boolean =>
  isCourtesyLevel(plan) && !!conta && conta.is_pro !== true && !conta.stripe_subscription_id && !conta.paypal_subscription_id && !conta.dodo_subscription_id && !conta.paddle_subscription_id

/** Quem cobra esta conta, para o app: 'apple', 'site' (plano pago por fora da Apple) ou null (não paga: conta grátis ou plano de cortesia). Nenhuma tela do site lê isto. */
export async function billingSource(userId: string, plan: string | null, conta?: Promise<ContaQuePaga | null>): Promise<'apple' | 'site' | null> {
  if (await hasLiveAppleSubscription(userId)) return 'apple'
  return plan && plan !== 'free' && !soCortesia(plan, await conta) ? 'site' : null
}
