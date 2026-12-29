// Obra 36 · node scripts/test-salvar-em-fotos-2812.mjs
// Os dois consumidores reais, com relógio, DOM, gestos e rede em memória.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const video = read('lib/videoDownload.ts')
const menu = read('components/library/ShareMenu0912.tsx')
const bucket = read('lib/downloadNosso.ts')
const destinations = read('lib/library/shareDestinos0912.ts')
const compiled = new Map()
function load(src, globals, imports = {}) {
  if (!compiled.has(src)) compiled.set(src, ts.transpileModule(src, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
  } }).outputText)
  const out = {}
  const req = id => {
    assert.ok(id in imports, 'Import inesperado ' + id)
    return imports[id]
  }
  new Function('exports', 'require', ...Object.keys(globals), compiled.get(src))(out, req, ...Object.values(globals))
  return out
}

const A = 'https://offline.supabase.co/storage/v1/object/public/renders/user/a.mp4'
const B = A.replace('a.mp4', 'b.mp4')
const limit = 80 * 1024 * 1024
const flush = () => new Promise(resolve => setImmediate(resolve))
function pending() {
  let resolve, reject
  const promise = new Promise((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}
const response = (size = 10, type = 'video/mp4') => new Response(new Uint8Array(size), { headers: { 'Content-Length': String(size), 'Content-Type': type } })
function stream(size = 10) {
  let ctrl
  const body = new ReadableStream({ start(c) { ctrl = c } })
  return {
    res: new Response(body, { headers: size ? { 'Content-Length': String(size) } : {} }),
    add: n => ctrl.enqueue(typeof n === 'number' ? new Uint8Array(n) : n), finish: () => ctrl.close(), fail: () => ctrl.error(new Error('Load failed')),
  }
}

function world({ ua = 'iPhone', touch = 5, can = () => true, src = video, react = menu } = {}) {
  const events = [], delivered = [], fetches = [], replies = [], shares = [], links = [], tabs = []
  const timers = new Map(), visibility = new Set()
  let gesture = false, now = 0, id = 0
  const click = fn => {
    gesture = true
    try { return fn() } finally { gesture = false }
  }
  const timer = repeat => (fn, ms) => {
    timers.set(++id, { fn, at: now + ms, repeat: repeat ? ms : 0 })
    return id
  }
  function advance(ms) {
    const end = now + ms
    for (;;) {
      const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0]
      if (!next || next[1].at > end) break
      const [key, t] = next
      now = t.at
      if (t.repeat) t.at += t.repeat
      else timers.delete(key)
      t.fn()
    }
    now = end
  }
  function element(tag) {
    const listeners = {}
    return {
      tag, children: [], style: {}, dataset: {}, attrs: {}, textContent: '',
      setAttribute(k, v) { this.attrs[k] = String(v) },
      addEventListener(k, f) { listeners[k] = f },
      appendChild(child) { this.children.push(child); child.parent = this },
      remove() { if (this.parent) this.parent.children = this.parent.children.filter(c => c !== this) },
      click() {
        if (this.disabled) return
        if (tag === 'a') links.push({ url: this.href || this.attrs.href, gesture })
        return listeners.click?.()
      },
    }
  }
  const document = {
    documentElement: { lang: 'en' }, body: element('body'), visibilityState: 'visible', createElement: element,
    getElementById: id => document.body.children.find(node => node.id === id),
    addEventListener: (k, fn) => { if (k === 'visibilitychange') visibility.add(fn) },
    removeEventListener: (k, fn) => { if (k === 'visibilitychange') visibility.delete(fn) },
  }
  const window = {
    location: { pathname: '/library', origin: 'https://example.invalid' },
    matchMedia: () => ({ matches: touch > 0 }), open: url => tabs.push(url),
    addEventListener() {}, removeEventListener() {},
  }
  const navigator = {
    userAgent: ua, maxTouchPoints: touch, canShare: can,
    get userActivation() { return { isActive: gesture } },
    share(data) {
      const p = pending()
      shares.push({ ...p, data, gesture })
      return p.promise
    },
  }
  const g = {
    navigator, document, window, Date: { now: () => now },
    fetch: async (url, opts) => {
      if (url.startsWith('/api/publish-pack?')) return { ok: false }
      fetches.push({ url, signal: opts?.signal })
      return replies.shift() ?? response()
    },
    setTimeout: timer(false), setInterval: timer(true), clearTimeout: k => timers.delete(k), clearInterval: k => timers.delete(k),
    URL: class extends URL { static createObjectURL() { return 'blob:test' } static revokeObjectURL() {} },
  }
  const deps = {
    '@/lib/analytics': { trackEvent: (name, data) => events.push({ name, ...data }) },
    '@/lib/postVideoSignal': { anunciarVideoEntregue: d => delivered.push(d) },
    '@/lib/downloadNosso': load(bucket, g),
  }
  const api = load(src, g, deps)
  const panel = () => document.getElementById('kineo-manual-download')
  const button = text => panel()?.children.find(child => child.tag === 'button' && child.textContent === text)
  function tap(text) {
    const b = button(text)
    assert.ok(b, 'Botão ausente ' + text)
    click(() => b.click())
  }
  function open(url = A, extra = {}) {
    return click(() => api.downloadVideoFile({ url, filename: 'film.mp4', exportType: 'clean', surface: 'library', videoId: url.at(-5), ...extra }))
  }
  function hide(hidden) {
    document.visibilityState = hidden ? 'hidden' : 'visible'
    for (const fn of [...visibility]) fn()
  }

  // Renderiza o TSX com hooks mínimos, inclusive limpeza e troca das props.
  function library() {
    let cursor, tree, film, downloads = 0, closed = 0
    const slots = []
    const hooks = {
      useRef(value) { const i = cursor++; return slots[i] ??= { current: value } },
      useState(initial) {
        const i = cursor++
        if (!(i in slots)) slots[i] = initial
        return [slots[i], value => { slots[i] = value }]
      },
      useEffect(fn, deps) {
        const i = cursor++
        if (slots[i] && deps.every((x, j) => x === slots[i].deps[j])) return
        slots[i]?.cleanup?.()
        slots[i] = { deps, cleanup: fn() }
      },
    }
    const jsx = (type, props) => ({ type, ...props })
    const ShareMenu = load(react, g, {
      ...deps, react: hooks, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
      '@/lib/videoDownload': api, '@/lib/videoShare': {}, '@/lib/library/libraryCinema0912': {},
      '@/lib/library/shareDestinos0912': load(destinations, g),
      '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' },
      '@/lib/library/textosDoPost2712': { rotulosDoPost: () => [], lerTextoDoPost: () => null },
    }).default
    function render(url = A) {
      cursor = 0
      film = { id: url.at(-5), title: 'Film' }
      tree = ShareMenu({ film, videoSrc: url, published: false, onClose: () => closed++, onDownload: () => downloads++ })
    }
    function find(text, node = tree) {
      if (!node || typeof node !== 'object') return
      if (node.type === 'button' && [node.children].flat().includes(text)) return node
      for (const child of Array.isArray(node) ? node : [node.children]) {
        const result = child && find(text, child)
        if (result) return result
      }
    }
    function press(text) {
      const b = find(text)
      assert.ok(b && !b.disabled, 'Botão do menu indisponível ' + text)
      click(() => b.onClick())
    }
    return { render, find, press, downloads: () => downloads, closed: () => closed, unmount: () => slots.forEach(slot => slot?.cleanup?.()) }
  }

  return { api, document, window, advance, open, panel, button, tap, hide, visibility, replies, shares, links, fetches, tabs, delivered, library,
    events: name => events.filter(e => e.name === name), methods: () => events.filter(e => e.name === 'video_downloaded').map(e => e.method) }
}

