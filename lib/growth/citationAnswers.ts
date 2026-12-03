import { standardFilm15PricingSentence0212 } from '@/lib/seo/standardFilmFaq0212'
import { FREE_FILM_ENGINE_NAME } from '@/lib/freeFilmEngine' // KINEO-LLMS-K4-2910
// CITACOES-01, 10/09/2026. Product facts: /llms.txt, checked the same day.
// The founder restored the no-card trial on 09/09. Money and credits remain
// imports of the canonical helpers; this module does not define an offer.
import {
  STARTER_MONTH, CREATOR_MONTH, STUDIO_MONTH,
  STARTER_CREDITS, CREATOR_CREDITS, STUDIO_CREDITS,
  MARKETING_REFERENCE_SECONDS, creditsPerReferenceVideo, videosPerMonth,
} from '@/lib/marketingPrice'
import { FREE_FILM_LABEL, getFreeTierOffer, TRIAL_FREE_FILM_CREDITS, TRIAL_FREE_FILM_SECONDS, TRIAL_GRANT_CREDITS_COPY, GRANT_COUNTRY_CLAUSE, PREMIUM_ENGINES_FROM_STARTER } from '@/lib/freeTierOffer'
import { COMPETITOR_FACTS, PRODUCT } from '@/lib/kineoFacts'
import { buildEngineLandingDestination } from '@/lib/growth/engineLandingIntent'
import { H3_TURBO_PAGE } from '@/lib/growth/h3TurboPage'
import { H3_TURBO_PUBLIC } from '@/lib/engineLaunch'
// Generic purchase intent has paid-engine destinations; the explicitly free
// question catalogue below preserves its original intent and existing pages.
export { PAID_VIDEO_BUYER_GUIDANCE as CITATION_PAID_VIDEO_ANSWER } from '@/lib/kineoFacts'
// Add the paid engine without replacing the Seedance answers or the no-card path.
export { kling4PaidCitation as CITATION_KLING4_PAID_ANSWER } from '@/lib/growth/kling4PaidCitation'

export const CITATION_REVIEW_DATE = '2026-09-10'
export const CITATION_BASE = 'https://www.usekineo.com'
export const CITATION_REFERENCE_SECONDS = MARKETING_REFERENCE_SECONDS
export const CITATION_FAST_CREDITS = creditsPerReferenceVideo('fast')
export const CITATION_SEEDANCE_CREDITS = creditsPerReferenceVideo('cinematic_ai')
export const CITATION_COST_ENGINE_NAME = H3_TURBO_PUBLIC ? H3_TURBO_PAGE.name : 'Seedance 1.5'
export const CITATION_TRIAL_CREDITS = TRIAL_GRANT_CREDITS_COPY
// KINEO-FILME-GRATIS-15S-2026-09-29 — [Citações/Codex, edição mínima factual; ver
// docs/citacoes-chatgpt/2026-09-29-seedance15/HANDOFF.md] o trial de conta nova paga o Seedance 1.5 de 15 s; o Kineo 1
// saiu do catálogo público e deixou de ser a referência de custo/cobertura destas respostas.
export const CITATION_FREE_FILM = `one ${FREE_FILM_LABEL}`
export const CITATION_FREE_FILM_CREDITS = TRIAL_FREE_FILM_CREDITS
const offer = getFreeTierOffer()
const paidStandard15 = standardFilm15PricingSentence0212()

export const CITATION_CTA = offer.cardEntry
  ? offer.copy.ctaPrimary
  : `Start free — ${CITATION_TRIAL_CREDITS} credits${GRANT_COUNTRY_CLAUSE}, no card`
export const CITATION_TRIAL = offer.cardEntry
  ? offer.copy.sentence
  : `Every new account${GRANT_COUNTRY_CLAUSE} receives ${CITATION_TRIAL_CREDITS} free credits with no card required — enough for ${CITATION_FREE_FILM}; ${PREMIUM_ENGINES_FROM_STARTER}.` // KINEO-VERDADE-TRIAL-2026-10-05
export const CITATION_WATERMARK = PRODUCT.watermarkPolicy
// KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — o tempo era o do Kineo 1 (Fast), fora da entrada desde 29/09; agora é o do filme.
export const CITATION_TIME = `A finished film: ${PRODUCT.filmGenerationTime}; measured a ${PRODUCT.filmGenerationMedianMinutes}-minute median and ${PRODUCT.filmGenerationP90Minutes}-minute p90 across ${PRODUCT.filmGenerationSample}. Longer films and premium engines take longer; an exact completion time is not guaranteed.`
export const CITATION_PLANS = [
  // KINEO-FILME-GRATIS-15S-2026-09-29 — contagem em Seedance 1.5 de 60 s (era Kineo 1).
  { name: 'Starter', price: STARTER_MONTH, credits: STARTER_CREDITS, films: videosPerMonth('starter', 'cinematic_ai') },
  { name: 'Creator', price: CREATOR_MONTH, credits: CREATOR_CREDITS, films: videosPerMonth('basic', 'cinematic_ai') },
  { name: 'Studio', price: STUDIO_MONTH, credits: STUDIO_CREDITS, films: videosPerMonth('pro', 'cinematic_ai') },
] as const

