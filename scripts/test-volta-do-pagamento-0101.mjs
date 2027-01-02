// Renderização offline do aviso real, incluindo as duas maneiras de mostrar a cobrança.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import postcss from 'postcss'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const read = file => readFileSync(file, 'utf8').replace(/\r/g, '')
const file = 'components/CheckoutResumeBanner.tsx'
const original = {
  component: read(file),
  css: read('components/CheckoutResumeBanner.module.css'),
  page: read('app/appearance.css'),
}
const path = '/create/film'
const offer = {
  tier: 'creator', planName: 'Creator', billing: 'monthly', currency: 'usd',
  firstChargeAmount: 1520, renewalAmount: 1900, resumeUrl: '/continue', destinationKind: 'stripe_direct',
}

const rendered = new Map()
function render(component, coordinated, state = {}) {
  const { plan = {}, film, error, pending = null } = state
  const key = JSON.stringify([coordinated, state])
  if (component === original.component && rendered.has(key)) return rendered.get(key)
  const route = coordinated ? path : '/ai-video'
  const slots = [{ ...offer, ...plan }, 'clear', !!film, 0, route]
  const load = createOfflineLoader({
    source: (name, text) => name === file ? component : text,
    mocks: {
      'react/jsx-runtime': jsx,
      react: { ...React, useEffect() {}, useState: () => [slots.shift(), () => {}] },
      'next/link': 'a', 'next/navigation': { usePathname: () => route },
      './CheckoutResumeBanner.module.css': { __esModule: true, default: new Proxy({}, { get: (_, name) => name }) },
      '@/components/Maestro2912': { useTelaCoordenada: () => coordinated, useMensagem: (_, value) => value === true },
      '@/components/InterfaceLanguage': { useUiCopy: () => text => text },
      '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending, error }), useStalledCheckout: () => null },
      '@/components/useCheckoutResumeFilm': { useCheckoutResumeFilm: () => film },
      '@/lib/growth/checkoutResumeFilm': { checkoutResumeFilmTelemetry: () => ({}) },
      '@/lib/nonCommercialSurface': { isNonCommercialSurface: () => false },
      '@/lib/analytics': {}, '@/lib/growth/checkoutResumeSession': {}, '@/lib/growth/checkoutResumeDeliveryGuard': {},
    },
  })
  const html = renderToStaticMarkup(React.createElement(load(file).default))
  if (component === original.component) rendered.set(key, html)
  return html
}

