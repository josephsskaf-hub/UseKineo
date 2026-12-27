import type { Metadata } from 'next'
import Link from 'next/link'
import Footer from '@/components/Footer'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import { ENGINES } from '@/lib/growth/enginePageCatalog'
import { engineLandingPublicPath } from '@/lib/growth/engineLandingIntent'
import { S25_PAGE_SLUG } from '@/lib/growth/s25EnginePage'
import { PAGINA_CLARA_CLASSE, PAGINA_CLARA_FUNDO } from '@/lib/seo/paginasIaClaras2110'

export const dynamic = 'force-static'

const engine = ENGINES[S25_PAGE_SLUG]
const url = `https://www.usekineo.com/ai-video-generator/${S25_PAGE_SLUG}`
const title = `${engine.h1} | Engine archive`
const description = engine.intro

// This static route is a sibling of [engine] and does not inherit its noindex layout.
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  robots: { index: false, follow: true },
  openGraph: { title, description, url },
  twitter: { card: 'summary_large_image', title, description },
}

export default function Seedance25Archive() {
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: engine.faq.map(({ q, a }) => ({
      '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
  return (
    <main className={PAGINA_CLARA_CLASSE} style={{ minHeight: '100vh', background: PAGINA_CLARA_FUNDO, color: '#0E1116' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replace(/</g, '\\u003c') }} />
      <PaginaClaraTopo />
      <article style={{ maxWidth: 840, margin: '0 auto', padding: '44px 20px 72px', lineHeight: 1.6 }}>
        <header style={{ display: 'grid', gap: 20 }}>
          <strong style={{ color: '#0A5CFF' }}>Kineo · Engine archive</strong>
          <h1 style={{ margin: 0, lineHeight: 1.18 }}>{engine.h1}</h1>
          <p style={{ margin: 0, maxWidth: '60ch', fontSize: '1.125rem' }}>{engine.intro}</p>
          <Link href={engineLandingPublicPath('seedance')} style={{ justifySelf: 'start', color: '#0A5CFF', fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 4 }}>
            Explore Standard films →
          </Link>
        </header>
        <h2 style={{ margin: '44px 0 20px', lineHeight: 1.2 }}>About {engine.name}</h2>
        {engine.faq.map(({ q, a }) => (
          <details key={q} style={{ background: '#FFFFFF', border: '1px solid #E4E4E0', borderRadius: 12, padding: 16, marginBottom: 10 }}>
            <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{q}</summary>
            <p style={{ margin: '12px 0 0' }}>{a}</p>
          </details>
        ))}
      </article>
      <Footer />
    </main>
  )
}