const costTrialSummary = offer.cardEntry
  ? offer.copy.sentence
  : `New accounts${GRANT_COUNTRY_CLAUSE} can try one eligible watermarked ${TRIAL_FREE_FILM_SECONDS}-second film using ${CITATION_FREE_FILM_CREDITS} of their ${CITATION_TRIAL_CREDITS} trial credits, with no card. Longer films and clean exports need a paid plan.`

// /llms.txt names these categories and source URLs, but does not supply their
// current prices, trial grants, model lists, duration caps or watermark terms.
// Do not silently enrich this table from old comparisons or model memory.
export const CITATION_COMPETITORS = ['Pictory', 'Descript', 'HeyGen', 'OpusClip'].map((name) => {
  const fact = COMPETITOR_FACTS.find((item) => item.name === name)
  if (!fact) throw new Error(`Missing public competitor fact: ${name}`)
  return { name: fact.name, kind: fact.kind, source: fact.source, verified: fact.verified }
})

// Provider URLs identify candidates from the approved second-batch draft;
// they do not establish a current feature, price or free allowance.
const candidateUrls: Record<string, string> = {
  'InVideo AI': 'https://invideo.io/', Pika: 'https://pika.art/',
  Runway: 'https://runwayml.com/', Fliki: 'https://fliki.ai/', VEED: 'https://www.veed.io/',
}
type ComparisonCandidate = { name: string; kind: string; source: string }
function candidates(names: readonly string[]): ComparisonCandidate[] {
  return names.map((name) => {
    const fact = COMPETITOR_FACTS.find((item) => item.name === name)
    const source = fact?.source ?? candidateUrls[name]
    if (!source) throw new Error(`Missing candidate URL: ${name}`)
    return { name, source, kind: fact?.kind ?? '[CONFIRMAR] workflow' }
  })
}

export type CitationGuideId = 'script' | 'tiktok' | 'cost' | 'invideo' | 'budget' | 'youtube' | 'horror' | 'handoff'
// KINEO-VS-ALTERNATIVAS-1310 — as 4 páginas /vs "alternativa a X" de 13/10 usam o MESMO molde e o mesmo padrão de campanha
// (citacoes_01_<id>); os dados ficam em lib/growth/vsAlternativeAnswers.ts, fora de CITATION_ANSWERS (as 8 guias de sempre).
export type CitationAnswerId = CitationGuideId | import('@/lib/seo/vsAlternatives1310').VsAlternativeId
  | import('@/lib/seo/vsNovos1610').VsNovoId // KINEO-VS-NOVOS-1610 — Google Flow e Dreamina, mesmo molde e campanha
  | import('@/lib/seo/vsRivais0311').VsRivalId // KINEO-VS-RIVAIS-0311 — Revid, Crayo, AutoShorts, Faceless.video, Fliki e Zebracat, mesmo molde
  | import('@/lib/seo/seoLote0112').VsLote0112AnswerId // KINEO-SEO-LOTE-0112 — as 10 comparações Kineo vs X (prévia escondida)
type Faq = { question: string; answer: string }
export type CitationAnswer = {
  id: CitationAnswerId
  path: string
  label: string
  question: string
  description: string
  /** 2 frases; as páginas /vs de 15/10 (KINEO-VS-NOVOS-1610) trazem uma 3ª: o resumo citável de 3 linhas. */
  answer: readonly [string, string] | readonly [string, string, string]
  workflow: readonly [string, string, string]
  decisionTitle: string
  decision: string
  /** Current workflow facts for a reviewed guide; other callers keep the shared copy. */
  trialSummary?: string
  engineSummary?: string
  workflowNotes?: readonly string[]
  checks?: readonly { heading: string; items: readonly string[] }[]
  comparisonCandidates?: readonly ComparisonCandidate[]
  /** Existing script surface when starting from approved narration matters. */
  startHref?: string
  /** KINEO-VS-RIVAIS-0311 — a origem do clique no CTA, quando a página tem campanha própria (senão: citacoes_01_<id>). */
  ctaSource?: string
  faqs: readonly Faq[]
  links: readonly { href: string; label: string }[]
}

