// The ready card sells the full version of the person's film and shows the first month's price only while the server's window is open.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve, relative } from 'node:path'
import vm from 'node:vm'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const root = process.cwd()
const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const film = '11111111-1111-4111-8111-111111111111', actor = '22222222-2222-4222-8222-222222222222'

function render({ regra = 'filme', left = 0, currency = 'usd', language = 'en', january = false, edit = s => s } = {}) {
  const cache = new Map(), asked = []
  const mocks = {
    '@/lib/credits/regraNaTela2701': { useRegraDaCompra: () => regra },
    react: React, 'react/jsx-runtime': require('react/jsx-runtime'),
    '@/components/InterfaceLanguage': { useInterfaceLanguage: () => language },
    '@/components/growth/useSameFilmQuote': { useSameFilmQuote: who => { asked.push(who); return { ready: true, currency, region: 'standard', deadline: left || null, percentOff: left ? (january ? 50 : 30) : 0, january: january && left > 0, remaining: () => left } } },
    '@/components/pricing/StudioCheckoutPlanStep1012': { useStudioCheckoutPlanStep: () => ({ follow() {}, panel: null }) },
    '@/lib/growth/useWelcome20Deadline': { useWelcome20OfferLive: () => false },
    '@/lib/analytics': { trackEvent() {} },
  }
  const file = base => ['', '.ts', '.tsx', '/index.ts'].map(x => base + x).find(x => fs.existsSync(x) && fs.statSync(x).isFile())
  const load = name => {
    if (cache.has(name)) return cache.get(name)
    const exports = {}
    cache.set(name, exports)
    const source = name === 'components/FilmReadyFullVersionUpsell.tsx' ? edit(read(name)) : read(name)
    const code = ts.transpileModule(source, { fileName: name, compilerOptions: { module: 1, target: 9, jsx: 4, esModuleInterop: true } }).outputText
    vm.runInNewContext(code, { exports, URL, URLSearchParams, console, Intl, performance, process: { env: {} }, require: id => {
      if (Object.hasOwn(mocks, id)) return mocks[id]
      const found = file(id.startsWith('@/') ? id.slice(2) : relative(root, resolve(root, dirname(name), id)).replaceAll('\\', '/'))
      if (!found) throw new Error('unexpected import ' + id)
      return load(found)
    } }, { filename: name })
    return exports
  }
  const Card = load('components/FilmReadyFullVersionUpsell.tsx').default
  const html = renderToStaticMarkup(React.createElement(Card, { videoId: film, actor, umaOferta: true, freeFilmSeconds: 15 }))
  return { html, asked, load }
}

const line = 'data-kineo="film15-full-version-first-month"'
const open = render({ left: 2 * 3600_000 })
const { monthlyFirstMonthMinor } = open.load('lib/billing/monthlyFirstMonthOffer.ts'), prices = open.load('lib/checkoutPricing.ts')
const full = prices.getTierPrice('starter', 'usd', 'standard'), money = n => prices.formatCheckoutMoney('usd', n)

const checks = r => [
  r({ left: 2 * 3600_000 }).html.includes(line) && r({ left: 2 * 3600_000 }).html.includes(money(monthlyFirstMonthMinor(full, 30)) + ' today'),
  r({ left: 2 * 3600_000 }).html.includes('30% off your first month.') && r({ left: 2 * 3600_000 }).html.includes(`then ${money(full)}/month`),
  !r().html.includes(line),
  r({ left: 3600_000, currency: 'brl' }).html.includes('R$ 31,43 today, then R$ 44,90/month'),
  // janeiro de 2027: quem paga em reais lê a metade em reais, e a mensalidade embaixo do botão na mesma moeda
  r({ left: 3600_000, currency: 'brl', january: true }).html.includes('R$ 22,45 today, then R$ 44,90/month') && !r({ left: 3600_000, currency: 'brl', january: true }).html.includes(money(full)),
  !r({ left: 3600_000, language: 'hi' }).html.includes(line),
  r({ left: 3600_000, language: 'de' }).html.includes('Erste Zahlung'),
  r().html.includes(`/api/film-complete/checkout?v=${film}`),
  r().asked[0] === actor,
]
assert.deepEqual(checks(render), Array(9).fill(true))
for (const regra of ['filme','segundo']) {
  const { credits, cost } = open.load('lib/growth/filmCompleteCopy.ts').filmCompleteStarterNumbers(regra)
  for (const left of [0, 3600_000]) {
    const { html } = render({ regra, left })
    assert.ok(html.includes(`${credits} credits every month. This film uses ${cost} of them.`))
    assert.equal(html.match(/this film uses/ig)?.length, 1)
  }
}
const mutants = [
  s => s.replace('= first?.welcome ? (', '= true ? ('), s => s.replace(" && sameFilmSpeaks(language)", ''),
  s => s.replace('&& quote.currency &&', "&& quote.currency === 'usd' &&"), s => s.replace('&& quote.currency &&', "&& (quote.currency !== 'brl' || !quote.january) &&"), s => s.replace('useSameFilmQuote(actor)', "useSameFilmQuote('')"),
  s => s.replace('>{first.welcome.terms}<', '><'),
]
for (const edit of mutants) {
  let caught = false
  try { caught = checks(o => render({ ...o, edit })).includes(false) } catch { caught = true }
  assert.ok(caught && edit(read('components/FilmReadyFullVersionUpsell.tsx')) !== read('components/FilmReadyFullVersionUpsell.tsx'), String(edit))
}
const generate = read('app/(dashboard)/generate/GenerateClient.tsx')
assert.match(generate, /READY_CARD_2312 === 'same_film' && sameFilmEligible && fullVersionOfferEligible/)
assert.match(read('lib/growth/telaPronta2212.ts'), /READY_CARD_2312: 'full_version' \| 'same_film' = 'full_version'/)
assert.match(read('app/(dashboard)/studio/film-ready/page.tsx'), /<FilmReadyReveal film=\{film\} actor=\{user\.id\}/)
console.log('ok · ready card: full version first, first month price only inside the window · 6 mutants caught')
