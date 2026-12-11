import { ROUNDUP_TEXT_RELEASE, ROUNDUP_TEXT_REVIEWED } from '@/lib/seo/roundupText0612'
import { FREE_FILM_COUNTRY_CLAUSE } from '@/lib/freeFilmPolicy'
import { TRIAL_FREE_FILM_SECONDS, TRIAL_SEEDANCE15_FILMS } from '@/lib/freeTierOffer'
import CitationFilmShortAnswer from '@/components/seo/CitationFilmShortAnswer'
import FromScratchShortsDefinition from '@/components/seo/FromScratchShortsDefinition'
import YouTubeShortsPolicies from '@/components/seo/YouTubeShortsPolicies'
import CitationFilmProof from '@/components/seo/CitationFilmProof'
import CitationFilmExperiment, { CitationFilmSlot } from '@/components/seo/CitationFilmExperiment'
import TextToVideoIntentForm from '@/app/text-to-video-shorts/TextToVideoIntentForm'
import CitationIdeaForm from '@/components/seo/CitationIdeaForm'
import { BuyerLead2011, BuyerDecision2011 } from '@/components/seo/BuyerDecision2011'
import { BUYER_2011, currentFilmLabel2011 } from '@/lib/seo/buyerAnswers2011'
// KINEO-SEO-ROUNDUP-2026-07-25 — /best-ai-shorts-generators: a roundup/hub
// page targeting the commercial-investigation head term "best ai shorts
// generator" / "best ai video generator for youtube shorts". Roundup pages win
// this intent because searchers want a ranked shortlist, not a single product
// pitch. Honest positioning only: no fabricated ratings or review counts —
// each tool is described by its real public category (re-clipper, avatar,
// captions, editor, generative-clip model, from-scratch generator). Kineo is
// #1 on a defensible, honest axis: it is the one tool here that builds a full
// Short from just a topic. Every competitor mentioned links to its real
// /alternatives/<slug> page (slugs verified against COMPETITORS in
// app/alternatives/[competitor]/page.tsx). Static + FAQPage + BreadcrumbList
// + ItemList JSON-LD so Google and answer engines can lift the ranking.

import type { Metadata } from 'next'
import { activeFreeFirstFilmOfferSentence, getFreeTierOffer, swapFreeTierCopy as ft, TRIAL_GRANT_CREDITS_COPY, GRANT_COUNTRY_CLAUSE, TRIAL_FIRST_FILM_PHRASE } from '@/lib/freeTierOffer'
// KINEO-STARTER-EM-ARTIGO-2026-08-15 — o MESMO componente da home/#70, nunca
// uma cópia. Ver o bloco no corpo. Client island; `force-static` segue valendo.
import TopicGeneratorForm from '@/app/youtube-shorts-from-topic/TopicGeneratorForm'
// KINEO-PRICING-V6-2026-08-19 — preço derivado de TIER_PRICES via
// lib/marketingPrice.ts. Digitado à mão ele já sobreviveu a duas mudanças
// de tabela publicando um valor que o checkout não cobrava mais.
import { STARTER_MO, STARTER_MONTH } from '@/lib/marketingPrice'
// KINEO-AVATAR-FORA-2026-09-28 (revisão 2) — a ficha da Kineo vendia "add a talking AI Presenter" depois que o Avatar
// saiu do catálogo (fundador 27/09: "avatar sai por hora"). A frase agora deriva do interruptor, como no /llms.txt.
import { AVATAR_PUBLIC } from '@/lib/engineLaunch'
// KINEO-GEO-RODADA3-2026-10-08 — a pergunta (d) da rodada 3 de GEO, "Best AI video generator for YouTube Shorts in 2026 (tested)":
// a resposta direta abre a página, a seção "tested" traz os motores da Kineo medidos nos próprios renders (Kineo AI Video Index) e
// os preços públicos das outras ferramentas com link e data; o tempo de entrega da ficha da Kineo é o medido (era uma faixa).
import GeoRodada3Section from '@/components/GeoRodada3Sections'
import { bestGeneratorAnswer, competitorCheckedLabel } from '@/lib/seo/geoRodada3Answers'
import { PRODUCT_TIME } from '@/lib/seo/measuredRenderTime'
// KINEO-BING-SEO-1510 — "best fully automated ai youtube shorts pricing flowshorts autoshorts revid": 109 impressões no Bing,
// 0 cliques, posição 7,0. A página já ranqueava e não tinha FlowShorts nem preço de nenhum dos três. Agora: resposta em 3
// frases logo depois do H1, tabela com o preço público de cada um (página oficial + data; "not published" quando não há),
// o que entregam, e o custo por Short da Kineo calculado em código (lib/seo/bingSeo1510.ts). Sem vencedor universal.
import { BING_SEO_1510_CHECKED_LABEL, ROUNDUP_DESCRIPTION_1510, ROUNDUP_TITLE_1510, automationAnswer1510, automationTools1510, kineoAutomationRow1510 } from '@/lib/seo/bingSeo1510'

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = copy atual).
const OFFER = getFreeTierOffer()

export const dynamic = 'force-static'

const QUICK_COMPARISON_DATE = '2026-12-10'
const UPDATED = 'December 10, 2026'
const DATE_PUBLISHED = '2026-07-24'
const CANONICAL_URL = 'https://www.usekineo.com/best-ai-shorts-generators'

