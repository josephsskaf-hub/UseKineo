// KINEO-HOME-GIRA-3011 — guardião da home que gira (dono 30/11: "girasse 4 vídeos… nesses 2 cards").
// Executa o componente real com um relógio, vídeos e um IntersectionObserver falsos (sem DOM, sem rede) e confere:
// 4 por cartão, troca a cada ~4 s ou no fim do vídeo, só quando o próximo pode tocar, a ideia acompanha o vídeo da vez,
// no máximo 2 <video> por cartão em qualquer instante, nada de vídeo no HTML do servidor, movimento reduzido sem vídeo,
// o ponto escolhido para o giro, o botão "Make a film/cartoon" sem seta e a linha do grátis (só Film, só visitante,
// com a cláusula de país, sem ler país, referrer ou navegador). Cada mutante tem de deixar ao menos uma verificação vermelha.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const RealReact = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')

const COMP = 'components/home/HomeTwoFormatShowcase.tsx'
const FREE_LINE = 'lib/home/showcaseFreeLine.ts'
const DATA = 'lib/home/twoDoorsShowcase.ts'
const CSS = 'components/home/home-two-format-showcase.css'
const read = p => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// ── React mínimo para executar efeitos fora do navegador ──────────────────────────────────────────────────────────
function harness() {
  let slots = []; let at = 0; let queue = []; let dirty = false
  const hooks = {
    useState(init) {
      const i = at++
      if (!(i in slots)) slots[i] = typeof init === 'function' ? init() : init
      return [slots[i], v => { const nv = typeof v === 'function' ? v(slots[i]) : v; if (!Object.is(nv, slots[i])) { slots[i] = nv; dirty = true } }]
    },
    useRef(init) { const i = at++; if (!(i in slots)) slots[i] = { current: init }; return slots[i] },
    useEffect(fn, deps) {
      const i = at++; const prev = slots[i]
      if (prev && deps && deps.length === prev.deps.length && deps.every((d, k) => Object.is(d, prev.deps[k]))) return
      queue.push(() => { prev?.cleanup?.(); const c = fn(); slots[i] = { deps, cleanup: typeof c === 'function' ? c : null } })
    },
  }
  const React = { ...RealReact, ...hooks }
  return {
    React,
    run(render) {
      let tree; let guard = 0
      do {
        if (++guard > 50) throw new Error('render sem fim')
        dirty = false; at = 0; queue = []
        tree = render()
        const q = queue; queue = []; q.forEach(f => f())
      } while (dirty)
      return tree
    },
    unmount() { for (const s of slots) s?.cleanup?.() },
  }
}

function stubs(React) {
  return {
    react: React,
    'next/link': { __esModule: true, default: ({ prefetch, ...props }) => RealReact.createElement('a', props) },
    // O giro em duas portas é o modo clássico. A home atual tem test-home-historias-1212.
    '@/lib/siteNovoContext': { useSiteNovoActive: () => false },
    '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => en => en, useInterfaceLanguage: () => 'en' },
    '@/lib/analytics': { trackEvent: () => { throw new Error('SSR unexpectedly logged a click') } },
  }
}

function walk(node, out = []) {
  if (Array.isArray(node)) { node.forEach(n => walk(n, out)); return out }
  if (!node || typeof node !== 'object' || !node.$$typeof) return out
  out.push(node)
  walk(node.props?.children, out)
  return out
}