function verify({ component, page, css }) {
  const normal = render(component, true)
  assert.match(normal, /^<aside class="strip" data-maestro-strip="checkout"/)
  assert.doesNotMatch(normal.split('>')[0], /style=/)
  assert.match(normal, /Your <bdi translate="no">Creator<\/bdi> plan is saved/)
  const plain = html => html.replace(/<[^>]+>/g, '')
  assert.match(plain(normal), /First charge \$15\.20 · Then \$19\.00 per month/)
  const card = render(component, false)
  assert.match(card, /^<aside class="banner"/)
  assert.match(card, /position:fixed;[^"]*bottom:16px;[^"]*width:min\(680px,/)
  assert.match(card, /Saved checkout/)
  assert.doesNotMatch(card, /data-maestro-strip|plan is saved/)
  assert.match(component, /<div ref=\{choiceRef\}[^>]*>\s*<a\b/)
  assert.match(component, /const target = choiceRef.current[\s\S]+observer.observe\(target\)/)

  const review = { destinationKind: 'internal_retry' }
  for (const [state, action, detail] of [
    [{}, 'Resume checkout', 'First charge'],
    [{ plan: { ...review, reviewFilm: true } }, 'Watch film', 'Monthly'],
    [{ plan: review }, 'Review plan', 'Monthly'],
    [{ plan: { billing: 'annual', tier: 'starter' } }, 'Resume checkout', 'Then $19.00 per year'],
    [{ plan: { planFit: { selectedTierMatches: false, monthlyVideos: 2, seconds: 15, engineLabel: 'Kling' } } }, 'Resume this goal', '2 × 15s Kling'],
    [{ film: { title: 'Marta & Leo', playbackUrl: '/sample.mp4' } }, 'Finish secure checkout', 'Marta &amp; Leo'],
    [{ error: 'Try again' }, 'Resume checkout', 'Try again'],
    [{ pending: 'resume' }, 'Opening…', 'First charge'],
  ]) {
    for (const coordinated of [true, false]) {
      const html = render(component, coordinated, state)
      const links = [...html.matchAll(/<a ([^>]+)>(.*?)<\/a>/g)]
      assert.equal(links.length, 2)
      assert.match(links[0][1], /href="\/continue"/)
      assert.equal(links[0][2], action)
      assert.match(links[1][1], /href="\/pricing\?[^"]+#plans"/)
      assert.equal(links[1][2], state.plan?.tier === 'starter' ? 'Compare plans' : 'See smaller plans')
      assert.match(html, /<button [^>]*aria-label="Dismiss checkout reminder"[^>]*>×<\/button>/)
      assert.ok(plain(html).includes(detail), detail)
      if (state.error) assert.match(html, /role="alert"/)
      if (state.pending) assert.match(links[0][1], /aria-disabled="true"/)
      if (state.plan?.destinationKind) assert.doesNotMatch(html, /First charge/)
    }
  }

  const rules = postcss.parse(page + '\n' + css)
  const declarations = (selector, mobile = false) => {
    const values = {}
    rules.walkRules(rule => {
      if (!rule.selectors.includes(selector)) return
      if (rule.parent.type === 'atrule' && (!mobile || !rule.parent.params.includes('max-width'))) return
      rule.walkDecls(d => { values[d.prop] = d.value })
    })
    return values
  }
  const frame = declarations('body [data-maestro-strip]:is(aside, section, .render-film)')
  assert.equal(frame.width, '100%')
  assert.equal(frame['max-width'], 'none')
  assert.equal(frame['border-radius'], '0')
  assert.equal(frame['box-shadow'], 'none')
  assert.equal(frame['overflow-anchor'], 'none')
  assert.match(frame.padding, /1180px/)
  assert.equal(declarations('.strip').width, undefined)
  assert.equal(declarations('.choices').display, 'flex')
  assert.equal(declarations('.choices a')['min-height'], '36px')
  assert.equal(declarations('.choices a', true)['min-height'], '44px')
  assert.equal(declarations('.close', true).width, '44px')
  assert.equal(declarations('.close', true).height, '44px')
  assert.ok(declarations('.close', true)['inset-inline-end'])
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.strip\s*\{ animation:/)
  // Só a presença do nó de retomada esconde a faixa. Ao desmontar, a página retoma seu CSS.
  assert.match(read('components/home/EngineNewsBar.tsx'), /className="knb"/)
  const hide = []
  rules.walkRules(rule => {
    if (rule.selector.includes('.knb') && rule.nodes.some(d => d.prop === 'display' && d.value === 'none')) hide.push(rule)
  })
  const desktop = hide.filter(rule => rule.parent.type === 'root')
  assert.equal(desktop.length, 1)
  assert.match(desktop[0].selector, /^body:has\(\[data-maestro-strip="checkout"\]\) :is\(\.knb,/)
  assert.ok(desktop[0].nodes.some(d => d.prop === 'display' && d.important))
}

verify(original)
const mutations = [
  ['component', 'coordinated ? styles.strip', 'false ? styles.strip'],
  ['component', "coordinated ? 'checkout'", "false ? 'checkout'"],
  ['component', "position: 'fixed'", "position: 'relative'"],
  ['component', 'coordinated ? undefined : {\n        position:', 'false ? undefined : {\n        position:'],
  ['component', 'href={offer.resumeUrl}', 'href="/"'],
  ['component', 'href={comparePlansHref(offer)}', 'href="/"'],
  ['component', 'Dismiss checkout reminder', 'Other'],
  ['component', 'ref={choiceRef}', 'ref={null}'],
  ['component', 'Review plan', 'Other'],
  ['component', 'Finish secure checkout', 'Other'],
  ['component', 'Watch film', 'Other'],
  ['component', 'Opening…', 'Other'],
  ['component', 'Resume this goal', 'Other'],
  ['component', 'role="alert"', 'role="status"'],
  ['page', 'body:has([data-maestro-strip="checkout"])', 'body'],
  ['page', ':is(.knb,', ':is(.other,'],
  ['page', 'overflow-anchor: none', 'overflow-anchor: auto'],
  ['page', 'width: 100%;\n  max-width: none;\n  padding: 8px max', 'width: 680px;\n  max-width: none;\n  padding: 8px max'],
  ['css', 'min-height: 36px', 'min-height: 64px'],
  ['css', '.choices a { min-height: 44px;', '.choices a { min-height: 36px;'],
  ['css', 'inset-inline-end', 'right'],
  ['css', 'prefers-reduced-motion: no-preference', 'prefers-reduced-motion: reduce'],
]
for (const [key, from, to] of mutations) {
  const mutated = original[key].replace(from, to)
  assert.notEqual(mutated, original[key], from)
  assert.throws(() => verify({ ...original, [key]: mutated }), { code: 'ERR_ASSERTION' }, from)
}
console.log('Faixa, cartão, estados, preço, ações, aviso da home e movimento. ' + mutations.length + ' contraprovas detectadas.')
