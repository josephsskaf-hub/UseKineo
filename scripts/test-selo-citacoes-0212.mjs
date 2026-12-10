import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { runInNewContext } from 'node:vm'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const flag = 'lib/cinematic/filme15sSemH30212.ts'
const changed = [
  'app/models-pricing/page.tsx',
  'components/H3TurboDetails.tsx',
  'lib/seo/buyerAnswers2011.ts',
  'lib/seo/paginasCitadas0511.ts',
  'lib/seo/trafficCitation2310.ts',
]
const faqFiles = ['lib/growth/h3TurboPage.ts', 'lib/growth/h3TurboLocalized.ts', 'lib/growth/storyVideoPage.ts', 'lib/growth/runwayAlternativePage.ts']
const base = 'e1fe7ea3a4d194339f89c5d3a14ae377336cc6a2'
const oldSources = Object.fromEntries([...changed, ...faqFiles].map(file => [
  file, execFileSync('git', ['show', base + ':' + file], { encoding: 'utf8' }),
]))

function render(mode, replacements = {}) {
  const original = source(flag)
  const load = offlineModules({ replacements: {
    ...replacements, [flag]: original.replace(/(FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = )'(internal|off|public)'/, "$1'" + mode + "'"),
  } })
  assert.equal(load(flag).FILME_15S_SEM_H3_0212, mode)
  const { CitationDetails } = load('components/seo/TrafficCitation2310.tsx')
  const H3 = load('components/H3TurboDetails.tsx').default
  const buyer = load('lib/seo/buyerAnswers2011.ts').BUYER_2011
  const data = load('lib/seo/trafficCitation2310.ts').TRAFFIC_CITATIONS.seedance
  const pricing = load('app/models-pricing/page.tsx')
  const models = renderToStaticMarkup(React.createElement(pricing.default))
  const results = { buyer: buyer.h3.answer, faq: data.faq[0].a, citation: data.answer, models, metadata: JSON.stringify(pricing.generateMetadata()) }
  for (const page of ['home','text','urdu','seedance','portuguese','horror']) {
    results[page] = renderToStaticMarkup(React.createElement(CitationDetails, {page}))
  }
  for (const language of ['en','fr','de']) {
    results[language] = renderToStaticMarkup(React.createElement(H3, {language}))
  }
  const engine = load('lib/growth/h3TurboPage.ts').H3_TURBO_PAGE
  const localized = load('lib/growth/h3TurboLocalized.ts').H3_TURBO_LOCALIZED
  const story = load('lib/growth/storyVideoPage.ts').STORY_VIDEO_COPY
  const runway = load('lib/growth/runwayAlternativePage.ts').RUNWAY_ALTERNATIVE
  const answer = (items, question) => {
    const item = items.find(f => f.q === question)
    assert.ok(item, question)
    return item.a
  }
  results.engineQuestion = answer(engine.faq, 'Which model renders the scenes?')
  results.frenchQuestion = answer(localized.fr.faq(0, ''), 'Quel modèle crée les scènes ?')
  results.germanQuestion = answer(localized.de.faq(0, ''), 'Welches Modell erzeugt die Szenen?')
  results.storyQuestion = story.engineAnswer
  results.runwayQuestion = answer(runway.faq, 'Which model does the Kineo standard film use?')
  return results
}

const before = render('internal', oldSources)
// Only the reviewed English page stamp moved. Keep every character of the price table and FAQ pinned.
const oldStamp = 'dateTime="2026-11-17">November 17, 2026'
assert.ok(before.en.includes(oldStamp))
before.en = before.en.replace(oldStamp, 'dateTime="2026-12-10">December 10, 2026')
for (const mode of ['off', 'internal']) assert.deepEqual(render(mode), before, mode + ' must preserve markup and FAQ')
function checkPublic(replacements) {
  const values = render('public', replacements)
  for (const [page, text] of Object.entries(values)) {
    if (page === 'metadata') continue
    assert.match(text, /9:16/, page)
    assert.match(text, /Gemini Omni Flash 1\.2[^<.]{1,60}Kling 4\.0[^<.]{1,60}MiniMax H3 Turbo/, page)
  }
  const short = /A paid 15-second vertical \(9:16\) Standard film without a star photo costs \d+ credits/
  assert.match(values.citation, short)
  assert.doesNotMatch(values.citation, /Kineo uses MiniMax H3 Turbo to build narrated films/)
  assert.match(values.metadata, /paid 15s Standard offer/)
  const schema = values.models.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1]
  assert.match(JSON.parse(schema).mainEntity[0].acceptedAnswer.text, short)
  assert.match(values.models, short)
  for (const [locale, heading] of Object.entries({
    en: 'Standard film cost by duration',
    fr: 'Coût d’un film standard par durée',
    de: 'Kosten eines Standardfilms nach Länge',
  })) assert.ok(values[locale].includes('>' + heading + '</h2>'), locale)
  assert.match(values.buyer, /60-second standard film use MiniMax H3 Turbo/)
  assert.match(values.faq, /landscape film and a 60-second standard film use MiniMax H3 Turbo/)
  assert.match(values.portuguese, /apenas como última opção/)
  assert.match(values.fr, /en dernier recours/)
  assert.match(values.de, /als letzte Ausweichoption/)
}
checkPublic({})
for (const file of [...changed, ...faqFiles]) assert.throws(() => checkPublic({ [file]: oldSources[file] }), assert.AssertionError, file)
console.log('11 citation surfaces and 5 exact FAQ answers; OFF/internal byte parity; PUBLIC checked; 9 source reversions detected.')