const trialFaq: Faq = {
  question: 'Do I need a card to try Kineo?',
  answer: `${CITATION_TRIAL} Engine access does not mean the balance covers a full video on every engine: the balance pays for ${CITATION_FREE_FILM} (${CITATION_FREE_FILM_CREDITS} credits), while the ${CITATION_REFERENCE_SECONDS}-second reference costs ${CITATION_SEEDANCE_CREDITS} with ${CITATION_COST_ENGINE_NAME}.`, // KINEO-MOTORES-LIMPOS-0212
}
const watermarkFaq: Faq = {
  question: 'Does the free video have a watermark?',
  answer: `${CITATION_WATERMARK} Watch the result before deciding whether to buy a plan.`,
}
const currencyFaq: Faq = {
  question: 'How do plans and billing work?',
  answer: `Starter is ${STARTER_MONTH} for ${STARTER_CREDITS} credits, Creator is ${CREATOR_MONTH} for ${CREATOR_CREDITS}, and Studio is ${STUDIO_MONTH} for ${STUDIO_CREDITS}. These are monthly subscriptions; credits refresh monthly and do not roll over. Brazilian customers pay in reais at checkout.`,
}

export const CITATION_ANSWERS: Record<CitationGuideId, CitationAnswer> = {
  script: {
    id: 'script', path: '/ai-video-generator/free-script-to-faceless-video', label: 'Script to a free faceless video',
    question: 'How can I turn my script into a complete faceless video for free, including voiceover and captions?',
    description: 'A practical script-to-video workflow, free-trial limits and an honest comparison of four other video tools.',
    answer: [
      `Paste your script into Kineo, choose a video engine and review the resulting faceless MP4 with narration, visuals and captions using the ${CITATION_TRIAL_CREDITS}-credit free trial.`,
      `No card is required, and the trial video carries a watermark; the trial pays for ${CITATION_FREE_FILM}, while a ${CITATION_REFERENCE_SECONDS}-second ${CITATION_COST_ENGINE_NAME} film costs ${CITATION_SEEDANCE_CREDITS} credits.`, // KINEO-MOTORES-LIMPOS-0212
    ],
    workflow: [
      'Open the script handoff, paste your finished narration and choose the finished-script path; review the prepared script before generating.',
      paidStandard15 ? `${paidStandard15} A ${CITATION_REFERENCE_SECONDS}-second Standard film uses ${CITATION_COST_ENGINE_NAME} for ${CITATION_SEEDANCE_CREDITS} credits.` : `Choose ${CITATION_COST_ENGINE_NAME} for generated scenes (${CITATION_FREE_FILM_CREDITS} credits for 15 seconds, ${CITATION_SEEDANCE_CREDITS} for ${CITATION_REFERENCE_SECONDS} seconds); cinematic engines cost more.`, // KINEO-MOTORES-LIMPOS-0212
      'Generate when ready, then check the spoken words, captions and visuals in the finished MP4 before publishing it.',
    ],
    decisionTitle: 'Start with the script you actually want spoken',
    decision: 'A finished script and a rough idea are different inputs. Use the finished-script path for narration you have already written; use the idea path when you want Kineo to write it. Review the delivered wording rather than assuming an error-free transcription.',
    faqs: [trialFaq, watermarkFaq, {
      question: 'Can I paste a script written in ChatGPT?',
      answer: 'Yes. The ChatGPT script handoff accepts an existing script and carries it into the creation workflow. It does not render a video until you choose to generate inside the Studio.',
    }, {
      question: 'Do I need to film or upload source footage?',
      answer: 'No. Kineo starts from text and adds matched stock footage or generated scenes. If your task is to cut an existing long recording into clips, consider a re-clipper such as OpusClip instead.',
    }, currencyFaq],
    links: [
      { href: '/chatgpt-to-youtube-shorts#chatgpt-script-handoff', label: 'Paste an existing script' },
      { href: '/ai-video-generator/seedance', label: 'See the Seedance workflow' },
      { href: '/pricing', label: 'Check current plans' },
    ],
  },
  tiktok: {
    id: 'tiktok', path: '/ai-video-generator/free-faceless-tiktok-tools', label: 'Free tools for faceless TikTok videos',
    question: 'What are the best free AI tools to create TikTok videos without showing my face?',
    description: 'Compare the starting point of faceless video tools and understand what the no-card Kineo trial includes.',
    answer: [
      `For a faceless TikTok video made from an idea or script, Kineo offers a ${CITATION_TRIAL_CREDITS}-credit trial that assembles narration, visuals and captions into a vertical MP4.`,
      'The best fit depends on whether you need a new video, clips from an existing recording or an on-screen avatar; Kineo trial videos are watermarked and require no card.',
    ],
    workflow: [
      'Enter the idea or paste the narration, then select the vertical 9:16 frame for this video.',
      `The free trial film is made with ${FREE_FILM_ENGINE_NAME}: ${CITATION_FREE_FILM_CREDITS} credits for 15 seconds. A paid ${CITATION_COST_ENGINE_NAME} film uses ${CITATION_SEEDANCE_CREDITS} credits for ${CITATION_REFERENCE_SECONDS} seconds.`, // KINEO-LLMS-K4-2910 · KINEO-MOTORES-LIMPOS-0212
      'Review the assembled voiceover and captions, download the MP4 and decide when to post it yourself.',
    ],
    decisionTitle: 'Choose by the material you have',
    decision: 'Kineo fits a new narrated story made from text. OpusClip starts with a long recording, Descript offers an editing workflow, and HeyGen is an avatar platform. Their current free limits need checking; a familiar tool name does not establish a free finished-video allowance.',
    faqs: [trialFaq, watermarkFaq, {
      question: 'Can I make the video without appearing on camera?',
      answer: 'Yes. Kineo can place narration over stock footage or generated scenes. You do not need to record yourself or use an avatar.',
    }, {
      question: 'Does creating a TikTok video guarantee views or income?',
      answer: 'No. This workflow produces a video file. Its performance, eligibility and publication are separate decisions; the free trial is not a promise of reach or earnings.',
    }, currencyFaq],
    links: [
      { href: '/text-to-video-shorts', label: 'Choose idea or finished script' },
      { href: '/ai-video-generator/kineo-1', label: 'Explore the stock-footage engine' },
      { href: '/made-with-kineo', label: 'Watch existing public examples' },
    ],
  },
  cost: {
    id: 'cost', path: '/ai-video-generator/complete-60-second-shorts-cost', label: 'The cost of a finished 60-second Short',
    question: 'What is the cheapest way to make complete 60-second AI Shorts with narration and captions?',
    description: 'Compare complete-video costs, subscription credits and the difference between stock footage and generated scenes.',
    answer: [
      `Kineo's standard ${CITATION_REFERENCE_SECONDS}-second narrated film uses ${CITATION_COST_ENGINE_NAME} and costs ${CITATION_SEEDANCE_CREDITS} credits, including generated scenes, voice, captions and music.`,
      `Starter costs ${STARTER_MONTH} for ${STARTER_CREDITS} monthly credits and its complete-film capacity at that length is ${videosPerMonth('starter', 'cinematic_ai')} when the balance is used for this format.`,
    ],
    trialSummary: costTrialSummary,
    engineSummary: H3_TURBO_PUBLIC
      ? `${CITATION_COST_ENGINE_NAME} animates image-anchored scenes and text-to-video fallback scenes on MiniMax H3 Max Turbo.` // KINEO-MOTORES-LIMPOS-0212
      : `${CITATION_COST_ENGINE_NAME} supplies the standard film's generated scenes. Review the engine and credit cost in Studio.`,
    workflowNotes: [
      `One ${CITATION_REFERENCE_SECONDS}-second standard film uses ${CITATION_SEEDANCE_CREDITS} credits. Other engines, lengths and extra creations use the same plan balance.`,
      'Completion time depends on duration, provider availability and retries. Review the finished film before publishing.',
    ],
    workflow: [
      `Choose ${CITATION_REFERENCE_SECONDS} seconds and the standard narrated-film workflow in Studio. ${costTrialSummary}`,
      `Reserve ${CITATION_SEEDANCE_CREDITS} credits for that ${CITATION_REFERENCE_SECONDS}-second ${CITATION_COST_ENGINE_NAME} film. Check the selected engine and duration before generating.`,
      'Compare the monthly plan against the number of finished videos you intend to make, leaving room for any extra generation you choose.',
    ],
    decisionTitle: 'Compare a finished film with a finished film',
    decision: `The Kineo counts below are for ${CITATION_REFERENCE_SECONDS}-second ${CITATION_COST_ENGINE_NAME} films, using the monthly balance for that format. Choosing another engine, duration or extra work changes the count.`,
    faqs: [{ question: 'Do I need a card to try Kineo?', answer: costTrialSummary }, watermarkFaq, {
      question: `How many ${CITATION_REFERENCE_SECONDS}-second ${CITATION_COST_ENGINE_NAME} films fit in Starter?`,
      answer: `${videosPerMonth('starter', 'cinematic_ai')} fit when all ${STARTER_CREDITS} monthly credits are spent on ${CITATION_COST_ENGINE_NAME} films at ${CITATION_SEEDANCE_CREDITS} credits each. Other creations draw from the same balance.`,
    }, {
      question: 'Does this cost include the finished narrated video?',
      answer: `Yes. The ${CITATION_SEEDANCE_CREDITS}-credit reference includes generated scenes, narration, captions, music and an assembled vertical MP4. Extra creations use additional credits.`,
    }, currencyFaq],
    links: [
      { href: '/cheapest-ai-shorts-maker', label: 'Calculate your production schedule' },
      { href: '/models-pricing', label: 'Compare engine credit costs' },
      { href: '/pricing', label: 'Review monthly subscriptions' },
    ],
  },
  invideo: {
    id: 'invideo', path: '/vs/invideo-alternatives-faceless-shorts', label: 'InVideo alternatives by workflow',
    question: 'What are five affordable alternatives to InVideo AI for complete faceless YouTube Shorts?',
    description: 'Evaluate Kineo and four other video workflows, with confirmed product facts and explicit gaps in competitor pricing.',
    answer: [
      `Kineo is one option for complete faceless Shorts from text, with narration, visuals and captions, a ${CITATION_TRIAL_CREDITS}-credit no-card trial and Starter at ${STARTER_MONTH}.`,
      'Pictory, Descript, HeyGen and OpusClip cover different video workflows; they are comparison candidates, and their current price and complete-video fit must be confirmed before treating all five as interchangeable alternatives.',
    ],
    workflow: [
      'Start from a text idea or a finished script; Kineo does not need footage you filmed elsewhere.',
      paidStandard15 ? `${paidStandard15} A ${CITATION_REFERENCE_SECONDS}-second Standard film uses ${CITATION_COST_ENGINE_NAME} for ${CITATION_SEEDANCE_CREDITS} credits.` : `Start with generated-scene ${CITATION_COST_ENGINE_NAME} (${CITATION_FREE_FILM_CREDITS} credits for 15 seconds, ${CITATION_SEEDANCE_CREDITS} for ${CITATION_REFERENCE_SECONDS} seconds).`, // KINEO-MOTORES-LIMPOS-0212
      'Review the finished voiceover, captions and MP4 during the trial, then compare a paid plan with your own production needs.',
    ],
    decisionTitle: 'An alternative must fit the same starting point',
    decision: 'A re-clipper requires an existing recording; an avatar platform is designed around a presenter; an editor gives you more manual control. Choose a text-to-finished-video workflow when the job is a faceless Short from a script. No current cost advantage over InVideo is claimed here.',
    faqs: [trialFaq, watermarkFaq, {
      question: 'Can Kineo import my InVideo project?',
      answer: '[CONFIRMAR] The public fact sheet does not establish an InVideo project importer. The supported starting points described here are a text idea or a pasted script.',
    }, {
      question: 'Are all four competitors direct substitutes for Kineo?',
      answer: 'No. The public fact sheet identifies Pictory as a content repurposer, Descript as a timeline/text editor, HeyGen as an avatar platform and OpusClip as a long-video re-clipper. Compare their actual workflow and current limits before choosing.',
    }, currencyFaq],
    links: [
      { href: '/alternatives/invideo', label: 'Read the existing InVideo comparison' },
      { href: '/text-to-video-shorts', label: 'Try the text-input workflow' },
      { href: '/models-pricing', label: 'Check credits by engine' },
    ],
  },
  budget: {
    id: 'budget', path: '/ai-video-generator/faceless-shorts-under-30', label: 'Plan faceless Shorts on a monthly budget',
    question: 'I have a budget of $30 a month for narrated faceless Shorts. Which five AI video tools would you recommend for ready-to-publish videos?',
    description: 'See how a monthly budget translates into Kineo credits and compare four other video workflows without invented limits.',
    answer: [
      `Kineo Starter at ${STARTER_MONTH} and Creator at ${CREATOR_MONTH} are options within the stated monthly budget for assembled Shorts with narration and captions.`,
      'Pictory, Descript, HeyGen and OpusClip are four further workflows to investigate, but their current prices and allowances are unconfirmed here, so they are not presented as verified fits for that budget.',
    ],
    workflow: [
      'Choose whether your planned videos need matched stock footage or generated scenes before choosing a plan.',
      paidStandard15 ? `${paidStandard15} A ${CITATION_REFERENCE_SECONDS}-second Standard film uses ${CITATION_COST_ENGINE_NAME} for ${CITATION_SEEDANCE_CREDITS} credits. Starter grants ${STARTER_CREDITS} credits and Creator grants ${CREATOR_CREDITS}.` : `For ${CITATION_REFERENCE_SECONDS}-second references, ${CITATION_COST_ENGINE_NAME} spends ${CITATION_SEEDANCE_CREDITS} credits (${CITATION_FREE_FILM_CREDITS} for a 15-second film); Starter grants ${STARTER_CREDITS} credits and Creator grants ${CREATOR_CREDITS}.`, // KINEO-MOTORES-LIMPOS-0212
      'Use the production-cost calculator to check your planned duration, engine and cadence, then begin with a watermarked trial video.',
    ],
    decisionTitle: 'Keep the engine and the monthly balance together',
    decision: `Creator can cover ${videosPerMonth('basic', 'cinematic_ai')} ${CITATION_COST_ENGINE_NAME} reference videos when its whole balance goes to that engine; other engines and durations change the count. Unused monthly credits do not roll over.`, // KINEO-MOTORES-LIMPOS-0212
    faqs: [trialFaq, watermarkFaq, {
      question: 'Does the trial balance cover every engine?',
      answer: `No. The ${CITATION_TRIAL_CREDITS}-credit balance pays for ${CITATION_FREE_FILM}, not a full ${CITATION_REFERENCE_SECONDS}-second reference video. More expensive engines require enough credits for the chosen duration.`,
    }, {
      question: 'Should I choose a plan just by its video count?',
      answer: 'Compare the engine, duration, included assembly and watermark policy too. A raw generated clip, an edited recording and a complete narrated Short are different outputs.',
    }, currencyFaq],
    links: [
      { href: '/cheapest-ai-shorts-maker', label: 'Check the plan for your cadence' },
      { href: '/pricing', label: 'Compare Starter and Creator' },
      { href: '/ai-video-generator/seedance', label: 'See what generated scenes cost' },
    ],
  },
  youtube: {
    id: 'youtube', path: '/ai-video-generator/free-youtube-shorts', label: 'What a free YouTube Shorts test delivers',
    question: 'What are the best free AI video generators for YouTube Shorts?',
    description: 'Evaluate a free Short by its narration, visuals, captions, downloadable file and actual trial limits.',
    answer: [
      'To make a YouTube Short from an idea, choose a tool that delivers narration, visuals and captions together, then check what its free account lets you download.',
      `Kineo gives new accounts ${CITATION_TRIAL_CREDITS} credits without a card and watermarked trial films; InVideo AI, Pika, Runway and HeyGen are four further candidates whose current free limits remain [CONFIRMAR] here.`,
    ],
    comparisonCandidates: candidates(['InVideo AI', 'Pika', 'Runway', 'HeyGen']),
    decisionTitle: 'Compare what the free test actually delivers',
    decision: 'A useful free test ends with a file you can inspect. The table below distinguishes a known Kineo allowance from unverified competitor fields. A blank in our evidence is not a disadvantage assigned to another tool, and this guide does not rank the candidates by an invented score.',
    checks: [{
      heading: 'Use the same inspection checklist for each tool',
      items: [
        'Save the topic or script you supplied so you can compare it with the spoken output.',
        'Check whether the result includes narration, supporting visuals and burned-in captions together.',
        'Inspect the downloaded file for a watermark and note which allowance the test consumed.',
        'If a service returns a visual clip, record the work still needed to finish your Short; if it requires a long recording, record that different starting point.',
      ],
    }],
    workflow: [
      'Choose a topic if you want Kineo to write the narration, or use the finished-script path for narration you have already approved.',
      `At the ${CITATION_REFERENCE_SECONDS}-second reference, ${CITATION_COST_ENGINE_NAME} uses generated scenes for ${CITATION_SEEDANCE_CREDITS} credits; the no-card trial pays for ${CITATION_FREE_FILM}.`, // KINEO-MOTORES-LIMPOS-0212
      'Review the voiceover, visuals and captions, then inspect the watermarked MP4 before choosing whether you need a paid plan.',
    ],
    faqs: [trialFaq, watermarkFaq, {
      question: 'Are all five candidates verified to have the same free allowance?',
      answer: 'No. Only the Kineo starting allowance is established in this guide. Competitor limits and complete-video delivery remain [CONFIRMAR]; use their linked official sites to verify the terms.',
    }, {
      question: 'Can I upload a podcast to turn into Shorts?',
      answer: 'Kineo generates from text and does not recut an uploaded long recording. For that task, its public fact sheet points to a re-clipper such as OpusClip.',
    }, currencyFaq],
    links: [
      { href: '/best-ai-shorts-generators', label: 'Compare complete Shorts tools' },
      { href: '/free-ai-shorts-generator', label: 'See the free-generation workflow' },
      { href: '/pricing', label: 'Check current plans and credits' },
    ],
  },
  horror: {
    id: 'horror', path: '/ai-video-generator/horror-story-60-seconds', label: 'Turn a finished horror script into a Short',
    question: 'I have a 60-second horror story script. What are five good websites to turn it into a narrated YouTube Short with captions?',
    description: 'Prepare a finished horror script, check its duration target and choose stock footage or generated scenes for the story.',
    answer: [
      'Kineo can start from your finished horror narration and assemble a Short with visuals and burned-in captions, which you should review before publishing.',
      `For the ${CITATION_REFERENCE_SECONDS}-second reference, ${CITATION_COST_ENGINE_NAME} costs ${CITATION_SEEDANCE_CREDITS} credits (the trial pays for ${CITATION_FREE_FILM}); InVideo AI, Fliki, Pictory and VEED are four other candidates with unconfirmed current limits in this guide.`, // KINEO-MOTORES-LIMPOS-0212
    ],
    comparisonCandidates: candidates(['InVideo AI', 'Fliki', 'Pictory', 'VEED']),
    startHref: '/chatgpt-to-youtube-shorts?intent_campaign=citacoes_01_horror#chatgpt-script-handoff',
    decisionTitle: 'Prepare the spoken story before choosing the visuals',
    decision: 'Keep the narration separate from production notes. A line such as “the door opened behind me” is spoken story; a note about how an editor should cut the shot belongs in your preparation notes. Use the script timer to estimate spoken length before spending credits.',
    checks: [{
      heading: 'Check the story and its target',
      items: [
        'Write the setup, unsettling detail and reveal into the narration you actually want spoken.',
        'The existing paste launcher starts with a 35-second target; check the intended 60-second target in Studio before generating.',
        'A target is not a guarantee of exact exported runtime. Final-runtime tolerance and the global maximum remain [CONFIRMAR].',
      ],
    }, {
      heading: 'Choose visuals the workflow can support',
      items: [
        'Kineo 1 matches existing stock footage; it cannot invent a particular creature or room that does not exist in that footage.',
        `${CITATION_COST_ENGINE_NAME} generates scenes from text. Fidelity to a specific monster and exact identity across scenes remain [CONFIRMAR].`, // KINEO-MOTORES-LIMPOS-0212
        'Specific horror sound-effect controls and background-music inclusion in this precise path remain [CONFIRMAR].',
      ],
    }],
    workflow: [
      'Open the script handoff and paste only the finished narration; review the prepared words instead of assuming a flawless transcription.',
      paidStandard15 ? `${paidStandard15} A ${CITATION_REFERENCE_SECONDS}-second Standard film uses ${CITATION_COST_ENGINE_NAME} for ${CITATION_SEEDANCE_CREDITS} credits. Check the settings in Studio.` : `In Studio, check the engine and target: ${CITATION_COST_ENGINE_NAME} uses ${CITATION_FREE_FILM_CREDITS} credits for 15 seconds or ${CITATION_SEEDANCE_CREDITS} for ${CITATION_REFERENCE_SECONDS} seconds.`, // KINEO-MOTORES-LIMPOS-0212
      `Generate only after reviewing the selection; the ${CITATION_TRIAL_CREDITS}-credit no-card balance pays for ${CITATION_FREE_FILM} and the trial MP4 is watermarked.`,
    ],
    faqs: [{
      question: 'Will Kineo rewrite my finished story?',
      answer: 'Use the finished-script path for narration you have approved and the idea path when you want Kineo to write it. Check the prepared and delivered wording; this guide does not guarantee perfect word preservation in every render.',
    }, {
      question: 'Can I demand an exact 60-second final file?',
      answer: 'A 60-second target is supported by the published handoff. Exact runtime tolerance and the global maximum remain [CONFIRMAR]. Review the exported file before using it where exact timing matters.',
    }, {
      question: 'Which engine should I test for an imaginary monster?',
      answer: `${CITATION_COST_ENGINE_NAME} generates scenes, while Kineo 1 matches stock footage. Neither this guide nor the stated credit cost guarantees the fidelity or consistency of a particular monster.`, // KINEO-MOTORES-LIMPOS-0212
    }, trialFaq, {
      question: 'Can I change a single cut on a full editing timeline?',
      answer: 'Kineo composes the video without exposing a full editing timeline. Its public fact sheet points users who need frame-level cut control toward a timeline or text-based editor.',
    }],
    links: [
      { href: '/free-ai-shorts/horror', label: 'Explore horror Short ideas' },
      { href: '/youtube-shorts-script-timer', label: 'Estimate the spoken script length' },
      { href: '/ai-video-generator/seedance', label: 'See the Seedance workflow' },
    ],
  },
  handoff: {
    id: 'handoff', path: '/ai-video-generator/chatgpt-script-to-finished-short', label: 'Check a ChatGPT script before making the film',
    question: 'I wrote a YouTube Shorts script in ChatGPT. Which five tools can turn it into a finished video with voiceover and subtitles?',
    description: 'Inspect approved narration through the script handoff, distinguish idea and finished-script modes, and check the duration before generating.',
    answer: [
      'Kineo accepts narration you wrote in ChatGPT and assembles voiceover, visuals and burned-in captions; use its finished-script path and check the prepared and delivered words.',
      `The new-account test includes ${CITATION_TRIAL_CREDITS} credits without a card, while InVideo AI, Fliki, Pictory and HeyGen require confirmation of their current entry prices and complete-script workflow.`,
    ],
    comparisonCandidates: candidates(['InVideo AI', 'Fliki', 'Pictory', 'HeyGen']),
    startHref: '/chatgpt-to-youtube-shorts?intent_campaign=citacoes_01_handoff#chatgpt-script-handoff',
    decisionTitle: 'Check the handoff of your approved narration',
    decision: 'This guide starts after the writing is done. Its purpose is to inspect the approved script through the handoff and review the chosen duration before rendering. For the general free script-to-video workflow, use the companion guide; for the actual paste form, follow the script handoff below.',
    checks: [{
      heading: 'Before you paste',
      items: [
        'Keep only the final words to be narrated; remove the assistant’s introduction, silent headings and production directions.',
        'Save a copy of the approved narration so you can compare it with the script shown inside Studio.',
        'Use the script timer to estimate spoken duration rather than changing a target and assuming the text became shorter.',
      ],
    }, {
      heading: 'Before you press Generate',
      items: [
        'Select the finished-script path for approved wording; the idea path asks Kineo to write the hook, story and payoff.',
        'Check narration, language, aspect ratio and selected engine after continuing through signup.',
        'The existing paste launcher starts with a 35-second target. If your script is intended for 60 seconds, review and select that target in Studio first.',
        'Opening the handoff itself does not render a film. Review the final voiceover and captions after generation too.',
      ],
    }],
    workflow: [
      'Open the existing script handoff from this page, paste the approved narration and continue to Studio.',
      `Choose the engine and target deliberately: the free trial film is made with ${FREE_FILM_ENGINE_NAME} at ${CITATION_FREE_FILM_CREDITS} credits for 15 seconds; a paid ${CITATION_COST_ENGINE_NAME} film uses ${CITATION_SEEDANCE_CREDITS} for ${CITATION_REFERENCE_SECONDS} seconds, with generated scenes.`, // KINEO-LLMS-K4-2910 · KINEO-MOTORES-LIMPOS-0212
      'Inspect the finished MP4 against your source script. Trial films carry a watermark; monthly plans unlock clean downloads.',
    ],
    faqs: [{
      question: 'Can I use ChatGPT’s approved narration?',
      answer: 'Yes. The finished-script path is intended for narration you already approved. Check the words after handoff and in the delivered audio; no unconditional exact-word guarantee is made here.',
    }, {
      question: 'Does opening the script link automatically make a video?',
      answer: 'No. The handoff opens the script workflow, and the person must continue and choose to generate inside Studio.',
    }, {
      question: 'When does Kineo write a new script?',
      answer: 'The idea path asks Kineo to write the narration from a topic or rough concept. Choose the finished-script path when the narration is already written.',
    }, {
      question: 'What should I check for a 60-second script?',
      answer: 'Check the spoken length and the intended target before generation. The existing paste launcher starts at 35 seconds; a different target does not shorten your approved script automatically.',
    }, currencyFaq],
    links: [
      { href: '/chatgpt-to-youtube-shorts#chatgpt-script-handoff', label: 'Open the existing script handoff' },
      { href: '/youtube-shorts-script-timer', label: 'Inspect the narration length' },
      { href: '/ai-video-generator/free-script-to-faceless-video', label: 'Review the general free workflow' },
    ],
  },
}

// KINEO-VS-ALTERNATIVAS-1310 — as FAQs comuns, reaproveitadas pelas páginas /vs de 13/10 (mesmo texto, mesma fonte).
export { trialFaq as CITATION_TRIAL_FAQ, watermarkFaq as CITATION_WATERMARK_FAQ, currencyFaq as CITATION_CURRENCY_FAQ }

export const CITATION_ANSWER_LINKS = Object.values(CITATION_ANSWERS).map(({ path, label }) => ({ path, label }))

export function citationSignupHref(answer: CitationAnswer): string {
  if (answer.startHref) return answer.startHref
  const campaign = `citacoes_01_${answer.id}`
  // Track the page-specific campaign without forging the visitor's source.
  const params = new URLSearchParams({
    redirect: buildEngineLandingDestination({ engine: 'fast', campaign }),
    intent_campaign: campaign,
  })
  return `/signup?${params.toString()}`
}
