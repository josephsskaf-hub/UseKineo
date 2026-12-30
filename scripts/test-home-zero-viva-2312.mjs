// The home of 23/12 while somebody uses it: the real components run here with state, effects, scroll and a held image.
// Four findings of the 23/12 review, each one with the counter-proof that turns it red.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const { renderToStaticMarkup } = require('react-dom/server')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const D = 'components/homeZero/'
const WALL = D + 'Parede.tsx', STEPS = D + 'Passos.tsx', PLANS = D + 'Planos.tsx', OPENING = D + 'Abertura.tsx', STAGE = D + 'Palco.tsx', HOOKS = D + 'emCena.ts', BOX = 'components/home/HomeIdeaBox.tsx'

/** A page small enough to read: hooks, elements with style and boxes, a clock and the two system preferences. */
function screen({ calm = false, width = 1600 } = {}) {
  let now = 0, turn = 0, dirty = false, current = null, root = null, timers = [], frames = []
  const listeners = new Map(), media = new Set()
  const on = (type, f) => listeners.set(type, [...(listeners.get(type) ?? []), f])
  const off = (type, f) => listeners.set(type, (listeners.get(type) ?? []).filter(x => x !== f))
  const query = { get matches() { return calm }, addEventListener: (_, f) => media.add(f), removeEventListener: (_, f) => media.delete(f) }
  const box = { top: 0, height: 3000 }
  class Element {
    constructor(type) {
      this.type = type; this.kids = []; this.dataset = {}; this.attributes = new Set(); this.paused = true; this.offsetHeight = 600
      this.style = { setProperty(k, v) { this[k] = v }, removeProperty(k) { delete this[k] } }
      if (type === 'img') { this.complete = false; this.naturalWidth = 0 }
    }
    get children() { return this.kids }
    get all() { return this.kids.flatMap(k => [k, ...k.all]) }
    querySelectorAll(sel) { return this.all.filter(e => sel.split(',').some(s => { const [, k, v] = s.match(/^\[([\w-]+)(?:="(.*)")?\]$/); return k in e.props && (v === undefined || e.props[k] === v) })) }
    querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null }
    getBoundingClientRect() { return { top: box.top, height: box.height } }
    hasAttribute(k) { return this.attributes.has(k) }
    toggleAttribute(k, yes) { this.attributes[yes ? 'add' : 'delete'](k) }
    closest() { return null }
    play() { this.paused = false; return Promise.resolve() }
    pause() { this.paused = true }
    showModal() { this.open = true }
    close() { this.open = false; this.props.onClose?.() }
  }
  const same = (a, b) => a && b && a.length === b.length && a.every((x, i) => Object.is(x, b[i]))
  const slot = make => { const c = current; return c.hooks[c.at] ??= make(), c.hooks[c.at++] }
  const hooks = {
    useState(init) {
      const s = slot(() => ({ v: typeof init === 'function' ? init() : init }))
      return [s.v, x => { const v = typeof x === 'function' ? x(s.v) : x; if (!Object.is(v, s.v)) { s.v = v; dirty = true } }]
    },
    useRef: init => slot(() => ({ current: init })),
    useContext: context => context._currentValue, // KINEO-CREDITO-POR-SEGUNDO-2612 — o valor de quem não tem provedor
    useEffect(run, deps) { const s = slot(() => ({})); if (!same(s.deps, deps)) { s.deps = deps; s.run = run } },
  }
  let nodes = new Map(), seen
  function paint(what, path, parent) {
    if (what == null || typeof what === 'boolean') return
    if (Array.isArray(what)) return what.forEach((x, i) => paint(x, path + '/' + (x?.key ?? i), parent))
    if (typeof what !== 'object') { parent.text = (parent.text ?? '') + what; return }
    if (what.type === React.Fragment) return paint(what.props.children, path + '/f', parent)
    const kind = typeof what.type === 'function' ? what.type.name : what.type, at = path + '/' + kind + (what.key ?? '')
    assert.ok(!seen.has(at), 'two elements in one place: ' + at)
    seen.add(at)
    let n = nodes.get(at)
    if (!n) nodes.set(at, n = typeof what.type === 'function' ? { hooks: [] } : new Element(kind))
    if (typeof what.type === 'function') { const before = current; n.at = 0; current = n; const out = what.type(what.props); current = before; return paint(out, at, parent) }
    n.props = what.props; n.kids = []; n.text = ''
    parent.kids.push(n)
    if (what.ref) what.ref.current = n
    paint(what.props.children, at, n)
  }
  function flush() {
    for (let i = 0; i < 40; i++) {
      dirty = false; seen = new Set(); const top = new Element('page'); top.props = {}
      paint(root, '', top); page.top = top
      for (const [k, n] of nodes) if (!seen.has(k)) { nodes.delete(k); for (const h of n.hooks ?? []) h.clean?.() }
      for (const n of nodes.values()) for (const h of n.hooks ?? []) if (h.run) { const run = h.run; h.run = null; h.clean?.(); h.clean = run() }
      if (!dirty) return
    }
    throw Error('the page never settles')
  }
  const storage = new Map()
  const globals = {
    sessionStorage: { removeItem: k => storage.delete(k), setItem: (k, v) => storage.set(k, v), getItem: k => storage.get(k) ?? null },
    window: { location: { search: '', assign() {} }, innerHeight: 1000, innerWidth: width, matchMedia: () => query, addEventListener: on, removeEventListener: off },
    document: { hidden: false, readyState: 'complete', addEventListener() {}, removeEventListener() {} },
    navigator: {}, IntersectionObserver: class { constructor(f) { this.f = f } observe() { this.f([{ isIntersecting: true }]) } disconnect() {} },
    requestAnimationFrame: f => { frames.push([++turn, f]); return turn }, cancelAnimationFrame: id => { frames = frames.filter(([i]) => i !== id) },
    setTimeout: (f, ms) => { timers.push({ id: ++turn, f, at: now + ms }); return turn }, setInterval: (f, ms) => { timers.push({ id: ++turn, f, at: now + ms, ms }); return turn },
    clearTimeout: id => { timers = timers.filter(x => x.id !== id) }, clearInterval: id => { timers = timers.filter(x => x.id !== id) }, Image: class {},
  }
  const page = {
    react: { ...React, ...hooks, useLayoutEffect: hooks.useEffect }, box, globals,
    get all() { return page.top.all },
    find: f => page.all.filter(f),
    show(element) { root = element; flush() },
    async pass(ms) {
      for (const end = now + ms; now < end;) {
        now += 16
        for (const [, f] of frames.splice(0)) f(now)
        for (const t of timers.filter(t => t.at <= now)) { if (t.ms) t.at += t.ms; else timers = timers.filter(x => x !== t); t.f() }
        if (dirty) flush()
        await null
      }
      await new Promise(r => setImmediate(r)); if (dirty) flush()
    },
    asleep: () => frames.length === 0,
    touch() { for (const f of listeners.get('touchstart') ?? []) f() },
    async scroll(top) { box.top = top; for (const f of listeners.get('scroll') ?? []) f() },
    async calm(v) { calm = v; for (const f of [...media]) f(); flush() },
    async fire(node, name, e = {}) { node.props[name]?.({ currentTarget: node, target: node, ...e }); flush(); await new Promise(r => setImmediate(r)); if (dirty) flush() },
  }
  return page
}

