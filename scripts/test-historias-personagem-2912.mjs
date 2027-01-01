// node scripts/test-historias-personagem-2912.mjs [antes.html depois.html]
// No SDK, network, account or render. Optional inputs are complete, uncompressed Next responses.
import { originalLayout } from './test-support/intent-opening.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const require = createRequire(import.meta.url)
const { parse } = require('next/dist/compiled/node-html-parser')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const page = 'app/ai-video-generator/for/[slug]/page.tsx'
const builder = 'components/seo/StoryCharacterBuilder.tsx'
const story = 'lib/growth/storyVideoPage.ts'
const slug = 'story-videos', path = '/ai-video-generator/for/' + slug
const question = 'How do I keep the same character across AI video scenes?'
const campaign = 'intent_story-videos'
const base = 'f17b8c4a5'
const prior = file => execFileSync('git', ['show', base + ':' + file], { encoding: 'utf8', windowsHide: true })
const plain = () => null
const mocks = {
  'lib/kineoFacts.ts': createOfflineLoader()('lib/kineoFacts.ts'),
  'components/Footer.tsx': { __esModule: true, default: plain },
  'components/seo/PaginaClara.tsx': { PaginaClaraTopo: plain, PaginaClaraVitrine: plain, PaginaClaraCards: () => React.createElement('div', { id: 'cards' }) },
  'lib/scriptLibrary.ts': { SCRIPT_VERTICAL_SLUGS: [] },
  'app/alternatives/[competitor]/page.tsx': { COMPETITOR_SLUGS: [] },
  'app/free-ai-shorts/[niche]/page.tsx': { NICHE_SLUGS: [] },
  'lib/analytics.ts': { trackEvent() { assert.fail('event during SSR') } },
}
const load = offlineModules({ mocks })
const previous = offlineModules({ mocks, replacements: Object.fromEntries([page, story, 'components/seo/ArrivalIdeaForm.tsx', 'app/sitemap.ts'].map(f => [f, prior(f)])) })
const render = (modules, name) => renderToStaticMarkup(React.createElement(modules(page).default, { params: { slug: name } }))
const before = render(previous, slug), after = render(load, slug)
// Compare the original markup after accounting for exactly one new guide link.
function withoutGuide(html, name) {
  const link = '<a href="/ai-short-film-generator">AI short film generator</a>'
  const line = name === slug ? '<p>Turn your story into a vertical film with the ' + link + '.</p>'
    : '<p>Writing a movie trailer? ' + link + '</p>'
  assert.equal(html.split(line).length, 2, 'short film guide on ' + name)
  return html.replace(line, '')
}
const norm = text => text.replace(/\s+/g, ' ').trim()
function oldContent(html) {
  const doc = parse(html)
  const body = doc.querySelector('body') || doc
  // Compare the original text outside the reviewed question, date and lead.
  for (const item of body.querySelectorAll('details,small')) {
    if (/^Story guide reviewed 2026-12-30(?: · Kineo credits since 2027-01-01)?$/.test(item.text) ||
        item.querySelector('summary')?.text === 'How do I give a short film a beginning, middle and end?') item.remove()
  }
  for (const el of body.querySelectorAll('style,script,template,noscript,#story-builder,a[href="#story-builder"]')) el.remove()
  // Compare both versions without the mode switch, which moved below the submit button.
  for (const el of body.querySelectorAll('.kpl-arrival [aria-label="Start with"],.kpl-arrival .cena-roteiro')) el.remove()
  // Compare the title, answer and sample independently of the new order of the controls.
  const stage = body.querySelector('[data-story-opening]')
  const lumi = stage ? body.querySelector('section[aria-labelledby="lumi-title"]') : body.querySelector('.kpl-arrival')
  const sample = (lumi.querySelector('blockquote') ?? lumi.querySelector('textarea')).text
  const title = body.querySelector('h1').text
  const answer = lumi.querySelector('p').text.replace('Give your character a goal, a setback and a final action. Repeat the same name and outfit in each scene.', 'Try Lumi’s story or paste a script from ChatGPT.')
  const controls = ['What should your film be about?', 'Start blank', 'Kineo writes the narration. Opening the editor costs no credits.', 'Open in the Film editor']
  for (const label of controls) assert.ok(lumi.text.includes(label), label)
  const series = lumi.querySelector('a[href="/ai-shorts-series#cartoon"]').text
  stage?.remove()
  lumi.remove()
  return {
    titleText: title, answer, sample, series,
    text: norm(body.text).replace('Give your character a goal, a setback and a final action. Repeat the same name and outfit in each scene.', 'Try Lumi’s story or paste a script from ChatGPT.'),
    links: body.querySelectorAll('a[href]').map(a => [a.getAttribute('href'), norm(a.text)]),
    inputs: body.querySelectorAll('input,textarea').filter(el => el.getAttribute('type') !== 'hidden').map(el => [el.getAttribute('placeholder'), el.getAttribute('value'), el.text]),
    headings: body.querySelectorAll('h1,h2,h3').map(el => norm(el.text)),
    title: doc.querySelector('title')?.text,
    canonical: doc.querySelector('link[rel=canonical]')?.getAttribute('href'),
  }
}
function checkSection(html) {
  const doc = parse(html)
  const section = doc.querySelector('#story-builder')
  assert.equal(doc.querySelectorAll('#story-builder').length, 1)
  const children = section.childNodes.filter(el => el.tagName)
  assert.equal(children[0].tagName, 'H2')
  assert.equal(section.querySelector('h2').text, question)
  const answer = section.querySelector('p').text
  assert.equal(children[1].text, answer)
  assert.ok([2,3,4].includes(answer.split(/[.!?]+/).filter(x => x.trim()).length))
  assert.match(answer, /Kineo.*name.*appearance.*outfit.*prop.*reference image.*faces.*vary/)
  assert.doesNotMatch(section.text, /guarantee|identical|perfect match/i)
  const faq = doc.querySelectorAll('script[type="application/ld+json"]').map(el => JSON.parse(el.rawText)).find(item => item['@type'] === 'FAQPage')
  assert.deepEqual(faq.mainEntity.filter(f => f.name === question).map(f => f.acceptedAnswer.text), [answer])
  assert.equal(section.querySelectorAll('button[type=submit]').length, 1)
  assert.match(section.querySelector('button[type=submit]').text, /Open my story in Film/)
  assert.equal(section.querySelectorAll('input,textarea').length, 6)
  assert.equal(section.querySelectorAll('video').length, 0, 'full MP4 waits for explicit play')
  assert.deepEqual(section.querySelectorAll('img').map(img => img.getAttribute('src')), [2,16,23].map(t => '/home-zero/vitrine/oleiro-' + t + '.webp'))
  for (const img of section.querySelectorAll('img')) {
    assert.ok(img.getAttribute('alt').includes('Kenji'))
    assert.equal(img.getAttribute('loading'), 'lazy')
    assert.ok(existsSync('public' + img.getAttribute('src')))
  }
}
function checkBytes(bytes) {
  assert.ok(bytes.length <= 250000, 'HTML over 250000 bytes')
  const html = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  assert.match(html, /<\/html>\s*$/i)
  checkSection(html)
  return html
}
checkSection(after)
const stageForm = parse(after).querySelector('[data-story-opening] form[action="/create/film"]')
assert.equal(stageForm.getAttribute('method'), 'post')
assert.ok(stageForm.querySelector('textarea[name=prompt]'))
const native = parse(after).querySelector('section[aria-labelledby="lumi-title"] form[action="/create/film"]')
assert.equal(native.querySelector('button[name=prompt]').getAttribute('value'), parse(before).querySelector('#arrival-film-idea').text)
assert.equal(native.getAttribute('method'), 'post')
assert.deepEqual(native.querySelectorAll('input[type=hidden]').map(el => [el.getAttribute('name'), el.getAttribute('value')]),
  [['intent_campaign', campaign], ['duration', String(load('lib/freeTierOffer.ts').TRIAL_FREE_FILM_SECONDS)]])
