'use client'

import { useEffect, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { editorSignupAttribution } from '@/lib/analytics'
import { cartoonPlanCopy } from '@/lib/kidsCartoon/cartoonPlanCopy'
import { readCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'

export default function CartoonPricingReturn({ reference }: { reference: string }) {
  const actor = useAccountActor()
  const lang = useInterfaceLanguage('avisos')
  const [match, setMatch] = useState<{ ref: string; owner: typeof actor; href: string } | null>(null)
  useEffect(() => {
    const check = () => {
      if (!readCartoonReturn(reference, actor)) { setMatch(null); return }
      const query = editorSignupAttribution()
      query.set('draft', reference)
      query.set('resume', '1')
      setMatch({ ref: reference, owner: actor, href: '/create/cartoon?' + query })
    }
    check()
    window.addEventListener('pageshow', check)
    return () => window.removeEventListener('pageshow', check)
  }, [actor, reference])
  if (!match || match.owner !== actor || match.ref !== reference) return null
  const label = cartoonPlanCopy(lang).back
  return <div style={{ maxWidth: 1080, margin: '12px auto', padding: '0 20px' }}>
    <a href={match.href} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--accent)', fontWeight: 700 }}>
      <span aria-hidden="true">←&nbsp;</span>{label}
    </a>
  </div>
}
