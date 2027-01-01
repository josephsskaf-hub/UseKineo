// Offline. Real page components, no client accounts or live benchmark.
import assert from 'node:assert/strict'
import { React, offlineModules, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const slugs = [
  'how-much-do-youtube-shorts-pay', 'how-much-do-instagram-reels-pay', 'youtube-shorts-rpm-by-niche',
  'kineo-in-claude', 'best-ai-shorts-generators', 'seedance-vs-veo-vs-kling',
]
const labels = ['Start my Short', 'Start my Reel', 'Start my Short', 'Add Kineo in Claude', 'Start my Short', 'Start my scene']
const load = offlineModules({
  mocks: {
    'lib/engineBenchmarkStats.ts': { getEngineBenchmarkStats: async () => ({
      rows: [{ qualityMode: 'cinematic_ai', films: 543, people: 234, medianSeconds: 30 }],
      windowDays: 90, measuredOn: '2026-12-29', measured: true, totalFilms: 543,
    }) },
    'lib/studyStats.ts': { STUDY_REVALIDATE_SECONDS: 86400 },
    'lib/analytics.ts': { trackEvent() {}, trackClosedEvent() {}, rememberSignupCampaign() {}, editorSignupAttribution: () => new URLSearchParams() },
    'lib/supabase/client.ts': { createClient() { throw Error('Unexpected auth') } },
  },
  replacements: {
    'lib/gptHandoff.ts': source('lib/gptHandoff.ts').replace("import { createHash } from 'node:crypto'", "const createHash = () => { throw Error('Unexpected hash') }"),
  },
})
const { organicSignupHandoffContext } = load('lib/growth/organicSignupTruth.ts')
const { NICHES } = load('lib/seo/shortsNiches.ts')
const { ASK_CARDS } = load('lib/generateInClaude.ts')
const decode = s => s.replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&quot;', '"')
const count = (text, needle) => text.split(needle).length - 1
function check(i, html) {
  const campaign = 'conv3012_' + slugs[i]
  for (const [, href] of html.matchAll(/href="(\/create\/film[^"]*)"/g)) {
    assert.equal(new URL(decode(href), 'https://example.test').searchParams.get('intent_campaign'), campaign, 'film link')
  }
  const end = html.slice(html.indexOf('data-conv-end=""')).split('</section>')[0]
  assert.equal(count(html, '<h1 '), 1, 'title')
  assert.equal(count(end, labels[i]), 1, 'end action')
  if (i === 3) {
    const first = html.slice(html.indexOf('<h1'), html.indexOf('</section>'))
    for (const block of [first, end]) {
      assert.equal(count(block, 'Add Kineo in Claude'), 1, 'connect')
      assert.ok(block.includes(ASK_CARDS[0].prompt) && block.includes(encodeURIComponent(ASK_CARDS[0].prompt)), 'Claude request')
    }
    assert.ok(html.includes('intent_campaign=' + campaign), 'connector campaign')
    assert.equal(count(html, 'aria-controls="assistant-panel"'), 2, 'tab controls')
    assert.match(html, /role="tabpanel" id="assistant-panel" aria-labelledby="assistant-claude"/, 'active panel')
    assert.equal(count(html, 'role="tab"'), 2)
    return
  }
  const first = html.slice(html.indexOf('data-cena="home"'), html.indexOf('</section>', html.indexOf('data-cena="home"')))
  const answer = first.indexOf('class="cena-lead"')
  assert.ok(answer > first.indexOf('</h1>') && answer < first.indexOf('<form'), 'answer before form')
  assert.equal(count(first, 'type="submit"'), 1, 'one primary action')
  assert.equal(count(first, labels[i]), 1, 'action label')
  assert.ok(first.includes('name="intent_campaign" value="' + campaign + '"'), 'campaign')
  assert.ok(first.includes('name="script_mode" value="ai"'), 'idea mode')
  const form = first.match(/<form id="([^"]+)"/)?.[1]
  assert.ok(form && end.includes('form="' + form + '"'), 'same form')
  for (const block of [first, end]) assert.match(block, /formaction="\/create\/film"/i, 'public editor')
  const idea = first.match(/<textarea [^>]*name="prompt"[^>]*>([^<]+)<\/textarea>/)?.[1]
  assert.ok(idea && idea.length > 15, 'pre-filled')
  const field = form.slice(0, -5), selection = field.replace(/-input$/, '-selection')
  assert.match(first, /<textarea [^>]*minlength="3"/i, 'minimum length')
  assert.equal(count(first, 'for="' + field + '"'), 1, 'one field label')
  assert.ok(end.includes('href="#' + field + '"'), 'edit focus')
  assert.ok(end.includes('aria-describedby="' + selection + '"'), 'described by idea')
  assert.ok(end.includes('id="' + selection + '" class="film-selection" aria-live="polite"><span>' + idea + '</span>'), 'server preview')
  assert.ok(first.includes('f.earlyIdea='), 'early input listener')
  if (i === 0 || i === 2) {
    assert.doesNotMatch(first, /<select[^>]*disabled/, 'early choice')
    assert.equal(count(first, 'for="' + field + '-niche"'), 1, 'one niche label')
    assert.equal(idea, NICHES[0].idea, 'default niche')
    const options = [...first.matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g)].map(m => [decode(m[2]), decode(m[1])])
    assert.equal(options.length, 27)
    assert.deepEqual(options, Array.from(NICHES, n => [n.label, n.idea]), 'niche mapping')
    assert.equal(count(html, 'name="intent_campaign" value="' + campaign + '"'), 2, 'calculator')
  }
  if (i === 5) assert.ok(first.includes('543 Shorts') && first.includes('Veo 3.1 and Kling 2.5 are retired'), 'historical figures')
  assert.doesNotMatch(html, /3 watermarked (?:Fast )?videos (?:every 24 hours|\/ 24h)/i)
}
const { articleFilmHref } = load('lib/growth/articleFilmHref.ts')
const original = '/create/film?utm_source=bing&intent_campaign=nav_door#box'
assert.equal(articleFilmHref(original), original)
assert.equal(articleFilmHref(original, 'test'), '/create/film?utm_source=bing&intent_campaign=test#box')
assert.equal(articleFilmHref('/pricing', 'test'), '/pricing')
const rendered = []
for (const [i, slug] of slugs.entries()) {
  const campaign = 'conv3012_' + slug
  const page = load('app/' + slug + '/page.tsx')
  const html = renderToStaticMarkup(await page.default())
  check(i, html)
  rendered.push(html)
  for (const source of ['', 'bing', 'chatgpt']) {
    const ctx = organicSignupHandoffContext(new URLSearchParams({ intent_campaign: campaign, utm_source: source, prompt: 'private' }))
    assert.equal(ctx?.campaign, campaign)
    assert.equal(ctx.source, source || 'unknown')
    assert.ok(!JSON.stringify(ctx).includes('private'))
  }
}
assert.equal(organicSignupHandoffContext(new URLSearchParams('intent_campaign=conv3012_unrelated')), null)
const mutants = [
  [0, 'minLength="3"', 'minLength="1"', /minimum length/],
  [1, 'for="reels-start-a-short-input"', 'for="reels-start-a-short-input" for="reels-start-a-short-input"', /one field label/],
  [2, '<select ', '<select disabled="" ', /early choice/],
  [2, 'href="#rpm-start-a-short-input"', 'href="#rpm-start-a-short"', /edit focus/],
  [2, 'aria-describedby="rpm-start-a-short-selection"', 'data-reference="rpm-start-a-short-selection"', /described by idea/],
  [2, 'aria-live="polite"><span>', 'aria-live="polite"><span>Wrong', /server preview/],
  [3, 'aria-controls="assistant-panel"', 'aria-controls="missing"', /tab controls/],
  [3, 'role="tabpanel"', 'role="presentation"', /active panel/],
  [4, 'f.earlyIdea=', 'f.lost=', /early input listener/],
  [0, NICHES[2].idea, NICHES[1].idea, /niche mapping/],
  [1, 'class="cena-lead"', 'class="gone"', /answer before form/],
  [2, 'name="intent_campaign"', 'name="utm_campaign"', /campaign/],
  [3, encodeURIComponent(ASK_CARDS[0].prompt), 'empty', /Claude request/],
  [4, 'form="roundup-start-a-short-input-form"', 'form="other"', /same form/],
  [5, '543 Shorts', '0 Shorts', /historical figures/],
  [0, 'type="submit"', 'type="submit" type="submit"', /one primary action/],
  [1, 'name="prompt"', 'name="lost"', /pre-filled/],
  [2, 'name="script_mode" value="ai"', 'name="script_mode" value="verbatim"', /idea mode/],
]
for (const [i, before, after, reason] of mutants) {
  assert.ok(rendered[i].includes(before), before)
  assert.throws(() => check(i, rendered[i].replace(before, after)), reason)
}
console.log('PASS 6 pages, referral and direct attribution, ' + mutants.length + ' rejected HTML mutants')


