// Offline server HTML. Only the dated statements listed below may change.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { loader, read } from '../docs/recreate-0911/test-recreate.cjs'
const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser')
const href = '/ai-short-film-generator', page = 'app' + href + '/page.tsx'
const stubs = {
  'next/navigation': { usePathname: () => href, useSearchParams: () => new URLSearchParams(), useRouter: () => ({}) },
  'next/link': { __esModule: true, default: ({ prefetch, ...props }) => React.createElement('a', props) },
  '@/lib/analytics': { trackEvent() {} }, '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null }) },
}
const render = (load, file, props = {}) => renderToStaticMarkup(React.createElement(load(file).default, props))
const load = loader(stubs)
const prior = loader(stubs, Object.fromEntries([page, 'components/Footer.tsx', 'components/Lote1Landing.tsx', 'lib/seo/paginasLote1.ts'].map(f =>
  [f, execFileSync('git', ['show', '59ed40aaa5c2fb49f4e824167d47544f20573dc8:' + f], { encoding: 'utf8' })])))
const visible = html => parse(html.replace(/<(script|style)\b[^>]*>[^]*?<\/\1>/g, ''))
const original = visible(render(prior, page))
const textNodes = el => el.nodeType === 3 ? [el.text.trim()] : el.childNodes.flatMap(textNodes)
const oldLines = textNodes(original).filter(Boolean)
const { STANDARD_DURATIONS } = load('lib/standardDurations')
const { creditCostForDuration } = load('lib/credits/vitrine2701')
const { TRIAL_FREE_FILM_SECONDS } = load('lib/freeTierOffer')
const wait = load('lib/pricingConfianca3011').RENDER_TIME_TYPICAL
const lengths = new Intl.ListFormat('en', { type: 'disjunction' }).format(STANDARD_DURATIONS.map(String))
function verify(html) {
  const doc = visible(html)
  for (const line of oldLines) {
    const expected = line.replace('The example below uses', 'The example above uses')
      .replace(' in about 6 minutes.', '. ' + wait + '. Longer films can take more time.')
      .replace('choose a 90-second film', 'split it into separate shorts')
      .replace('Paid films target 35, 60 or 90 seconds.', 'Standard films target ' + lengths + ' seconds.')
    assert.ok(doc.text.includes(expected), 'missing: ' + expected)
  }
  assert.deepEqual(doc.querySelectorAll('h1').map(el => el.text), ['AI short film generator'])
  const stage = doc.querySelector('.hz-abre')
  assert.equal(stage.querySelector('h1').id, 'short-film-title')
  assert.equal(stage.querySelector('form').getAttribute('action'), '/create/film')
  assert.equal(stage.querySelector('.hz-vai').text, 'Generate video')
  assert.equal(stage.querySelector('.cena-roteiro').text, 'Use my script')
  assert.ok(doc.querySelector('[data-pagina-clara="topo"]') && doc.querySelector('footer'))
  const { CENAS_ZERO, capaZero } = load('lib/home/homeZeroCenas')
  const scenes = stage.querySelectorAll('.hz-fitas button')
  assert.equal(new Set(scenes.map(b => b.getAttribute('data-id'))).size, 3)
  assert.equal(scenes.length, 3)
  for (const button of scenes) {
    const film = CENAS_ZERO.find(c => c.nome === button.getAttribute('data-id'))
    assert.ok(film?.pronto && film.tipo === 'film')
    assert.equal(button.getAttribute('aria-label'), film.frase)
  }
  const first = CENAS_ZERO.find(c => c.nome === stage.getAttribute('data-id'))
  assert.equal(stage.querySelector('.hz-exemplo').text, first.frase)
  assert.equal(stage.querySelector('picture img[fetchPriority="high"]').getAttribute('src'), capaZero(first.nome))
  assert.match(doc.querySelector('h2').text, /story or script.*short film.*movie trailer.*cinematic scene/i)
  const plan = '[data-kineo="buy-creator-cta"]'
  assert.equal(doc.querySelector(plan).outerHTML, original.querySelector(plan).outerHTML)
  assert.ok(html.indexOf('</table>') < html.indexOf('data-kineo="buy-creator-cta"'))
  assert.ok(html.indexOf('</table>') < html.indexOf('What is your short film about?'))
  assert.ok(doc.text.includes(wait) && doc.text.includes('vertical 9:16'))
  assert.doesNotMatch(doc.text, /without (?:a )?narrat|no narrat|silent film|narrat(?:or|ion)[ -]free|horizontal|90.second film/i)
  const schemas = parse(html).querySelectorAll('script[type="application/ld+json"]').map(el => JSON.parse(el.rawText))
  const faq = schemas.find(s => s['@type'] === 'FAQPage').mainEntity
  const questions = doc.querySelectorAll('h3').filter(h => h.text.endsWith('?')).map(h => [h.text, h.parentNode.querySelector('p').text])
  assert.deepEqual(questions, faq.map(item => [item.name, item.acceptedAnswer.text]))
  for (const q of ['How do I turn my story into a short film with AI?', 'Can AI make a movie trailer from a script?',
    'Can I make a cinematic scene from one prompt?', 'How long can the film be?', 'Will the same character stay through the film?',
    'Can I use my own script word for word?', 'Is the first film free?']) assert.ok(questions.some(([title]) => title === q), q)
  const video = schemas.find(s => s['@type'] === 'VideoObject')
  assert.match(video.uploadDate, /T\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/)
  const approved = load('lib/homeVideoCuration').APPROVED_HOME_VIDEOS_REAL_0812
  const videos = doc.querySelectorAll('video').map(v => v.getAttribute('src'))
  assert.deepEqual(videos, [new URL(video.contentUrl).pathname])
  assert.ok(approved.some(v => v.videoPath === videos[0] && v.ownershipEvidence === 'founder_confirmed_owned'))
  const rows = doc.querySelectorAll('tbody tr').map(tr => tr.querySelectorAll('th,td').map(c => c.text))
  assert.deepEqual(rows.map(([time, fit, cost, trial]) => [time, !!fit, cost, trial]), STANDARD_DURATIONS.map(s =>
    [s + ' s', true, String(creditCostForDuration('cinematic_ai', true, s)), s === TRIAL_FREE_FILM_SECONDS ? 'Yes' : 'No']), 'cost table')
  const ideas = doc.querySelectorAll('.short-film-guide article')
  assert.equal(ideas.length, 3)
  for (const card of ideas) {
    assert.match(card.querySelector('button').text, /Copy/)
    const url = new URL(card.querySelector('a').getAttribute('href').replaceAll('&amp;', '&'), 'https://www.usekineo.com')
    assert.equal(url.pathname, '/create/film')
    assert.equal(url.searchParams.get('ideia'), card.querySelector('blockquote').text)
  }
}
const html = render(load, page)
// The browser reads a style sheet raw, so an escaped character there differs from what React expects and the page is built twice.
assert.doesNotMatch(html, /<style[^>]*>[^<]*&(?:gt|lt|quot|amp|#x27);/)
verify(html)
assert.throws(() => verify(html.replace('One Paragraph In', '')), /missing/)
assert.throws(() => verify(html.replace('A perfect match', '')), assert.AssertionError)
assert.throws(() => verify(html + '<p>Make a film without a narrator</p>'), { operator: 'doesNotMatch' })
const prices = load('lib/credits/vitrine2701')
const mutant = loader({ ...stubs, '@/lib/credits/vitrine2701': { ...prices, creditCostForDuration: (...args) => creditCostForDuration(...args) + 1 } })
assert.throws(() => verify(render(mutant, page)), /cost table/)
const link = markup => assert.ok(parse(markup).querySelectorAll('a').some(a => a.getAttribute('href') === href && a.text.includes('AI short film generator')))
assert.match(read('app/KineoLanding.tsx'), /<Footer [^>]*homeCompact showShortFilmGuide/)
link(render(load, 'components/Footer', { homeCompact: true, showShortFilmGuide: true, showStats: false }))
link(render(load, 'app/free-ai-shorts/[niche]/page', { params: { niche: 'cartoon' } }))
for (const slug of ['story-videos', 'text-to-video']) link(render(load, 'app/ai-video-generator/for/[slug]/page', { params: { slug } }))
link(render(load, 'app/free-ai-shorts-generator/page'))
assert.match(await load('app/llms.txt/route').GET().text(), /AI short film generator\]\(https:\/\/www.usekineo.com\/ai-short-film-generator\) for a short film, movie trailer or cinematic scene from a story or script/)
console.log('PASS retained copy, FAQ, video, pricing, editor, five inbound links and llms.txt')
