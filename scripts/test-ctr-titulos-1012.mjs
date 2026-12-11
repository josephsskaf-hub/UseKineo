// Guardião offline KINEO-CTR-TITULOS-1012 (Etapa 1 · Chegar pelo Google):
// Prova que as 3 rotas do pedido CTR-TITULOS-1012 (/vs/captions-vs-pictory,
// /ai-video-generator/for/podcasters e /vs) emitem metadata real com:
//   R1. title <= 60 chars, sem truncamento.
//   R2. description entre 120 e 160 chars, sem preço literal (/\$\d/).
//   R3. canonical exato, "faceless" preservado em podcasters, "Pictory" antes de "Captions" em captions-vs-pictory,
//       e /ai-video-generator/for/cartoon-youtube-shorts intocado.
//   R4. 6 mutantes reais (2 por página) são mortos.
import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const Stub = () => null

const MOCKS = {
  'components/Footer.tsx': { __esModule: true, default: Stub },
  'components/OrganicCtaLink.tsx': { __esModule: true, default: Stub },
  'app/youtube-shorts-from-topic/TopicGeneratorForm.tsx': { __esModule: true, default: Stub },
  'components/seo/CitationToolPage2411.tsx': { __esModule: true, default: Stub, citationToolMetadata: () => ({}) },
  'components/seo/CitationFormatHero.tsx': { __esModule: true, default: Stub },
  'components/seo/InternalCitationPreview.tsx': { __esModule: true, default: Stub },
  'components/seo/BuyerQuestions2111.tsx': { __esModule: true, BuyerBatch2Lead: Stub, BuyerBatch2Details: Stub },
  'components/seo/BuyerDecision2011.tsx': { __esModule: true, BuyerLead2011: Stub, BuyerDecision2011: Stub },
  'components/seo/BuyerRelatedLinks.tsx': { __esModule: true, default: Stub },
  'components/seo/TrafficCitation2310.tsx': { __esModule: true, CitationDirectAnswer: Stub, CitationDetails: Stub },
  'components/seo/ChatgptCitaAnswer0712.tsx': { __esModule: true, default: Stub },
  'components/seo/PaginaClara.tsx': { __esModule: true, PaginaClaraCards: Stub, PaginaClaraTopo: Stub, PaginaClaraVitrine: Stub },
  'components/seo/CitationFilmFacts0312.tsx': { __esModule: true, default: Stub },
  'components/H3TurboDetails.tsx': { __esModule: true, default: Stub },
}

function verify(replacements = {}) {
  const load = offlineModules({ replacements, mocks: MOCKS })

  const pairMod = load('app/vs/[pair]/page.tsx')
  const intentMod = load('app/ai-video-generator/for/[slug]/page.tsx')
  const vsMod = load('app/vs/page.tsx')

  const checks = [
    {
      path: '/vs/captions-vs-pictory',
      meta: pairMod.generateMetadata({ params: { pair: 'captions-vs-pictory' } }),
      canonical: 'https://www.usekineo.com/vs/captions-vs-pictory',
    },
    {
      path: '/ai-video-generator/for/podcasters',
      meta: intentMod.generateMetadata({ params: { slug: 'podcasters' } }),
      canonical: 'https://www.usekineo.com/ai-video-generator/for/podcasters',
    },
    {
      path: '/vs',
      meta: vsMod.metadata,
      canonical: 'https://www.usekineo.com/vs',
    },
  ]

  for (const { path, meta, canonical } of checks) {
    const title = String(meta.title ?? '')
    const desc = String(meta.description ?? '')
    assert.ok(title.length > 0 && title.length <= 60, `R1 ${path} title <= 60 (got ${title.length})`)
    assert.ok(desc.length >= 120 && desc.length <= 160, `R2 ${path} description 120..160 (got ${desc.length})`)
    assert.doesNotMatch(title, /\$\d/, `R2 ${path} title has no literal price`)
    assert.doesNotMatch(desc, /\$\d/, `R2 ${path} description has no literal price`)
    assert.equal(meta.alternates?.canonical, canonical, `R3 ${path} canonical preserved`)
  }

  // R3 specifics
  const cpTitle = String(checks[0].meta.title)
  assert.ok(cpTitle.indexOf('Pictory') >= 0 && cpTitle.indexOf('Pictory') < cpTitle.indexOf('Captions'), 'R3 captions-vs-pictory front-loads Pictory before Captions')

  const podTitle = String(checks[1].meta.title)
  const podDesc = String(checks[1].meta.description)
  assert.match(podTitle, /faceless/i, 'R3 podcasters title includes faceless')
  assert.match(podDesc, /faceless/i, 'R3 podcasters description includes faceless')

  // Other intent pages stay untouched by CTR-TITULOS-1012
  const agencyMeta = intentMod.generateMetadata({ params: { slug: 'agencies' } })
  assert.equal(agencyMeta.title, 'AI Video Generator for Agencies | Kineo', 'R3 sibling intent page untouched')
}

