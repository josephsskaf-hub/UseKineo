// Guardião offline KINEO-SCHEMA-DATAS-1012 (VOLTA reconciliada sobre origin/main com ONDA2):
// Prova que as 5 páginas de alto volume no Google/ChatGPT emitem Article JSON-LD com
// datePublished/dateModified verdadeiros do histórico git, reconciliando em /chatgpt-to-youtube-shorts
// a tríade (dateModified, lastmod do sitemap e data visível da revisão de 2027-01-01)
// preservando o texto ONDA2, e impedindo carimbo de 2026-12-10 em páginas alheias.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const Stub = ({ children }) => React.createElement('div', null, children ?? null)

const PAGE_SPECS = [
  {
    file: 'app/how-much-do-youtube-shorts-pay/page.tsx',
    path: '/how-much-do-youtube-shorts-pay',
    datePublished: '2026-07-24',
    dateModified: '2026-12-10',
    visibleDate: 'December 10, 2026',
    sitemapMustNotBe1012: false,
  },
  {
    file: 'app/tiktok-vs-youtube-shorts-monetization/page.tsx',
    path: '/tiktok-vs-youtube-shorts-monetization',
    datePublished: '2026-07-24',
    dateModified: '2026-12-10',
    visibleDate: 'December 10, 2026',
    sitemapMustNotBe1012: false,
  },
  {
    file: 'app/best-ai-shorts-generators/page.tsx',
    path: '/best-ai-shorts-generators',
    datePublished: '2026-07-24',
    dateModified: '2026-12-10',
    visibleDate: 'page reviewed <time dateTime="2026-12-10">December 10, 2026</time>',
    sitemapExpectedIso: '2026-12-11T02:50:00.000Z',
  },
  {
    file: 'app/chatgpt-to-youtube-shorts/page.tsx',
    path: '/chatgpt-to-youtube-shorts',
    datePublished: '2026-08-13',
    dateModified: '2027-01-01',
    visibleDate: 'January 1, 2027',
    sitemapExpectedIso: '2027-01-01T00:00:00.000Z',
  },
  {
    file: 'app/make-money-clipping-with-ai/page.tsx',
    path: '/make-money-clipping-with-ai',
    datePublished: '2026-08-03',
    dateModified: '2026-08-06',
    visibleDate: 'August 2026',
    sitemapMustNotBe1012: true,
  },
]

const PAGE_MOCKS = {
  'components/Footer.tsx': { __esModule: true, default: Stub },
  'components/OrganicCtaLink.tsx': { __esModule: true, default: ({ children, href }) => React.createElement('a', { href }, children) },
  'components/seo/CitationFilmProof.tsx': { __esModule: true, default: Stub },
  'components/seo/CitationFilmShortAnswer.tsx': { __esModule: true, default: Stub },
  'components/seo/CitationFilmExperiment.tsx': { __esModule: true, default: Stub, CitationFilmSlot: Stub },
  'components/seo/CitationIdeaForm.tsx': { __esModule: true, default: Stub },
  'components/seo/GoogleCreatorDoor.tsx': { __esModule: true, default: Stub },
  'components/seo/PaginaClara.tsx': { __esModule: true, PaginaClaraTopo: Stub, PaginaClaraCards: Stub, PAGINA_CLARA_CLASSE: 'pc' },
  'components/seo/Topo3PioresHero0712.tsx': {
    __esModule: true,
    TOPO_3_PIORES_MAIN_CLASS: 't3m',
    TOPO_3_PIORES_WRAP_CLASS: 't3w',
    Topo3YoutubePayHero: Stub,
    Topo3YoutubePayProof: Stub,
  },
  'components/seo/FilmeDaCena.tsx': { __esModule: true, default: Stub },
  'components/seo/BuyerDecision2011.tsx': { __esModule: true, BuyerLead2011: Stub, BuyerDecision2011: Stub },
  'components/GeoRodada3Sections.tsx': { __esModule: true, default: Stub },
  'app/text-to-video-shorts/TextToVideoIntentForm.tsx': { __esModule: true, default: Stub },
  'app/youtube-shorts-from-topic/TopicGeneratorForm.tsx': { __esModule: true, default: Stub },
  'app/shorts-money-calculator/CalculatorClient.tsx': { __esModule: true, default: Stub },
  'app/tiktok-vs-youtube-shorts-monetization/PlatformDecisionClient.tsx': { __esModule: true, default: Stub },
  'app/chatgpt-to-youtube-shorts/HandoffErrorNotice.tsx': { __esModule: true, default: Stub },
  'app/make-money-clipping-with-ai/ClippingEarnAngleTelemetry.tsx': { __esModule: true, default: Stub },
  'lib/gptHandoff.ts': {
    __esModule: true,
    DEFAULT_LANGUAGE: 'en',
    DURATIONS: [15, 35, 60],
    ENGINE_LABELS: { fast: 'Fast', hollywood: 'Hollywood', h3: 'H3', seedance: 'Seedance' },
    HANDOFF_ENGINES: ['seedance'],
    SCRIPT_MAX_CHARS: 2000,
    TOPIC_MAX_CHARS: 200,
  },
}

