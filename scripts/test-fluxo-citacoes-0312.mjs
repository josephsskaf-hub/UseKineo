import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const story = 'app/ai-video-generator/for/[slug]/page.tsx'
const horror = 'app/free-ai-shorts/[niche]/page.tsx'
const reels = 'app/how-much-do-instagram-reels-pay/page.tsx'
const release = 'lib/growth/citationFilmRelease.ts'
const blank = () => null
const plain = ({ children }) => React.createElement('div', null, children)
const mocks = Object.fromEntries(['Footer', 'BuyCreatorCta', 'NicheHouseFilm'].map(name => [
  'components/' + name + '.tsx', { __esModule: true, default: plain },
]))
mocks['lib/analytics.ts'] = { trackEvent() {}, trackClosedEvent() {}, rememberSignupCampaign() {} }
mocks['lib/scriptLibrary.ts'] = { SCRIPT_VERTICAL_SLUGS: [] }
mocks['app/alternatives/[competitor]/page.tsx'] = { COMPETITOR_SLUGS: [] }
mocks['lib/publicSurfacePolicy.ts'] = { CUSTOMER_VIDEO_PUBLIC_SURFACE_ENABLED: false }
mocks['lib/supabase/client.ts'] = { createClient() { throw Error('Unexpected auth during SSR') } }
mocks['app/localized-public.module.css'] = { __esModule: true, default: { page: 'page', examples: 'examples' } }
mocks['app/examples/ExampleLiveMedia.tsx'] = { __esModule: true, default: blank }
mocks['components/ExitIntentOffer.tsx'] = { __esModule: true, default: blank }
mocks['components/seo/PaginaClara.tsx'] = {
  PaginaClaraTopo: blank,
  PaginaClaraCards: () => React.createElement('div', { 'data-shared-cards': true }),
  PaginaClaraVitrine: blank,
}
const replacements = {
  'lib/gptHandoff.ts': source('lib/gptHandoff.ts').replace("import { createHash } from 'node:crypto'", "const createHash = () => { throw Error('Unexpected hash') }"),
}
const load = offlineModules({ mocks, replacements })
const base = offlineModules({ mocks, replacements: { ...replacements, 'app/sitemap.ts': execFileSync('git', ['show', 'b3bb49596:app/sitemap.ts'], { encoding: 'utf8' }) } })
const historicalFiles = [story, horror, 'app/sitemap.ts', 'lib/growth/storyVideoPage.ts', 'lib/seo/intentPages.ts', 'lib/seo/paginasCitadas0511.ts', 'lib/seo/paginasLote1.ts', 'lib/seo/paginasLote1Paths.ts', 'lib/seo/trafego2310.ts']
const historical = offlineModules({ mocks, replacements: {
  ...replacements,
  ...Object.fromEntries(historicalFiles.map(file => [file, execFileSync('git', ['show', 'b2b840c8b:' + file], { encoding: 'utf8' })])),
} })
const render = (loader, file, params = {}) => renderToStaticMarkup(React.createElement(loader(file).default, { params }))
const storyHtml = render(load, story, { slug: 'story-videos' })
const horrorHtml = render(load, horror, { niche: 'horror' })
assert.match(source(story), /export const dynamic = 'force-static'/)
assert.match(source(story), /export const dynamicParams = false/)
for (const [html, answer, lead] of [[storyHtml, 'Kineo turns an idea or a narration script', 'data-bq-lead="story"'], [horrorHtml, 'data-citation-answer="horror"', 'data-bq-lead="horror"']]) {
  assert.ok(html.indexOf(answer) > 0 && html.indexOf(lead) > html.indexOf('data-citation-film-facts="en"'))
  assert.match(html, /<time dateTime="2026-12-03"/i)
}
const localized = 'app/free-shorts-generator/[lang]/page.tsx'
for (const language of ['de', 'fr', 'es']) {
  const file = language === 'es' ? 'app/generador-de-shorts-gratis/page.tsx' : localized
  const html = render(load, file, { lang: language })
  assert.ok(html.includes('data-citation-film-facts="' + language + '"'))
  assert.match(html, /Gemini Omni Flash 1\.2/)
  assert.match(html, /Kling 4\.0/)
  assert.doesNotMatch(html, /Kineo (nutzt|utilise|usa) Seedance/)
}
for (const language of ['ur', 'hi', 'it', 'nl', 'pl']) {
  assert.ok(!render(load, localized, { lang: language }).includes('data-citation-film-facts='))
}
for (const [html, cta] of [[storyHtml, 'Prepare this story'], [horrorHtml, 'Start with a horror idea']]) {
  assert.ok(html.indexOf(cta) >= 0 && html.indexOf(cta) < html.indexOf('data-shared-cards'))
}
assert.match(horrorHtml, /href="#niche-starter-horror"/)
assert.match(horrorHtml, /In supported countries, new accounts/)
assert.doesNotMatch(horrorHtml, /Create my free Short|Start free —|Make my best Scary Stories &amp; Horror film free/)
const storyHref = storyHtml.match(/<a\b[^>]*href="([^"]+)"[^>]*>Prepare this story/)?.[1]
assert.ok(storyHref, 'Story renders its own handoff')
const storyLink = new URL(storyHref.replaceAll('&amp;', '&'), 'https://www.usekineo.com')
const destination = new URL(storyLink.searchParams.get('redirect') ?? storyLink.href, 'https://www.usekineo.com')
assert.equal(destination.searchParams.get('intent_campaign'), 'intent_story-videos')
assert.ok(destination.searchParams.get('prompt') ?? destination.searchParams.get('ideia'))
for (const [file, params, path] of [[story, { slug: 'story-videos' }, '/ai-video-generator/for/story-videos'], [horror, { niche: 'horror' }, '/free-ai-shorts/horror']]) {
  assert.equal(load(file).generateMetadata({ params }).alternates.canonical, 'https://www.usekineo.com' + path)
}
for (const mode of ['public', 'off']) {
  const loader = offlineModules({ mocks, replacements: { ...replacements, [release]: source(release).replace(/= '(off|internal|public)'\s*$/, "= '" + mode + "'") } })
  const html = render(loader, reels).replace(/<script\b[\s\S]*?<\/script>/g, '')
  assert.equal((html.match(/adjusts them for audience demographics and engagement\./g) ?? []).length, 1)
  assert.equal((html.match(/<form\b/g) ?? []).length, 1)
  const exposure = html.indexOf('data-organic-film-box="/how-much-do-instagram-reels-pay"')
  if (mode === 'public') {
    assert.ok(exposure > html.indexOf('Instagram does not publish a pay rate'))
    assert.match(html, /action="\/api\/citations\/film-entry"/)
  } else assert.equal(exposure, -1)
  assert.match(html, /href="#reels-start-a-short"/)
  assert.equal((html.match(/id="reels-start-a-short"/g) ?? []).length, 1)
}

