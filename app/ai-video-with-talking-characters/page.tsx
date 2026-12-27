// #289 — KINEO-SEO-FALA-2026-08-23. Página de intenção alta para o cluster
// Narrated character films. MiniMax H3 is no longer offered.
// Nenhuma promessa que o produto não entregue hoje.
import { STANDARD_FILM_ROUTE } from '@/lib/seo/citacoesRotina1711'
import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import Link from 'next/link'
import Footer from '@/components/Footer'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import { TRIAL_CREDITS_SHOWN, creditCostForDuration } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { STARTER_MONTH } from '@/lib/marketingPrice'
import { buildEngineLandingSignupHref } from '@/lib/growth/engineLandingIntent'

const BASE = 'https://www.usekineo.com'
const INTENT_CAMPAIGN = 'seo_talking_characters'
const STANDARD_60_CREDITS = creditCostForDuration('cinematic_ai', true, 60)
const TALKING_CHARACTERS_SIGNUP_HREF = buildEngineLandingSignupHref({ engine: 'seedance', campaign: INTENT_CAMPAIGN })

export const metadata: Metadata = {
  title: 'AI Character Videos With Narration | Kineo',
  description:
    'Turn a character and a script into a narrated film. Check how Standard handles dialogue and what a 60-second film costs.',
  alternates: { canonical: `${BASE}/ai-video-with-talking-characters` },
  openGraph: {
    title: 'Make a narrated character film',
    description:
      'Give your character a goal and tell the story with scenes, narration and captions.',
    url: `${BASE}/ai-video-with-talking-characters`,
    type: 'website',
    images: [{ url: `${BASE}/og-image.png`, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Make a narrated character film | Kineo',
    description: 'Turn one script into a narrated character film.',
    images: [`${BASE}/og-image.png`],
  },
}

const HOW: { n: string; t: string; d: string }[] = [
  { n: '1', t: 'Introduce your character', d: 'Name the character and describe one thing they want.' },
  { n: '2', t: 'Write for a narrator', d: 'Give each scene one visible action. Let the voice explain why it matters.' },
  { n: '3', t: 'Review and create', d: 'Check your script, format and credit estimate before making the film.' },
]

const WHY: { t: string; d: string }[] = [
  { t: 'Start with an action', d: 'A fox hiding a letter gives the viewer a question to follow.' },
  { t: 'Add a reason', d: 'The narrator reveals that the letter is a birthday surprise.' },
  { t: 'Finish with a reveal', d: 'Show the friend finding the letter.' },
]

const ENGINES: { name: string; credits: string; d: string }[] = [
  { name: "Standard", credits: `${STANDARD_60_CREDITS} credits / 60s`, d: `Standard uses ${STANDARD_FILM_ROUTE}.` },
]

const FAQ: { q: string; a: string }[] = [
  { q: 'Can I make a character speak on camera?', a: 'Standard creates narrated scenes. It does not guarantee lip sync or a separate voice for each character.' },
  { q: 'Can I choose MiniMax H3?', a: 'MiniMax H3 is no longer available for new films. You may see its label on older examples.' },
  { q: 'How much does it cost?', a: `A 60-second Standard film costs ${STANDARD_60_CREDITS} credits. Eligible accounts receive ${TRIAL_CREDITS_SHOWN} trial credits. These do not cover a full 60-second Standard film. Paid plans start at ${STARTER_MONTH}. Check the credit estimate before submitting.` },
]

export default function TalkingCharactersPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }
  const howToJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to make a narrated character film',
    description: 'Tell a character story with narration and generated scenes.',
    totalTime: 'PT20M',
    step: HOW.map((s) => ({
      '@type': 'HowToStep',
      position: Number(s.n),
      name: s.t,
      text: s.d,
      url: `${BASE}/ai-video-with-talking-characters#step-${s.n}`,
    })),
  }
  const h2: CSSProperties = { fontSize: 'clamp(1.3rem, 3.5vw, 1.7rem)', fontWeight: 800, margin: '44px 0 12px' }
  const p: CSSProperties = { fontSize: '1rem', color: '#86868b', lineHeight: 1.65, margin: '0 0 12px' }
  const card: CSSProperties = { background: '#161618', border: '1px solid #2a2a2d', borderRadius: 14, padding: '16px 18px' }

  return (
    <main style={{ minHeight: '100vh', background: '#000', color: '#f5f5f7', fontFamily: 'var(--font-sans), Arial, sans-serif' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd).replace(/</g, '\\u003c') }} />
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '64px 20px 88px' }}>
        <span style={{ display: 'inline-block', fontSize: 12, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#2997ff', border: '1px solid rgba(41,151,255,0.4)', background: 'rgba(41,151,255,0.12)', borderRadius: 999, padding: '6px 12px' }}>
          Talking Characters
        </span>
        <h1 style={{ fontSize: 'clamp(1.9rem, 5vw, 2.8rem)', fontWeight: 900, lineHeight: 1.12, margin: '18px 0 0' }}>
          Make a narrated character film
        </h1>
        <p style={{ fontSize: '1.08rem', color: '#86868b', lineHeight: 1.6, margin: '16px 0 0' }}>
          Give your character a goal and show what happens next. Standard uses narration over the action. It does not guarantee lip sync.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, margin: '26px 0 0' }}>
          <OrganicCtaLink href={TALKING_CHARACTERS_SIGNUP_HREF} source={INTENT_CAMPAIGN} placement="hero" style={{ background: '#f5f5f7', color: '#000', fontWeight: 800, padding: '14px 26px', borderRadius: 980, textDecoration: 'none' }}>Open Standard →</OrganicCtaLink>
          <Link href="/pricing" style={{ border: '1px solid #48484a', color: '#f5f5f7', fontWeight: 700, padding: '14px 22px', borderRadius: 980, textDecoration: 'none' }}>See pricing</Link>
        </div>
        <p style={{ fontSize: 13, color: '#2997ff', fontWeight: 700, margin: '12px 0 0' }}>
          Narrated scenes · Captions · No voice cloning needed
        </p>
        <p style={{ fontSize: 12.5, color: '#86868b', lineHeight: 1.55, margin: '8px 0 0', maxWidth: 650 }}>
          Eligible accounts receive {TRIAL_CREDITS_SHOWN} trial credits. A 60-second Standard film costs {STANDARD_60_CREDITS} credits and needs additional balance.
        </p>

        <h2 style={h2}>How to build your film</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          {HOW.map((s) => (
            <div id={`step-${s.n}`} key={s.n} style={{ ...card, display: 'flex', gap: 14, scrollMarginTop: 24 }}>
              <span style={{ flex: 'none', width: 30, height: 30, borderRadius: 8, background: 'rgba(41,151,255,0.18)', color: '#2997ff', fontWeight: 800, display: 'grid', placeItems: 'center' }}>{s.n}</span>
              <div>
                <h3 style={{ margin: '2px 0 6px', fontSize: '1.02rem', fontWeight: 800 }}>{s.t}</h3>
                <p style={{ ...p, margin: 0, fontSize: '0.95rem' }}>{s.d}</p>
              </div>
            </div>
          ))}
        </div>

        <h2 style={h2}>A story in three scenes</h2>
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          {WHY.map((w) => (
            <div key={w.t} style={card}>
              <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 800 }}>{w.t}</h3>
              <p style={{ ...p, margin: 0, fontSize: '0.94rem' }}>{w.d}</p>
            </div>
          ))}
        </div>

        <h2 style={h2}>Standard film cost</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          {ENGINES.map((e) => (
            <div key={e.name} style={card}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900 }}>{e.name}</h3>
                <span style={{ fontSize: 12, fontWeight: 800, color: '#2997ff' }}>{e.credits}</span>
              </div>
              <p style={{ ...p, margin: '6px 0 0', fontSize: '0.95rem' }}>{e.d}</p>
            </div>
          ))}
        </div>
        <p style={{ ...p, fontSize: 13, marginTop: 12 }}>
          Every finished video is labelled with the engine that rendered it — the badge is never decorative.{' '}
          <Link href="/ai-video-generator" style={{ color: '#2997ff' }}>Compare video models</Link>.
        </p>

        <h2 style={h2}>Questions</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {FAQ.map((f) => (
            <div key={f.q} style={card}>
              <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', fontWeight: 800 }}>{f.q}</h3>
              <p style={{ ...p, margin: 0, fontSize: '0.94rem' }}>{f.a}</p>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 44, padding: 24, background: '#101012', border: '1px solid #2a2a2d', borderRadius: 18, textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 'clamp(1.25rem, 4vw, 1.6rem)', fontWeight: 900 }}>
            Start your character story
          </h2>
          <p style={{ ...p, margin: '0 auto 18px', maxWidth: 520 }}>
            Review the cost in Studio before submitting. Paid plans start at {STARTER_MONTH}.
          </p>
          <OrganicCtaLink href={TALKING_CHARACTERS_SIGNUP_HREF} source={INTENT_CAMPAIGN} placement="footer" style={{ background: '#2997ff', color: '#fff', fontWeight: 800, padding: '14px 28px', borderRadius: 980, textDecoration: 'none', display: 'inline-block' }}>
            Open Standard →
          </OrganicCtaLink>
        </div>
      </div>
      <Footer />
    </main>
  )
}
