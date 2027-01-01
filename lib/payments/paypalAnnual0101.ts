import { annualRefillDueMonths, annualRefillEventKey } from '../billing/annualRefill'
import { renewalBalance, siteRenewalMark } from '../credits/renewalBalance'
import { fulfillAlternativePayment, GrantNotAppliedError, paymentWasReversed, readEvent, updatePaymentProfile, type PaymentDb } from './alternative'

export async function paypalAnnual(db: PaymentDb, now: number, write: boolean, cap: number) {
  let grants = 0, errors = 0
  for (let offset = 0; grants < cap; offset += 100) {
    const profiles = await db.from('profiles').select('id,paypal_subscription_id').eq('is_pro', true)
      .not('paypal_subscription_id', 'is', null).order('id').range(offset, offset + 99)
    if (profiles.error || !profiles.data) return { grants, errors: errors + 1 }
    for (const p of profiles.data) {
      const sub = p.paypal_subscription_id
      try {
        const paid = await db.from('events').select('metadata').eq('user_id', p.id).eq('metadata->>paypal_subscription_id', sub)
          .eq('metadata->>billing', 'annual').in('name', ['payment_success', 'subscription_invoice_paid'])
          .order('metadata->>paid_at', { ascending: false }).limit(1).maybeSingle()
        if (paid.error) throw Error()
        const m = paid.data?.metadata
        if (!m?.paid_at || !m.payment_id || !Number.isSafeInteger(m.credits_granted) || m.credits_granted <= 0) continue
        const start = Math.floor(Date.parse(m.paid_at) / 1000)
        if (await paymentWasReversed(db, 'paypal', m.payment_id) || await paymentWasReversed(db, 'paypal', 'subscription:' + sub)) continue
        for (const month of annualRefillDueMonths(start, now)) {
          const key = annualRefillEventKey(sub, start, month)
          if (grants >= cap) break
          if (await readEvent(db, 'paypal', 'success:' + key)) continue
          if (write) await fulfillAlternativePayment({ db, userId: p.id, provider: 'paypal', eventId: key, paymentId: key,
            nonPayment: 'annual_credit_refill', metadata: { paypal_subscription_id: sub, month_index: month, granted: true, credits: m.credits_granted },
            grant: () => updatePaymentProfile(db, p.id, account => {
              if (!account.is_pro || account.paypal_subscription_id !== sub || account.plan !== m.tier ||
                (account.credit_rule ?? 'filme') !== m.credit_rule) throw new GrantNotAppliedError('account_changed')
              return { video_credits: renewalBalance(account.video_credits, m.credits_granted).balance,
                cinematic_tokens: m.tier === 'pro' ? 1 : 0, ...siteRenewalMark(m.credits_granted) }
            }), recordOrder: async () => {},
          })
          grants++
        }
      } catch { errors++ }
    }
    if (profiles.data.length < 100) break
  }
  return { grants, errors }
}
