import { ROUNDUP_TEXT_LASTMOD, ROUNDUP_TEXT_PATH, ROUNDUP_TEXT_RELEASE } from '@/lib/seo/roundupText0612'
import { STORY_VIDEO_UPDATED } from '@/lib/growth/storyVideoPage'
import { CITATION_TOOL_DRAFT_SLUGS, CITATION_PAGES_RELEASE, CITATION_DRAFT_SLUGS, CITATION_PAGES_REVIEWED_ISO } from '@/lib/growth/citationPagesRelease'
import type { MetadataRoute } from 'next'
import { CITATION_FILM_REVIEW_LASTMOD, CITATION_FILM_REVIEW_PATHS } from '@/lib/seo/citationFilmReview0312'
import { applySeoP1Updated0612Lastmod } from '@/lib/seo/seoIndexnow0612'
import { applyChatgptCita0712Lastmod } from '@/lib/seo/chatgptCita0712Paths'
import { SHORTS_TOP_LASTMOD, SHORTS_TOP_PATH, SHORTS_TOP_RELEASE } from '@/lib/seo/shortsTop0612'
import { NICHE_SLUGS } from './free-ai-shorts/[niche]/page'
import { COMPETITOR_SLUGS } from './alternatives/[competitor]/page'
import { PUBLIC_EXAMPLES } from '@/lib/publicExamples'
import { CANONICAL_SLUGS } from '@/lib/comparisons'
import { AVATAR_PUBLIC } from '@/lib/engineLaunch' // KINEO-AVATAR-FORA-2026-09-28
import { BULK_PACKS_PUBLIC } from '@/lib/bulkPacksPublic' // KINEO-PAGINAS-QUE-VENDEM-2026-10-12
import { SCRIPT_VERTICAL_SLUGS } from '@/lib/scriptLibrary'
import { CUSTOMER_VIDEO_PUBLIC_SURFACE_ENABLED } from '@/lib/publicSurfacePolicy'
// KINEO-ENGINE-SEO-2026-08-15 — cluster por MOTOR (hub + 5 páginas).
import { ENGINE_SLUGS, isIndexableEngineSlug } from '@/lib/growth/enginePageCatalog'
import { ENGINE_GEO_REVIEWED_ISO } from '@/lib/seo/engineCitation' // KINEO-MOTORES-GEO-2026-10-06
import { HUB_PAGES, HUB_REVIEWED_ISO } from '@/lib/seo/citableHubPages' // KINEO-VISIBILIDADE-CHATGPT-2026-10-06
// PROJETO 1 — GOOGLE (17/09): 100 páginas de intenção + hub (lib/seo/intentPages.ts).
import { INTENT_HUB_PATH, INTENT_SLUGS, intentPagePath } from '@/lib/seo/intentPages'
import { CITATION_ANSWER_LINKS, CITATION_REVIEW_DATE } from '@/lib/growth/citationAnswers'
import { citationConfirmarLastmodFor } from '@/lib/growth/citationConfirmarCopy' // KINEO-CITACOES-SEM-CONFIRMAR-1012
import { FREE_SHORTS_LANGS } from '@/lib/seo/freeShortsGeneratorLangs'
import { LOCALIZED_ENGINE_SLUGS, ENGINE_LANG_CODES } from '@/lib/seo/enginePageLangs'
// KINEO-STUDIO-ADS-SELF-SERVE-2026-09-24 — the self-serve ads door enters the map only while the pass is on sale.
import { adsPassLive } from '@/lib/ads/offer'
import { ADS_SEGMENTS, ADS_SEGMENTS_UPDATED, adsSegmentPath, approvedSegmentExample } from '@/lib/growth/adsSegments'
import { ADS_COMPARISONS, ADS_COMPARISONS_1610, adsComparisonPath } from '@/lib/growth/adsComparisons'
import { SHOWCASE_PUBLIC } from '@/lib/showcaseTelemetry'
import { effectSitemapEntries } from '@/lib/clips/clipEffectPages'
// KINEO-INDICE-VIDEO-IA-2026-10-06 — o Kineo AI Video Index mensal; lastmod = a leitura da edição vigente (manchete
// em espelho TS travado contra o JSON: os guardiões que executam o sitemap só carregam .ts de lib/).
import { AI_VIDEO_INDEX_PATH } from '@/lib/seo/aiVideoIndex'
import { AI_VIDEO_INDEX_HEADLINE } from '@/lib/seo/aiVideoIndexHeadline'
// KINEO-GEO-RODADA2-2026-10-08 — rodada 2 de GEO: a página do Seedance, os nichos com filme real da casa e a edição mensal do
// "State of AI Shorts" (manchete em espelho TS: os guardiões que executam o sitemap só carregam .ts de lib/).
import { GEO_RODADA2_REVIEWED_ISO, NICHE_HOUSE_FILM_SLUGS } from '@/lib/seo/houseFilmIdeas'
import { STATE_HEADLINE } from '@/lib/seo/stateOfAiShortsHeadline'
// KINEO-GEO-RODADA3-2026-10-08 — rodada 3 de GEO: as 4 respostas (modelos, InVideo, CapCut, melhor gerador), o tempo medido
// nas páginas de motor (14 línguas) e no /alternatives, e o timer de roteiro. Módulo sem import em tempo de execução.
import { GEO_RODADA3_ALTERNATIVE_SLUGS, GEO_RODADA3_LAST_MODIFIED_ISO, GEO_RODADA3_STATIC_PATHS } from '@/lib/seo/geoRodada3'
// KINEO-PAGINAS-LOTE1-2026-10-12 — lote 1 das 10 páginas novas (7 nichos + 3 de intenção). Módulo PURO, sem import.
import { SHORT_FILM_REVIEWED_ISO, LOTE1_LANDING_PATH_LIST, LOTE1_NICHE_SLUG_LIST, LOTE1_REVIEWED_ISO, CARTOON_ANSWER_REVIEWED_ISO } from '@/lib/seo/paginasLote1Paths'
// KINEO-VS-ALTERNATIVAS-1310 — as 4 páginas /vs "alternativa a X" (Pictory, Synthesia, CapCut, OpusClip). Módulo PURO, sem import.
import { VS_ALTERNATIVE_LINKS, VS_ALT_REVIEWED_ISO } from '@/lib/seo/vsAlternatives1310'
import { BING_SEO_1510_LASTMOD_ISO, BING_SEO_1510_PATHS } from '@/lib/seo/bingSeo1510Paths' // KINEO-BING-SEO-1510
// KINEO-VS-NOVOS-1610 — Google Flow e Dreamina (molde das irmãs) e Arcads (molde do Ads). Módulo PURO, sem import.
import { VS_NOVOS_ENRICHED_PATHS, VS_NOVOS_LINKS, VS_NOVOS_REVIEWED_ISO } from '@/lib/seo/vsNovos1610'
// KINEO-GUIAS-IA-1610 — as guias /guides/<slug> do GPT (16/10) conferidas contra o código. Módulo PURO, sem import.
import { GUIAS_IA_PATHS, GUIAS_IA_REVIEWED_ISO } from '@/lib/seo/guiasIa1610Paths'
// KINEO-VS-RIVAIS-0311 — Revid, Crayo, AutoShorts, Faceless.video, Fliki e Zebracat, e as 4 relidas. Módulo PURO, sem import.
import { VS_RIVAIS_CHECKED_ISO, VS_RIVAIS_REFRESHED_PATHS, VS_RIVAL_LINKS } from '@/lib/seo/vsRivais0311'
import { SEO_LOTE_0112_LIGADAS_PATHS, seoLote0112Lastmod } from '@/lib/seo/seoLote0112' // KINEO-SEO-LOTE-0112 — só as páginas ligadas (dono 01/12, opção A)
import { LOTE_COMPRADOR_0612_DATE, loteComprador0612SitemapPaths } from '@/lib/seo/loteComprador0612' // KINEO-LOTE-COMPRADOR-0612 — 3 páginas atrás de chave própria (default OFF)
import { LOTE_COMPRADOR_TRIO2_0612_DATE, loteCompradorTrio2SitemapPaths } from '@/lib/seo/loteCompradorTrio20612' // KINEO-LOTE-COMPRADOR-TRIO2-0612 — 2º trio (en/de/es) atrás de chave própria (default OFF)
import { LOTE_COMPRADOR_FINAL6_0712_DATE, loteCompradorFinal6SitemapPaths } from '@/lib/seo/loteCompradorFinal60712' // KINEO-LOTE-COMPRADOR-FINAL6-0712 — 6 páginas finais do lote de 12 (en/de/fr/es) atrás de chave própria (default OFF)
import { LOTE_COMPRADOR_DE_FR_ES_6_0712_DATE, loteCompradorDeFrEs6SitemapPaths } from '@/lib/seo/loteCompradorDeFrEs60712' // KINEO-LOTE-COMPRADOR-DE-FR-ES-6-0712 — 6 novas páginas compradoras (2 de · 2 fr · 2 es) atrás de chave própria (default OFF)
import { LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_DATE, loteAlternativasDeFrEs6SitemapPaths } from '@/lib/seo/loteAlternativasDeFrEs60712' // KINEO-LOTE-ALTERNATIVAS-DE-FR-ES-6-0712 — 6 páginas de alternativa InVideo/CapCut (de/fr/es) atrás de chave própria (default OFF)
// KINEO-PAGINAS-UGC-2010 — AI UGC Ads (pilar EN/PT, gerador, 12 nichos) e Kit Black Friday (EN/PT). Módulo PURO, sem import.
import { PAGINAS_UGC_FORA_DO_MAPA, PAGINAS_UGC_PATHS, PAGINAS_UGC_REVIEWED_ISO, PAGINAS_UGC_TOUCHED_PATHS } from '@/lib/seo/paginasUgc2010'
import { FOTO_PRODUTO_PATH, FOTO_PRODUTO_REVIEWED_ISO } from '@/lib/growth/paginaFotoProduto2311' // KINEO-CITACOES-FLUXO-D11
import { CARTOON_CAST_REVIEWED_ISO, PAGINAS_KIDS_REVIEWED_ISO, paginasKidsSitemapPaths } from '@/lib/seo/paginasKidsCartoon2010' // KINEO-BEBE-QUE-FALA-2010 — as páginas do AI Kids Cartoon Stories (módulo puro)
import { KIDS_CARTOON_PAGES_LIVE } from '@/lib/kidsCartoon/kidsCartoon' // KINEO-BEBE-QUE-FALA-2010 — o interruptor das páginas (desligado = nenhuma URL)
import { BABY_PODCAST_PAGES_LIVE, babyPagesSitemapPaths } from '@/lib/kidsCartoon/babyPodcast' // KINEO-BEBE-QUE-FALA-2010 — as páginas do bebê-podcast (interruptor próprio)
import { standardFilm15Offer } from '@/lib/cinematic/standardFilmOffer0212'
import { PAGINAS_CITADAS_0511_PATHS, carimbaPaginasCitadas0511 } from '@/lib/seo/paginasCitadas0511' // KINEO-PAGINAS-CITADAS-0511 — as 6 páginas citadas, relidas em 05/11
import { FACE_SWAP_PATH, carimbaPaginasCitaveis1011, faceSwapNoMapa } from '@/lib/seo/paginasCitaveis1011' // KINEO-PAGINAS-CITAVEIS-1011 — página do rosto no vídeo + /ai-ugc-ads com bloco citável (10/11)
import { trafego2310Sitemap } from '@/lib/seo/trafego2310' // KINEO-TRAFEGO-2310 — public clear templates and Cartoon, reviewed 23/10
// KINEO-PAGINAS-IA-0111 — as 20 rotas novas de 01/11 (8 nichos, 10 do catálogo /for, 2 artigos de dinheiro). Módulo PURO, sem import.
import { PAGINAS_IA_0111_MONEY_PATHS, PAGINAS_IA_0111_REVIEWED_ISO } from '@/lib/seo/paginasIa0111Paths'
import { filtrarSitemapPorLingua } from '@/lib/seo/linguasPublicas0311' // KINEO-5-LINGUAS-0311 — o índice fala 5 línguas (en/de/es/pt/fr); as outras versões saem do mapa, não do ar
import { PHOTO_TO_VIDEO_PAGE_LIVE, PHOTO_TO_VIDEO_PATH, PHOTO_TO_VIDEO_REVIEWED_ISO } from '@/lib/seo/photoToVideo1012' // KINEO-PHOTO-TO-VIDEO-1012 — página pública /ai-photo-to-video (dono 10/12)
import { carimbaVirada2612 } from '@/lib/seo/viradaDoCredito2612' // KINEO-CREDITO-VITRINE-2612
import { applyGratisQueVende1012Lastmod } from '@/lib/seo/gratisQueVende1012Paths' // KINEO-GRATIS-QUE-VENDE-1012
import { applyGratisOnda2Chatgpt1012Lastmod } from '@/lib/seo/gratisOnda2Chatgpt1012Paths' // KINEO-GRATIS-ONDA2-CHATGPT-1012 — lastmod das superfícies com a nova frase-fonte do filme grátis

