import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { loader, read } from '../docs/recreate-0911/test-recreate.cjs'
import { originalLayout } from './test-support/intent-opening.mjs'

const require = createRequire(import.meta.url)
const page = 'app/ai-video-generator/for/[slug]/page.tsx'
const base = 'c84ff161f5120b2d62a75b1a0ab9ce032dd74448'
const stubs = {
  'next/navigation': { usePathname: () => '/', useSearchParams: () => new URLSearchParams(), useRouter: () => ({}) },
  'next/link': { __esModule: true, default: ({ prefetch, ...p }) => React.createElement('a', p) },
  '@/lib/analytics': { trackEvent() {} }, '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null }) },
}
const prior = loader(stubs, Object.fromEntries([page, 'components/seo/ArrivalIdeaForm.tsx', 'components/seo/ScriptEntry.tsx']
  .map(file => [file, execFileSync('git', ['show', base + ':' + file], { encoding: 'utf8' })])))
const load = loader(stubs)
const render = (modules, slug) => renderToStaticMarkup(React.createElement(modules(page).default, { params: { slug } }))
const identical = (actual, expected, slug) => assert.ok(actual === expected, slug + ' changed')
for (const slug of ['story-videos', 'text-to-video']) {
  const html = render(load, slug)
  identical(html, render(prior, slug), slug)
  assert.throws(() => identical(html + ' ', html, slug))
}
const scenes = { 'instagram-reels': 'carro', 'youtube-shorts': 'capitao', urdu: 'rancho',
  'faceless-videos': 'cao', 'documentary-shorts': 'rancho', 'widescreen-videos': 'capitao', 'tiktok-videos': 'cao' }
const { CENAS_ZERO } = load('lib/home/homeZeroCenas')
const { getIntentPage } = load('lib/seo/intentPages')
const css = ['app/globals.css', 'app/appearance.css', 'components/homeZero/topoZero.css', 'components/homeZero/homeZero.css'].map(read).join('\n')
  + load('components/siteNovo/semAzulGlobal').SEM_AZUL_GLOBAL_CSS + load('components/seo/paginaClaraStyle').paginaClaraStyle

// Offline Chromium, with the measured mobile consent panel.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || require.resolve('playwright-core', {
  paths: [process.cwd(), join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node')],
}))
const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : undefined, headless: true })
  .catch(error => { if (/Executable doesn't exist|not found/i.test(String(error))) return null; throw error })
if (!browser) console.log('SKIP phone geometry: no Chromium on this machine')
try {
  const tab = browser && await browser.newPage({ viewport: { width: 390, height: 664 } })
  if (tab) await tab.route('**/*', route => route.abort())
  const visibility = () => tab.evaluate(() => {
    const visible = selector => {
      const button = document.querySelector(selector)
      const r = button.getBoundingClientRect()
      return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight &&
        button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
    }
    return document.documentElement.scrollWidth <= innerWidth && visible('button.hz-vai') &&
      visible('.cena-roteiro') && !document.querySelector('.kpc-caixa').getClientRects().length
  })
  for (const [slug, scene] of Object.entries(scenes)) {
    const params = { slug }
    assert.deepEqual(load(page).generateMetadata({ params }), prior(page).generateMetadata({ params }))
    const html = render(load, slug), before = render(prior, slug)
    const check = value => identical(originalLayout(value, before)
      .replace('<input type="hidden" name="aspect" value="16:9"/>', '')
      .replace('<input type="hidden" name="language" value="ur"/>', ''), before, slug)
    check(html)
    assert.throws(() => check(html.replace('What you write', 'Other text')))
    assert.doesNotMatch(html, /<style\b[^>]*>[^<]*&gt;/)
    if (!tab) continue
    await tab.setContent('<!doctype html><html data-theme="dark"><style>' + css + '</style><body>' + html +
      '<aside class="kineo-consent" style="position:fixed;left:16px;right:16px;top:76px;height:172px;z-index:9990"></aside></body></html>')
    const stage = tab.locator('.hz-abre')
    assert.equal(await stage.getAttribute('data-id'), scene)
    assert.equal(await stage.locator('.hz-exemplo').textContent(), slug === 'documentary-shorts'
      ? getIntentPage(slug).examplePrompt : CENAS_ZERO.find(c => c.nome === scene).frase)
    assert.equal(await stage.locator('.cena-roteiro').textContent(), 'Use my script')
    assert.equal(await stage.locator('.hz-gratis').textContent(), load('lib/home/twoDoorsShowcase').SHOWCASE_FREE_FILM_LINE)
    assert.ok(await visibility(), slug + ' first paint')
    const bar = await tab.addStyleTag({ content: '.kpc .kpc-caixa { display: flex !important }' })
    assert.equal(await visibility(), false)
    await bar.evaluate(el => el.remove())
    assert.ok(await visibility(), slug)
    await tab.evaluate(() => {
      document.querySelector('.hz-abre').style.setProperty('padding-top', '1100px', 'important')
    })
    assert.equal(await visibility(), false)
    await tab.reload()
  }
} finally { await browser?.close() }
console.log('PASS seven mobile openings, quoted content, metadata, schema and unchanged story/text HTML')