const SITEMAP_MOCKS = {
  'app/free-ai-shorts/[niche]/page.tsx': { NICHE_SLUGS: [] },
  'app/alternatives/[competitor]/page.tsx': { COMPETITOR_SLUGS: [] },
  'lib/scriptLibrary.ts': { SCRIPT_VERTICAL_SLUGS: [] },
  'lib/gptHandoff.ts': {},
}

function extractJsonLd(html) {
  const blocks = []
  const re = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
  let m
  while ((m = re.exec(html)) !== null) {
    blocks.push(JSON.parse(m[1]))
  }
  return blocks
}

function stripScripts(html) {
  return html.replace(/<script[\s\S]*?<\/script>/g, '')
}

// KINEO-CREDITO-POR-SEGUNDO-2612 — esta prova é das datas de leitura, que não mudam com o crédito: ela desenha as páginas na regra em que foram lidas, em qualquer dia.
// O dia em que os nossos números mudam, e quem o leva, estão em test-credito-vitrine-2612.
const REGRA = 'lib/credits/regraDaVitrine2612.ts'
const NA_REGRA_DA_LEITURA = { [REGRA]: source(REGRA).replace('regraDeQuemChega(Date.now())', "'filme'") }
assert.ok(NA_REGRA_DA_LEITURA[REGRA].includes("??= 'filme')"), 'âncora da regra')

function verify(edits = {}) {
  const replacements = { ...NA_REGRA_DA_LEITURA, ...edits }
  const loadPage = offlineModules({ replacements, mocks: PAGE_MOCKS })
  const loadSitemap = offlineModules({ replacements, mocks: SITEMAP_MOCKS })
  const sitemapEntries = loadSitemap('app/sitemap.ts').default()
  const sitemapByUrl = new Map(sitemapEntries.map((e) => [e.url, e]))

  for (const spec of PAGE_SPECS) {
    const mod = loadPage(spec.file)
    const html = renderToStaticMarkup(React.createElement(mod.default))
    const visibleHtml = stripScripts(html)
    const blocks = extractJsonLd(html)
    const articles = blocks.filter((b) => b['@type'] === 'Article')

    assert.equal(articles.length, 1, `R1 ${spec.path} emits exactly 1 Article JSON-LD`)
    const art = articles[0]
    assert.equal(art.datePublished, spec.datePublished, `R2 ${spec.path} datePublished matches git history`)
    assert.equal(art.dateModified, spec.dateModified, `R2 ${spec.path} dateModified matches verified edit date`)
    assert.equal(art.mainEntityOfPage, `https://www.usekineo.com${spec.path}`, `R3 ${spec.path} canonical mainEntityOfPage`)
    assert.equal(art.author?.url, 'https://www.usekineo.com', `R3 ${spec.path} author url`)
    assert.equal(art.publisher?.url, 'https://www.usekineo.com', `R3 ${spec.path} publisher url`)
    assert.ok(typeof art.headline === 'string' && art.headline.length > 5, `R3 ${spec.path} headline present`)
    assert.ok(visibleHtml.includes(spec.visibleDate), `R4 ${spec.path} visible date "${spec.visibleDate}" present`)

    const smEntry = sitemapByUrl.get(`https://www.usekineo.com${spec.path}`)
    assert.ok(smEntry, `R5 ${spec.path} present in sitemap`)
    const smIso = smEntry.lastModified instanceof Date ? smEntry.lastModified.toISOString() : String(smEntry.lastModified)

    if (spec.sitemapExpectedIso) {
      assert.equal(smIso, spec.sitemapExpectedIso, `R5 ${spec.path} sitemap lastmod matches the review instant`)
    }
    if (spec.path === '/chatgpt-to-youtube-shorts') {
      assert.equal(smIso.slice(0, 10), art.dateModified, 'Shorts sitemap and Article agree')
      assert.equal(visibleHtml.includes('updated August 2026'), false, `R4 ${spec.path} no stale August 2026`)
    }
    if (spec.sitemapMustNotBe1012) {
      assert.equal(smIso.startsWith('2026-12-10'), false, `R6 ${spec.path} unrelated page NOT stamped 2026-12-10 in sitemap (${smIso})`)
      assert.notEqual(art.dateModified, '2026-12-10', `R6 ${spec.path} unrelated page NOT stamped 2026-12-10 in Article`)
    }
  }

  // R7: /chatgpt-to-youtube-shorts preserves ONDA2 copy
  const chatgptSrc = (replacements['app/chatgpt-to-youtube-shorts/page.tsx'] ?? source('app/chatgpt-to-youtube-shorts/page.tsx')).replace(/\r\n/g, '\n')
  assert.ok(chatgptSrc.includes('activeFreeFirstFilmOfferSentence(OFFER)'), 'R7 chatgpt-to-youtube-shorts preserves ONDA2 activeFreeFirstFilmOfferSentence')
  assert.ok(chatgptSrc.includes('Kineo reads Voiceover:/Narration: blocks verbatim without rewriting your wording.'), 'R7 chatgpt-to-youtube-shorts preserves verbatim Voiceover/Narration promise')
}

