import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const story = 'app/ai-video-generator/for/[slug]/page.tsx'
const horror = 'app/free-ai-shorts/[niche]/page.tsx'
const reels = 'app/how-much-do-instagram-reels-pay/page.tsx'
const release = 'lib/growth/citationFilmRelease.ts'
const seal = 'lib/cinematic/filme15sSemH30212.ts'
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
const baseSitemap = execFileSync('git', ['show', '3e53b0ff7:app/sitemap.ts'], { encoding: 'utf8' })
// Preserve the exact six-page historical change. Later independent publications
// also add paths and advance dates, so verify today's sitemap separately.
const reviewedSitemap = execFileSync('git', ['show', '449553ca378cb61e5f7f99b5d985f99e95b4d21e:app/sitemap.ts'], { encoding: 'utf8' })
const historicalFiles = [story, horror, 'app/sitemap.ts', 'lib/growth/storyVideoPage.ts', 'lib/seo/intentPages.ts', 'lib/seo/paginasCitadas0511.ts', 'lib/seo/paginasLote1.ts', 'lib/seo/paginasLote1Paths.ts', 'lib/seo/trafego2310.ts']
const historical = offlineModules({ mocks, replacements: {
  ...replacements,
  ...Object.fromEntries(historicalFiles.map(file => [file, execFileSync('git', ['show', 'b2b840c8b:' + file], { encoding: 'utf8' })])),
} })
const render = (loader, file, params = {}) => renderToStaticMarkup(React.createElement(loader(file).default, { params }))
function assertNeutralSubmit(html, page) {
  const buttons = [...html.matchAll(/<button\b(?=[^>]*\btype="submit")[^>]*>([\s\S]*?)<\/button>/gi)]
  assert.ok(buttons.length, page + ' has a submit button')
  for (const [, label] of buttons) {
    assert.doesNotMatch(label.replace(/<[^>]+>/g, ''), /\b(?:free|gr[áa]tis|gratuit\w*|kostenlos\w*)\b/i, page + ' has a neutral submit button')
  }
}
const storyHtml = render(load, story, { slug: 'story-videos' })
const horrorHtml = render(load, horror, { niche: 'horror' })
assert.match(source(story), /export const dynamic = 'force-static'/)
assert.match(source(story), /export const dynamicParams = false/)
for (const [html, answer, lead] of [[storyHtml, 'Kineo turns an idea or a narration script', 'data-bq-lead="story"'], [horrorHtml, 'data-citation-answer="horror"', 'data-bq-lead="horror"']]) {
  assert.ok(html.indexOf(answer) > 0 && html.indexOf(lead) > html.indexOf('data-citation-film-facts="en"'))
  assert.match(html, /<time dateTime="2026-12-03"/i)
}
const localized = 'app/free-shorts-generator/[lang]/page.tsx'
assertNeutralSubmit(horrorHtml, 'horror')
for (const language of ['de', 'fr', 'es']) {
  const file = language === 'es' ? 'app/generador-de-shorts-gratis/page.tsx' : localized
  const html = render(load, file, { lang: language })
  assert.ok(html.includes('data-citation-film-facts="' + language + '"'))
  assertNeutralSubmit(html, language)
  assert.match(html, /Gemini Omni Flash 1\.2/)
  assert.match(html, /Kling 4\.0/)
  assert.doesNotMatch(html, /Kineo (nutzt|utilise|usa) Seedance/)
}
const frCopy = 'lib/seo/freeShortsGeneratorLangs.ts'
const frWithFreeSubmit = source(frCopy).replace("submit: 'Créer mon Short'", "submit: 'Créer mon Short gratuit'")
assert.notEqual(frWithFreeSubmit, source(frCopy))
const frMutant = offlineModules({ mocks, replacements: { ...replacements, [frCopy]: frWithFreeSubmit } })
assert.throws(() => assertNeutralSubmit(render(frMutant, localized, { lang: 'fr' }), 'fr'), assert.AssertionError)
for (const language of ['ur', 'hi', 'it', 'nl', 'pl']) {
  assert.ok(!render(load, localized, { lang: language }).includes('data-citation-film-facts='))
}
const storyOpening = storyHtml.slice(0, storyHtml.indexOf('data-shared-cards'))
assert.match(storyOpening, /<form[^>]*action="\/create\/film"[^>]*>[^]*?What should your film be about\?[^]*?<textarea[^>]*id="arrival-film-idea"[^>]*><\/textarea>[^]*?>Generate video<[^]*?>Use my script<\/button>/)
assert.match(storyOpening, /id="lumi-title">What should your film be about\?[^]*?<blockquote[^>]*>A fox carries a lantern[^]*?<button type="submit" name="prompt" value="A fox carries a lantern[^>]*>Open in the Film editor<\/button>/)
for (const [html, cta] of [[storyHtml, 'Open in the Film editor'], [horrorHtml, 'data-first-film="push63_niche_horror"']]) {
  assert.ok(html.indexOf(cta) >= 0 && html.indexOf(cta) < html.indexOf('data-shared-cards'))
}
assert.match(horrorHtml, /<form[^>]* data-first-film="push63_niche_horror"[^>]*>[\s\S]*?<textarea[^>]*>Every night,[\s\S]*?Continue to Film/)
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
  // Desde 25/12 a caixa mora na primeira tela, depois do título e da resposta curta, e não depende da chave das citações.
  const form = html.indexOf('<form'), title = html.indexOf('</h1>'), answer = html.indexOf('Instagram publishes no fixed payout')
  assert.ok(title > 0 && title < answer && answer < form && form < html.indexOf('Instagram does not publish a pay rate'), mode)
  assert.match(html, /name="intent_campaign" value="conv3012_how-much-do-instagram-reels-pay"/)
  assert.match(html, /href="#reels-start-a-short"/)
  assert.equal((html.match(/id="reels-start-a-short"/g) ?? []).length, 1)
}

