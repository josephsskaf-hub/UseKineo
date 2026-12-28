// KINEO-SEO-2026-07-25 — "Can You Monetize AI-Generated Videos on YouTube?"
// Kills the #1 pre-purchase objection for an AI Shorts tool. Targets
// "can you monetize ai generated videos on youtube" / "youtube ai content
// policy 2026". Factual, balanced policy explainer — NOT promotional, and no
// guarantees about monetization approval. Server component, zero client JS.
// Policy references reflect YouTube's July 2025 YouTube Partner Program (YPP)
// monetization-policies update and the altered/synthetic content disclosure
// requirement. Always link users to YouTube's own policies — rules change.

import type { Metadata } from 'next'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import { swapFreeTierCopy as ft } from '@/lib/freeTierOffer'
import { creditosDesde, getFreeTierOffer } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import OriginalityRecipeBuilder from './OriginalityRecipeBuilder'
// KINEO-BING-SEO-1510 — "does youtube pay for ai generated videos": 152 impressões no Bing em 3 meses, 0 cliques, posição
// 7,2. O título perguntava outra coisa ("Can You Monetize…") e a description tinha 249 caracteres (o Bing corta em 160).
// Agora o título É a pergunta, a resposta abre a página em 3 frases, cada fato do YouTube vem da página oficial com a data
// da leitura (lib/seo/bingSeo1510.ts), e a página diz o que a Kineo faz e o que NÃO faz — nenhuma promessa de monetização.
import { BING_SEO_1510_CHECKED_LABEL, MONETIZE_DESCRIPTION_1510, MONETIZE_TITLE_1510, kineoFits1510, monetizationAnswer1510 } from '@/lib/seo/bingSeo1510'
import { TOPO5_MONETIZE_ENABLED } from '@/lib/seo/topo5ZeroContas0712'
import { Topo5MonetizeHero, TOPO_5_MAIN_CLASS } from '@/components/seo/Topo5ZeroContasHero0712'
import { AberturaComSerie } from '@/components/seo/AberturasDeBusca'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import Dobra from '@/components/seo/Dobra'

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = copy atual).
const OFFER = getFreeTierOffer()

export const dynamic = 'force-static'

const LAST_UPDATED = 'October 15, 2026' // KINEO-BING-SEO-1510 — revisão das fontes oficiais
const ANSWER = monetizationAnswer1510()
const { paragraph: KINEO_FITS_1510, cta: KINEO_FITS_CTA_1510 } = kineoFits1510() // KINEO-BING-SEO-1510 — sem "consistent host"

export const metadata: Metadata = {
  title: MONETIZE_TITLE_1510,
  description: MONETIZE_DESCRIPTION_1510,
  alternates: { canonical: 'https://www.usekineo.com/can-you-monetize-ai-videos' },
  openGraph: {
    title: MONETIZE_TITLE_1510,
    description:
      'YouTube did not ban AI content. It penalizes inauthentic, mass-produced and reused content with no added value. Here is what actually qualifies for monetization in 2026.',
    url: 'https://www.usekineo.com/can-you-monetize-ai-videos',
    type: 'article',
  },
  twitter: {
    card: 'summary_large_image',
    title: MONETIZE_TITLE_1510,
    description:
      'YouTube did not ban AI. It penalizes inauthentic, mass-produced, reused content. What actually qualifies for monetization in 2026.',
  },
}

const PASSES: { title: string; detail: string }[] = [
  {
    title: 'An original script or angle',
    detail:
      'The video says something specific — a point of view, a curated list, a clear narrative — rather than reading a generic block of text anyone could have generated with one prompt.',
  },
  {
    title: 'A consistent show, voice or format',
    detail:
      'A recognizable host, a repeatable format and a channel identity signal a real creator behind the channel, not an anonymous upload farm.',
  },
  {
    title: 'Genuine value in each video',
    detail:
      'The viewer learns, feels or is entertained by something. Commentary, analysis, storytelling, curation or original framing all count as transformation.',
  },
  {
    title: 'Disclosure where required',
    detail:
      'Realistic altered or synthetic media (a real-looking person, place or event that did not really happen) is disclosed with YouTube’s tool, so viewers are not misled.',
  },
]