verify()
console.log('PASS verify: 5/5 pages Article JSON-LD + chatgpt 3-way reconciliation (dateModified/lastmod/visible 2027-01-01) + unrelated pages protected')

const sub = (file, from, to) => {
  const s = source(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(from).length, 2, `unique mutant anchor in ${file}: ${from}`)
  return { [file]: s.replace(from, to) }
}

const mutants = [
  [
    'M1 tiktok-vs remove Article JSON-LD',
    () => sub('app/tiktok-vs-youtube-shorts-monetization/page.tsx', 'JSON.stringify(articleJsonLd)', 'JSON.stringify(breadcrumbJsonLd)'),
    'R1 /tiktok-vs-youtube-shorts-monetization emits exactly 1 Article JSON-LD',
  ],
  [
    'M2 best-ai-shorts-generators regressa a data anterior ao comparativo',
    () => sub('app/best-ai-shorts-generators/page.tsx', "const QUICK_COMPARISON_DATE = '2026-12-10'", "const QUICK_COMPARISON_DATE = '2026-11-24'"),
    'R2 /best-ai-shorts-generators dateModified matches verified edit date',
  ],
  [
    'M3 chatgpt-to-youtube-shorts volta à data anterior',
    () => sub('app/chatgpt-to-youtube-shorts/page.tsx', "const DATE_MODIFIED = '2027-01-01'", "const DATE_MODIFIED = '2026-12-10'"),
    'R2 /chatgpt-to-youtube-shorts dateModified matches verified edit date',
  ],
  [
    'M4 chatgpt-to-youtube-shorts mantém data visível August 2026',
    () => sub('app/chatgpt-to-youtube-shorts/page.tsx', "const UPDATED = 'January 1, 2027'", "const UPDATED = 'August 2026'"),
    'R4 /chatgpt-to-youtube-shorts visible date "January 1, 2027" present',
  ],
  [
    'M9 Shorts sem nova data no sitemap',
    () => sub('app/sitemap.ts', "new Date('2027-01-01')", "new Date('2026-12-10')"),
    'R5 /chatgpt-to-youtube-shorts sitemap lastmod matches the review instant',
  ],
  [
    'M5 make-money-clipping-with-ai carimba 2026-12-10 indevidamente',
    () => sub('app/make-money-clipping-with-ai/page.tsx', "const DATE_MODIFIED = '2026-08-06'", "const DATE_MODIFIED = '2026-12-10'"),
    'R2 /make-money-clipping-with-ai dateModified matches verified edit date',
  ],
  [
    'M6 shorts-pay regressa dateModified para 2026-08-29',
    () => sub('app/how-much-do-youtube-shorts-pay/page.tsx', "const DATE_MODIFIED = '2026-12-10'", "const DATE_MODIFIED = '2026-08-29'"),
    'R2 /how-much-do-youtube-shorts-pay dateModified matches verified edit date',
  ],
  [
    'M7 sitemap ONDA2 vaza 2026-12-10 para make-money-clipping-with-ai',
    () => sub('lib/seo/gratisOnda2Chatgpt1012Paths.ts', "  '/text-to-video-shorts',\n] as const", "  '/text-to-video-shorts',\n  '/make-money-clipping-with-ai',\n] as const"),
    'R6 /make-money-clipping-with-ai unrelated page NOT stamped 2026-12-10 in sitemap',
  ],
  [
    'M8 best-ai-shorts-generators oculta data visível de revisão 2026-12-10',
    () =>
      sub(
        'app/best-ai-shorts-generators/page.tsx',
        'updated {UPDATED} · page reviewed <time dateTime={DATE_MODIFIED}>{PAGE_REVIEWED_LABEL}</time>',
        'updated {UPDATED}',
      ),
    'R4 /best-ai-shorts-generators visible date "page reviewed <time dateTime="2026-12-10">December 10, 2026</time>" present',
  ],
]

for (const [name, mutate, expectedPrefix] of mutants) {
  assert.throws(
    () => verify(mutate()),
    (err) => err?.code === 'ERR_ASSERTION' && String(err.message).startsWith(expectedPrefix),
    `mutant "${name}" must fail with "${expectedPrefix}"`,
  )
  console.log(`PASS mutant ${name} -> ${expectedPrefix}`)
}

console.log(`PASS test-schema-datas-1012: 5/5 pages + ${mutants.length} mutants killed`)
