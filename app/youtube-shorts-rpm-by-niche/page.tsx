// KINEO-SEO-2026-07-25 — /youtube-shorts-rpm-by-niche: the RPM-by-niche HUB.
// Targets "youtube shorts rpm by niche" / "highest rpm niches shorts". This is
// the internal-linking hub that points at every one of Kineo's real niche
// pages at /free-ai-shorts/<slug>. RPM numbers here are ESTIMATED typical
// ranges built from public creator knowledge (advertiser demand per niche),
// NOT guarantees and NOT Kineo platform data — labeled as such on the page.
// Server component, dark theme matching state-of-ai-shorts-2026. O "zero client
// JS" deste cabeçalho deixou de ser verdade em 14/08 (CalculatorClient) e em
// 15/08 (TopicGeneratorForm): são DUAS ilhas de cliente; o resto segue server e
// `force-static`. Cabeçalho que mente é a próxima decisão errada de alguém.

import FilmEnding from '@/components/seo/FilmEnding'
import { NICHES, nicheIdeas } from '@/lib/seo/shortsNiches'
import type { Metadata } from 'next'
import GoogleCreatorDoor from '@/components/seo/GoogleCreatorDoor'
// KINEO-FERRAMENTA-NA-PAGINA-2026-08-14 — ver o bloco no corpo. Client island;
// o resto da página segue server e `force-static` continua valendo.
import CalculatorClient from '@/app/shorts-money-calculator/CalculatorClient'
import { TOPO5_RPM_ENABLED } from '@/lib/seo/topo5ZeroContas0712'
import { Topo5RpmHero, TOPO_5_MAIN_CLASS } from '@/components/seo/Topo5ZeroContasHero0712'
import { AberturaComSerie } from '@/components/seo/AberturasDeBusca'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import Dobra from '@/components/seo/Dobra'
import MakeThisShort from '@/components/seo/MakeThisShort'
import OrganicCtaLink from '@/components/OrganicCtaLink'

export const dynamic = 'force-static'

export const metadata: Metadata = {
  title: 'YouTube Shorts RPM by Niche (2026) — Highest-Paying Niches Ranked',
  description:
    'Which YouTube Shorts niches pay the most in 2026? An honest, estimated RPM-by-niche ranking — finance and business at the top, entertainment and gaming at the bottom — with why advertiser demand drives it. Ranges are typical estimates, not guarantees.',
  alternates: { canonical: 'https://www.usekineo.com/youtube-shorts-rpm-by-niche' },
  openGraph: {
    title: 'YouTube Shorts RPM by Niche (2026) — Highest-Paying Niches Ranked',
    description:
      'An honest, estimated ranking of YouTube Shorts RPM by niche for 2026, and why advertiser demand — not luck — is the #1 lever on what you earn.',
    url: 'https://www.usekineo.com/youtube-shorts-rpm-by-niche',
    type: 'article',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'YouTube Shorts RPM by Niche (2026)',
    description:
      'Highest-paying YouTube Shorts niches ranked by estimated RPM, and why niche is the #1 lever on earnings.',
  },
}

const QA: { q: string; a: string }[] = [
  {
    q: 'Which YouTube Shorts niche has the highest RPM?',
    a: 'Finance and make-money content typically has the highest Shorts RPM — often an estimated $0.15–$0.40+ per 1,000 monetized views — because brokers, fintech apps, credit cards and trading platforms bid aggressively for those viewers. Business, crypto and luxury follow closely. These are estimated typical ranges, not guarantees: your actual RPM depends on audience country, season and the specific advertisers YouTube matches to your videos.',
  },
  {
    q: 'Do faceless niches pay well on YouTube Shorts?',
    a: 'It depends entirely on the topic, not on whether a face is shown. A faceless finance, business or crypto channel can earn a high RPM, while a faceless animals, gaming or entertainment channel earns a low one — even with far more views. Faceless just describes the production style; advertiser demand for the niche is what sets the RPM.',
  },
  {
    q: 'Why is finance RPM higher than entertainment RPM?',
    a: 'RPM is driven by how much advertisers will pay to reach your audience. A finance viewer might be about to open a brokerage account or apply for a credit card, so financial advertisers bid a high CPM to reach them. An entertainment or gaming viewer is worth far less to most advertisers, so the winning bids — and your RPM — are much lower, even at identical view counts.',
  },
  {
    q: 'Can I just make videos in the highest-RPM niche to earn more?',
    a: 'Higher-RPM niches are also more competitive and harder to grow in, so total earnings are RPM multiplied by views. A lower-RPM niche with huge, reliable reach can out-earn a high-RPM niche you cannot grow. The best approach is picking a niche you can consistently publish in, then using RPM as a tie-breaker between options you could realistically sustain.',
  },
  {
    q: 'Are these Shorts RPM numbers guaranteed?',
    a: 'No. Every range on this page is an estimated typical band drawn from public creator knowledge about advertiser demand, not a promise and not Kineo platform data. Real Shorts RPM varies widely by audience geography, time of year, video length, brand-safety settings and the exact advertisers YouTube serves. Treat these as directional guidance for choosing a niche, not a forecast of your earnings.',
  },
]

