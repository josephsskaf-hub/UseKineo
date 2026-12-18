import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { renderToStaticMarkup } from 'react-dom/server'
const { loader, read } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const data = 'lib/seo/paginasLote1.ts'
const landing = 'components/Lote1Landing.tsx'
const key = 'ai-short-film-generator'
const plain = () => null
function verify(changes = {}) {
  const load = loader({
    'next/link': plain, '@/components/Footer': plain, '@/components/OrganicCtaLink': plain,
    '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null }) },
    '@/lib/growth/useWelcome20Deadline': { useWelcome20OfferLive: () => false },
    '@/lib/analytics': { trackEvent() {} }, '@/app/youtube-shorts-from-topic/TopicGeneratorForm': plain,
    '@/components/seo/BuyerQuestions2111': { BuyerBatch2Lead: plain, BuyerBatch2Details: plain },
  }, changes)
  const { LOTE1_NICHES, lote1LandingFilm } = load(data)
  const cartoon = LOTE1_NICHES.cartoon
  const seconds = load('lib/freeTierOffer.ts').TRIAL_FREE_FILM_SECONDS
  for (const text of [cartoon.metaDescription, cartoon.intro, cartoon.faq[0].a, cartoon.answer.rows.find(([k]) => k === 'Film trial')[1]]) {
    assert.ok(text.includes(seconds + '-second') && /supported countries/i.test(text) &&
      /watermark/i.test(text) && /no card/i.test(text) && /free/i.test(text), 'regional trial')
  }
  assert.match(cartoon.faq[0].a, /^Yes\..*Cartoon editor uses paid plan credits/)
  const page = load(landing)
  const html = renderToStaticMarkup(page.default({ pageKey: key }))
  const meta = page.lote1LandingMetadata(key)
  assert.doesNotMatch(html.replace(/<\/?h3\b[^>]*>/gi, '') + JSON.stringify(meta), /MiniMax|\bH3\b|Seedance|Kling 3/i, 'retired engine')
  const offer = load('lib/growth/buyCreatorOffer.ts').buyCreatorCopy('en', false, 'off', false, 'short_film')
  assert.doesNotMatch(offer.note, /MiniMax|\bH3\b|Seedance|Kling 3/i, 'retired engine')
  assert.match(offer.note, /Check the cost for your engine/, 'product-specific credit guidance')
  const video = lote1LandingFilm(key)
  assert.equal(video?.engine, 'cinematic_omni', 'approved example')
  const engine = load('lib/cinematic/geminiNaEsteiraChave2511.ts').GEMINI_OMNI_NOME_PUBLICO_2511
  assert.ok(meta.description.includes(engine) && html.includes(engine))
  for (const src of [video.previewPath, video.posterPath]) {
    assert.ok(existsSync('public' + src) && html.includes(src))
  }
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1]))
  assert.equal(schemas.find(s => s['@type'] === 'VideoObject').contentUrl, 'https://www.usekineo.com' + video.previewPath)
  assert.ok(JSON.stringify(schemas.find(s => s['@type'] === 'FAQPage')).includes(engine))
  for (const file of [landing, 'app/free-ai-shorts/[niche]/CartoonLandingOffer.tsx']) {
    assert.match(changes[file] ?? read(file), /<LiveStatsBadge filmsOnly/, 'count near action')
  }
  const openingFile = 'components/siteNovo/SalviaOpening.tsx'
  assert.match(changes[openingFile] ?? read(openingFile), /<LiveStatsBadge hideWeekly/, 'opening shows the canonical total near the action')
}
verify()
for (const [file, from, to, reason] of [
  [data, "metaDescription: publicFreeFirstFilmOfferSentence('en')", 'metaDescription: false', /regional trial/],
  [data, 'In supported countries, eligible accounts get their first ${FREE_S}-second film free,', 'All accounts get their first ${FREE_S}-second film free,', /regional trial/],
  ['lib/growth/buyCreatorOffer.ts', "page === 'short_film'", 'false', /product-specific credit guidance/],
  ['lib/growth/buyCreatorOffer.ts', 'Paid films have no watermark.', 'Seedance films have no watermark.', /retired engine/],
  [data, 'Watch a real Kineo film made with', 'Seedance 1.5 or', /retired engine/],
  [data, 'b00c9ae8-', 'deadbeef-', /approved example/],
  [landing, '<LiveStatsBadge filmsOnly', '<LiveStatsBadge', /count near action/],
]) {
  const src = read(file)
  assert.equal(src.split(from).length, 2, from)
  assert.throws(() => verify({ [file]: src.replace(from, to) }), reason)
}
console.log('PASS · regional trial, metadata, FAQ, video schema, approved media, three counters, 7/7 mutants')
