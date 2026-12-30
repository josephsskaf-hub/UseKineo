import type { SupabaseClient } from '@supabase/supabase-js'
import { ANNUAL_WELCOME_WINDOW_MS } from './annualWelcomeOffer'
import { JANUARY_2027_ENDS_AT, JANUARY_2027_LIVE, JANUARY_2027_PERCENT_OFF, JANUARY_2027_STARTS_AT, MONTHLY_FIRST_MONTH_ENDED_NOTICE_MS, monthlyFirstMonthCoversTier, type MonthlyFirstMonthDecision } from './monthlyFirstMonthOffer'

// A later return to the very same plan. An informational line only, never a
// price or a reason to reuse an expired Checkout session.
export async function previousMonthlyOffer(input: {
  userId: string
  tier: string
  decision: MonthlyFirstMonthDecision
  now: number
  hasPaid?: boolean | null
  competingOffer: boolean
  locale: string
}, db: () => Pick<SupabaseClient, 'from'> | null): Promise<string | null> {
  const { decision, userId, tier, now } = input
  const recent = (at: number) => now - at >= MONTHLY_FIRST_MONTH_ENDED_NOTICE_MS && now - at < 24 * 3600_000
  // January ended on its date for everyone, however old the account is; a newer account may still have had its own three hours after that.
  const januaryEnd = Date.parse(JANUARY_2027_ENDS_AT)
  const january = JANUARY_2027_LIVE && decision.endsAtMs !== null && decision.endsAtMs <= januaryEnd && recent(januaryEnd)
  const end = january ? januaryEnd : decision.endsAtMs
  if (!userId || input.hasPaid !== false || input.competingOffer || !monthlyFirstMonthCoversTier(tier) ||
      decision.apply || decision.reason !== 'window_closed' || end === null || !Number.isFinite(end) ||
      !Number.isFinite(now) || !recent(end)) return null
  try {
    const admin = db()
    if (!admin) return null
    const { data, error } = await admin.from('events').select('id')
      .eq('user_id', userId).eq('name', 'checkout_started').eq('path', '/api/stripe/checkout')
      .gte('created_at', january ? JANUARY_2027_STARTS_AT : new Date(end - ANNUAL_WELCOME_WINDOW_MS).toISOString())
      .lte('created_at', new Date(end).toISOString())
      .contains('metadata', { tier, billing: 'monthly', monthly_first_month_3h_applied: true,
        monthly_first_month_3h_ends_at: new Date(end).toISOString() })
      .limit(1).abortSignal(AbortSignal.timeout(750))
    if (error || !data?.length) return null
  } catch { return null }

  const pct = january ? JANUARY_2027_PERCENT_OFF : decision.percentOff
  if (january) switch (input.locale.toLowerCase().split(/[-_,;]/)[0]) {
    case 'it': return `L’offerta di gennaio (${pct}% sul primo mese) è terminata il 31 gennaio. Ora si applica il prezzo mensile normale.`
    case 'pt': return `A oferta de janeiro (${pct}% no primeiro mês) terminou em 31 de janeiro. Agora vale o preço mensal normal.`
    case 'es': return `La oferta de enero (${pct}% del primer mes) terminó el 31 de enero. Ahora se aplica el precio mensual habitual.`
    case 'fr': return `L’offre de janvier (${pct} % sur le premier mois) s’est terminée le 31 janvier. Le tarif mensuel habituel s’applique.`
    case 'de': return `Das Januar-Angebot (${pct} % auf den ersten Monat) ist am 31. Januar abgelaufen. Jetzt gilt der reguläre Monatspreis.`
    default: return `The January offer (${pct}% off the first month) ended on January 31. The regular monthly price now applies.`
  }
  switch (input.locale.toLowerCase().split(/[-_,;]/)[0]) {
    case 'it': return `Lo sconto del ${pct}% sul primo mese è scaduto dopo 3 ore. Ora si applica il prezzo mensile normale.`
    case 'pt': return `Seu desconto de ${pct}% no primeiro mês terminou após 3 horas. Agora vale o preço mensal normal.`
    case 'es': return `Tu descuento del ${pct}% del primer mes terminó después de 3 horas. Ahora se aplica el precio mensual habitual.`
    case 'fr': return `La réduction de ${pct} % sur le premier mois a expiré après 3 heures. Le tarif mensuel habituel s’applique.`
    case 'de': return `Dein Rabatt von ${pct} % auf den ersten Monat ist nach 3 Stunden abgelaufen. Jetzt gilt der reguläre Monatspreis.`
    default: return `Your ${pct}% first-month discount expired after 3 hours. The regular monthly price now applies.`
  }
}