const FAILS: { title: string; detail: string }[] = [
  {
    title: 'Raw text-to-speech over stock, zero angle',
    detail:
      'A robotic voice reading unedited AI text over random stock clips, with no original point, no host and no reason to exist beyond filling a slot.',
  },
  {
    title: 'Identical templated reuploads',
    detail:
      'The same template, structure and voice churned out at scale with only the topic swapped — the kind of mass-produced, repetitious output the 2025 policy update names directly.',
  },
  {
    title: 'Reused content with no transformation',
    detail:
      'Someone else’s video, article or clip republished with no meaningful commentary, editing or added value — "reused content" has failed YPP review for years, AI or not.',
  },
  {
    title: 'Misleading undisclosed synthetic media',
    detail:
      'Realistic AI depictions of real people or events presented as genuine, with no disclosure — a policy and trust problem on top of a monetization one.',
  },
]

const QA: { q: string; a: string }[] = [
  // KINEO-BING-SEO-1510 — a pergunta exata da consulta do Bing, respondida com as 3 frases do topo (visível = JSON-LD).
  { q: 'Does YouTube pay for AI-generated videos?', a: ANSWER.summary.join(' ') },
  {
    q: 'Can you monetize AI-generated videos on YouTube?',
    a: 'Yes. YouTube allows AI-assisted videos in the YouTube Partner Program and does not demonetize a video simply because AI helped make it. What matters is whether the video is original and adds value. Videos that are inauthentic, mass-produced, repetitious or reused with no transformation can be denied monetization — but that applies to human-made content too, and always has.',
  },
  {
    q: 'Did YouTube ban AI content in 2025?',
    a: 'No. This is a common misreading. In mid-2025 YouTube updated (and clarified the wording of) its YouTube Partner Program monetization policies to better describe the kind of content that has never qualified: mass-produced, repetitious and inauthentic uploads. It was a clarification of long-standing "reused content" and "authenticity" rules, not a new ban on AI. AI tools remain fully allowed.',
  },
  {
    q: 'What AI content gets demonetized?',
    a: 'Content with no original contribution: raw AI text-to-speech read over stock footage with no point of view, identical templated videos uploaded at scale with only the topic swapped, and reused third-party content republished without meaningful commentary or editing. The common thread is a lack of transformation and value, not the use of AI.',
  },
  {
    q: 'Do I need to disclose AI or synthetic media on YouTube?',
    a: 'Sometimes. YouTube requires creators to disclose when a video contains realistic altered or synthetic media — for example, a real-looking person, place or event that did not actually happen. Clearly unrealistic, animated or obviously assisted content (like AI-written scripts or AI voiceovers on clearly non-realistic visuals) generally does not require the label, but you should always check YouTube’s current disclosure rules, which can change.',
  },
  {
    q: 'Can faceless AI channels join the Partner Program?',
    a: 'Yes. Faceless channels can and do get into the YouTube Partner Program when they meet the eligibility thresholds and publish original, valuable content — a consistent show, an original angle per video and real informational or entertainment value. A faceless format is not a barrier; low-effort, repetitious mass uploads are. YouTube reviews the channel, not whether a face appears on screen.',
  },
]

const PAGE_BG = '#000'
const CARD = { background: '#161618', border: '1px solid #2a2a2d', borderRadius: 14 }
const CARD_ALT = { background: '#2a2a2d', border: '1px solid #3a3a3d', borderRadius: 14 }
const ACCENT = '#2997ff'
const MUTED = '#86868b'

