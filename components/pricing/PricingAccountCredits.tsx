'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { useAccountMenuScope } from '@/components/AccountMenuScope'
import { useAccountOfferImpression, useVisibleAccountOffer } from '@/components/billing/useVisibleAccountOffer'
import { BUY_CREDITS_LABEL, BUY_CREDITS_OPENED_EVENT, BuyCreditsModal } from '@/components/billing/BuyCreditsEntry'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { PRICING_CREDITS_SURFACE } from '@/lib/ui/unifiedAccountMenu'

/** `soCompra`: sem crédito à venda para esta conta, não mostra nada (a página já tem os planos à vista). */
export default function PricingAccountCredits({ signedIn, soCompra = false }: { signedIn: boolean | null; soCompra?: boolean }) {
  const scope = useAccountMenuScope()
  return scope ? <PricingCreditAction signedIn={signedIn} soCompra={soCompra} /> : null
}

function PricingCreditAction({ signedIn, soCompra }: { signedIn: boolean | null; soCompra: boolean }) {
  const t = useUiCopy()
  const region = useRef<HTMLDivElement>(null)
  const buy = useRef<HTMLButtonElement>(null)
  const offer = useVisibleAccountOffer(PRICING_CREDITS_SURFACE, signedIn === true, region)
  useAccountOfferImpression(PRICING_CREDITS_SURFACE, offer, buy)
  const [tentativa, mudar] = useState(0)
  const open = tentativa > 0
  const action = 'inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border)] px-4 text-sm font-semibold text-[var(--accent)]'

  return <div className="mx-auto mt-8 flex max-w-5xl justify-center" data-pricing-account-credits="" ref={region}>
    {offer ? <button ref={buy} type="button" className={action} onClick={() => {
      void trackEvent(BUY_CREDITS_OPENED_EVENT, { surface: PRICING_CREDITS_SURFACE })
      mudar(n => n + 1)
    }}>{t(BUY_CREDITS_LABEL)}</button>
      : soCompra ? null : <Link href="#plans" className={action}>{t(signedIn ? 'Upgrade' : 'See plans')}</Link>}
    {offer && open && <BuyCreditsModal key={tentativa} offer={offer} surface={PRICING_CREDITS_SURFACE} onClose={() => mudar(0)} />}
  </div>
}
