import { paypalFetch, readPaypalCustomId, type PayPalTier, type PayPalBilling } from '../paypal'
import { calculateAffiliateCommission, commitAffiliateCommission } from '../affiliateLedger'
import { effectiveAffiliateCommissionRate } from '../affiliateCommission'
import { readEvent, insertEvent, paymentError, paymentWasReversed, reversePayment, type PaymentDb } from './alternative'
import { review } from './paypalConflict0101'
import type { ScreenTerms } from './paypalScreen0101'

type Terms = ScreenTerms & { customId: string; subscription: string; planId: string }
export async function verifiedCycle(db: PaymentDb, user: string, sub: Record<string, any>, sale: Record<string, any>,
  plan: { tier: PayPalTier; billing: PayPalBilling }) {
  const order = await readEvent(db, 'paypal', 'terms:' + sub.id)
  const terms = order?.metadata as Terms | undefined
  if (!terms || order?.user_id !== user || terms.planId !== sub.plan_id || terms.customId !== sub.custom_id ||
      terms.subscription !== sub.id || terms.tier !== plan.tier || terms.billing !== plan.billing || sub.plan_overridden === true)
    throw paymentError('paypal_order_mismatch')

  // Notification arrival order and profile state are not billing cycle numbers.
  const start = Date.parse(sub.create_time)
  const time = Date.parse(sale.create_time)
  if (!Number.isFinite(start) || !Number.isFinite(time) || time < start) throw paymentError('paypal_time_invalid')
  const range = new URLSearchParams({ start_time: new Date(start - 1000).toISOString(), end_time: new Date(time + 1000).toISOString() })
  const list = await paypalFetch('/v1/billing/subscriptions/' + encodeURIComponent(sub.id) + '/transactions?' + range)
  const rows = list?.transactions as Array<{ id: string; status: string; time: string }>
  if (!Array.isArray(rows) || Number(list?.total_pages ?? 1) > 1 || (list?.links as any[])?.some(link => link.rel === 'next')) throw paymentError('paypal_history_incomplete')
  const payments = rows.filter(row => ['COMPLETED', 'REFUNDED', 'PARTIALLY_REFUNDED', 'REVERSED'].includes(row.status))
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time))
  const index = payments.findIndex(row => row.id === sale.id && ['COMPLETED', 'PARTIALLY_REFUNDED'].includes(row.status))
  if (index < 0 || payments.some(row => !Number.isFinite(Date.parse(row.time)))) throw paymentError('paypal_cycle_unknown')
  const renewal = index > 0
  if (renewal) {
    const prior = payments[index - 1], previous = 'sale:' + prior.id
    if (!await readEvent(db, 'paypal', 'success:' + previous) && !await paymentWasReversed(db, 'paypal', previous)) {
      if (['REFUNDED', 'REVERSED'].includes(prior.status)) await reverseSale(db, previous, 'prior:' + sale.id)
      else await (await import('./paypal')).fulfillPaypalSale(db, prior.id, 'prior:' + sale.id)
    }
  }
  return { terms, renewal, time, expected: renewal ? terms.full : terms.first }
}

async function commission(db: PaymentDb, user: string, id: string, gross: number, renewal: boolean, paidAt: string) {
  const profile = await db.from('profiles').select('affiliate_id').eq('id', user).single()
  if (profile.error || !profile.data) throw paymentError('paypal_attribution_unavailable')
  const owner = profile.data.affiliate_id
  if (!owner) return
  const affiliate = await db.from('affiliates').select('status,commission_rate,created_at').eq('id', owner).single()
  if (affiliate.error || !affiliate.data) throw paymentError('paypal_affiliate_unavailable')
  if (affiliate.data.status !== 'active') return
  const rate = effectiveAffiliateCommissionRate(affiliate.data.commission_rate, affiliate.data.created_at)
  const ref = await db.from('affiliate_referrals').select('id').eq('affiliate_id', owner).eq('referred_user_id', user).maybeSingle()
  if (ref.error) throw paymentError('paypal_referral_unavailable')
  await commitAffiliateCommission({
    async find(provider, external) {
      const result = await db.from('affiliate_commissions').select('*').eq('provider', provider).eq('external_id', external).maybeSingle()
      if (result.error) throw paymentError('paypal_commission_unavailable')
      return result.data
    },
    async insert(row) {
      const { error } = await db.from('affiliate_commissions').insert(row)
      if (error?.code === '23505') return 'duplicate'
      if (error) throw paymentError('paypal_commission_failed', error)
      return 'inserted'
    },
    async markReferralPaid(referral, converted_at) {
      const result = await db.from('affiliate_referrals').update({ status: 'paid', converted_at }).eq('id', referral).select('id').single()
      if (result.error || !result.data) throw paymentError('paypal_referral_failed')
    },
  }, {
    affiliate_id: owner, referral_id: ref.data?.id ?? null, provider: 'paypal', external_id: id,
    amount_gross: gross, currency: 'usd', commission_amount: calculateAffiliateCommission(gross, rate),
    type: renewal ? 'recurring' : 'initial', status: 'pending', period: paidAt.slice(0, 10),
  }, paidAt, { paymentKind: 'subscription' })
}

