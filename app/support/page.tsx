import type { Metadata } from 'next'
import Footer from '@/components/Footer'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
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
      <Ajuda email={EMAIL} />
      <Footer />
    </main>
  )
}
