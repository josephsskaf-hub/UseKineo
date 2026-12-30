'use client'

import { useEffect, type ReactNode } from 'react'
import { iniciarProtecao3012 } from '@/lib/quebra2912'
import type { FreeTierOffer } from '@/lib/freeTierOffer'
import { AccountMenuScopeProvider } from '@/components/AccountMenuScope'
import ReturnFilm from '@/components/video/ReturnFilm2912'
import { ACCOUNT_MENU_MAY_RENDER } from '@/lib/ui/unifiedAccountMenu'
import SourceCapture from '@/components/SourceCapture'
import VisitPageSignal from '@/components/VisitPageSignal'
import VisitStaySignal from '@/components/VisitStaySignal' // KINEO-FICOU-NA-PAGINA-2512
// KINEO-FLUXO-NOVO-2026-09-25 — ouvinte único do nav_item_clicked (lê só data-nav-*; ver lib/navTelemetry.ts).
import NavClickTelemetry from '@/components/NavClickTelemetry'
import CheckoutResumeBanner from '@/components/CheckoutResumeBanner'
import PerguntaSaidaCheckout from '@/components/checkout/PerguntaSaidaCheckout' // KINEO-ATAQUE-CHECKOUT-3011 — a pergunta a quem volta da Stripe sem pagar (só com checkout aberto e não pago)
import AutopilotPilotResumeBanner from '@/components/AutopilotPilotResumeBanner'
// KINEO-CHECKOUT-REDIRECT-2026-08-08 — montado UMA vez, aqui, de propósito:
// existem 15 superfícies de checkout no repo e o fallback tem que valer para
// todas. Uma superfície esquecida seria exatamente a que perderia a venda.
import CheckoutStalledCta from '@/components/CheckoutStalledCta'
import InstallAppBanner from '@/components/InstallAppBanner'
import CreditBalanceNotice from '@/components/billing/CreditBalanceNotice'
import Maestro from './Maestro2912'
import { FreeTierOfferProvider } from '@/components/FreeTierOfferProvider'

// A referência pelo módulo do layout evita que o Next associe o provedor ao pacote da home.
export { InterfaceLanguageProvider } from './InterfaceLanguage'
export { default as ConsentManager } from './ConsentManager'

// Uma única referência de cliente no RSC para estes componentes já interativos.
// A oferta e a árvore da página continuam vindo do servidor. A ordem dos efeitos é a mesma.
export default function SiteClient({ offer, children }: { offer: FreeTierOffer; children: ReactNode }) {
  useEffect(iniciarProtecao3012, [])
  return (
    <FreeTierOfferProvider offer={offer}>
      <VisitPageSignal />
      <VisitStaySignal />
      <SourceCapture />
      <NavClickTelemetry />
      <AccountMenuScopeProvider><Maestro>
      <CheckoutResumeBanner />
      <AutopilotPilotResumeBanner />
      <CheckoutStalledCta />
      <PerguntaSaidaCheckout origem="retorno" />
      <InstallAppBanner />
      {ACCOUNT_MENU_MAY_RENDER && <ReturnFilm />}
      <CreditBalanceNotice />
      {children}
      </Maestro></AccountMenuScopeProvider>
    </FreeTierOfferProvider>
  )
}
