// node scripts/test-entrada-leve-medidas-3012.mjs · sem navegador, rede ou build
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

const reveal = 'app/RevealOnScroll.tsx', menu = 'lib/ui/primeiraPosicao.ts'
const home = 'components/homeZero/HomeZero.tsx', busca = 'components/seo/MenuDaCena.tsx'
const portas = 'components/home/HomePortasCelular.tsx', cena = 'components/homeZero/emCena.ts'
const filme = 'components/fluxoA/Palco.tsx', aviso = 'components/ConsentManager.tsx'
const sobre = 'components/homeZero/Sobre.tsx'
const tema = 'lib/ui/appearance.ts', idioma = 'components/InterfaceLanguage.tsx', site = 'lib/siteNovoContext.ts'
const read = f => readFileSync(f, 'utf8').replaceAll('\r', '')
const compiled = new Map()
function load(file, world, change) {
  let src = read(file)
  if (change?.[0] === file) {
    assert.ok(src.includes(change[1]), change[1])
    src = src.replace(change[1], () => change[2])
  }
  if (file === portas) src = src.slice(0, src.indexOf('const PORTAS:')) + 'export { useCaixaFora }'
  if (file === filme) src = "import { useEffect, useLayoutEffect } from 'react'\n" +
    src.slice(src.indexOf('const antesDaTela'), src.indexOf('export type Ajuste'))
  if (file === aviso) src = "import { useEffect } from 'react'\nexport function reserva(noticeRef, bannerVisible=true, panelOpen=false, inlineSlot=null) {\n" +
    src.slice(src.indexOf('  useEffect', src.indexOf('const noticeRef =')), src.indexOf('  const notice = showUi')) + '}'
  if (file === idioma) src = "export function aplicar(language, contentLanguage?) { const interfaceLanguageIsRtl = l => l === 'ar'\n" +
    src.slice(src.indexOf('    // Metadata/accessibility'), src.indexOf('  }, [contentLanguage, language]')) + '}'
  if (!compiled.has(src)) compiled.set(src, ts.transpileModule(src, { fileName: file, compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
  } }).outputText)
  const exports = {}
  runInNewContext(compiled.get(src), { ...world, exports, require: id =>
    id === 'react' ? world.react : id === 'react/jsx-runtime' ? { jsx: () => null, jsxs: () => null }
      : id === '@/lib/home/homeZeroTexto' ? { useTextoZero: () => text => text }
      : id === '@/lib/ui/primeiraPosicao' ? world.helper : {} }, { filename: file })
  return exports
}