// #458 — SEO: sitemap so Google can discover and index every public page.
// The site had none, so search engines were barely crawling it — free organic
// traffic left on the table. Canonical domain = the live www host.
const BASE = 'https://www.usekineo.com'
// Advance this only when the public acquisition cluster materially changes.
// Using the request time for every URL makes lastModified meaningless.
//
// KINEO-ACQ-SPRINT-2026-07-29 — advanced from 2026-07-25. This is not a
// cosmetic bump; the cluster materially changed and the old date is now a lie
// that costs traffic.
//
// What changed: `site:usekineo.com` on 29/07 returns pages whose titles Google
// cached BEFORE the usekineo rename — "AI Avatar Studio — ShortsForgeAI",
// "From $11.90/mo". Neither string exists in this repo any more. The pages were
// fixed; Google simply has not re-crawled them. A frozen `lastModified` tells
// Google there is nothing new here, which is precisely the wrong signal when
// the whole problem is a stale cache. Search Console for the same day: 55
// indexed, 43 not, and 8 web-search clicks in the entire history of the site.
//
// `lastModified` is a hint, not a command — Google is free to ignore it. It is
// paired with an IndexNow submission (scripts/submit-indexnow.mjs), which Bing
// and Yandex DO act on quickly, and Bing is what backs ChatGPT search: the
// single best-converting acquisition source Kineo has measured (docs/growth,
// 23/07 — ChatGPT sent 4 signups and BOTH of the week's checkouts, Google sent
// 1 session and zero).
// KINEO-G1-2026-08-03 — advanced from 2026-07-29: new money-intent page
// (/make-money-clipping-with-ai) added to the cluster; paired with IndexNow.
// KINEO-ENGINE-SEO-2026-08-15 — advanced from 2026-08-03: the cluster gained
// six pages (/ai-video-generator hub + 5 engine pages). Same test the comment
// above sets — the cluster materially changed, so the old date is now a lie.
// KINEO-SEARCH-INTENT-2026-08-28 — advanced because the comparison cluster
// gained two real URLs (StoryShort and ShortsPilot) and the 13-tool roundup
// was materially refreshed from production Search Console demand.
// KINEO-B2B-PILOT-REVIEW-2026-09-03 — advanced because the public acquisition
// cluster gained a factual internal-evaluation handoff for business buyers.
// KINEO-AEO-SERIE-2026-09-06 — advanced because the cluster gained its first
// page about what happens AFTER a finished video (the season), the one thing
// answer engines could not cite from a page URL until now.
// KINEO-EDITOR-NO-MAPA-2026-09-07 — advanced because a real public page was
// missing from the map: /tools/editor answers 200 in production, indexable,
// no login, and was listed neither here nor in /llms.txt. A page crawlers
// could not reach becoming reachable IS a material change to the cluster.
// PROJETO-1-GOOGLE-2026-09-17 — advanced because the cluster gained 101 real pages
// (/ai-video-generator/for + 100 intent pages). Same test as every bump above:
// the cluster materially changed, so the old date would be a lie.
const LAST_MODIFIED = new Date('2026-09-17T05:00:00.000Z')
// KINEO-STUDIO-ADS-SELF-SERVE-2026-09-24 — /ads is new; it carries its own date instead of re-dating the cluster.
const ADS_DOOR_LAST_MODIFIED = new Date('2026-09-24T21:30:00.000Z')
// KINEO-MOTORES-GEO-2026-10-06 — as páginas de motor (hub, motores indexáveis e as 26 traduzidas) e as três de comparação
// revisadas nesta mudança levam a data REAL da revisão; o resto do cluster mantém a sua (não se re-data o que não mudou).
// E a régua "motor desligado não tem página indexável": motor pausado/oculto sai do mapa (a página responde noindex pelo
// layout do segmento) — mesma isIndexableEngineSlug do layout e do llms.txt.
const ENGINE_GEO_LAST_MODIFIED = new Date(`${ENGINE_GEO_REVIEWED_ISO}T12:00:00.000Z`)
const ENGINE_GEO_REVISED_PAGES = ['/ai-video-generator', '/models-pricing', '/kineo-vs-higgsfield', '/seedance-vs-veo-vs-kling']
// KINEO-GEO-RODADA2-2026-10-08 — as páginas que a rodada 2 mudou levam a data REAL dela (o resto do cluster mantém a sua):
// a página do Seedance 1.5 (o grátis e para quem, 1.5 × 2.5, filmes reais), os nichos com filme real da casa
// (NICHE_HOUSE_FILM_SLUGS) e o estudo, que leva a data da leitura da edição vigente (muda sozinha a cada edição nova).
const GEO_RODADA2_LAST_MODIFIED = new Date(`${GEO_RODADA2_REVIEWED_ISO}T12:00:00.000Z`)
const LOTE1_LAST_MODIFIED = new Date(`${LOTE1_REVIEWED_ISO}T12:00:00.000Z`) // KINEO-PAGINAS-LOTE1-2026-10-12
const PAGINAS_IA_0111_LAST_MODIFIED = new Date(`${PAGINAS_IA_0111_REVIEWED_ISO}T12:00:00.000Z`) // KINEO-PAGINAS-IA-0111
// KINEO-GEO-RODADA3-2026-10-08 — as páginas que SÓ a rodada 3 mudou levam a data real dela (carimbo posterior ao da rodada 2, no
// mesmo dia); as que a rodada 2 já carimbou hoje (Seedance 1.5, nichos com filme) seguem com o carimbo dela.
const GEO_RODADA3_LAST_MODIFIED = new Date(GEO_RODADA3_LAST_MODIFIED_ISO)
const STATE_STUDY_PATH = '/state-of-ai-shorts-2026'
const STATE_STUDY_LAST_MODIFIED = new Date(STATE_HEADLINE.measuredAt)

