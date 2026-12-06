// KINEO-SEO-LOTE-0112 [diretor Gemini, docs 8B, 12C e 14E da Mesa; dono repassou em 01/12; CEO Claude Semana 2 pediu PRÉVIA ESCONDIDA]
// — as 10 comparações "Kineo vs X" e as 10 páginas de nicho em inglês do 14E, ATRÁS DE UM INTERRUPTOR FECHADO.
//
// REGRA DO DONO (14/11): página nova só vai ao público depois que ele aprova as fotos em 1920 e 390, claro e escuro.
// DECISÃO DO DONO (01/12 ~19:15, pela CEO): "A: 6 comparações + 10 nichos". O interruptor único virou LISTA do que está ligado:
//   · ligadas (VS_LOTE_0112_LIGADAS + NICHOS_LOTE_0112_LIGADOS): abrem em produção, indexáveis, no sitemap, no /llms.txt e no hub /vs;
//   · fora da lista (Higgsfield, OpusClip, HeyGen e a lista "best": já existe página com a MESMA intenção): 404 em produção
//     (notFound), noindex/nofollow, fora do sitemap, do /llms.txt e de qualquer link interno. Em desenvolvimento abrem (fotos).
//   · Ligar/desligar uma página = pôr/tirar o id da lista NUM commit da CEO. O guardião scripts/test-seo-lote-0112.mjs confere.
//
// FATO DE CONCORRENTE: só o que a página OFICIAL dele diz, lido em 01/12/2026, com o comentário `// fonte: <URL> (lido em <data>)`
// logo acima e a MESMA URL no campo `url` (mesmo contrato de lib/seo/vsRivais0311.ts; o guardião scripts/test-seo-lote-0112.mjs
// confere). Vários números dos docs 8B/12C NÃO bateram com a página oficial e ficaram de fora (lista em
// docs/seo-lote-0112/LEIA-ME.md): InVideo "Starter US$20/400 cr" (a página diz Basic US$9/190), CapCut em dólar (a página mostrou
// reais), OpusClip "3.600 créditos/ano" e "Agent Opus US$29", Hailuo "US$14,99" (o blog do próprio Hailuo diz US$9,99), Higgsfield
// "marca d'água no grátis" e "Sora 2/Veo 3.1", Revid "Veo 3/H3/8 s a 5 min/1.000 vozes", e "Kineo e Pika funcionam no ChatGPT e no
// Claude" (proibido: sem "works with Claude").
// Preço/crédito da Kineo NUNCA entra aqui (vem de lib/marketingPrice pelos módulos de resposta).
//
// MÓDULO PURO (só import de módulo puro): o sitemap lê daqui sem arrastar React.
import { VS_RIVALS, type VsRival, type VsRivalFact } from './vsRivais0311'
import { NICHOS_LOTE_0112, type NichoLote0112Slug } from './nichosLote0112'

export const SEO_LOTE_0112_MARK = 'KINEO-SEO-LOTE-0112'
/** Dia em que os fatos dos rivais foram lidos nas páginas oficiais (o carimbo visível, o dateModified e o lastmod). */
export const SEO_LOTE_0112_CHECKED_ISO = '2026-12-01'
/** Data da última alteração real nos 10 nichos ligados (atalho /pricing na 1ª dobra, commit 78ed25da0 em 06/12/2026). */
export const NICHOS_LOTE_0112_UPDATED_ISO = '2026-12-06'
/** lastmod por rota: comparações /vs/* preservam a data da leitura dos rivais (2026-12-01); os 10 nichos levam 2026-12-06 para o IndexNow avisar o Bing. */
export function seoLote0112Lastmod(path: string): string {
  return path.startsWith('/vs/') ? SEO_LOTE_0112_CHECKED_ISO : NICHOS_LOTE_0112_UPDATED_ISO
}

/** A página abre? Em produção, só se estiver ligada; em desenvolvimento, sempre (prévia para as fotos). */
export function seoLote0112Aberto(ligada: boolean): boolean {
  return ligada || process.env.NODE_ENV !== 'production'
}
/** O robots de cada página do lote: noindex/nofollow enquanto ela não estiver ligada. */
export function seoLote0112Robots(ligada: boolean): { index: boolean; follow: boolean } | undefined {
  return ligada ? undefined : { index: false, follow: false }
}