assert.deepEqual(oldContent(withoutGuide(after, slug)), oldContent(before))
assert.ok(after.indexOf('id="story-builder"') > after.indexOf('id="arrival-film-idea"') && after.indexOf('id="story-builder"') < after.indexOf('id="cards"'))
// Compare neighboring pages with the same shared transport on each side.
// Keep both historical and current ArrivalIdeaForm under test.
const oldPage = offlineModules({ mocks, replacements: { [page]: prior(page), [story]: prior(story) } })
const oldForm = offlineModules({ mocks, replacements: { 'components/seo/ArrivalIdeaForm.tsx': prior('components/seo/ArrivalIdeaForm.tsx') } })
// The video date gained a time and a zone. The day itself must be the same.
const dayOnly = html => html.replace(/(\\?"uploadDate\\?":\\?"\d{4}-\d\d-\d\d)T00:00:00\+00:00/g, '$1')
for (const other of ['text-to-video', 'animated-story-videos', 'instagram-reels']) {
  const current = modules => other === 'text-to-video' ? withoutGuide(render(modules, other), other) : render(modules, other)
  const layout = modules => other === 'instagram-reels' ? originalLayout(current(modules), render(previous, other)) : current(modules)
  assert.equal(dayOnly(layout(oldForm)), dayOnly(render(previous, other)), other)
  assert.equal(dayOnly(layout(load)), dayOnly(render(oldPage, other)), other)
}
const map = modules => Array.from(modules('app/sitemap.ts').default(), item => [item.url, new Date(item.lastModified).toISOString()])
const oldMap = map(previous), newMap = map(load)
const storyURL = 'https://www.usekineo.com' + path
const pluginDate = load('lib/credits/vitrine2701.ts').REGRA_DA_VITRINE === 'segundo' ? '2027-01-01T05:00:00.000Z' : '2027-01-01T00:00:00.000Z'
const reviewed = new Set(['/ai-kids-cartoon-videos','/kineo-in-claude','/ai-video-with-talking-characters'].map(p => 'https://www.usekineo.com' + p))
assert.deepEqual(newMap.filter(([url]) => url !== storyURL), oldMap.filter(([url]) => url !== storyURL).map(([url, date]) =>
  [url, url === 'https://www.usekineo.com/chatgpt' ? pluginDate : url.endsWith('/ai-video-with-talking-characters') && date < '2026-12-31' ? '2026-12-31T00:00:00.000Z' : reviewed.has(url) && date < '2026-12-30' ? '2026-12-30T00:00:00.000Z' : date]))
const expectedDate = load('lib/credits/vitrine2701.ts').REGRA_DA_VITRINE === 'segundo' ? '2027-01-01' : '2026-12-30'
assert.deepEqual(newMap.filter(([url]) => url === storyURL).map(([,date]) => date.slice(0,10)), [expectedDate])
assert.equal(load(story).STORY_VIDEO_UPDATED, '2026-12-30')
assert.match(source('lib/home/vitrineKineo.ts'), /novo\('oleiro', 'The potter of Kyoto', .*true\)/)
assert.match(source('lib/ui/mwkExtraFilms.ts'), /nota 9,0[^]*?'potter-kyoto', 'The potter of Kyoto'/)
assert.ok(existsSync('public/home-zero/vitrine/oleiro-inteiro.mp4'))
console.log('PASS SSR, visible FAQ, retained copy outside reviewed answers, fields, links, neighboring routes and selective sitemap date')

const [original, updated] = process.argv.slice(2)
const captured = name => 'scripts/.obra-local/historias-' + name + '/story-videos.html'
if (original || updated || existsSync(captured('depois'))) {
  const originalBytes = readFileSync(original || captured('antes'))
  const bytes = readFileSync(updated || captured('depois'))
  const html = checkBytes(bytes)
  assert.deepEqual(oldContent(withoutGuide(html, slug)), oldContent(originalBytes.toString('utf8')))
  console.log('PASS full Next HTML, bytes', originalBytes.length, '→', bytes.length, 'of 250000')
} else console.log('SKIP Next response weight. Supply before and after HTML files to measure Flight too.')

function reject(fn) { assert.throws(fn, assert.AssertionError) }
reject(() => checkBytes(Buffer.alloc(250001)))
reject(() => checkBytes(Buffer.from(after)))
reject(() => withoutGuide(after.replace('AI short film generator', 'Broken'), slug))
reject(() => assert.deepEqual(oldContent(withoutGuide(after, slug).replaceAll('A fox carries','A fox lost')), oldContent(before)))
reject(() => checkSection(after.replaceAll('faces and small details can still vary', 'faces are identical')))
reject(() => checkSection(after.replace('oleiro-16.webp', 'oleiro-2.webp')))
reject(() => checkSection(after.replace('Open my story in Film', 'Copy prompts')))
reject(() => checkSection(after.replace(question, 'Different FAQ')))
console.log('PASS negative controls for size, truncation, missing words, false guarantees, repeated shot, CTA and FAQ drift')

// Exercise the real component handlers, draft writer and reader with browser boundaries in memory.
const values = new Map(), events = [], navigations = [], clipboard = []
let blocked = '', intersection, state, effects, index, first
const storage = {
  getItem: key => values.get(key) ?? null,
  setItem(key, value) {
    if (blocked === 'storage') throw Error('denied')
    values.set(key, value)
  },
  removeItem: key => values.delete(key),
}
const globals = {
  sessionStorage: storage, localStorage: { getItem: () => null },
  history: { state: {}, replaceState(next) { this.state = next } },
  window: { addEventListener() {}, removeEventListener() {}, location: { pathname: path, origin: 'https://www.usekineo.com', assign: href => navigations.push(new URL(href, 'https://www.usekineo.com')) } },
  navigator: { clipboard: { async writeText(text) { if (blocked === 'copy') throw Error('blocked'); clipboard.push(text) } } },
  IntersectionObserver: class { constructor(callback) { intersection = callback } observe() {} disconnect() {} },
}
const descriptors = Object.getOwnPropertyDescriptors(globalThis)
for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, value })
try {
  const react = {
    ...React, useState(initial) {
      const id = index++
      if (first) state[id] = initial
      return [state[id], update => { state[id] = typeof update === 'function' ? update(state[id]) : update }]
    },
    useRef(initial) { const id = index++; if (first) state[id] = { current: initial }; return state[id] },
    useEffect(fn) { if (first) effects.push(fn) },
  }
  const local = loader({
    react,
    '@/components/AccountActorContext': { useAccountActor: () => null },
    '@/lib/analytics': {
      trackEvent: (event, data) => events.push({ event, data }),
      editorSignupAttribution: () => new URLSearchParams('utm_source=chatgpt'),
    },
  })
  const Component = local(builder).default
  const draw = () => { index = 0; return Component({ campaign, answer: load(story).STORY_CONTINUITY }) }
  function all(tree, type) {
    if (!React.isValidElement(tree)) return []
    const children = React.Children.toArray(tree.props.children)
    return [...(tree.type === type ? [tree.props] : []), ...children.flatMap(child => all(child, type))]
  }
  const inputs = () => [...all(draw(), 'input'), ...all(draw(), 'textarea')]
  const change = (i, value) => inputs()[i].onChange({ target: { value } })
  const click = text => all(draw(), 'button').find(el => el.children === text).onClick()
  const submit = () => all(draw(), 'form')[0].onSubmit({ preventDefault() {} })
  const names = () => events.map(e => e.event)
  function mount() {
    first = true; state = []; effects = []; intersection = null
    const form = draw().props.children.find(el => el?.type === 'form')
    form.ref.current = {}
    submit()
    first = false
    effects.forEach(fn => fn())
  }
  mount()
  assert.deepEqual(navigations, [])
  assert.deepEqual(events, [])
  const view = ratio => intersection([{ isIntersecting: ratio > 0, intersectionRatio: ratio }])
  view(0); view(0.01)
  assert.deepEqual(names(), [])
  view(0.5); view(1)
  click('▶ Watch the full film')
  const [film] = all(draw(), 'video')
  assert.equal(film.src, '/home-zero/vitrine/oleiro-inteiro.mp4')
  assert.ok(film.controls && film.playsInline)
  click('Close film')
  assert.equal(all(draw(), 'video').length, 0)
  const edits = ['Aiko-X7', 'a pilot with white hair', 'a blue cap', 'lands in snow', 'spots a cub!', 'brings it home']
  edits.forEach((value, i) => change(i, value))
  for (let i = 0; i < edits.length; i++) {
    change(i, '   '); submit()
    assert.equal(all(draw(), 'button').find(el => el.type === 'submit').disabled, true)
    change(i, edits[i])
  }
  change(5, 'a'.repeat(local('lib/analyzeLimits').analyzePromptMaxChars('ai')))
  submit()
  assert.equal(navigations.length, 0)
  assert.deepEqual(names(), ['story_builder_viewed'])
  change(5, edits[5])
  click('View scene prompts')
  click('Hide prompts')
  click('View scene prompts')
  blocked = 'copy'; await click('Copy prompts')
  assert.deepEqual(names(), ['story_builder_viewed','story_prompts_built'])
  blocked = 'storage'; await click('Copy prompts'); submit()
  assert.equal(navigations.length, 0)
  assert.deepEqual(names(), ['story_builder_viewed','story_prompts_built','story_prompts_copied'])
  assert.deepEqual(inputs().map(i => i.value), edits)
  const identity = 'Aiko-X7 (a pilot with white hair, a blue cap)'
  const prompts = ['lands in snow.', 'spots a cub!', 'brings it home.'].map(beat => identity + ' ' + beat)
  assert.deepEqual(clipboard, [prompts.join('\n\n')])
  blocked = ''; submit()
  assert.deepEqual(names(), ['story_builder_viewed','story_prompts_built','story_prompts_copied','organic_cta_clicked'])
  const dest = navigations[0]
  assert.equal(dest.pathname, '/create/film')
  assert.equal(dest.searchParams.get('intent_campaign'), campaign)
  assert.equal(dest.searchParams.get('utm_source'), 'chatgpt')
  assert.equal(dest.searchParams.get('resume'), '1')
  assert.doesNotMatch(dest.href + JSON.stringify(events) + JSON.stringify(history.state), /Aiko-X7|blue.cap|snow|cub/)
  assert.ok(events.every(e => e.data.source === campaign && e.data.variant === 'story_builder' && e.data.placement === 'story_builder'))
  assert.equal(events.at(-1).data.destination, dest.pathname)
  const editor = local('lib/create/publicEditor')
  const entry = editor.filmEntry(Object.fromEntries(dest.searchParams), true, true)
  const draft = editor.restoreFilm(entry.draftId)
  assert.equal(draft.text, identity + ' lands in snow. Aiko-X7 spots a cub! Aiko-X7 brings it home.')
  assert.equal(draft.verbatim, false)
  assert.equal(draft.duration, local('lib/freeTierOffer').TRIAL_FREE_FILM_SECONDS)
  assert.equal(entry.duration, draft.duration)
  assert.equal(draft.dialogue, null)
  assert.equal(draft.engine, 'seedance')
  assert.equal(draft.aspect, '9:16')
  assert.equal(draft.language, 'auto')
  assert.equal(editor.restoreFilm('bad'), null)
  mount()
  assert.deepEqual(inputs().map(i => i.value), edits, 'Back restores all edits')
  change(0, 'Nara'); submit()
  const secondId = navigations[1].searchParams.get('draft')
  assert.notEqual(secondId, entry.draftId)
  assert.match(editor.restoreFilm(secondId).text, /^Nara /)
  assert.doesNotMatch(editor.restoreFilm(secondId).text, /Aiko/)
  assert.deepEqual(names().slice(4), ['story_prompts_built','organic_cta_clicked'])
  const back = history.state
  history.state = {}; mount()
  assert.equal(inputs()[0].value, 'Kenji', 'other page entry starts clean')
  history.state = back
  for (const [key, value] of values) if (!key.startsWith('kineo:ideia-da-aba:ativo:')) storage.setItem(key, JSON.stringify({ ...JSON.parse(value), em: Date.now() - 7200001, at: Date.now() - 7200001 }))
  mount()
  assert.equal(inputs()[0].value, 'Kenji')
  assert.equal(editor.restoreFilm(secondId), null)
  console.log('PASS edits, limits, view once, copy failure, blocked storage, real draft, no private text in events/URL/history, Back, edit again, isolated history and expiration')
} finally {
  for (const key of Object.keys(globals)) {
    if (descriptors[key]) Object.defineProperty(globalThis, key, descriptors[key])
    else delete globalThis[key]
  }
}