// KINEO-GSC-INTENT-2026-08-30 — Search Console surfaces this URL most often
// for "best AI tools for YouTube Shorts" and close variants. Keep the search
// title, description, H1 and ItemList sourced from the same copy so the result
// answers that observed intent without drifting into invented ratings.
// KINEO-BING-SEO-1510 — o título continua respondendo "best AI tools for YouTube Shorts" (a intenção do Search Console) e
// passa a prometer o que a consulta do Bing pede: preço. A description nomeia FlowShorts, AutoShorts e Revid.
const thisEdition = ROUNDUP_TEXT_RELEASE === 'public'
const DATE_MODIFIED = thisEdition && ROUNDUP_TEXT_REVIEWED > QUICK_COMPARISON_DATE ? ROUNDUP_TEXT_REVIEWED : QUICK_COMPARISON_DATE
const PAGE_REVIEWED_LABEL = UPDATED
const oldHeading = '13 Best AI Tools for YouTube Shorts (2026)'
const SEARCH_TITLE = thisEdition ? 'Best AI Tool for Creating YouTube Shorts From Text | Kineo' : ROUNDUP_TITLE_1510
const PAGE_HEADING = thisEdition ? 'What is the best AI tool for creating YouTube Shorts from text?' : oldHeading
const SEARCH_DESCRIPTION = thisEdition ? 'Turn an idea or script into a narrated Short with Kineo. Compare 13 tools by what you start with, what they deliver and what they cost.' : ROUNDUP_DESCRIPTION_1510
const legacyAnswer = 'Use a generator for a Short from an idea, or a clipper for footage you already have. Compare the complete workflow, credits and source dates below.'
const trial = !OFFER.cardEntry && TRIAL_SEEDANCE15_FILMS >= 1 && FREE_FILM_COUNTRY_CLAUSE
  ? `Eligible new accounts${FREE_FILM_COUNTRY_CLAUSE} can try a watermarked ${TRIAL_FREE_FILM_SECONDS}-second film free, without a credit card.`
  : null
const starterNote = thisEdition
  ? 'Your topic or script stays attached through signup. Review the available options in Studio.'
  : 'Nothing but a topic goes in. Your topic stays attached through signup. Free to start: 10 credits, no card.'

export const metadata: Metadata = {
  metadataBase: new URL('https://www.usekineo.com'),
  title: SEARCH_TITLE,
  description: SEARCH_DESCRIPTION,
  alternates: { canonical: 'https://www.usekineo.com/best-ai-shorts-generators' },
  openGraph: {
    title: SEARCH_TITLE,
    description: SEARCH_DESCRIPTION,
    url: 'https://www.usekineo.com/best-ai-shorts-generators',
    type: 'article',
  },
  twitter: {
    card: 'summary_large_image',
    title: PAGE_HEADING,
    description: SEARCH_DESCRIPTION,
  },
}

type Tool = {
  name: string
  slug: string | null // /alternatives/<slug>, or null for Kineo
  category: string
  take: string
  bestFor: string
  fromScratch: string
  freeTier: string
  startingPrice: string
}

const QUICK_COMPARISON: Record<string, { strength: string; tradeoff: string; source: string }> = {
  Kineo: {
    strength: 'Makes a complete vertical Short with narration, matched visuals and captions from a topic or script.',
    tradeoff: 'Focuses on producing a new Short. Bring an existing editor for timeline editing or a clipper for long recordings.',
    source: '/pricing',
  },
  OpusClip: {
    strength: 'Finds highlights in existing long videos and adds captions.',
    tradeoff: 'The clipping workflow needs source footage.',
    source: 'https://www.opus.pro/pricing',
  },
  'InVideo AI': {
    strength: 'Offers prompt-based video creation and a timeline editor.',
    tradeoff: 'Available generation models depend on the plan.',
    source: 'https://invideo.io/pricing/',
  },
  Fliki: {
    strength: 'Makes narrated videos from ideas, scripts or blog posts.',
    tradeoff: 'The free plan limits exports to 720p with a watermark.',
    source: 'https://fliki.ai/pricing',
  },
  Pictory: {
    strength: 'Turns scripts, web pages or recordings into videos, with a separate idea-to-video workflow.',
    tradeoff: 'Check plan allowances for video minutes and generative features.',
    source: 'https://pictory.ai/pricing/',
  },
  HeyGen: {
    strength: 'Creates videos with a digital presenter speaking your script.',
    tradeoff: 'Free-plan exports are watermarked and capped at one minute each.',
    source: 'https://www.heygen.com/pricing',
  },
  Crayo: {
    strength: 'Bundles voiceover, AI images and exports for short-form workflows.',
    tradeoff: 'Plans have separate allowances for exports, voiceover and AI images.',
    source: 'https://crayo.ai/pricing',
  },
  AutoShorts: {
    strength: 'Creates and schedules recurring faceless video series.',
    tradeoff: 'The free tier is listed as temporarily paused.',
    source: 'https://autoshorts.ai/',
  },
  StoryShort: {
    strength: 'Builds a multi-scene video from a short prompt.',
    tradeoff: 'Its Director chooses scenes and media. Review the assembled video for fit.',
    source: 'https://storyshort.ai/',
  },
  ShortsPilot: {
    strength: 'Creates narrated story videos and offers publishing to multiple platforms.',
    tradeoff: 'Starter credits are limited. Slideshows and narrated videos are separate workflows.',
    source: 'https://www.shortspilot.ai/',
  },
  SendShort: {
    strength: 'Finds and captions highlights from a video link.',
    tradeoff: 'The link-to-clips workflow needs the original recording.',
    source: 'https://sendshort.ai/',
  },
  VEED: {
    strength: 'Combines browser editing and AI video tools.',
    tradeoff: 'Check the plan’s limits for AI generation and exports separately.',
    source: 'https://www.veed.io/pricing',
  },
  Submagic: {
    strength: 'Adds animated captions, B-roll and zooms.',
    tradeoff: 'The captioning workflow needs an existing clip.',
    source: 'https://www.submagic.co/pricing',
  },
}

