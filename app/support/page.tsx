import type { Metadata } from 'next'
import Footer from '@/components/Footer'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import { LegalDocument } from '@/components/legal/LegalPage'
import NaLingua from '@/components/NaLingua'
import Ajuda from '@/components/support/Ajuda'

const EMAIL = 'mailto:support@usekineo.com'

export const metadata: Metadata = {
  title: 'Support — Kineo',
  description: 'Help with credits, a film that did not finish, billing, cancelling and scripts saved from AI assistants.',
  alternates: { canonical: '/support' },
}

export default function SupportPage() {
  return (
    <main className="kpl" data-ajuda="">
      <PaginaClaraTopo conta />
      <LegalDocument
        title={<NaLingua>How can we help?</NaLingua>}
        date="Last updated: December 29, 2026"
        description={<NaLingua>The answers people look for most are right below. For anything else, write to us.</NaLingua>}
        items={[
          { id: 'questions', label: <NaLingua>Frequently asked questions</NaLingua> },
          { id: 'write', label: <NaLingua>Write to us</NaLingua> },
        ]}>
        <Ajuda email={EMAIL} />
      </LegalDocument>
      <Footer />
    </main>
  )
}
