import FilmBreadcrumb from '@/components/seo/FilmBreadcrumb'
import { BuyerBatch2Lead, BuyerBatch2Details } from '@/components/seo/BuyerQuestions2111'
import { buyerBatch2 } from '@/lib/seo/buyerQuestions2111'
import { BuyerLead2011, BuyerDecision2011 } from '@/components/seo/BuyerDecision2011'
import { BUYER_2011, currentFilmLabel2011 } from '@/lib/seo/buyerAnswers2011'
import type { Metadata } from 'next'
import { Fragment, type CSSProperties } from 'react'
import Link from 'next/link'
import BuyerRelatedLinks from '@/components/seo/BuyerRelatedLinks'
import Footer from '@/components/Footer'
import { CitationDirectAnswer, CitationDetails } from '@/components/seo/TrafficCitation2310'
import ChatgptCitaAnswer0712 from '@/components/seo/ChatgptCitaAnswer0712'
import ArrivalFilmPreview from '@/components/seo/ArrivalFilmPreview'
import { chatgptCita0712Enabled } from '@/lib/seo/chatgptCita0712Paths'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import AgencyVolumeBridge from '@/components/AgencyVolumeBridge'
import { PaginaClaraCards, PaginaClaraTopo, PaginaClaraVitrine } from '@/components/seo/PaginaClara' // KINEO-PAGINAS-IA-CLARAS-2110 — o menu do topo, os 4 cards e a vitrine atual da home (no lugar do player do exemplo velho)
import { PAGINA_CLARA_CLASSE, PAGINA_CLARA_FUNDO } from '@/lib/seo/paginasIaClaras2110' // KINEO-PAGINAS-IA-CLARAS-2110
import { PUBLIC_EXAMPLES } from '@/lib/publicExamples'
import { VITRINE_ACERVO } from '@/lib/seo/vitrinePaginas1011'
import { activeFreeFirstFilmOfferSentence, swapFreeTierCopy as ft } from '@/lib/freeTierOffer'
import { getFreeTierOffer, SEEDANCE_SHORT_FILM_CREDITS, STARTER_CREDITS } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { TEXT_TO_VIDEO_CAMPAIGN } from '@/lib/growth/textToVideoIntent'
import { SEEDANCE_SHORT_FILM_SECONDS } from '@/lib/marketingPrice'
import { ANSWER_ENGINE_CREATION_ROUTER } from '@/lib/growth/answerEngineCreationRouter'
import { buildBlankStudioSignupHref } from '@/lib/growth/publicCreationIntent'
import { IDEA_FIRST_CSS } from '@/lib/seo/heroConversao6Paginas0712'
import { duracoesDoMotor } from '@/lib/create/motorOpcional'
import { motorDaCaixa } from '@/lib/growth/studioSimples'
import TextToVideoIntentForm from './TextToVideoIntentForm'
// KINEO-PONTE-ACIMA-DA-DOBRA-2026-09-23 — ponte roteiro → Seedance acima da dobra (fundador 23/09, jogada 3).
import PaidSeedanceBridge from '@/components/PaidSeedanceBridge'
import BuyCreatorCta from '@/components/BuyCreatorCta' // KINEO-PAGINAS-QUE-VENDEM-2026-10-12
import { ENGINES } from '@/lib/growth/enginePageCatalog'
import { enginePaused } from '@/lib/engineLaunch'
// KINEO-BING-SEO-1510 — "what is the best ai tool for creating youtube shorts from text?": posição 3,9 no Bing, 38 impressões,
// 0 cliques. O título dizia "Text to Video Shorts Generator - … | Kineo" (68 caracteres, cortado) e a description tinha 199
// em produção (o Bing corta em 160). Agora o título é a pergunta, a description responde e mantém a linha do teste grátis da
// oferta (fonte única), e a página abre com a resposta em 3 frases — sem dizer que a Kineo é a melhor para todos.
import { TEXT_TO_VIDEO_TITLE_1510, textToVideoAnswer1510, textToVideoDescription1510 } from '@/lib/seo/bingSeo1510'
import { heroConversaoAtiva } from '@/lib/seo/heroConversao6Paginas0712'
const ANSWER_1510 = textToVideoAnswer1510()

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = copy atual).
const OFFER = getFreeTierOffer()