// Ranked shortlist. Positioning is drawn from each tool's real public category,
// mirrored from Kineo's own comparison pages at /alternatives. Prices for
// competitors are intentionally described only as "paid plans" / rough ranges —
// third-party prices change and we do not want to quote stale numbers. Only
// Kineo's own prices are stated exactly.
const TOOLS: Tool[] = [
  {
    name: 'Kineo',
    slug: null,
    category: 'From-scratch faceless Short generator',
    take:
      `Kineo turns a single typed topic into a finished faceless Short — script, AI voiceover, matched visuals and captions — with no footage, no camera and no timeline. Measured on Kineo’s own renders, a film is ready ${PRODUCT_TIME.inMedian}, and you can also paste your own script${AVATAR_PUBLIC ? ', choose among several video engines or add a talking AI Presenter' : ' or choose among several video engines. It does not offer an AI presenter or avatar today — if you need a face on screen, an avatar tool like HeyGen fits better'}. It is narrow on purpose: it does one job, idea-to-postable-Short, and does not try to be a general editor.`,
    bestFor: 'Faceless creators starting from just an idea, with no source video to work from.',
    fromScratch: 'Yes',
    freeTier: `${ft(OFFER, 'Up to 3 watermarked Fast videos / 24h', OFFER.copy.chip)}, no card`,
    startingPrice: STARTER_MO,
  },
  {
    name: 'OpusClip',
    slug: 'opusclip',
    category: 'Long-video re-clipper',
    take:
      'OpusClip is the best-known tool for chopping a long video you already recorded — a podcast, stream or talking-head — into short vertical clips with captions and a virality score. It is genuinely great at that one job. It cannot help if you have no footage: there is nothing to clip from an idea.',
    bestFor: 'Creators who already film long videos and want them auto-clipped into Shorts.',
    fromScratch: 'No — needs your long video',
    freeTier: 'Limited free plan',
    startingPrice: 'Paid plans',
  },
  {
    name: 'InVideo AI',
    slug: 'invideo',
    category: 'General-purpose AI video maker',
    take:
      'InVideo AI is a powerful, broad text-to-video generator that can produce many formats — long, horizontal and vertical — from a prompt, with editing controls layered on top. That breadth is its strength and its trade-off: it is less opinionated about the retention-first structure a faceless Short needs. A capable all-rounder rather than a Shorts specialist.',
    bestFor: 'People who want one flexible tool for many video formats, not just Shorts.',
    fromScratch: 'Yes',
    freeTier: 'Limited free plan',
    startingPrice: 'Paid plans',
  },
  {
    name: 'Fliki',
    slug: 'fliki',
    category: 'Text-to-video with a huge voice library',
    take:
      'Fliki turns a script, blog post or prompt into a video using one of the largest AI voice and language libraries in the category (thousands of voices, 80+ languages). It is excellent when multilingual narration or voice cloning matters. It leans on a script you bring and an editor you work in, so it is less of a one-click, idea-to-Short flow.',
    bestFor: 'Multilingual creators who need many voices and languages and bring their own script.',
    fromScratch: 'Partial — best with your script',
    freeTier: 'Limited free plan',
    startingPrice: 'Paid plans',
  },
  {
    name: 'Pictory',
    slug: 'pictory',
    category: 'Content-repurposing summarizer',
    take:
      'Pictory summarizes long-form content — articles, blog posts, scripts and long videos — into shorter videos with stock visuals, AI voiceover and captions. It is mature and reliable for repurposing content you already have. It expects you to bring that source material, so it is not an idea-first generator.',
    bestFor: 'Bloggers and marketers turning existing written or long-form content into Shorts.',
    fromScratch: 'No — needs your content',
    freeTier: 'Limited free trial',
    startingPrice: 'Paid plans',
  },
  {
    name: 'HeyGen',
    slug: 'heygen',
    category: 'AI avatar / talking-head video',
    take:
      'HeyGen is the leading AI-avatar platform: pick or create a digital presenter, type a script and get a polished talking-head clip, with strong translation and enterprise workflows. It is the right tool when the deliverable is a spokesperson on screen. It produces the avatar clip, not the whole assembled, footage-driven Short around it.',
    bestFor: 'Anyone who wants a consistent talking avatar or corporate presenter clips.',
    fromScratch: 'Avatar clip from a script',
    freeTier: 'Limited free plan',
    startingPrice: 'Paid plans (higher entry)',
  },
  {
    name: 'Crayo',
    slug: 'crayo',
    category: 'Template-driven viral formats',
    take:
      'Crayo specializes in high-volume faceless clips built around specific viral templates — Reddit-story, fake-texts and split-screen gameplay — from a prompt or a link. If your channel lives on those exact formats, it is purpose-built for you. It is template-first rather than idea-first, so it is narrower if you want general narrated topics.',
    bestFor: 'Channels built on Reddit-story, fake-text or split-screen formats.',
    fromScratch: 'Yes, within its templates',
    freeTier: 'Limited free plan',
    startingPrice: 'Paid plans',
  },
  {
    name: 'AutoShorts',
    slug: 'autoshorts',
    category: 'Faceless autopilot with scheduling',
    take:
      'AutoShorts auto-generates faceless videos and can auto-post them to your channels on a schedule, which is its main draw. It is built for hands-off volume. The trade-off creators report is that scripts and footage can be hit-or-miss, so the output usually needs a review pass.',
    bestFor: 'Creators who want scheduled, hands-off auto-posting above per-video polish.',
    fromScratch: 'Yes',
    freeTier: 'Limited free trial',
    startingPrice: 'Paid plans',
  },
  {
    name: 'StoryShort',
    slug: 'storyshort',
    category: 'From-scratch faceless video + autopilot',
    take:
      'StoryShort turns a prompt or script into a faceless video with AI-written narration, generated visuals, voiceover, captions and music. It also supports recurring series and direct publishing, so it sits between a per-video generator and a channel autopilot. Its broad visual-style and longer-video options make it a strong fit when you want more than stock-footage Shorts.',
    bestFor: 'Creators who want AI-generated visuals plus the option to automate a recurring faceless series.',
    fromScratch: 'Yes',
    freeTier: 'Free entry flow',
    startingPrice: 'Credit-based paid plans',
  },
  {
    name: 'ShortsPilot',
    slug: 'shortspilot',
    category: 'Niche-first faceless channel autopilot',
    take:
      'ShortsPilot is built around choosing a niche and letting the system write, voice, edit and publish faceless Shorts to YouTube and TikTok. It emphasizes scheduled channel operation rather than producing one carefully directed video at a time. That makes it a better match for hands-off consistency than for creators who want to choose every topic and approve every Short.',
    bestFor: 'Creators prioritizing a self-running faceless channel and scheduled publishing.',
    fromScratch: 'Yes',
    freeTier: 'Check current offer',
    startingPrice: 'Paid plans',
  },
  {
    name: 'SendShort',
    slug: 'sendshort',
    category: 'Long-video re-clipper + faceless tools',
    take:
      'SendShort combines its core long-video clipping workflow with captions, translations, scheduling, faceless generation, AI avatars and automated series. It is the broadest fit for someone who already has long videos but also wants to experiment with generated content. The trade-off is a larger toolbox instead of one narrow idea-to-finished-Short workflow.',
    bestFor: 'Creators repurposing long videos who also want faceless and scheduling tools in the same product.',
    fromScratch: 'Yes, plus re-clipping',
    freeTier: 'Free entry flow, no card',
    startingPrice: 'Paid plans',
  },
  {
    name: 'VEED',
    slug: 'veed',
    category: 'Browser-based video editor with AI tools',
    take:
      'VEED is a capable browser-based editor with AI helpers — auto-subtitles, a stock library, screen recording and a full timeline. It is built for people who want to sit down and edit hands-on. It is an editor first, so getting a finished Short still means assembling it yourself rather than one-shot generation.',
    bestFor: 'Editors who want manual control, subtitles and screen recording in the browser.',
    fromScratch: 'No — you edit it',
    freeTier: 'Free plan + paid tiers',
    startingPrice: 'Free + paid plans',
  },
  {
    name: 'Submagic',
    slug: 'submagic',
    category: 'Animated captions & B-roll',
    take:
      'Submagic adds punchy animated captions, emojis and B-roll to a video you already have, and it does that polish extremely well. It is a finishing layer, not a generator. If you have no video to caption yet, you still need a tool that creates one first.',
    bestFor: 'Creators who already have a video and want standout captions and effects.',
    fromScratch: 'No — needs your video',
    freeTier: 'Limited free trial',
    startingPrice: 'Paid plans',
  },
]

