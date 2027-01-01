import { paypalFetch, type PayPalTier, type PayPalBilling } from '../paypal'
import { calculateAffiliateCommission, commitAffiliateCommission } from '../affiliateLedger'
import { effectiveAffiliateCommissionRate } from '../affiliateCommission'
import { grantedPaypalSale, readEvent, insertEvent, paymentError, paymentWasReversed, reversePayment, writePaymentProfile,
  fulfillAlternativePayment, GrantNotAppliedError, type PaymentDb } from './alternative'
import { sobreOLido } from './sobreOLido'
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
    const previous = 'sale:' + payments[index - 1].id
    if (!await readEvent(db, 'paypal', 'success:' + previous) && !await paymentWasReversed(db, 'paypal', previous))
      throw paymentError('paypal_prior_payment_pending')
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
  if (await paymentWasReversed(admin, 'paypal', id)) return reverseSale(admin, id, 'late-commission')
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

// A partial refund cannot be treated as an entire lost subscription.
export async function reviewPartialRefund(db: PaymentDb, id: string, eventId: string) {
  const initial = await readEvent(db, 'paypal', 'success:' + id)
  await insertEvent(db, 'paypal', 'partial:' + id, 'paypal_refund_review', initial?.user_id ?? null,
    { payment_id: id, event_id: eventId, reason: 'partial_refund' })
}

export async function handleDispute(db: PaymentDb, id: string, eventId: string, resolved: boolean, outcome?: string) {
  await insertEvent(db, 'paypal', 'dispute:' + id + ':' + eventId, 'paypal_dispute_review', null,
    { payment_id: id, resolved, outcome: outcome ?? 'pending' })
  if (resolved && outcome === 'RESOLVED_BUYER_FAVOUR') await reverseSale(db, id, eventId)
}

// Only the increase actually applied by this sale can be reclaimed. Count all
// debits (including subsequently returned ones) against that increase first.
// Missing history or a changed unit is not permission to touch other funds.
async function unusedGrant(db: PaymentDb, user: string, metadata: Record<string, unknown>) {
  const snap = metadata.snapshot as Record<string, unknown> | undefined
  const before = Number(snap?.balance_before), after = Number(snap?.balance_after)
  const from = snap?.granted_at
  if (!Number.isSafeInteger(before) || !Number.isSafeInteger(after) || before < 0 || after < before ||
      typeof from !== 'string' || !Number.isFinite(Date.parse(from)) || after - before > Number(metadata.credits_granted)) return null
  const debits = await db.from('credit_debits').select('amount,credit_rule', { count: 'exact' })
    .eq('user_id', user).gte('created_at', from)
  if (debits.error || !debits.data || debits.count !== debits.data.length) return null
  let spent = 0
  for (const debit of debits.data) {
    if ((debit.credit_rule ?? 'filme') !== snap?.balance_rule || !Number.isSafeInteger(debit.amount) || debit.amount < 0) return null
    spent += debit.amount
  }
  const additions = await db.from('events').select('name,metadata', { count: 'exact' }).eq('user_id', user)
    .in('name', ['payment_success', 'admin_credits_granted']).gte('created_at', from)
  if (additions.error || !additions.data || additions.count !== additions.data.length) return null
  let extras = 0
  for (const entry of additions.data) {
    const m = entry.metadata
    if (m?.payment_id === metadata.payment_id) continue
    const gift = entry.name === 'admin_credits_granted'
    if (!gift && !m?.pack && m?.checkout_mode !== 'payment') return null
    const amount = gift ? m?.after - m?.before : m?.credits_granted
    if (!Number.isSafeInteger(amount) || amount <= 0) return null
    extras += amount
  }
  return { rule: snap?.balance_rule, expected: after + extras - spent, remaining: Math.max(0, after - before - spent) }
}