export default function sitemap(): MetadataRoute.Sitemap {
  return carimbaVirada2612(mapaDatado()) // KINEO-CREDITO-VITRINE-2612 — quem muda na virada do crédito leva o dia dela
}

function mapaDatado(): MetadataRoute.Sitemap {
  const entries = applyGratisOnda2Chatgpt1012Lastmod(applyGratisQueVende1012Lastmod(applyShortFilmSealLastmod(sitemapEntries())))
  const fluxReview = new Date(CITATION_FILM_REVIEW_LASTMOD)
  const reviewed1012 = new Set([
    '/ai-video-generator/seedance',
    '/gerador-de-shorts-gratis',
    '/text-to-video-shorts',
    '/free-ai-shorts/horror',
    '/ai-kids-cartoon-videos',
    '/ai-ugc-ads',
    '/how-much-do-instagram-reels-pay',
    '/ai-video-generator/kling-4',
  ])
  const geminiComparisonPaths = new Set([
    '/best-ai-shorts-generators',
    '/faceless-video-generator',
    '/free-ai-shorts/cartoon',
    '/ai-video-generator/for/story-videos',
    '/vs',
  ])
  const geminiComparisonReview = new Date('2026-12-11T02:50:00.000Z')
  const withFlux = entries.map(entry => {
    const path = new URL(entry.url).pathname
    if (geminiComparisonPaths.has(path)) {
      return entry.lastModified && new Date(entry.lastModified) >= geminiComparisonReview
        ? entry : { ...entry, lastModified: geminiComparisonReview }
    }
    if (path === '/text-to-video-shorts') {
      const reviewed = new Date('2026-12-13T17:15:00.000Z')
      return entry.lastModified && new Date(entry.lastModified) >= reviewed ? entry : { ...entry, lastModified: reviewed }
    }
    if (reviewed1012.has(path)) {
      const review = new Date(path === '/how-much-do-instagram-reels-pay' ? '2026-12-10T17:55:00.000Z' : '2026-12-10T12:00:00.000Z')
      return entry.lastModified && new Date(entry.lastModified) >= review ? entry : { ...entry, lastModified: review }
    }
    if (!CITATION_FILM_REVIEW_PATHS.has(path)) return entry
    const previous = entry.lastModified ? new Date(entry.lastModified) : null
    return previous && previous >= fluxReview ? entry : { ...entry, lastModified: fluxReview }
  })
  return applySeoP1Updated0612Lastmod(applyChatgptCita0712Lastmod(withFlux))
}

function applyShortFilmSealLastmod(entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  if (!standardFilm15Offer(15, '9:16')) return entries
  const paths = new Set([
    ...PAGINAS_CITADAS_0511_PATHS,
    ...CITATION_TOOL_DRAFT_SLUGS.map(intentPagePath),
    '/pricing',
    '/ai-video-generator/seedance/fr',
    '/ai-video-generator/seedance/de',
    '/ai-video-generator/for/story-videos',
    '/alternatives/runwayml',
  ])
  const editorialPaths = new Set([
    '/claude-connector',
    '/arena',
    '/seedance-vs-veo-vs-kling',
    '/ai-video-generator/for/story-videos',
    '/ai-video-generator/free-script-to-faceless-video',
    '/vs/invideo-alternatives-faceless-shorts',
    '/ai-video-generator/faceless-shorts-under-30',
    '/ai-video-generator/horror-story-60-seconds',
  ])
  const sealReviewed = new Date('2026-12-02T12:00:00.000Z')
  const editorialReviewed = new Date('2026-12-03T03:00:00.000Z')
  const tableReviewed = new Date('2026-12-03T08:23:00.000Z')
  const tablePaths = new Set([
    '/models-pricing',
    '/ai-video-generator/seedance',
    '/ai-video-generator/seedance/fr',
    '/ai-video-generator/seedance/de',
    '/ai-video-generator/for/story-videos',
    '/alternatives/runwayml',
  ])
  return entries.map(entry => {
    const path = new URL(entry.url).pathname
    // BING-FACELESS-2812 — só ela mudou de texto; as páginas que ganharam um link para ela guardam a data da própria revisão.
    const reviewed = path === '/faceless-video-generator' ? new Date('2026-12-28T04:45:00Z') : [
      '/ai-video-generator', '/ai-video-generator/for/text-to-video',
      '/ai-video-generator/for/story-videos', '/faceless-video-generator',
      '/text-to-video-shorts', '/free-ai-shorts/cartoon', '/free-ai-shorts/horror',
      '/ai-kids-cartoon-videos', '/faceless-youtube-shorts-generator',
      '/cheapest-ai-shorts-maker', '/shorts-money-calculator', '/how-much-do-youtube-shorts-pay',
    ].includes(path) ? new Date('2026-12-14T21:59:00Z') : tablePaths.has(path) ? tableReviewed : editorialPaths.has(path) ? editorialReviewed : paths.has(path) ? sealReviewed : null
    if (!reviewed) return entry
    const previous = entry.lastModified ? new Date(entry.lastModified) : null
    return previous && previous >= reviewed ? entry : { ...entry, lastModified: reviewed }
  })
}

