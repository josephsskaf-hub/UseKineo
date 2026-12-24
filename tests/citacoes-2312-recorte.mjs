// Offline rendering contract. No browser, accounts, environment file or requests.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from '../scripts/gpt24h-offline-support.mjs'

const blank = ({ children }) => React.createElement('div', null, children)
const mocks = Object.fromEntries(['Footer', 'AgencyVolumeBridge', 'ExitIntentOffer', 'StickyFreeShortCTA',
  'Kineo1RetiredNotice', 'PaidSeedanceBridge', 'ScriptToSeedanceBridge', 'BuyCreatorCta', 'NicheHouseFilm',
  'GeoRodada3Sections'].map(name => [`components/${name}.tsx`, { __esModule: true, default: blank }]))
mocks['lib/scriptLibrary.ts'] = { SCRIPT_VERTICAL_SLUGS: [] }
mocks['lib/analytics.ts'] = { trackEvent() { throw Error('Unexpected tracking') } }
mocks['lib/supabase/client.ts'] = { createClient() { throw Error('Unexpected auth') } }
mocks['components/OrganicCtaLink.tsx'] = { __esModule: true, default: ({ href, children }) => React.createElement('a', {href}, children) }
mocks['components/seo/PaginaClara.tsx'] = { PaginaClaraTopo: blank, PaginaClaraCards: blank, PaginaClaraVitrine: blank }
const file = 'lib/gptHandoff.ts'
const replacements = { [file]: source(file).replace("import { createHash } from 'node:crypto'", "const createHash = () => { throw Error('Unexpected hash') }") }
const load = offlineModules({ mocks, replacements })
const niche = 'app/free-ai-shorts/[niche]/page.tsx'
const intent = 'app/ai-video-generator/for/[slug]/page.tsx'
const cost = seconds => load('lib/credits/engineCost.ts').creditCostForDuration('cinematic_ai', true, seconds)
const { STARTER_MONTH, STARTER_CREDITS } = load('lib/marketingPrice.ts')
const clean = s => s.replace(/<[^>]+>/g, '').replace(/&#(?:x([a-f\d]+)|(\d+));/ig, (_, h, d) => String.fromCodePoint(parseInt(h || d, h ? 16 : 10)))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim()
function check(slug) {
  const cartoon = slug === 'cartoon'
  const params = cartoon ? { niche: slug } : { slug }
  const page = load(cartoon ? niche : intent)
  const path = (cartoon ? '/free-ai-shorts/' : '/ai-video-generator/for/') + slug
  const meta = page.generateMetadata({params})
  assert.equal(meta.alternates.canonical, 'https://www.usekineo.com' + path)
  assert.equal(meta.openGraph.url, meta.alternates.canonical)
  assert.equal(meta.openGraph.description, meta.description)
  assert.ok(page.generateStaticParams().some(p => (p.slug ?? p.niche) === slug))
  const html = renderToStaticMarkup(React.createElement(page.default, { params }))
  const shown = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '')
  const plain = clean(shown)
  const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]))
  const entries = schema.filter(item => item['@type'] === 'FAQPage').flatMap(item => item.mainEntity)
  assert.ok(entries.length >= 3)
  assert.equal(entries.length, new Set(entries.map(e => e.name)).size)
  for (const e of entries) {
    assert.ok(plain.includes(clean(e.name)), 'Missing visible question: ' + e.name)
    assert.ok(plain.includes(clean(e.acceptedAnswer.text)), 'Missing visible answer: ' + e.name)
  }
  const answers = entries.map(e => e.acceptedAnswer.text).join(' ')
  assert.ok(shown.includes('/pricing'))
  if (cartoon) {
    assert.match(answers, /recurring YouTube Shorts character|orange fox in a green cape/)
    assert.ok(answers.includes(`Four episodes at that length use ${4 * cost(35)} credits`))
    assert.match(answers, /watermark/)
    assert.match(answers, /Cartoon editor uses paid plan credits/)
    assert.match(answers, /Small changes.*can happen/)
    assert.doesNotMatch(plain, /consistent scenes/)
    assert.ok(shown.includes('Edit episode 2') && shown.includes('lumi-series'))
  } else {
    assert.ok(answers.includes(`${STARTER_CREDITS} credits for ${STARTER_MONTH}`))
    assert.ok(answers.includes(`${cost(60)} credits`) && answers.includes(`${4 * cost(15)} credits`))
    assert.ok(shown.includes('Exact script') && shown.includes(slug === 'text-to-video' ? '>Generate video<' : 'Open in the Film editor'))
    assert.doesNotMatch(plain, /A written next episode/)
    const links = [...shown.matchAll(/href="(\/signup\?[^"]+)"/g)].map(m => new URL(m[1].replaceAll('&amp;', '&'), 'https://www.usekineo.com'))
    assert.ok(links.length >= 2)
    for (const link of links) {
      assert.equal(link.searchParams.has('utm_source'), false)
      const studio = new URL(link.searchParams.get('redirect'), link.origin)
      assert.equal(studio.pathname, '/studio')
      assert.equal(studio.searchParams.get('intent_campaign'), 'intent_' + slug)
      assert.ok(studio.searchParams.get('prompt'))
    }
    if (slug === 'story-videos') {
      assert.match(answers, /green cape carrying the glowing lantern/)
      assert.match(answers, /small details can vary/)
    } else {
      assert.match(answers, /timestamps and camera directions/)
      assert.match(answers, /sample used Kling/)
      assert.match(plain, /vertical MP4/)
    }
  }
  console.log('PASS', path, entries.length, 'visible FAQ pairs')
}
for (const slug of ['cartoon', 'story-videos', 'text-to-video']) check(slug)