export async function reverseSale(db: PaymentDb, id: string, eventId: string, checkRefund = false) {
  if (checkRefund) {
    const { fetchPaypalResource } = await import('./paypal')
    const sale = await fetchPaypalResource('/v1/payments/sale/' + encodeURIComponent(id.slice(5)))
    if (!sale || sale.id !== id.slice(5)) throw paymentError('paypal_refund_sale_mismatch')
    if (sale.state === 'partially_refunded') return reviewPartialRefund(db, id, eventId)
    if (sale.state !== 'refunded' && sale.state !== 'reversed') throw paymentError('paypal_refund_pending')
  }
  await reversePayment(db, 'paypal', id, eventId)
  const success = await grantedPaypalSale(db, id)
  if (!success) {
    const grant = await readEvent(db, 'paypal', 'grant:' + id)
    if (grant && grant.metadata.state !== 'pending') throw paymentError('paypal_reversal_grant_pending')
    return
  }
  const userId = success.user_id
  const sub = success.metadata.paypal_subscription_id
  if (!userId || typeof sub !== 'string' || !success.metadata.paid_at) return
  const voided = await db.from('affiliate_commissions').update({ status: 'void' })
    .eq('provider', 'paypal').eq('external_id', id).in('status', ['pending', 'approved'])
  if (voided.error) throw paymentError('paypal_commission_reversal_failed', voided.error)
  const clawed = await db.from('affiliate_commissions').update({ status: 'clawed_back' })
    .eq('provider', 'paypal').eq('external_id', id).eq('status', 'paid')
  if (clawed.error) throw paymentError('paypal_clawback_failed', clawed.error)
  if (await readEvent(db, 'paypal', 'success:refund:' + id)) return
  const refund = { original: id, paypal_subscription_id: sub, removed: 0 }
  await fulfillAlternativePayment({ db, provider: 'paypal', paymentId: 'refund:' + id, userId, eventId,
    nonPayment: 'paypal_refund', metadata: refund, recordOrder: async () => {},
    grant: async () => {
      for (let attempt = 0; ; attempt++) {
        const current = await db.from('profiles')
          .select('video_credits,credit_rule,stripe_subscription_id,paypal_subscription_id,plan,is_pro').eq('id', userId).single()
        if (current.error || !current.data) throw new GrantNotAppliedError('paypal_refund_profile_failed')
        const row = current.data
        const linked = row.paypal_subscription_id === sub
        if (row.stripe_subscription_id || (!linked && (row.paypal_subscription_id || row.is_pro || row.plan !== 'free'))) return
        const newer = await db.from('events').select('id').eq('user_id', userId)
          .eq('metadata->>paypal_subscription_id', sub)
          .in('name', ['payment_success', 'subscription_invoice_paid']).gt('metadata->>paid_at', success.metadata.paid_at).limit(1)
        if (newer.error || !newer.data) throw new GrantNotAppliedError('paypal_refund_history_failed')
        if (newer.data.length) return
        const unused = await unusedGrant(db, userId, success.metadata)
        const certain = unused && unused.rule === (row.credit_rule ?? 'filme') && row.video_credits === unused.expected
        const remove = certain ? unused.remaining : 0
        try {
          await writePaymentProfile(db, userId, row, () => ({
            video_credits: row.video_credits - remove,
            ...(linked ? { plan: 'free', is_pro: false, cinematic_tokens: 0 } : {}),
          }), { stripe_subscription_id: row.stripe_subscription_id })
        } catch (error) {
          if (attempt < 2 && error instanceof GrantNotAppliedError && error.message === 'profile_changed_retry') continue
          throw error
        }
        refund.removed = remove
        // Equal debits and additions can escape a balance comparison. Check the
        // ledger again; restore the proven excess only over our exact write.
        const last = remove ? await unusedGrant(db, userId, success.metadata) : unused
        if (!certain || !last || last.remaining !== unused.remaining || last.expected !== unused.expected) {
          await insertEvent(db, 'paypal', 'review:' + id, 'paypal_refund_review', userId,
            { payment_id: id, reason: certain ? 'history_changed' : 'balance_uncertain', removed: remove })
          if (last && last.expected === row.video_credits && last.remaining < remove) {
            const restored = await sobreOLido(db.from('profiles')
              .update({ video_credits: row.video_credits - last.remaining }).eq('id', userId), {
              video_credits: row.video_credits - remove, credit_rule: row.credit_rule,
              paypal_subscription_id: row.paypal_subscription_id, stripe_subscription_id: null, plan: 'free', is_pro: false,
            }).select('id').maybeSingle()
            if (restored.data && !restored.error) refund.removed = last.remaining
          }
        }
        return
      }
    },
  })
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