const BASE = 'https://www.usekineo.com'
const FORM_ID = 'try-text-to-video'
const CAMPAIGN = TEXT_TO_VIDEO_CAMPAIGN
const FEATURED_EXAMPLE = PUBLIC_EXAMPLES[0]
const ARRIVAL_FILM = VITRINE_ACERVO.lobisomem
const PUBLICATION_DATE = '2026-07-23T00:00:00.000Z'

const ARRIVAL_CSS = `
  .text-shorts-arrival{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,246px);grid-template-areas:"title film" "form film" "plans film";gap:10px 26px;align-items:start}
  .text-shorts-arrival>h1{grid-area:title;color:var(--kpl-text);margin-top:0!important}
  .text-shorts-arrival [data-arrival-film]{grid-area:film;width:100%;height:auto;aspect-ratio:9/16;max-height:430px;object-fit:contain;display:block;border-radius:16px;background:#111827}
  .text-shorts-arrival>[aria-labelledby$="-mode-heading"]{grid-area:form;margin-top:0!important}
  .text-shorts-arrival>.text-shorts-budget{grid-area:plans;justify-self:start}
  .text-shorts-budget{display:flex;flex-wrap:wrap;align-items:center;gap:4px 16px;width:100%;font-size:14px;line-height:1.5;color:var(--kpl-text)}
  .text-shorts-budget>span{flex:1 1 310px}
  .text-shorts-budget>a{display:inline-flex;align-items:center;box-sizing:border-box;min-block-size:44px}
  @media(max-width:640px){
    .text-shorts-arrival{grid-template-columns:minmax(0,1fr);grid-template-areas:"title" "film" "form" "plans";gap:10px}
    .text-shorts-arrival [data-arrival-film]{height:clamp(156px,23svh,200px);aspect-ratio:auto}
    .text-shorts-arrival>[aria-labelledby$="-mode-heading"] button[aria-pressed]{min-height:48px!important}
    .text-shorts-arrival>[aria-labelledby$="-mode-heading"] button[aria-pressed] span+span{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    .text-shorts-arrival #try-text-to-video form~[aria-label="Text to video examples"],
    .text-shorts-arrival #try-text-to-video form~p{display:none!important}
  }`

const STEPS = [
  {
    n: '1',
    t: 'Paste a topic, hook, or full script',
    d: 'Start from plain text. A single idea works, and a complete script can be narrated word-for-word.',
  },
  {
    n: '2',
    t: 'Kineo builds the Short layers',
    d: 'It creates the hook, voiceover, vertical visuals, pacing, and captions for a finished 9:16 video.',
  },
  {
    n: '3',
    t: 'Download and post',
    d: 'Export an MP4 for YouTube Shorts, TikTok, or Reels. No filming, timeline, or editing app required.',
  },
] as const

const FAQ = [
  ...buyerBatch2('script').faqs,
  { q: BUYER_2011.text.q, a: BUYER_2011.text.answer },
  { ...ANSWER_1510.faq, a: currentFilmLabel2011(ANSWER_1510.faq.a) }, // KINEO-BING-SEO-1510 — a pergunta exata da consulta (visível = JSON-LD)
  {
    q: 'Can AI turn text into a YouTube Short?',
    a: 'Yes. Kineo turns a topic, prompt, or script into a finished vertical Short with script, AI voiceover, visuals, captions, and an MP4 export.',
  },
  {
    q: 'Is this different from clipping a long video?',
    a: 'Yes. Long-video clippers need footage you already recorded. Kineo starts from text, so it is built for faceless creators who do not want to film first.',
  },
  {
    q: 'Can I test it before paying?',
    a: `Yes. ${ft(OFFER, 'New accounts can create up to 3 watermarked Fast videos every 24 hours without a credit card.', OFFER.copy.sentence)} Paid plans unlock watermark-free exports and higher quality engines.`,
  },
  {
    q: 'Can I paste my own script?',
    a: 'Yes. Paste your own script when you want tighter control. Kineo can keep the narration aligned to the text and assemble the visuals around it.',
  },
] as const