// Catch date drift even when the checkout does not include the historical HTML files.
function dates(map, story) {
  assert.ok(map.includes("r.path === '/how-much-do-youtube-shorts-pay' ? new Date('2026-12-09T23:32:04.000Z')"), 'pay historical date')
  assert.match(map, /\[[^\]]*'\/kineo-in-claude'[^\]]*\]\.includes\(r\.path\)\s*\? new Date\('2027-01-01'\)/, 'Claude review')
  assert.doesNotMatch(map, /\[[^\]]*'\/how-much-do-youtube-shorts-pay'[^\]]*\]\.includes\(r\.path\)\s*\? new Date\(/, 'no group stamp')
  assert.ok(story.includes("Story guide reviewed <time dateTime={STORY_VIDEO_UPDATED}>{STORY_VIDEO_UPDATED}</time>{creditosDesde(STORY_VIDEO_UPDATED, 'iso')}"), 'story credit notice')
}
const map = source('app/sitemap.ts'), story = source('app/ai-video-generator/for/[slug]/page.tsx')
dates(map, story)
assert.throws(() => dates(map.replace("new Date('2027-01-01')", "new Date('2026-12-30')"), story), /Claude review/)
assert.throws(() => dates(map.replace('2026-12-09T23:32:04.000Z','2026-12-30'),story), /pay historical date/)
assert.throws(() => dates(map+"['/how-much-do-youtube-shorts-pay','/kineo-in-claude'].includes(r.path) ? new Date('2026-12-30')",story), /no group stamp/)
assert.throws(() => dates(map, story.replace("{creditosDesde(STORY_VIDEO_UPDATED, 'iso')}",'')), /story credit notice/)
const whale = html => assert.match(html, /class="hz-abre" data-kind="film" data-id="baleia"/, 'pay opening scene')
whale(rendered[0])
assert.throws(() => whale(rendered[0].replace('data-id="baleia"', 'data-id="capitao"')), /pay opening scene/)

