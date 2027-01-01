import { dataDoVideo } from '@/lib/seo/dataDoVideo3112'
import { creditosDesde, creditCostForDuration, getFreeTierOffer, trialFilmsForEngine, TRIAL_CREDITS_SHOWN, TRIAL_SEEDANCE15_FILMS, STARTER_CREDITS, creditsPerReferenceVideo } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import ArrivalFold from '@/components/seo/ArrivalFold'
import ArrivalIdeaForm from '@/components/seo/ArrivalIdeaForm'
import { AberturaDoFilme } from '@/components/seo/AberturasDeBusca'
import { CENAS_ZERO } from '@/lib/home/homeZeroCenas'
import CitationToolPage, { citationToolMetadata } from '@/components/seo/CitationToolPage2411'
import { getCitationTool } from '@/lib/seo/citationTools2411'
import CitationFormatHero from '@/components/seo/CitationFormatHero'
import { citationFormatPaint, CITATION_FORMAT_CSS, type CitationFormatSlug } from '@/lib/growth/citationFormatHero2411'
import InternalCitationPreview from '@/components/seo/InternalCitationPreview'
import { citationReleaseForSlug, isCitationDraftSlug } from '@/lib/growth/citationPagesRelease'
import { BuyerBatch2Lead, BuyerBatch2Details } from '@/components/seo/BuyerQuestions2111'
import { buyerBatch2, buyerBatch2ForIntent } from '@/lib/seo/buyerQuestions2111'
// PROJETO 1 — GOOGLE (docs/PROJETO-1-GOOGLE-2026-09-17.md) — a página de intenção.
//
// Uma rota, 100 páginas (lib/seo/intentPages.ts): "AI video generator for X", "AI Y generator",
// "AI video generator in Z", "W alternative". O que a página tem que os concorrentes não têm:
// filmes REAIS da casa com o selo do motor real (vitrine do fundador), o que a pessoa escreve e o
// que sai, preço e trial lidos da fonte única (nunca literal) e um botão que abre o Studio com o
// prompt daquele nicho já na caixa. Honestidade: nada de "grátis" para motor que o trial não cobre;
// a família 'alternative' fala só da Kineo.
import { BuyerLead2011, BuyerDecision2011 } from '@/components/seo/BuyerDecision2011'
import { BUYER_2011 } from '@/lib/seo/buyerAnswers2011'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import BuyerRelatedLinks from '@/components/seo/BuyerRelatedLinks'
import Footer from '@/components/Footer'
import { CitationDirectAnswer, CitationDetails } from '@/components/seo/TrafficCitation2310'
import ChatgptCitaAnswer0712 from '@/components/seo/ChatgptCitaAnswer0712'
import { isChatgptCita0712Path } from '@/lib/seo/chatgptCita0712Paths'
import OrganicCtaLink from '@/components/OrganicCtaLink'
import { activeFreeFirstFilmOfferSentence, FREE_FILM_LABEL, swapFreeTierCopy as ft, TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { STARTER_MONTH } from '@/lib/marketingPrice'
import { PUBLIC_ENGINE_EXAMPLES } from '@/lib/publicExamples'
import { getDraftCitationIntentPage, getIntentPage, INTENT_FAMILY_LABEL, INTENT_HUB_PATH, INTENT_PAGES, INTENT_SLUGS, intentPagePath, type IntentEngine } from '@/lib/seo/intentPages'
import { PaginaClaraCards, PaginaClaraTopo, PaginaClaraVitrine } from '@/components/seo/PaginaClara' // KINEO-PAGINAS-IA-CLARAS-2110 — o menu do topo, os 4 cards e a vitrine atual da home
import { PAGINA_CLARA_CLASSE, PAGINA_CLARA_FUNDO } from '@/lib/seo/paginasIaClaras2110' // KINEO-PAGINAS-IA-CLARAS-2110
import { STORY_CONTINUITY, STORY_VIDEO_COPY, STORY_VIDEO_UPDATED } from '@/lib/growth/storyVideoPage'
import StoryCharacterBuilder from '@/components/seo/StoryCharacterBuilder'
import storyStyles from '@/components/seo/StoryCharacterBuilder.module.css'
import CitationFilmFacts0312 from '@/components/seo/CitationFilmFacts0312'
import ArrivalFilmPreview from '@/components/seo/ArrivalFilmPreview'
import Dobra from '@/components/seo/Dobra'
import FilmeDaCena from '@/components/seo/FilmeDaCena'
import { VITRINE_ACERVO } from '@/lib/seo/vitrinePaginas1011'

const OFFER = getFreeTierOffer()
const BASE = 'https://www.usekineo.com'
import { STANDARD_FILM_NAME } from '@/lib/seo/citacoesRotina1711'
// Selo histórico dos vídeos já gravados (VideoObject uploadDate 2026-09-07) separado do nome da oferta atual (KINEO-MOTORES-LIMPOS-0212).
const ENGINE_NAME: Record<IntentEngine, string> = { fast: 'Kineo 1', cinematic_ai: 'Seedance 1.5' }
const OFFER_ENGINE_NAME: Record<IntentEngine, string> = { fast: 'Kineo 1', cinematic_ai: STANDARD_FILM_NAME }
// Only the three unpublished d09 formats adopt the current standard-film label. Historical examples stay intact.
const DRAWING_INTENTS_2311 = new Set(['cartoon-videos', 'animated-story-videos', 'animal-story-videos'])
const openingScenes: Record<string, string | undefined> = {
  'instagram-reels': 'carro',
  'youtube-shorts': 'capitao',
  urdu: 'rancho',
  'faceless-videos': 'cao',
  'documentary-shorts': 'rancho',
  'widescreen-videos': 'capitao',
  'tiktok-videos': 'cao',
}

// Published routes are enumerated at build time. Private previews are rewritten to a separate server route.
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return INTENT_SLUGS.map((slug) => ({ slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = getIntentPage(params.slug)
  if (!p) return isCitationDraftSlug(params.slug) ? { robots: { index: false, follow: false } } : {}
  const tool = getCitationTool(params.slug)
  if (tool) return citationToolMetadata(tool)
  const url = `${BASE}${intentPagePath(p.slug)}`
  const title = p.slug === 'text-to-video' ? 'Text to Video AI Generator with Voiceover and Captions | Kineo'
    : p.slug === 'story-videos' ? 'AI Story Video Generator with Narration and Scenes | Kineo'
    : p.slug === 'podcasters' ? 'AI Tool for Video Podcasts: Faceless Promo Shorts | Kineo' : p.title
  const description = p.slug === 'story-videos' ? STORY_VIDEO_COPY.description : p.slug === 'text-to-video' ? 'Turn a script into a vertical MP4 with AI narration, scenes and captions. Compare credit costs for a short clip and a full minute before you generate.' : p.slug === 'podcasters' ? 'Turn a podcast episode idea into a faceless promo Short with AI narration, generated scenes and captions in Kineo. Compare engines and try in Studio.' : `${p.intro.slice(0, 150).replace(/\s+\S*$/, '')}… Real films, ${OFFER_ENGINE_NAME[p.engine]} and generative engines, free trial with no card.`
  return {
    metadataBase: new URL(BASE),
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

/** Studio já com o prompt do nicho na caixa; cadastro preserva o destino (mesmo padrão das páginas por motor). */
function studioHref(slug: string, prompt: string, engine: IntentEngine, language?: string): string {
  const campaign = `intent_${slug}`.slice(0, 100)
  // Revisão da E2b (texto, achado 1): SEM duração cravada. Com duration=60 o "Make this film free" abria um Seedance de
  // 60 s (25 cr) para o trial de 10 — não era grátis. Sem ?duration, o Studio escolhe a maior duração que o saldo paga
  // (lib/growth/entradaSeedance15 duracaoDeEntrada): o trial abre no filme grátis de 15 s.
  // e o motor viaja no vocabulário do Studio (cinematic_ai não é chave de lá e era ignorado em silêncio).
  const studio = new URLSearchParams({ engine: engine === 'cinematic_ai' ? 'seedance' : engine, prompt, script_mode: 'ai', intent_campaign: campaign })
  if (language) studio.set('language', language) // KINEO-IDIOMAS-15: a página de idioma abre o Studio já na língua
  // KINEO-ORIGEM-HONESTA-2026-09-23 — SEM utm_source/utm_medium cravados. O link
  // dizia `utm_source=google` para todo mundo, e quem chegava do ChatGPT (ou de
  // qualquer outro lugar) e se cadastrava por aqui virava 'google' em
  // profiles.signup_utm_source. Conferido em lib/analytics.ts (captureSourceOnce):
  // first-touch grava utm_* quando existem e, sem utm, grava `referrer` =
  // sanitizeAcquisitionReferrer(document.referrer) — o referrer EXTERNO do
  // pouso (chatgpt.com, google.com); um pouso sem utm e sem referrer não grava
  // nada, para que um pouso externo posterior ainda vença. E em
  // lib/acquisitionSource.ts (acquisitionSource): utm explícito vence; sem utm,
  // a origem sai do host do referrer (sourceFromHost). Portanto, sem utm_source
  // aqui, a origem registrada é a REAL. utm_campaign e intent_campaign ficam:
  // são a página, não a origem.
  const signup = new URLSearchParams({ utm_campaign: campaign, intent_campaign: campaign, redirect: `/studio?${studio.toString()}` })
  return `/signup?${signup.toString()}`
}

const CARD = { background: '#FFFFFF', border: '1px solid #E4E4E0', borderRadius: 16 } as const

export default function IntentPage(props: { params: { slug: string } }) {
  if (isCitationDraftSlug(props.params.slug)) {
    const release = citationReleaseForSlug(props.params.slug)
    if (release === 'off') notFound()
    if (release === 'internal') return <InternalCitationPreview>{IntentPageContent(props)}</InternalCitationPreview>
  }
  return IntentPageContent(props)
}

function IntentPageContent({ params }: { params: { slug: string } }) {
  const tool = getCitationTool(params.slug)
  if (tool) return <CitationToolPage tool={tool} />
  const p = getIntentPage(params.slug) ?? getDraftCitationIntentPage(params.slug)
  if (!p) notFound()
  const url = `${BASE}${intentPagePath(p.slug)}`
  const engineCost = creditsPerReferenceVideo(p.engine)
  const story = p.slug === 'story-videos'
  const opening = openingScenes[p.slug]
  const batchPage = buyerBatch2ForIntent(params.slug)
  const textVideo = p.slug === 'text-to-video'
  const pageHeading = story ? 'AI story video generator' : textVideo ? 'AI text-to-video generator' : p.h1
  const offerName = story || textVideo ? 'Standard' : OFFER_ENGINE_NAME[p.engine]
  const example = story
    ? 'A fox carries a lantern through a moonlit forest. A firefly blinks between the trees. The fox lifts the lantern to answer.'
    : textVideo ? 'Follow a child in a werewolf costume down a moonlit street. The last door opens. The costume starts breathing on its own.' : undefined
  const scriptExample = story
    ? 'Lumi thought she was alone in the forest. Then a tiny light blinked twice. She lifted her lantern and blinked back.'
    : textVideo ? 'At midnight, a child in a werewolf costume knocks on the last door. It swings open. Then the costume starts breathing on its own.' : undefined
  const answer = story
    ? 'Kineo turns an idea or a narration script into a short film with scenes, voiceover and captions. Try Lumi’s story or paste a script from ChatGPT.'
    : 'Kineo turns text into a vertical MP4 with AI narration, scenes and captions. Choose Story idea for a draft or Exact script for your own words.'
  // KINEO-FILME-GRATIS-15S-2026-09-29 — o Kineo 1 ('fast') não é mais oferecido a conta nova: a página não diz que o trial
  // cobre filmes dele (era "the trial covers 2 Kineo 1 films"). O que o trial paga é o Seedance 1.5 de 15 s.
  const trialFilms = p.engine === 'fast' ? 0 : trialFilmsForEngine(engineCost)
  const trialFreeFilm = TRIAL_SEEDANCE15_FILMS >= 1 ? `; a new account's trial pays for one ${FREE_FILM_LABEL} instead` : ''
  // A vitrine é `as const`: nem toda entrada tem poster/preview leve. O Kineo 1 da home é um master de 48 MB;
  // aqui vai o preview de 5 s (arenaPreviewPath) quando existir. Nunca a URL do fal.
  const films = PUBLIC_ENGINE_EXAMPLES.filter((e) => e.engine === p.engine).slice(0, 3).map((e) => {
    const x = e as { id: string; title: string; videoPath: string; posterPath?: string; arenaPreviewPath?: string; arenaPosterPath?: string }
    return { id: x.id, title: x.title, videoPath: x.arenaPreviewPath ?? x.videoPath, posterPath: x.arenaPosterPath ?? x.posterPath }
  })
  const cta = studioHref(p.slug, example ?? p.examplePrompt, p.engine, p.language)
  const campaign = `intent_${p.slug}`
  const formatHero = DRAWING_INTENTS_2311.has(p.slug)
  const formatTheme = formatHero || story || textVideo
  const tint = (value: string) => formatTheme ? citationFormatPaint(value) : value
  const card = formatTheme ? { background: tint('#FFFFFF'), border: tint('1px solid #E4E4E0'), borderRadius: 16 } : CARD
  const siblings = INTENT_PAGES.filter((x) => x.family === p.family && x.slug !== p.slug).slice(0, 8)
  const sourcePageFaqs = p.slug === 'urdu' ? [...p.faq, { q: BUYER_2011.urdu.q, a: BUYER_2011.urdu.answer }] : p.faq
  const pageFaqs = sourcePageFaqs.map(f => ({ ...f, a: f.a.replaceAll('Seedance 1.5', STANDARD_FILM_NAME) }))
  const textFaqs = [
    { q: 'How do I turn text into a video?', a: answer },
    { q: 'How do I turn my script into a narrated MP4 with captions?', a: 'Choose Exact script above and paste just the words to narrate. Open Film to review the voice, duration and captions before generating. Download the MP4 when it is ready.' },
    { q: 'Can I make YouTube Shorts from a ChatGPT script without recording my voice?', a: 'Yes. Select Exact script and paste only the words you want spoken. Remove timestamps and camera directions. Review the voice, timing and captions in Film, then download the vertical MP4.' },
    { q: 'Will my video use the same model as the example?', a: 'This sample used Kling 4.0. Check the selected model, duration and credit cost in Film before generating your version.' },
    { q: 'How much does text to video cost?', a: STORY_VIDEO_COPY.costAnswer },
  ]
  const originalFaqs = textVideo ? textFaqs : story
    ? [{ q: 'Can I turn a one-line story into a video without filming myself?', a: 'Yes. Choose Story idea and describe the character, the problem and what changes. For example, a fox loses its light in the snow and follows a trail of fireflies home. Open Film to review the settings before generating.' }, ...STORY_VIDEO_COPY.faq, { q: 'Which model creates the story scenes?', a: STORY_VIDEO_COPY.engineAnswer }, { q: 'How much does it cost?', a: STORY_VIDEO_COPY.costAnswer }]
    : [...pageFaqs, { q: 'How much does it cost?', a: `The free trial gives ${TRIAL_CREDITS_SHOWN} credits with no card. ${OFFER_ENGINE_NAME[p.engine]} costs ${engineCost} credits for a 60-second film${trialFilms > 0 ? `, so the trial covers ${trialFilms} film${trialFilms > 1 ? 's' : ''}` : `, which needs a plan${trialFreeFilm}`}. Plans start at ${STARTER_MONTH} for ${STARTER_CREDITS} credits.` }]
  const originalVisibleFaqs = story || textVideo ? originalFaqs : [...pageFaqs, { q: 'How much does it cost?', a: `The free trial gives ${TRIAL_CREDITS_SHOWN} credits with no card. ${OFFER_ENGINE_NAME[p.engine]} costs ${engineCost} credits per 60-second film${trialFilms > 0 ? `, so the trial covers ${trialFilms} film${trialFilms > 1 ? 's' : ''}` : `, which needs a plan${trialFreeFilm}`}. Plans start at ${STARTER_MONTH} for ${STARTER_CREDITS} credits.` }]

  const batchFaqs = batchPage ? buyerBatch2(batchPage).faqs : []
  // The continuity answer is already visible above the cards, outside the accordion.
  const faqs = [...batchFaqs, ...originalFaqs, ...(story ? [STORY_CONTINUITY] : [])]
  const visibleFaqs = [...batchFaqs, ...originalVisibleFaqs]
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Kineo', item: `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: 'AI video generator', item: `${BASE}/ai-video-generator` },
      { '@type': 'ListItem', position: 3, name: INTENT_FAMILY_LABEL[p.family], item: `${BASE}${INTENT_HUB_PATH}` },
      { '@type': 'ListItem', position: 4, name: pageHeading, item: url },
    ],
  }
  const videoJsonLd = films.map((f) => ({
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: f.title,
    description: `A short film made with Kineo on ${ENGINE_NAME[p.engine]}: ${f.title}.`,
    thumbnailUrl: f.posterPath ? `${BASE}${f.posterPath}` : undefined,
    contentUrl: f.videoPath.startsWith('http') ? f.videoPath : `${BASE}${f.videoPath}`,
    uploadDate: dataDoVideo('2026-09-07'),
  }))

  const heading = <h1 style={{ fontSize: 'clamp(1.8rem, 5vw, 2.6rem)', fontWeight: 650, lineHeight: 1.15, margin: '16px 0 0' }}>{pageHeading}</h1>
  const citaPath = intentPagePath(p.slug)
  const exampleLink = (
    <OrganicCtaLink href={cta} source={campaign} placement="hero" style={story ? { color: tint('#0A5CFF'), fontWeight: 700 } : { display: 'inline-block', background: tint('#0A5CFF'), color: formatTheme ? 'var(--kpl-on-accent, #fff)' : '#fff', fontWeight: 750, padding: '15px 32px', borderRadius: 980, textDecoration: 'none', fontSize: '1.05rem' }}>
      {story ? 'Prepare this story →' : textVideo ? 'Edit this example →' : 'Make this film free →'}
    </OrganicCtaLink>
  )

  const jsonLd = <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c') }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd).replace(/</g, '\\u003c') }} />
  </>

  // O desenho da home (24/12): a abertura tem o filme, o título, uma frase, a caixa e o botão. O resto da página vem abaixo dela.
  if (textVideo) return (
    <main className={PAGINA_CLARA_CLASSE + ' kpl-citation-format-2411'} style={{ minHeight: '100vh', background: 'var(--cfh-bg)', color: tint('#0E1116'), fontFamily: 'var(--font-sans), Arial, sans-serif' }}>
      {jsonLd}
      <PaginaClaraTopo />
      <style>{'.kpc .kpc-caixa{display:none}'}</style>
      <style data-citation-format-theme="2411" dangerouslySetInnerHTML={{ __html: CITATION_FORMAT_CSS }} />
      <div data-text-arrival="">
        <div data-kineo="arrival-fold">
          <AberturaDoFilme signupHref={cta} campaign={campaign} example={example} scriptExample={scriptExample} scriptShortcut tela={{
            tituloId: 'text-to-video-title', abre: 'carro',
            topo: <>
              <h1 id="text-to-video-title">{pageHeading}</h1>
              <p className="cena-lead">Your words in, a narrated vertical video with captions out.</p>
            </>,
          }} />
        </div>

        <section className="cena-bloco">
          <p className="cena-resposta">{answer}</p>
          <p>Already have a ChatGPT script? “Use my script” opens Exact script mode. Review the narration and captions in Film, then download a vertical MP4.</p>
          <p>Read your script aloud once. If it runs long, trim a sentence or choose a longer duration in Film.</p>
          {isChatgptCita0712Path(citaPath) && <ChatgptCitaAnswer0712 path={citaPath} />}
          <p className="cena-nota" data-text-offer="">
            {offerName} · {TRIAL_FREE_FILM_SECONDS} s · {creditCostForDuration('cinematic_ai', true, TRIAL_FREE_FILM_SECONDS)} credits · <Link href="/pricing">See plans</Link> · <Link href="/ai-shorts-series#cartoon">See episode costs →</Link>
          </p>
          <p className="cena-nota">
            {activeFreeFirstFilmOfferSentence(OFFER) ? `${activeFreeFirstFilmOfferSentence(OFFER)} Available to eligible new accounts. ` : ''}Opening the editor costs no credits. Review the prepared story, selected model, duration and credit cost in Studio before generating.
          </p>
        </section>

        <section className="cena-bloco">
          <div className="cena-prova">
            <div>
              <p className="cena-nota">What you write</p>
              <h2 className="cena-fala">“{example}”</h2>
              <p className="cena-lead">Edit the idea above or choose script mode in Film for exact wording.</p>
              {exampleLink}
            </div>
            <figure>
              <ArrivalFilmPreview src={VITRINE_ACERVO.lobisomem.src} poster={VITRINE_ACERVO.lobisomem.poster} title={VITRINE_ACERVO.lobisomem.title} />
              <figcaption>{VITRINE_ACERVO.lobisomem.title}</figcaption>
            </figure>
          </div>
        </section>

        <section className="cena-bloco">
          <h2>What you get</h2>
          <ul className="cena-recebe">
            <li>A hook-first script and a natural AI voice</li>
            <li>AI-generated scenes planned around the narration</li>
            <li>Captions timed to the voice, music, a vertical MP4</li>
            <li>Review names, pronunciation and timing before posting</li>
          </ul>
          <p>Use one action per sentence so the images can follow the narration.</p>
          <p><Link href="/ai-video-generator/for/story-videos">Try a short story</Link> · <Link href="/cheapest-ai-shorts-maker">Calculate film costs</Link></p>
          <p>Writing a movie trailer? <Link href="/ai-short-film-generator">AI short film generator</Link></p>
        </section>

        <div className="cena-bloco cena-vitrine"><PaginaClaraVitrine hideEngineBadges align="left" /></div>

        <section className="cena-bloco">
          <h2>Questions</h2>
          <div className="cena-lista">
            {visibleFaqs.map((f) => <Dobra key={f.q} titulo={<h3>{f.q}</h3>}><p>{f.a}</p></Dobra>)}
            {siblings.length > 0 && <Dobra titulo={<h3>More · {INTENT_FAMILY_LABEL[p.family]}</h3>}>
              <nav className="cena-links" aria-label={`More · ${INTENT_FAMILY_LABEL[p.family]}`}>
                {siblings.map((s) => <Link key={s.slug} href={intentPagePath(s.slug)}>{s.h1}</Link>)}
                <Link href={INTENT_HUB_PATH}>All use cases →</Link>
              </nav>
            </Dobra>}
          </div>
          <BuyerRelatedLinks origin={citaPath} />
        </section>

        <section className="cena-bloco">
          <nav aria-label="Breadcrumb" className="cena-links">
            <Link href="/">Kineo</Link>
            <Link href="/ai-video-generator">AI video generator</Link>
            <Link href={INTENT_HUB_PATH}>{INTENT_FAMILY_LABEL[p.family]}</Link>
          </nav>
        </section>

        <section className="cena-fim">
          <FilmeDaCena nome="cao" />
          <OrganicCtaLink href={cta} source={campaign} placement="footer" className="cena-vai">Edit this example →</OrganicCtaLink>
        </section>
      </div>
      <Footer showStats={false} />
    </main>
  )

  return (
    <main className={formatTheme ? PAGINA_CLARA_CLASSE + ' kpl-citation-format-2411' : PAGINA_CLARA_CLASSE} style={{ minHeight: '100vh', background: formatTheme ? 'var(--cfh-bg)' : PAGINA_CLARA_FUNDO, color: tint('#0E1116'), fontFamily: 'var(--font-sans), Arial, sans-serif' }}>
      {jsonLd}
      <PaginaClaraTopo />
      {/* On mobile the floating generic link would cover the in-page editor button. */}
      {(example || opening) && <style>{'.kpc .kpc-caixa{display:none}'}</style>}
      {formatTheme && <style data-citation-format-theme="2411" dangerouslySetInnerHTML={{ __html: CITATION_FORMAT_CSS }} />}{/* KINEO-PAGINAS-IA-CLARAS-2110 */}

      {(story || opening) && <div data-kineo="arrival-fold" data-story-opening="">
        <style dangerouslySetInnerHTML={{ __html: `
          @media (max-width: 860px) {
            body:has(.kineo-consent) [data-story-opening] .klp.edition-home .hz .hz-abre { padding-top: 292px }
          }
        ` }} />
        <AberturaDoFilme campaign={campaign} signupHref={cta} example={example} scriptExample={scriptExample} scriptShortcut regionalOffer tela={{
          tituloId: story ? 'story-video-title' : p.slug + '-title', abre: opening ?? 'carro',
          lista: p.slug === 'documentary-shorts'
            ? CENAS_ZERO.map(scene => scene.nome === opening ? { ...scene, frase: p.examplePrompt } : scene)
            : undefined,
          topo: <>
            <h1 id={story ? 'story-video-title' : p.slug + '-title'}>{pageHeading}</h1>
            <p className="cena-lead">Start with an idea or paste your script.</p>
          </>,
        }} />
      </div>}

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '28px 18px 64px' }}>
        <nav aria-label="Breadcrumb" style={{ color: tint('#5A5F67'), fontSize: 13 }}>
          <Link href="/" style={{ color: tint('#0A5CFF'), fontWeight: 800, textDecoration: 'none' }}>Kineo</Link>
          <span aria-hidden> / </span>
          <Link href="/ai-video-generator" style={{ color: tint('#0A5CFF'), textDecoration: 'none' }}>AI video generator</Link>
          <span aria-hidden> / </span>
          <Link href={INTENT_HUB_PATH} style={{ color: tint('#0A5CFF'), textDecoration: 'none' }}>{INTENT_FAMILY_LABEL[p.family]}</Link>
        </nav>

        <section className={story ? storyStyles.opening : undefined} style={{ marginTop: 30, textAlign: 'center' }}>
          <div style={{ display: 'inline-block', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: tint('#0A5CFF'), background: tint('#E8EFFF'), border: '1px solid rgba(10,92,255,0.35)', borderRadius: 980, padding: '6px 12px' }}>
            {offerName} · {example ? <>{TRIAL_FREE_FILM_SECONDS} s · {creditCostForDuration('cinematic_ai', true, TRIAL_FREE_FILM_SECONDS)} credits · <Link href="/pricing" style={{color:'inherit'}}>See plans</Link></> : <>{engineCost} credits per 60-second film</>}
          </div>
          {story ? (
            <section className="cena-bloco" aria-labelledby="lumi-title" style={{ textAlign: 'left' }}>
              <div className="cena-prova">
                <div>
                  <h2 id="lumi-title">What should your film be about?</h2>
                  <p style={{ marginTop: 16, lineHeight: 1.5 }}>{answer}</p>
                  <blockquote style={{ margin: '18px 0', lineHeight: 1.5 }}>{example}</blockquote>
                  <p className="cena-nota">Kineo writes the narration. Opening the editor costs no credits.</p>
                  <form action="/create/film" method="post" encType="multipart/form-data" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', marginTop: 16 }}>
                    <input type="hidden" name="intent_campaign" value={campaign} />
                    <input type="hidden" name="duration" value={TRIAL_FREE_FILM_SECONDS} />
                    <button type="submit" name="prompt" value={example} style={{ minHeight: 44, padding: '10px 16px', borderRadius: 24, border: '1px solid var(--kpl-accent)', background: 'transparent', color: 'var(--kpl-accent)', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>Open in the Film editor</button>
                    <Link href={`/create/film?intent_campaign=${campaign}`} style={{ color: 'var(--kpl-text)', textUnderlineOffset: 4 }}>Start blank</Link>
                  </form>
                </div>
                <video src="/previews/galeria/raposa-lanterna.mp4" poster="/posters/galeria/raposa-lanterna.webp"
                  aria-label="Lumi and the lantern · sample animation" width={720} height={1280}
                  controls muted playsInline preload="none" style={{ width: '100%', maxWidth: 246, height: 'auto', borderRadius: 16, justifySelf: 'center' }} />
              </div>
              <p><a href="#story-builder">Keep a character across scenes ↓</a> · <Link href="/ai-shorts-series#cartoon">See how a series works →</Link></p>
            </section>
          ) : formatHero ? <>{heading}<CitationFormatHero slug={p.slug as CitationFormatSlug} examplePrompt={p.examplePrompt} /></> : (
            <ArrivalFold
              heading={opening ? null : heading}
              form={<ArrivalIdeaForm secondary={!!opening} signupHref={cta} campaign={campaign} example={example} scriptExample={scriptExample} />}
              plans={<Link href="/pricing">See plans &amp; credits</Link>}
            />
          )}
          {!example && <PaginaClaraCards />}
          {formatHero && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 22 }}>
            {exampleLink}
            <Link href="/pricing" style={{ display: 'inline-block', border: tint('1px solid #D2D2CD'), color: tint('#0E1116'), fontWeight: 800, padding: '14px 24px', borderRadius: 980, textDecoration: 'none' }}>
              See plans &amp; credits
            </Link>
          </div>
          )}
          <p style={{ fontSize: '0.82rem', color: tint('#5A5F67'), margin: '12px 0 0' }}>
            {example ? `${activeFreeFirstFilmOfferSentence(OFFER) ? `${activeFreeFirstFilmOfferSentence(OFFER)} Available to eligible new accounts. ` : ''}Review the prepared story, selected model, duration and credit cost in Studio before generating.` : <>
              {ft(OFFER, `${TRIAL_CREDITS_SHOWN} free credits, no card`, OFFER.copy.chip)}
              {trialFilms > 0 ? ` · the trial covers ${trialFilms} ${OFFER_ENGINE_NAME[p.engine]} film${trialFilms > 1 ? 's' : ''}` : `${TRIAL_SEEDANCE15_FILMS >= 1 ? ` · the trial pays for one ${FREE_FILM_LABEL}` : ''} · 60-second films on a plan (from ${STARTER_MONTH})`}
            </>}
          </p>
          {story && <>
            <StoryCharacterBuilder campaign={campaign} answer={STORY_CONTINUITY} />
            <p>Turn your story into a vertical film with the <Link href="/ai-short-film-generator">AI short film generator</Link>.</p>
            <small>Story guide reviewed <time dateTime={STORY_VIDEO_UPDATED}>{STORY_VIDEO_UPDATED}</time>{creditosDesde(STORY_VIDEO_UPDATED, 'iso')}</small>
            <CitationFilmFacts0312 />
            <PaginaClaraCards />
          </>}
        </section>


        {story && (
          <section aria-labelledby="why-story-videos" style={{ marginBlock: 32, lineHeight: 1.6 }}>
            <h2 id="why-story-videos">Why creators use Kineo for narrated story videos</h2>
            <p>Start with the conflict or paste a finished script. Kineo matches scenes to the story beats, adds an AI voiceover and syncs captions so viewers can follow the reveal with the sound off. Review the pacing, narration and key shots in Studio before you publish.</p>
          </section>
        )}
        {/* O que a pessoa escreve → o que sai */}
        <section style={{ marginTop: 44, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
          <div style={{ ...card, padding: 18 }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: tint('#5A5F67') }}>What you write</div>
            <p style={{ margin: '10px 0 0', fontSize: '1rem', lineHeight: 1.55, color: tint('#0E1116') }}>“{example ?? p.examplePrompt}”</p>
            <p style={{ margin: '10px 0 0', fontSize: '0.82rem', color: tint('#5A5F67') }}>{example ? 'Edit the idea above or choose script mode in Film for exact wording.' : 'One idea is enough. A full script is narrated word for word.'}</p>
            {!formatHero && <div style={{ marginTop: 14 }}>{exampleLink}</div>}
          </div>
          <div style={{ ...card, padding: 18 }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: tint('#5A5F67') }}>What you get</div>
            <ul style={{ margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.7, color: tint('#2A2F37'), fontSize: '0.95rem' }}>
              <li>A hook-first script and a natural AI voice</li>
              <li>{story ? 'AI-generated scenes planned around the narration' : <>A scene for every line, {p.engine === 'fast' ? 'from real footage and generated stills' : 'generated from the text'}</>}</li>
              <li>Captions timed to the voice, music, a vertical MP4</li>
              <li>{story ? 'Review the story, narration and character continuity before publishing' : 'A written next episode, so it becomes a series'}</li>
            </ul>
            <p style={{ margin: '10px 0 0', fontSize: '0.82rem', color: tint('#5A5F67') }}>{p.engineWhy}</p>
          </div>
        </section>

        {example && <p style={{ marginBlock: 24 }}><Link href="/ai-video-generator/for/text-to-video">Start from a script</Link> · <Link href="/free-ai-shorts/cartoon">Try Lumi’s cartoon story</Link> · <Link href="/cheapest-ai-shorts-maker">Calculate film costs</Link></p>}

        {p.competitor && (
          <section style={{ marginTop: 36, ...card, padding: 18 }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 650, margin: 0 }}>What Kineo does differently</h2>
            <ul style={{ margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.7, color: tint('#2A2F37'), fontSize: '0.95rem' }}>
              {p.competitor.differences.map((d, i) => <li key={i}>{d}</li>)}
            </ul>
            <p style={{ margin: '10px 0 0', fontSize: '0.8rem', color: tint('#5A5F67') }}>We describe Kineo only. {p.competitor.name}'s features and prices are theirs to state and change.</p>
          </section>
        )}

        {/* KINEO-PAGINAS-IA-CLARAS-2110 — a galeria velha (3 filmes da casa deste motor) saiu da tela; entra a vitrine atual (a mesma da /claude-connector).
            O VideoObject do JSON-LD segue como estava (regra: JSON-LD intocado) — ver docs/PAGINAS-IA-CLARAS-2026-10-21.md. */}
        {params.slug === 'animal-story-videos' && <Link href="/ai-video-with-talking-characters" style={{ color: tint('#0A5CFF') }}>Make two cartoon animals talk to each other →</Link>}
        {batchPage && <BuyerBatch2Details page={batchPage} />}
        <PaginaClaraVitrine hideEngineBadges />
          {isChatgptCita0712Path(citaPath) && <ChatgptCitaAnswer0712 path={citaPath} align="center" />}
          {batchPage && !story && <BuyerBatch2Lead page={batchPage} />}
          {params.slug === 'urdu' && <BuyerLead2011 kind="urdu" />}
          {params.slug === 'urdu' ? <CitationDirectAnswer page="urdu" /> : <p style={{ fontSize: '1.02rem', color: tint('#5A5F67'), lineHeight: 1.6, margin: '16px auto 0', maxWidth: 680 }}>{story ? STORY_VIDEO_COPY.intro : p.intro}</p>}
          {params.slug === 'urdu' && <BuyerDecision2011 kind="urdu" />}
          {story && batchPage && <BuyerBatch2Lead page={batchPage} />}
        {params.slug === 'urdu' ? <CitationDetails page="urdu" /> : null}

        {/* FAQ */}
        <section style={{ marginTop: 44 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 650, margin: '0 0 12px' }}>Questions</h2>
          {visibleFaqs.map((f) => (
            <details key={f.q} style={{ ...card, padding: '12px 16px', marginBottom: 8 }}>
              <summary style={{ cursor: 'pointer', fontWeight: 800 }}>{f.q}</summary>
              <p style={{ margin: '8px 0 0', color: tint('#2A2F37'), lineHeight: 1.6 }}>{f.a}</p>
            </details>
          ))}
        </section>

        {/* Irmãs: o caminho de rastreio interno */}
        {siblings.length > 0 && (
          <section style={{ marginTop: 40 }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 650, color: tint('#5A5F67'), margin: '0 0 10px' }}>More · {INTENT_FAMILY_LABEL[p.family]}</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {siblings.map((s) => (
                <Link key={s.slug} href={intentPagePath(s.slug)} style={{ fontSize: '0.85rem', color: tint('#0A5CFF'), textDecoration: 'none', border: tint('1px solid #E4E4E0'), borderRadius: 980, padding: '6px 12px' }}>{s.h1}</Link>
              ))}
              {p.slug === 'kids-stories' && (
                <Link href="/free-ai-shorts/cartoon" style={{ fontSize: '0.85rem', color: tint('#0A5CFF'), textDecoration: 'none', border: tint('1px solid #E4E4E0'), borderRadius: 980, padding: '6px 12px' }}>Text to Cartoon YouTube Shorts</Link>
              )}
              <Link href={INTENT_HUB_PATH} style={{ fontSize: '0.85rem', color: tint('#0E1116'), textDecoration: 'none', border: tint('1px solid #D2D2CD'), borderRadius: 980, padding: '6px 12px' }}>All use cases →</Link>
            </div>
          </section>
        )}

        <BuyerRelatedLinks origin={intentPagePath(p.slug)} />

        <section style={{ marginTop: 44, textAlign: 'center' }}>
          <OrganicCtaLink href={cta} source={campaign} placement="footer" style={story ? { color: tint('#0A5CFF'), fontWeight: 700 } : { display: 'inline-block', background: tint('#0A5CFF'), color: formatTheme ? 'var(--kpl-on-accent, #fff)' : '#fff', fontWeight: 750, padding: '15px 32px', borderRadius: 980, textDecoration: 'none', fontSize: '1.05rem' }}>
            {story ? 'Prepare this story →' : 'Make this film free →'}
          </OrganicCtaLink>
        </section>
      </div>
      <Footer showStats={false} />
    </main>
  )
}