const dates = loader => new Map(loader('app/sitemap.ts').default().map(entry => [new URL(entry.url).pathname, new Date(entry.lastModified).toISOString()]))
const oldDates = dates(base)
const newDates = dates(load)
assert.deepEqual([...newDates.keys()], [...oldDates.keys()])
const changed = [...newDates.keys()].filter(path => newDates.get(path) !== oldDates.get(path))
assert.deepEqual(changed.sort(), ['/ai-video-generator/for/story-videos', '/free-ai-shorts/horror', '/free-shorts-generator/de', '/free-shorts-generator/fr', '/generador-de-shorts-gratis'])
for (const path of changed) {
  assert.ok(newDates.get(path) > oldDates.get(path))
  console.log(path, oldDates.get(path), '→', newDates.get(path))
}
const historicalDates = dates(historical)
for (const [file, params, path] of [[story, { slug: 'story-videos' }, changed[0]], [horror, { niche: 'horror' }, changed[1]]]) {
  const meta = historical(file).generateMetadata({ params })
  assert.equal(meta.alternates.canonical, 'https://www.usekineo.com' + path)
  console.log('15/11 fixture:', path, meta.title, historicalDates.get(path))
}
console.log('PASS: CTA antes dos cartões, canonical, caixa ON/OFF, campanha Story e datas seletivas (SSR local)')