const sitemapSource = source('app/sitemap.ts').replace(/\r\n/g, '\n')
const mapBody = sitemapSource.match(/  if \(!standardFilm15Offer\(15, '9:16'\)\) return entries\n[\s\S]*?\n(?=})/)?.[0]
assert.ok(mapBody, 'the sitemap uses the actual short-film guard')
const load = offlineModules()
const { PAGINAS_CITADAS_0511_PATHS } = load('lib/seo/paginasCitadas0511.ts')
const { CITATION_TOOL_DRAFT_SLUGS } = load('lib/growth/citationPagesRelease.ts')
const { intentPagePath } = load('lib/seo/intentPages.ts')
const stamped = [
  '/', '/ai-video-generator/seedance', '/text-to-video-shorts', '/free-ai-shorts/horror',
  '/ai-video-generator/for/urdu', '/gerador-de-shorts-gratis', '/pricing',
  '/ai-video-generator/seedance/fr', '/ai-video-generator/seedance/de',
  '/alternatives/runwayml',
  ...CITATION_TOOL_DRAFT_SLUGS.map(intentPagePath),
]
const editorial = [
  '/claude-connector', '/arena', '/seedance-vs-veo-vs-kling',
  '/ai-video-generator/for/story-videos',
  '/ai-video-generator/free-script-to-faceless-video',
  '/vs/invideo-alternatives-faceless-shorts',
  '/ai-video-generator/faceless-shorts-under-30',
  '/ai-video-generator/horror-story-60-seconds',
]
const editorialStamp = '2026-12-03T03:00:00.000Z'
const oldDate = '2026-11-05T12:00:00.000Z'
const stamp = '2026-12-02T12:00:00.000Z'
const recent = new Date('2026-12-03T12:00:00.000Z')
const unchanged = ['/create/film', '/ai-video-generator/kling-4', '/ai-video-generator/seedance/es']
const tables = new Set([
  '/models-pricing', '/ai-video-generator/seedance', '/ai-video-generator/seedance/fr',
  '/ai-video-generator/seedance/de', '/ai-video-generator/for/story-videos', '/alternatives/runwayml',
])
const tableStamp = '2026-12-03T08:23:00.000Z'
const entries = [...new Set([...stamped, ...editorial, ...tables, ...unchanged])].map(path => ({
  url: 'https://www.usekineo.com' + path, lastModified: oldDate, priority: 0.8,
}))
function checkSitemap(body) {
  const map = (mode, input) => runInNewContext('(() => {\n' + body + '\n})()', {
    entries: input, Date, URL, PAGINAS_CITADAS_0511_PATHS, CITATION_TOOL_DRAFT_SLUGS, intentPagePath,
    standardFilm15Offer: (duration, aspect) => load('lib/cinematic/standardFilmOffer0212.ts').standardFilm15Offer(duration, aspect, mode),
  })
  for (const mode of ['off', 'internal']) assert.equal(map(mode, entries), entries)
  const updated = map('public', entries)
  assert.equal(updated.length, entries.length)
  for (const [index, entry] of entries.entries()) {
    const actual = updated[index]
    assert.equal(actual.url, entry.url)
    assert.equal(actual.priority, entry.priority)
    const path = new URL(entry.url).pathname
    const expected = tables.has(path) ? tableStamp : editorial.includes(path) ? editorialStamp : stamped.includes(path) ? stamp : oldDate
    assert.equal(new Date(actual.lastModified).toISOString(), expected, entry.url)
  }
  const newer = { ...entries[0], lastModified: recent }
  assert.equal(map('public', [newer])[0], newer)
  const newerEditorial = { ...entries.find(entry => entry.url.endsWith('/arena')), lastModified: recent }
  assert.equal(map('public', [newerEditorial])[0], newerEditorial)
}
checkSitemap(mapBody)
assert.throws(() => checkSitemap(mapBody.replace('return entries', 'entries')), assert.AssertionError)
assert.throws(() => checkSitemap(mapBody.replace('previous && previous >= reviewed', 'false')), assert.AssertionError)
const withoutArena = mapBody.replace(/^\s*'\/arena',\n/m, '\n')
assert.notEqual(withoutArena, mapBody, 'the Arena sitemap mutation must change its source')
assert.throws(() => checkSitemap(withoutArena), assert.AssertionError)
console.log('Sitemap: URLs alteradas em public, carimbos editoriais, OFF/internal idênticos e datas mais recentes preservadas; 3 mutantes.')