const dates = loader => new Map(loader('app/sitemap.ts').default().map(entry => [new URL(entry.url).pathname, new Date(entry.lastModified).toISOString()]))
const revisedPaths = ['/ai-video-generator/for/story-videos', '/free-ai-shorts/horror', '/free-shorts-generator/de', '/free-shorts-generator/fr', '/generador-de-shorts-gratis', '/how-much-do-instagram-reels-pay']
for (const mode of ['off', 'internal', 'public']) {
  const sealSource = source(seal).replace(/(FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = )'(internal|off|public)'/, "$1'" + mode + "'")
  const modeReplacements = { ...replacements, [seal]: sealSource }
  const candidate = offlineModules({ mocks, replacements: modeReplacements })
  assert.equal(candidate(seal).FILME_15S_SEM_H3_0212, mode)
  const base = offlineModules({ mocks, replacements: { ...modeReplacements, 'app/sitemap.ts': baseSitemap } })
  const oldDates = dates(base)
  const newDates = dates(offlineModules({ mocks, replacements: { ...modeReplacements, 'app/sitemap.ts': reviewedSitemap } }))
  const liveDates = dates(candidate)
  assert.deepEqual([...candidate('lib/seo/citationFilmReview0312.ts').CITATION_FILM_REVIEW_PATHS].sort(), revisedPaths)
  assert.deepEqual([...newDates.keys()], [...oldDates.keys()])
  assert.deepEqual([...newDates.keys()].filter(path => newDates.get(path) !== oldDates.get(path)).sort(), revisedPaths)
  for (const path of revisedPaths) {
    assert.ok(liveDates.has(path) && liveDates.get(path) >= newDates.get(path), 'Missing or regressed ' + path)
    assert.equal(newDates.get(path), '2026-12-03T18:47:00.000Z', mode + ' ' + path)
    assert.ok(newDates.get(path) > oldDates.get(path), mode + ' ' + path)
    if (mode === 'public') console.log(path, oldDates.get(path), '→', newDates.get(path))
  }
}
const historicalDates = dates(historical)
for (const [file, params, path] of [[story, { slug: 'story-videos' }, revisedPaths[0]], [horror, { niche: 'horror' }, revisedPaths[1]]]) {
  const meta = historical(file).generateMetadata({ params })
  assert.equal(meta.alternates.canonical, 'https://www.usekineo.com' + path)
  console.log('15/11 fixture:', path, meta.title, historicalDates.get(path))
}
console.log('PASS: CTA antes dos cartões, canonical, caixa ON/OFF, campanha Story e datas seletivas (SSR local)')
