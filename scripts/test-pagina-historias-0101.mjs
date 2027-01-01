// Compare server-rendered pages with the same dependencies and offer rules.
import { originalLayout } from './test-support/intent-opening.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { loader, read } from '../docs/recreate-0911/test-recreate.cjs'

const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser')
const page = 'app/ai-video-generator/for/[slug]/page.tsx'
const base = '21136f09d77e73bb4fc608304f2245cf4eecab53'
const story = 'story-videos'
const sisters = new Set(['instagram-reels', 'youtube-shorts', 'urdu', 'faceless-videos', 'documentary-shorts', 'widescreen-videos', 'tiktok-videos'])
const stubs = {
  'next/navigation': { usePathname: () => '/', useSearchParams: () => new URLSearchParams(), useRouter: () => ({}) },
  'next/link': { __esModule: true, default: ({ prefetch, ...p }) => React.createElement('a', p) },
  '@/lib/analytics': { trackEvent() {} }, '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null }) },
}
const prior = loader(stubs, { [page]: execFileSync('git', ['show', base + ':' + page], { encoding: 'utf8' }) })
const load = loader(stubs)
const render = (m, slug) => renderToStaticMarkup(React.createElement(m(page).default, { params: { slug } }))
const visible = html => parse(html.replace(/<(style|script)\b[^>]*>[^]*?<\/\1>/g, ''))
const nodes = el => el.nodeType === 3 ? [el.text.trim()] : el.childNodes.flatMap(nodes)
const schema = html => parse(html).querySelectorAll('script[type="application/ld+json"]').map(s => s.rawText)
const before = render(prior, story), after = render(load, story)
const oldText = nodes(visible(before)).filter(Boolean)
const { CENAS_ZERO, capaZero, miniZero } = load('lib/home/homeZeroCenas')
const free = load('lib/home/twoDoorsShowcase').SHOWCASE_FREE_FILM_LINE
function check(html) {
  const doc = visible(html)
  const stage = doc.querySelector('[data-story-opening] .hz-abre')
  assert.deepEqual(doc.querySelectorAll('h1').map(h => h.text), ['AI story video generator'])
  assert.equal(stage.querySelector('h1').id, stage.getAttribute('aria-labelledby'))
  assert.equal(stage.querySelector('form[action="/create/film"][method="post"] button.hz-vai[type=submit]')?.text, 'Generate video')
  assert.equal(stage.querySelector('.cena-roteiro')?.text, 'Use my script')
  assert.equal(stage.querySelector('.hz-gratis')?.text, free)
  assert.equal(doc.querySelectorAll('#arrival-film-idea').length, 1)
  assert.ok(stage.querySelector('textarea[name=prompt][required]'))
  assert.ok(html.indexOf('Generate video') < html.indexOf('raposa-lanterna.mp4'))
  assert.deepEqual(stage.querySelectorAll('.hz-abas [data-kind]').map(b => b.getAttribute('data-kind')), ['film', 'cartoon'])
  const cards = stage.querySelectorAll('.hz-fitas button')
  // As quatro cenas e frases da página inicial, já experimentadas lá.
  assert.deepEqual(cards.map(b => b.getAttribute('data-id')), ['carro', 'cao', 'rancho', 'capitao'])
  assert.equal(new Set(cards.map(b => b.getAttribute('aria-label'))).size, 4)
  for (const card of cards) {
    const id = card.getAttribute('data-id')
    assert.ok(CENAS_ZERO.some(c => c.nome === id && c.pronto && c.tipo === 'film'))
    assert.equal(card.querySelector('img').getAttribute('src'), miniZero(id))
  }
  assert.equal(stage.querySelector('.hz-exemplo').text, cards[0].getAttribute('aria-label'))
  assert.equal(stage.querySelector('picture img').getAttribute('src'), capaZero('carro'))
  assert.doesNotMatch(html, /<style\b[^>]*>[^<]*&gt;/)
  const text = doc.text
  for (const line of oldText) assert.ok(text.includes(line), 'Missing copy: ' + line)
  assert.deepEqual(schema(html), schema(before))
}
check(after)
assert.match(read(page), /<AberturaDoFilme[^>]*scriptShortcut regionalOffer/)
assert.throws(() => check(after.replace('Generate video', 'Continue')), assert.AssertionError)
assert.throws(() => check(after.replaceAll('faceless', 'changed')), /Missing copy/)
const unchanged = (a, b, slug) => assert.ok(a === b, slug + ' changed')
const routes = prior(page).generateStaticParams()
assert.deepEqual(load(page).generateStaticParams(), routes)
assert.ok(routes.some(p => p.slug === 'text-to-video'))
for (const params of routes) {
  const { slug } = params
  assert.deepEqual(load(page).generateMetadata({ params }), prior(page).generateMetadata({ params }), slug)
  if (slug === story) continue
  const original = render(prior, slug)
  if (sisters.has(slug)) {
    unchanged(original, originalLayout(render(load, slug), original), slug)
    continue
  }
  unchanged(original, render(load, slug), slug)
  if (slug === 'text-to-video') assert.throws(() => unchanged(original, original + ' ', slug), /text-to-video changed/)
}
console.log('PASS story opening, retained copy, schema, metadata, negative controls and identical HTML for', routes.length - 1 - sisters.size, 'other routes')
