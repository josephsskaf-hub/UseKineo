'use client'

import { useUiCopy } from '@/components/InterfaceLanguage'

export function CheckoutText({ children }: { children: string }) {
  const t = useUiCopy()
  return <>{t(children)}</>
}

export function SavedPlanTitle({ plan }: { plan: string }) {
  const t = useUiCopy()
  const [before, after] = t('Your {plan} plan is saved').split('{plan}')
  return <>{before}<bdi translate="no">{plan}</bdi>{after}</>
}

export default function CheckoutTerms({ first, renewal, unit, compact }: {
  first: string; renewal: string; unit: 'year' | 'month'; compact?: boolean
}) {
  const t = useUiCopy()
  const renews = t(unit === 'year' ? 'Then {amount} per year' : 'Then {amount} per month')
  if (compact) {
    const [before, after] = renews.split('{amount}')
    return <span>
      <span data-first-charge="">{t('First charge')} </span><bdi dir="ltr">{first}</bdi>
      {' · '}{before}<bdi dir="ltr">{renewal}</bdi>{after}<span data-cancel="">. {t('Cancel anytime.')}</span>
    </span>
  }
  return <div style={{ fontSize: 13, lineHeight: 1.5, marginTop: 5, color: '#d5d6d8' }}>
    <strong style={{ color: '#fff5e5' }}>{t('First charge')} {first}</strong>
    {' · '}{renews.replace('{amount}', renewal)}. {t('Cancel anytime.')}
  </div>
}
