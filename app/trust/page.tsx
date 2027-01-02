import { publicCreateCtaHref } from '@/lib/create/entry'
import type { Metadata } from 'next'
import Link from 'next/link'
import LegalPage from '@/components/legal/LegalPage'
import TrustActions from './TrustActions'
// KINEO-COPY-EQUIPE-1610 — a linha que negava vagas de equipe contradizia o /pricing: o Business inclui BUSINESS_SEATS colegas no Studio Ads
// (lib/ads/team.ts). E o Studio Ads já tem link privado de aprovação do cliente (lib/ads/v2PostDelivery.ts), então a
// negação de "client approval portal" também saiu. Fica o que segue verdadeiro: nada de white-label nem de SSO.
import { BUSINESS_SEATS } from '@/lib/ads/team'
import { ADVERTISER_LOCATIONS, ADVERTISER_OPERATOR, ADVERTISER_SUPPORT_EMAIL } from '@/lib/legal/advertiser' // KINEO-GOOGLE-FAXINA-1011

const BASE = 'https://www.usekineo.com'
const CANONICAL = `${BASE}/trust`

export const metadata: Metadata = {
  title: 'Kineo Trust Center — Privacy, Payments & Commercial Rights',
  description:
    'Verify who operates Kineo, how payments and customer videos are handled, what commercial rights you receive, and how to contact the founder.',
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: 'Kineo Trust Center',
    description: 'Plain-language facts about privacy, payments, video ownership, refunds and who operates Kineo.',
    url: CANONICAL,
    siteName: 'Kineo',
    type: 'website',
    images: [{ url: `${BASE}/og-card.png`, width: 1200, height: 630, alt: 'Kineo Trust Center' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kineo Trust Center',
    description: 'Privacy, payments, commercial rights and direct founder contact — without invented badges.',
    images: [`${BASE}/og-card.png`],
  },
}

const FACTS = [
  {
    eyebrow: 'Operator',
    title: 'A real founder, reachable directly',
    // KINEO-GOOGLE-FAXINA-1011 — nome, cidade e e-mail vêm da fonte única (lib/legal/advertiser.ts), iguais ao perfil de
    // pagamentos do Google Ads. O /about faz 308 para cá.
    body: `Kineo is an independent software product built and operated by ${ADVERTISER_OPERATOR} (${ADVERTISER_LOCATIONS}). Product and account questions go to ${ADVERTISER_SUPPORT_EMAIL} — not an anonymous ticket marketplace.`,
    link: { href: `mailto:${ADVERTISER_SUPPORT_EMAIL}?subject=Question%20about%20Kineo`, label: `Email ${ADVERTISER_SUPPORT_EMAIL}` },
  },
  {
    eyebrow: 'Payments',
    title: 'Card details stay with Stripe',
    body: 'Checkout runs on Stripe. Kineo receives the payment result and account entitlement; it does not receive or store your full card number.',
    link: { href: '/pricing', label: 'See current plans and checkout terms' },
  },
  {
    eyebrow: 'Customer work',
    title: 'Your library is private by default',
    body: 'A completed customer video is not added to Kineo’s public galleries, public video sitemap or related-video rails. Public examples are a separate founder-approved set.',
    link: { href: '/made-with-kineo', label: 'See the separate public examples' },
  },
  {
    eyebrow: 'Commercial use',
    title: 'You keep the videos you generate',
    body: 'You can post, monetize or deliver your finished videos to a client. The service itself cannot be resold, and every AI output should be reviewed before publication.',
    link: { href: '/terms', label: 'Read the exact Terms of Service' },
  },
  {
    eyebrow: 'Data',
    title: 'Processors are named, not hidden',
    body: 'Kineo uses Supabase for authentication and data, Stripe for payment, Vercel for hosting, Resend for transactional email and the AI or stock providers required for a render.',
    link: { href: '/privacy', label: 'Read the Privacy Policy' },
  },
  {
    eyebrow: 'Purchase protection',
    title: 'Seven days to request the first-month refund',
    body: 'The first paid subscription month has a 7-day money-back guarantee. Failed generations return their credits automatically. Refund requests go directly to support.',
    link: { href: 'mailto:support@usekineo.com?subject=Kineo%20refund%20request', label: 'Contact support' },
  },
] as const

const NOT_CLAIMED = [
  'No invented customer count, retention rate or “#1 tool” badge.',
  'No SOC 2, ISO 27001 or enterprise SLA claim.',
  'No promise that AI output is factually perfect — review remains your responsibility.',
  `No white-label software or enterprise SSO (SAML) claim. Team seats exist only on Kineo Business: ${BUSINESS_SEATS} teammates for Studio Ads, using the owner's credits.`,
] as const

const FAQ = [
  {
    q: 'Is Kineo the same company as the unrelated products named “Kineo” elsewhere?',
    a: 'This Trust Center describes only the AI Shorts product at www.usekineo.com. The canonical domain is part of every link and policy on this page.',
  },
  {
    q: 'Does Kineo publish customer videos as examples?',
    a: 'No. Customer videos are private by default. Public examples come from a separate, founder-approved allowlist.',
  },
  {
    q: 'Can I use a Kineo video for a paying client?',
    a: 'Yes. The finished video can be delivered commercially. You may not resell access to Kineo itself or redistribute standalone stock footage from inside a finished render.',
  },
  {
    q: 'Where do I request account deletion or a refund?',
    a: 'Email support@usekineo.com. Data-access and deletion requests are handled under the Privacy Policy; first-month subscription refund requests are covered for seven days under the Terms.',
  },
] as const

export default function TrustPage() {
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'Kineo Trust Center',
      url: CANONICAL,
      description: metadata.description,
      mainEntity: {
        '@type': 'Organization',
        name: 'Kineo',
        url: BASE,
        founder: { '@type': 'Person', name: ADVERTISER_OPERATOR },
        email: 'support@usekineo.com',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
  ]

  return (
    <LegalPage
      date="Last reviewed · August 27, 2026"
      title="Verify Kineo before you trust it with a card or a client video"
      description={<>No borrowed logos and no anonymous superlatives. These are the concrete policies, processors and people behind the AI Shorts product at <strong>www.usekineo.com</strong>.</>}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <TrustActions />
      <section id="verification" data-label="Fast verification">
        <h2>Fast verification</h2>
        <dl>{[
          ['Canonical site', 'www.usekineo.com'],
          ['Founder', ADVERTISER_OPERATOR],
          ['Support', 'support@usekineo.com'],
          ['Payments', 'Stripe-hosted checkout'],
          ['Customer videos', 'Private by default'],
          ['Commercial output', 'Allowed under the Terms'],
        ].map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}</dl>
      </section>
      <section id="facts" data-label="Six facts you can check">
        <p className="legal-note">Six facts you can check</p>
        <h2>The promise is only as strong as the boundary</h2>
        {FACTS.map(fact => (
          <div key={fact.title} className="legal-fact">
            <div className="legal-note">{fact.eyebrow}</div>
            <h3>{fact.title}</h3>
            <p>{fact.body}</p>
            {fact.link.href.startsWith('mailto:') ? (
              <a href={fact.link.href}>{fact.link.label} →</a>
            ) : (
              <Link href={fact.link.href}>{fact.link.label} →</Link>
            )}
          </div>
        ))}
      </section>
      <section id="limits" data-label="Claims deliberately not made">
        <p className="legal-note">Claims deliberately not made</p>
        <h2>Trust does not need imaginary proof</h2>
        <p>Kineo is a young, independently operated product. That is not hidden behind enterprise language or badges that have not been earned.</p>
        <ul>{NOT_CLAIMED.map(item => <li key={item}>{item}</li>)}</ul>
      </section>
      <section id="questions" data-label="Questions before signing up">
        <h2>Questions people ask before creating an account</h2>
        {FAQ.map(item => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </section>
      <section id="preview" data-label="Verify the output">
        <h2>Verify the output before you pay</h2>
        <p>Watch public examples, create your own watermarked Fast preview without a card, and only then decide whether Kineo belongs in your workflow.</p>
        <Link href={publicCreateCtaHref("/signup?utm_source=trust&utm_medium=organic&utm_campaign=trust_center_bottom")}>Create a free preview →</Link>
      </section>
    </LegalPage>
  )
}