const photos = 'Save to Photos', files = 'Save to Files', getting = 'Getting it ready… '
const fallback = 'It goes to Files › Downloads. For Photos: open it, tap Share, then Save Video. Nothing happened? Tap the button.'
function onlyFiles(w, attempts = 0) {
  assert.deepEqual(w.panel().children.filter(c => c.tag === 'button').map(c => c.textContent), [files, '×'])
  assert.ok(w.panel().children.some(c => c.textContent === fallback))
  assert.deepEqual(w.methods(), [])
  assert.equal(w.links.length, 0)
  assert.equal(w.shares.length, attempts)
}
async function fast(opts) {
  const w = world(opts)
  const result = w.open()
  assert.equal(w.fetches.length, 1, 'busca deve começar no clique')
  assert.ok(w.button(files) && !w.button(files).disabled)
  assert.equal(await w.open(), 'coalesced')
  await flush()
  assert.equal(w.shares.length + w.links.length, 0, 'nenhum envio automático')
  assert.equal(w.fetches.length, 1, 'toque duplo')
  assert.ok(!w.button(photos).disabled)
  w.tap(photos)
  w.tap(photos)
  assert.equal(w.shares.length, 1, 'uma folha no toque')
  const share = w.shares[0]
  assert.equal(share.gesture, true, 'sem gesto')
  assert.equal(share.data.files[0].name, 'film.mp4')
  assert.equal(share.data.files[0].type, 'video/mp4')
  assert.equal(share.data.files[0].size, 10)
  assert.deepEqual(w.methods(), [], 'entrega antecipada')
  share.resolve()
  await flush()
  assert.deepEqual(w.methods(), ['share_sheet'])
  assert.equal(w.delivered.length, 1)
  assert.ok(!w.panel())
  assert.equal(await result, 'blob')
  const again = w.open()
  await flush()
  assert.equal(w.fetches.length, 1, 'cache de página')
  w.tap('×')
  assert.equal(await again, 'share_cancelled')
  assert.equal(w.events('video_download_sheet_closed').length, 0)
}
async function slow(opts) {
  const w = world(opts), s = stream(100)
  w.replies.push(s.res)
  w.open()
  const status = () => w.panel().children.find(c => c.attrs['aria-live'] === 'polite').textContent
  for (const [chunk, value, step] of [[25, 25, 25], [15, 40, 25], [10, 50, 50], [25, 75, 75]]) {
    w.advance(40000)
    s.add(chunk)
    await flush()
    assert.ok(w.button(getting + value + '%')?.disabled, 'progresso ou prazo por avanço')
    assert.equal(status(), getting + step + '%')
    w.tap(getting + value + '%')
  }
  assert.equal(w.shares.length, 0)
  s.add(25)
  s.finish()
  await flush()
  assert.equal(status(), '100% · ' + photos)
  assert.ok(!w.button(photos).disabled)
  w.tap('×')
}
async function direct(opts) {
  const w = world(opts)
  w.replies.push(pending().promise)
  const result = w.open()
  w.tap(files)
  assert.equal(w.links[0]?.url, A + '?download=film.mp4')
  assert.equal(w.links[0].gesture, true)
  assert.equal(await result, 'fallback_opened')
  assert.equal(w.fetches[0].signal.aborted, true)
  assert.deepEqual(w.methods(), ['direct_link'])
  assert.equal(w.delivered.length, 1)
}
async function stalled(opts) {
  const w = world(opts)
  w.replies.push(pending().promise)
  w.open()
  w.advance(59999)
  assert.ok(w.button(getting + '0%'))
  w.advance(1)
  await flush()
  onlyFiles(w)
  assert.equal(w.fetches[0].signal.aborted, true)
  w.tap(files)
  assert.deepEqual(w.methods(), ['direct_link'])
}
async function oversize(opts) {
  const w = world(opts)
  w.replies.push(new Response(null, { headers: { 'Content-Length': String(limit + 1) } }))
  w.open()
  await flush()
  onlyFiles(w)
  assert.equal(w.fetches[0].signal.aborted, true)
  const s = stream(0)
  w.replies.push(s.res)
  w.open(B)
  const chunk = new Uint8Array(1024 * 1024)
  // O mesmo bloco de 1 MiB é lido várias vezes. Nenhum Blob grande é criado.
  const reader = s.res.body // Já está reservado pelo consumidor após a primeira espera.
  await flush()
  assert.ok(reader.locked)
  assert.ok(w.button(getting.trim())?.disabled)
  for (let n = 0; n < 80; n++) s.add(chunk)
  await flush()
  assert.ok(w.button(getting.trim()), '80 MiB ainda permitido')
  s.add(1)
  await flush()
  onlyFiles(w)
}
async function hidden(opts) {
  const w = world(opts), s = stream(), retry = stream()
  w.replies.push(s.res, retry.res)
  w.open()
  s.add(2)
  await flush()
  w.hide(true)
  s.fail()
  await flush()
  assert.equal(w.fetches.length, 1)
  w.hide(false)
  await flush()
  assert.equal(w.fetches.length, 2, 'retomada')
  w.hide(true)
  retry.fail()
  await flush()
  w.hide(false)
  assert.equal(w.fetches.length, 2)
  onlyFiles(w)
  assert.equal(w.visibility.size, 0)
  const h = world(opts)
  h.replies.push(pending().promise)
  h.open()
  h.hide(true)
  h.advance(65000)
  h.hide(false)
  await flush()
  assert.ok(h.button(photos))
  assert.equal(h.fetches.length, 2)
  const live = world(opts), good = stream()
  live.replies.push(good.res)
  live.open()
  live.hide(true)
  live.hide(false)
  good.add(10)
  good.finish()
  await flush()
  assert.ok(live.button(photos))
  assert.equal(live.fetches.length, 1)

  const resumed = world(opts), active = stream()
  resumed.replies.push(active.res)
  resumed.open()
  resumed.hide(true)
  resumed.hide(false)
  active.add(4)
  await flush()
  resumed.advance(60000)
  onlyFiles(resumed)
  assert.equal(resumed.fetches.length, 1)
}
async function cancel(opts) {
  const w = world(opts)
  const result = w.open()
  await flush()
  w.tap(photos)
  w.shares[0].reject(new DOMException('cancel', 'AbortError'))
  await flush()
  assert.equal(w.events('video_download_sheet_closed').length, 1, 'fechamento da folha')
  assert.deepEqual(w.methods(), [])
  assert.equal(w.delivered.length, 0)
  assert.equal(await result, 'share_cancelled')
  w.open()
  await flush()
  w.tap(photos)
  w.shares[1].reject(new DOMException('denied', 'NotAllowedError'))
  await flush()
  onlyFiles(w, 2)
  assert.equal(w.events('video_download_sheet_closed').length, 1)
}
async function successive(opts) {
  const w = world(opts), late = pending()
  w.replies.push(late.promise, response(19))
  const first = w.open()
  w.open(B)
  await flush()
  assert.ok(w.fetches[0].signal.aborted)
  assert.equal(await first, 'share_cancelled')
  late.resolve(response(2))
  await flush()
  w.tap(photos)
  assert.equal(w.shares[0].data.files[0].size, 19)
  w.shares[0].resolve()
  await flush()
  assert.equal(w.events('video_downloaded')[0].video_id, 'b')
  assert.equal(w.visibility.size, 0)
  w.open()
  w.window.location.pathname = '/other'
  w.advance(1000)
  assert.ok(!w.panel())
}
async function staleSheet() {
  for (const ok of [false, true]) {
    const w = world()
    let blobs = 0
    const a = w.open(A, { onBlobReady: () => { blobs++ } })
    await flush()
    w.tap(photos)
    w.open(B)
    if (ok) w.shares[0].resolve()
    else w.shares[0].reject(new Error('Failed'))
    await flush()
    assert.equal(await Promise.race([a, flush()]), 'share_cancelled')
    assert.ok(w.button(photos))
    assert.equal(blobs, 0)
    assert.deepEqual(w.methods(), ok ? ['share_sheet'] : [])
    w.tap(files)
    assert.equal(w.links[0].url, B + '?download=film.mp4')
  }
  const h = world()
  h.replies.push(pending().promise)
  const result = h.open()
  h.panel().remove()
  h.advance(1000)
  await flush()
  assert.equal(await Promise.race([result, flush()]), 'share_cancelled')
  assert.equal(h.visibility.size, 0)
}
async function failures() {
  for (const res of [new Response(null, { status: 404 }), response(2, 'image/png'), response(0), new Response('short', { headers: { 'Content-Type': 'video/mp4', 'Content-Length': '45' } })]) {
    const w = world()
    w.replies.push(res)
    w.open()
    await flush()
    onlyFiles(w)
  }
  const w = world(), failed = pending()
  w.replies.push(failed.promise)
  w.open()
  failed.reject(new Error('Load failed'))
  await flush()
  onlyFiles(w)
  const rejectsFile = world({ can: d => d.files[0].size < 2 })
  rejectsFile.open()
  await flush()
  onlyFiles(rejectsFile)
  for (const can of [() => false, null, () => { throw new Error('unsupported') }]) {
    const h = world({ can })
    assert.equal(await h.open(), 'fallback_opened')
    assert.deepEqual(h.methods(), ['direct_link'])
    assert.equal(h.fetches.length + h.shares.length, 0)
    assert.ok(h.panel().children.some(c => c.textContent === fallback))
  }
  for (const url of [A.replace('.mp4', '.png'), A.replace('/renders/', '/external/'), A.replace('supabase.co', 'supabase.co.example')]) {
    const h = world()
    assert.equal(h.api.podeSalvarEmFotos(url, 'film.mp4'), false)
  }
}
async function otherDevices(opts) {
  for (const [ua, touch, method] of [['Android Mobile', 5, 'direct_link'], ['Macintosh', 0, 'blob'], ['Windows', 0, 'blob']]) {
    const w = world({ ...opts, ua, touch })
    const result = w.open()
    await flush()
    assert.equal(w.links.length, 1, 'download preservado')
    assert.equal(await result, touch ? 'fallback_opened' : 'blob')
    assert.deepEqual(w.methods(), [method])
    assert.equal(w.shares.length, 0)
    assert.equal(w.fetches.length, touch ? 0 : 1)
    if (touch) {
      assert.ok(w.links[0].gesture)
      assert.ok(w.panel().children.some(c => c.textContent === 'Check your notifications or the Downloads folder. Nothing happened? Tap the button.'))
    } else assert.ok(!w.panel())
    const lib = w.library()
    lib.render()
    await flush()
    lib.render()
    assert.ok(!lib.find(photos) && !lib.find(files))
    assert.equal(!!lib.find('Send video to TikTok, Instagram, WhatsApp…'), !!touch)
    lib.press('TikTok')
    assert.equal(lib.downloads(), 1)
    assert.deepEqual(w.tabs, ['https://www.tiktok.com/tiktokstudio/upload'])
  }
}