export type VsLote0112Id = 'invideo' | 'revid' | 'higgsfield' | 'autoshorts' | 'capcut' | 'opusclip' | 'heygen' | 'pika' | 'hailuo'
export type VsLote0112PageId = VsLote0112Id | 'best'
/** O id de cada resposta no tipo CitationAnswer (lib/growth/citationAnswers.ts). */
export type VsLote0112AnswerId = `vs0112_${VsLote0112PageId}`

/**
 * As 10 comparações. `existing` = páginas que JÁ cobrem o mesmo rival (outra intenção ou a mesma): a CEO decide na publicação.
 * Slug próprio para não colidir com /vs/[pair] (kineo-vs-heygen e kineo-vs-opus-clip já resolvem lá).
 */
export const VS_LOTE_0112_PAGES: Record<VsLote0112PageId, { path: string; label: string; existing: readonly string[] }> = {
  invideo: { path: '/vs/kineo-vs-invideo-ai', label: 'Kineo vs InVideo AI', existing: ['/vs/invideo-alternatives-faceless-shorts', '/alternatives/invideo', '/compare/invideo-alternative'] },
  revid: { path: '/vs/kineo-vs-revid', label: 'Kineo vs Revid', existing: ['/vs/revid-alternative', '/alternatives/revid'] },
  higgsfield: { path: '/vs/kineo-vs-higgsfield-ai', label: 'Kineo vs Higgsfield AI', existing: ['/kineo-vs-higgsfield'] },
  autoshorts: { path: '/vs/kineo-vs-autoshorts', label: 'Kineo vs AutoShorts', existing: ['/vs/autoshorts-alternative', '/alternatives/autoshorts'] },
  best: { path: '/vs/best-ai-faceless-shorts-generators', label: 'Best AI faceless Shorts generators', existing: ['/best-ai-shorts-generators'] },
  capcut: { path: '/vs/kineo-vs-capcut', label: 'Kineo vs CapCut', existing: ['/vs/capcut-alternatives-no-editing-shorts', '/alternatives/capcut'] },
  opusclip: { path: '/vs/kineo-vs-opusclip', label: 'Kineo vs OpusClip', existing: ['/vs/kineo-vs-opus-clip', '/vs/opus-clip-alternatives-original-shorts', '/alternatives/opusclip'] },
  heygen: { path: '/vs/kineo-vs-heygen-faceless-shorts', label: 'Kineo vs HeyGen', existing: ['/vs/heygen-vs-kineo', '/compare/heygen-alternative', '/alternatives/heygen'] },
  pika: { path: '/vs/kineo-vs-pika', label: 'Kineo vs Pika', existing: ['/vs/pika-alternative', '/alternatives/pika'] },
  hailuo: { path: '/vs/kineo-vs-hailuo-ai', label: 'Kineo vs Hailuo AI', existing: [] },
}
export const VS_LOTE_0112_PAGE_IDS = Object.keys(VS_LOTE_0112_PAGES) as VsLote0112PageId[]

/** As comparações LIGADAS (dono 01/12 ~19:15, opção A). Fora daqui = escondida. */
export const VS_LOTE_0112_LIGADAS: readonly VsLote0112PageId[] = ['invideo', 'revid', 'autoshorts', 'capcut', 'pika', 'hailuo']
/** Os nichos LIGADOS (os 10 do 14E, opção A). */
export const NICHOS_LOTE_0112_LIGADOS: readonly NichoLote0112Slug[] = NICHOS_LOTE_0112.map((n) => n.slug)
export function vsLote0112Ligada(id: VsLote0112PageId): boolean { return VS_LOTE_0112_LIGADAS.includes(id) }
export function nichoLote0112Ligado(slug: NichoLote0112Slug): boolean { return NICHOS_LOTE_0112_LIGADOS.includes(slug) }
/** As URLs ligadas: o sitemap lê daqui (comparações primeiro, nichos depois). */
export const SEO_LOTE_0112_LIGADAS_PATHS: readonly string[] = [
  ...VS_LOTE_0112_LIGADAS.map((id) => VS_LOTE_0112_PAGES[id].path),
  ...NICHOS_LOTE_0112_LIGADOS.map((slug) => '/' + slug),
]
/** Os cartões do hub /vs (só as ligadas). */
export const VS_LOTE_0112_LIGADAS_LINKS: readonly { path: string; label: string }[] = VS_LOTE_0112_LIGADAS.map((id) => ({ path: VS_LOTE_0112_PAGES[id].path, label: VS_LOTE_0112_PAGES[id].label }))

