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
assert.match(source('app/ai-video-generator/for/[slug]/page.tsx'), /p\.slug === 'cartoon-youtube-shorts' \? 'Text to Cartoon YouTube Shorts \| Kineo AI'/)
console.log('Marca: título, perfis da casa, identidade do publisher e dois títulos Cartoon verificados')
