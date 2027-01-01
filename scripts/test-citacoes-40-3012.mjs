// Offline copy checks. Compare the pages with the pre-review tree, including the other language.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { offlineModules, React, renderToStaticMarkup } from './gpt24h-offline-support.mjs'

const kids = 'components/kidsCartoon/KidsCartoonPages.tsx'
const chat = 'app/kineo-in-claude/GenerateInClaude.tsx'
const mocks = {
  'components/Footer.tsx': { __esModule: true, default: () => null },
  'components/PublicSiteHeader.tsx': { __esModule: true, default: () => null },
  'lib/analytics.ts': { trackEvent() { assert.fail('analytics during SSR') } },
}
const load = offlineModules({ mocks })
const prior = offlineModules({ mocks, replacements: Object.fromEntries([kids, chat].map(file =>
  [file, execFileSync('git', ['show', '1eb43594f:' + file], { encoding: 'utf8', windowsHide: true })])) })
const render = (mod, lang) => renderToStaticMarkup(lang
  ? React.createElement(mod(kids).KidsCartoonPage, { lang })
  : React.createElement(mod(chat).default, { serverUrl: '/test', cards: [], tools: [], credits: [{ seconds: 15, from: 1 }], scriptsOnlyHref: '/claude-connector' }))
const visible = html => html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, '')
function connectorReview(html) {
  assert.match(html, /<time dateTime="2027-01-01">January 1, 2027<\/time>/i, 'connector review date')
  const text = visible(html)
  assert.match(text, /Use the Kineo Studio connector in Claude or AI Video Generator by Kineo in ChatGPT\. Review your script and confirm the credit cost before the film starts\./, 'film confirmation')
  assert.match(text, /scripts-only Kineo connector: .*never renders or charges/, 'script connector scope')
  assert.doesNotMatch(text, /ChatGPT needs permission to run write actions/)
}
assert.equal(render(load, 'pt'), render(prior, 'pt'))
for (const lang of ['en', null]) {
  const html = render(load, lang)
  const old = render(prior, lang)
  const protectedContent = s => s.match(/<h1\b[^>]*>[\s\S]*?<\/h1>|<table\b[^>]*>[\s\S]*?<\/table>/g)
  assert.match(html, /<h1\b/)
  assert.deepEqual(protectedContent(html), protectedContent(old))
  const text = visible(html)
  if (lang) {
    assert.match(html, /<time dateTime="2026-12-30"/i)
    assert.match(text, /bedtime story idea into a vertical 3D cartoon with narration and captions/)
    const faq = Array.from(html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g), m => JSON.parse(m[1])).find(x => x['@type'] === 'FAQPage')
    const entry = faq.mainEntity.find(x => x.name.includes('bedtime story'))
    assert.ok(text.includes(entry.name) && text.includes(entry.acceptedAnswer.text))
  } else {
    assert.match(text, /Kineo Studio connector and get the video link in the chat/)
    assert.match(text, /using your Kineo credits/)
    connectorReview(html)
    assert.throws(() => connectorReview(html.replace('2027-01-01', '2026-12-30')), /connector review date/)
    assert.throws(() => connectorReview(html.replace('confirm the credit cost', 'skip the review')), /film confirmation/)
    assert.throws(() => connectorReview(html.replace('never renders or charges', 'renders')), /script connector scope/)
    assert.match(text, /library link and download the film/)
  }
}
console.log('PASS kids and connector answers, dates, headings, tables, structured FAQ and unchanged Portuguese page')
