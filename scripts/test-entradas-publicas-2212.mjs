// Isolated public components. Never send a script to an API or start a render.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup: html } = require('react-dom/server')
const { loader, read } = require('../docs/recreate-0911/test-recreate.cjs')
const { TRIAL_FREE_FILM_SECONDS: trial } = loader()('lib/freeTierOffer')
const { DURATIONS, DEFAULT_DURATION, SCRIPT_MAX_CHARS, validateHandoffInput, buildStudioDestination } = loader()('lib/gptHandoff')
const events = []
const stubs = {
  react: React,
  'next/link': { __esModule: true, default: ({ prefetch, ...props }) => React.createElement('a', props) },
  '@/components/LiveStatsBadge': { __esModule: true, default: () => null },
  '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => en => en, useInterfaceLanguage: () => 'en' },
  '@/lib/siteNovoContext': { useSiteNovoActive: () => true },
  '@/lib/analytics': { trackEvent: (...args) => events.push(args), trackClosedEvent: (...args) => events.push(args) },
}
const load = loader(stubs)
const Showcase = load('components/home/HomeTwoFormatShowcase').default
for (const signedIn of [false, true]) {
  const home = html(React.createElement(Showcase, { signedIn }))
  assert.match(home, /href="\/free-ai-shorts\/cartoon#lumi-series"/)
  assert.match(home, /A series with Lumi/)
  assert.equal(home.includes('Free MP4 includes the Kineo watermark'), !signedIn && !!load('lib/home/twoDoorsShowcase').SHOWCASE_FREE_FILM_LINE)
}
assert.doesNotMatch(read('app/KineoLanding.tsx'), /Grab the clean MP4/)
assert.match(read('app/KineoLanding.tsx'), /Paid plans unlock the clean, watermark-free MP4/)
assert.match(read('app/chatgpt-to-youtube-shorts/page.tsx'), /full 35-second film uses paid credits/)
const Guide = load('app/chatgpt/ChatgptPluginGuide').default
const guide = html(React.createElement(Guide))
assert.match(guide, /href="#chatgpt-paste-script"/)
assert.match(guide, /Install Kineo AI/)
const calls = []
const state = []
let index = 0
const { default: Panel, PASTE_ENDPOINT } = loader({
  ...stubs, '@/components/AccountActorContext': { useAccountActor: () => null }, react: { ...React, useRef: () => ({ current: false }), useLayoutEffect() {}, useEffect() {},
    useState(initial) {
      const i = index++
      if (!(i in state)) state[i] = initial
      return [state[i], value => { state[i] = value }]
    },
  },
})('app/chatgpt/ChatgptPastePanel')
function draw(trialDuration = trial) {
  index = 0
  return Panel({ prompt: 'fixture', durations: DURATIONS, defaultDuration: DEFAULT_DURATION, trialDuration,
    assistants: [], scriptMaxChars: SCRIPT_MAX_CHARS, cardStyle: {} })
}
function find(tree, match) {
  if (!React.isValidElement(tree)) return
  if (match(tree)) return tree
  return React.Children.toArray(tree.props.children).map(child => find(child, match)).find(Boolean)
}
const id = name => find(draw(), el => el.props.id === 'chatgpt-paste-' + name).props
const prompt = 'A paper moon rises above the blue lighthouse.'
assert.doesNotMatch(html(draw(null)), /Eligible new accounts|Choose \d+ s/)
assert.equal(id('duration').value, DEFAULT_DURATION)
id('script').onChange({ target: { value: prompt } })
find(draw(), el => el.type === 'button' && Array.isArray(el.props.children) && el.props.children[0] === 'Choose ').props.onClick()
assert.equal(id('duration').value, trial)
assert.equal(id('script').value, prompt)
assert.equal(calls.length, 0)
const previousFetch = globalThis.fetch
const previousWindow = globalThis.window
try {
  globalThis.window = { location: { href: '' } }
  globalThis.fetch = async (url, init) => {
    assert.equal(url, PASTE_ENDPOINT)
    assert.equal(init.method, 'POST')
    calls.push(JSON.parse(init.body))
    return calls.length === 1 ? { ok: false, json: async () => ({ error: 'Try again' }) } :
      { ok: true, json: async () => ({ url: '/go/fixture' }) }
  }
  await id('form').onSubmit({ preventDefault() {} })
  assert.equal(id('script').value, prompt)
  assert.equal(id('duration').value, trial)
  assert.equal(window.location.href, '')
  const edited = prompt + ' A bell rings.'
  id('script').onChange({ target: { value: edited } })
  id('duration').onChange({ target: { value: '35' } })
  await id('form').onSubmit({ preventDefault() {} })
  assert.equal(window.location.href, '/go/fixture')
  assert.deepEqual(calls, [{ script: prompt, durationSec: trial }, { script: edited, durationSec: 35 }])
  for (const body of calls) {
    const input = validateHandoffInput(body)
    assert.equal(input.ok, true)
    const { script, durationSec, aspect, engineHint } = input.value
    const target = new URL(buildStudioDestination({ script, duration_sec: durationSec, aspect, engine_hint: engineHint, channel: 'paste_page' }), 'https://example.invalid')
    assert.equal(target.searchParams.get('prompt'), body.script)
    assert.equal(target.searchParams.get('duration'), String(body.durationSec))
    assert.equal(target.searchParams.get('utm_source'), 'paste_page')
  }
  assert.ok(!JSON.stringify(events).includes('lighthouse'))
} finally {
  globalThis.fetch = previousFetch
  if (previousWindow === undefined) delete globalThis.window
  else globalThis.window = previousWindow
}
console.log('Public entry checks passed. Guest and signed-in HTML, paste shortcut, trial switch, retry, explicit duration and Studio destination.')
