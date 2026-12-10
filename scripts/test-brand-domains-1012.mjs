import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup } from './gpt24h-offline-support.mjs'

const load = offlineModules({
  mocks: { 'components/Footer.tsx': { __esModule: true, default: () => null } },
})
const { default: Page, metadata } = load('app/kineo-vs-kineo-studio/page.tsx')
const html = renderToStaticMarkup(React.createElement(Page))
const question = 'Which website is Kineo AI: usekineo.com, kineo.studio, or kineo.live?'
const schemas = Array.from(html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g),
  ([, json]) => JSON.parse(json))
const faq = schemas.find(schema => schema['@type'] === 'FAQPage')
const answer = faq?.mainEntity.find(entry => entry.name === question)?.acceptedAnswer.text
assert.match(answer, /use www\.usekineo\.com\./)
assert.match(answer, /kineo\.studio and kineo\.live are different websites\./)
const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
assert.ok(visible.includes(question) && visible.includes(answer))
assert.ok(visible.includes('Is Kineo (usekineo.com) the same company as Kineo Studio (kineo.studio)?'))
assert.equal(metadata.alternates.canonical, 'https://www.usekineo.com/kineo-vs-kineo-studio')
assert.match(visible, /href="\/facts"/)
console.log('FAQ comparativa visível e em JSON-LD, canonical e /facts preservados')