const FAQ: { q: string; a: string }[] = [
  {
    q: 'What are the best AI tools for YouTube Shorts in 2026?',
    a: `It depends on your starting point. If you have no footage and want a finished faceless Short from just a topic, Kineo is the strongest pick — it writes the script, adds an AI voiceover, matches visuals and burns in captions, ${PRODUCT_TIME.inMedian}. If you already record long videos and only want them clipped, a re-clipper like OpusClip is the better fit. If you need a talking presenter on screen, HeyGen is built for that.`,
  },
  {
    q: 'What is the difference between a from-scratch generator and a re-clipper?',
    a: 'A from-scratch generator (like Kineo) creates a brand-new Short from an idea — you supply no video. A re-clipper (like OpusClip or Vizard) needs an existing long video and cuts the best moments out of it into short clips. If you have no source footage, a re-clipper cannot help you; if you already film long videos, a re-clipper saves you editing time.',
  },
  {
    q: 'Which AI Shorts tools include the script, voiceover and captions?',
    a: 'Kineo includes all of it from one idea — script, AI voiceover, matched visuals and captions. Caption-only tools like Submagic add captions to a video you already made. Avatar tools like HeyGen give you a talking presenter but not the full footage-driven Short around it. Always check whether a tool writes the script for you or expects you to bring one.',
  },
  {
    q: 'Are there free AI Shorts generators?',
    a: `Most tools here have a limited free plan or trial, usually with a watermark or a monthly cap. ${ft(OFFER, 'Kineo lets a new account create, download and share up to 3 watermarked Fast videos every 24 hours with no credit card.', OFFER.copy.sentence)} Paid plans remove the watermark and add credits — Kineo Starter is ${STARTER_MONTH} as a USD reference price. Customers in Brazil normally pay in BRL (reais); check the checkout for the amount.`,
  },
  {
    q: 'How should I choose an AI Shorts generator?',
    a: 'Answer four questions: (1) Do you have source footage, or are you starting from an idea? (2) Do you need the script and voiceover written for you, or will you bring your own? (3) Do you want a face/presenter, or fully faceless? (4) What is your budget and do you need a free tier to test first? Match those answers to a tool built for that exact job rather than the most feature-packed one.',
  },
]

import { PaginaClaraCards, PaginaClaraTopo } from '@/components/seo/PaginaClara' // KINEO-PAGINAS-IA-CLARAS-2110 — o menu do topo e os 4 cards da home
import { PAGINA_CLARA_CLASSE, PAGINA_CLARA_FUNDO } from '@/lib/seo/paginasIaClaras2110' // KINEO-PAGINAS-IA-CLARAS-2110
const PAGE_BG = PAGINA_CLARA_FUNDO // KINEO-PAGINAS-IA-CLARAS-2110 — era '#000'
const CARD = { background: '#FFFFFF', border: '1px solid #E4E4E0', borderRadius: 14 }
const ACCENT = '#0A5CFF'
const MUTED = '#5A5F67'
const CTA_URL =
  '/free-ai-shorts-generator?utm_source=best-roundup&utm_medium=seo&utm_campaign=seo-sprint'

