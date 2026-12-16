import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

const origin = 'https://www.usekineo.com'
const read = file => fs.readFileSync(file, 'utf8')
function run(file) {
  const exports = {}
  vm.runInNewContext(ts.transpileModule(read(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, { exports, URL, URLSearchParams, require(id) {
    assert.equal(id, '@/lib/brandIdentity')
    return { BRAND_URL: origin }
  } })
  return exports
}
const { homeSocial, originalsSocial, perrengueSocial } = run('lib/seo/socialCards.ts')
for (const [card, path, locale] of [[homeSocial, '/', 'en_US'], [originalsSocial, '/originals', 'en_US'], [perrengueSocial, '/perrengue', 'pt_BR']]) {
  const og = card.openGraph
  assert.equal(og.url, origin + path)
  assert.equal(og.locale, locale)
  assert.equal(og.title, card.twitter.title)
  assert.doesNotMatch(og.title + og.description, /shorts generator|official site|grátis|free|\?ref=/i)
  assert.equal(card.twitter.card, 'summary_large_image')
  assert.equal(og.images.length, 1)
  const [img] = og.images
  assert.equal(img.url, card.twitter.images[0].url)
  assert.equal(new URL(img.url).origin, origin)
  assert.match(new URL(img.url).pathname, /^\/social\/kineo-[a-z]+-v\d+\.jpg$/)
  const bytes = fs.readFileSync('public' + new URL(img.url).pathname)
  assert.ok(bytes.length < 300000 && bytes.length > 5000)
  const frame = bytes.indexOf(Buffer.from([255, 192]))
  assert.ok(frame > 0)
  assert.equal(bytes.readUInt16BE(frame + 5), 630)
  assert.equal(bytes.readUInt16BE(frame + 7), 1200)
  assert.equal(img.height, 630)
  assert.equal(img.width, 1200)
}
assert.notEqual(homeSocial.openGraph.images[0].url, perrengueSocial.openGraph.images[0].url)
assert.match(read('app/page.tsx'), /\.\.\.homeSocial,/)
assert.match(read('app/originals/page.tsx'), /\.\.\.originalsSocial,/)
assert.match(originalsSocial.openGraph.title, /Kineo Originals/)
assert.equal(originalsSocial.openGraph.images[0].url, homeSocial.openGraph.images[0].url)
assert.equal(originalsSocial.openGraph.description, originalsSocial.twitter.description)
const page = read('app/perrengue/page.tsx')
assert.match(page, /\.\.\.perrengueSocial,/)
assert.match(page, /lang="pt-BR"/)
assert.match(page, /\/create\/film\?intent_campaign=perrengue&language=pt/)
assert.match(page, /\/create\/cartoon\?intent_campaign=perrengue&character=fynn/)
const clips = read('app/perrengue/Scenes.tsx')
assert.doesNotMatch(page + clips, /\/api\/|checkout|autostart|dangerouslySetInnerHTML|localStorage/)
const ids = [...clips.matchAll(/\{ id: '([-a-z]+)'/g)].map(m => m[1])
assert.equal(new Set(ids).size, 3)
for (const id of ids) {
  assert.ok(fs.existsSync('public/posters/galeria/' + id + '.webp'))
  assert.ok(fs.existsSync('public/previews/galeria/' + id + '.mp4'))
}
const api = run('lib/affiliateDestinations.ts')
const code = 'ABCD2345'
for (const p of ['fic-story-01', 'fic-bio-01']) {
  const link = api.buildAffiliatePostShareLink(origin + '/a/' + code, 'perrengue', p)
  const landing = new URL(link)
  const post = api.readAffiliatePostTag(landing.searchParams)
  const destination = api.getAffiliateRouteDestination(landing.searchParams.get('to'))
  assert.equal(api.affiliateClickLandingPath(code, destination, post), '/a/' + code + '?to=perrengue&p=' + p)
  const target = api.buildAffiliateRouteDestinationUrl(origin, destination.key, code, post)
  assert.equal(target.origin, origin)
  assert.equal(target.pathname, '/perrengue')
  assert.equal(target.searchParams.get('utm_source'), 'affiliate')
  assert.equal(target.searchParams.get('utm_campaign'), 'affiliate_perrengue')
  assert.equal(target.searchParams.get('utm_content'), code)
  assert.equal(target.searchParams.get('utm_term'), p)
}
assert.equal(api.getAffiliateRouteDestination('//example.invalid'), null)
assert.equal(api.defaultAffiliateRouteDestination().key, 'video')
assert.equal(api.getAffiliateRouteDestination('client_brief').path, '/client-video-brief-generator')
console.log('OK · cards for home, originals and perrengue, 3 clips, Film and Cartoon, 2 tagged placements and fallback')
