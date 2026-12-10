'use client'

import type { ReactNode } from 'react'
import { trackClosedEvent } from '@/lib/analytics'
import { BUYER_RELATED_CLICK_EVENT, mayCollectBuyerRelatedClick } from '@/lib/growth/buyerRelatedClick'

type Props = {
  origin: string
  href: string
  lang: string
  children: ReactNode
}

export default function BuyerRelatedAnchor({ origin, href, lang, children }: Props) {
  function recordClick() {
    const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
    if (!mayCollectBuyerRelatedClick(document.cookie, gpc)) return
    void trackClosedEvent(BUYER_RELATED_CLICK_EVENT, { destination: href }, origin)
  }

  return (
    <a
      href={href}
      lang={lang}
      style={{ color: 'inherit', textDecoration: 'underline', overflowWrap: 'anywhere' }}
      onClick={recordClick}
      onAuxClick={event => { if (event.button === 1) recordClick() }}
    >
      {children}
    </a>
  )
}