export async function afterSale(admin: PaymentDb, user: string, id: string, cycle: Awaited<ReturnType<typeof verifiedCycle>>) {
  const { terms, renewal, expected, time } = cycle
  if (await paymentWasReversed(admin, 'paypal', id)) return
  if (process.env.KINEO_REVERSE_TRIAL_ENABLED === 'true') {
    const { CARD_ENTRY_TRIAL_STATUS } = await import('../entryPolicy')
    const converted = await admin.from('profiles').update({ trial_status: 'converted' }).eq('id', user)
      .in('trial_status', ['active', 'expired', CARD_ENTRY_TRIAL_STATUS]).select('id')
    if (converted.error) throw paymentError('paypal_trial_conversion_failed')
    if (converted.data?.length) await insertEvent(admin, 'paypal', 'trial:' + id, 'trial_converted', user, { payment_id: id })
  }
  await commission(admin, user, id, expected, renewal, new Date(time).toISOString())
  if (await paymentWasReversed(admin, 'paypal', id)) return
  if (terms.film && !renewal) {
    const { settleFilmComplete } = await import('../filmComplete/server')
    const { FILM_COMPLETE_CAMPAIGN } = await import('../growth/filmComplete')
    await settleFilmComplete(admin, {
      id: 'paypal:' + id, amount_total: expected, mode: 'subscription', payment_status: 'paid',
      metadata: { ...terms.film, tier: terms.tier, billing: terms.billing, supabase_user_id: user,
        credit_rule: terms.rule, intent_campaign: FILM_COMPLETE_CAMPAIGN },
    }, 'https://www.usekineo.com', time)
  }
}

export async function reviewSale(db: PaymentDb, id: string, eventId: string, reason: string, sale: Record<string, any>) {
  const success = await readEvent(db, 'paypal', 'success:' + id)
  const sub = sale.billing_agreement_id ?? success?.metadata.paypal_subscription_id
  const terms = sub && await readEvent(db, 'paypal', 'terms:' + sub)
  const user = success?.user_id ?? terms?.user_id ?? null
  const profile = user && await db.from('profiles').select('video_credits').eq('id', user).maybeSingle()
  const grant = await readEvent(db, 'paypal', 'grant:' + id)
  const details = { payment_id: id, event_id: eventId, subscription: sub, amount: sale.amount,
    credits_granted: success?.metadata.credits_granted ?? (grant ? null : 0), balance: profile ? profile.data?.video_credits ?? null : null,
    grant_state: grant?.metadata.state ?? 'none', outcome: sale.outcome }
  if (reason === 'refund') await insertEvent(db, 'paypal', 'refund:' + id, 'paypal_refund', user, details)
  await review(db, reason + ':' + id, reason, user, details)
}

