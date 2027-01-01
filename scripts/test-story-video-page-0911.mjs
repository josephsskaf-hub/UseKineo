import { originalLayout } from './test-support/intent-opening.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const plain = ({ children }) => React.createElement('div', null, children)
const mocks = {
  'components/Footer.tsx': { __esModule: true, default: plain },
  'components/OrganicCtaLink.tsx': { __esModule: true, default: ({ children, source, placement, ...props }) => React.createElement('a', { ...props, 'data-source': source, 'data-placement': placement }, children) },
  'components/seo/PaginaClara.tsx': { PaginaClaraTopo: plain, PaginaClaraCards: plain, PaginaClaraVitrine: plain },
}
const pagePath = 'app/ai-video-generator/for/[slug]/page.tsx'
const dataPath = 'lib/seo/intentPages.ts'
const beforeSources = Object.fromEntries([pagePath, dataPath].map(path => [path, execFileSync('git', ['show', `bb260242a:${path}`], { encoding: 'utf8' })]))
// Controls follow the approved published version; bb260242a remains the historical VideoObject/CTA fixture.
// KINEO-CREDITO-POR-SEGUNDO-2612 — the controls predate the per-second rule: today's page is compared with them under their rule, on any day.
const rule = 'lib/credits/regraDaVitrine2612.ts', perFilm = source(rule).replace('regraDeQuemChega(Date.now())', "'filme'")
assert.ok(perFilm.includes("??= 'filme')"), 'rule pin anchor')
const controls = offlineModules({ mocks, replacements: { [rule]: perFilm, ...Object.fromEntries([pagePath, dataPath].map(path => [path, execFileSync('git', ['show', `89bc23e72:${path}`], { encoding: 'utf8' })])) } })
const loadInControlsRule = offlineModules({ mocks, replacements: { [rule]: perFilm } })
const load = offlineModules({ mocks })
const before = offlineModules({ mocks, replacements: beforeSources })
const render = (loader, slug) => renderToStaticMarkup(React.createElement(loader(pagePath).default, { params: { slug } }))
const html = render(load, 'story-videos')
const oldHtml = render(before, 'story-videos')
// The video date gained a time and a zone. The day itself must be the same.
const dayOnly = text => text.replace(/("uploadDate":"\d{4}-\d\d-\d\d)T00:00:00\+00:00/g, '$1')
const schemas = text => [...dayOnly(text).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]))
const videos = text => schemas(text).filter(Array.isArray)
assert.deepEqual(videos(html), videos(oldHtml), 'Historical VideoObjects retain their actual engine attribution')
assert.doesNotMatch(html, /MiniMax/i)
assert.match(html, /Choose Standard/)
assert.match(html, /A fox carries a lantern/)
assert.match(html, /Open in the Film editor/)
assert.match(html, /Character identity, faces, hands and small details can vary/)
assert.doesNotMatch(html, /Seedance 1\.5 Pro remains a text-to-video fallback/)
assert.match(html, /Paid Standard · 15 s · 9:16/i)
assert.doesNotMatch(html, /Make this film free|A written next episode|same character in every scene/)
assert.equal((html.match(/Prepare this story/g) ?? []).length, 2)
assert.match(html, /dateTime="2026-12-03"/i)
const faq = schemas(html).find(item => item['@type'] === 'FAQPage')
const expectedQuestions = [
  'Can I turn a one-line story into a video without filming myself?',
  'AI story video maker recurring character consistency?',
  'How do I give a short film a beginning, middle and end?',
  'Can I start from my own story script?',
  'Will the same character look identical in every scene?',
  'Do the example films prove the current model?',
  'How long will my story take to generate?',
  'Which model creates the story scenes?',
  'How much does it cost?',
  'How do I keep the same character across AI video scenes?',
]
assert.equal(faq.mainEntity.length, 10)
assert.deepEqual(new Set(faq.mainEntity.map(item => item.name)), new Set(expectedQuestions), 'original questions, buyer question, one-line story and continuity example')
const textOf = s => s.replace(/<[^>]+>/g,' ').replace(/&#(?:x([a-f\d]+)|(\d+));/ig,(_,h,d)=>String.fromCodePoint(parseInt(h||d,h?16:10))).replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim()
const visible = textOf(html.replace(/<script[\s\S]*?<\/script>/g,''))
for (const item of faq.mainEntity) assert.ok(visible.includes(textOf(item.acceptedAnswer.text)), 'every structured answer is visible')
for (const item of faq.mainEntity) assert.ok(html.includes(item.name), `Visible FAQ matches schema: ${item.name}`)
const cost = load('lib/credits/vitrine2701.ts').creditsPerReferenceVideo('cinematic_ai') // KINEO-CREDITO-POR-SEGUNDO-2612 — o preço de quem chega no dia em que o teste roda
assert.ok(faq.mainEntity.some(item => item.acceptedAnswer.text.includes(`${cost} credits`)))
const links = text => [...text.matchAll(/href="([^\"]+)"/g)].map(match => match[1].replaceAll('&amp;', '&')).filter(href => href.startsWith('/signup?'))
assert.ok(links(html).length > 0)
for (const href of links(html)) {
  const destination = new URL(href, 'https://www.usekineo.com')
  assert.equal(destination.searchParams.get('utm_source'), null)
  const studioLink = new URL(destination.searchParams.get('redirect'), destination.origin)
  assert.equal(studioLink.pathname, '/studio')
  assert.equal(studioLink.searchParams.get('intent_campaign'), 'intent_story-videos')
  assert.match(studioLink.searchParams.get('prompt'), /A fox carries a lantern/)
}
const signup = new URL(links(html)[0], 'https://www.usekineo.com')
const studio = new URL(signup.searchParams.get('redirect'), 'https://www.usekineo.com')
assert.equal(studio.searchParams.get('engine'), 'seedance')
assert.equal(studio.searchParams.get('intent_campaign'), 'intent_story-videos')
assert.equal(signup.searchParams.get('utm_source'), null)
const metadata = load(pagePath).generateMetadata({ params: { slug: 'story-videos' } })
assert.equal(metadata.alternates.canonical, 'https://www.usekineo.com/ai-video-generator/for/story-videos')
assert.match(metadata.description, /prompt or paste a script for a narrated story video/)
assert.doesNotMatch(metadata.description, /MiniMax/i)
assert.equal(dayOnly(originalLayout(render(loadInControlsRule, 'urdu'), render(controls, 'urdu'))), dayOnly(render(controls, 'urdu')), 'urdu keeps its existing output')
const reelsHtml = render(loadInControlsRule, 'instagram-reels')
const reelsOld = render(controls, 'instagram-reels')
assert.deepEqual(videos(reelsHtml), videos(reelsOld), 'instagram-reels preserves historical VideoObject attribution')
// Allow exactly the approved change to narrated Standard durations. Both the FAQ and JSON-LD must agree.
const oldLength = 'Yes: 15, 30, 35, 60 or 90 seconds depending on the engine, and 9:16, 16:9, 1:1 or 4:5.'
const currentLength = 'Standard narrated films support 15, 30, 35, 45 or 60 seconds. Choose 9:16, 16:9, 1:1 or 4:5.'
assert.ok(reelsOld.includes(oldLength), 'legacy duration control is still present')
assert.equal(dayOnly(originalLayout(reelsHtml, reelsOld)), dayOnly(reelsOld).replaceAll(oldLength, currentLength), 'instagram-reels keeps its existing output except for the precise duration correction')
const reelsFaq = schemas(reelsHtml).find(item => item['@type'] === 'FAQPage')
assert.equal(reelsFaq.mainEntity.find(item => item.name === 'Can I pick the length and the format?').acceptedAnswer.text, currentLength)
assert.ok(textOf(reelsHtml.replace(/<script[\s\S]*?<\/script>/g,'')).includes(currentLength), 'new Standard durations are visible too')
const launch = 'lib/engineLaunch.ts'
const flag = 'lib/cinematic/filme15sSemH30212.ts'
const storyData = 'lib/growth/storyVideoPage.ts'
const rollbackReplacements = {
  [launch]: source(launch).replace('H3_TURBO_PUBLIC = true', 'H3_TURBO_PUBLIC = false'),
  [flag]: source(flag).replace(/(FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = )'(internal|off|public)'/, "$1'off'"),
}
const rollback = offlineModules({ mocks, replacements: rollbackReplacements })
assert.equal(rollback(pagePath).generateMetadata({ params: { slug: 'story-videos' } }).description, metadata.description, 'Standard offer is independent of the old H3 flag')
// The free-film fallback is a separate switch; verify the standard story offer, not that independent label.
const rolledStory = rollback(storyData)
assert.doesNotMatch(rolledStory.STORY_VIDEO_COPY.intro, /H3 Turbo/)
assert.doesNotMatch(rolledStory.STORY_VIDEO_COPY.engineAnswer, /H3 Turbo/)
const rolledFaq = schemas(render(rollback, 'story-videos')).find(item => item['@type'] === 'FAQPage')
assert.match(rolledFaq.mainEntity.find(item => item.name === 'Which model creates the story scenes?').acceptedAnswer.text, /Choose Standard/)
assert.doesNotMatch(rolledFaq.mainEntity.find(item => item.name === 'Which model creates the story scenes?').acceptedAnswer.text, /H3 Turbo/)
assert.ok(render(rollback, 'story-videos').includes(rollback('lib/freeFilmEngine.ts').FREE_FILM_ENGINE_NAME), 'free-film label follows its own policy')
assert.match(render(rollback, 'story-videos'), /The standard 60-second story uses/)
console.log('PASS story offer, cost, FAQ, historical schema, CTA attribution, unrelated pages and H3 rollback. Offline only.')
