// ═══ KINEO-RENOVACAO-RECUSADA-0812 — "Switch to Starter and keep going" (2º botão da carta e do banner) ═══
// A carta não faz POST e scanner de e-mail abre todo link: esta PÁGINA só mostra (preço e cota lidos de
// lib/checkoutPricing.ts, na moeda da assinatura) e a troca acontece no clique do botão (POST /api/stripe/rescue-starter).
// Deslogado → login com volta para cá. A abertura vira STARTER_RESCUE_OPENED_EVENT (elegível ou o motivo de não ser).
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { writeServerEvent } from '@/lib/serverEvents'
import { renewalPlanLabel } from '@/lib/billing/renewalFailedEmail'
import { STARTER_RESCUE_OPENED_EVENT, STARTER_RESCUE_PAGE_PATH, STARTER_RESCUE_VERSION } from '@/lib/billing/starterRescue'
import { RESCUE_PROFILE_COLUMNS, evaluateStarterRescue, type RescueProfile } from '@/lib/billing/starterRescueServer'
import KeepGoingClient from './KeepGoingClient'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Keep going on Starter — Kineo' }

export default async function KeepGoingPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/login?redirect=${encodeURIComponent(STARTER_RESCUE_PAGE_PATH)}`)

  const { data: profile } = await supabase.from('profiles').select(RESCUE_PROFILE_COLUMNS).eq('id', user.id).maybeSingle()
  const evaluation = profile ? await evaluateStarterRescue(profile as RescueProfile, user.id) : { state: 'no_subscription' as const }
  const rawSrc = searchParams?.src
  const src = (Array.isArray(rawSrc) ? rawSrc[0] : rawSrc) === 'banner' ? 'banner' : searchParams?.utm_medium === 'email' ? 'email' : 'direct'

  const view = evaluation.state === 'evaluated'
    ? {
        eligible: evaluation.eligible,
        reason: evaluation.eligible ? null : evaluation.blockers[0] ?? null,
        fromPlan: renewalPlanLabel(evaluation.fromTier),
        priceLabel: evaluation.starterPriceLabel,
        credits: evaluation.starterCredits,
      }
    : { eligible: false, reason: evaluation.state, fromPlan: null, priceLabel: null, credits: null }

  await writeServerEvent({
    name: STARTER_RESCUE_OPENED_EVENT,
    userId: user.id,
    path: STARTER_RESCUE_PAGE_PATH,
    metadata: { version: STARTER_RESCUE_VERSION, source: src, eligible: view.eligible, reason: view.reason },
  })

  return <KeepGoingClient {...view} />
}
