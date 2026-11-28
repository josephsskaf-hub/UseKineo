'use client'

import { useEffect, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { readCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'

export default function CartoonPricingReturn({ reference }: { reference: string }) {
  const actor = useAccountActor()
  const lang = useInterfaceLanguage()
  const [match, setMatch] = useState<{ ref: string; owner: typeof actor } | null>(null)
  useEffect(() => {
    const check = () => setMatch(readCartoonReturn(reference, actor) ? { ref: reference, owner: actor } : null)
    check()
    window.addEventListener('pageshow', check)
    return () => window.removeEventListener('pageshow', check)
  }, [actor, reference])
  if (!match || match.owner !== actor || match.ref !== reference) return null
  const label = lang === 'pt' ? 'Voltar ao meu desenho' : lang === 'es' ? 'Volver a mi dibujo' : 'Back to my cartoon'
  return <div style={{ maxWidth: 1080, margin: '12px auto', padding: '0 20px' }}>
    <a href={'/create/cartoon?draft=' + reference + '&volta=1'} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--accent)', fontWeight: 700 }}>
      <span aria-hidden="true">←&nbsp;</span>{label}
    </a>
  </div>
}
