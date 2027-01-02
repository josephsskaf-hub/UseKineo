// Offline Edge check. The optional first argument is a directory for before/after screenshots.
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import ts from 'typescript'
import { loader, read } from '../docs/recreate-0911/test-recreate.cjs'

const require = createRequire(import.meta.url)
const base = '1b12ecb12cf3a9ca2eafa0f9df5e51955fba9433'
const prior = file => execFileSync('git', ['--no-lazy-fetch', 'show', base + ':' + file])
const pages = ['terms', 'privacy', 'refund', 'trust', 'support', 'contact']
const output = process.argv[2]
if (output) mkdirSync(output, { recursive: true })
const file = slug => 'app/' + slug + '/page.tsx'
const stubs = {
  'next/navigation': { usePathname: () => '/', useSearchParams: () => new URLSearchParams(), useRouter: () => ({}) },
  'next/link': { __esModule: true, default: ({ prefetch, ...p }) => React.createElement('a', p) },
  '@/lib/analytics': { trackEvent() {} }, '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null }) },
}
// A partial clone can hold the commit without its files: compare only when every file is present.
const history = [...pages.map(file), 'components/support/Ajuda.tsx', 'lib/legal/advertiser.ts', 'components/AdvertiserIdentity.tsx', 'app/trust/TrustActions.tsx']
  .every(f => spawnSync('git', ['--no-lazy-fetch', 'cat-file', '-e', base + ':' + f]).status === 0)
const original = history && loader(stubs, Object.fromEntries([...pages.map(file), 'components/support/Ajuda.tsx',
  'lib/legal/advertiser.ts', 'components/AdvertiserIdentity.tsx', 'app/trust/TrustActions.tsx'].map(f => [f, prior(f).toString()])))
const load = loader(stubs)
const css = ['app/manrope.css', 'app/globals.css', 'app/appearance.css', 'components/homeZero/topoZero.css',
  'components/homeZero/homeZero.css', 'components/reportFilm.css'].map(read).join('\n') + load('components/siteNovo/semAzulGlobal').SEM_AZUL_GLOBAL_CSS
const styles = load('components/seo/paginaClaraStyle').paginaClaraStyle
const html = (modules, slug, actor = null) => {
  const tree = React.createElement(modules('components/AccountActorContext').AccountActorContext.Provider,
    { value: actor }, React.createElement(modules(file(slug)).default))
  return '<!doctype html><html lang="en" data-theme="dark" data-credit-rule="segundo"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>' + css + (modules === load ? read('components/legal/legal.css') : '') + '</style><body>' + renderToString(tree) + '</body></html>'
}

// Exercise the real index with the local React runtime, without starting Next or reaching a service.
const runtime = ['react', 'react-dom'].map(pkg => readFileSync(join(dirname(require.resolve(pkg + '/package.json')),
  'umd', pkg + '.production.min.js'), 'utf8'))
const client = ts.transpileModule(read('components/legal/LegalIndex.tsx'), { compilerOptions: {
  jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
}}).outputText
async function mount(tab) {
  for (const content of runtime) await tab.addScriptTag({ content })
  await tab.evaluate(code => {
    const el = document.querySelector('.legal-index')
    const items = [...el.querySelectorAll('.legal-desktop a')].map(a => ({ id: a.hash.slice(1), label: a.textContent }))
    const Index = new Function('require', 'exports', code + '\nreturn exports.default')(() => window.React, {})
    window.ReactDOM.hydrateRoot(el, window.React.createElement(Index, { items }))
  }, client)
}

// Compare all original content, including collapsed answers, excluding navigation and new labels.
function content({ slug, before }) {
  const root = document.querySelector(before ? 'main' : '.legal-document').cloneNode(true)
  const remove = selectors => root.querySelectorAll(selectors).forEach(n => n.remove())
  remove('style,script,footer,.kpl-topo,.legal-index,.legal-actions')
  if (before) remove('header, a[href="/"]')
  if (['terms', 'privacy', 'refund'].includes(slug)) remove('.legal-description')
  if (slug === 'refund') remove('.legal-copy h2')
  if (['support', 'contact'].includes(slug)) remove('#questions > h2')
  if (['support', 'contact', 'refund'].includes(slug)) remove('.legal-date')
  const heading = root.querySelector('h1')
  const title = heading.textContent.trim()
  heading.remove()
  const text = node => node.nodeType === 3 ? node.textContent : [...node.childNodes].map(text).join(' ')
  return { title, copy: text(root).replace(/\s+/g, ' ').trim() }
}

