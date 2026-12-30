// Offline. Only the native selection checks need Playwright and Edge.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const read = file => readFileSync(file, 'utf8')
const script = createOfflineLoader()('lib/create/selectIdea.ts').SELECT_IDEA
const marker = 'data-idea-sample'
const panel = 'VideoQualityFailurePanel'
assert.match(read('app/layout.tsx'), /<script dangerouslySetInnerHTML=\{\{ __html: SELECT_IDEA \}\}/)
assert.ok(read('components/fluxoA/FilmeEmAndamento.tsx').includes("import { VideoQualityFailurePanel } from './DepoisDoToque'"))
assert.ok(read('components/fluxoA/DepoisDoToque.tsx').includes("dynamic(() => import('@/components/VideoQualityFailurePanel'), 'VideoQualityFailurePanel'"))
assert.ok(read('app/api/events/route.ts').split("name === 'piece_load_failed'")[1].split(']')[0].includes(panel))

function check(source) {
  let click
  runInNewContext(source, { window: { addEventListener(name, fn, capture) {
    assert.equal(name, 'click')
    assert.equal(capture, true)
    click = fn
  } } })
  function field(overrides) {
    return { tagName: 'TEXTAREA', closest: s => s === '[data-idea-sample]', value: 'Idea', defaultValue: 'Idea',
      addEventListener(type, fn) { this[type] = fn },
      setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b },
      selectionStart: 1, selectionEnd: 1, select() { this.selectionStart = 0; this.selectionEnd = this.value.length }, ...overrides }
  }
  function tap(target, start, end) {
    click({ target })
    assert.deepEqual([target.selectionStart, target.selectionEnd], [start, end])
  }
  const f = field()
  tap(f, 0, 4)
  f.pointerdown({ pointerType: 'touch' })
  assert.equal(f.selectionStart, f.selectionEnd)
  f.selectionStart = f.selectionEnd = 2
  tap(f, 2, 2)
  f.value = f.defaultValue = 'Another'
  tap(f, 0, 7)
  tap(field({ selectionEnd: 3 }), 1, 3)
  tap(field({ closest: () => null }), 1, 1)
  tap(field({ tagName: 'INPUT' }), 1, 1)
  tap(field({ value: 'Edited' }), 1, 1)
  tap(field({ form: { earlyIdea: { typed: true, text: 'Idea' } } }), 1, 1)
  tap(field({ form: { earlyIdea: { typed: false, text: 'Old' } } }), 1, 1)
  tap(field({ value: 'Niche', form: { earlyIdea: { typed: false, text: 'Niche' } } }), 0, 5)
}
check(script)
const defects = [
  ["'click'", "'submit'"], ['},true)', '},false)'], ["f.tagName!=='TEXTAREA'", 'false'],
  ["!f.closest('[data-idea-sample]')", 'false'], ['f.value!==f.defaultValue', 'false'],
  ['early.typed||', ''], ['early.text!==f.value', 'false'], ['early?', 'false?'],
  ['||selected.get(f)===f.value', '||false'], ['||selected.get(f)===f.value', '||selected.has(f)'],
  ['f.selectionStart!==f.selectionEnd', 'false'], ['f.select()', 'void 0'],
  ['f.setSelectionRange(0,0)', 'void 0'],
]
for (const [from, to] of defects) {
  assert.equal(script.split(from).length, 2, from)
  assert.throws(() => check(script.replace(from, to)), assert.AssertionError, from)
}
console.log('PASS selection logic and', defects.length, 'rejected mutants')

// Use the field and sample marker rendered by each editor, including changes after mount.
const fixtures = []
const field = (p, tag) => tag === 'textarea' && (p.id === 'cx-ideia' || p.id === 'starter-input')
function capture(t, label, sample) {
  const { props } = t.um(field, label)
  const parent = t.achar(p => p['data-starter'] === '')[0]?.props
  assert.equal((parent ?? props)[marker], sample ? '' : undefined, label)
  assert.ok(props.value, label)
  const input = React.createElement('textarea', { ...props, children: undefined })
  const html = renderToStaticMarkup(parent ? React.createElement('div', { [marker]: parent[marker] }, input) : input)
  fixtures.push({ label, sample, html })
  return props.value
}

