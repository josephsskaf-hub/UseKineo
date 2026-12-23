'use client'

import { useEffect, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { interfaceLanguageIsRtl } from '@/lib/ui/interfaceLanguage'
import { purchasedEditorHref } from '@/lib/create/editorAttemptClient'
import { cartoonPlanCopy } from '@/lib/kidsCartoon/cartoonPlanCopy'

// Comparing prices changes the campaign. Only the exact attempt in this tab,
// its current account and a live Cartoon draft can supply the destination.
function currentCartoon(actor: string) {
  const href = purchasedEditorHref(new URLSearchParams(window.location.search), actor)
  return href?.startsWith('/create/cartoon?') ? href : null
}

export default function CartoonCheckoutBack() {
  const actor = useAccountActor()
  const lang = useInterfaceLanguage('avisos')
  const [saved, setSaved] = useState<{ actor: string; href: string } | null>(null)
  useEffect(() => {
    const href = actor && currentCartoon(actor)
    setSaved(actor && href ? { actor, href } : null)
  }, [actor])
  if (!actor || !saved || saved.actor !== actor) return null
  return (
    <a href={saved.href} data-cartoon-cancel-return=""
      onClick={event => {
        if (currentCartoon(actor) !== saved.href) {
          event.preventDefault()
          setSaved(null)
        }
      }}
      style={{ display: 'inline-flex', alignItems: 'center', minHeight: 48, marginTop: 12, padding: '8px 20px',
        background: '#ffb45a', borderRadius: 12, fontWeight: 750, color: '#21160a', textDecoration: 'none' }}>
      <span aria-hidden="true">{interfaceLanguageIsRtl(lang) ? '→' : '←'}&nbsp;</span>{cartoonPlanCopy(lang).back}
    </a>
  )
}
