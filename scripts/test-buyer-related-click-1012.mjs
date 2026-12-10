import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const calls = []
const load = offlineModules({
  mocks: { 'lib/analytics.ts': { trackEvent(...args) { calls.push(args) } } },
})
const Anchor = load('components/seo/BuyerRelatedAnchor.tsx').default
const Related = load('components/seo/BuyerRelatedLinks.tsx').default
const origin = '/ai-video-generator/for/story-videos'
const href = '/de/ki-story-videos-erstellen'
const anchor = Anchor({ origin, href, lang: 'de', children: 'Deutsch' })
assert.equal(anchor.props.href, href)
assert.equal(anchor.props.lang, 'de')
assert.equal(anchor.props.target, undefined)
assert.deepEqual(calls, [], 'Rendering does not record clicks')

const event = button => ({ button, preventDefault() { assert.fail('Native navigation was blocked') } })
anchor.props.onClick(event(0))
anchor.props.onAuxClick(event(2))
anchor.props.onAuxClick(event(1))
assert.equal(calls.length, 2)
for (const [eventName, metadata, path] of calls) {
  assert.equal(eventName, 'buyer_related_link_clicked')
  assert.equal(metadata.destination, href)
  assert.equal(path, origin)
  assert.deepEqual(Object.keys(metadata), ['destination'])
}
assert.match(renderToStaticMarkup(React.createElement(Related, { origin })), new RegExp('href="' + href + '" lang="de"'))
assert.equal(renderToStaticMarkup(React.createElement(Related, { origin: '/pricing' })), '')
const browserEvent = source('app/api/events/route.ts').split('const SERVER_ONLY_EVENTS')[1]?.split('])')[0]
assert.ok(browserEvent && !browserEvent.includes('buyer_related_link_clicked'))
console.log('PASS primary/middle, no right-click event, no render event, no navigation changes')