function assistant(code) {
  const ui = 'app/kineo-in-claude/GenerateInClaude.tsx'
  const focused = []
  let tree
  const local = offlineModules({
    replacements: { [ui]: code.replace("useState<CopyStatus>('idle')", "useState<CopyStatus>('copied')") },
    mocks: { 'lib/analytics.ts': {} },
    globals: { document: { getElementById: id => ({focus: () => focused.push(id)}) } },
  })
  function Capture() {
    tree = local(ui).default({serverUrl:'',cards:[],credits:[],tools:[],scriptsOnlyHref:'#'})
    return tree
  }
  const html = renderToStaticMarkup(React.createElement(Capture))
  const visit = node => {
    if (Array.isArray(node)) return node.forEach(visit)
    if (!node?.props) return
    if (node.props.role === 'tab' && node.props['aria-selected']) {
      for (const key of ['ArrowRight','ArrowLeft','Home','End']) node.props.onKeyDown({key,preventDefault(){}})
    }
    visit(node.props.children)
  }
  visit(tree)
  assert.deepEqual(focused,['assistant-chatgpt','assistant-chatgpt','assistant-claude','assistant-chatgpt'],'keyboard tabs')
  assert.equal(count(html,'role="status"'),1,'single status')
}
const ui = source('app/kineo-in-claude/GenerateInClaude.tsx')
assistant(ui)
assert.throws(() => assistant(ui.replace('ArrowRight','Missing')), /keyboard tabs/)
assert.throws(() => assistant(ui.replace("end === atEnd && status === 'copied'", "status === 'copied'")), /single status/)
console.log('PASS dates, credit notice, whale, keyboard, announcements and 7 rejected mutants')
