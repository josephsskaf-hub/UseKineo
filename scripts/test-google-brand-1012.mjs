import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { offlineModules, source } from './gpt24h-offline-support.mjs'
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
const globalOrg = literal('components/StructuredData.tsx', 'organizationSchema', '\n\nconst softwareApplicationSchema')
const org = home['@graph'].find(node => node['@type'] === 'Organization')
const site = home['@graph'].find(node => node['@type'] === 'WebSite')
assert.equal(site.name, 'Kineo AI')
assert.equal(site.url, brand.BRAND_URL)
assert.equal(site.publisher['@id'], org['@id'])
assert.equal(globalOrg['@id'], org['@id'])
assert.deepEqual([...org.sameAs], [...globalOrg.sameAs])
assert.match(source('app/free-ai-shorts/[niche]/page.tsx'), /params\.niche === 'cartoon'\s*\? 'Kineo AI Text-to-Cartoon Shorts Generator'/)
assert.match(source('app/ai-video-generator/for/[slug]/page.tsx'), /p\.slug === 'cartoon-youtube-shorts' \? 'Text to Cartoon YouTube Shorts \| Kineo AI'/)
console.log('Marca: título, perfis da casa, identidade do publisher e dois títulos Cartoon verificados')