async function social(opts) {
  for (const name of ['TikTok', 'Instagram Reels', 'YouTube Shorts', photos]) {
    const w = world(opts), s = stream(), lib = w.library()
    w.replies.push(s.res)
    lib.render()
    s.add(4)
    await flush()
    lib.render()
    assert.ok(lib.find(getting + '40%')?.disabled)
    assert.ok(lib.find('TikTok').disabled)
    s.add(6)
    s.finish()
    await flush()
    lib.render()
    lib.press(name)
    assert.equal(w.tabs.length + lib.downloads(), 0, 'sem página de envio no iOS')
    assert.equal(w.shares.length, 1)
    assert.ok(w.shares[0].gesture && w.shares[0].data.files[0].size === 10)
    assert.deepEqual(w.methods(), [])
    w.shares[0].resolve()
    await flush()
    assert.deepEqual(w.methods(), ['share_sheet'])
    assert.equal(lib.closed(), 1)
    lib.unmount()
    w.open()
    await flush()
    assert.equal(w.fetches.length, 1, 'menu e download compartilham o arquivo')
    assert.ok(w.button(photos))
    w.tap('×')
  }
  const w = world({ ...opts, can: () => false }), lib = w.library()
  lib.render()
  lib.render()
  assert.ok(!lib.find('TikTok'))
  lib.press(files)
  assert.deepEqual(w.methods(), ['direct_link'])
  assert.equal(w.fetches.length, 0)
}

