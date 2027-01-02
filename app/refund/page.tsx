// KINEO-GOOGLE-FAXINA-1011 [fundador 10/11: "escrever no google… com dados, e motivos reais, sem erros"] — /refund dava
// 404 e o revisor do Google Ads procura a política de reembolso. NADA de política nova: a frase é a MESMA constante que o
// /pricing, o modal de upgrade e a faixa de confiança já mostram (MONEY_BACK_GUARANTEE, lib/checkoutPricing.ts), e o
// texto completo continua na seção 4 dos Termos. Guardião: scripts/test-google-faxina-1011.mjs.
import type { Metadata } from 'next'
import Link from 'next/link'
import LegalPage from '@/components/legal/LegalPage'
import AdvertiserIdentity from '@/components/AdvertiserIdentity'
import { MONEY_BACK_GUARANTEE } from '@/lib/checkoutPricing'

export const metadata: Metadata = {
  title: 'Refund policy — Kineo',
  description: MONEY_BACK_GUARANTEE,
  alternates: { canonical: '/refund' },
}

export default function RefundPage() {
  return (
    <LegalPage title="Refund policy" date="Last updated: November 11, 2026"
      description="Check the refund window and how to contact support.">
      <section id="policy" data-label="Refund window">
        <h2>Refund window</h2>
        <p data-refund-policy="">{MONEY_BACK_GUARANTEE}</p>
      </section>
      <section id="request" data-label="How to request a refund">
        <h2>How to request a refund</h2>
        <p>
          To request it, email{' '}
          <a href="mailto:support@usekineo.com">support@usekineo.com</a>.
        </p>
      </section>
      <section id="terms" data-label="Full terms">
        <h2>Full terms</h2>
        <p>
          The full terms are in section 4 of the <Link href="/terms">Terms of Service</Link>. For anything
          else, see <Link href="/support">Support</Link>.
        </p>
        <AdvertiserIdentity />
      </section>
    </LegalPage>
  )
}
