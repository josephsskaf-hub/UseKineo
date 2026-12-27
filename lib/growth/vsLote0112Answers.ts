// KINEO-SEO-LOTE-0112 — o texto das 10 comparações "Kineo vs X" (docs 8B e 12C do diretor Gemini), no MESMO tipo (CitationAnswer)
// e no mesmo molde das /vs/*-alternative. PRÉVIA ESCONDIDA: interruptor em lib/seo/seoLote0112.ts.
//
// REGRA DA CASA (igual a lib/growth/vsRivaisAnswers.ts): nada de preço digitado aqui. Preço/créditos da Kineo vêm das fontes únicas
// (CITATION_PLANS, buyCreatorCopy, KINEO_ROWS); motores de lib/engineLaunch (KINEO_ENGINE_LIST); idiomas de NARRATION_LANGUAGES;
// duração de lib/durationByEngine; fato de concorrente SÓ de lib/seo/seoLote0112.ts (cada um com URL e data). O guardião
// scripts/test-seo-lote-0112.mjs reprova "$<número>", "USD <número>", "<número> credits" e a palavra "Claude" neste arquivo.
// Do texto dos docs 8B/12C entrou só o que a página oficial do rival confirmou em 01/12; o resto saiu (docs/seo-lote-0112/LEIA-ME.md).
import { buyCreatorCopy } from '@/lib/growth/buyCreatorOffer'
import {
  CITATION_COST_ENGINE_NAME, CITATION_CURRENCY_FAQ, CITATION_FREE_FILM_CREDITS, CITATION_PLANS, CITATION_REFERENCE_SECONDS, CITATION_SEEDANCE_CREDITS,
  CITATION_TRIAL_FAQ, CITATION_WATERMARK_FAQ, type CitationAnswer,
} from '@/lib/growth/citationAnswers'
import { buildBlankStudioSignupHref } from '@/lib/growth/publicCreationIntent'
import { KINEO_ENGINE_LIST, KINEO_FREE_FILM_LINE, KINEO_REFERENCE_COSTS, KINEO_ROWS } from '@/lib/growth/vsRivaisAnswers'
import { CLASSIC_SHORT_ENGINE_DURATIONS } from '@/lib/durationByEngine'
import { FREE_FILM_ENGINE_NAME } from '@/lib/freeFilmEngine'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { NARRATION_LANGUAGES } from '@/lib/textLanguage'
import { SEO_LOTE_0112_CHECKED_ISO, VS_LOTE_0112_PAGES, VS_LOTE_0112_RIVALS, type VsLote0112Id, type VsLote0112PageId } from '@/lib/seo/seoLote0112'
import { creditosDesde } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612

/** "Each official page" inclui a nossa. Com os nossos números novos, a leitura de 1º de dezembro é só a do rival. */
const lido = (rival: string): string => (creditosDesde(SEO_LOTE_0112_CHECKED_ISO) ? `${rival} read on its official page on 1 December 2026` : 'read on each official page on 1 December 2026')

const creator = buyCreatorCopy('en')
const [starterPlan, creatorPlan] = CITATION_PLANS
const r = VS_LOTE_0112_RIVALS
/** A duração máxima de um filme narrado (a régua dos motores clássicos). */
export const KINEO_MAX_FILM_SECONDS = Math.max(...CLASSIC_SHORT_ENGINE_DURATIONS)
const LANGS = NARRATION_LANGUAGES.length
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