/** O ângulo de cada comparação, numa frase (linha do /llms.txt). Sem preço: o número mora na página, com fonte e data. */
const VS_LOTE_0112_ANGLE: Record<VsLote0112PageId, string> = {
  invideo: 'InVideo AI is an AI editor on a multitrack timeline with stock footage and team seats; Kineo turns one idea into a finished narrated vertical film with no timeline.',
  revid: 'Revid bundles creation with publishing to social accounts and multi-minute videos; Kineo makes one finished narrated vertical film you publish yourself.',
  higgsfield: 'Higgsfield AI generates shots, images and audio to edit elsewhere; Kineo delivers the finished narrated Short in one render.',
  autoshorts: 'AutoShorts runs a faceless series that posts itself, with animated scene images; Kineo generates video scenes on an engine you pick and you approve each film.',
  best: 'Five faceless Shorts tools matched to the job, every rival fact linked and dated.',
  capcut: 'CapCut is a video editor with AI credits for people who edit their own footage; Kineo makes the finished faceless Short with no editing.',
  opusclip: 'OpusClip cuts clips from long videos you already recorded; Kineo creates an original narrated film from one idea.',
  heygen: 'HeyGen makes talking-avatar videos and translations; Kineo tells a story in generated scenes with a narrator and no presenter.',
  pika: 'Pika generates clips and effects on many models, with captions, voice and music as separate apps; Kineo renders one finished narrated film.',
  hailuo: 'Hailuo AI is MiniMax’s own app for raw clips and images; Kineo uses MiniMax engines too and assembles the finished narrated Short.',
}

/** As linhas do /llms.txt: só as ligadas (comparações e nichos), cada uma com a data da leitura. */
export function seoLote0112LlmsLines(base: string): string {
  const vs = VS_LOTE_0112_LIGADAS.map((id) => {
    const page = VS_LOTE_0112_PAGES[id]
    return `- [${page.label}](${base}${page.path}): ${VS_LOTE_0112_ANGLE[id]} Rival facts read on its own pages, dated ${SEO_LOTE_0112_CHECKED_ISO} and linked.`
  })
  const nichos = NICHOS_LOTE_0112.filter((n) => nichoLote0112Ligado(n.slug)).map((n) => `- [${n.h1}](${base}/${n.slug}): ${n.description}`)
  return [...vs, ...nichos].join('\n')
}

const D = SEO_LOTE_0112_CHECKED_ISO