function sitemapEntries(): MetadataRoute.Sitemap {
  const routes: { path: string; priority: number; freq: 'daily' | 'weekly' | 'monthly' }[] = [
    { path: '', priority: 1.0, freq: 'daily' },
    // KINEO-VITRINE-FILMES-2610 — per-film consent checked in /made-with-kineo/sitemap.xml.
    ...['/made-with-kineo', '/pt/made-with-kineo', '/es/made-with-kineo'].map(path => ({ path, priority: 0.8, freq: 'daily' as const })),
    { path: '/pricing', priority: 0.9, freq: 'weekly' },
    { path: '/business-video-ads', priority: 0.9, freq: 'weekly' },
    { path: '/business', priority: 0.9, freq: 'weekly' }, // KINEO-BUSINESS-84-2026-10-09 — plano Business (anúncios de produto)
    // KINEO-STUDIO-ADS-SELF-SERVE-2026-09-24 — Studio Ads (make your own ad with your photos, clips and logo).
    // Listed only when NEXT_PUBLIC_ADS_PASS_LIVE=1 (inlined at build): closed, the page says "Opens soon" and is
    // noindex, and a map entry would point crawlers at a page with nothing to buy.
    ...(adsPassLive() ? [{ path: '/ads', priority: 0.8, freq: 'weekly' as const }] : []),
    { path: '/viral-now', priority: 0.9, freq: 'daily' },
    // KINEO-WALL-2026-08-03 — public proof board (Shorts users actually
    // published). Daily/0.9 like /viral-now: same profile — a page whose whole
    // value is that it changed since yesterday.
    { path: '/wall', priority: 0.9, freq: 'daily' },
    // KINEO-SCRIPT-LIBRARY-2026-08-03 — hub for the ~572 public /v/[id] script
    // pages that were orphaned (no hub, no internal links, 8 search clicks in
    // site history). The per-vertical shelves are appended below.
    ...(CUSTOMER_VIDEO_PUBLIC_SURFACE_ENABLED
      ? [{ path: '/scripts', priority: 0.9, freq: 'daily' as const }]
      : []),
    // PUSH #92 — removed leftover `{ path: '/pt', priority: 0.9, freq:
    // 'weekly' }` entry: it contradicted the English-only decision recorded
    // in the comments below (KINEO-2026-07-25) — every other PT/ES sitemap
    // entry had already been pulled, this one was missed.
    { path: '/free-script-generator', priority: 0.8, freq: 'weekly' },
    { path: '/tools', priority: 0.9, freq: 'weekly' },
    // KINEO-EDITOR-NO-MAPA-2026-09-07 — /tools/editor (trim, resize, speed, remove
    // audio, on-screen text; runs in the browser, no account) answered 200 in
    // production and was absent from this map and from /llms.txt. Fourth time the
    // house shipped a page without a surface (memória: peça-sem-superfície). 0.8
    // weekly like the sibling free tools (/free-hook-generator, /youtube-shorts-
    // script-timer); the hub /tools stays the 0.9 head of the cluster.
    { path: '/tools/editor', priority: 0.8, freq: 'weekly' },
    { path: '/comment-to-video', priority: 0.8, freq: 'weekly' },
    { path: '/product-to-video-script', priority: 0.8, freq: 'weekly' },
    { path: '/business-video-content-plan', priority: 0.8, freq: 'weekly' },
    { path: '/client-video-brief-generator', priority: 0.9, freq: 'weekly' },
    { path: '/business-pilot-review', priority: 0.8, freq: 'weekly' },
    { path: '/real-estate-video-maker', priority: 0.8, freq: 'weekly' },
    { path: '/free-hook-generator', priority: 0.8, freq: 'weekly' },
    { path: '/youtube-shorts-title-generator', priority: 0.8, freq: 'weekly' },
    { path: '/youtube-shorts-script-timer', priority: 0.8, freq: 'weekly' },
    { path: '/viral-score', priority: 0.8, freq: 'weekly' },
    // KINEO-AVATAR-FORA-2026-09-28 — /ai-avatar sai do sitemap enquanto o Avatar está fora do catálogo público
    // (a página responde com robots noindex); volta com AVATAR_PUBLIC=true.
    ...(AVATAR_PUBLIC ? [{ path: '/ai-avatar', priority: 0.8, freq: 'weekly' as const }] : []),
    { path: '/partners', priority: 0.8, freq: 'weekly' },
    { path: '/agencies', priority: 0.8, freq: 'weekly' }, // KINEO-AGENCIAS-2026-10-13 — programa de agências (revenda do Business)
    { path: '/youtube-shorts-from-topic', priority: 0.9, freq: 'weekly' },
    { path: '/text-to-video-shorts', priority: 0.9, freq: 'weekly' },
    { path: '/cheapest-ai-shorts-maker', priority: 0.8, freq: 'weekly' },
    // KINEO-MODELS-PRICING-2026-09-02 — o ativo que Runway (academy/models-pricing)
    // e Higgsfield (~70 modelos em creditos/5s) tem e nos nao tinhamos: preco por
    // motor, aberto, sem login. Diferencial: precificado por FILME pronto.
    { path: '/models-pricing', priority: 0.9, freq: 'weekly' },
    { path: '/ai-shorts-without-filming', priority: 0.8, freq: 'weekly' },
    // #289 — cluster 'talking characters / lip sync'. Prioridade 0.9 porque é
    // a única página que vende algo que NENHUM dos 27 concorrentes de
    // /alternatives faz (diálogo com lip sync alternando com narração), e
    // porque a intenção de quem busca isso é de compra, não de pesquisa.
    { path: '/ai-video-with-talking-characters', priority: 0.9, freq: 'weekly' },
    // KINEO-CEO-HOUR-2026-08-17 (#1) — captura de 'ai video upscaler/enhancer'
    { path: '/ai-video-upscaler', priority: 0.8, freq: 'weekly' },
    // KINEO-SEO-2026-08-18 — captura de 'ai image generator' / 'ai voice
    // generator' (paginas irmas do upscaler, mesma rodada de SEO do fundador)
    { path: '/ai-image-generator', priority: 0.8, freq: 'weekly' },
    { path: '/ai-voice-generator', priority: 0.8, freq: 'weekly' },
    { path: '/faceless-channel-ideas', priority: 0.8, freq: 'weekly' },
    { path: '/free-ai-shorts-generator', priority: 0.9, freq: 'weekly' },
    // AQUISICAO 5 (14/08) — portas PT/ES da mesma ferramenta [KINEO-PORTAS-INTL-2026-08-14]
    { path: '/gerador-de-shorts-gratis', priority: 0.9, freq: 'weekly' },
    { path: '/generador-de-shorts-gratis', priority: 0.9, freq: 'weekly' },
    { path: '/faceless-video-generator', priority: 0.9, freq: 'weekly' },
    { path: '/free-ai-shorts', priority: 0.8, freq: 'weekly' },
    { path: '/alternatives', priority: 0.8, freq: 'weekly' },
    // AEO/GEO — citable fact sheet for AI answer engines (linked in public/llms.txt).
    { path: '/facts', priority: 0.7, freq: 'weekly' },
    // KINEO-ACQ5-2026-07-24 (PUSH #87) — English acquisition surfaces:
    // interactive tool, data study, embeddable widget.
    // KINEO-2026-07-25 — PT/ES clusters pulled from the sitemap: audience is
    // entirely outside Brazil, site is English-only (the /es + /pt page files
    // stay on disk but are no longer surfaced or indexed).
    { path: '/niche-picker', priority: 0.9, freq: 'weekly' },
    { path: '/state-of-ai-shorts-2026', priority: 0.8, freq: 'weekly' },
    // KINEO-BENCHMARK-MOTORES-2026-09-23 — página de dados irmã do estudo: filmes, pessoas e mediana por motor
    // (lib/engineBenchmarkStats), revalidada 1x/dia. Mesma prioridade da /state-of-ai (a 2ª mais citada).
    { path: '/seedance-vs-veo-vs-kling', priority: 0.8, freq: 'weekly' },
    { path: '/widget', priority: 0.7, freq: 'weekly' },
    // KINEO-SEO-SPRINT-2026-07-25 — high-demand money/monetization + roundup cluster.
    { path: '/best-ai-shorts-generators', priority: 0.9, freq: 'weekly' },
    { path: '/how-much-do-youtube-shorts-pay', priority: 0.9, freq: 'weekly' },
    // KINEO-CITACOES-DINHEIRO-1311 [dono 13/11: "faz alguma task em citações, quero aumentar o número de pessoas no site"] — irmãs da página que o Bing mais traz (89 visitas em 7 dias)
    { path: '/how-much-does-tiktok-pay', priority: 0.9, freq: 'weekly' },
    { path: '/how-much-do-instagram-reels-pay', priority: 0.9, freq: 'weekly' },
    { path: '/youtube-shorts-rpm-by-niche', priority: 0.9, freq: 'weekly' },
    { path: '/shorts-money-calculator', priority: 0.8, freq: 'weekly' },
    { path: '/can-you-monetize-ai-videos', priority: 0.8, freq: 'weekly' },
    { path: '/tiktok-vs-youtube-shorts-monetization', priority: 0.8, freq: 'weekly' },
    // PUSH #96 — keyword-gap cluster: two format pages, a broad pipeline hub and
    // the top-of-funnel entry point that feeds them. Priorities mirror comparable
    // existing entries: generator/hub pages at 0.9 (like /faceless-video-generator
    // and /how-much-do-youtube-shorts-pay), the informational guides at 0.8 (like
    // /faceless-channel-ideas and /can-you-monetize-ai-videos).
    { path: '/reddit-story-video-generator', priority: 0.9, freq: 'weekly' },
    { path: '/brainrot-video-generator', priority: 0.8, freq: 'weekly' },
    { path: '/youtube-automation', priority: 0.9, freq: 'weekly' },
    { path: '/how-to-start-a-faceless-youtube-channel', priority: 0.8, freq: 'weekly' },
    // KINEO-CASE-STUDY-2026-07-31 — pagina de PROVA (nao keyword fina): canal real no
    // Autopilot com numeros semanais, linkada do rodape da home. daily porque o conteudo
    // muda toda semana e queremos recrawl rapido.
    { path: '/youtube-automation-case-study', priority: 0.9, freq: 'daily' },
    // KINEO-G1-2026-08-03 (docs/PESQUISA-CONCORRENTES-2026-08-03.md) — EARN-angle
    // money-intent page: "make money clipping with AI" connects the pay-per-view
    // clipping economy to the pipeline. 0.9 like the other money pages.
    { path: '/make-money-clipping-with-ai', priority: 0.9, freq: 'weekly' },
    // KINEO-CHATGPT-INTENT-2026-08-10 (docs/SPRINT-2026-08-10.md, seção 3) —
    // `chatgpt` passou o `taaft` como maior canal EXTERNO de entrada (09/08:
    // 13 x 4), medido nas colunas de primeiro toque de `profiles`. Todo o
    // cluster existente fala com quem BUSCA um gerador; ninguém falava com
    // quem chega de dentro do ChatGPT já com um roteiro na mão. 0.9 como as
    // outras cabeças de cluster de intenção (/youtube-shorts-from-topic,
    // /text-to-video-shorts), não 0.8, porque é entrada de canal nº1.
    { path: '/chatgpt-to-youtube-shorts', priority: 0.9, freq: 'weekly' },
    // KINEO-PASTE-PAGE-2026-09-07 — /chatgpt subiu em produção respondendo 200
    // e NÃO entrou aqui. Página viva fora do mapa mede zero, e é a terceira vez
    // que a casa comete o mesmo erro de forma (memória: peça-sem-superfície).
    // Ela é a porta assistente-agnóstica — o prompt para colar em qualquer IA e
    // a caixa para colar o roteiro de volta, canal `paste_page` —, enquanto a
    // irmã acima é a guia longa de quem já chega com o roteiro pronto. 0.9 como
    // ela: chatgpt.com são 57% dos cadastros externos dos últimos 14 dias.
    { path: '/chatgpt', priority: 0.9, freq: 'weekly' },
    // KINEO-MCP-CLAUDE-2026-09-29 — a documentação pública do conector da Kineo
    // no Claude (URL exigida pelo Connectors Directory). Página viva fora do
    // mapa mede zero (peça-sem-superfície).
    { path: '/claude-connector', priority: 0.7, freq: 'monthly' },
    // KINEO-NO-CLAUDE-0911 — "Kineo dentro do Claude e do ChatGPT" (conector Kineo Studio, filme feito na conta da pessoa).
    { path: '/kineo-in-claude', priority: 0.8, freq: 'weekly' },
    { path: '/how-to-make-ai-videos-in-claude', priority: 0.8, freq: 'weekly' }, // GUIA-CLAUDE-2512
    // KINEO-B2B-BULK-2026-08-27 — the checkout and four approved one-time
    // agency packs existed without a single public caller. This is the first
    // indexable door for freelancers, agencies and businesses buying batches.
    // KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — com os pacotes fechados a página redireciona para /business: sai do mapa.
    ...(BULK_PACKS_PUBLIC ? [{ path: '/ai-shorts-for-agencies', priority: 0.9, freq: 'weekly' as const }] : []),
    // KINEO-AEO-SERIE-2026-09-06 — the season (next episodes written after a
    // finished film) fired for 28 people in 24h and had no public page; answer
    // engines cite page URLs, not /llms.txt. 0.9: it is the differentiator.
    { path: '/ai-shorts-series', priority: 0.9, freq: 'weekly' },
    // KINEO-B2B-SCOPE-2026-09-02 — portable, machine-readable product scope
    // for the buyer or approver. It is a factual brief, not a contract or a
    // lead event; only an explicit move to an existing human surface is measured.
    ...(BULK_PACKS_PUBLIC ? [{ path: '/agency-production-scope.txt', priority: 0.7, freq: 'monthly' as const }] : []), // KINEO-PAGINAS-QUE-VENDEM-2026-10-12
    // KINEO-B2B-VENDOR-EVALUATION-2026-09-03 — a neutral, downloadable
    // procurement worksheet. A crawler GET/download is never treated as a
    // person; commercial measurement starts only after an attributed signup.
    { path: '/short-form-video-vendor-evaluation.csv', priority: 0.7, freq: 'monthly' },
    // KINEO-TRUST-CENTER-2026-08-27 — a young domain needs one canonical
    // verification surface for operator, payments, privacy and commercial
    // rights. This is an objection page, not an invented social-proof page.
    { path: '/trust', priority: 0.8, freq: 'monthly' },
    // KINEO-ENGINE-SEO-2026-08-15 (docs/SPRINT-2026-08-15-10H.md, seção 5) —
    // desde 15/08 a home vende pelos NOMES dos motores e o site não tinha uma
    // única página mirando esses nomes, que são o cluster mais disputado da
    // categoria ("free AI video generator — Veo / Kling / Seedance"). O hub em
    // 0.9 como as outras cabeças de cluster de intenção; as 5 páginas de motor
    // são acrescentadas logo abaixo em 0.9 (são elas que casam com a busca).
    { path: '/ai-video-generator', priority: 0.9, freq: 'weekly' },
    // KINEO-REVIEWS-2026-08-24 — a resposta para "is Kineo legit / Kineo
    // reviews", a pergunta pré-compra que toda LLM recebe. 0.8 como as outras
    // páginas de objeção (/can-you-monetize-ai-videos).
    { path: '/reviews', priority: 0.8, freq: 'weekly' },
    // KINEO-SORA-MIGRATION-2026-08-24 — o Sora foi DESCONTINUADO (API morre
    // 24/09/2026, fonte OpenAI). População inteira migrando com prazo; 0.9
    // porque é cabeça de cluster de intenção com relógio correndo.
    { path: '/sora-alternative', priority: 0.9, freq: 'weekly' },
    // KINEO-AQUISICAO-25/08 — as 5 páginas novas da noite. A /arena entra em
    // 0.9: é a única superfície do mercado que compara motores com RENDER REAL
    // do mesmo pipeline, e é a que as LLMs citam quando perguntam "qual modelo
    // de vídeo é melhor". As de intenção quente (robô, Rewards, comparação com
    // o concorrente) ficam em 0.8-0.9.
    { path: '/arena', priority: 0.9, freq: 'weekly' },
    { path: '/kineo-vs-higgsfield', priority: 0.8, freq: 'weekly' },
    { path: '/tiktok-creator-rewards-videos', priority: 0.9, freq: 'weekly' },
    { path: '/ai-robot-video-generator', priority: 0.8, freq: 'weekly' },
    // KINEO-OMNI-FORA-2026-10-12 — /omni-flash-vs-sora saiu do mapa: virou 301 para /sora-alternative (next.config.js).
    { path: '/terms', priority: 0.2, freq: 'monthly' },
    { path: '/privacy', priority: 0.2, freq: 'monthly' },
  ]
  // KINEO-PORTAS-16-LINGUAS-2026-09-20 — 13 portas novas da ferramenta grátis (fr/de/it/nl/pl/tr/ru/uk/ar/ur/hi/id/vi),
  // mesma prioridade das irmãs en/pt/es: é a página que mais converte cadastro vindo do ChatGPT.
  for (const l of FREE_SHORTS_LANGS) {
    routes.push({ path: `/free-shorts-generator/${l.code}`, priority: 0.9, freq: 'weekly' })
  }
  for (const slug of ENGINE_SLUGS) {
    routes.push({ path: `/ai-video-generator/${slug}`, priority: 0.9, freq: 'weekly' })
  }
  // KINEO-MOTORES-16-LINGUAS-2026-09-21 — as 3 páginas de motor que vendem, em 13 línguas (T1 do plano da semana).
  for (const slug of LOCALIZED_ENGINE_SLUGS) for (const lang of ENGINE_LANG_CODES) {
    routes.push({ path: `/ai-video-generator/${slug}/${lang}`, priority: 0.8, freq: 'weekly' })
  }
  // PROJETO 1 — GOOGLE: hub 0.9 (cabeça do cluster), páginas 0.8 (mesmo perfil de /free-ai-shorts e /alternatives).
  routes.push({ path: INTENT_HUB_PATH, priority: 0.9, freq: 'weekly' })
  for (const slug of INTENT_SLUGS) {
    routes.push({ path: intentPagePath(slug), priority: 0.8, freq: 'weekly' })
  }
  routes.push({ path: '/ai-video-generator/kling-4', priority: 0.8, freq: 'weekly' })
  if (faceSwapNoMapa()) routes.push({ path: FACE_SWAP_PATH, priority: 0.8, freq: 'weekly' }) // KINEO-PAGINAS-CITAVEIS-1011 — a porta pública do rosto no vídeo, só com troca aberta (senão a página é noindex); lastmod pelo carimbo do return
  // /ai-halloween-video continua abrindo, mas só volta ao mapa na próxima temporada.
  const engineNoIndex = ENGINE_SLUGS.filter((slug) => !isIndexableEngineSlug(slug)).map((slug) => `/ai-video-generator/${slug}`)
  const engineGeoRevised = new Set([
    ...ENGINE_GEO_REVISED_PAGES,
    ...ENGINE_SLUGS.filter((slug) => isIndexableEngineSlug(slug)).map((slug) => `/ai-video-generator/${slug}`),
    ...LOCALIZED_ENGINE_SLUGS.flatMap((slug) => ENGINE_LANG_CODES.map((lang) => `/ai-video-generator/${slug}/${lang}`)),
  ])
  // KINEO-GEO-RODADA2-2026-10-08 — a página do Seedance 1.5 revisada hoje (só enquanto indexável: motor pausado sai do mapa).
  // Derivada de ENGINE_SLUGS, como as linhas acima: há guardiões que executam este sitemap com o catálogo simulado só com
  // ENGINE_SLUGS (sem isIndexableEngineSlug) — a função só é chamada para um slug que existe.
  const geoRodada2Revised = new Set(ENGINE_SLUGS.filter((slug) => slug === 'seedance' && isIndexableEngineSlug(slug)).map((slug) => `/ai-video-generator/${slug}`))
  // KINEO-GEO-RODADA3-2026-10-08 — o tempo medido entrou em toda página de motor indexável e nas traduzidas (a do Seedance 1.5 fica
  // com o carimbo da rodada 2, decidido acima), mais as páginas estáticas da rodada. Mesma derivação de ENGINE_SLUGS das linhas acima.
  const geoRodada3Revised = new Set([
    ...GEO_RODADA3_STATIC_PATHS,
    ...ENGINE_SLUGS.filter((slug) => isIndexableEngineSlug(slug)).map((slug) => `/ai-video-generator/${slug}`),
    ...LOCALIZED_ENGINE_SLUGS.flatMap((slug) => ENGINE_LANG_CODES.map((lang) => `/ai-video-generator/${slug}/${lang}`)),
  ])
  const staticEntries = routes.filter((r) => !engineNoIndex.some((p) => r.path === p || r.path.startsWith(`${p}/`))).map((r) => ({
    url: `${BASE}${r.path}`,
    // KINEO-CITACOES-0911 — datas das mudanças materiais já publicadas; não a data da leitura.
    // /pricing: e31d52c09 (06/11); Kling 4: 4aba8a177 (02/11). Não altera as seis páginas em teste.
    lastModified: r.path === '' ? new Date('2026-12-12T23:07:00-03:00')
      : r.path === '/pricing' ? new Date('2026-11-06T18:40:25.000Z')
      : r.path === '/chatgpt' ? new Date('2026-12-10T22:05:00-03:00')
      : ['/tools', '/ai-video-upscaler'].includes(r.path) ? new Date('2026-12-06T22:41:00.000Z')
      : r.path === '/ai-video-generator/kling-4' ? new Date('2026-11-02T15:25:13.000Z')
      : [
          '/how-much-do-youtube-shorts-pay',
          '/how-much-do-instagram-reels-pay',
          '/youtube-shorts-rpm-by-niche',
          '/kineo-in-claude',
          '/best-ai-shorts-generators',
          '/seedance-vs-veo-vs-kling',
        ].includes(r.path) ? new Date('2026-12-30T00:00:00-03:00')
      : CITATION_TOOL_DRAFT_SLUGS.some(slug => r.path === intentPagePath(slug)) ? new Date('2026-11-24T12:00:00.000Z')
      : CITATION_DRAFT_SLUGS.some(slug => r.path === intentPagePath(slug)) ? new Date(`${CITATION_PAGES_REVIEWED_ISO}T12:00:00.000Z`)
      : r.path.endsWith('/made-with-kineo') ? new Date('2026-10-26T00:00:00.000Z') : r.path === '/ads' ? ADS_DOOR_LAST_MODIFIED
      : ['/business-video-ads', '/sora-alternative'].includes(r.path)
      ? new Date('2026-09-24T13:51:19.000Z') : geoRodada2Revised.has(r.path) ? GEO_RODADA2_LAST_MODIFIED : geoRodada3Revised.has(r.path) ? GEO_RODADA3_LAST_MODIFIED : r.path === STATE_STUDY_PATH ? STATE_STUDY_LAST_MODIFIED : engineGeoRevised.has(r.path) ? ENGINE_GEO_LAST_MODIFIED : LAST_MODIFIED,
    changeFrequency: r.freq,
    priority: r.priority,
  }))
  if (ROUNDUP_TEXT_RELEASE === 'public') {
    const roundup = staticEntries.find(entry => entry.url === BASE + ROUNDUP_TEXT_PATH)
    const reviewed = new Date(ROUNDUP_TEXT_LASTMOD)
    if (roundup && roundup.lastModified < reviewed) roundup.lastModified = reviewed
  }
  carimbaPaginasUgc2010(staticEntries) // KINEO-PAGINAS-UGC-2010 — home, /pricing e /ads ganharam link para as páginas novas
  if (SHORTS_TOP_RELEASE === 'public') {
    const shorts = staticEntries.find(entry => entry.url === BASE + SHORTS_TOP_PATH)
    const reviewed = new Date(SHORTS_TOP_LASTMOD)
    if (shorts && shorts.lastModified < reviewed) shorts.lastModified = reviewed
  }
  staticEntries.push({
    url: `${BASE}/do-shorts-count-toward-4000-watch-hours`,
    lastModified: new Date('2026-11-17T00:00:00Z'),
    changeFrequency: 'monthly',
    priority: 0.8,
  })
  // KINEO-PAGINAS-IA-0111 — os 2 artigos de dinheiro entram aqui (mesmo perfil de /how-much-do-youtube-shorts-pay); as 10 do
  // catálogo /for já vieram de INTENT_SLUGS e os 8 nichos vêm de NICHE_SLUGS logo abaixo (essas 18 levam o carimbo do cluster
  // claro de trafego2310Sitemap, selado por scripts/test-trafego-index-2310.mjs). URL nova no sitemap = o cron do IndexNow avisa o
  // Bing na 1ª execução depois do deploy.
  for (const path of PAGINAS_IA_0111_MONEY_PATHS) {
    staticEntries.push({ url: `${BASE}${path}`, lastModified: PAGINAS_IA_0111_LAST_MODIFIED, changeFrequency: 'weekly', priority: 0.9 })
  }
  // #478 — programmatic SEO niche landing pages (/free-ai-shorts/[niche]).
  const nicheEntries = NICHE_SLUGS.map((slug) => ({
    url: `${BASE}/free-ai-shorts/${slug}`,
    lastModified: NICHE_HOUSE_FILM_SLUGS.includes(slug) ? GEO_RODADA2_LAST_MODIFIED : LAST_MODIFIED, // KINEO-GEO-RODADA2-2026-10-08
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))
  // #482 — comparison / "X alternative" SEO pages (/alternatives/[competitor]).
  // KINEO-PAGINAS-LOTE1-2026-10-12 — os 7 nichos do lote 1 nascem com a data do lote (a linha acima fica intacta para os 30
  // de antes); as 3 páginas de intenção entram logo abaixo.
  for (const e of nicheEntries) {
    if (LOTE1_NICHE_SLUG_LIST.some((slug) => e.url === `${BASE}/free-ai-shorts/${slug}`)) e.lastModified = e.url === `${BASE}/free-ai-shorts/cartoon` ? new Date(`${CARTOON_ANSWER_REVIEWED_ISO}T12:00:00.000Z`) : LOTE1_LAST_MODIFIED
  }
  const lote1Entries = LOTE1_LANDING_PATH_LIST.map((path) => ({
    url: `${BASE}${path}`,
    lastModified: path === '/ai-short-film-generator' ? new Date(`${SHORT_FILM_REVIEWED_ISO}T22:15:00.000Z`) : LOTE1_LAST_MODIFIED,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))
  const altEntries = COMPETITOR_SLUGS.map((slug) => ({
    url: `${BASE}/alternatives/${slug}`,
    lastModified: slug === 'quso' ? '2026-07-21' : GEO_RODADA3_ALTERNATIVE_SLUGS.includes(slug) ? GEO_RODADA3_LAST_MODIFIED : LAST_MODIFIED, // KINEO-GEO-RODADA3-2026-10-08
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))
  // KINEO-2026-07-25 — Portuguese /pt/[slug] pages removed from the sitemap:
  // audience is entirely outside Brazil, site is English-only.
  const exampleEntries = PUBLIC_EXAMPLES.map((example) => ({
    url: `${BASE}/examples/${example.slug}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }))
  // KINEO-VS-2026-07-26 — the /vs comparison cluster. Appended after every
  // existing block so nothing above is reordered. Only the CANONICAL slugs are
  // listed: the reverse-order aliases (/vs/submagic-vs-opus-clip) resolve and
  // forward to their canonical URL, but they are noindexed by design and must
  // never appear here.
  // Priority 0.8 matches /alternatives/[competitor], the closest existing
  // commercial-intent cluster; the hub gets 0.7, matching /facts and the
  // example pages rather than the 0.9 reserved for money-page heads.
  const vsEntries = [
    {
      url: `${BASE}/vs`,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    },
    ...CANONICAL_SLUGS.map((slug) => ({
      url: `${BASE}/vs/${slug}`,
      lastModified: LAST_MODIFIED,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ]
  // KINEO-SCRIPT-LIBRARY-2026-08-03 — one shelf per vertical. Kept synchronous
  // on purpose: making sitemap() async to count scripts per shelf would put a
  // Supabase round-trip on the sitemap's critical path. A shelf that is still
  // thin renders with robots:noindex of its own accord (the page decides), and
  // self-corrects the moment it clears the threshold — the sitemap listing it
  // early costs nothing, while a DB outage that empties the sitemap would.
  // Customer shelves stay absent during the privacy lockdown. The one
  // exception is /scripts/space: it is a founder-authored static answer with
  // zero customer rows and zero Supabase reads, so it remains safely public.
  const publicScriptShelfSlugs = CUSTOMER_VIDEO_PUBLIC_SURFACE_ENABLED ? SCRIPT_VERTICAL_SLUGS : ['space']
  const scriptShelfEntries = publicScriptShelfSlugs.map((slug) => ({
    url: `${BASE}/scripts/${slug}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }))
  return carimbaPaginasCitaveis1011(carimbaPaginasCitadas0511(filtrarSitemapPorLingua(trafego2310Sitemap(carimbaBingSeo1510([ // KINEO-5-LINGUAS-0311 (filtro por fora) · KINEO-BING-SEO-1510 — lastmod das páginas tocadas (ver carimbaBingSeo1510)
    {
      url: `${BASE}/alternatives/runwayml`,
      lastModified: new Date('2026-11-10T12:00:00.000Z'),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    },
    {
      url: `${BASE}/ai-video-generator/for/story-videos`,
      lastModified: new Date(STORY_VIDEO_UPDATED),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    },
    // Reviewed film-cost pages. The existing canonical deduplication keeps the newer date.
    ...['/models-pricing', '/ai-video-generator/complete-60-second-shorts-cost'].map(path => ({
      url: `${BASE}${path}`,
      lastModified: new Date('2026-11-08T12:00:00.000Z'),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...effectSitemapEntries(),
    // House portfolio: discoverable only while the public page is enabled.
    // Its own review date must not re-date the unrelated acquisition pages.
    ...(SHOWCASE_PUBLIC ? [{
      url: `${BASE}/showcase`,
      lastModified: new Date('2026-10-01T00:00:00.000Z'),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }] : []),
    ...ADS_COMPARISONS.map(({ slug }) => ({
      url: `${BASE}${adsComparisonPath(slug)}`,
      lastModified: ADS_SEGMENTS_UPDATED,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // Por ramo: só entra a página que já tem um anúncio de exemplo. As outras continuam abrindo e voltam sozinhas quando ganharem o delas.
    ...ADS_SEGMENTS.filter((s) => approvedSegmentExample(s.exampleVideoUrl)).map(({ slug }) => ({
      url: `${BASE}${adsSegmentPath(slug)}`,
      lastModified: ADS_SEGMENTS_UPDATED,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...staticEntries,
    ...nicheEntries,
    ...lote1Entries,
    ...altEntries,
    ...exampleEntries,
    ...vsEntries,
    ...scriptShelfEntries,
    // CITACOES-01: new answer pages carry their own real publication-review
    // date; adding them does not re-date the unrelated acquisition cluster.
    ...CITATION_ANSWER_LINKS.map(({ path }) => ({
      url: `${BASE}${path}`,
      lastModified: citationConfirmarLastmodFor(path, GEO_RODADA3_STATIC_PATHS.includes(path) ? GEO_RODADA3_LAST_MODIFIED : CITATION_REVIEW_DATE), // KINEO-CITACOES-SEM-CONFIRMAR-1012 · KINEO-GEO-RODADA3-2026-10-08
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // KINEO-VS-ALTERNATIVAS-1310 — irmãs da resposta do InVideo (mesmo molde, mesma prioridade); data própria = dia em que
    // os fatos dos 4 concorrentes foram lidos nas páginas oficiais.
    ...VS_ALTERNATIVE_LINKS.map(({ path }) => ({
      url: `${BASE}${path}`,
      lastModified: VS_NOVOS_ENRICHED_PATHS.includes(path) ? VS_NOVOS_REVIEWED_ISO : VS_ALT_REVIEWED_ISO, // KINEO-VS-NOVOS-1610 — CapCut relida em 15/10
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // KINEO-VS-NOVOS-1610 — os 5 nomes que o ChatGPT cita e a Kineo não: Flow e Dreamina (irmãs acima) e Arcads (molde do Ads);
    // data própria = dia em que os fatos foram lidos nas páginas oficiais.
    ...[...VS_NOVOS_LINKS.map(({ path }) => path), ...ADS_COMPARISONS_1610.map(({ slug }) => adsComparisonPath(slug))].map((path) => ({
      url: `${BASE}${path}`,
      lastModified: VS_NOVOS_REVIEWED_ISO,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // KINEO-VS-RIVAIS-0311 — as páginas novas e as 4 relidas; lastmod = dia da leitura dos fatos. As relidas já têm linha acima:
    // trafego2310Sitemap junta a URL repetida e fica com a data mais nova. URL nova no mapa = o cron submit-indexnow avisa o Bing.
    ...[...VS_RIVAL_LINKS.map(({ path }) => path), ...VS_RIVAIS_REFRESHED_PATHS].map((path) => ({
      url: `${BASE}${path}`,
      lastModified: VS_RIVAIS_CHECKED_ISO,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // KINEO-SEO-LOTE-0112 [dono 01/12 ~19:15: "A: 6 comparações + 10 nichos"] — só as páginas LIGADAS (lista em lib/seo/seoLote0112.ts);
    // Higgsfield, OpusClip, HeyGen e a lista "best" ficam fora. URL nova no mapa = o cron do IndexNow avisa o Bing.
    ...SEO_LOTE_0112_LIGADAS_PATHS.map((path) => ({
      url: `${BASE}${path}`,
      lastModified: seoLote0112Lastmod(path),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // KINEO-LOTE-COMPRADOR-0612 — Top 3 páginas (en/de/fr) atrás de chave própria; default OFF = [] (main byte a byte).
    ...loteComprador0612SitemapPaths().map((path) => ({
      url: `${BASE}${path}`,
      lastModified: LOTE_COMPRADOR_0612_DATE,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // KINEO-LOTE-COMPRADOR-TRIO2-0612 — 2º trio (en/de/es) atrás de chave própria; default OFF = [] (main byte a byte).
    ...loteCompradorTrio2SitemapPaths().map((path) => ({
      url: `${BASE}${path}`,
      lastModified: LOTE_COMPRADOR_TRIO2_0612_DATE,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // KINEO-LOTE-COMPRADOR-FINAL6-0712 — 6 páginas finais do lote de 12 (en/de/fr/es) atrás de chave própria; default OFF = [] (main byte a byte).
    ...loteCompradorFinal6SitemapPaths().map((path) => ({
      url: `${BASE}${path}`,
      lastModified: LOTE_COMPRADOR_FINAL6_0712_DATE,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // KINEO-LOTE-COMPRADOR-DE-FR-ES-6-0712 — 6 novas páginas compradoras (2 de · 2 fr · 2 es) atrás de chave própria; default OFF = [] (main byte a byte).
    ...loteCompradorDeFrEs6SitemapPaths().map((path) => ({
      url: `${BASE}${path}`,
      lastModified: LOTE_COMPRADOR_DE_FR_ES_6_0712_DATE,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // KINEO-LOTE-ALTERNATIVAS-DE-FR-ES-6-0712 — 6 páginas de alternativa InVideo/CapCut (de/fr/es) atrás de chave própria; default OFF = [] (main byte a byte).
    ...loteAlternativasDeFrEs6SitemapPaths().map((path) => ({
      url: `${BASE}${path}`,
      lastModified: LOTE_ALTERNATIVAS_DE_FR_ES_6_0712_DATE,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // KINEO-GUIAS-IA-1610 — guias /guides/<slug>; lastmod = dia da conferência (guardião: test-guias-ia-1610).
    ...GUIAS_IA_PATHS.map((path) => ({
      url: `${BASE}${path}`,
      lastModified: GUIAS_IA_REVIEWED_ISO,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // KINEO-PAGINAS-UGC-2010 — as páginas do AI UGC Ads e do Kit Black Friday; lastmod = dia da conferência dos fatos. URL nova
    // no sitemap = o cron app/api/cron/submit-indexnow avisa o Bing na 1ª execução depois do deploy (guardião: test-paginas-ugc-2010).
    ...PAGINAS_UGC_PATHS.filter((path) => !PAGINAS_UGC_FORA_DO_MAPA.includes(path)).map((path) => ({
      url: `${BASE}${path}`,
      lastModified: PAGINAS_UGC_REVIEWED_ISO,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
    ...(CITATION_PAGES_RELEASE === 'public' ? [{ url: `${BASE}${FOTO_PRODUTO_PATH}`, lastModified: FOTO_PRODUTO_REVIEWED_ISO, changeFrequency: 'weekly' as const, priority: 0.8 }] : []), // KINEO-CITACOES-FLUXO-D11 — anúncio pela foto do produto, custo por anúncio (URL nova = o cron do IndexNow envia)
    ...paginasKidsSitemapPaths(KIDS_CARTOON_PAGES_LIVE).map((path) => ({ url: `${BASE}${path}`, lastModified: CARTOON_CAST_REVIEWED_ISO, changeFrequency: 'weekly' as const, priority: 0.9 })), // KINEO-BEBE-QUE-FALA-2010 — /ai-kids-cartoon-videos e /desenho-infantil-3d-com-ia só com o interruptor ligado (URL nova = o cron do IndexNow envia)
    ...babyPagesSitemapPaths(BABY_PODCAST_PAGES_LIVE).map((path) => ({ url: `${BASE}${path}`, lastModified: PAGINAS_KIDS_REVIEWED_ISO, changeFrequency: 'weekly' as const, priority: 0.8 })), // KINEO-BEBE-QUE-FALA-2010 — /ai-baby-podcast-videos e /videos-bebe-podcast-ia só com o interruptor do bebê ligado
    // KINEO-DURACAO-REWARDS-2026-10-06 — ferramenta grátis (régua de narração × piso de 1 min do Creator Rewards);
    // data própria = dia em que as fontes oficiais da página foram lidas. Guardião: test-duracao-rewards-2026-10-06.
    {
      url: `${BASE}/tiktok-creator-rewards-length-checker`,
      lastModified: new Date('2026-10-06T00:00:00.000Z'),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    // KINEO-VISIBILIDADE-CHATGPT-2026-10-06 — as páginas citáveis da rodada 1 (preço por vídeo em tabela, data e FAQ) e a
    // página que separa a marca da kineo.studio; data própria = dia da revisão dos preços e das fontes de terceiros.
    ...Object.values(HUB_PAGES).map(({ path }) => ({
      url: `${BASE}${path}`,
      lastModified: path === HUB_PAGES.brand.path ? new Date('2026-12-10T19:42:18.000Z')
          : GEO_RODADA3_STATIC_PATHS.includes(path) ? GEO_RODADA3_LAST_MODIFIED : new Date(`${HUB_REVIEWED_ISO}T12:00:00.000Z`), // KINEO-GEO-RODADA3-2026-10-08
      changeFrequency: 'weekly' as const,
      priority: path === HUB_PAGES.brand.path ? 0.6 : 0.9,
    })),
    // KINEO-PHOTO-TO-VIDEO-1012 — página pública /ai-photo-to-video (nasce ligada; chave PHOTO_TO_VIDEO_PAGE_LIVE).
    ...(PHOTO_TO_VIDEO_PAGE_LIVE ? [{
      url: `${BASE}${PHOTO_TO_VIDEO_PATH}`,
      lastModified: new Date(`${PHOTO_TO_VIDEO_REVIEWED_ISO}T12:00:00.000Z`),
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    }] : []),
    // KINEO-INDICE-VIDEO-IA-2026-10-06 — página de dado original (irmã da /state-of-ai-shorts-2026); a data é a da leitura da
    // edição, então o lastmod só muda quando sai edição nova. Guardião: test-indice-video-ia-2026-10-06.
    {
      url: `${BASE}${AI_VIDEO_INDEX_PATH}`,
      lastModified: new Date(AI_VIDEO_INDEX_HEADLINE.measuredAt),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
  ]), [...paginasKidsSitemapPaths(KIDS_CARTOON_PAGES_LIVE), ...babyPagesSitemapPaths(BABY_PODCAST_PAGES_LIVE)])))) // KINEO-PAGINAS-CITAVEIS-1011 (carimbo mais por fora) · KINEO-PAGINAS-CITADAS-0511 (carimbo por fora) · KINEO-5-LINGUAS-0311 · KINEO-TRAFEGO-2310 — no dashboard/auth URLs; gated public Cartoon paths only
}

// KINEO-BING-SEO-1510 — as páginas que esta rodada mudou (título/description/alt/conteúdo, lista em lib/seo/bingSeo1510.ts)
// ganham o lastmod do dia. É a troca de lastmod que o cron app/api/cron/submit-indexnow passa a comparar com o último envio
// para avisar o Bing. Só AVANÇA a data: uma página com carimbo mais novo (de outra rodada) fica com o dela.
function carimbaBingSeo1510(entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  const paths = new Set<string>(BING_SEO_1510_PATHS)
  const stamp = new Date(BING_SEO_1510_LASTMOD_ISO)
  return entries.map((e) => {
    const path = e.url.startsWith(BASE) ? e.url.slice(BASE.length) || '/' : e.url
    if (!paths.has(path)) return e
    const prev = e.lastModified ? new Date(e.lastModified) : null
    return prev && Number.isFinite(prev.getTime()) && prev.getTime() >= stamp.getTime() ? e : { ...e, lastModified: stamp }
  })
}

// KINEO-PAGINAS-UGC-2010 — as páginas que já existiam e ganharam link para as novas (home, /pricing, /ads) avançam o lastmod para o
// dia do lote; o cron do IndexNow compara o lastmod com o último envio e as reenvia ao Bing. Só AVANÇA a data (igual ao carimbo do Bing acima).
// (em lugar, como o lote 1 faz com os nichos: as linhas da rodada do Bing ficam intactas para o desfaz dela)
function carimbaPaginasUgc2010(entries: { url: string; lastModified?: string | Date }[]): void {
  const paths = new Set<string>(PAGINAS_UGC_TOUCHED_PATHS)
  const stamp = new Date(`${PAGINAS_UGC_REVIEWED_ISO}T12:00:00.000Z`)
  for (const e of entries) {
    const path = e.url.startsWith(BASE) ? e.url.slice(BASE.length) : e.url
    if (!paths.has(path)) continue
    const prev = e.lastModified ? new Date(e.lastModified) : null
    if (!(prev && Number.isFinite(prev.getTime()) && prev.getTime() >= stamp.getTime())) e.lastModified = stamp
  }
}