// Um cartão rodando num mundo falso. Devolve controles e o que ele mostra.
function door(makeLoad, kind, { reduced = false } = {}) {
  const h = harness()
  const load = makeLoad(h.React)
  const timers = []; let now = 0; let observer = null
  globalThis.window = {
    matchMedia: () => ({ matches: reduced, addEventListener() {}, removeEventListener() {} }),
    setTimeout: (fn, ms) => { const t = { at: now + ms, fn, live: true }; timers.push(t); return t },
    clearTimeout: t => { if (t) t.live = false },
  }
  globalThis.document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }
  globalThis.IntersectionObserver = class { constructor(cb) { observer = cb } observe() {} disconnect() {} }
  const mod = load(COMP)
  const { SHOWCASE_ROTATION } = load(DATA)
  const items = SHOWCASE_ROTATION[kind]
  const fakes = new Map(); let shown = []; let tree; let maxVideos = 0
  const rendered = []
  const render = () => h.run(() => {
    const t = mod.RotatingDoor({ kind, items, children: item => { rendered.push(item.id); return RealReact.createElement('i', { 'data-copy': item.id, 'data-idea': item.idea ?? item.example ?? '' }) } })
    if (t.ref && typeof t.ref === 'object') t.ref.current = t.ref.current ?? { fake: true }
    const vids = walk(t).filter(e => e.type === 'video')
    for (const v of vids) {
      const id = v.props['data-door-video']
      if (!fakes.has(id)) fakes.set(id, { id, muted: false, currentTime: 0, paused: true, play() { this.paused = false; return Promise.resolve() }, pause() { this.paused = true } })
      v.ref?.(fakes.get(id))
    }
    for (const [id] of fakes) if (!vids.some(v => v.props['data-door-video'] === id)) fakes.delete(id)
    maxVideos = Math.max(maxVideos, vids.length)
    tree = t; shown = vids
    return t
  })
  render()
  const api = {
    items,
    get videos() { return shown.map(v => ({ id: v.props['data-door-video'], on: /is-on/.test(v.props.className), loop: v.props.loop, src: v.props.src })) },
    get current() { return tree.props['data-door-current'] },
    get copy() { return walk(tree).find(e => e.props?.['data-copy'])?.props['data-copy'] },
    get maxVideos() { return maxVideos },
    get dots() { return walk(tree).filter(e => e.props?.className === 'hfc-dot') },
    see(v = true) { observer?.([{ isIntersecting: v }]); render() },
    ready(id) { const v = shown.find(x => x.props['data-door-video'] === id); if (v) { v.props.onCanPlay(); render() } },
    readyAll() { for (const v of [...shown]) api.ready(v.props['data-door-video']) },
    ended(id) { const v = shown.find(x => x.props['data-door-video'] === id); v?.props.onEnded(); render() },
    tick(ms) {
      const end = now + ms
      for (;;) {
        const due = timers.filter(t => t.live && t.at <= end).sort((a, b) => a.at - b.at)[0]
        if (!due) break
        now = due.at; due.live = false; due.fn(); render()
      }
      now = end
    },
    choose(i) { api.dots[i].props.onClick(); render() },
    done() { h.unmount() },
  }
  return api
}

