// KINEO-COMPRA-APPLE-2312 — a chave da compra pela Apple e a pergunta "esta conta já paga pela Apple?".
// Chave desligada = nenhuma leitura das tabelas novas.
import { CREDITO_POR_SEGUNDO_2701_LIGADO } from '../../credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

export const APPLE_ALREADY_SUBSCRIBED = 'You already subscribe through Apple. Manage your plan in your iPhone Settings, under Subscriptions.'

const DIA = 86_400_000
/** Espelho de public.apple_sub_alive: 'active' tem 7 dias de folga para o aviso de renovação chegar. */
export const APPLE_ACTIVE_SLACK_MS = 7 * DIA

/**
 * KINEO-CREDITO-POR-SEGUNDO-2612 — a compra pela Apple ainda não foi fechada para a conta por segundo: docs/semana-3/APPLE-ANTES-DE-LIGAR-2612.md. Enquanto for false, a chave do ambiente não a liga
 * num site que vende por segundo, em data nenhuma. Só vira true junto com o que o documento pede.
 */
export const APPLE_COM_SEGUNDO_PRONTA: boolean = false

export function applePurchaseEnabled(): boolean {
  return process.env.KINEO_APPLE_PURCHASE === 'enabled' && (APPLE_COM_SEGUNDO_PRONTA || !CREDITO_POR_SEGUNDO_2701_LIGADO)
}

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

async function leitorDoServidor(): Promise<Leitor | null> {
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
    const banco = leitor === undefined ? await leitorDoServidor() : leitor
    if (!banco) return false
    return await lerViva(banco, userId, nowMs)
  } catch (error) {
    console.error('[apple] live subscription lookup failed:', error instanceof Error ? error.message : 'unknown')
    return false
  }
}

/** Quem cobra esta conta, para o app: 'apple', 'site' (plano pago por fora da Apple) ou null (sem plano pago). */
export async function billingSource(userId: string, plan: string | null): Promise<'apple' | 'site' | null> {
  if (await hasLiveAppleSubscription(userId)) return 'apple'
  return plan && plan !== 'free' ? 'site' : null
}
