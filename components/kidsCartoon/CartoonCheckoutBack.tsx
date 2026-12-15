'use client'

import { useEffect, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { editorCheckoutHref } from '@/lib/create/editorCheckoutReturn1112'
import { readCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { cartoonPlanCopy } from '@/lib/kidsCartoon/cartoonPlanCopy'
import { CARTOON_PLAN_CAMPAIGN } from '@/lib/kidsCartoon/cartoonPlans'

export default function CartoonCheckoutBack({ campaign }: { campaign: string | null }) {
  const actor = useAccountActor()
  const lang = useInterfaceLanguage()
  const [saved, setSaved] = useState<{ actor: string; href: string } | null>(null)
  useEffect(() => {
    if (!actor || campaign !== CARTOON_PLAN_CAMPAIGN) return
    const href = editorCheckoutHref()
    if (!href?.startsWith('/create/cartoon?')) return
    const reference = new URL(href, window.location.origin).searchParams.get('draft')
    if (readCartoonReturn(reference, actor)) setSaved({ actor, href })
  }, [actor, campaign])
  if (campaign !== CARTOON_PLAN_CAMPAIGN || !saved || saved.actor !== actor) return null
  return (
    <a href={saved.href} data-cartoon-cancel-return=""
      style={{ display: 'inline-flex', alignItems: 'center', minHeight: 48, marginTop: 12, padding: '8px 20px',
        background: '#ffb45a', borderRadius: 12, fontWeight: 750, color: '#21160a', textDecoration: 'none' }}>
      <span aria-hidden="true">←&nbsp;</span>{cartoonPlanCopy(lang).back}
    </a>
  )
}