function test(change, y = 0, hash = '', reduced = false, noIO = false) {
  let scroll = y, arrived = true, outside = false, next = 0
  const events = {}, frames = new Map(), observers = [], clean = []
  function readSize(key, value) {
    if (arrived) throw Error('medida na chegada: ' + key)
    return value
  }
  function element() {
    const classes = new Set(), writes = [], values = {}
    const el = { dataset: {}, classes, writes, style: {
      setProperty: (k, v) => { writes.push([k,v]); values[k] = v },
      getPropertyValue: k => values[k] ?? '', removeProperty: k => { delete values[k] },
    }, classList: {
      add: k => { writes.push(k); classes.add(k) }, remove: k => classes.delete(k),
      toggle: (k, on) => on ? classes.add(k) : classes.delete(k),
    }, getBoundingClientRect: () => readSize('rect', { top: -scroll, height: 4000 }) }
    for (const [k,v] of Object.entries({ offsetHeight: 30, offsetWidth: 40, offsetTop: 0, clientWidth: 390,
      clientHeight: 800, scrollHeight: 4000, scrollTop: () => scroll })) {
      Object.defineProperty(el, k, { get: () => readSize(k, typeof v === 'function' ? v() : v) })
    }
    return el
  }
  const [html, root, previous, current, edge, below, nav, mark, pricing, link, cookie, field, footer] = Array.from({length:13}, element)
  mark.closest = () => mark.parentElement
  mark.parentElement = { querySelector: () => nav }
  const window = {
    location: {hash}, get scrollY() { return readSize('scrollY', scroll) },
    get innerHeight() { return readSize('innerHeight', 800) },
    matchMedia: q => ({ matches: reduced && q.includes('reduced-motion') }),
    addEventListener: (k, fn) => (events[k] ??= new Set()).add(fn),
    removeEventListener: (k, fn) => events[k]?.delete(fn),
  }
  const document = { documentElement: html, querySelectorAll: () => [previous, current, edge, below],
    querySelector: q => q === '.klp' ? root : q === '.klp #pricing' ? pricing : q === 'footer[data-home]' ? footer : link,
    addEventListener() {}, removeEventListener() {} }
  class Observer {
    targets = new Set()
    constructor(cb, options) { this.cb = cb; this.options = options; observers.push(this) }
    observe(t) { this.targets.add(t) }
    unobserve(t) { this.targets.delete(t) }
    disconnect() { this.targets.clear() }
  }
  function notify(target, top, height = 80) {
    const rect = { top, height, bottom: top + height }
    for (const o of observers) if (o.targets.has(target)) o.cb([{ target, boundingClientRect: rect,
      rootBounds: {top:0, bottom:800, height:800}, isIntersecting: top < 800 && rect.bottom > 0 }])
  }
  const effect = fn => { const release = fn(); if (release) clean.push(release) }
  const world = { window, document, getComputedStyle: () => readSize('style'), react: {
    useEffect: effect, useLayoutEffect: effect, useRef: current => ({ current }),
    useState: value => [value, fn => { outside = fn(outside) }],
  }, IntersectionObserver: noIO ? undefined : Observer, CSS: { supports: () => true },
  requestAnimationFrame: fn => { frames.set(++next, fn); return next }, cancelAnimationFrame: id => frames.delete(id) }
  const flush = () => { for (const [id,fn] of [...frames]) { frames.delete(id); fn(16) } }
  function move(to) { arrived = false; scroll = to; events.scroll.forEach(fn => fn()); flush() }
  const mod = file => load(file, world, change)
  world.helper = mod(menu)
  mod(reveal).default()
  mod(portas).useCaixaFora()
  if (hash === '#pricing') {
    const old = world.react.useRef
    world.react.useRef = () => ({current:mark})
    mod(busca).default()
    world.react.useRef = old
  } else {
    mod(home).useMenuSobreOFilme({ current: mark })
    if (hash === '#faq') {
      // O alvo no bloco fechado precisa estar visível quando chega a primeira interseção.
      let reached = false
      const details = { open: false, contains: node => node === current }
      document.getElementById = id => id === 'faq' ? current : null
      current.scrollIntoView = () => { reached = details.open }
      window.setTimeout = () => 1
      window.clearTimeout = () => {}
      const old = world.react.useRef
      world.react.useRef = () => ({ current: details })
      mod(sobre).default({})
      world.react.useRef = old
      assert.ok(reached, 'âncora interna')
    }
  }
  field.value = 'Texto restaurado'
  mod(filme).useAlturaDoCampo({ current: field })
  assert.equal(field.style.getPropertyValue('field-sizing'), 'content')
  mod(aviso).reserva({ current: cookie })
  let initial
  if (!noIO) mod(cena).useQuadros({current:mark}, true, (_, r) => { initial = r; return false })
  flush()
  assert.equal(below.writes.length, 0, 'HTML visível antes do observador')
  notify(previous, -500); notify(current, 10); notify(edge, 780); notify(below, 1020)
  notify(html, -y, 800); notify(root, -y, 3600); notify(footer, 3600-y, 400); notify(mark, -y, 4000); notify(pricing, 100)
  notify(cookie, 80); flush()
  assert.equal(html.writes.length, 0, 'reserva zero')
  for (const el of [previous,current,edge]) assert.deepEqual(el.writes, [], 'seção visível ou anterior piscou')
  if (!noIO) {
    assert.equal(initial.top, -y)
    assert.equal(link.classes.has('nav-on'), true, 'âncora de planos')
    notify(cookie, 640); notify(cookie, 640)
    assert.deepEqual(html.writes, [['--kineo-fixed-cookie-reserve','168px']])
  }
  if (reduced || noIO) assert.deepEqual(below.writes, [], 'sem movimento')
  else {
    assert.deepEqual(below.writes, ['rv'], 'abaixo da dobra')
    notify(below, 650); notify(below, 900)
    assert.deepEqual(below.writes, ['rv','rv-in'], 'revelar uma vez')
  }
  assert.equal(nav.dataset.hz, y ? 'desce' : undefined, 'menu restaurado')
  if (y) {
    assert.equal(root.style.getPropertyValue('--scroll-p'), (y/3200).toFixed(4), 'progresso restaurado')
    assert.ok(root.classes.has('scrolled'))
    move(y - 100)
    assert.equal(nav.dataset.hz, 'volta', 'primeira subida')
    assert.equal(outside, false, 'caixa restaurada')
  }
  move(300); assert.equal(nav.dataset.hz, undefined)
  move(640); assert.equal(nav.dataset.hz, 'desce', 'descer'); assert.equal(outside, true)
  move(637); assert.equal(nav.dataset.hz, 'desce', 'tolerância')
  move(520); assert.equal(nav.dataset.hz, 'volta', 'subir'); assert.equal(outside, false)
  move(0); assert.equal(nav.dataset.hz, undefined)
  assert.equal(root.style.getPropertyValue('--scroll-p'), '0.0000')
  clean.reverse().forEach(stop => stop())
  assert.equal(events.scroll.size, 0)
  assert.ok(observers.every(o => !o.targets.size))
}
function suite(change) {
  let writes = 0
  const track = obj => new Proxy(obj, { set(o,k,v) { writes++; o[k] = v; return true } })
  const document = { documentElement: track({ lang: 'en', dir: '', dataset: track({ theme: 'dark' }) }) }
  const world = { document, react: { createContext: () => ({}), default: { createElement() {} } } }
  let deliver, release
  const field = { value: 'Texto longo sem dimensionamento nativo', dataset: {}, style: { removeProperty() {} }, after() {} }
  const copy = { style: {}, setAttribute() {}, remove() {} }
  const fallback = { document: { createElement: () => copy }, react: { useEffect: run => { release = run() } },
    ResizeObserver: class { constructor(fn) { deliver = fn } observe() {} disconnect() {} } }
  load(filme, fallback, change).useAlturaDoCampo({ current: field })
  deliver([{ target: field, borderBoxSize: [{inlineSize: 310}] }, { target: copy, borderBoxSize: [{blockSize: 132}] }])
  assert.equal(copy.style.width, '310px')
  assert.equal(field.style.height, '132px', 'altura sem suporte nativo')
  release()
  let late
  const { primeiraPosicao } = load(menu, {
    IntersectionObserver: class { constructor(fn) { late = fn } observe() {} disconnect() {} },
  }, change)
  const stop = primeiraPosicao({}, () => assert.fail('posição atrasada'))
  stop()
  late([{rootBounds: {}, boundingClientRect: {top: 0}}])
  runInNewContext(load(tema, world, change).APPEARANCE_BOOT, { document })
  const { aplicar } = load(idioma, world, change)
  aplicar('en')
  assert.equal(writes, 0, 'raiz já correta')
  const { SiteNovoProvider } = load(site, world, change)
  SiteNovoProvider({active:true}); SiteNovoProvider({active:true})
  assert.equal(writes, 1, 'aparência uma vez')
  aplicar('ar'); aplicar('ar')
  assert.equal(document.documentElement.dir, 'rtl')
  assert.equal(writes, 3, 'idioma e direção uma vez')
  aplicar('ar', 'fr')
  assert.equal(document.documentElement.lang, 'fr')
  assert.equal(document.documentElement.dir, 'ltr')
  test(change); test(change, 1600); test(change, 2400, '#pricing'); test(change, 2600, '#faq')
  test(change, 0, '', true); test(change, 0, '', false, true)
}
suite()
const mutations = [
  [menu, 'if (!ativa) return', '', /posição atrasada/],
  [filme, 'Math.ceil(caixa?.blockSize ?? e.contentRect.height)', '0', /altura sem suporte nativo/],
  [tema, 'if(document.documentElement.dataset.theme!==', 'if(true || document.documentElement.dataset.theme!==', /raiz já correta/],
  [idioma, 'if (root.lang !== (contentLanguage ?? language))', '', /raiz já correta/],
  [site, "effective && dados.siteNovo !== '1'", 'effective', /aparência uma vez/],
  [reveal, 'const els =', 'document.documentElement.getBoundingClientRect(); const els =', /medida na chegada/],
  [reveal, 'let pedido = 0', 'document.documentElement.scrollHeight; let pedido = 0', /medida na chegada/],
  [portas, 'const rolou =', 'ultimo.current = window.scrollY; const rolou =', /medida na chegada/],
  [menu, 'let antes =', 'marca.offsetHeight; let antes =', /medida na chegada/],
  [aviso, 'const root =', 'getComputedStyle(element); const root =', /medida na chegada/],
  [filme, 'if (!el || el.hidden)', 'el.clientWidth; if (!el || el.hidden)', /medida na chegada/],
  [cena, 'let posicao:', 'el.getBoundingClientRect(); let posicao:', /medida na chegada/],
  [reveal, '!entry.isIntersecting && rootBounds && rect.top >= rootBounds.bottom', 'rect.top > 700', /piscou/],
  [reveal, "target.classList.add('rv-in')", 'void 0', /revelar uma vez/],
  [reveal, 'inicio < 0', 'false', /progresso restaurado/],
  [reveal, 'if (window.matchMedia', 'if (false && window.matchMedia', /sem movimento/],
  [busca, 'return acompanharMenu(topo, menu)', 'return', /menu restaurado/],
  [sobre, 'bloco.current.open = true', 'bloco.current.open = false', /âncora interna/],
  [menu, "agora > antes ? 'desce' : 'volta'", "'volta'", /descer/],
  [menu, "agora > antes ? 'desce' : 'volta'", "'desce'", /subir/],
  [portas, 'ultimo.current = -r.top', 'ultimo.current = 0', /caixa restaurada/],
]
for (const m of mutations) {
  assert.ok(read(m[0]).includes(m[1]), m[1])
  assert.throws(() => suite(m), m[3], m[2])
}
console.log('Entrada leve · chegada, restauração, âncora, movimento e menus ·', mutations.length, 'mutantes detectados')
