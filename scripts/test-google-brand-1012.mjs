import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'
const load = offlineModules()
const brand = load('lib/brandIdentity.ts')
const seo = load('lib/seo/bingSeo1510.ts')
const { KINEO_OWN_PROFILES } = load('lib/seo/citableHubPages.ts')
assert.match(seo.HOME_TITLE_1510, /AI Video/)
assert.match(seo.HOME_TITLE_1510, /Faceless YouTube Shorts/)
assert.doesNotMatch(seo.HOME_TITLE_1510, /usekineo\.com/)
assert.ok(seo.HOME_TITLE_1510.length <= 60)
assert.deepEqual([...brand.BRAND_SAME_AS], Array.from(KINEO_OWN_PROFILES, profile => profile.url))
assert.equal(brand.BRAND_SAME_AS.filter(url => url === 'https://builtbyme.io/products/kineo').length, 1)
assert.ok(!brand.BRAND_SAME_AS.some(url => /producthunt|kineo\.studio|kineo\.live/.test(url)))

function literal(file, name, end) {
  const src = source(file).replaceAll('\r\n', '\n')
  const start = src.indexOf('const ' + name + ' = ') + ('const ' + name + ' = ').length
  assert.ok(start > ('const ' + name + ' = ').length, name)
  const boundary = src.indexOf(end, start)
  assert.ok(boundary > start, name + ': end boundary')
  const content = src.slice(start, boundary)
  return runInNewContext('(' + content + ')', { ...brand })
}
const home = literal('app/page.tsx', 'BRAND_JSON_LD', '\n\nfunction')
const schemaComponent = 'components/StructuredData.tsx'
const renderDependencies = {
  'lib/gptHandoff.ts': source('lib/gptHandoff.ts').replace("import { createHash } from 'node:crypto'", "const createHash = () => { throw Error('Unexpected hash during schema rendering') }"),
}
function verifyPublishers(currentHome, StructuredData) {
  const html = renderToStaticMarkup(React.createElement(StructuredData))
  const globalNodes = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)]
    .map(match => JSON.parse(match[1]))
  const nodes = [...globalNodes, ...currentHome['@graph']]
  const orgs = nodes.filter(node => node['@type'] === 'Organization')
  assert.equal(orgs.length, 1, 'home must emit one Organization')
  const [org] = orgs
  assert.equal(org['@id'], brand.BRAND_URL + '/#org')
  assert.deepEqual([...org.sameAs], [...brand.BRAND_SAME_AS])
  const software = globalNodes.find(node => node['@type'] === 'SoftwareApplication')
  assert.equal(software?.publisher?.['@id'], org['@id'], 'software points to the canonical Organization')
  return { org, site: nodes.find(node => node['@type'] === 'WebSite') }
}
const StructuredData = offlineModules({ replacements: renderDependencies })(schemaComponent).default
const { org, site } = verifyPublishers(home, StructuredData)
assert.equal(site.name, 'Kineo AI')
assert.equal(site.url, brand.BRAND_URL)
assert.equal(site.publisher['@id'], org['@id'])
assert.match(source('app/layout.tsx'), /<StructuredData\s*\/>/)
assert.throws(() => verifyPublishers({ '@graph': [...home['@graph'], org] }, StructuredData), /one Organization/)
const drifted = source(schemaComponent).replace("publisher: { '@id': organizationSchema['@id'] }", "publisher: { '@id': 'https://other.invalid/#org' }")
assert.notEqual(drifted, source(schemaComponent))
assert.throws(() => verifyPublishers(home, offlineModules({ replacements: { ...renderDependencies, [schemaComponent]: drifted } })(schemaComponent).default), /software points/)
assert.match(source('app/free-ai-shorts/[niche]/page.tsx'), /params\.niche === 'cartoon'\s*\? 'Kineo AI Text-to-Cartoon Shorts Generator'/)
// KINEO-CARTOON-TITULO-VIVO-1012: executa generateMetadata real (nao regex no fonte, que deixou passar codigo morto apos `if (tool) return citationToolMetadata(tool)`).
const stub = () => null
const intentMetaMocks = {
  'components/Footer.tsx': { __esModule: true, default: stub },
  'components/OrganicCtaLink.tsx': { __esModule: true, default: stub },
  'app/youtube-shorts-from-topic/TopicGeneratorForm.tsx': { __esModule: true, default: stub },
  'components/seo/CitationToolForm2411.tsx': { __esModule: true, default: stub },
  'components/seo/CitationFormatHero.tsx': { __esModule: true, default: stub },
  'components/seo/InternalCitationPreview.tsx': { __esModule: true, default: stub },
  'components/seo/BuyerQuestions2111.tsx': { __esModule: true, BuyerBatch2Lead: stub, BuyerBatch2Details: stub },
  'components/seo/BuyerDecision2011.tsx': { __esModule: true, BuyerLead2011: stub, BuyerDecision2011: stub },
  'components/seo/BuyerRelatedLinks.tsx': { __esModule: true, default: stub },
  'components/seo/TrafficCitation2310.tsx': { __esModule: true, CitationDirectAnswer: stub, CitationDetails: stub },
  'components/seo/ChatgptCitaAnswer0712.tsx': { __esModule: true, default: stub },
  'components/seo/PaginaClara.tsx': { __esModule: true, PaginaClaraCards: stub, PaginaClaraTopo: stub, PaginaClaraVitrine: stub },
  'components/seo/CitationFilmFacts0312.tsx': { __esModule: true, default: stub },
  'components/H3TurboDetails.tsx': { __esModule: true, default: stub },
}
function verifyCartoonMetadata(replacements = {}) {
  const intentRoute = offlineModules({ mocks: intentMetaMocks, replacements: { ...renderDependencies, ...replacements } })('app/ai-video-generator/for/[slug]/page.tsx')
  const meta = intentRoute.generateMetadata({ params: { slug: 'cartoon-youtube-shorts' } })
  assert.equal(meta.title, 'Text to Cartoon YouTube Shorts | Kineo AI', 'cartoon-youtube-shorts generateMetadata emits live Text to Cartoon title')
  assert.equal(meta.alternates?.canonical, 'https://www.usekineo.com/ai-video-generator/for/cartoon-youtube-shorts', 'cartoon-youtube-shorts canonical intact')
}
verifyCartoonMetadata()
// Mutante de codigo morto: recoloca o titulo fora de citationTools2411 (atras do retorno antecipado da linha 59) — DEVE falhar.
const deadToolsSrc = source('lib/seo/citationTools2411.ts').replace(
  "title: p.slug === 'cartoon-youtube-shorts' ? 'Text to Cartoon YouTube Shorts | Kineo AI' : p.h1 + ' | Kineo'",
  "title: p.h1 + ' | Kineo'",
)
assert.notEqual(deadToolsSrc, source('lib/seo/citationTools2411.ts'), 'dead-code mutant anchor in citationTools2411.ts')
const deadPageSrc = source('app/ai-video-generator/for/[slug]/page.tsx').replace(
  "const title = p.slug === 'podcasters' ? 'AI Tool for Video Podcasts: Faceless Promo Shorts | Kineo' : p.title",
  "const title = p.slug === 'cartoon-youtube-shorts' ? 'Text to Cartoon YouTube Shorts | Kineo AI' : p.slug === 'podcasters' ? 'AI Tool for Video Podcasts: Faceless Promo Shorts | Kineo' : p.title",
)
assert.notEqual(deadPageSrc, source('app/ai-video-generator/for/[slug]/page.tsx'), 'dead-code mutant anchor in for/[slug]/page.tsx')
assert.throws(
  () => verifyCartoonMetadata({ 'lib/seo/citationTools2411.ts': deadToolsSrc, 'app/ai-video-generator/for/[slug]/page.tsx': deadPageSrc }),
  /emits live Text to Cartoon title/,
  'dead-code mutant after early citationToolMetadata return must fail',
)
console.log('Marca: título, perfis da casa, identidade do publisher e dois títulos Cartoon verificados (generateMetadata real + mutante de código morto)')
