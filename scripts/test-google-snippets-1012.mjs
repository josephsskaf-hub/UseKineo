import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const blank = () => null
const mocks = Object.fromEntries(['Footer','BuyCreatorCta','ExitIntentOffer','CountryOfferNote'].map(name => [
  'components/' + name + '.tsx', { __esModule: true, default: blank },
]))
mocks['components/seo/PaginaClara.tsx'] = { PaginaClaraTopo: blank, PaginaClaraCards: blank, PaginaClaraVitrine: blank }
mocks['lib/analytics.ts'] = { trackEvent() {}, trackClosedEvent() {}, rememberSignupCampaign() {} }
mocks['lib/supabase/client.ts'] = { createClient() { throw Error('Unexpected auth during metadata load') } }
const replacements = {
  'lib/gptHandoff.ts': source('lib/gptHandoff.ts').replace("import { createHash } from 'node:crypto'", "const createHash = () => { throw Error('Unexpected hash') }"),
}
const load = offlineModules({ mocks, replacements })
const paths = [
  ['/how-much-do-youtube-shorts-pay', /calculator/i],
  ['/tiktok-vs-youtube-shorts-monetization', /estimated RPM/i],
  ['/text-to-video-shorts', /topic or script/],
  ['/do-shorts-count-toward-4000-watch-hours', /does not count/],
]
for (const [path, expected] of paths) {
  const { metadata } = load('app' + path + '/page.tsx')
  assert.ok(metadata.title.length <= 60, path + ': title length')
  assert.ok(metadata.description.length >= 120 && metadata.description.length <= 160, path + ': description length')
  assert.match(metadata.description, expected, path)
  assert.doesNotMatch(metadata.description, /\$\d/, path)
  assert.equal(metadata.alternates.canonical, 'https://www.usekineo.com' + path)
}
const text = load('app/text-to-video-shorts/page.tsx').metadata
assert.ok(text.description.includes(load('lib/freeTierOffer.ts').getFreeTierOffer().copy.planLimitLine))
assert.match(source('app/do-shorts-count-toward-4000-watch-hours/page.tsx'), /<div className="kc-direct"><p>\{answer\}<\/p>/)
console.log('4 metadados reais, limites, canonicals e oferta dinâmica verificados')
