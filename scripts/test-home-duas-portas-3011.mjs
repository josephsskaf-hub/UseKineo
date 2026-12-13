import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const load = loader({
  react: React,
  'next/link': { __esModule: true, default: ({ prefetch, ...props }) => React.createElement('a', props) },
  // O giro em duas portas é o modo clássico. A home atual tem test-home-historias-1212.
  '@/lib/siteNovoContext': { useSiteNovoActive: () => false },
  '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => en => en, useInterfaceLanguage: () => 'en' },
  '@/lib/analytics': { trackEvent: () => { throw new Error('SSR unexpectedly logged a click') } },
})
const { SHOWCASE_FILMS, SHOWCASE_CARTOONS, SHOWCASE_FEATURED, showcaseEditorHref } = load('lib/home/twoDoorsShowcase')
const { default: Showcase } = load('components/home/HomeTwoFormatShowcase')
const { filmParamsSupported } = load('lib/create/entry')
const { watchExampleIdea } = load('lib/home/watchEntry')

assert.deepEqual(Array.from(SHOWCASE_FILMS, item => item.id), ['lamen', 'volcano', 'leopardo', 'pescador']) // Seleção da home aprovada em 12/12
assert.deepEqual(Array.from(SHOWCASE_CARTOONS, item => item.id), ['pumpkin', 'wolf', 'dragaozinho', 'raposa-lanterna'])
assert.deepEqual(Array.from(SHOWCASE_FEATURED, item => item.id), ['mars', 'raposa-lanterna'])

for (const signedIn of [false, true]) {
  const html = renderToStaticMarkup(React.createElement(Showcase, { signedIn }))
  assert.equal((html.match(/data-showcase-piece="film"/g) ?? []).length, 4)
  assert.equal((html.match(/data-showcase-piece="cartoon"/g) ?? []).length, 4)
  assert.equal((html.match(/data-showcase-demo=/g) ?? []).length, 2)
  assert.match(html, /data-showcase-door="film"[^]*?data-showcase-editor="film"[^>]*>Use this idea<\/a>/)
  assert.match(html, /data-showcase-door="cartoon"[^]*?data-showcase-editor="cartoon"[^>]*>Use this idea<\/a>/)
  assert.match(html, /data-showcase-door="film".*data-showcase-door="cartoon"/s)
  assert.doesNotMatch(html, /<video|\.mp4|autoPlay|product_ads|ugc_ads/)
  for (const item of [...SHOWCASE_FILMS, ...SHOWCASE_CARTOONS]) {
    assert.ok(fs.existsSync('public' + item.poster), item.poster)
    assert.ok(fs.existsSync('public' + item.src), item.src)
    const href = showcaseEditorHref(item.kind, signedIn, item)
    const url = new URL(href, 'http://fixture.invalid')
    assert.equal(url.pathname, '/create/' + item.kind)
    if (item.kind === 'film') {
      assert.ok(filmParamsSupported(url.searchParams))
      assert.equal(url.searchParams.get('ideia'), item.idea)
      assert.equal(url.searchParams.get('intent_campaign'), 'home_card')
    } else {
      assert.equal(url.searchParams.get('utm_source'), 'home_card')
      if (item.example) {
        assert.equal(url.searchParams.get('example'), item.example)
        assert.ok(watchExampleIdea(item.example, 'cartoon'))
      }
    }
    assert.ok(html.includes(href.replaceAll('&', '&amp;')))
  }
}
const page = fs.readFileSync('app/page.tsx', 'utf8')
const landing = fs.readFileSync('app/KineoLanding.tsx', 'utf8')
assert.match(page, /<KineoLanding[^>]*showFilmCartoonShowcase/s)
assert.match(landing, /useFilmCartoonShowcase \? <>\s*<HomeTwoFormatShowcase signedIn=\{isSignedIn\}/)
assert.match(landing, /<HomeTopicForm\s+isSignedIn=\{isSignedIn\}\s+acquisitionSource=\{initialAcquisitionSource\}/)
console.log('Home B: montagem real, ordem, 4+4+2, mídia sob demanda, destinos e atribuição verificados para visitante e conta.')