/** The component of one file, alive, with its neighbours of the house for real. */
async function live(file, props, overrides, options, run) {
  const page = screen(options), before = Object.fromEntries(Object.keys(page.globals).map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]))
  for (const [k, value] of Object.entries(page.globals)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true })
  try {
    const load = loader({
      react: page.react,
      '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => en => en, useInterfaceLanguage: () => 'en' },
      '@/lib/analytics': { trackEvent() {}, trackClosedEvent() {} },
      '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null, launch: () => true }) },
      '@/components/LandingPlanPrice': { __esModule: true, default: () => 'PRICE' },
      '@/components/HomePricingCheckoutLink': { __esModule: true, default: ({ children }) => children, HomePricingCheckoutGroup: ({ children }) => children },
      '@/lib/siteNovoContext': { useSiteNovoActive: () => true },
    }, overrides)
    if (options.draft) load('lib/create/ideiaDaAba2512').guardarIdeiaDaAba(null, { tela: 'film', texto: options.draft })
    page.show(React.createElement(load(file).default, props))
    return await run(page, load)
  } finally {
    for (const [k, d] of Object.entries(before)) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]
  }
}

// 1a. With reduced motion the wall sleeps: the name and the button still belong to the film in the centre.
const wall = o => live(WALL, { play() {}, action: item => React.createElement('a', { kind: item.kind, id: item.id }) }, o, { calm: true }, async (page, load) => {
  const { FILEIRAS_ZERO, PAREDE_ZERO } = load('lib/home/homeZeroParede')
  const centre = () => {
    const row = page.find(e => e.props.className === 'hz-fila')[1], turned = Number(row.style.transform.match(/rotateY\((.*)deg/)[1])
    return FILEIRAS_ZERO[1].map((id, i) => { const a = i * 9.6 - turned; return [Math.abs(a - Math.round(a / 96) * 96), id] }).sort((a, b) => a[0] - b[0])[0][1]
  }
  const check = why => {
    const film = PAREDE_ZERO[centre()], link = page.find(e => e.type === 'a')[0]
    assert.ok(page.asleep(), 'the wall sleeps ' + why)
    assert.equal(link.props.id, film.id, 'centre ' + why)
    assert.equal(link.props.kind, film.kind, 'destination ' + why)
    assert.ok(page.find(e => e.type === 'p').some(e => e.text === film.title), 'name ' + why)
    assert.equal(page.find(e => e.type === 'video').length, 0, 'no film moves ' + why)
    return film.id
  }
  await page.pass(200)
  assert.equal(check('on arrival'), 'alfabeto')
  await page.scroll(-900); await page.pass(1600)
  const scrolled = check('after the scroll')
  assert.notEqual(scrolled, 'alfabeto')
  const other = page.find(e => e.props['data-id'] === 'pompeia')[0]
  other.matches = () => true
  await page.fire(other, 'onFocus'); await page.pass(300)
  assert.equal(check('after the keyboard'), 'pompeia')
  await page.calm(false); await page.pass(900)
  assert.ok(page.find(e => e.type === 'video').length > 0, 'motion back wakes the wall')
  await page.calm(true); await page.pass(4000)
  check('after motion is turned off')
})

// 1b. Turning motion off in the middle of the steps leaves the three of them in sight.
const steps = o => live(STEPS, {}, o, {}, async page => {
  page.box.height = 3800; await page.scroll(-2700); await page.pass(2500)
  const seen = () => page.find(e => e.type === 'li').map(e => Number(e.style.opacity ?? 1))
  assert.deepEqual(seen().map(Math.round), [0, 0, 1], 'the last step is alone while the scene moves')
  await page.calm(true)
  assert.deepEqual(seen(), [1, 1, 1], 'three steps in sight')
  assert.ok(page.all.every(e => e.style.transform === undefined), 'nothing stays out of place')
  assert.equal(page.find(e => e.type === 'video').length, 0, 'the ship stops')
  await page.calm(false); await page.pass(2500)
  assert.deepEqual(seen().map(Math.round), [0, 0, 1], 'the scene comes back')
})

// 2. The films of each plan can be watched in full and paused.
const none = { starter: null, basic: null, pro: null }, link = { mensal: '/m', anual: '/a' }
const plansProps = { signedIn: false, links: { starter: link, basic: link, pro: link }, incluido: none }
const plans = (o, width = 1600) => live(PLANS, plansProps, o, { width }, async (page, load) => {
  const { PAREDE_ZERO, trechoDaParede } = load('lib/home/homeZeroParede')
  const films = () => page.find(e => 'data-plan-film' in e.props), names = () => films().map(e => e.props['data-plan-film']).join()
  const playing = () => page.find(e => e.type === 'video' && !e.props.controls && !e.paused).length
  const pauses = () => page.find(e => 'data-plan-pause' in e.props)
  const checkPreviews = () => {
    // Starter 4, Creator 9, Studio 12. A grid with more than four tiles moves every other one, so the page never plays 25 clips at once.
    for (const [i, tile] of films().entries()) {
      const clip = tile.all.find(e => e.type === 'video'), here = i < 4 ? i : i < 13 ? i - 4 : i - 13
      if (i >= 4 && here % 2) { assert.ok(!clip && tile.all.find(e => e.type === 'img'), 'a resting tile shows its cover, tile ' + i); continue }
      assert.ok(clip && !clip.paused, 'every plan preview plays at ' + width + 'px, tile ' + i)
      assert.equal(clip.props.src, trechoDaParede(tile.props['data-plan-film']))
      assert.ok(clip.props.muted && clip.props.loop && clip.props.playsInline)
    }
  }
  assert.equal(films().length, 25, 'one button for each film')
  assert.ok(page.all.every(e => !(e.props['aria-hidden'] && e.all.some(k => k.type === 'button'))), 'no button is hidden from the keyboard')
  assert.equal(pauses().length, 3, 'one pause for each plan')
  await page.pass(200)
  checkPreviews(); assert.equal(playing(), 15, 'at most fifteen clips move')
  for (const b of pauses()) await page.fire(b, 'onClick')
  assert.equal(playing(), 0, 'pause stops the films')
  assert.ok(pauses().every(b => b.props['aria-label'] === 'Play the films'))
  const still = names(); await page.pass(8000)
  assert.equal(names(), still, 'pause stops the exchange')
  for (const b of pauses()) await page.fire(b, 'onClick')
  await page.pass(4000)
  checkPreviews(); assert.notEqual(names(), still)
  const chosen = films()[2], film = PAREDE_ZERO[chosen.props['data-plan-film']]
  assert.equal(chosen.props['aria-label'], 'Watch · ' + film.title)
  await page.fire(chosen, 'onClick')
  const dialog = page.find(e => e.type === 'dialog')[0], full = dialog?.all.find(e => e.type === 'video')
  assert.ok(dialog?.open && full.props.controls && full.props.src === film.src && !full.props.muted, 'watch opens the whole film')
  assert.equal(playing(), 0, 'the others wait')
  const open = names(); await page.pass(5000); assert.equal(names(), open)
  dialog.close(); await page.pass(50)
  assert.equal(page.find(e => e.type === 'dialog').length, 0); checkPreviews()
  // Reduced motion: nothing moves alone, and the person may still ask.
  await page.calm(true); assert.equal(playing(), 0, 'calm stops the films')
  await page.fire(pauses()[2], 'onClick'); await page.pass(50)
  assert.equal(playing(), 6, 'manual play starts only the requested Studio grid')
})

// 3. The ChatGPT line sits under the box, so it cannot send anybody further down.
const chatgpt = async o => {
  const load = loader({
    react: { ...React, useState: x => React.useState(x === false ? true : x) },
    '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => en => en, useInterfaceLanguage: () => 'en' },
    '@/lib/analytics': { trackEvent() {}, trackClosedEvent() {} },
  }, o)
  const html = renderToStaticMarkup(React.createElement(load(BOX).default, { signedIn: false, openingOwner: null, stage: { head: null, story: null, rail: null, active: { kind: 'film', id: 'x', title: '', src: '', poster: '' } }, opening: ({ controls }) => React.createElement('main', null, React.createElement('textarea'), controls) }))
  const [, line] = html.match(/data-home-idea-chatgpt="">(.*?)<\/p>/) ?? []
  assert.ok(html.indexOf('data-home-idea-chatgpt') > html.indexOf('<textarea'), 'the line comes after the box')
  assert.equal(line, 'Coming from ChatGPT? Paste your script.', 'the line names no place')
}

// 4. The last image stays until the next one has arrived.
const opening = o => live(OPENING, { signedIn: false, play() {} }, o, {}, async page => {
  const thumbs = () => page.find(e => e.type === 'button' && 'data-id' in e.props)
  const covers = () => page.find(e => /^hz-capa /.test(e.props.className)).map(e => ({ role: e.props.className.slice(8), img: e.all.find(k => k.type === 'img') }))
  const front = () => { const list = covers().filter(c => c.role === 'atual'); assert.equal(list.length, 1, 'one cover in front'); return list[0].img }
  const name = img => img.props.src.match(/home-zero\/(\w+)-/)[1]
  const arrive = async n => { const { img } = covers().find(c => name(c.img) === n); img.complete = true; img.naturalWidth = 1920; await page.fire(img, 'onLoad') }
  const scene = () => page.find(e => e.props.className === 'hz-abre')[0].props['data-id']
  const [first, second, third] = thumbs().map(t => t.props['data-id']) // CURIOSIDADE-NA-HOME-2712: the scenes of the home, whatever their order
  assert.equal(new Set([first, second, third]).size, 3); assert.equal(scene(), first)
  await arrive(first)
  await page.fire(thumbs()[1], 'onClick'); await page.pass(1500)
  assert.equal(scene(), second); assert.equal(name(front()), first, 'the first scene stays while the second loads')
  await page.fire(thumbs()[2], 'onClick'); await page.pass(1500)
  assert.equal(name(front()), first, 'and while the third loads')
  await arrive(third)
  assert.equal(name(front()), third, 'the next one enters with its image')
  assert.deepEqual(covers().filter(c => c.role === 'sai').map(c => name(c.img)), [first], 'over the one that leaves')
  // Back to the one that is leaving, whose image is already here.
  await page.fire(thumbs()[0], 'onClick'); assert.equal(name(front()), first, 'a ready image enters at once')
  await page.pass(1500); assert.ok(covers().every(c => c.role !== 'sai'))
  // Reduced motion follows the same rule, without the falling card.
  await page.calm(true); await page.fire(thumbs()[1], 'onClick'); assert.equal(name(front()), first, 'calm also waits')
  await arrive(second); assert.equal(name(front()), second); assert.equal(covers().length, 1)
})

// The browser fires animationend at seven seconds. Deliver even a late event after a pause.
const rotation = async o => {
  const cards = loader()('lib/home/homeZeroCenas').cenasDaHome()
  for (const mode of ['hover', 'touch', 'scroll', 'draft', 'own', 'cartoon']) {
    const saved = mode === 'draft' ? cards[1] : mode === 'cartoon' ? cards[5] : null
    const draft = saved?.frase ?? (mode === 'own' ? 'A paper kite' : '')
    await live(OPENING, { signedIn: false, play() {} }, o, { draft }, async page => {
      const box = page.find(e => e.props.className === 'hz-ideia')[0]
      const scene = () => page.find(e => e.props.className === 'hz-abre')[0].props['data-id']
      const rail = () => page.find(e => e.props.className === 'hz-fitas')[0]
      const end = () => page.fire(rail().all.find(e => e.type === 'i'), 'onAnimationEnd')
      assert.equal(page.find(e => e.type === 'textarea')[0].props.value, draft)
      if (saved) {
        const img = page.find(e => e.type === 'img' && e.props.src.endsWith('/' + saved.nome + '-d.webp'))[0]
        assert.ok(img, 'saved cover'); img.complete = true; img.naturalWidth = 1200; await page.fire(img, 'onLoad')
        assert.ok(page.find(e => e.props.className === 'hz-capa atual')[0].all.includes(img), 'saved image in front')
      }
      await page.pass(6900)
      if (mode === 'hover') await page.fire(box, 'onPointerEnter')
      if (mode === 'touch') page.touch()
      if (mode === 'scroll') await page.scroll(-30)
      await page.pass(200)
      if (mode === 'own') { assert.equal(scene(), cards[0].nome); assert.equal(rail().props['data-anda'], ''); return }
      assert.equal(rail().props['data-anda'], undefined, 'paused ' + mode)
      await end(); await page.fire(box, 'onPointerLeave')
      assert.equal(scene(), (saved ?? cards[0]).nome, 'late event ' + mode)
      if (mode === 'touch') {
        await page.fire(box.all.find(e => e.type === 'form'), 'onSubmit', { preventDefault() {} })
        assert.equal(JSON.parse(sessionStorage.getItem('kineo:home-film-idea')).text, cards[0].frase)
      }
      if (mode !== 'hover') { assert.equal(rail().props['data-anda'], undefined); return }
      for (const c of [cards[1], cards[2], cards[3], cards[0]]) {
        assert.equal(rail().props['data-anda'], ''); await page.pass(7000); await end(); assert.equal(scene(), c.nome)
      }
      assert.equal(rail().props['data-anda'], undefined, 'one lap'); await end(); assert.equal(scene(), cards[0].nome)
    })
  }
}

const ownScene = async overrides => {
  for (const owner of [null, 'signed']) {
    const props = { signedIn: !!owner, openingOwner: owner, play() {} }
    await live(OPENING, props, overrides, {}, async (page, load) => {
      const text = 'My paper kite stays in this tab.'
      const field = () => page.find(e => e.type === 'textarea')[0]
      const tab = k => page.find(e => e.type === 'button' && e.props['data-kind'] === k)[0]
      const thumb = id => page.find(e => e.type === 'button' && e.props['data-id'] === id)[0]
      const reload = () => { page.show(null); page.show(React.createElement(load(OPENING).default, props)) }
      await page.fire(tab('cartoon'), 'onClick')
      await page.fire(thumb('robo'), 'onClick')
      await page.fire(field(), 'onChange', {target:{value:text}})
      for (const [kind,id] of [['cartoon','robo'],['film','capitao'],['cartoon','menina']]) {
        await page.fire(tab(kind), 'onClick')
        await page.fire(thumb(id), 'onClick')
        reload()
        assert.equal(field().props.value,text)
        assert.ok(tab(kind).props['aria-pressed'] && thumb(id)?.props['aria-pressed'], 'own scene after reload')
        assert.equal(page.find(e=>e.props.className==='hz-fitas')[0].props['data-anda'],undefined)
      }
      let url
      window.location.origin = 'https://example.test'
      globalThis.location = window.location
      try {
        window.location.assign = dest => { url = dest }
        await page.fire(page.find(e=>e.type==='form')[0],'onSubmit',{preventDefault(){}})
        assert.match(url,/character=tilly/)
        assert.ok(!decodeURIComponent(url).includes('kite'))
        const id = new URL(url,window.location.origin).searchParams.get('draft')
        assert.equal(load('lib/kidsCartoon/cartoonReturnDraft').readCartoonReturn(id, owner)?.idea,text)
      } finally { delete globalThis.location }
    })
  }
}
const cases = { ownScene, rotation, wall, steps, plans, plansPhone: o => plans(o, 390), chatgpt, opening }
for (const run of Object.values(cases)) await run({})

const broken = [
  ['ownScene', STAGE, 'c.nome === savedScene', 'false', /own scene after reload/],
  ['rotation', STAGE, "pausaHome('caixa')", "pausaHome(null)", /paused hover/],
  ['rotation', STAGE, "addEventListener('touchstart'", "addEventListener('touchend'", /paused touch/],
  ['rotation', STAGE, "addEventListener('scroll'", "addEventListener('wheel'", /paused scroll/],
  ['rotation', STAGE, "vez === cenas.length - 1", "vez === cenas.length", /one lap/],
  ['rotation', STAGE, "setVez(doTipo(lista, salva.tipo).indexOf(salva))", "setVez(0)", /saved cover/],
  ['wall', WALL, 'if (!segue || (e.conta', 'if ((e.conta', /centre on arrival/],
  ['wall', WALL, "(f === 1 ? -1 : .72); acorda.current() }", "(f === 1 ? -1 : .72) }", /centre after the keyboard|pompeia/],
  ['wall', WALL, 'useEffect(() => { acorda.current() }, [acorda, movimento])', '', /motion back wakes the wall/],
  ['steps', STEPS, "el.style.removeProperty('opacity')", '', /three steps in sight/],
  ['steps', STEPS, "el.style.removeProperty('transform')", '', /nothing stays out of place/],
  ['plans', PLANS, 'data-lado={lado}>', 'data-lado={lado} aria-hidden="true">', /no button is hidden/],
  ['plans', PLANS, 'toca={montarTrechos && emMovimento(i)}', 'toca={montarTrechos && i % 3 === 0}', /every plan preview plays|resting tile/],
  ['plans', PLANS, 'toca={montarTrechos && emMovimento(i)}', 'toca={montarTrechos}', /resting tile/],
  ['plans', PLANS, 'parado={!anda}', '', /pause stops the films/],
  ['plans', PLANS, 'if (!anda || sobre) return', 'if (sobre) return', /pause stops the exchange/],
  ['plans', PLANS, 'onClick={() => assiste(id)}', '', /watch opens the whole film/],
  ['chatgpt', BOX, 'Paste your script.', 'Paste your script below.', /names no place/],
  ['opening', STAGE, "[[naFrente, 'atual']]", "[[cena, 'atual']]", /the first scene stays/],
  ['opening', STAGE, '!img?.complete || !img.naturalWidth', 'false', /the first scene stays/],
]
for (const [name, file, from, to, reason] of broken) {
  const source = read(file)
  assert.equal(source.split(from).length, 2, 'mutation lost its place: ' + from)
  await assert.rejects(() => cases[name]({ [file]: source.replace(from, () => to) }), reason, from)
}
console.log(`Home zero alive · wall, steps, plans, ChatGPT line, covers · ${broken.length} mutations detected.`)