function verify(overrides = {}) {
  const fails = []
  const check = (name, fn) => { try { fn() } catch (e) { fails.push(name + ': ' + (e?.message ?? e)) } }
  const fresh = () => loader(stubs(harness().React), overrides) // módulo novo a cada cartão (estado do harness por cartão)
  const loadWith = React => loader(stubs(React), overrides)
  const src = { comp: overrides[COMP] ?? read(COMP), data: overrides[DATA] ?? read(DATA), css: read(CSS) }

  check('dados: 4 por cartão, só vídeos que já estão na vitrine aprovada, arquivos no nosso public/', () => {
    const { SHOWCASE_ROTATION, SHOWCASE_ROTATION_FASE1, SHOWCASE_FILMS, SHOWCASE_CARTOONS, showcaseEditorHref } = fresh()(DATA)
    assert.deepEqual(SHOWCASE_ROTATION.film.map(i => i.id), ['volcano', 'lamen', 'leopardo', 'pescador']) // Seleção da home aprovada em 12/12
    assert.deepEqual(SHOWCASE_ROTATION.cartoon.map(i => i.id), ['pumpkin', 'dragaozinho', 'raposa-lanterna', 'wolf'])
    // dono: vídeo novo na vitrine pede o sim dele; até lá o giro só usa o que já está nas prateleiras, com o mesmo arquivo e a mesma capa
    for (const [kind, shelf] of [['film', SHOWCASE_FILMS], ['cartoon', SHOWCASE_CARTOONS]]) for (const item of SHOWCASE_ROTATION[kind]) {
      const same = shelf.find(x => x.id === item.id)
      assert.ok(same && same.src === item.src && same.poster === item.poster, 'vídeo fora da vitrine aprovada: ' + item.id)
    }
    assert.deepEqual(SHOWCASE_ROTATION_FASE1.film.map(i => i.id), ['mary', 'volcano', 'lighthouse', 'robots'])
    assert.deepEqual(SHOWCASE_ROTATION_FASE1.cartoon.map(i => i.id), ['knight-kitten', 'pumpkin', 'baby-puppy', 'raposa-lanterna'])
    for (const kind of ['film', 'cartoon']) for (const item of [...SHOWCASE_ROTATION[kind], ...SHOWCASE_ROTATION_FASE1[kind]]) {
      assert.equal(item.kind, kind)
      assert.ok(item.src.startsWith('/previews/') && fs.existsSync('public' + item.src), item.src)
      assert.ok(item.poster.startsWith('/posters/') || item.poster.startsWith('/previews/'), item.poster)
      assert.ok(fs.existsSync('public' + item.poster), item.poster)
      assert.doesNotMatch(item.src, /fal\.media|^https?:/)
      if (kind === 'film') {
        assert.ok(item.idea && item.idea.length > 20, 'filme sem ideia: ' + item.id)
        const url = new URL(showcaseEditorHref('film', false, item), 'http://fixture.invalid')
        assert.equal(url.searchParams.get('ideia'), item.idea)
      }
    }
    // os 9:16 com a marca usekineo.com/free gravada (-v) ficam fora
    assert.ok(SHOWCASE_ROTATION.film.every(i => !/-v\.mp4$/.test(i.src)))
  })

  check('linha do grátis: derivada, com a cláusula de país, sem ler país/referrer/navegador', () => {
    const load = fresh()
    const { SHOWCASE_FREE_FILM_LINE } = load(DATA)
    const { TRIAL_FREE_FILM_SECONDS } = load('lib/freeTierOffer')
    const { FREE_FILM_POLICY, FREE_FILM_COUNTRY_CLAUSE } = load('lib/freeFilmPolicy')
    assert.equal(FREE_FILM_POLICY, 'pais_rico')
    assert.equal(SHOWCASE_FREE_FILM_LINE, `1st ${TRIAL_FREE_FILM_SECONDS} s film free${FREE_FILM_COUNTRY_CLAUSE} · No credit card`)
    assert.match(SHOWCASE_FREE_FILM_LINE, / in supported countries · No credit card$/)
    const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
    for (const s of [src.comp, src.data, overrides[FREE_LINE] ?? read(FREE_LINE)]) assert.doesNotMatch(code(s), /referrer|userAgent|user-agent|x-vercel-ip-country|headers\(\)|navigator\.language|\bcountry\b\s*[=:]/i)
    assert.doesNotMatch(SHOWCASE_FREE_FILM_LINE, /~?\d+\s*min/)
  })

  check('HTML do servidor: sem vídeo, botão do cartão, linha só no Film e só deslogado, botões das prateleiras', () => {
    for (const signedIn of [false, true]) {
      const { default: Showcase } = loadWith(RealReact)(COMP)
      const html = renderToStaticMarkup(RealReact.createElement(Showcase, { signedIn }))
      assert.doesNotMatch(html, /<video|autoPlay/)
      assert.match(html, /data-showcase-door="film" data-door-current="volcano"[^]*?data-showcase-editor="film"[^>]*>Use this idea<\/a>/)
      assert.match(html, /data-showcase-door="cartoon" data-door-current="pumpkin"[^]*?data-showcase-editor="cartoon"[^>]*>Make a cartoon<\/a>/)
      assert.equal((html.match(/class="hfc-dot"/g) ?? []).length, 8)
      const free = html.match(/data-showcase-free-line/g) ?? []
      assert.equal(free.length, signedIn ? 0 : 1, 'linha do grátis com signedIn=' + signedIn)
      if (!signedIn) {
        const film = html.slice(html.indexOf('data-showcase-door="film"'), html.indexOf('data-showcase-door="cartoon"'))
        assert.match(film, /data-showcase-free-line[^>]*>1st 15 s film free in supported countries · No credit card</)
      }
      assert.doesNotMatch(html, />Open editor</)
      assert.match(html, /class="hfc-action hfc-open-shelf"[^>]*data-showcase-editor="film"[^>]*>Make a film<\/a>/)
      assert.match(html, /class="hfc-action hfc-open-shelf"[^>]*data-showcase-editor="cartoon"[^>]*>Make a cartoon<\/a>/)
    }
  })

  check('CSS: botão da prateleira sem seta e visível no celular, abaixo do título', () => {
    assert.doesNotMatch(src.css, /hfc-open-shelf::after/)
    assert.doesNotMatch(src.css, /\.hfc-open-shelf\s*\{\s*display:\s*none/)
    const mobile = src.css.slice(src.css.indexOf('@media (max-width: 680px)'))
    assert.match(mobile, /\.hfc-shelf-heading \{ flex-direction: column; align-items: flex-start;/)
    assert.match(src.css, /\.hfc-door-video \{[^}]*opacity: 0; transition: opacity \.45s/)
  })

  for (const kind of ['film', 'cartoon']) check(`giro (${kind}): troca, ideia acompanha, nunca mais de 2 vídeos`, () => {
    const d = door(loadWith, kind)
    assert.equal(d.videos.length, 0, 'vídeo antes de aparecer na tela')
    d.see(true)
    assert.deepEqual(d.videos.map(v => v.id), [d.items[0].id, d.items[1].id], 'atual + próximo')
    assert.equal(d.videos[0].on, false, 'acende só quando pode tocar')
    d.readyAll()
    assert.ok(d.videos.find(v => v.id === d.items[0].id).on)
    assert.ok(!d.videos.find(v => v.id === d.items[1].id).on, 'o próximo fica invisível')
    const seq = [d.current]
    for (let n = 0; n < 12; n++) {
      d.tick(4100)
      d.readyAll()
      d.tick(500)
      d.readyAll()
      seq.push(d.current)
      assert.equal(d.copy, d.current, 'o texto e o botão seguem o vídeo da vez')
      assert.ok(d.videos.length <= 2)
    }
    assert.deepEqual(seq.slice(0, 5), [0, 1, 2, 3, 0].map(i => d.items[i].id))
    assert.equal(d.maxVideos, 2, 'nunca 3 <video> no mesmo cartão')
    d.done()
  })

  check('giro: troca cedo no fim do vídeo; não troca sem o próximo pronto, fora da tela ou com a aba escondida', () => {
    const d = door(loadWith, 'cartoon')
    d.see(true); d.ready(d.items[0].id)
    d.tick(5000)
    assert.equal(d.current, d.items[0].id, 'trocou sem o próximo poder tocar')
    d.ready(d.items[1].id)
    assert.equal(d.current, d.items[1].id, 'pronto o próximo, troca')
    d.tick(500); d.readyAll()
    d.ended(d.items[1].id)
    assert.equal(d.current, d.items[2].id, 'fim do vídeo antes de 4 s troca na hora')
    d.tick(500); d.readyAll()
    d.see(false)
    d.tick(6000) // menos que uma volta inteira (4 trocas de ~4,5 s voltariam ao mesmo vídeo)
    assert.equal(d.current, d.items[2].id, 'fora da tela não gira')
    d.see(true); d.tick(6000)
    assert.equal(d.current, d.items[3].id, 'de volta à tela, volta a girar')
    d.done()
  })

  check('movimento reduzido: só capas, sem vídeo e sem giro; os pontos ainda escolhem', () => {
    const d = door(loadWith, 'film', { reduced: true })
    d.see(true); d.tick(30000)
    assert.equal(d.videos.length, 0)
    assert.equal(d.current, d.items[0].id)
    d.choose(2)
    assert.equal(d.current, d.items[2].id)
    assert.equal(d.copy, d.items[2].id)
    assert.equal(d.videos.length, 0)
    d.done()
  })

  check('ponto escolhido para o giro daquele cartão (controle de pausa)', () => {
    const d = door(loadWith, 'film')
    d.see(true); d.readyAll()
    d.choose(3)
    assert.equal(d.current, d.items[3].id)
    assert.deepEqual(d.videos.map(v => v.id), [d.items[3].id], 'parado: só o vídeo escolhido')
    d.readyAll()
    assert.equal(d.videos[0].loop, true)
    d.tick(30000)
    assert.equal(d.current, d.items[3].id)
    d.done()
  })

  return fails
}

const fails = verify()
if (fails.length) { console.error(fails.join('\n')); process.exit(1) }

const troca = (file, before, after) => {
  const original = read(file)
  assert.ok(original.includes(before), 'mutante sem alvo: ' + before.slice(0, 60))
  return { [file]: original.replace(before, () => after) }
}
const MUTANTS = {
  'três vídeos na troca': troca(COMP, '[outgoing, index] : held', '[outgoing, index, next] : held'),
  'pré-carrega todos': troca(COMP, ': [index, next]).sort', ': items.map((_, i) => i)).sort'),
  'ignora movimento reduzido': troca(COMP, 'setMotion(!query.matches && !saveData)', 'setMotion(!saveData)'),
  'troca sem o próximo pronto': troca(COMP, "|| !ready[items[next].id]) return", ') return'),
  'gira fora da tela': troca(COMP, 'const playing = motion && seen && visible', 'const playing = motion && seen'),
  'ideia presa no primeiro': troca(COMP, '{children(item)}', '{children(items[0])}'),
  'ponto não para o giro': troca(COMP, 'setHeld(true)\n', '\n'),
  'fim do vídeo ignorado': troca(COMP, "onEnded={() => { if (i === index) setDue(true) }}", "onEnded={() => {}}"),
  'linha sem a cláusula do país': troca(FREE_LINE, 'film free${FREE_FILM_COUNTRY_CLAUSE} ·', 'film free ·'),
  'linha para logado': troca(COMP, "kind === 'film' && !signedIn && SHOWCASE_FREE_FILM_LINE", "kind === 'film' && SHOWCASE_FREE_FILM_LINE"),
  'linha no desenho': troca(COMP, "kind === 'film' && !signedIn && SHOWCASE_FREE_FILM_LINE", "!signedIn && SHOWCASE_FREE_FILM_LINE"),
  'volta o Open editor': troca(COMP, "editorLink(kind, 'hfc-action hfc-open-shelf', CREATE_LABEL[kind], position)", "editorLink(kind, 'hfc-action hfc-open-shelf', 'Open editor', position)"),
  'vídeo com marca na lista': troca(DATA, "fromShelf(SHOWCASE_FILMS, 'volcano', '50% 50%'),", "{ ...fromShelf(SHOWCASE_FILMS, 'volcano', '50% 50%'), src: '/previews/curation-sep16/6b9b363c-3185-4db7-a877-46b77e334f06-v.mp4' },"),
  'vídeo novo sem o sim do dono': troca(DATA, "fromShelf(SHOWCASE_CARTOONS, 'wolf', '50% 50%'),", "SHOWCASE_ROTATION_FASE1.cartoon[0],"),
}
let killed = 0
for (const [name, ov] of Object.entries(MUTANTS)) {
  const f = verify(ov)
  if (f.length === 0) { console.error('MUTANTE VIVO: ' + name); process.exitCode = 1 } else killed++
}
if (process.exitCode) process.exit(1)
console.log(`Home que gira: 9 grupos verdes, ${killed}/${Object.keys(MUTANTS).length} mutantes mortos.`)