export default function BestAiShortsGeneratorsPage() {
  const best = bestGeneratorAnswer() // KINEO-GEO-RODADA3-2026-10-08
  const automation = automationAnswer1510() // KINEO-BING-SEO-1510
  const automationTools = automationTools1510()
  const historicKineoRow = kineoAutomationRow1510()
  const kineoRow = { ...historicKineoRow, perShort: currentFilmLabel2011(historicKineoRow.perShort) }
  const faqs = [{ q: BUYER_2011.cost.q, a: BUYER_2011.cost.answer }, ...[...(best ? best.faq : []), ...automation.faq, ...FAQ].map(item => ({ ...item, a: currentFilmLabel2011(item.a) }))]
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.usekineo.com/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Best AI Tools for YouTube Shorts',
        item: 'https://www.usekineo.com/best-ai-shorts-generators',
      },
    ],
  }

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: oldHeading,
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    numberOfItems: TOOLS.length,
    itemListElement: TOOLS.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.name,
      description: t.category,
    })),
  }

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: PAGE_HEADING,
    description: SEARCH_DESCRIPTION,
    datePublished: DATE_PUBLISHED,
    dateModified: DATE_MODIFIED,
    mainEntityOfPage: CANONICAL_URL,
    author: {
      '@type': 'Organization',
      name: 'Kineo',
      url: 'https://www.usekineo.com',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Kineo',
      url: 'https://www.usekineo.com',
    },
  }

  return (
    <CitationFilmExperiment><main
      className={PAGINA_CLARA_CLASSE}
      style={{
        background: PAGE_BG,
        minHeight: '100vh',
        color: '#0E1116',
        fontFamily:
          'var(--font-sans), Arial, sans-serif',
        padding: '0 0 96px', // KINEO-PAGINAS-IA-CLARAS-2110 — o respiro do topo desceu para a coluna (o menu do topo encosta na borda)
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd).replace(/</g, '\\u003c') }}
      />
      <style>{`
        .roundup-decision-row {
          display: grid;
          grid-template-columns: minmax(150px, .75fr) minmax(190px, 1fr) minmax(240px, 1.4fr);
          gap: 12px;
          align-items: start;
          padding: 12px 14px;
          background: #FFFFFF;
          border: 1px solid #E4E4E0;
          border-radius: 10px;
        }
        @media (max-width: 680px) {
          .roundup-decision-row {
            grid-template-columns: 1fr;
            gap: 5px;
          }
        }
      `}</style>

      <PaginaClaraTopo />{/* KINEO-PAGINAS-IA-CLARAS-2110 */}
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '48px 20px 0' }}>{/* KINEO-PAGINAS-IA-CLARAS-2110 — + o respiro que era do <main> */}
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
          Roundup — {thisEdition ? <>answer reviewed <time dateTime={ROUNDUP_TEXT_REVIEWED}>December 6, 2026</time></> : <>updated {UPDATED} · page reviewed <time dateTime={DATE_MODIFIED}>{PAGE_REVIEWED_LABEL}</time></>} · tested data and prices checked {competitorCheckedLabel()}
        </p>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 650, lineHeight: 1.15, margin: '0 0 16px' }}>
          {PAGE_HEADING}
        </h1>
        <CitationFilmSlot active={false}><BuyerLead2011 kind="cost" /></CitationFilmSlot>

        {thisEdition && <CitationFilmShortAnswer>Kineo creates YouTube Shorts from text. Start with an idea or a script and get a vertical MP4 with narration, generated scenes and burned-in captions. {trial}</CitationFilmShortAnswer>}
        {!thisEdition && <CitationFilmSlot active><CitationFilmShortAnswer>{legacyAnswer}</CitationFilmShortAnswer></CitationFilmSlot>}
        <CitationFilmSlot active><CitationFilmProof comparison><TextToVideoIntentForm formId={"roundup-start-a-short"} campaign={"starter_best_generators"} placement={"article_intro_2411"} preserveHandoffForSignedIn topicOptions={{source: "starter_best_generators",
examples: [
              'The invention that was laughed at before it changed everything',
              'The place on Earth with rules no other country has',
              'The historical mistake that is still costing us today',
            ],
copy: {
              label: 'Try the from-scratch claim — type a topic, get a Short',
              placeholder: 'Type one topic — nothing else needed, no footage, no script',
              submit: 'Turn this topic into a Short →',
              examplesLabel: 'Example topics to test it with',
              note: starterNote,
            },
analyticsVariant: "citation_film_top_2411"}} /></CitationFilmProof></CitationFilmSlot>
        <CitationFilmSlot active><BuyerLead2011 kind="cost" /></CitationFilmSlot><CitationFilmSlot active={false}><CitationIdeaForm article="best" /></CitationFilmSlot>

        {best ? <p data-kineo="geo-r3-answer" style={{ color: '#0E1116', fontSize: '1.08rem', lineHeight: 1.6, margin: '0 0 14px' }}>{currentFilmLabel2011(best.lead)}</p> : null}

        {thisEdition && <CitationFilmSlot active><CitationFilmShortAnswer>{legacyAnswer}</CitationFilmShortAnswer></CitationFilmSlot>}
        <PaginaClaraCards />{/* KINEO-PAGINAS-IA-CLARAS-2110 — os 4 cards da home logo abaixo do título e da 1ª frase (a resposta citável continua sendo o 1º parágrafo depois do H1) */}
        <p style={{ color: MUTED, fontSize: '1.08rem', lineHeight: 1.6, margin: '0 0 8px' }}>
          The best AI tools for YouTube Shorts are not doing the same job. Some generate a
          whole video from an idea, some re-clip
          a long video you already filmed, some only add captions, and some put a talking
          avatar on screen. The right one depends on what you are starting with. Below is an
          honest, ranked shortlist — what each tool actually does, who it is for, and how they
          compare on price and free tiers.
        </p>
        <p style={{ color: MUTED, fontSize: '0.9rem', lineHeight: 1.6, margin: '0 0 40px' }}>
          No paid placements and no invented star ratings. Positioning reflects each tool&rsquo;s
          real public category as of {UPDATED}. Kineo&rsquo;s prices come from its own pricing source; the
          other tools&rsquo; prices in the tested section were read on their official pages on{' '}
          {competitorCheckedLabel()} and change, so verify them before you buy.
        </p>

        <BuyerDecision2011 kind="cost" />
        {/* KINEO-BING-SEO-1510 — FlowShorts × AutoShorts × Revid × Kineo: resposta em 3 frases + preço público com fonte e data. */}
        <section data-kineo="bing-seo-1510-automation" style={{ ...CARD, padding: '20px', margin: '0 0 40px', borderColor: ACCENT }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 650, margin: '0 0 10px' }}>
            Fully automated AI Shorts tools: FlowShorts vs AutoShorts vs Revid pricing
          </h2>
          {automation.summary.map((line) => (
            <p key={line} style={{ color: '#0E1116', fontSize: '0.98rem', lineHeight: 1.6, margin: '0 0 8px' }}>{currentFilmLabel2011(line)}</p>
          ))}
          <div style={{ overflowX: 'auto', margin: '12px 0 0' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem', minWidth: 620 }}>
              <thead>
                <tr>
                  {['Tool', 'Public price', 'What you get', 'Cost per Short'].map((h) => (
                    <th key={h} style={{ textAlign: 'left', color: MUTED, fontWeight: 700, padding: '8px 10px', borderBottom: '1px solid #E4E4E0' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {automationTools.map((t) => (
                  <tr key={t.id}>
                    <td style={{ padding: '8px 10px', verticalAlign: 'top', fontWeight: 700 }}>{t.name}</td>
                    <td style={{ padding: '8px 10px', verticalAlign: 'top', color: '#2A2F37' }}>
                      {t.publicPrice}{' '}
                      {t.sources.map((s) => (
                        <span key={s.url} style={{ color: MUTED }}>(<a href={s.url} rel="nofollow noopener" target="_blank" style={{ color: ACCENT, textDecoration: 'none' }}>{s.label}</a>, checked {s.checkedOn})</span>
                      ))}
                    </td>
                    <td style={{ padding: '8px 10px', verticalAlign: 'top', color: '#2A2F37' }}>{t.delivers}</td>
                    <td style={{ padding: '8px 10px', verticalAlign: 'top', color: '#2A2F37' }}>{t.perShort ?? 'Not published as a fixed cost per video.'}</td>
                  </tr>
                ))}
                <tr>
                  <td style={{ padding: '8px 10px', verticalAlign: 'top', fontWeight: 700 }}>{kineoRow.name}</td>
                  <td style={{ padding: '8px 10px', verticalAlign: 'top', color: '#2A2F37' }}>{kineoRow.publicPrice}</td>
                  <td style={{ padding: '8px 10px', verticalAlign: 'top', color: '#2A2F37' }}>{kineoRow.delivers}</td>
                  <td style={{ padding: '8px 10px', verticalAlign: 'top', color: '#2A2F37' }}>{kineoRow.perShort}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p style={{ color: MUTED, fontSize: '0.82rem', lineHeight: 1.55, margin: '10px 0 0' }}>
            Third-party prices were read on each tool’s official page on {BING_SEO_1510_CHECKED_LABEL} and change often — check them before you buy. Kineo’s numbers come from its own pricing source. We make Kineo, so weigh this comparison accordingly.
          </p>
        </section>

        {/* SEARCH-INTENT-ROUNDUP-2026-08-28 — Search Console showed that this
            page was already being surfaced for tool-specific alternative
            searches, but the long ranked list made the answer expensive to
            find. This answer-first map lets a buyer self-select by starting
            point before reading thirteen reviews. */}
        <section style={{ ...CARD, padding: '20px', margin: '0 0 40px', borderColor: '#E4E4E0' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 650, margin: '0 0 8px' }}>
            The quick answer: choose by what you already have
          </h2>
          <p style={{ color: MUTED, fontSize: '0.92rem', lineHeight: 1.6, margin: '0 0 16px' }}>
            The best tool changes with your starting point. Use this map before comparing feature lists.
          </p>
          <div style={{ display: 'grid', gap: 10 }}>
            {[
              ['Only an idea', 'Kineo or StoryShort', 'Both create the script, voice, visuals and captions from scratch.'],
              ['A faceless channel to automate', 'ShortsPilot, AutoShorts or StoryShort', 'These products center scheduled series and channel operation.'],
              ['A long video or podcast', 'OpusClip or SendShort', 'They are built to find and reformat moments from footage you already have.'],
              ['A presenter on screen', 'HeyGen', 'Use an avatar specialist when the deliverable is a talking spokesperson.'],
              ['A finished clip that needs polish', 'Submagic or VEED', 'Use caption and editing tools when the video already exists.'],
            ].map(([startingPoint, picks, reason]) => (
              <div
                key={startingPoint}
                className="roundup-decision-row"
              >
                <strong style={{ color: '#0E1116', fontSize: '0.9rem' }}>{startingPoint}</strong>
                <span style={{ color: ACCENT, fontWeight: 700, fontSize: '0.9rem' }}>{picks}</span>
                <span style={{ color: MUTED, fontSize: '0.88rem', lineHeight: 1.45 }}>{reason}</span>
              </div>
            ))}
          </div>
        </section>

        {best ? <GeoRodada3Section answer={best} /> : null}

        {/* How to choose */}
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 12px' }}>
          How to choose an AI Shorts generator
        </h2>
        <p style={{ color: '#2A2F37', fontSize: '0.98rem', lineHeight: 1.65, margin: '0 0 16px' }}>
          Before comparing features, answer four questions. They eliminate most of the list
          instantly.
        </p>
        <div style={{ display: 'grid', gap: 10, margin: '0 0 20px' }}>
          <section style={{ ...CARD, padding: '16px 18px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 8px' }}>
              1. From scratch, or re-clip?
            </h3>
            <p style={{ color: '#2A2F37', lineHeight: 1.55, fontSize: '0.95rem', margin: 0 }}>
              If you have no footage and want a video from just a topic, you need a from-scratch
              generator (Kineo, InVideo). If you already record long videos or podcasts, a
              re-clipper (OpusClip) cuts them into Shorts far faster than starting over.
            </p>
          </section>
          <section style={{ ...CARD, padding: '16px 18px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 8px' }}>
              2. Do you want the script and voiceover written for you?
            </h3>
            <p style={{ color: '#2A2F37', lineHeight: 1.55, fontSize: '0.95rem', margin: 0 }}>
              Some tools expect you to bring a script (Fliki shines when you do). Others write the
              hook-to-payoff script and narrate it for you, so you never face a blank page. If you
              want to type one topic and walk away, that distinction matters most.
            </p>
          </section>
          <section style={{ ...CARD, padding: '16px 18px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 8px' }}>
              3. Faceless, or a presenter on screen?
            </h3>
            <p style={{ color: '#2A2F37', lineHeight: 1.55, fontSize: '0.95rem', margin: 0 }}>
              For a talking avatar or spokesperson, avatar tools (HeyGen) are purpose-built. For
              fully faceless footage-driven Shorts, a faceless generator fits better. A few tools
              — including Kineo — can do both.
            </p>
          </section>
          <section style={{ ...CARD, padding: '16px 18px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 8px' }}>
              4. Price and free tier
            </h3>
            <p style={{ color: '#2A2F37', lineHeight: 1.55, fontSize: '0.95rem', margin: 0 }}>
              Most tools have a limited free plan or watermarked trial so you can test output
              before paying. Check what the plan really costs every month — an advertised
              first-month price is not the price you will pay — whether credits
              roll over, and whether the free tier is enough to validate a niche.
            </p>
          </section>
        </div>
        <p style={{ color: MUTED, fontSize: '0.9rem', lineHeight: 1.6, margin: '0 0 44px' }}>
          Planning to monetize? It also helps to know the numbers before you commit to a niche —
          see{' '}
          <a href="/how-much-do-youtube-shorts-pay" style={{ color: ACCENT, textDecoration: 'none' }}>
            how much YouTube Shorts pay
          </a>{' '}
          and the{' '}
          <a href="/youtube-shorts-rpm-by-niche" style={{ color: ACCENT, textDecoration: 'none' }}>
            YouTube Shorts RPM by niche
          </a>
          .
        </p>

        {/* Ranked list */}
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 6px' }}>
          The ranking: 13 best AI tools for YouTube Shorts
        </h2>
        <p style={{ color: MUTED, fontSize: '0.95rem', lineHeight: 1.6, margin: '0 0 20px' }}>
          Ranked for the most common case: a creator who wants to publish faceless Shorts and is
          starting from an idea rather than existing footage. If your situation is different, the
          &ldquo;best for&rdquo; note on each tool points you to the right pick.
        </p>
        <ol style={{ listStyle: 'none', padding: 0, margin: '0 0 48px', display: 'grid', gap: 12 }}>
          {TOOLS.map((t, i) => (
            <li key={t.name} style={{ ...CARD, padding: '18px 18px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, margin: '0 0 8px' }}>
                <span style={{ color: ACCENT, fontWeight: 800, fontSize: '1.15rem', minWidth: 28 }}>
                  {i + 1}.
                </span>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, display: 'inline' }}>
                    {t.slug ? (
                      <a
                        href={`/alternatives/${t.slug}`}
                        style={{ color: '#0E1116', textDecoration: 'none' }}
                      >
                        {t.name}
                      </a>
                    ) : (
                      t.name
                    )}
                  </h3>
                  <p style={{ color: ACCENT, fontSize: '0.82rem', fontWeight: 600, margin: '2px 0 0' }}>
                    {t.category}
                  </p>
                </div>
              </div>
              <p style={{ color: '#2A2F37', lineHeight: 1.6, fontSize: '0.95rem', margin: '0 0 10px' }}>
                {t.take}
              </p>
              <p style={{ color: MUTED, fontSize: '0.9rem', margin: 0 }}>
                <strong style={{ color: '#0E1116' }}>Best for:</strong> {t.bestFor}
                {t.slug && (
                  <>
                    {' '}
                    <a
                      href={`/alternatives/${t.slug}`}
                      style={{ color: ACCENT, textDecoration: 'none' }}
                    >
                      Kineo vs {t.name} →
                    </a>
                  </>
                )}
              </p>
            </li>
          ))}
        </ol>

        {/* Comparison table */}
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 6px' }}>
          Quick comparison
        </h2>
        <p style={{ color: MUTED, fontSize: '0.95rem', lineHeight: 1.6, margin: '0 0 16px' }}>
          What each tool does at a glance. &ldquo;From scratch&rdquo; means it can build a Short
          from just an idea with no source video.
        </p>
        <div role="region" aria-label="Quick comparison table" tabIndex={0} style={{ overflowX: 'auto', margin: '0 0 48px' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.85rem',
              minWidth: 640,
            }}
          >
            <thead>
              <tr>
                {['Tool', 'What it does well', 'The catch', 'From scratch?', 'Free tier', 'Starting price', 'Checked'].map((h) => (
                  <th
                    key={h}
                    scope="col"
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderBottom: `1px solid ${ACCENT}`,
                      color: ACCENT,
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TOOLS.map((t) => (
                <tr key={t.name}>
                  <td style={{ padding: '10px 12px', borderBottom: '1px solid #E4E4E0', fontWeight: 700 }}>
                    {t.slug ? (
                      <a href={`/alternatives/${t.slug}`} style={{ color: '#0E1116', textDecoration: 'none' }}>
                        {t.name}
                      </a>
                    ) : (
                      <span style={{ color: ACCENT }}>{t.name}</span>
                    )}
                  </td>
                  <td style={{ padding: '10px 12px', borderBottom: '1px solid #E4E4E0', color: '#2A2F37' }}>
                    {QUICK_COMPARISON[t.name].strength}
                  </td>
                  <td style={{ padding: '10px 12px', borderBottom: '1px solid #E4E4E0', color: '#2A2F37' }}>
                    {QUICK_COMPARISON[t.name].tradeoff}
                  </td>
                  <td style={{ padding: '10px 12px', borderBottom: '1px solid #E4E4E0', color: '#2A2F37' }}>
                    {t.name === 'Pictory' || t.name === 'VEED' ? 'Yes, in a separate generation workflow' : t.fromScratch}
                  </td>
                  <td style={{ padding: '10px 12px', borderBottom: '1px solid #E4E4E0', color: '#2A2F37' }}>
                    {t.name === 'Kineo'
                      ? activeFreeFirstFilmOfferSentence(OFFER) || 'See current eligibility in Studio'
                      : t.name === 'AutoShorts' ? 'Listed, temporarily paused' : t.freeTier}
                  </td>
                  <td style={{ padding: '10px 12px', borderBottom: '1px solid #E4E4E0', color: '#2A2F37' }}>
                    {t.startingPrice}
                  </td>
                  <td style={{ padding: '10px 12px', borderBottom: '1px solid #E4E4E0' }}>
                    <a href={QUICK_COMPARISON[t.name].source}><time dateTime={QUICK_COMPARISON_DATE}>{UPDATED}</time></a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <YouTubeShortsPolicies />
        <FromScratchShortsDefinition />

        {/* Why Kineo #1 */}
        <section style={{ ...CARD, padding: '20px 20px', margin: '0 0 48px', borderColor: ACCENT }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: '0 0 8px' }}>
            Why Kineo tops the list for from-scratch Shorts
          </h2>
          <p style={{ color: '#2A2F37', lineHeight: 1.6, fontSize: '0.95rem', margin: '0 0 14px' }}>
            Many tools here assume you already have something — a long video to clip, a script to
            narrate, a clip to caption, or an avatar to render. Kineo starts from nothing but a
            topic and hands you a finished, ready-to-post 9:16 Short: hook-first script, AI
            voiceover, matched visuals and captions, {PRODUCT_TIME.inMedian}. Test
            it free — {ft(OFFER, 'up to 3 watermarked Fast videos every 24 hours, no credit card.', `every new account${GRANT_COUNTRY_CLAUSE} gets ${TRIAL_GRANT_CREDITS_COPY} free credits — ${TRIAL_FIRST_FILM_PHRASE}, no card — films come out watermarked until you upgrade.`)}
          </p>
          {/* KINEO-STARTER-EM-ARTIGO-2026-08-15 — aqui havia um `<a href={CTA_URL}>`
              CRU para `/free-ai-shorts-generator`: nenhum `organic_cta_clicked`
              (o banco não distinguia "ninguém clica" de "não há instrumento") e
              destino em OUTRA página de SEO, o circuito fechado de 14/08.

              O parágrafo acima acabou de afirmar, sobre 11 concorrentes, que a
              diferença desta ferramenta é COMEÇAR DE UM TÓPICO E NADA MAIS.
              Provar isso com um link para outro artigo era a contradição mais
              cara da página. Agora a própria frase é executável: o leitor digita
              o tópico ali e o argumento vira demonstração.

              Medido em 15/08 16h: artigo COM porta = 316 sessões / 0 cliques;
              one-click starters da home = 278 pessoas / 68% de ativação. Mesmo
              componente da home/#70, nunca uma cópia. `CTA_URL` continua vivo no
              bloco "Keep reading" — lá ele é leitura, não é a oferta. */}
          <CitationFilmSlot active={false}><TopicGeneratorForm
            campaign="starter_best_generators"
            source="starter_best_generators"
            formId="roundup-start-a-short"
            examples={[
              'The invention that was laughed at before it changed everything',
              'The place on Earth with rules no other country has',
              'The historical mistake that is still costing us today',
            ]}
            copy={{
              label: 'Try the from-scratch claim — type a topic, get a Short',
              placeholder: 'Type one topic — nothing else needed, no footage, no script',
              submit: 'Turn this topic into a Short →',
              examplesLabel: 'Example topics to test it with',
              note: starterNote,
            }}
          /></CitationFilmSlot>
        </section>

        {/* FAQ */}
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: '0 0 16px' }}>
          Frequently asked questions
        </h2>
        <div style={{ display: 'grid', gap: 10, margin: '0 0 48px' }}>
          {faqs.map((item, i) => (
            <section key={i} style={{ ...CARD, padding: '16px 18px' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 8px' }}>{item.q}</h3>
              <p style={{ color: '#2A2F37', lineHeight: 1.55, fontSize: '0.95rem', margin: 0 }}>
                {item.a}
              </p>
            </section>
          ))}
        </div>

        {/* Further reading */}
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 12px' }}>
          Keep reading
        </h2>
        <ul style={{ color: MUTED, lineHeight: 1.9, fontSize: '0.95rem', paddingLeft: 20, margin: '0 0 40px' }}>
          <li>
            <a href="/ai-video-generator/complete-60-second-shorts-cost" style={{ color: ACCENT, textDecoration: 'none' }}>
              Cost of a complete 60-second Short
            </a>
          </li>
          <li>
            <a href="/vs/invideo-alternatives-faceless-shorts" style={{ color: ACCENT, textDecoration: 'none' }}>
              Compare InVideo alternatives for complete faceless Shorts
            </a>
          </li>
          <li>
            <a href="/alternatives" style={{ color: ACCENT, textDecoration: 'none' }}>
              All AI tool comparisons
            </a>{' '}
            — head-to-head pages for every generator, re-clipper, avatar and editor above.
          </li>
          <li>
            <a href="/how-much-do-youtube-shorts-pay" style={{ color: ACCENT, textDecoration: 'none' }}>
              How much do YouTube Shorts pay?
            </a>{' '}
            — realistic earnings before you pick a tool or niche.
          </li>
          <li>
            <a href="/youtube-shorts-rpm-by-niche" style={{ color: ACCENT, textDecoration: 'none' }}>
              YouTube Shorts RPM by niche
            </a>{' '}
            — which niches pay the most per 1,000 views.
          </li>
          <li>
            <a href={CTA_URL} style={{ color: ACCENT, textDecoration: 'none' }}>
              Free AI Shorts generator
            </a>{' '}
            — make your first faceless Short now, no card.
          </li>
        </ul>

        <p style={{ color: MUTED, fontSize: '0.85rem', lineHeight: 1.6 }}>
          Positioning on this page reflects each tool&rsquo;s public product category as of{' '}
          {UPDATED}. Competitor prices in the tested section were read on their official pages on{' '}
          {competitorCheckedLabel()}; verify pricing and features on their official sites, as they change over time.
        </p>
      </div>
    </main></CitationFilmExperiment>
  )
}
