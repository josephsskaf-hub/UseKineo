// Offline. PLAYWRIGHT_CORE pode apontar para uma instalação local fora da árvore.
// FOTOS_AVISO escolhe onde guardar as capturas do Edge.
import assert from 'node:assert/strict'
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const out = process.env.FOTOS_AVISO
if (out) mkdirSync(out, { recursive: true })
const read = f => readFileSync(f, 'utf8').replace(/\r/g, '')
const assets = new Map()
function asset(f) {
  if (!assets.has(f)) assets.set(f, existsSync(f) ? readFileSync(f) : execFileSync('git', ['show', 'HEAD:' + f]))
  return assets.get(f)
}
const ready = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
const older = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb'
const photo = '/home-zero/astronauta-p.webp'
const films = [ready, older].map((id, i) => ({
  id, video_url: 'https://example.test/film.mp4', thumbnail_url: photo, title: i ? 'Earlier' : 'A journey home',
  created_at: new Date(Date.now() - 60000 * (i + 1)).toISOString(),
}))
// Consulta real, inclusive descarte de assistidos antes de contar.
const load = createOfflineLoader()
const { filmeNaoVisto } = load('lib/create/filmeNaoVisto3112.ts')
async function unread(events) {
  const db = { from(table) {
    const q = new Proxy({}, { get: (_, method) => method === 'then'
      ? resolve => resolve({ data: table === 'videos' ? films : events }) : () => q })
    return q
  } }
  return filmeNaoVisto(db, 'subscriber', true)
}
const group = await unread([])
assert.deepEqual(Array.from(group.pendentes, film => film.id), [ready, older])
assert.equal((await unread([{ name: 'video_ready_viewed', video_id: ready, created_at: new Date().toISOString() }])).id, older)

const sources = {
  '@/components/Maestro2912': 'components/Maestro2912.tsx',
  '@/components/video/Entrega3112': 'components/video/Entrega3112.tsx',
  '@/components/video/WaitingFilm3112': 'components/video/WaitingFilm3112.tsx',
  '@/lib/create/avisoUnico0201': 'lib/create/avisoUnico0201.ts',
  '@/lib/growth/firstFilmReadyGate1012': 'lib/growth/firstFilmReadyGate1012.ts',
  '@/lib/create/filmeEmAndamento2812': 'lib/create/filmeEmAndamento2812.ts',
  '@/components/siteNovo/palette': 'components/siteNovo/palette.ts',
  shell: 'components/fluxoA/Palco.tsx',
  pill: 'components/ActiveRenderPill.tsx',
  returning: 'components/video/ReturnFilm2912.tsx',
}
const css = ['app/globals.css','app/appearance.css','app/recreate/recreate.css','components/create/create.css',
  'components/create/caixa-nova.css','components/create/estudio-cinema.css','components/fluxoA/fluxoA.css',
  'components/fluxoA/filmeReal.css','components/video/waiting-film-3112.css','app/manrope.css'].map(read).join('\n')
const react = ['react','react-dom'].map(pkg => read(join('node_modules', pkg, 'umd', pkg + '.production.min.js'))).join('\n')
function bundle(change) {
  const files = {}
  for (const [name, file] of Object.entries(sources)) {
    let text = read(file)
    if (change?.[0] === name) {
      const changed = text.replace(change[1], change[2])
      assert.notEqual(changed, text)
      text = changed
    }
    files[name] = ts.transpileModule(text, { fileName: file, compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    } }).outputText
  }
  return files
}