async function changeFilm() {
  const w = world(), lib = w.library()
  lib.render()
  await flush()
  lib.render()
  assert.ok(lib.find(photos))
  lib.render(B)
  assert.ok(!lib.find(photos) && lib.find('TikTok').disabled)
  await flush()
  lib.render(B)
  lib.press('TikTok')
  assert.equal(w.shares[0].data.files[0].name, 'kineo-film-b.mp4')
  w.shares[0].reject(new DOMException('cancel', 'AbortError'))
  await flush()
  assert.equal(w.events('video_download_sheet_closed')[0].video_id, 'b')
  assert.deepEqual(w.methods(), [])
  lib.press(files)
  assert.equal(w.links[0].url, B + '?download=kineo-film-b.mp4')
  assert.deepEqual(w.methods(), ['direct_link'])
}

const tests = { fast, ipad: () => fast({ ua: 'Macintosh' }), slow, direct, stalled, oversize, hidden, cancel, successive, staleSheet, failures, otherDevices, social, changeFilm }
for (const [name, test] of Object.entries(tests)) {
  await test()
  console.log('OK', name)
}

// Contraprovas em memória. Cada alteração precisa falhar pela razão prevista.
const mutations = [
  [fast, 'src', 'const resultado = await abrirFolha(file)', 'await Promise.resolve(); const resultado = await abrirFolha(file)', /uma folha no toque/],
  [fast, 'src', 'if (iniciar) buscarVideoFotos', 'if (true) buscarVideoFotos', /cache de página/],
  [slow, 'src', 'partes.push(value)\n          avancou()', 'partes.push(value)', /prazo por avanço/],
  [hidden, 'src', 'rede && ocultou && !retomou', 'false', /retomada/],
  [cancel, 'src', "fire('video_download_sheet_closed', comum)", "fire('video_downloaded', comum)", /fechamento da folha/],
  [social, 'react', 'void sendIOS()\n      return', 'window.open(dest.uploadUrl)\n      return', /sem página de envio/],
]
for (const [test, key, from, to, reason] of mutations) {
  const src = key === 'src' ? video : menu
  assert.equal(src.split(from).length, 2, 'âncora única ' + from)
  await assert.rejects(() => test({ [key]: src.replace(from, to) }), reason)
}
console.log('PASS · ' + Object.keys(tests).length + ' cenários · ' + mutations.length + ' contraprovas')
