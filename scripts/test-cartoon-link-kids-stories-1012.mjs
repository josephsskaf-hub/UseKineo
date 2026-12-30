// Guardião offline KINEO-CARTOON-TITULO-VIVO-1012 (2/2 · link contextual kids-stories -> /free-ai-shorts/cartoon):
// Prova:
//   R1. /ai-video-generator/for/kids-stories renderiza link real <a href="/free-ai-shorts/cartoon">Text to Cartoon YouTube Shorts</a>.
//   R2. O texto citável (intro) e o H1 de kids-stories seguem intocados.
//   R3. Páginas irmãs (ex.: /ai-video-generator/for/podcasters) NÃO recebem esse link.
//   R4. 4 mutantes reais são mortos.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const Stub = ({ children }) => React.createElement('div', null, children ?? null)

const MOCKS = {
  'components/Footer.tsx': { __esModule: true, default: Stub },
  'components/OrganicCtaLink.tsx': {
    __esModule: true,
    default: ({ children, href }) => React.createElement('a', { href }, children),
  },
  'app/youtube-shorts-from-topic/TopicGeneratorForm.tsx': { __esModule: true, default: Stub },
  'components/seo/CitationToolForm2411.tsx': { __esModule: true, default: Stub },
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

const gh = source('lib/gptHandoff.ts')
const BASE_DEPS = {
  'lib/gptHandoff.ts': gh.replace("import { createHash } from 'node:crypto'", "const createHash = () => { throw Error('No hash in SSR') }"),
}

function verify(replacements = {}) {
  const load = offlineModules({ mocks: MOCKS, replacements: { ...BASE_DEPS, ...replacements } })
  const Page = load('app/ai-video-generator/for/[slug]/page.tsx').default
  const { getIntentPage } = load('lib/seo/intentPages.ts')

  const kidsHtml = renderToStaticMarkup(React.createElement(Page, { params: { slug: 'kids-stories' } }))
  assert.match(
    kidsHtml,
    /<a[^>]*href="\/free-ai-shorts\/cartoon"[^>]*>Text to Cartoon YouTube Shorts<\/a>/,
    'R1 kids-stories renders contextual link to /free-ai-shorts/cartoon with exact anchor',
  )
  const kidsPage = getIntentPage('kids-stories')
  assert.ok(kidsHtml.includes(kidsPage.h1), 'R2 kids-stories H1 preserved')
  assert.ok(kidsHtml.includes(kidsPage.intro), 'R2 kids-stories citable intro preserved')

  const podHtml = renderToStaticMarkup(React.createElement(Page, { params: { slug: 'podcasters' } }))
  assert.doesNotMatch(
    podHtml,
    /href="\/free-ai-shorts\/cartoon"/,
    'R3 sibling page podcasters does NOT receive kids-stories contextual link',
  )
}

verify()
console.log('PASS verify: kids-stories contextual link to /free-ai-shorts/cartoon + citable intro intact + podcasters clean')

const PAGE_FILE = 'app/ai-video-generator/for/[slug]/page.tsx'
const sub = (from, to) => {
  const s = source(PAGE_FILE).replace(/\r\n/g, '\n')
  assert.equal(s.split(from).length, 2, `unique mutant anchor: ${from}`)
  return { [PAGE_FILE]: s.replace(from, to) }
}

const mutants = [
  [
    'M1 remove link contextual em kids-stories',
    () =>
      sub(
        "{p.slug === 'kids-stories' && (\n                <Link href=\"/free-ai-shorts/cartoon\" style={{ fontSize: '0.85rem', color: tint('#0A5CFF'), textDecoration: 'none', border: tint('1px solid #E4E4E0'), borderRadius: 980, padding: '6px 12px' }}>Text to Cartoon YouTube Shorts</Link>\n              )}",
        '',
      ),
    'R1 kids-stories renders contextual link',
  ],
  [
    'M2 muda destino do link para /pricing',
    () => sub('<Link href="/free-ai-shorts/cartoon" style=', '<Link href="/pricing" style='),
    'R1 kids-stories renders contextual link',
  ],
  [
    'M3 muda âncora do link',
    () => sub('>Text to Cartoon YouTube Shorts</Link>', '>Cartoon Videos</Link>'),
    'R1 kids-stories renders contextual link',
  ],
  [
    'M4 vaza link para todas as páginas /for/*',
    () => sub("{p.slug === 'kids-stories' && (", '{true && ('),
    'R3 sibling page podcasters does NOT receive kids-stories contextual link',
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

console.log('PASS test-cartoon-link-kids-stories-1012: 2 pages + 4/4 mutants killed')