// O editor, a fila, a sonda, a entrega e os eventos de storage são reais.
// A navegação, a mídia, o saldo e a resposta autenticada são locais.
function mount({ files }) {
  const h = React.createElement, q = new URLSearchParams(location.search)
  const actor = q.get('actor'), path = location.pathname
  const scope = { useAccountActor: () => actor }
  const copy = { useFluxoCopy: () => text => text, UiLabel: ({ children }) => children }
  const modules = {
    react: React, 'react-dom': ReactDOM, 'react/jsx-runtime': { Fragment: React.Fragment,
      jsx: (C, p, key) => h(C, { ...p, key }), jsxs: (C, p, key) => h(C, { ...p, key }) },
    'next/navigation': { usePathname: () => path, useSearchParams: () => q, useRouter: () => ({}) },
    'next/link': 'a', './AccountActorContext': scope, '@/components/AccountActorContext': scope,
    './InterfaceLanguage': copy, './useFluxoCopy': copy, '@/components/fluxoA/useFluxoCopy': copy,
    '@/components/create/CreateNavConta': () => h('span', {}, actor === 'free' ? 'Free' : 'Creator'),
    '@/components/KineoBolt': { KineoBrandIcon: () => null },
    '@/components/homeZero/emCena': { useMovimento: () => false },
    '@/lib/siteNovoContext': { useSiteNovoActive: () => true },
    '@/lib/seriesDoorImpressions': { useSeriesDoorSeen: () => ({ registrarPorta: () => null }) },
    '@/lib/analytics': { trackEvent() {}, trackClosedEvent() {} },
    '@/lib/proximoEpisodioFila': { lerIdeiaDaFila: () => null },
    '@/lib/consent': { parseConsentCookie: () => 'denied' },
    '@/lib/library/libraryReady1312': { announceLibraryReady() {} },
    '@/lib/filmReadySignal1312': { listenForFilmReady() {} },
    '@/lib/renderPillTarget': { alvoDaPilula: () => ({ href: '/library' }), mesmaTela: () => false },
  }
  function require(name) {
    if (name === './WaitingFilm3112') name = '@/components/video/WaitingFilm3112'
    if (modules[name]) return modules[name]
    if (!files[name]) return {}
    const exports = modules[name] = {}
    new Function('require', 'exports', files[name])(require, exports)
    return exports
  }
  const { default: Maestro, Mensagem } = require('@/components/Maestro2912')
  const { Entrega3112 } = require('@/components/video/Entrega3112')
  const { Palco, Topo, Cartas, CaixaDaIdeia, Vai } = require('shell')
  const Pill = require('pill').default
  function App() {
    const field = React.useRef()
    const [money, set] = React.useState(false)
    window.showMoney = set
    const panel = h(Pill, { naCriacao: path === '/create/film' ? f => f?.cartao : undefined })
    return h(Maestro, null,
      h(require('returning').default),
      money && h(Mensagem, { tipo: 'dinheiro' }, h('div', { id: 'money' }, 'Payment confirmed')),
      h(Mensagem, { tipo: 'retomada' }, h('div', { id: 'checkout' }, 'Resume checkout')),
      h(Entrega3112, { actor },
        h(Palco, { tela: 'studio', dados: { 'data-create-shell': 'film', 'data-caixa-nova-tela': '' } },
          h(Topo, { produto: 'film', passo: 'Idea' }),
          h(Cartas, { rotulo: 'Scene', formato: '9:16', cartas: [{ id: '1', imagem: '/home-zero/baleia-p.webp' }] }),
          h('section', { className: 'fa-coluna' },
            h('h1', { className: 'fa-pergunta' }, 'What film do you want to make?'), panel,
            h(CaixaDaIdeia, { campo: field, pe: h(Vai, { custo: 15 }, 'Generate') },
              h('textarea', { className: 'fa-texto', ref: field, placeholder: 'Describe your idea' }))),
        )))
  }
  ReactDOM.createRoot(document.getElementById('root')).render(h(App))
}