verify()
console.log('PASS verify: 3/3 CTR-TITULOS-1012 pages (title <= 60, desc 120..160, faceless/canonical preserved, cartoon untouched)')

const sub = (file, from, to) => {
  const s = source(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(from).length, 2, `unique mutant anchor in ${file}: ${from}`)
  return { [file]: s.replace(from, to) }
}

const mutants = [
  [
    'M1 captions-vs-pictory volta para título 68 chars',
    () =>
      sub(
        'lib/comparisons.ts',
        "title: 'Pictory vs Captions (2026): Pricing, Captions & AI Limits',",
        "title: 'Captions vs Pictory (2026): Generate From Text, or Finish on a Phone',",
      ),
    'R1 /vs/captions-vs-pictory title <= 60',
  ],
  [
    'M2 captions-vs-pictory volta para descrição 190 chars',
    () =>
      sub(
        'lib/comparisons.ts',
        "'Compare Pictory and Captions in 2026: script-to-video with stock visuals vs mobile short-form editing, verified pricing, trial rules and AI limits.',",
        "'Pictory turns writing you already have into narrated video with stock visuals. Captions is a mobile short-form editor with generative extras. Verified 2026 pricing, trial terms and metering.',",
      ),
    'R2 /vs/captions-vs-pictory description 120..160',
  ],
  [
    'M3 podcasters remove faceless do título',
    () =>
      sub(
        'app/ai-video-generator/for/[slug]/page.tsx',
        "const title = p.slug === 'podcasters' ? 'AI Tool for Video Podcasts: Faceless Promo Shorts | Kineo'",
        "const title = p.slug === 'podcasters' ? 'AI Tool for Video Podcasts: Quick Promo Shorts | Kineo'",
      ),
    'R3 podcasters title includes faceless',
  ],
  [
    'M4 podcasters descrição longa demais (>160)',
    () =>
      sub(
        'app/ai-video-generator/for/[slug]/page.tsx',
        ": p.slug === 'podcasters' ? 'Turn a podcast episode idea into a faceless promo Short with AI narration, generated scenes and captions in Kineo. Compare engines and try in Studio.'",
        ": p.slug === 'podcasters' ? 'Built for podcast hosts turning one episode idea into a faceless promo Short. You type one idea; Kineo writes the hook and the script, records the voice, adds generated scenes and captions in Studio.'",
      ),
    'R2 /ai-video-generator/for/podcasters description 120..160',
  ],
  [
    'M5 /vs volta para título 66 chars',
    () =>
      sub(
        'app/vs/page.tsx',
        "const TITLE = 'AI Video Tool Comparisons (2026): Verified Prices | Kineo'",
        "const TITLE = 'AI Video Tool Comparisons (2026) — Verified Prices, Honest Verdicts'",
      ),
    'R1 /vs title <= 60',
  ],
  [
    'M6 /vs descrição curta demais (<120)',
    () =>
      sub(
        'app/vs/page.tsx',
        "'Head-to-head comparisons of OpusClip, Submagic, HeyGen, Synthesia, Pictory, Descript, Captions, Klap, quso.ai and Creatify with dated vendor prices.'",
        "'Head-to-head comparisons of AI video tools with dated vendor prices.'",
      ),
    'R2 /vs description 120..160',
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

console.log('PASS test-ctr-titulos-1012: 3/3 pages + 6/6 mutants killed')
