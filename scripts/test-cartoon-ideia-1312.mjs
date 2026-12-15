// Offline. Exercise the real click handler and the editor's account-scoped draft reader.
import assert from 'node:assert/strict'
import React from 'react'
import { loader } from '../docs/recreate-0911/test-recreate.cjs'

let actor, issue, target
const events = []
const load = loader({
  react: { ...React, useState: initial => [initial, value => { issue = value }] },
  'next/link': 'a',
  '@/components/AccountActorContext': { useAccountActor: () => actor },
  '@/lib/analytics': {
    editorSignupAttribution: () => new URLSearchParams('utm_source=chatgpt.com'),
    trackEvent: (...args) => events.push(args),
  },
})
const Link = load('components/kidsCartoon/KidsCtaLink').default
const { readCartoonReturn } = load('lib/kidsCartoon/cartoonReturnDraft')
const { PAGINAS_KIDS_CAMPAIGN } = load('lib/seo/paginasKidsCartoon2010')
const { KIDS_IDEA_MAX_CHARS } = load('lib/kidsCartoon/kidsCartoon')
const idea = '  LUMI_1312 — a lost lantern 🦊\nWho follows?  '
globalThis.HTMLTextAreaElement = class { value = idea }
const field = new HTMLTextAreaElement()
globalThis.document = { getElementById: id => id === 'kids-cartoon-landing-idea' ? field : null }
globalThis.window = { location: { origin: 'https://example.test', assign: href => { target = new URL(href, window.location.origin) } } }
const store = new Map()
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
  setItem: (key, value) => store.set(key, value),
  getItem: key => store.get(key) ?? null,
  removeItem: key => store.delete(key),
} })
function click(placement, args = {}) {
  issue = target = null
  let stopped = false
  const fragment = Link({ campaign: PAGINAS_KIDS_CAMPAIGN.en, placement, children: 'Create' })
  const anchor = React.Children.toArray(fragment.props.children)[0]
  anchor.props.onClick({ button: 0, preventDefault: () => { stopped = true }, ...args })
  return stopped
}
for (actor of [null, 'owner']) {
  for (const placement of ['hero', 'closing']) {
    assert.equal(click(placement), true)
    assert.equal(target.pathname, '/create/cartoon')
    assert.equal(target.searchParams.get('utm_source'), 'chatgpt.com')
    assert.equal(target.searchParams.get('resume'), '1')
    assert.ok(!target.href.includes('LUMI_1312'))
    const ref = target.searchParams.get('draft')
    assert.equal(readCartoonReturn(ref, actor)?.idea, idea)
    assert.equal(readCartoonReturn(ref, 'other'), null)
  }
}
assert.equal(events.length, 4)
assert.ok(!JSON.stringify(events).includes('LUMI_1312'))
field.value = 'a'.repeat(KIDS_IDEA_MAX_CHARS + 1)
assert.equal(click('closing'), true)
assert.equal(target, null)
assert.match(issue, /characters/)
field.value = idea
actor = undefined
assert.equal(click('hero'), true)
assert.equal(target, null)
assert.match(issue, /session/)
actor = null
sessionStorage.setItem = () => { throw Error('blocked') }
assert.equal(click('hero'), true)
assert.equal(target, null)
assert.match(issue, /storage/)
assert.equal(field.value, idea)
assert.equal(events.length, 4)
assert.equal(click('hero', { ctrlKey: true }), false)
console.log('OK · Cartoon draft, both links, exact text, attribution, isolation and error paths')