export const metadata: Metadata = {
  title: TEXT_TO_VIDEO_TITLE_1510,
  description: textToVideoDescription1510(OFFER.copy.planLimitLine),
  alternates: { canonical: `${BASE}/text-to-video-shorts` },
  openGraph: {
    title: 'Text to Video Shorts Generator - Kineo',
    description:
      'Paste text and generate a finished faceless Short: script, AI voiceover, visuals, captions, and MP4 export.',
    url: `${BASE}/text-to-video-shorts`,
    siteName: 'Kineo (usekineo.com)', // KINEO-MARCA-2026-10-06
    type: 'website',
    images: [{ url: FEATURED_EXAMPLE.posterPath, width: 360, height: 640 }],
    videos: [{ url: FEATURED_EXAMPLE.videoPath, width: 360, height: 640, type: 'video/mp4' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Text to Video Shorts Generator | Kineo',
    description: 'Turn text into a finished faceless YouTube Short with AI voiceover, visuals, and captions.',
    images: [FEATURED_EXAMPLE.posterPath],
  },
}

export default function TextToVideoShortsPage() {
  const heroV2 = heroConversaoAtiva('text_to_video_shorts')
  const Opening = heroV2 ? 'section' : Fragment
  const citationAnswer = <ChatgptCitaAnswer0712 path="/text-to-video-shorts" />
  const fallbackOffer = chatgptCita0712Enabled('/text-to-video-shorts') ? '' : activeFreeFirstFilmOfferSentence(OFFER)
  const fourShorts = 4 * SEEDANCE_SHORT_FILM_CREDITS
  const pricingShortcut = (
    <div className="text-shorts-budget">
      <span><strong>Posting one Short a week?</strong> Four {SEEDANCE_SHORT_FILM_SECONDS}-second Standard Shorts use {fourShorts} credits at one generation each. Starter includes {STARTER_CREDITS} credits a month.</span>
      <Link href="/pricing" data-kineo="hero-pricing-shortcut" style={{ border: '1px solid #D2D2CD', color: 'var(--kpl-text)', fontWeight: 750, padding: heroV2 ? '12px 20px' : '14px 22px', borderRadius: 980, textUnderlineOffset: 4 }}>
        Compare monthly plans →
      </Link>
    </div>
  )
  const sample = 'At midnight, the empty lighthouse blinked twice.'
  const lengths = duracoesDoMotor(motorDaCaixa(undefined))
  const signupUrl = buildBlankStudioSignupHref({ campaign: CAMPAIGN })
  const h2: CSSProperties = { fontSize: 'clamp(1.3rem, 3.5vw, 1.75rem)', fontWeight: 650, margin: '44px 0 12px' }
  const p: CSSProperties = { color: '#5A5F67', fontSize: '1rem', lineHeight: 1.65, margin: '0 0 12px' }
  const card: CSSProperties = { background: '#FFFFFF', border: '1px solid #E4E4E0', borderRadius: 14, padding: '16px 18px' }
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }
  const videoJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: FEATURED_EXAMPLE.title,
    description: FEATURED_EXAMPLE.description,
    thumbnailUrl: [`${BASE}${FEATURED_EXAMPLE.posterPath}`],
    uploadDate: PUBLICATION_DATE,
    duration: `PT${FEATURED_EXAMPLE.previewDurationSeconds}S`,
    contentUrl: `${BASE}${FEATURED_EXAMPLE.videoPath}`,
    embedUrl: `${BASE}/text-to-video-shorts#real-output`,
  }

  return (
    <main data-idea-first={heroV2 ? "text-video" : undefined} className={PAGINA_CLARA_CLASSE} style={{ minHeight: '100vh', background: PAGINA_CLARA_FUNDO, color: '#0E1116', fontFamily: 'var(--font-sans), Arial, sans-serif' }}>
      <FilmBreadcrumb name="Text to YouTube Shorts" path="/text-to-video-shorts" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd).replace(/</g, '\\u003c') }} />
      <style dangerouslySetInnerHTML={{ __html: (heroV2 ? IDEA_FIRST_CSS : '') + ARRIVAL_CSS }} />
      <PaginaClaraTopo />{/* KINEO-PAGINAS-IA-CLARAS-2110 */}
      <div style={{ maxWidth: 860, margin: '0 auto', padding: heroV2 ? '18px 20px 88px' : '64px 20px 88px' }}>
        <Opening {...(heroV2 ? { className: 'text-shorts-arrival' } : {})}>
        {!heroV2 && <span style={{ display: 'inline-block', fontSize: 12, fontWeight: 750, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#0A5CFF', border: '1px solid rgba(10,92,255,0.35)', background: '#E8EFFF', borderRadius: 999, padding: '6px 12px' }}>
          Text to video shorts
        </span>}
        <h1 style={{ fontSize: 'clamp(1.9rem, 5vw, 2.85rem)', fontWeight: 650, lineHeight: 1.1, margin: '18px 0 0' }}>
          Turn Text Into a Finished YouTube Short
        </h1>
        {heroV2 ? (
          <ArrivalFilmPreview src={ARRIVAL_FILM.src} poster={ARRIVAL_FILM.poster} title={ARRIVAL_FILM.title} />
        ) : citationAnswer}
        {!heroV2 && (
          <>
        <BuyerBatch2Lead page="script" />
        <BuyerLead2011 kind="text" />
        <CitationDirectAnswer page="text" />
        <PaginaClaraCards />{/* KINEO-PAGINAS-IA-CLARAS-2110 — os 4 cards da home logo abaixo do título e da 1ª frase (a resposta citável continua sendo o 1º parágrafo depois do H1) */}
        {/* KINEO-BING-SEO-1510 — a resposta direta à pergunta "qual a melhor IA para Shorts a partir de texto?" */}
        <section data-kineo="bing-seo-1510-answer" style={{ ...card, margin: '18px 0 0', borderColor: 'rgba(10,92,255,0.35)' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 650, margin: '0 0 8px' }}>What is the best AI tool for creating YouTube Shorts from text?</h2>
          {ANSWER_1510.summary.map((line) => (
            <p key={line} style={{ ...p, color: '#2A2F37', fontSize: 15, margin: '0 0 6px' }}>{currentFilmLabel2011(line)}</p>
          ))}
          <p style={{ ...p, fontSize: 14, margin: 0 }}>
            Compare by starting point in the <Link href="/best-ai-shorts-generators" style={{ color: '#0A5CFF' }}>13-tool roundup</Link>.
          </p>
        </section>
        {/* KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — compra direta do Creator na primeira dobra; o botão grátis vira o secundário. */}
        {!enginePaused(ENGINES.seedance.param) && (
          <BuyCreatorCta
            page="text_to_video_shorts"
            align="left"
            secondary={
              <OrganicCtaLink href={`#${FORM_ID}`} source={CAMPAIGN} placement="hero" style={{ border: '1px solid #D2D2CD', color: '#0E1116', fontWeight: 800, padding: '14px 22px', borderRadius: 980, textDecoration: 'none' }}>
                Try text to video free
              </OrganicCtaLink>
            }
          />
        )}
        {!enginePaused(ENGINES.seedance.param) && <PaidSeedanceBridge from="text_to_video_shorts" compact />}
          </>
        )}
        {!heroV2 && (
        <>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', margin: '26px 0 0' }}>
          {enginePaused(ENGINES.seedance.param) && (
            <OrganicCtaLink href={`#${FORM_ID}`} source={CAMPAIGN} placement="hero" style={{ background: '#0A5CFF', color: '#fff', fontWeight: 750, padding: '14px 26px', borderRadius: 980, textDecoration: 'none' }}>
              Try text to video free
            </OrganicCtaLink>
          )}
          <OrganicCtaLink href={signupUrl} source={CAMPAIGN} placement="hero_signup" style={{ border: '1px solid #D2D2CD', color: '#0E1116', fontWeight: 750, padding: '14px 22px', borderRadius: 980, textDecoration: 'none' }}>
            Start with a blank prompt
          </OrganicCtaLink>
          {pricingShortcut}
        </div>
        <p style={{ fontSize: 13, color: '#0A5CFF', fontWeight: 750, margin: '12px 0 0' }}>
          {ft(OFFER, 'Up to 3 watermarked Fast videos every 24h. No card required.', OFFER.copy.headline)}
        </p>
        </>
        )}

        <TextToVideoIntentForm formId={FORM_ID} deferUntimedIdeaToFilm />
        {heroV2 && pricingShortcut}
        </Opening>
        {heroV2 && (
          <p data-kineo="hero-v2-credit-note" style={{ ...p, fontSize: 14, margin: '10px 0 0' }}>
            {fallbackOffer && `${fallbackOffer} Available to eligible new accounts. `}
            Longer drafts use paid credits.
          </p>
        )}
        <section data-mode-comparison="" style={{ ...card, marginTop: 20 }}>
          <h2 style={{ fontSize: 21, margin: '0 0 8px' }}>One line, two ways to tell it</h2>
          <p style={p}>Same input · “{sample}”</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16 }}>
            {ANSWER_ENGINE_CREATION_ROUTER.modes.map(mode => {
              const literal = mode.scriptMode === 'verbatim'
              const target = mode.durationSeconds
              const length = target === null ? null : lengths.find(n => n >= target) ?? lengths[lengths.length - 1]
              return <div key={mode.id}>
                <h3 style={{ fontSize: 16, margin: '12px 0 4px' }}>{literal ? 'Your exact script' : 'Idea to story'}</h3>
                <small>{length === null ? 'Length selected in Film' : `Editor target · ${length} s`}</small>
                <p style={{ ...p, marginTop: 8 }}>“{literal ? sample : 'Nobody had lived there for years. At midnight, the lighthouse sent two flashes. A boat answered.'}”</p>
              </div>
            })}
          </div>
          <p style={{ ...p, fontSize: 14, marginTop: 14 }}>Illustrative wording from Kineo (usekineo.com). Review the length and credits in Film before generating.</p>
        </section>

        {/* KINEO-PAGINAS-IA-CLARAS-2110 — o player do exemplo velho saiu; a âncora #real-output (embedUrl do JSON-LD) fica na vitrine atual. */}
        <PaginaClaraVitrine id="real-output" eyebrow="Real Kineo output" titulo="Text in. Vertical video out." nota="These previews demonstrate output format, not views or revenue performance." align="left" hideEngineBadges={heroV2} />
        {heroV2 && (
          <>
            {citationAnswer}
            <p data-kineo="hero-v2-lead" style={{ ...p, fontSize: '1.06rem', margin: '14px 0 0', maxWidth: 720 }}>
              Paste an idea or a finished script — Kineo builds matched 9:16 scenes, synced AI voiceover, burned-in captions, and optional music in one vertical MP4.
            </p>
            <BuyerBatch2Lead page="script" />
            <BuyerLead2011 kind="text" />
            <CitationDirectAnswer page="text" />
            <PaginaClaraCards />
            <section data-kineo="bing-seo-1510-answer" style={{ ...card, margin: '18px 0 0', borderColor: 'rgba(10,92,255,0.35)' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 650, margin: '0 0 8px' }}>What is the best AI tool for creating YouTube Shorts from text?</h2>
              {ANSWER_1510.summary.map((line) => (
                <p key={line} style={{ ...p, color: '#2A2F37', fontSize: 15, margin: '0 0 6px' }}>{currentFilmLabel2011(line)}</p>
              ))}
              <p style={{ ...p, fontSize: 14, margin: 0 }}>
                Compare by starting point in the <Link href="/best-ai-shorts-generators" style={{ color: '#0A5CFF' }}>13-tool roundup</Link>.
              </p>
            </section>
            {!enginePaused(ENGINES.seedance.param) && (
              <BuyCreatorCta
                page="text_to_video_shorts"
                align="left"
                secondary={
                  <OrganicCtaLink href={`#${FORM_ID}`} source={CAMPAIGN} placement="hero" style={{ border: '1px solid #D2D2CD', color: '#0E1116', fontWeight: 800, padding: '14px 22px', borderRadius: 980, textDecoration: 'none' }}>
                    Try text to video
                  </OrganicCtaLink>
                }
              />
            )}
            {!enginePaused(ENGINES.seedance.param) && <PaidSeedanceBridge from="text_to_video_shorts" compact />}
          </>
        )}
        <BuyerBatch2Details page="script" />
        <BuyerDecision2011 kind="text" />
        <CitationDetails page="text" />

        <AgencyVolumeBridge entry="text_to_video" />

        <h2 style={h2}>How text becomes a Short</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          {STEPS.map((s) => (
            <div id={`step-${s.n}`} key={s.n} style={card}>
              <div style={{ color: '#0A5CFF', fontSize: 12, fontWeight: 750, letterSpacing: '0.1em' }}>STEP {s.n}</div>
              <h3 style={{ margin: '7px 0 6px', fontSize: '1.04rem' }}>{s.t}</h3>
              <p style={{ ...p, fontSize: 14, margin: 0 }}>{s.d}</p>
            </div>
          ))}
        </div>

        <h2 style={h2}>Built for creators who start from text</h2>
        <p style={p}>
          This is the workflow for faceless channels, explainers, mystery videos, money facts, history clips, and educational Shorts. If you already have a long video, a clipper may be enough. If you only have an idea, Kineo creates the Short from scratch.
        </p>
        <p style={p}>
          For adjacent workflows, compare <Link href="/youtube-shorts-from-topic" style={{ color: '#0A5CFF' }}>YouTube Shorts from a topic</Link>, <Link href="/ai-shorts-without-filming" style={{ color: '#0A5CFF' }}>Shorts without filming</Link>, {heroV2 && <><OrganicCtaLink href="/free-ai-shorts/cartoon" source={CAMPAIGN} placement="adjacent_cartoon_link" style={{ color: '#0A5CFF' }}>text to cartoon</OrganicCtaLink>, </>}and the <Link href="/cheapest-ai-shorts-maker" style={{ color: '#0A5CFF' }}>affordable AI Shorts maker</Link> breakdown.
        </p>
        {/* KINEO-CHATGPT-INTENT-2026-08-10 — link contextual (não só rodapé)
            para a página nova: esta é a irmã mais próxima em intenção, e quem
            chega aqui com "colei um texto" muito frequentemente escreveu esse
            texto no ChatGPT dois minutos antes. */}
        <p style={p}>
          Wrote the text in ChatGPT? <Link href="/chatgpt-to-youtube-shorts" style={{ color: '#0A5CFF' }}>The ChatGPT to YouTube Shorts workflow</Link> covers the prompt that returns narration instead of an essay, the spoken word budget per Short, and the six things to strip out before a voice engine reads it.
        </p>

        <h2 style={h2}>Frequently asked questions</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {FAQ.map((f) => (
            <div key={f.q} style={card}>
              <div style={{ fontWeight: 750, color: '#0E1116' }}>{f.q}</div>
              <p style={{ ...p, fontSize: 14, margin: '6px 0 0' }}>{f.a}</p>
            </div>
          ))}
        </div>

        <BuyerRelatedLinks origin="/text-to-video-shorts" />

        <div style={{ marginTop: 44, textAlign: 'center', background: 'radial-gradient(circle at 50% 0%, #E8EFFF, #FFFFFF 70%)', border: '1px solid rgba(10,92,255,0.35)', borderRadius: 18, padding: '34px 22px' }}>
          <div style={{ fontSize: 'clamp(1.3rem, 4vw, 1.85rem)', fontWeight: 750 }}>Paste text. Get a Short.</div>
          <p style={{ color: '#5A5F67', margin: '8px 0 18px' }}>{OFFER.copy.headline}</p>
          <OrganicCtaLink href={`#${FORM_ID}`} source={CAMPAIGN} placement="final" style={{ background: '#0A5CFF', color: '#fff', fontWeight: 750, padding: '14px 30px', borderRadius: 980, textDecoration: 'none' }}>
            Try my text
          </OrganicCtaLink>
        </div>
      </div>
      <Footer />
    </main>
  )
}