async function film(query, seconds, source) {
  const t = abrir({ comoNoNavegador: true, soQuandoMuda: true })
  const entry = t.m('lib/create/publicEditor').filmEntry(query, false, true)
  if (query.example) {
    const page = read('app/create/[tab]/page.tsx')
    const seed = page.slice(page.indexOf('const initialText = watchExampleText'), page.indexOf('entry.text = initialText') + 'entry.text = initialText'.length)
    runInNewContext(seed, { entry, searchParams: query, watchExampleText: t.m('lib/home/watchEntry').watchExampleText })
  }
  const initialVoiceMode = t.m('lib/cinematic/filmVoice2511').voiceModeFields(query.voice_mode).voice_mode
  window.location.search = new URLSearchParams(query).size ? '?' + new URLSearchParams(query) : ''
  const dono = 'conta-de-teste'
  if (source === 'refusal') {
    const rascunho = { text: words, engine: 'seedance', duration: 15, aspect: '9:16', language: 'en', verbatim: true, dialogue: null }
    assert.ok(t.m('lib/create/paradaNoEditor2812').guardarParada({
      dono, motivo: 'analyze_prompt_too_long', idioma: 'en', assinante: true, aviso: 'Edit', rascunho,
    }, '/create/film'))
  }
  if (source === 'draft') t.m('lib/create/ideiaDaAba2512').guardarIdeiaDaAba(dono, { tela: 'film', texto: words })
  if (source === 'episode') {
    const fetchBase = globalThis.fetch
    const proximo = { texto: words, filme: { id: crypto.randomUUID(), titulo: 'Two', video: '/film.mp4' }, serie: 'Two', numero: 2, ajustes: { seconds: 35 } }
    globalThis.fetch = async url => url === '/api/create/next-episode' ? { ok: true, json: async () => ({ dono, proximo }) } : fetchBase(url)
  }
  await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default, {
    entry, initialVoiceMode, proximoNaCaixa: source === 'episode', caixaNova: true, fluxoA: true, showFilmStyle: true,
    motor: 'seedance', campanha: 'create_film', ideiaInicial: entry.text,
  }))
  const chip = id => t.texto(t.um(p => p['data-cx-chip'] === id, id))
  assert.match(chip('duracao'), new RegExp(seconds + ' s'))
  assert.match(chip('voz'), initialVoiceMode === 'characters' ? /Characters talk/ : /Narrator/)
  return t
}
await film({ voice_mode: 'characters' }, 15)
await film({ voice_mode: 'characters', duration: '35' }, 35)
const normal = await film({}, 60)
async function scene(t, name, selector) {
  t.achar(selector)[0].props.onClick()
  await t.assentar()
  const text = capture(t, name, true)
  await t.escrever(field, 'My own story', 'edit')
  capture(t, name + ' edited', false)
  return text
}
const words = await scene(normal, 'Film', p => p.className === 'fa-carta')
capture(await film({ prompt: words }, 60), 'Film prompt identical to example', false)
const example = 'carta-do-front'
const seed = capture(await film({ example }, 60), 'Film public example', true)
capture(await film({ example, prompt: seed }, 60), 'Film prompt overrides public example', false)
const { postedFilm, filmFormHeader } = normal.m('lib/create/filmForm')
const post = postedFilm(new Headers({ [filmFormHeader]: btoa(JSON.stringify({ prompt: words })) }))
assert.equal(capture(await film(post, 60), 'Home POST', false), words)
for (const [source, seconds] of [['refusal', 15], ['draft', 60], ['episode', 35]]) {
  assert.equal(capture(await film({}, seconds, source), source, false), words)
}

async function cartoon(prompt) {
  const t = abrir({ caminho: '/create/cartoon' })
  window.location.pathname = '/create/cartoon'
  document.documentElement = { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {} } }
  document.body = { dataset: {}, style: {} }
  await t.montar(React.createElement(t.m('components/create/KidsCartoonNaCaixa').default, {
    fluxoA: true, accountId: 'conta-de-teste', prompt,
  }))
  return t
}
const drawing = await scene(await cartoon(), 'Cartoon', p => p['data-cx-exemplo'] !== undefined)
capture(await cartoon(drawing), 'Cartoon prompt identical to example', false)

const answer = abrir({ conta: () => null })
document.getElementById = () => null
document.documentElement = { dataset: {}, style: { setProperty() {}, removeProperty() {} } }
await answer.montar(React.createElement(answer.m('components/seo/AberturasDeBusca').AberturaComSerie, {
  titulo: 'Shorts', serie: 'dinheiro', campanha: 'test', ancora: 'starter',
  starter: { label: 'Choose your niche', submit: 'Start my Short', niches: answer.m('lib/seo/shortsNiches').nicheIdeas },
}))
capture(answer, 'Answer', true)
await answer.clicar(p => p['data-episode'] === 2, 'another example')
capture(answer, 'Answer choice', true)
await answer.escrever(field, 'My own question', 'edit')
capture(answer, 'Answer edited', false)
console.log('PASS mounted editors, own text, suggestions, subscriber 15/35/60 s')

const require = createRequire(import.meta.url)
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
let chromium
try { require.resolve('playwright'); chromium = require('playwright').chromium }
catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e }
if (!chromium || !existsSync(edge)) {
  console.log('SKIP native selection (missing ' + (!chromium ? 'playwright' : 'Edge') + ')')
} else {
  const browser = await chromium.launch({ executablePath: edge })
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, offline: true })
    await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 })
    const box = page.locator('textarea')
    const range = () => box.evaluate(f => [f.selectionStart, f.selectionEnd])
    for (const { label, sample, html } of fixtures) {
      const reset = () => page.setContent('<meta name="viewport" content="width=device-width"><style>textarea{font:18px monospace;width:340px;height:160px}</style><script>' + script + '</script>' + html)
      await reset()
      const original = await box.inputValue()
      const tap = (x = 30) => box.tap({ position: { x, y: 12 } })
      await tap()
      if (sample) {
        assert.deepEqual(await range(), [0, original.length], label)
        await page.keyboard.type('New')
        assert.equal(await box.inputValue(), 'New', label)
        await reset()
        await tap()
        assert.deepEqual(await range(), [0, original.length], label)
        await tap(96)
      }
      const [start, end] = await range()
      assert.equal(start, end, label)
      assert.ok(start > 0 && start < original.length, label)
      await reset()
      await box.evaluate(f => { f.setSelectionRange(1, 4); f.click() })
      assert.deepEqual(await range(), [1, 4], label)
    }
    console.log('PASS Edge 390px 4x', fixtures.length, 'fields')
  } finally { await browser.close() }
}