export default function CanYouMonetizeAiVideosPage() {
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
        name: 'Can You Monetize AI Videos',
        item: 'https://www.usekineo.com/can-you-monetize-ai-videos',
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
      <PaginaClaraTopo conta />
      <AberturaComSerie
        titulo="Does YouTube Pay for AI-Generated Videos? (2026)"
        resposta="Yes, it can. Using AI is not by itself a reason to lose monetization; mass-produced or reused content is."
        serie="ia"
        campanha="starter_monetize_ai_videos"
        ancora="monetize-start-a-short"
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
          YouTube policy explainer — updated {LAST_UPDATED}{creditosDesde('2026-10-15')}
        </p>
        {/* KINEO-BING-SEO-1510 — a resposta direta em 3 frases, das páginas oficiais do YouTube (fontes com data no fim). */}
        <section data-kineo="bing-seo-1510-answer" style={{ ...CARD, padding: '18px 20px', margin: '0 0 22px', borderColor: ACCENT }}>
          <p style={{ color: ACCENT, fontWeight: 700, fontSize: '0.8rem', letterSpacing: '0.06em', textTransform: 'uppercase', margin: '0 0 10px' }}>
            The answer, from YouTube’s own rules (read {BING_SEO_1510_CHECKED_LABEL})
          </p>
          {ANSWER.summary.map((line) => (
            <p key={line} style={{ color: '#f5f5f7', fontSize: '1rem', lineHeight: 1.6, margin: '0 0 8px' }}>{line}</p>
          ))}
        </section>
        <p style={{ color: MUTED, fontSize: '1.08rem', lineHeight: 1.6, margin: '0 0 8px' }}>
          Short answer: <strong style={{ color: '#f5f5f7' }}>yes</strong>. AI-assisted videos
          can be monetized on YouTube, and using an AI tool to help make a video does not, by
          itself, disqualify you from the YouTube Partner Program. What YouTube actually
          penalizes is a specific kind of content — and it is worth understanding the
          difference before you build a channel around it.
        </p>
        <p style={{ color: MUTED, fontSize: '0.9rem', lineHeight: 1.6, margin: '0 0 40px' }}>
          This is a plain-English explainer, not legal or financial advice. Policies change —
          always confirm the current rules on YouTube’s own Help Center before you rely on them.
        </p>

        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 16px' }}>
          What YouTube actually said (and what people got wrong)
        </h2>
        <p style={{ color: '#d2d2d7', fontSize: '1rem', lineHeight: 1.65, margin: '0 0 14px' }}>
          In mid-2025, YouTube updated the wording of its YouTube Partner Program (YPP)
          monetization policies. A wave of headlines called it an &ldquo;AI ban.&rdquo; It was
          not. The update clarified how YouTube describes content that has never qualified for
          monetization: material that is <strong style={{ color: '#f5f5f7' }}>inauthentic</strong>,{' '}
          <strong style={{ color: '#f5f5f7' }}>mass-produced</strong>,{' '}
          <strong style={{ color: '#f5f5f7' }}>repetitious</strong>, or{' '}
          <strong style={{ color: '#f5f5f7' }}>reused</strong> with no meaningful transformation.
        </p>
        <p style={{ color: '#d2d2d7', fontSize: '1rem', lineHeight: 1.65, margin: '0 0 14px' }}>
          Those rules are old. YouTube has required &ldquo;original and authentic&rdquo; content
          and restricted &ldquo;reused content&rdquo; for years, long before generative AI was
          mainstream. The 2025 change simply made the language clearer so it obviously covers the
          new, cheap way to produce low-effort uploads at scale. The trigger for demonetization is
          the <em>lack of originality and value</em>, not the presence of AI.
        </p>
        <p style={{ color: '#d2d2d7', fontSize: '1rem', lineHeight: 1.65, margin: '0 0 40px' }}>
          In practice: a channel of thousands of near-identical, auto-generated clips with no
          host, no angle and no editing is exactly what the policy targets. A channel with a
          consistent show, an original take on each topic and genuine value for viewers is not —
          even if AI helped write, narrate or assemble the videos.
        </p>

        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 6px' }}>
          The plain-English checklist
        </h2>
        <p style={{ color: MUTED, fontSize: '0.95rem', lineHeight: 1.6, margin: '0 0 16px' }}>
          The line YouTube draws is between content that <strong style={{ color: '#f5f5f7' }}>adds
          something</strong> and content that does not. Here is what tends to fall on each side.
        </p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 16,
            margin: '0 0 48px',
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 12px', color: '#5ac47d' }}>
              Tends to qualify
            </h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {PASSES.map((p, i) => (
                <section key={i} style={{ ...CARD, padding: '14px 16px' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '0 0 6px' }}>{p.title}</h4>
                  <p style={{ color: '#d2d2d7', fontSize: '0.88rem', lineHeight: 1.55, margin: 0 }}>
                    {p.detail}
                  </p>
                </section>
              ))}
            </div>
          </div>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 12px', color: '#ff6b6b' }}>
              Tends to get demonetized
            </h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {FAILS.map((f, i) => (
                <section key={i} style={{ ...CARD_ALT, padding: '14px 16px' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '0 0 6px' }}>{f.title}</h4>
                  <p style={{ color: '#d2d2d7', fontSize: '0.88rem', lineHeight: 1.55, margin: 0 }}>
                    {f.detail}
                  </p>
                </section>
              ))}
            </div>
          </div>
        </div>

        <OriginalityRecipeBuilder />

        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 14px' }}>
          The disclosure rule you should know about
        </h2>
        <p style={{ color: '#d2d2d7', fontSize: '1rem', lineHeight: 1.65, margin: '0 0 14px' }}>
          Separate from monetization, YouTube has an{' '}
          <strong style={{ color: '#f5f5f7' }}>altered or synthetic content disclosure</strong>{' '}
          requirement. When a video contains <em>realistic</em> altered or synthetic media — a
          real-looking person, place or event that did not actually happen — creators must disclose
          it using YouTube’s tool, and YouTube may add a label. This is about not misleading
          viewers, and it applies regardless of monetization status.
        </p>
        <p style={{ color: '#d2d2d7', fontSize: '1rem', lineHeight: 1.65, margin: '0 0 40px' }}>
          Content that is clearly unrealistic, animated or obviously stylized generally does not
          require the label, and routine AI assistance like a written script or a synthetic
          voiceover on non-realistic visuals is usually outside the requirement. But the exact
          boundaries can shift, so check YouTube’s current guidance rather than assuming.
        </p>

        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 16px' }}>
          How to structure AI Shorts so they qualify
        </h2>
        <div style={{ display: 'grid', gap: 10, margin: '0 0 40px' }}>
          <section style={{ ...CARD, padding: '16px 18px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 8px' }}>
              1. Write an original script or angle per video
            </h3>
            <p style={{ color: '#d2d2d7', lineHeight: 1.55, fontSize: '0.95rem', margin: 0 }}>
              Each Short should make a specific point or tell a specific story — a curated list, a
              surprising fact with context, a genuine explanation. Avoid publishing generic text
              that anyone could have produced from the same one-line prompt.
            </p>
          </section>
          <section style={{ ...CARD, padding: '16px 18px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 8px' }}>
              2. Build a distinct show and voice
            </h3>
            <p style={{ color: '#d2d2d7', lineHeight: 1.55, fontSize: '0.95rem', margin: 0 }}>
              A consistent host, a recognizable format and a clear channel identity are what
              separate a real show from an anonymous upload farm — even when the channel is faceless.
            </p>
          </section>
          <section style={{ ...CARD, padding: '16px 18px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 8px' }}>
              3. Deliver real value in every video
            </h3>
            <p style={{ color: '#d2d2d7', lineHeight: 1.55, fontSize: '0.95rem', margin: 0 }}>
              Viewers should learn something, feel something or be entertained. Commentary,
              curation, framing and storytelling are all forms of the transformation YouTube looks for.
            </p>
          </section>
          <section style={{ ...CARD, padding: '16px 18px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 8px' }}>
              4. Do not mass-upload identical templates
            </h3>
            <p style={{ color: '#d2d2d7', lineHeight: 1.55, fontSize: '0.95rem', margin: 0 }}>
              Quality and consistency beat volume. Ten distinct, well-made Shorts on a theme are
              safer — and usually perform better — than a hundred interchangeable ones.
            </p>
          </section>
        </div>

        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 14px' }}>
          Where Kineo fits
        </h2>
        {/* KINEO-BING-SEO-1510 — o texto antigo prometia "a single consistent host": o avatar saiu do catálogo (27/09), então era
            falso. Agora diz o que a Kineo entrega hoje, com os motores da oferta lidos do código (KINEO_FITS_1510). */}
        <p style={{ color: '#d2d2d7', fontSize: '1rem', lineHeight: 1.65, margin: '0 0 14px' }}>{KINEO_FITS_1510}</p>
        {/* KINEO-BING-SEO-1510 — o que a Kineo faz e o que NÃO faz, em listas curtas (sem promessa de monetização). */}
        <div data-kineo="bing-seo-1510-kineo-scope" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, margin: '0 0 18px' }}>
          <section style={{ ...CARD, padding: '14px 16px' }}>
            <h3 style={{ fontSize: '0.98rem', fontWeight: 700, margin: '0 0 8px', color: '#5ac47d' }}>What Kineo does</h3>
            <ul style={{ color: '#d2d2d7', fontSize: '0.9rem', lineHeight: 1.55, margin: 0, paddingLeft: 18 }}>
              {ANSWER.does.map((d) => <li key={d}>{d}</li>)}
            </ul>
          </section>
          <section style={{ ...CARD_ALT, padding: '14px 16px' }}>
            <h3 style={{ fontSize: '0.98rem', fontWeight: 700, margin: '0 0 8px', color: '#ff6b6b' }}>What Kineo does not do</h3>
            <ul style={{ color: '#d2d2d7', fontSize: '0.9rem', lineHeight: 1.55, margin: 0, paddingLeft: 18 }}>
              {ANSWER.doesNot.map((d) => <li key={d}>{d}</li>)}
            </ul>
          </section>
        </div>
        <p style={{ color: MUTED, fontSize: '0.92rem', lineHeight: 1.65, margin: '0 0 40px' }}>
          To be clear: no tool can guarantee monetization approval, and Kineo does not. YouTube
          reviews channels individually, thresholds and policies change, and the responsibility for
          publishing original, valuable, properly disclosed content is yours. Always read{' '}
          <a
            href="https://support.google.com/youtube/answer/1311392"
            rel="nofollow noopener"
            target="_blank"
            style={{ color: ACCENT, textDecoration: 'none' }}
          >
            YouTube’s official monetization policies
          </a>{' '}
          before you rely on any of the above.
        </p>

        <section style={{ ...CARD, padding: '20px 20px', margin: '0 0 48px', borderColor: ACCENT }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0 0 8px' }}>
            Make an original AI Short — free
          </h2>
          <p style={{ color: '#d2d2d7', lineHeight: 1.6, fontSize: '0.95rem', margin: '0 0 14px' }}>
            {KINEO_FITS_CTA_1510}{' '}{ft(OFFER, 'Up to 3 watermarked videos every 24 hours, no card required.', OFFER.copy.headline)}
          </p>
          <OrganicCtaLink
            href="#monetization-originality-builder"
            source="starter_monetization_originality_2026_08_28"
            placement="where_kineo_fits"
            analyticsEvent="organic_handoff_opened"
            focusTargetId="monetization-originality-builder"
            style={{
              display: 'inline-block',
              background: ACCENT,
              color: '#000',
              fontWeight: 700,
              padding: '12px 22px',
              borderRadius: 10,
              textDecoration: 'none',
              fontSize: '0.95rem',
            }}
          >
            Build an original Short angle →
          </OrganicCtaLink>
        </section>

        {TOPO5_MONETIZE_ENABLED ? <Topo5MonetizeHero /> : null}

        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 16px' }}>
          Frequently asked questions
        </h2>
        <div className="cena-lista">
          {QA.map((item) => <Dobra key={item.q} titulo={<h3>{item.q}</h3>}><p>{item.a}</p></Dobra>)}
        </div>

        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 12px' }}>
          Keep reading
        </h2>
        <ul style={{ color: MUTED, lineHeight: 1.9, fontSize: '0.95rem', paddingLeft: 20, margin: '0 0 40px' }}>
          <li>
            <a href="/how-much-do-youtube-shorts-pay" style={{ color: ACCENT, textDecoration: 'none' }}>
              How much do YouTube Shorts pay?
            </a>{' '}
            — what monetized Shorts actually earn.
          </li>
          <li>
            <a href="/youtube-shorts-rpm-by-niche" style={{ color: ACCENT, textDecoration: 'none' }}>
              YouTube Shorts RPM by niche
            </a>{' '}
            — which niches pay the most per 1,000 views.
          </li>
          <li>
            <a href="/faceless-video-generator" style={{ color: ACCENT, textDecoration: 'none' }}>
              Faceless video generator
            </a>{' '}
            — make an original narrated Short from your own idea.
          </li>
          <li>
            <a href="/faceless-channel-ideas" style={{ color: ACCENT, textDecoration: 'none' }}>
              Faceless channel ideas
            </a>{' '}
            — original angles that fit the &ldquo;transformative&rdquo; bar.
          </li>
        </ul>

        {/* KINEO-BING-SEO-1510 — cada fato do YouTube acima vem destas páginas oficiais, com a data da leitura. */}
        <section data-kineo="bing-seo-1510-sources" style={{ margin: '0 0 24px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 10px' }}>Sources (read {BING_SEO_1510_CHECKED_LABEL})</h2>
          <ul style={{ color: MUTED, lineHeight: 1.8, fontSize: '0.9rem', paddingLeft: 20, margin: 0 }}>
            {ANSWER.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} rel="nofollow noopener" target="_blank" style={{ color: ACCENT, textDecoration: 'none' }}>{s.label}</a> — {s.url} · checked {s.checkedOn}
              </li>
            ))}
          </ul>
        </section>

        <p style={{ color: MUTED, fontSize: '0.85rem', lineHeight: 1.6 }}>
          This page is a general explainer, not legal or financial advice, and is not affiliated
          with or endorsed by YouTube or Google. YouTube’s monetization and disclosure
          policies can change at any time — always confirm current requirements on YouTube’s
          official Help Center. Last updated {LAST_UPDATED}{creditosDesde('2026-10-15')}.
        </p>
      </div>
    </main>
  )
}
