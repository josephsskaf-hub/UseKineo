'use client'

import { useUiCopy } from '@/components/InterfaceLanguage'

export function CheckoutText({ children }: { children: string }) {
  const t = useUiCopy()
  return <>{t(children)}</>
}

export default function CheckoutTerms({ first, renewal, unit }: {
  first: string; renewal: string; unit: 'year' | 'month'
}) {
  const t = useUiCopy()
  const renews = t(unit === 'year' ? 'Then {amount} per year' : 'Then {amount} per month')
  return <div style={{ fontSize: 13, lineHeight: 1.5, marginTop: 5, color: '#d5d6d8' }}>
    <strong style={{ color: '#fff5e5' }}>{t('First charge')} {first}</strong>
    {' · '}{renews.replace('{amount}', renewal)}. {t('Cancel anytime.')}
  </div>
}