const CREATOR_LINE = `Kineo starts at ${starterPlan.price} on ${starterPlan.name}; ${creatorPlan.name} is ${creator.priceLine} for ${creatorPlan.credits} credits a month`
const REFERENCE_LINE = `A finished ${CITATION_REFERENCE_SECONDS}-second Kineo film uses ${KINEO_REFERENCE_COSTS}.`
const SEEDANCE_STEP = `The free first film is made with ${FREE_FILM_ENGINE_NAME}: ${CITATION_FREE_FILM_CREDITS} credits for ${TRIAL_FREE_FILM_SECONDS} seconds. The paid ${CITATION_COST_ENGINE_NAME} reference uses ${CITATION_SEEDANCE_CREDITS} credits for ${CITATION_REFERENCE_SECONDS} seconds.` // KINEO-MOTORES-LIMPOS-0212
const REVIEW_STEP = `Kineo writes or keeps the narration, voices it in any of ${LANGS} languages, generates the scenes, burns in captions and adds music; watch the MP4 before you publish it.`
const COMMERCIAL_FAQ = (name: string) => ({
  question: `Can I monetize videos from Kineo and ${name}?`,
  answer: `Kineo paid plans export watermark-free MP4s with commercial use included; check ${name}’s own terms for its plans. On YouTube and TikTok, monetization also depends on their originality and AI-disclosure rules, whichever tool made the video.`,
})
const LENGTH_FAQ = (name: string, theirs: string) => ({
  question: `Which makes longer videos, Kineo or ${name}?`,
  answer: `${theirs} Kineo is built for vertical films of up to ${KINEO_MAX_FILM_SECONDS} seconds: Shorts, Reels and TikToks.`,
})

function base(id: VsLote0112PageId) {
  const page = VS_LOTE_0112_PAGES[id]
  const campaign = `seo_vs0112_${id}`
  return { id: `vs0112_${id}` as const, path: page.path, label: page.label, startHref: buildBlankStudioSignupHref({ campaign }), ctaSource: campaign }
}
function workflow(first: string): readonly [string, string, string] {
  return [first, SEEDANCE_STEP, REVIEW_STEP]
}
function chooseKineo(extra: string): readonly string[] {
  return [
    'You have one idea and want one finished narrated vertical film, with the script, scenes, voice, captions and music done in a single render.',
    `You want to pick the engine by name: ${KINEO_ENGINE_LIST}.`,
    `You want narration in any of ${LANGS} languages, with captions that follow it.`,
    extra,
  ]
}
const SHARED_LINKS = [
  { href: '/pricing', label: 'Check current Kineo plans' },
  { href: '/ai-video-generator', label: 'Engines on Kineo and what a film costs on each' },
]
function existing(id: VsLote0112Id) {
  const href = VS_LOTE_0112_PAGES[id].existing[0]
  return href ? [{ href, label: `More ${r[id].name} alternatives` }] : []
}
function price(id: VsLote0112Id): string {
  return `${r[id].name} pricing: ${r[id].price.text} ${CREATOR_LINE}.`
}
function cheaperFaq(id: VsLote0112Id, unit: string) {
  return {
    question: `Is Kineo cheaper than ${r[id].name}?`,
    answer: `Compare the same month of work on both. ${r[id].price.text} ${KINEO_ROWS.price} ${REFERENCE_LINE} ${unit}`,
  }
}
function freeFaq(id: VsLote0112Id) {
  return {
    question: `Can I try ${r[id].name} and Kineo for free?`,
    answer: `${r[id].name}, according to its own page: ${lower(r[id].free.text)} On Kineo, ${KINEO_FREE_FILM_LINE}, with no card.`,
  }
}
const STD = [CITATION_TRIAL_FAQ, CITATION_WATERMARK_FAQ, CITATION_CURRENCY_FAQ]