const browser = await chromium.launch({ channel: 'msedge', args: ['--disable-background-networking'] })
const code = bundle()
async function scenario(width, actor, mutation, files = code) {
  const ctx = await browser.newContext({ viewport: { width, height: width <= 390 ? 844 : width === 1366 ? 768 : 1080 }, reducedMotion: 'reduce' })
  const errors = []
  const url = (path, who = actor) => 'https://example.test' + path + (path.includes('?') ? '&' : '?') + 'actor=' + who
  const page = await ctx.newPage()
  const go = async (p, path, who) => {
    p.on('pageerror', e => errors.push(e))
    await p.goto(url(path, who))
    await p.waitForFunction(() => window.responded && window.showMoney)
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))))
    assert.deepEqual(errors, [])
  }
  let count = 1
  await ctx.route('**/*', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/api/compose/active') return route.fulfill({ json: {
      state: 'completed', nao_visto: true, owner_id: new URL(route.request().headers().referer).searchParams.get('actor'),
      video_id: ready, title: group.title, thumbnail_url: photo, video_url: group.video_url,
      completed_at: group.created_at, pendentes: group.pendentes.slice(0, count).reverse(),
    } })
    if ([photo, '/home-zero/baleia-p.webp'].includes(path) || /^\/fonts\/manrope-v23\/[\w-]+\.woff2$/.test(path)) {
      return route.fulfill({ body: asset('public' + path), contentType: path.endsWith('webp') ? 'image/webp' : 'font/woff2' })
    }
    if (!route.request().isNavigationRequest()) return route.abort()
    return route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><html data-theme="light"><style>*{box-sizing:border-box}body{margin:0}button,a{color:inherit;text-decoration:none}button{border:0}${css}</style><div id="root"></div><script>${react}
      const get = window.fetch
      window.fetch = async (...args) => { const res = await get(...args); window.responded = true; return res }
      ;(${mount})(${JSON.stringify({ files, mutation }).replaceAll('</script', '<\\/script')})
      </script>` })
  })
  try {
    const card = '.waiting-film'
    await go(page, '/create/film')
    assert.equal(await page.locator(card + ',.render-open,[data-filme=pronto]').count(), 1, 'duplicado')
    assert.equal(await page.locator('.waiting-close[aria-label=Close]').count(), 1, 'fechar')
    assert.equal(await page.locator('.waiting-name bdi').innerText(), films[0].title)
    await page.waitForFunction(() => !document.querySelector('#checkout'))
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode())) })
    const bounds = await page.locator(card).boundingBox()
    const close = page.locator('.waiting-close')
    const touch = await close.boundingBox()
    assert.ok(touch.width >= 44 && touch.height >= 44)
    await close.focus()
    assert.notEqual(await close.evaluate(el => getComputedStyle(el).outlineStyle), 'none')
    assert.ok(bounds.y >= (await page.locator('.fa-topo').boundingBox()).height - 1)
    for (const name of ['.fa-pergunta', 'textarea', '.fa-vai', '.fa-carta']) {
      const box = await page.locator(name).boundingBox()
      assert.ok(box.y >= bounds.y + bounds.height - 1 || box.x >= bounds.x + bounds.width,
        name + ' sobreposto ' + JSON.stringify({ box, bounds }))
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.waiting-film').scrollWidth <= innerWidth))
    if (!mutation && out && [390,1920].includes(width)) await page.screenshot({ path: join(out, 'create-film-' + width + '.png') })
    await page.evaluate(() => window.showMoney(true))
    await page.waitForSelector('#money')
    assert.equal(await page.locator(card).count(), 1)
    const tab = await ctx.newPage()
    await go(tab, '/library')
    await close.click()
    assert.equal(await page.locator('[data-small],.render-open,[data-filme=pronto]').count(), 0, 'pílula')
    assert.equal(await page.locator(card).count(), 0, 'fechar')
    await tab.bringToFront()
    await tab.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    assert.equal(await tab.locator(card).count(), 0, 'outra aba')
    await tab.close()
    await page.bringToFront()
    await page.reload()
    await page.waitForFunction(() => window.responded && window.showMoney)
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))))
    assert.equal(await page.locator(card).count(), 0, 'recarregou')
    await go(page, '/account')
    assert.equal(await page.locator(card).count(), 0, 'outra página')
    const other = actor === 'free' ? 'subscriber' : 'free'
    count = 2
    await go(page, '/create/film', other)
    assert.equal(await page.locator('.waiting-name').textContent(), films[0].title + '+1')
    assert.equal(await page.locator('.waiting-watch').getAttribute('href'), '/library')
    await close.click()
    await go(page, '/library', other)
    assert.equal(await page.locator(card).count(), 0, 'grupo')
    await go(page, '/library')
    assert.equal(await page.locator('.waiting-name').textContent(), films[1].title)
    await go(page, '/library?v=' + older)
    assert.equal(await page.locator(card).count(), 0, 'filme aberto')
    console.log(width, actor, bounds.height)
  } finally { await ctx.close() }
}
try {
  for (const width of [320,390,1366,1920]) await scenario(width, width === 320 || width === 1366 ? 'free' : 'subscriber')
  const waiting = '@/components/video/WaitingFilm3112'
  for (const [label, change] of [
    ['pílula', [waiting, 'if (!eligible || !vez) return props.fallback ?? null', 'if (!eligible) return <div data-small="">Watch it</div>; if (!vez) return null']],
    ['fechar', [waiting, 'className="waiting-close"', 'className="missing"']],
    ['outra aba', ['@/lib/create/avisoUnico0201', "localStorage.setItem(key, '1')", "sessionStorage.setItem(key, '1')"]],
    ['duplicado', [waiting, '<strong>{ready}', '<span className="waiting-film" /><strong>{ready}']],
  ]) {
    await assert.rejects(scenario(390, 'subscriber', label, bundle(change)),
      error => error.code === 'ERR_ASSERTION' && error.message.includes(label), label)
  }
  console.log('OK · quatro mutantes detectados')
} finally { await browser.close() }
