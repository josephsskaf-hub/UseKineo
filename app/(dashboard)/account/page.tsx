import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AccountClient from './AccountClient'
// KINEO-TRIAL-SURFACES-2026-08-07 — o trial NAO escreve `plan` nem `has_paid`
// (de proposito: escrever plan='creator' numa conta que nao pagou contaminaria
// MRR, coortes de e-mail e webhook da Stripe — ver lib/reverseTrial.ts). A
// consequencia e que esta pagina, que decide tudo por `plan`/`has_paid`, lia
// uma conta em trial como free e afirmava quatro coisas falsas sobre ela. A
// verdade e resolvida AQUI, no servidor, pela mesma funcao que os gates usam.
import { REVERSE_TRIAL_ENABLED, isTrialActive, TRIAL_ENTITLEMENT_COLUMNS } from '@/lib/reverseTrial'

// sprint-ui #11 (2026-08-30) — titulo de aba proprio. Sem isto, a aba
// mostrava o title SEO da landing ('Kineo — AI YouTube Shorts Generator
// (Official Site)') em toda tela do produto sem metadata — cliente com 3
// abas abertas nao achava a certa. Padrao das telas irmas (Library/Studio).
export const metadata = { title: 'Account — Kineo' }

// Leave ordinary card accounts on their existing path. A provider outage
// must never hide the card portal of a possibly mixed account.
async function accountBilling(user: string, id: string, customer?: string | null) {
  const { paypalFetch, readPaypalCustomId } = await import('@/lib/paypal')
  const sub = await paypalFetch('/v1/billing/subscriptions/' + encodeURIComponent(id)).catch(() => null)
  const paypal = sub?.id === id && sub.status === 'ACTIVE' && readPaypalCustomId(sub.custom_id).userId === user
  const paypalOff = sub?.id === id && sub.status === 'CANCELLED' && readPaypalCustomId(sub.custom_id).userId === user
  if (!customer) return { paypal, paypalOff, card: false }
  try {
    const { stripe } = await import('@/lib/stripe')
    const { stripeSubscriptionKeepsAccess } = await import('@/lib/billing/subscriptionAccess')
    const subscriptions = await stripe.subscriptions.list({ customer, status: 'all', limit: 100 })
    const card = subscriptions.has_more || subscriptions.data.some(s =>
      stripeSubscriptionKeepsAccess(s.status) && (!s.metadata?.supabase_user_id || s.metadata.supabase_user_id === user))
    return { paypal, paypalOff, card }
  } catch { return { paypal, paypalOff, card: true } }
}

export default async function AccountPage({ searchParams }: { searchParams?: { tab?: string | string[] } }) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // KINEO-DUNNING-ACCOUNT-2026-09-25 — a carta de renovação recusada (send-renewal-declined) e os rascunhos 1 a 1 mandam
  // a pessoa para /account trocar o cartão no "Manage billing". Deslogada, ela caía em /login SEM destino e, depois de
  // entrar, pousava na home: o botão do portal ficava a um clique que ninguém sabe dar. O login honra ?redirect=.
  const tab = searchParams?.tab
  if (!user && typeof tab === 'string' && ['profile', 'billing', 'usage', 'earn', 'members', 'manage'].includes(tab)) {
    redirect('/login?redirect=' + encodeURIComponent('/account?tab=' + tab))
  }
  if (!user) redirect('/login?redirect=%2Faccount')

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_pro, has_paid, plan, email, stripe_customer_id, paypal_subscription_id, created_at')
    .eq('id', user.id)
    .single()

  // PUSH #96 — see app/(dashboard)/layout.tsx for full rationale:
  // `generations_used` is a dead column (written only by the legacy
  // app/api/generate/route.ts, never by the real video pipeline). AccountClient
  // requires a `generationsUsed` prop but AccountInner never destructures/uses
  // it today (verified) — pass the real video count so the value is honest if
  // it's ever surfaced, reusing the videos_count approach from
  // app/api/admin/users/route.ts.
  const { count: videosCount } = await supabase
    .from('videos')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)

  // Leitura SEPARADA e best-effort das colunas de trial, pelo mesmo motivo de
  // /api/credits: um ambiente onde a migration ainda nao rodou nao pode derrubar
  // a pagina de conta inteira. Qualquer falha ⇒ trialActive=false ⇒ a tela e
  // exatamente a de hoje. Com a flag OFF a query nem acontece.
  let trialActive = false
  let trialEndsAt: string | null = null
  if (REVERSE_TRIAL_ENABLED) {
    try {
      const { data: trialRow, error: trialErr } = await supabase
        .from('profiles')
        .select(`id, ${TRIAL_ENTITLEMENT_COLUMNS}`)
        .eq('id', user.id)
        .single()
      if (!trialErr && trialRow) {
        const row = trialRow as unknown as { trial_status?: unknown; trial_ends_at?: unknown; trial_credits_used?: unknown }
        trialActive = isTrialActive(row)
        trialEndsAt = typeof row.trial_ends_at === 'string' ? row.trial_ends_at : null
      }
    } catch { /* best-effort — sem trial a tela e a de hoje */ }
  }

  const billing = profile?.paypal_subscription_id
    ? await accountBilling(user.id, profile.paypal_subscription_id, profile.stripe_customer_id)
    : null

  return (
    <AccountClient
      ownerId={user.id}
      email={profile?.email ?? user.email ?? ''}
      isPro={profile?.is_pro ?? false}
      generationsUsed={videosCount ?? 0}
      paypalSubscription={billing?.paypal}
      paypalOff={billing?.paypalOff}
      stripeSubscription={billing?.card}
      hasStripeCustomer={!!profile?.stripe_customer_id}
      hasPaid={profile?.has_paid === true}
      createdAt={profile?.created_at ?? null}
      planTier={normalizePlanTier(profile?.plan, profile?.is_pro ?? false)}
      trialActive={trialActive}
      trialEndsAt={trialEndsAt}
    />
  )
}

function normalizePlanTier(
  rawPlan: string | null | undefined,
  isPro: boolean,
): 'free' | 'starter' | 'basic' | 'pro' {
  const plan = (rawPlan ?? '').toLowerCase().replace(/_trial$/, '')
  if (plan === 'starter') return 'starter'
  if (plan === 'basic' || plan === 'creator') return 'basic'
  if (plan === 'pro' || plan === 'studio') return 'pro'
  return isPro ? 'pro' : 'free'
}