export const VS_LOTE_0112_ANSWERS: Record<VsLote0112PageId, CitationAnswer> = {
  invideo: {
    ...base('invideo'),
    question: 'Kineo vs InVideo AI: which one makes faceless Shorts faster?',
    description: `Kineo vs InVideo AI, ${lido('InVideo AI')}: what you start with, models, publishing, plans and when to choose each.`,
    answer: [
      `Pick InVideo AI if you want an AI editor with a multitrack timeline, stock footage and team seats. Pick Kineo if you want one idea turned into a finished narrated vertical film without touching a timeline; ${KINEO_FREE_FILM_LINE}.`,
      price('invideo'),
    ],
    workflow: workflow('Type one idea or paste your narration; there is no timeline to edit.'),
    decisionTitle: 'An AI editor, or a film made for you',
    decision: 'InVideo AI sits on top of a timeline: you upload or generate material, describe the edit and review the cut. Kineo skips the timeline: it writes, generates, narrates, captions and scores the film in one render. If you want to direct every cut, InVideo fits; if you want the finished Short, Kineo is the shorter path.',
    checks: [{
      heading: 'When to choose InVideo AI',
      items: [
        'You edit footage you filmed or uploaded and want AI help on a multitrack timeline.',
        'You want stock footage and team seats on the same subscription.',
        'You make longer videos than a vertical Short.',
      ],
    }, { heading: 'When to choose Kineo', items: chooseKineo('You do not want to edit: you want to watch the finished MP4 and publish it.') }],
    faqs: [
      cheaperFaq('invideo', 'InVideo prices per seat; Kineo prices per film, by engine and length.'),
      { question: 'Does Kineo have a timeline editor like InVideo AI?', answer: 'No. Kineo has no multitrack timeline: you type an idea or paste narration, it renders the finished film, and you watch the MP4 before you publish. If you want to cut footage yourself, InVideo AI fits better.' },
      { question: 'Which video models does each one use?', answer: `InVideo AI, on its own site: ${lower(r.invideo.visuals.text)} Kineo: ${lower(KINEO_ROWS.visuals)}` },
      freeFaq('invideo'),
      COMMERCIAL_FAQ('InVideo AI'),
      ...STD,
    ],
    links: [...existing('invideo'), ...SHARED_LINKS],
  },
  revid: {
    ...base('revid'),
    question: 'Kineo vs Revid: which is better for narrated faceless Shorts?',
    description: `Kineo vs Revid, ${lido('Revid')}: inputs, models, publishing, plans, free credits and when to choose each.`,
    answer: [
      `Pick Revid if you want a video workflow that also publishes to your social accounts and makes multi-minute videos. Pick Kineo if you want one idea turned into a finished narrated vertical film on an engine you choose by name; ${KINEO_FREE_FILM_LINE}.`,
      price('revid'),
    ],
    workflow: workflow('Type one idea or paste your narration; there is no workflow to configure.'),
    decisionTitle: 'A publishing workflow, or one finished film',
    decision: 'Revid bundles creation with publishing to TikTok, Instagram, YouTube and X and accepts links, product pages, audio and PDFs as input. Kineo does one job: a narrated vertical film you watch and publish yourself. Choose by whether you need the publishing loop or the film.',
    checks: [{
      heading: 'When to choose Revid',
      items: [
        'You want to publish to your social accounts from inside the tool.',
        'You want to start from a link, a product page, an audio file or a PDF.',
        'You want videos of several minutes, not only Shorts.',
      ],
    }, { heading: 'When to choose Kineo', items: chooseKineo(`You want a lower entry plan: ${starterPlan.name} is ${starterPlan.price}.`) }],
    faqs: [
      cheaperFaq('revid', 'Revid counts AI credits per plan; Kineo counts credits per film, by engine and length.'),
      { question: 'Does Kineo publish to TikTok and YouTube like Revid?', answer: `No. Kineo gives you a finished MP4 to upload yourself. Revid, on its pricing page: ${lower(r.revid.publish.text)}` },
      LENGTH_FAQ('Revid', `Revid’s home page says it makes complete multi-minute videos.`),
      freeFaq('revid'),
      ...STD,
    ],
    links: [...existing('revid'), ...SHARED_LINKS],
  },
  higgsfield: {
    ...base('higgsfield'),
    question: 'Kineo vs Higgsfield AI: finished Shorts or raw AI clips?',
    description: `Kineo vs Higgsfield AI, ${lido('Higgsfield AI')}: finished narrated Shorts versus generated clips and images, plans and free tiers.`,
    answer: [
      `Pick Higgsfield AI if you want generated clips, images and audio to cut in your own editor. Pick Kineo if you want the whole narrated Short, with script, scenes, voice, captions and music, in one render; ${KINEO_FREE_FILM_LINE}.`,
      price('higgsfield'),
    ],
    workflow: workflow('Type one idea or paste your narration; no clip stitching is needed.'),
    decisionTitle: 'Shots you assemble, or a Short that arrives finished',
    decision: 'Higgsfield AI is a production studio for individual shots, images and audio. Kineo assembles the finished vertical film for you. Many editors would use Higgsfield for a hero shot and a tool like Kineo for the repeatable narrated Short.',
    checks: [{
      heading: 'When to choose Higgsfield AI',
      items: [
        'You want granular control over individual shots and images.',
        'You already edit narration, captions and music in Premiere, Resolve or CapCut.',
        'You want image models and video models in the same subscription.',
      ],
    }, { heading: 'When to choose Kineo', items: chooseKineo('You want the narration, captions and music done for you, not assembled shot by shot.') }],
    faqs: [
      cheaperFaq('higgsfield', 'Higgsfield counts credits per generation; Kineo counts credits per finished film.'),
      { question: 'Can Higgsfield AI make a finished narrated Short from one prompt?', answer: `Its home page describes ${lower(r.higgsfield.output.text)} Kineo delivers the narrated film with captions and music in one render.` },
      freeFaq('higgsfield'),
      { question: 'Should I use both?', answer: 'Some creators do: a bespoke hero shot from a clip studio, and the repeatable narrated Short from Kineo.' },
      ...STD,
    ],
    links: [...existing('higgsfield'), ...SHARED_LINKS],
  },
  autoshorts: {
    ...base('autoshorts'),
    question: 'Kineo vs AutoShorts: generated AI video or a series that posts itself?',
    description: `Kineo vs AutoShorts, ${lido('AutoShorts')}: scene images and auto-posting versus generated video scenes, plans and free options.`,
    answer: [
      `Pick AutoShorts if your priority is a faceless series that schedules and posts itself. Pick Kineo if you want every scene generated as video on an engine you choose and you post the film yourself; ${KINEO_FREE_FILM_LINE}.`,
      price('autoshorts'),
    ],
    workflow: workflow('Type one idea or paste your narration; you choose every topic.'),
    decisionTitle: 'Autopilot posting, or a film you approve',
    decision: 'AutoShorts runs a series on a schedule and animates scene images with Motion Credits. Kineo makes one film at a time with generated video scenes, and you approve it before it goes out. Choose by whether volume on autopilot or control over each film matters more.',
    checks: [{
      heading: 'When to choose AutoShorts',
      items: [
        'You want hands-off posting to TikTok, YouTube and Instagram on a schedule.',
        'You are fine with animated scene images rather than generated video scenes.',
        'One series on one topic is enough.',
      ],
    }, { heading: 'When to choose Kineo', items: chooseKineo('You want to test a free film before paying.') }],
    faqs: [
      freeFaq('autoshorts'),
      { question: 'What is the main visual difference?', answer: `AutoShorts, in its guide: ${lower(r.autoshorts.visuals.text)} Kineo: ${lower(KINEO_ROWS.visuals)}` },
      { question: 'Which one auto-posts?', answer: `AutoShorts: ${lower(r.autoshorts.publish.text)} Kineo: ${lower(KINEO_ROWS.publish)}` },
      cheaperFaq('autoshorts', 'AutoShorts prices by posting frequency; Kineo prices per film.'),
      ...STD,
    ],
    links: [...existing('autoshorts'), ...SHARED_LINKS],
  },
  best: {
    ...base('best'),
    question: 'What are the best AI faceless Shorts generators in 2026?',
    description: `Kineo, InVideo AI, Revid, Higgsfield AI and AutoShorts compared on facts read on ${creditosDesde(SEO_LOTE_0112_CHECKED_ISO) ? 'each rival’s' : 'each'} official page on 1 December 2026, with links and dates.`,
    answer: [
      `There is no single best tool: it depends on whether you want a finished narrated film, a timeline editor, a publishing workflow, raw clips or a series on autopilot. Kineo is for one idea turned into a finished narrated vertical film on an engine you choose; ${KINEO_FREE_FILM_LINE}.`,
      `Every rival fact below was read on that tool’s own page on 1 December 2026 and is linked; ${CREATOR_LINE}.`,
    ],
    workflow: workflow('Type one idea or paste your narration.'),
    decisionTitle: 'Match the tool to the job',
    decision: 'Kineo: a finished narrated film per idea. InVideo AI: an AI editor with a timeline and stock. Revid: creation plus publishing and multi-minute videos. Higgsfield AI: shots, images and audio to edit elsewhere. AutoShorts: a faceless series that posts itself.',
    faqs: [
      { question: 'Which tool is cheapest to test a real AI faceless Short?', answer: `On Kineo, ${KINEO_FREE_FILM_LINE}, with no card. Check each rival’s free option in the table: some have none, some give credits, some are paused.` },
      { question: 'Do all of these generate real video scenes?', answer: `No. AutoShorts animates scene images (its guide says so). Kineo, InVideo AI, Revid and Higgsfield AI name generative video models on their own pages.` },
      { question: 'Which one lets me edit every cut on a timeline?', answer: 'InVideo AI, which is built around a multitrack timeline. Kineo has no timeline: it delivers the finished film.' },
      { question: 'Can I monetize AI faceless Shorts?', answer: 'Paid plans of these tools are meant for publishing, but YouTube and TikTok monetization depends on their originality and AI-disclosure rules, whichever tool made the video.' },
      ...STD,
    ],
    links: [
      { href: VS_LOTE_0112_PAGES.invideo.path, label: VS_LOTE_0112_PAGES.invideo.label },
      { href: VS_LOTE_0112_PAGES.revid.path, label: VS_LOTE_0112_PAGES.revid.label },
      { href: VS_LOTE_0112_PAGES.higgsfield.path, label: VS_LOTE_0112_PAGES.higgsfield.label },
      { href: VS_LOTE_0112_PAGES.autoshorts.path, label: VS_LOTE_0112_PAGES.autoshorts.label },
      ...SHARED_LINKS,
    ],
  },
  capcut: {
    ...base('capcut'),
    question: 'Kineo vs CapCut: automated Shorts or manual editing?',
    description: `Kineo vs CapCut, ${lido('CapCut')}: one-idea narrated films versus an editor with AI credits, plans and trials.`,
    answer: [
      `Pick CapCut if you edit your own footage and want a full editor with templates, effects and AI credits. Pick Kineo if you want one idea turned into a finished narrated vertical film with no editing; ${KINEO_FREE_FILM_LINE}.`,
      `CapCut pricing: ${r.capcut.price.text} ${CREATOR_LINE}.`,
    ],
    workflow: workflow('Type one idea or paste your narration; there is nothing to edit.'),
    decisionTitle: 'An editor, or a film made for you',
    decision: 'CapCut is a video editor that also generates from prompts. Kineo has no editor: it writes, generates, narrates, captions and scores the film for you. If you film yourself and cut clips, CapCut is built for that; if you want the finished faceless Short, Kineo is.',
    checks: [{
      heading: 'When to choose CapCut',
      items: [
        'You film yourself and want frame-by-frame control, templates and effects.',
        'You want a mobile-first editing app.',
        'You want to add your own overlays to a video you already have.',
      ],
    }, { heading: 'When to choose Kineo', items: chooseKineo('You want a faceless Short without touching an editor.') }],
    faqs: [
      { question: 'Is Kineo a replacement for CapCut?', answer: 'Only if you want automated AI-generated Shorts without manual editing. If you cut your own footage, CapCut is built for that.' },
      { question: 'Can I use both together?', answer: 'Yes. Some creators make the narrated film on Kineo and add custom overlays in CapCut.' },
      freeFaq('capcut'),
      { question: 'Which video models does each one name?', answer: `CapCut, on its pricing page: ${lower(r.capcut.visuals.text)} Kineo: ${lower(KINEO_ROWS.visuals)}` },
      ...STD,
    ],
    links: [...existing('capcut'), ...SHARED_LINKS],
  },
  opusclip: {
    ...base('opusclip'),
    question: 'Kineo vs OpusClip: create from scratch or clip what you recorded?',
    description: `Kineo vs OpusClip, ${lido('OpusClip')}: original narrated films from text versus clips cut from long videos you already have.`,
    answer: [
      `Pick OpusClip if you already record podcasts, webinars or long videos and want them cut into captioned clips. Pick Kineo if you have no footage and want an original narrated vertical film from one idea; ${KINEO_FREE_FILM_LINE}.`,
      price('opusclip'),
    ],
    workflow: workflow('Type one idea or paste your narration; no source video is needed.'),
    decisionTitle: 'Repurpose footage, or create a new film',
    decision: 'OpusClip needs a long video to start: it finds the moments, reframes and captions them. Kineo needs one idea: it generates every scene. They solve different problems, and some channels use both.',
    checks: [{
      heading: 'When to choose OpusClip',
      items: [
        'You record podcasts, interviews or long YouTube videos.',
        'You want dozens of captioned clips from one recording.',
        'You want posting to several social networks from the tool.',
      ],
    }, { heading: 'When to choose Kineo', items: chooseKineo('You have zero footage and want original scenes for history, mystery or story channels.') }],
    faqs: [
      { question: 'Can OpusClip make a faceless Short with no footage?', answer: `Its pricing page starts from a video you have: ${lower(r.opusclip.start.text)} Kineo starts from one idea and generates every scene.` },
      { question: 'Which is better for podcasters?', answer: 'OpusClip, which is purpose-built for clipping long recordings.' },
      { question: 'Which is better for faceless history or mystery channels?', answer: 'Kineo, which generates original narrated scenes without source footage.' },
      freeFaq('opusclip'),
      ...STD,
    ],
    links: [...existing('opusclip'), ...SHARED_LINKS],
  },
  heygen: {
    ...base('heygen'),
    question: 'Kineo vs HeyGen: faceless films or talking AI avatars?',
    description: `Kineo vs HeyGen, ${lido('HeyGen')}: narrated multi-scene faceless Shorts versus talking avatars and translation.`,
    answer: [
      `Pick HeyGen if you need a realistic talking AI presenter, long explainers or lip-synced translation. Pick Kineo if you want a faceless narrated vertical film with generated scenes and no presenter; ${KINEO_FREE_FILM_LINE}.`,
      price('heygen'),
    ],
    workflow: workflow('Type one idea or paste your narration; no presenter or avatar is needed.'),
    decisionTitle: 'A presenter on screen, or a story told in scenes',
    decision: 'HeyGen puts an avatar in front of the camera and makes videos up to 30 minutes on its main paid plans. Kineo tells the story with generated scenes, a narrator, captions and music, in a vertical film. Choose by whether a face on screen is the point.',
    checks: [{
      heading: 'When to choose HeyGen',
      items: [
        'You need a human-like presenter for training, sales or product explainers.',
        'You want to translate a talking-head video with lip sync.',
        'You make videos longer than a few minutes.',
      ],
    }, { heading: 'When to choose Kineo', items: chooseKineo('You want visual storytelling without a talking head.') }],
    faqs: [
      { question: 'Does Kineo make talking-head avatars like HeyGen?', answer: 'No. Kineo films are faceless and narrated, with no presenter on screen. If a presenter is the point, HeyGen fits better.' },
      cheaperFaq('heygen', 'HeyGen counts credits per avatar minute; Kineo counts credits per film.'),
      { question: 'Which is better for translating an existing video?', answer: `HeyGen: ${lower(r.heygen.output.text)} Kineo narrates new films in ${LANGS} languages but does not dub an uploaded video.` },
      freeFaq('heygen'),
      ...STD,
    ],
    links: [...existing('heygen'), ...SHARED_LINKS],
  },
  pika: {
    ...base('pika'),
    question: 'Kineo vs Pika: finished Shorts or separate AI clips?',
    description: `Kineo vs Pika, ${lido('Pika')}: one finished narrated film versus clips and effects on many models, plans and free tier.`,
    answer: [
      `Pick Pika if you want individual generated clips, creative effects and a wide model menu to cut together yourself. Pick Kineo if you want one idea turned into a finished narrated film with scenes, voice, captions and music in one render; ${KINEO_FREE_FILM_LINE}.`,
      price('pika'),
    ],
    workflow: workflow('Type one idea or paste your narration; no clip stitching is needed.'),
    decisionTitle: 'Clips you assemble, or a film that arrives finished',
    decision: 'Pika and Kineo can run some of the same video models, so the difference is the job. Pika hands you clips, with captions, speech and soundtrack as separate apps; Kineo writes, generates, narrates, captions and scores the film in one render.',
    checks: [{
      heading: 'When to choose Pika',
      items: [
        'You want short generated clips, effects or relighting to edit into your own video.',
        'You want many video models from one menu, including Pika’s own.',
        'You already have an editor for captions, voice and music.',
      ],
    }, { heading: 'When to choose Kineo', items: chooseKineo('You want one prompt to give you the whole narrated Short, not 5-second pieces.') }],
    faqs: [
      cheaperFaq('pika', 'Pika prices each video model per 5-second clip; Kineo prices per film.'),
      freeFaq('pika'),
      { question: 'Can Pika make a narrated video with captions in one step?', answer: `Its home page lists those as separate apps: ${lower(r.pika.output.text)} Kineo delivers script, scenes, narration, captions and music in one render.` },
      ...STD,
    ],
    links: [...existing('pika'), ...SHARED_LINKS],
  },
  hailuo: {
    ...base('hailuo'),
    question: 'Kineo vs Hailuo AI: finished Shorts or MiniMax clips?',
    description: `Kineo vs Hailuo AI (MiniMax), ${lido('Hailuo AI')}: finished narrated films with MiniMax H3 versus raw clip generation.`,
    answer: [
      `Pick Hailuo AI if you want to generate standalone MiniMax clips and edit narration, captions and music yourself. Pick Kineo if you want the finished narrated vertical film, with MiniMax H3 among the engines you can pick by name; ${KINEO_FREE_FILM_LINE}.`,
      price('hailuo'),
    ],
    workflow: workflow('Type one idea or paste your narration; Kineo cuts the scenes and assembles the film.'),
    decisionTitle: 'The same engine family, a different job',
    decision: 'Hailuo AI is MiniMax’s own app for generating clips and images. Kineo uses MiniMax engines too, but turns the idea into a finished film: script, scenes, narration, captions and music. Choose by whether you want raw clips or the Short.',
    checks: [{
      heading: 'When to choose Hailuo AI',
      items: [
        'You generate many standalone clips and edit them yourself.',
        'You want image generation in the same app.',
        'You start from a reference photo for each clip.',
      ],
    }, { heading: 'When to choose Kineo', items: chooseKineo('You want narration and burned-in captions added automatically.') }],
    faqs: [
      { question: 'Does Kineo use the same MiniMax engines as Hailuo AI?', answer: `Kineo offers ${KINEO_ENGINE_LIST}. Hailuo AI, on its home page: ${lower(r.hailuo.visuals.text)}` },
      { question: 'Which one adds narration and captions automatically?', answer: 'Kineo builds the narrated film with captions and music. Hailuo AI’s home page lists clip and image generation, not a narration-plus-captions pipeline.' },
      { question: 'What does Hailuo AI cost?', answer: `${r.hailuo.price.text} ${r.hailuo.plans.text}` },
      freeFaq('hailuo'),
      ...STD,
    ],
    links: [...SHARED_LINKS],
  },
}
