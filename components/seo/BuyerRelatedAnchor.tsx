'use client'

import type { ReactNode } from 'react'
import { trackEvent } from '@/lib/analytics'

type Props = {
  origin: string
  href: string
  lang: string
  children: ReactNode
}

export default function BuyerRelatedAnchor({ origin, href, lang, children }: Props) {
  function recordClick() {
    void trackEvent('buyer_related_link_clicked', { destination: href }, origin)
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