export async function reverseSale(db: PaymentDb, id: string, eventId: string) {
  const { fetchPaypalResource, endPlan } = await import('./paypal')
  const sale = await fetchPaypalResource('/v1/payments/sale/' + encodeURIComponent(id.slice(5)))
  if (sale.id !== id.slice(5)) throw paymentError('paypal_refund_sale_mismatch')
  if (sale.state === 'partially_refunded') return reviewSale(db, id, eventId, 'partial', sale)
  if (!['refunded', 'reversed'].includes(sale.state)) throw paymentError('paypal_refund_pending')
  await reversePayment(db, 'paypal', id, eventId)
  await reviewSale(db, id, eventId, 'refund', sale)
  const subId = sale.billing_agreement_id
  if (!subId) return
  const path = '/v1/billing/subscriptions/' + encodeURIComponent(subId)
  const sub = await fetchPaypalResource(path)
  if (sub.id !== subId) throw paymentError('paypal_refund_subscription_mismatch')
  const success = await readEvent(db, 'paypal', 'success:' + id)
  const terms = await readEvent(db, 'paypal', 'terms:' + subId)
  const owner = success?.user_id ?? terms?.user_id
  if (!owner || readPaypalCustomId(sub.custom_id).userId !== owner ||
      (terms && terms.metadata.customId !== sub.custom_id) ||
      (success && success.metadata.paypal_subscription_id !== subId)) return
  await endPlan(db, subId, owner)
  if (['ACTIVE', 'SUSPENDED'].includes(sub.status))
    await paypalFetch(path + '/cancel', { method: 'POST', body: JSON.stringify({ reason: 'Full refund' }) })
}

export async function failedPayment(db: PaymentDb, sub: string, eventId: string) {
  if (!sub) throw paymentError('paypal_subscription_id_missing')
  const { data, error } = await db.from('profiles').select('id,email,has_paid,email_opted_out').eq('paypal_subscription_id', sub).maybeSingle()
  if (error) throw paymentError('paypal_failure_lookup')
  if (!data) return
  const current = await paypalFetch('/v1/billing/subscriptions/' + encodeURIComponent(sub))
  if (current?.id !== sub) throw paymentError('paypal_failed_subscription_mismatch')
  if (current.status !== 'ACTIVE') return
  const info = current.billing_info as { last_payment?: { time?: string }; last_failed_payment?: { time?: string }; failed_payments_count?: number }
  const paid = info?.last_payment?.time, failed = info?.last_failed_payment?.time
  if (!paid || !failed || !(Date.parse(failed) > Date.parse(paid))) return
  const invoice = 'paypal:' + sub + ':' + paid
  const meta = { subscription_ref: sub, rail: 'paypal', event_id: eventId, invoice_id: invoice }
  await insertEvent(db, 'paypal', 'failed:' + invoice, 'subscription_access_held_during_dunning', data.id, meta)
  const mail = await import('../billing/renewalFailedEmail')
  const key = 'notice:' + invoice
  const decision = mail.decideRenewalFailedEmail({
    live: mail.RENEWAL_FAILED_EMAIL_LIVE, billingReason: 'subscription_cycle', invoiceId: invoice,
    ownerId: data.id, ownerHasPaid: data.has_paid === true, subscriptionStatus: 'past_due',
    cancelScheduled: false, alreadySentForInvoice: !!await readEvent(db, 'paypal', key),
    recipientEmail: data.email, marketingOptOut: data.email_opted_out === true,
  })
  if (!decision.send) return
  if (!process.env.RESEND_API_KEY) {
    await insertEvent(db, 'paypal', 'skip:' + invoice, mail.RENEWAL_FAILED_EMAIL_SKIPPED_EVENT, data.id, { ...meta, reason: 'sender_unconfigured' })
    return
  }
  const { recordResendResponse } = await import('../email/quota')
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(mail.RENEWAL_FAILED_EMAIL_TIMEOUT_MS),
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ to: [data.email], from: mail.RENEWAL_FAILED_EMAIL_FROM, reply_to: mail.RENEWAL_FAILED_EMAIL_REPLY_TO,
      subject: 'Your Kineo renewal did not go through',
      text: 'PayPal could not renew your Kineo plan. Please sign in to PayPal and check the payment method for Kineo under Automatic Payments. If you already fixed this, no further action is needed.' }),
  })
  await recordResendResponse({ kind: mail.RENEWAL_FAILED_EMAIL_KIND, priority: 'revenue', userId: data.id, res, admin: db })
  if (!res.ok) throw paymentError('paypal_notice_failed')
  await insertEvent(db, 'paypal', key, mail.RENEWAL_FAILED_EMAIL_EVENT, data.id, meta)
}
