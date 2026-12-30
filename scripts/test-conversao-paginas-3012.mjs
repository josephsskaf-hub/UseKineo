// Offline. Real page components, no client accounts or live benchmark.
import assert from 'node:assert/strict'
import { offlineModules, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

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
  if (i === 0 || i === 2) {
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