const CAMPAIGN = 'conv3012_youtube-shorts-rpm-by-niche'
const PAGE_BG = '#000'
const CARD = { background: '#161618', border: '1px solid #2a2a2d', borderRadius: 14 }
const ACCENT = '#2997ff'
const MUTED = '#86868b'

const TIER_COLOR: Record<string, string> = {
  Top: '#30d158',
  High: '#64d2ff',
  'Upper-mid': '#2997ff',
  Mid: '#bf5af2',
  Lower: '#86868b',
}

export default function ShortsRpmByNichePage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: QA.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.usekineo.com' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'YouTube Shorts RPM by Niche',
        item: 'https://www.usekineo.com/youtube-shorts-rpm-by-niche',
      },
    ],
  }

  return (
    <main
      className={TOPO_5_MAIN_CLASS}
      style={{
        background: PAGE_BG,
        minHeight: '100vh',
        color: '#f5f5f7',
        fontFamily:
          'var(--font-sans), Arial, sans-serif',
        padding: 0,
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c') }}
      />
      <PaginaClaraTopo filmCampaign={CAMPAIGN} conta />
      <AberturaComSerie
        titulo="YouTube Shorts RPM by Niche (2026)"
        resposta="Finance and make-money Shorts sit at the top: an estimated $0.15 to $0.40+ per 1,000 monetized views."
        serie="nichos"
        starter={{ label: 'Choose your niche', submit: 'Start my Short', niches: nicheIdeas }}
        campanha={CAMPAIGN}
        ancora="rpm-start-a-short"
      />
      <div className="cena-bloco cena-corpo">
        <p
          style={{
            color: ACCENT,
            fontWeight: 700,
            fontSize: '0.85rem',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            margin: '0 0 12px',
          }}
        >
          Shorts monetization guide — 2026
        </p>
        <p style={{ color: MUTED, fontSize: '1.08rem', lineHeight: 1.6, margin: '0 0 8px' }}>
          Not all Shorts views are worth the same money. The single biggest lever
          on what you earn is your niche — because your niche decides which
          advertisers are willing to bid to reach your audience. Below is an
          honest, ranked estimate of YouTube Shorts RPM by niche for 2026, with a
          link to a ready-to-use content niche for every row.
        </p>
        <p style={{ color: MUTED, fontSize: '0.9rem', lineHeight: 1.6, margin: '0 0 40px' }}>
          Every dollar range on this page is an <strong style={{ color: '#d2d2d7' }}>estimated
          typical band</strong>, not a guarantee and not Kineo platform data. Real
          RPM swings widely by country, season and audience. Treat these as
          directional guidance for choosing a niche.
        </p>

        <GoogleCreatorDoor sourcePage="/youtube-shorts-rpm-by-niche" />

        {TOPO5_RPM_ENABLED ? <Topo5RpmHero /> : null}

        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 12px' }}>
          RPM vs CPM: what actually hits your bank account
        </h2>
        <p style={{ color: '#d2d2d7', fontSize: '0.98rem', lineHeight: 1.65, margin: '0 0 12px' }}>
          These two numbers get mixed up constantly, and the difference matters
          when you compare niches. <strong>CPM</strong> (cost per mille) is what an
          advertiser pays YouTube for 1,000 ad impressions. <strong>RPM</strong>{' '}
          (revenue per mille) is what actually lands in{' '}
          <em>your</em> pocket per 1,000 <em>video views</em>, after YouTube takes
          its share and after accounting for the many views that never showed a
          monetizable ad at all. RPM is always the more honest number for a
          creator, because it already bakes in the gap between &ldquo;an ad was
          sold&rdquo; and &ldquo;you got paid.&rdquo;
        </p>
        <p style={{ color: '#d2d2d7', fontSize: '0.98rem', lineHeight: 1.65, margin: '0 0 12px' }}>
          Shorts monetization works differently from long-form. Instead of ads
          running on your individual video, ad revenue from the entire Shorts feed
          is pooled, used first to pay music licensing, and the remainder is shared
          out to creators based on views — and only then does your revenue share
          and the 45% creator split apply. The practical result is that Shorts RPM
          is much lower than long-form RPM across the board. But the{' '}
          <strong>relative</strong> ranking between niches still holds: a finance
          audience is worth far more to advertisers than a gaming audience, and
          that flows through the pool to you.
        </p>

        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 12px' }}>
          Why niche is the #1 RPM lever
        </h2>
        <p style={{ color: '#d2d2d7', fontSize: '0.98rem', lineHeight: 1.65, margin: '0 0 12px' }}>
          You can improve retention, hook harder and post more often, and all of
          that grows your <em>views</em>. But your <em>RPM</em> is set almost
          entirely by advertiser demand for your audience, and advertiser demand
          is a function of what your viewers are about to buy. A viewer watching a
          finance Short may be minutes away from opening a brokerage account,
          applying for a credit card or downloading a trading app. Financial
          advertisers know this, so they bid high CPMs to appear next to that
          content. A viewer watching an animal compilation is delightful to have,
          but worth very little to most advertisers — so the winning bids, and your
          RPM, stay low even if the animal channel pulls ten times the views.
        </p>
        <p style={{ color: '#d2d2d7', fontSize: '0.98rem', lineHeight: 1.65, margin: '0 0 12px' }}>
          This is also why the &ldquo;faceless&rdquo; label tells you nothing about
          pay. Faceless is a production style, not an economic category. A faceless
          finance or business channel sits at the top of the RPM table; a faceless
          gaming or entertainment channel sits at the bottom. The camera setup is
          irrelevant — the advertiser demand for the topic is everything.
        </p>
        <p style={{ color: '#d2d2d7', fontSize: '0.98rem', lineHeight: 1.65, margin: '0 0 28px' }}>
          One honest caveat before the ranking: total earnings are RPM multiplied
          by views, and the highest-RPM niches are usually the most competitive and
          the hardest to grow in. A lower-RPM niche you can post in every single day
          — and actually grow — can out-earn a high-RPM niche where you stall at a
          few hundred views. Use RPM as a tie-breaker between niches you could
          realistically sustain, not as the only input.
        </p>

        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 6px' }}>
          YouTube Shorts RPM by niche — ranked (estimated)
        </h2>
        <p style={{ color: MUTED, fontSize: '0.9rem', lineHeight: 1.6, margin: '0 0 16px' }}>
          Estimated typical RPM per 1,000 monetized Shorts views, highest to
          lowest. Ranges are directional estimates from public creator knowledge,
          not guarantees. Each niche links to a ready-made Kineo content niche you
          can start generating today.
        </p>
        <ol style={{ listStyle: 'none', padding: 0, margin: '0 0 20px', display: 'grid', gap: 8 }}>
          {NICHES.map((n, i) => (
            <li
              key={n.slug}
              className="cena-nicho"
              style={{ ...CARD, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 14 }}
            >
              <span style={{ color: ACCENT, fontWeight: 800, minWidth: 28 }}>{i + 1}.</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <a
                  href={`/free-ai-shorts/${n.slug}`}
                  style={{ color: '#f5f5f7', fontWeight: 700, fontSize: '0.98rem', textDecoration: 'none' }}
                >
                  {n.label} →
                </a>
                <p style={{ color: MUTED, fontSize: '0.85rem', margin: '3px 0 0', lineHeight: 1.5 }}>{n.why}</p>
              </div>
              <div style={{ textAlign: 'right', minWidth: 118 }}>
                <span style={{ color: '#d2d2d7', fontSize: '0.92rem', fontWeight: 700, display: 'block' }}>
                  {n.rpm}
                </span>
                <span
                  style={{
                    color: TIER_COLOR[n.tier],
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  {n.tier}
                </span>
              </div>
              <div className="cena-nicho-ideia">
                <p>{n.idea}</p>
                <MakeThisShort idea={n.idea} campaign={CAMPAIGN} row={i + 1} />
              </div>
            </li>
          ))}
        </ol>
        <p style={{ color: MUTED, fontSize: '0.82rem', lineHeight: 1.6, margin: '0 0 48px' }}>
          RPM ranges are estimated typical bands for planning purposes only — your
          real numbers depend on audience country, season, video length and the
          advertisers YouTube serves. See{' '}
          <a href="/how-much-do-youtube-shorts-pay" style={{ color: ACCENT, textDecoration: 'none' }}>
            how much YouTube Shorts pay
          </a>
          .
        </p>

        {/* ═══ KINEO-FERRAMENTA-NA-PAGINA-2026-08-14 ═══════════════════════════
            Esta página é uma TABELA DE RPM POR NICHO e a calculadora da casa
            tem um SELETOR DE NICHO que aplica exatamente essas bandas. Era o
            par mais óbvio do site e estava resolvido com a frase "run your own
            scenario in the Shorts money calculator" — um link que, somado ao
            link igual em /how-much-do-youtube-shorts-pay, entregou **0 sessões
            em 30 dias** para aquela URL.
            A frase saiu (era o convite para sair da página), a ferramenta
            entrou. Mesmo componente importado, nunca uma cópia. */}
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 12px' }}>
          Run the numbers for your niche
        </h2>
        <p style={{ color: MUTED, lineHeight: 1.7, fontSize: '0.95rem', margin: '0 0 16px' }}>
          Pick your niche below and add your own views and posting rate — the
          estimate uses the same RPM bands as the table above.
        </p>
        <div style={{ margin: '0 0 36px' }}>
          <CalculatorClient campaign={CAMPAIGN} />
        </div>

        <section style={{ ...CARD, padding: '20px 20px', margin: '0 0 48px', borderColor: ACCENT }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0 0 8px' }}>
            Start in a high-RPM niche
          </h2>
          <p style={{ color: '#d2d2d7', lineHeight: 1.6, fontSize: '0.95rem', margin: '0 0 4px' }}>
            Pick a niche from the ranking above and generate your first faceless
            Short. Review your idea and credits in Film before generating.
          </p>
          <p><OrganicCtaLink href="#rpm-start-a-short" source={CAMPAIGN} placement="anchor_mid_page" analyticsEvent="organic_handoff_opened" focusTargetId="rpm-start-a-short" className="cena-vai">Make my first Short</OrganicCtaLink></p>
        </section>

        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 16px' }}>
          Frequently asked questions
        </h2>
        <div className="cena-lista">
          {QA.map((item) => <Dobra key={item.q} titulo={<h3>{item.q}</h3>}><p>{item.a}</p></Dobra>)}
        </div>

        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 12px' }}>
          Keep going
        </h2>
        <ul style={{ color: MUTED, lineHeight: 1.9, fontSize: '0.95rem', paddingLeft: 20, margin: '0 0 40px' }}>
          <li>
            <a href="/how-much-do-youtube-shorts-pay" style={{ color: ACCENT, textDecoration: 'none' }}>
              How much do YouTube Shorts pay?
            </a>{' '}
            — the full breakdown of Shorts monetization and realistic earnings.
          </li>
          <li>
            <a href="/shorts-money-calculator" style={{ color: ACCENT, textDecoration: 'none' }}>
              Shorts money calculator
            </a>{' '}
            — plug in views and RPM to estimate your revenue.
          </li>
          <li>
            <a href="/best-ai-shorts-generators" style={{ color: ACCENT, textDecoration: 'none' }}>
              Best AI Shorts generators
            </a>{' '}
            — tools compared for making faceless Shorts at scale.
          </li>
          <li>
            <a href="/faceless-video-generator" style={{ color: ACCENT, textDecoration: 'none' }}>
              Faceless video generator
            </a>{' '}
            — make a narrated Short in the niche you picked, from one prompt.
          </li>
          <li>
            <a href="/free-ai-shorts" style={{ color: ACCENT, textDecoration: 'none' }}>
              All Kineo niches
            </a>{' '}
            — browse every ready-made faceless niche in one place.
          </li>
        </ul>

        <p style={{ color: MUTED, fontSize: '0.82rem', lineHeight: 1.7 }}>
          RPM figures on this page are estimated typical ranges compiled from
          public creator knowledge about per-niche advertiser demand as of 2026.
          They are not guarantees, not financial advice and not measured Kineo
          platform data. YouTube Shorts revenue depends on many factors outside any
          creator&rsquo;s control. Questions: hello@usekineo.com.
        </p>
      </div>
      <FilmEnding idea={nicheIdeas[0].idea} anchor="rpm-start-a-short" submit="Start my Short">
        <h2>What would your first Short say?</h2>
        <p>Pick a topic you can explain in your own words. Kineo turns your idea into a faceless Short with narration and captions.</p>
      </FilmEnding>
    </main>
  )
}