function inspect() {
  const main = document.querySelector('main'), top = main.querySelector('.kpl-topo'), foot = main.querySelector('footer')
  const copy = document.querySelector('.legal-copy'), rect = copy.getBoundingClientRect()
  const check = (ok, message) => { if (!ok) throw Error(location.pathname + ' ' + innerWidth + ' ' + message) }
  check([document.documentElement, document.body, main, copy, foot].every(el => el.scrollWidth <= el.clientWidth + 1), 'overflow')
  check(Math.abs(foot.getBoundingClientRect().width - main.clientWidth) <= 1, 'footer width')
  check(innerWidth >= 1020 ? rect.width >= 680 && rect.width <= 760 : Math.abs(rect.left - 20) <= 1, 'reading width ' + rect.width)
  check(getComputedStyle(document.querySelector('.legal-index')).position === 'sticky', 'sticky index')
  check([...copy.querySelectorAll('section p')].every(p => getComputedStyle(p).fontSize === '17px'), 'paragraph size')
  check(getComputedStyle(copy).fontSize === '17px', 'font size')
  check(main.querySelectorAll('h1').length === 1 && main.querySelector('.legal-date').textContent, 'heading')
  check(top.querySelector('a.logo') && top.querySelector('a[href="/login"]') && top.querySelector('a[href="/pricing"]'), 'site menu')
  check(copy.querySelector('.legal-actions a[href="mailto:support@usekineo.com"]') && copy.querySelector('.legal-actions a[href="/refund"]'), 'actions')
  const rgba = value => value.match(/[\d.]+/g).map(Number)
  const light = rgb => rgb.slice(0,3).reduce((sum, n, i) => {
    const c = n / 255
    return sum + [0.2126,0.7152,0.0722][i] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
  }, 0)
  const blend = (a,b) => b.map((v,i) => v + (a[i] - v) * (a[3] ?? 1))
  let min = Infinity
  for (const el of main.querySelectorAll('.legal-document *')) {
    if (!el.getClientRects().length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue
    const style = getComputedStyle(el)
    const colors = []
    for (let p = el; p; p = p.parentElement) colors.unshift(rgba(getComputedStyle(p).backgroundColor))
    const bg = colors.reduce((b,c) => blend(c,b), [0,0,0])
    const fg = rgba(style.color)
    fg[3] = (fg[3] ?? 1) * Number(style.opacity)
    const [low,high] = [light(blend(fg,bg)),light(bg)].sort((a,b) => a-b)
    const ratio = (high+.05)/(low+.05)
    check(ratio >= 4.5, 'contrast ' + ratio + ' ' + el.outerHTML.slice(0,100))
    min = Math.min(min,ratio)
  }
  return { min, chrome: [top,foot].map(el => el.textContent.replace(/\s+/g, ' ')),
    ids: [...copy.querySelectorAll(':scope > section[id]')].map(s => { check(s.querySelector(':scope > h2'), 'section heading'); return s.id }) }
}

// Impressões do SSR de 175585755 conferidas com a base. Também protegem o checkout raso do CI.
const fingerprints = {
  terms: 'cde2a337e39a88f9b2207ef85cba824aa9da2ad2dc422a9c6866df8e03242202',
  privacy: '8cdbdac42bad2afe85e41fcf3f0c7a1c81bb2286ac50ebddb38482d96f6854b6',
  refund: 'b2fbabaae60e6442db329965edd6f1da615202acb3ae0b2fec1a11482c56b396',
  trust: 'c9f275c4860fcfd92e234cff1711309929859806fabcda56680da3c2cb9dc39c',
  support: '3596e8d08087631310be9a90849d5e1676334f7810a1b292732e0a7f0f4c321d',
  contact: '3596e8d08087631310be9a90849d5e1676334f7810a1b292732e0a7f0f4c321d',
}
const schema = s => s.match(/<script type="application\/ld\+json">[^]*?<\/script>/g) ?? []
const documentOnly = s => s.slice(s.indexOf('<div class="legal-document"'), s.indexOf('<footer'))
for (const slug of pages) {
  const now = html(load, slug), metadata = load(file(slug)).metadata
  const text = documentOnly(now).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  assert.equal(createHash('sha256').update(JSON.stringify([metadata, schema(now), text])).digest('hex'), fingerprints[slug], slug)
  assert.equal(documentOnly(now), documentOnly(html(load, slug, 'signed-in')))
  if (original) {
    assert.deepEqual(metadata, original(file(slug)).metadata)
    assert.deepEqual(schema(now), schema(html(original, slug)))
  }
}
console.log('PASS SSR de seis páginas, textos, metadados e JSON-LD', history ? 'com histórico' : 'com assinaturas locais')
async function edge() {
  try {
    const { chromium } = require(process.env.PLAYWRIGHT_CORE || require.resolve('playwright-core', {
      paths: [process.cwd(), join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node')],
    }))
    return await chromium.launch({ channel: 'msedge', headless: true })
  } catch (err) {
    if (err.code !== 'MODULE_NOT_FOUND' && !/not found at|executable doesn't exist|distribution .* is not installed/i.test(err.message)) throw err
    console.warn('SKIP somente telas das páginas legais — Edge ou Playwright indisponível.', err.message.split('\n')[0])
  }
}
const browser = await edge()
if (browser) {
  const tab = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = [], fonts = new Map()
  tab.on('pageerror', err => errors.push(err.message))
  await tab.route('**/*', route => {
    const path = new URL(route.request().url()).pathname
    if (route.request().isNavigationRequest()) return route.fulfill({ contentType:'text/html', body: current })
    if (path === '/estilos/entrada.css') return route.fulfill({ contentType: 'text/css', body: styles })
    if (/^\/fonts\/[\w/-]+\.woff2$/.test(path)) {
      if (!fonts.has(path)) fonts.set(path, history ? prior('public' + path) : readFileSync('public' + path))
      return route.fulfill({ contentType: 'font/woff2', body: fonts.get(path) })
    }
    return route.abort()
  })
  let current, chrome, minimum = Infinity
  try {
    for (const slug of pages) {
      const old = original && html(original, slug), now = html(load, slug)
      const shots = output && ['terms','privacy'].includes(slug)
      const open = async (source, width, phase) => {
        current = source
        await tab.setViewportSize({ width, height: width === 1920 ? 1080 : width >= 768 ? 960 : 844 })
        await tab.goto('https://local.invalid/' + slug)
        if (phase === 'depois') await mount(tab)
        await tab.evaluate(() => document.fonts.ready)
        if (shots && [390,1920].includes(width)) {
          const path = join(output, slug + '-' + phase + '-' + width)
          await tab.screenshot({ path: path + '.png' })
          // Expand the mobile body scroll container only for the full-length image.
          const style = await tab.addStyleTag({ content: 'html,body{height:auto!important;overflow:visible!important}' })
          await tab.screenshot({ path: path + '-inteira.png', fullPage: true })
          await style.evaluate(el => el.remove())
        }
      }
      if (old && shots) await open(old,1920,'antes')
      if (old) await open(old,390,'antes')
      const before = old && await tab.evaluate(content, { slug, before: true })
      for (const width of [320,390,768,1366,1920]) {
        await open(now,width,'depois')
        if (before) assert.deepEqual(await tab.evaluate(content, { slug, before: false }), before)
        const info = await tab.evaluate(inspect)
        chrome ??= info.chrome
        assert.deepEqual(info.chrome,chrome)
        minimum = Math.min(minimum,info.min)
        assert.ok(info.ids.length >= 2)
        const mobile = width < 1020
        const menu = tab.locator('.legal-index details')
        const links = tab.locator(mobile ? '.legal-index details a' : '.legal-desktop a')
        assert.equal(await links.count(),info.ids.length)
        for (const i of [...info.ids.keys(), 0]) {
          const id = info.ids[i]
          if (mobile) await menu.locator('summary').click({ timeout: 2500 })
          await links.nth(i).click({ timeout: 2500 })
          await tab.waitForFunction(id => {
            const r = document.getElementById(id).querySelector('h2').getBoundingClientRect()
            return location.hash === '#' + id && r.top >= document.querySelector('.kpl-topo nav').getBoundingClientRect().bottom - 1 && r.top < innerHeight &&
              document.querySelector('.legal-index [aria-current]')?.hash === location.hash
          }, id, { timeout: 1800 }).catch(() => { throw Error(slug + ' ' + width + ' ' + id + ' anchor') })
          if (mobile) assert.equal(await menu.getAttribute('open'),null)
        }
        console.log(slug,width,info.ids.length,'sections',info.min.toFixed(2))
      }
    }
    assert.deepEqual(errors,[])
    console.log('PASS 30 screens, original text, metadata, JSON-LD, navigation, footer, minimum contrast',minimum.toFixed(2))
  } finally { await browser.close() }
}
