// Offline. Mount the real editors with the value React 18 puts back at commit.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createRequire } from 'node:module'
import React from 'react'
import ts from 'typescript'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const read = path => readFileSync(path, 'utf8')
const script = createOfflineLoader()('lib/create/selectIdea.ts').SELECT_IDEA
const hook = 'lib/create/useEarlyIdea.ts'
const owner = 'conta-de-teste', draft = 'My saved draft', typed = 'Minha história'
const examples = {}
async function mount(kind, action, saved = false, fontes = {}) {
  const campo = { style: {}, focus() {}, scrollHeight: 60, matches: () => true }
  const t = abrir({ campo, fontes, caminho: '/create/' + kind, comoNoNavegador: true, soQuandoMuda: true })
  document.documentElement = { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {} } }
  document.body = { dataset: {}, style: {} }
  const tab = t.m('lib/create/ideiaDaAba2512')
  let root
  if (kind === 'film') {
    const entry = t.m('lib/create/publicEditor').filmEntry({}, false, true)
    entry.text = t.m('lib/home/watchEntry').watchExampleText('', 'carta-do-front', 'film')
    entry.initialSample = true
    if (saved) tab.guardarIdeiaDaAba(owner, { tela: 'film', texto: draft, base: entry.text })
    root = React.createElement(t.m('components/create/StudioNaMoldura').default, {
      entry, caixaNova: true, fluxoA: true, motor: 'seedance', campanha: 'create_film', ideiaInicial: entry.text,
    })
  } else if (kind === 'cartoon') {
    window.location.pathname = '/create/cartoon'
    if (saved) {
      const id = crypto.randomUUID()
      window.location.search = '?character=lumi&resume=1&draft=' + id
      assert.ok(t.m('lib/kidsCartoon/cartoonReturnDraft').saveCartoonReturn(id, owner, {
        character: 'lumi', idea: draft, ideaId: null, language: 'en', duration: 35, script: '', caption: '', captions: false, stage: 'idle',
      }))
    }
    root = React.createElement(t.m('components/create/KidsCartoonNaCaixa').default, {
      fluxoA: true, accountId: owner, personagemInicial: 'lumi',
    })
  } else {
    if (saved) tab.guardarCampoDaAba(owner, 'test', draft, draft)
    root = React.createElement(t.m('components/seo/FirstFilmIdea1012').default, { campaign: 'test', example: 'A small red boat' })
  }
  const initial = examples[kind] ?? (kind === 'film' ? root.props.ideiaInicial : kind === 'seo' ? root.props.example :
    'Lumi ' + t.m('lib/create/cartoonWorld').cartoonArrival('lumi').ideiaInicial)
  campo.value = initial ?? ""
  if (action) {
    let input
    runInNewContext(script, { window: { addEventListener() {} }, document: { addEventListener(type, fn) { if (type === 'input') input = fn } } })
    for (const text of action === 'type' ? Array.from(typed, (_, i) => typed.slice(0, i + 1)) : [action === 'same' ? initial : action === 'clear' ? '' : typed]) {
      campo.value = text
      input({ target: campo, inputType: action === 'paste' ? 'insertFromPaste' : 'insertText' })
    }
    campo.value = initial
  }
  await t.montar(root)
  const p = t.um((p, tag) => tag === 'textarea' && (p.id === 'cx-ideia' || p.name === 'prompt'), kind).props
  if (!action) {
    assert.equal(p['data-early-idea'], '')
    examples[kind] = p.value
  }
  const sample = !action || action === 'same'
  assert.ok(examples[kind])
  assert.equal(p.value, saved ? draft : sample ? examples[kind] : action === 'clear' ? '' : typed, kind + ' ' + action)
  assert.equal(p['data-idea-sample'], sample ? '' : undefined, kind)
  if (kind === 'film' && action === 'type' && !saved) {
    p.onKeyDown({ key: 'Enter', ctrlKey: true, preventDefault() {} })
    await t.assentar()
    assert.ok(t.log.events.some(([, data]) => data?.origin === 'digitado'))
  }
  await t.desmontar()
}
for (const kind of ['film', 'cartoon', 'seo']) {
  await mount(kind)
  for (const action of ['type', 'paste', 'clear', 'same']) await mount(kind, action)
  await mount(kind, 'paste', true)
  for (const [from, to, action] of [
    ['field.earlyIdea?.text ?? field.value', 'field.value', 'type'],
    ['text !== undefined', 'text', 'clear'],
  ]) {
    assert.ok(read(hook).includes(from))
    await assert.rejects(mount(kind, action, false, { [hook]: read(hook).replace(from, to) }), assert.AssertionError)
  }
  console.log('PASS', kind, 'type, paste, clear, unchanged, draft and mutants')
}

// Repeat with React DOM's actual postMountWrapper and the same hook in Edge.
const require = createRequire(import.meta.url)
// A máquina de teste não tem navegador: a parte do Edge roda no computador, a lógica acima roda em todo lugar.
let chromium
try { chromium = require('playwright').chromium } catch { console.log('SKIP Edge hydration (missing playwright)'); process.exit(0) }
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, offline: true })
  const code = ts.transpile(read(hook), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 })
  for (const initial of Object.values(examples)) {
    for (const action of ['type', 'paste', 'clear']) {
      await page.setContent('<div id="root"><textarea data-early-idea data-idea-sample></textarea></div>')
      await page.addScriptTag({ content: script })
      const box = page.locator('textarea')
      await box.evaluate((f, value) => { f.defaultValue = value }, initial)
      await box.tap()
      if (action === 'clear') await page.keyboard.press('Backspace')
      else if (action === 'paste') await page.keyboard.insertText(typed)
      else await page.keyboard.type(typed)
      const expected = action === 'clear' ? '' : typed
      assert.equal(await box.inputValue(), expected)
      for (const name of ['react', 'react-dom']) await page.addScriptTag({ path: 'node_modules/' + name + '/umd/' + name + '.production.min.js' })
      const frames = await page.evaluate(async ({ code, initial }) => {
        const api = {}
        new Function('exports', 'require', code)(api, () => React)
        const field = document.querySelector('textarea'), seen = []
        let done = false
        function Editor() {
          const ref = React.useRef(null), [value, set] = React.useState(initial)
          api.useEarlyIdea(ref, initial, set)
          React.useEffect(() => { if (value !== initial) done = true }, [value])
          return React.createElement('textarea', { ref, value, onChange: e => set(e.target.value),
            'data-early-idea': '', 'data-idea-sample': value === initial ? '' : undefined })
        }
        ReactDOM.hydrateRoot(document.querySelector('#root'), React.createElement(Editor))
        for (let i = 0; i < 30 && !done; i++) {
          await new Promise(requestAnimationFrame)
          seen.push(field.value)
        }
        if (!done || !field.isConnected || field.hasAttribute('data-idea-sample')) throw Error('hydration')
        return seen
      }, { code, initial })
      assert.deepEqual([...new Set(frames)], [expected])
      await page.goto('about:blank')
    }
  }
  await page.setContent('<textarea data-idea-sample>First</textarea>')
  await page.addScriptTag({ content: script })
  const box = page.locator('textarea')
  await box.tap()
  for (const value of ['Next', 'First']) await box.evaluate((f, v) => { f.value = f.defaultValue = v }, value)
  await box.tap()
  assert.deepEqual(await box.evaluate(f => [f.selectionStart, f.selectionEnd]), [0, 5])
  console.log('PASS Edge 390px hydration frames and sample round trip')
} finally { await browser.close() }