export const VS_LOTE_0112_RIVALS: Record<VsLote0112Id, VsRival> = {
  invideo: {
    name: 'InVideo AI',
    homepage: 'https://invideo.io/',
    // fonte: https://invideo.io/ (lido em 2026-12-01)
    start: { text: 'Footage you upload or an edit you describe; its home page lists upload footage, describe the edit, review the cut and export.', label: 'Home page', url: 'https://invideo.io/', checkedOn: D },
    // fonte: https://invideo.io/ (lido em 2026-12-01)
    output: { text: 'An edited video on a multitrack timeline, built with AI agents. The pages we read state no maximum length.', label: 'Home page', url: 'https://invideo.io/', checkedOn: D },
    // fonte: https://invideo.io/ (lido em 2026-12-01)
    visuals: { text: 'Generative models named on its site: Seedance 2.5, MiniMax H3, Gemini Omni Flash, Kling 4.0, Veo 3.1, Wan 3.0 and Pixverse, plus premium stock footage by plan.', label: 'Home page', url: 'https://invideo.io/', checkedOn: D },
    // fonte: https://invideo.io/ (lido em 2026-12-01)
    publish: { text: 'The pages we read list no posting or scheduling to social channels.', label: 'Home page', url: 'https://invideo.io/', checkedOn: D },
    // fonte: https://invideo.io/pricing (lido em 2026-12-01)
    price: { text: 'Basic: USD 9 per seat a month billed monthly (USD 4 billed annually), for 190 credits per seat.', label: 'Pricing page', url: 'https://invideo.io/pricing', checkedOn: D },
    // fonte: https://invideo.io/pricing (lido em 2026-12-01)
    plans: { text: 'Basic: USD 9 per seat/month, 190 credits, with Seedance 2.0 Fast and 2.0 Mini but no Seedance 2.5. Pro: USD 30, 1,000 credits, with Seedance 2.5. Ultra: USD 80 per seat/month, 3,000 credits (an introductory USD 72 was shown on Dec 1, 2026). Unused credits do not roll over.', label: 'Pricing page', url: 'https://invideo.io/pricing', checkedOn: D },
    // fonte: https://invideo.io/pricing (lido em 2026-12-01)
    free: { text: 'No free plan is shown on its pricing page.', label: 'Pricing page', url: 'https://invideo.io/pricing', checkedOn: D },
  },
  revid: {
    name: 'Revid',
    homepage: 'https://www.revid.ai/',
    // fonte: https://www.revid.ai/ (lido em 2026-12-01)
    start: { text: 'A prompt, topic or URL; its site also lists scripts, product pages, audio files and PDFs.', label: 'Home page', url: 'https://www.revid.ai/', checkedOn: D },
    // fonte: https://www.revid.ai/ (lido em 2026-12-01)
    output: { text: 'Complete multi-minute videos, not single clips: script, voiceover, visuals, subtitles and editing in one workflow.', label: 'Home page', url: 'https://www.revid.ai/', checkedOn: D },
    // fonte: https://www.revid.ai/pricing (lido em 2026-12-01)
    visuals: { text: 'Seedance 2.5 “and more”, up to 4K, and 100+ AI video tools on Growth, with voiceovers in 70+ languages.', label: 'Pricing page', url: 'https://www.revid.ai/pricing', checkedOn: D },
    // fonte: https://www.revid.ai/pricing (lido em 2026-12-01)
    publish: { text: 'From Growth: publishing to TikTok, Instagram, YouTube and X.', label: 'Pricing page', url: 'https://www.revid.ai/pricing', checkedOn: D },
    // fonte: https://www.revid.ai/pricing (lido em 2026-12-01)
    price: { text: 'Growth: USD 39/month (shown discounted from USD 99), or USD 32/month billed yearly, for 2,000 AI credits a month.', label: 'Pricing page', url: 'https://www.revid.ai/pricing', checkedOn: D },
    // fonte: https://www.revid.ai/pricing (lido em 2026-12-01)
    plans: { text: 'Growth: USD 39/month, 2,000 credits. Elite: USD 89/month, 5,000 credits (in its FAQ). Ultra: USD 199/month, 12,000 credits. Plan credits refill at each renewal and do not stack month to month.', label: 'Pricing page', url: 'https://www.revid.ai/pricing', checkedOn: D },
    // fonte: https://www.revid.ai/pricing (lido em 2026-12-01)
    free: { text: 'Sign-up without a credit card; new accounts get free credits to try video generation (the amount is not stated).', label: 'Pricing page', url: 'https://www.revid.ai/pricing', checkedOn: D },
  },
  higgsfield: {
    name: 'Higgsfield AI',
    homepage: 'https://higgsfield.ai/',
    // fonte: https://higgsfield.ai/ (lido em 2026-12-01)
    start: { text: 'Text prompts or references, for images, videos and voice content.', label: 'Home page', url: 'https://higgsfield.ai/', checkedOn: D },
    // fonte: https://higgsfield.ai/ (lido em 2026-12-01)
    output: { text: 'Production-ready video, images and audio generated from ideas and briefs. The pages we read describe no one-step narrated Short with burned-in captions.', label: 'Home page', url: 'https://higgsfield.ai/', checkedOn: D },
    // fonte: https://higgsfield.ai/pricing.md (lido em 2026-12-01)
    visuals: { text: 'Models on its pricing page include Seedance 2.5, Kling 3.0 and Kling O1 Image; the free plan has access to selected models only.', label: 'Pricing page (text version, updated 2026-12-01)', url: 'https://higgsfield.ai/pricing.md', checkedOn: D },
    // fonte: https://higgsfield.ai/ (lido em 2026-12-01)
    publish: { text: 'The pages we read list no posting or scheduling to social channels.', label: 'Home page', url: 'https://higgsfield.ai/', checkedOn: D },
    // fonte: https://higgsfield.ai/pricing.md (lido em 2026-12-01)
    price: { text: 'Starter: USD 19/month, 270 credits.', label: 'Pricing page (text version, updated 2026-12-01)', url: 'https://higgsfield.ai/pricing.md', checkedOn: D },
    // fonte: https://higgsfield.ai/pricing.md (lido em 2026-12-01)
    plans: { text: 'Starter: USD 19/month, 270 credits. Plus: USD 59/month (USD 45 billed annually), 1,200 credits. Ultra: USD 129/month (USD 90 billed annually), 3,000 credits. Subscription credits do not roll over.', label: 'Pricing page (text version, updated 2026-12-01)', url: 'https://higgsfield.ai/pricing.md', checkedOn: D },
    // fonte: https://higgsfield.ai/pricing.md (lido em 2026-12-01)
    free: { text: 'A free plan with access to selected models only, no monthly credits and one generation at a time.', label: 'Pricing page (text version, updated 2026-12-01)', url: 'https://higgsfield.ai/pricing.md', checkedOn: D },
  },
  autoshorts: {
    name: 'AutoShorts',
    homepage: 'https://autoshorts.ai/',
    // fonte: https://autoshorts.ai/faceless-video-automation (lido em 2026-12-01)
    start: { text: 'A topic or custom prompt for a series; you set the voice, language, visual style, duration and music.', label: 'Faceless video automation guide', url: 'https://autoshorts.ai/faceless-video-automation', checkedOn: D },
    // fonte: https://autoshorts.ai/faceless-video-automation (lido em 2026-12-01)
    output: { text: 'Recurring faceless videos, including scripts, narration, scene media, captions and music.', label: 'Faceless video automation guide', url: 'https://autoshorts.ai/faceless-video-automation', checkedOn: D },
    // fonte: https://autoshorts.ai/faceless-video-automation (lido em 2026-12-01)
    visuals: { text: 'Scene images, animated with Motion Credits that are separate from posting frequency; the pages we read name no video model.', label: 'Faceless video automation guide', url: 'https://autoshorts.ai/faceless-video-automation', checkedOn: D },
    // fonte: https://autoshorts.ai/faceless-video-automation (lido em 2026-12-01)
    publish: { text: 'A Series can schedule and publish videos to connected TikTok, YouTube and Instagram accounts.', label: 'Faceless video automation guide', url: 'https://autoshorts.ai/faceless-video-automation', checkedOn: D },
    // fonte: https://autoshorts.ai/ (lido em 2026-12-01)
    price: { text: 'Starter: USD 19/month, posts 3 times a week, 1 series, 27 Motion Credits.', label: 'Home page pricing', url: 'https://autoshorts.ai/', checkedOn: D },
    // fonte: https://autoshorts.ai/ (lido em 2026-12-01)
    plans: { text: 'Starter: USD 19/month, 3 posts a week, 27 Motion Credits. Daily: USD 39/month, 1 post a day, 62. Hardcore: USD 69/month, 2 posts a day, 124. Each plan lists 1 series; yearly billing advertises 2 months free.', label: 'Home page pricing', url: 'https://autoshorts.ai/', checkedOn: D },
    // fonte: https://autoshorts.ai/faceless-video-automation (lido em 2026-12-01)
    free: { text: 'Its guide says free-account video creation is disabled; the home page marks the 1-video free plan as temporarily paused.', label: 'Faceless video automation guide', url: 'https://autoshorts.ai/faceless-video-automation', checkedOn: D },
  },
  capcut: {
    name: 'CapCut',
    homepage: 'https://www.capcut.com/',
    // fonte: https://www.capcut.com/pricing (lido em 2026-12-01)
    start: { text: 'A simple prompt for its AI image and video generation, inside a video editor.', label: 'Pricing page', url: 'https://www.capcut.com/pricing', checkedOn: D },
    // fonte: https://www.capcut.com/pricing (lido em 2026-12-01)
    output: { text: 'Prompt-generated video in its editor: Pro lists up to 240 seconds at 720p (or 600 at 480p) with Seedance 2.0 Mini; auto captions and text to speech are listed as editor tools.', label: 'Pricing page', url: 'https://www.capcut.com/pricing', checkedOn: D },
    // fonte: https://www.capcut.com/pricing (lido em 2026-12-01)
    visuals: { text: 'Video models named on its pricing page: Dreamina Seedance 2.0, Seedance 2.0 Mini, Seedance 2.5, Sora 2 and Veo 3.1.', label: 'Pricing page', url: 'https://www.capcut.com/pricing', checkedOn: D },
    // fonte: https://www.capcut.com/pricing (lido em 2026-12-01)
    publish: { text: 'The pricing page lists no posting or scheduling to social channels.', label: 'Pricing page', url: 'https://www.capcut.com/pricing', checkedOn: D },
    // fonte: https://www.capcut.com/pricing (lido em 2026-12-01)
    price: { text: 'Pro: 1,750 AI credits a month and 1 TB of storage. Its pricing page showed us prices in local currency, so we do not quote a USD figure; check the price for your region.', label: 'Pricing page', url: 'https://www.capcut.com/pricing', checkedOn: D },
    // fonte: https://www.capcut.com/pricing (lido em 2026-12-01)
    plans: { text: 'Free; Pro with 1,750 AI credits a month and 1 TB; Ultra with 43,731 AI credits a month and 1 TB; and Teams. Prices were shown to us in local currency.', label: 'Pricing page', url: 'https://www.capcut.com/pricing', checkedOn: D },
    // fonte: https://www.capcut.com/pricing (lido em 2026-12-01)
    free: { text: 'A free plan with the basics, and a 7-day free trial of CapCut Pro for new users (its FAQ says region and offer may vary).', label: 'Pricing page', url: 'https://www.capcut.com/pricing', checkedOn: D },
  },
  opusclip: {
    name: 'OpusClip',
    homepage: 'https://www.opus.pro/',
    // fonte: https://www.opus.pro/pricing (lido em 2026-12-01)
    start: { text: 'A long video you already have: a local upload (up to 10 GB) or a link from YouTube, Google Drive, Vimeo and others.', label: 'Pricing page', url: 'https://www.opus.pro/pricing', checkedOn: D },
    // fonte: https://www.opus.pro/pricing (lido em 2026-12-01)
    output: { text: 'Clips cut from that video, with custom lengths from under 1 minute up to 15 minutes, and AI captions on every plan.', label: 'Pricing page', url: 'https://www.opus.pro/pricing', checkedOn: D },
    // fonte: https://www.opus.pro/pricing (lido em 2026-12-01)
    visuals: { text: 'Your own footage, plus image and stock B-roll by plan and AI video B-roll powered by Agent Opus.', label: 'Pricing page', url: 'https://www.opus.pro/pricing', checkedOn: D },
    // fonte: https://www.opus.pro/pricing (lido em 2026-12-01)
    publish: { text: 'Starter posts to YouTube Shorts, TikTok and Instagram; Pro adds Facebook, LinkedIn, X, Pinterest, Threads and Bluesky.', label: 'Pricing page', url: 'https://www.opus.pro/pricing', checkedOn: D },
    // fonte: https://www.opus.pro/pricing (lido em 2026-12-01)
    price: { text: 'Starter: USD 15/month.', label: 'Pricing page', url: 'https://www.opus.pro/pricing', checkedOn: D },
    // fonte: https://www.opus.pro/pricing (lido em 2026-12-01)
    plans: { text: 'Free: USD 0. Starter: USD 15/month. Pro: USD 29/month. Business: custom. The pricing page lists no credit amount per plan.', label: 'Pricing page', url: 'https://www.opus.pro/pricing', checkedOn: D },
    // fonte: https://www.opus.pro/pricing (lido em 2026-12-01)
    free: { text: 'A free plan: media storage expires after 3 days and animated caption templates carry a watermark.', label: 'Pricing page', url: 'https://www.opus.pro/pricing', checkedOn: D },
  },
  heygen: {
    name: 'HeyGen',
    homepage: 'https://www.heygen.com/',
    // fonte: https://www.heygen.com/ (lido em 2026-12-01)
    start: { text: 'A script or idea, or an uploaded file, image, audio, slides or a YouTube link.', label: 'Home page', url: 'https://www.heygen.com/', checkedOn: D },
    // fonte: https://www.heygen.com/pricing (lido em 2026-12-01)
    output: { text: 'Avatar and AI videos up to 30 minutes on Creator and Pro, 60 on Business and 1 minute on Free; 175+ languages and dialects from Creator.', label: 'Pricing page', url: 'https://www.heygen.com/pricing', checkedOn: D },
    // fonte: https://www.heygen.com/pricing (lido em 2026-12-01)
    visuals: { text: 'Avatar 6 (with Turbo and Pro), Avatar Lipsync and HeyGen Video 1; Pro adds Seedance 2.5, Veo 3.1 and Nano Banana.', label: 'Pricing page', url: 'https://www.heygen.com/pricing', checkedOn: D },
    // fonte: https://www.heygen.com/ (lido em 2026-12-01)
    publish: { text: 'The pages we read list no posting or scheduling to social channels.', label: 'Home page', url: 'https://www.heygen.com/', checkedOn: D },
    // fonte: https://www.heygen.com/pricing (lido em 2026-12-01)
    price: { text: 'Creator: USD 29/month (USD 24/month billed annually), 600 credits.', label: 'Pricing page', url: 'https://www.heygen.com/pricing', checkedOn: D },
    // fonte: https://www.heygen.com/pricing (lido em 2026-12-01)
    plans: { text: 'Creator: USD 29/month, 600 credits. Pro: USD 49/month, 1,000 credits. Business: USD 149/month, 1,500 credits, plus USD 20 per added seat. Enterprise: contact sales.', label: 'Pricing page', url: 'https://www.heygen.com/pricing', checkedOn: D },
    // fonte: https://www.heygen.com/pricing (lido em 2026-12-01)
    free: { text: '3 videos a month, watermarked, up to 1 minute each.', label: 'Pricing page', url: 'https://www.heygen.com/pricing', checkedOn: D },
  },
  // O Pika foi lido hoje de manhã para /vs/pika-alternative (lib/seo/vsRivais0311.ts) e conferido de novo à tarde: os mesmos fatos.
  pika: VS_RIVALS.pika,
  hailuo: {
    name: 'Hailuo AI',
    homepage: 'https://hailuoai.video/',
    // fonte: https://hailuoai.video/ (lido em 2026-12-01)
    start: { text: 'A text prompt, with an optional photo or reference image (Omni Reference).', label: 'Home page', url: 'https://hailuoai.video/', checkedOn: D },
    // fonte: https://hailuoai.video/ (lido em 2026-12-01)
    output: { text: 'Generated video clips and images. The home page lists no narration-plus-captions pipeline for a finished Short.', label: 'Home page', url: 'https://hailuoai.video/', checkedOn: D },
    // fonte: https://hailuoai.video/ (lido em 2026-12-01)
    visuals: { text: 'MiniMax H3 for video and MiniMax H3 Image for stills; its tools list also shows Seedance 2.0 and Nano Banana 2.', label: 'Home page', url: 'https://hailuoai.video/', checkedOn: D },
    // fonte: https://hailuoai.video/ (lido em 2026-12-01)
    publish: { text: 'The pages we read list no posting or scheduling to social channels.', label: 'Home page', url: 'https://hailuoai.video/', checkedOn: D },
    // fonte: https://hailuoai.video/subscribe (lido em 2026-12-01)
    price: { text: 'Hailuo’s subscription page loads its prices in the browser and did not show them to our reader on Dec 1, 2026; check hailuoai.video/subscribe before paying.', label: 'Subscription page', url: 'https://hailuoai.video/subscribe', checkedOn: D },
    // fonte: https://hailuoai.video/subscribe (lido em 2026-12-01)
    plans: { text: 'Plan names and prices load in the browser on Hailuo’s subscription page and were not readable to us on Dec 1, 2026; check hailuoai.video/subscribe for current plans.', label: 'Subscription page', url: 'https://hailuoai.video/subscribe', checkedOn: D },
    // fonte: https://hailuoai.video/ (lido em 2026-12-01)
    free: { text: 'The pages we could read do not state Hailuo’s free-plan terms; check hailuoai.video before relying on one.', label: 'Home page', url: 'https://hailuoai.video/', checkedOn: D },
  },
}

/** As URLs de fonte de uma página (viram `citation` no JSON-LD). */
export function vsLote0112FactUrls(r: VsRival): string[] {
  return Array.from(new Set([r.start, r.output, r.visuals, r.publish, r.price, r.plans, r.free].map((f: VsRivalFact) => f.url)))
}

/** A data de leitura do rival (o Pika vem com a do módulo de 03/11, que é 2026-12-01). */
export function vsLote0112CheckedIso(id: VsLote0112Id): string {
  return VS_LOTE_0112_RIVALS[id].price.checkedOn
}

/** Os 5 da lista "best" do doc 8B, na ordem do doc. */
export const VS_LOTE_0112_BEST_IDS: readonly VsLote0112Id[] = ['invideo', 'revid', 'higgsfield', 'autoshorts']
