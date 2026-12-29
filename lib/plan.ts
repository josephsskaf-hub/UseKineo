// Push #087 — single source of truth for "what plan tier is this user on?"
import { retryOwnReadOnSkew } from '@/lib/jwtSkewFallback'
// used by server routes (gating Cinematic/Runway to Pro) and the client
// (locking the Cinematic card and upgrade prompts).
//
// Reads from public.profiles. The schema has both `plan` (TEXT — 'free'
// | 'basic' | 'pro') and `is_pro` (BOOLEAN). We trust `plan` first; if
// the column is missing or empty we fall back to `is_pro`, then to a
// credit-balance heuristic so the gate degrades gracefully on legacy
// rows that pre-date the plan column.

import type { SupabaseClient } from '@supabase/supabase-js'

export type PlanTier = 'free' | 'basic' | 'pro'

export interface PlanInfo {
  tier: PlanTier
  isPro: boolean
  // Keep the legacy free fallback distinguishable from a verified free account.
  planReadFailed?: true
}

// Fallback thresholds for legacy rows that have no `plan` and no `is_pro`
// signal. Tuned to the new 50/100 grant model: Pro grants 100, Basic
// grants 50, Free starts at 1. Anyone with >50 credits must be Pro
// (Basic can't exceed its grant). Anyone with >2 credits is at least Basic
// (Free maxes out at 1).
const PRO_CREDIT_THRESHOLD = 51
const BASIC_CREDIT_THRESHOLD = 3

export async function fetchUserPlan(
  supabase: SupabaseClient,
  userId: string,
): Promise<PlanInfo> {
  let { data, error } = await supabase
    .from('profiles')
    .select('plan, is_pro, video_credits')
    .eq('id', userId)
    .single()

  // KINEO-JWT-SKEW-2026-08-28 — "defaulting to free" é o pior fallback
  // possível durante o skew de relógio do Supabase (PGRST303): em 28/08 o
  // PRÓPRIO FUNDADOR, plano pago, abriu o app e foi tratado como free porque
  // esta função engoliu o erro de JWT e devolveu free. Antes de degradar,
  // tenta a mesma leitura pela chave de serviço (id já verificado pelo
  // chamador via auth.getUser). Racional em lib/jwtSkewFallback.ts.
  if (error) {
    const rescued = await retryOwnReadOnSkew(error, 'plan', (admin) =>
      admin.from('profiles').select('plan, is_pro, video_credits').eq('id', userId).single(),
    )
    if (rescued) { data = rescued as typeof data; error = null }
  }

  if (error || !data) {
    if (error && error.code !== 'PGRST116') {
      console.warn('[plan] profile fetch failed, defaulting to free:', error.message)
    }
    return { tier: 'free', isPro: false, planReadFailed: true }
  }

  const row = (data ?? {}) as { plan?: string | null; is_pro?: boolean | null; video_credits?: number | null }
  const planRaw = (row.plan ?? '').toString().toLowerCase().trim()

  // KINEO-BUSINESS-84-2026-10-09 — Business abre o que o Studio (pro) abre.
  if (['pro', 'pro_trial', 'creator', 'creator_trial', 'studio', 'studio_trial', 'business'].includes(planRaw)) {
    return { tier: 'pro', isPro: true }
  }
  if (['basic', 'basic_trial', 'starter', 'starter_trial'].includes(planRaw)) {
    return { tier: 'basic', isPro: false }
  }
  if (planRaw === 'free') return { tier: 'free', isPro: false }

  if (row.is_pro === true) return { tier: 'pro', isPro: true }

  const credits = typeof row.video_credits === 'number' ? row.video_credits : 0
  if (credits >= PRO_CREDIT_THRESHOLD) return { tier: 'pro', isPro: true }
  if (credits >= BASIC_CREDIT_THRESHOLD) return { tier: 'basic', isPro: false }
  return { tier: 'free', isPro: false }
}
