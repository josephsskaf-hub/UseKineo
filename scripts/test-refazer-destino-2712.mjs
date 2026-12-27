// Monta os componentes reais. Sem servidor, sem geração e sem autorização local de refação.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import React from 'react'
import renderer from 'react-test-renderer'
import ts from 'typescript'

const { act, create } = renderer
const h = React.createElement
const seen = [], calls = []
const fake = {
  react: React,
  'react/jsx-runtime': await import('react/jsx-runtime'),
  '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' },
  '@/lib/analytics': { trackEvent: (event, data) => seen.push({ event, ...data }) },
}
function load(id) {
  if (Object.hasOwn(fake, id)) return fake[id]
  assert.match(id, /^@\/(?:lib\/(?:cinematic\/refazer(?:Cena|Gratis2810)|freeRedo\/(?:public|copy))|components\/video\/(?:FirstFilmRedoHint|RedoDestination2712|SceneRedoPanel))$/)
  const fileName = id.slice(2) + (id.startsWith('@/components/') ? '.tsx' : '.ts')
  const { outputText } = ts.transpileModule(readFileSync(fileName, 'utf8'), {
    fileName, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  })
  const result = {}
  new Function('exports', 'require', outputText)(result, load)
  return (fake[id] = result)
}
const videoId = '00000000-0000-4000-8000-000000000001'
const { useRedoJump2712, RedoDestination2712 } = load('@/components/video/RedoDestination2712')
const Hint = load('@/components/video/FirstFilmRedoHint').default
const Panel = load('@/components/video/SceneRedoPanel').default
const gen = readFileSync('app/(dashboard)/generate/GenerateClient.tsx', 'utf8')
assert.match(gen, /<\/CinemaHero>\s*<FirstFilmRedoHint videoId=\{publicVideoId\} key=\{publicVideoId\} onPick=\{redo2712.open\}/)
assert.match(gen, /data-ff-mais="" ref=\{redo2712.details\}[\s\S]{0,1800}publicVideoId && \(maisAberto \|\| !umQuadro\)[\s\S]{0,120}<RedoDestination2712[^>]+click=\{redo2712.click\}>\s*<SceneRedoPanel videoId=\{publicVideoId\}/)
global.window = Object.assign(new EventTarget(), { setTimeout, clearTimeout, matchMedia: () => ({ matches: true }) })
global.MutationObserver = class { observe() {} disconnect() {} }
let eligible
global.fetch = async (url, options) => {
  calls.push([url, options?.method ?? 'GET'])
  return { ok: true, json: async () => ({
    estado: 'available', first_film: eligible, free_left: eligible ? 2 : 0,
    ...(url.includes('&lite=1') ? {} : { scenes: [{ index: 0, text: 'Sea', seconds: 4, clip_url: 'https://example.invalid/sea.mp4' }] }),
  }) }
}
function App({ initial }) {
  const [open, setOpen] = React.useState(initial)
  const jump = useRedoJump2712(videoId, setOpen)
  return h('main', null, h(Hint, { videoId, onPick: jump.open }),
    h('details', { ref: jump.details, onToggle: e => jump.toggle(e.currentTarget.open) },
      h('summary', null, 'More'),
      open && h(RedoDestination2712, { click: jump.click }, h(Panel, { videoId }))))
}
for (const initial of [true, false]) {
  let instance, focus = 0, scroll = 0
  const details = { open: initial }
  eligible = true
  seen.length = calls.length = 0
  const createNodeMock = el => {
    if (el.type === 'details') return details
    if ('data-redo-destination' in el.props) return {
      querySelector: () => ({}), focus() { focus++ }, scrollIntoView() { scroll++ },
    }
    return null
  }
  await act(async () => { instance = create(h(App, { initial }), { createNodeMock }) })
  const root = instance.root
  const line = () => root.findAllByProps({ 'data-kineo': 'first-film-redo-line' })
  const scenes = () => root.findAllByProps({ 'data-kineo': 'scene-redo' })
  const events = () => seen.filter(x => x.surface === 'player_line').map(x => x.event)
  assert.equal(scenes().length, Number(initial))
  assert.equal(calls.filter(([url]) => url.endsWith('&lite=1&hint=1')).length, 1)
  assert.equal(line().length, 1)
  assert.deepEqual(events(), ['scene_redo_offer_viewed'])
  await act(async () => line()[0].findByType('button').props.onClick())
  assert.equal(details.open, true)
  assert.equal(scenes().length, 1)
  assert.ok(scenes()[0].findAllByType('button').length > 0)
  assert.deepEqual([focus, scroll], [1, 1])
  assert.deepEqual(events(), ['scene_redo_offer_viewed', 'scene_redo_clicked'])
  assert.equal(calls.filter(([url]) => !url.includes('&lite=1')).length, 1)
  assert.ok(calls.every(([url, method]) => method === 'GET' && url.startsWith('/api/free-redo/film?videoId=' + videoId)))
  details.open = false
  await act(async () => { root.findByType('details').props.onToggle({ currentTarget: details }) })
  assert.equal(scenes().length, 0)
  assert.equal(line().length, 1)
  await act(async () => { instance.unmount() })
  eligible = false
  seen.length = 0
  await act(async () => { instance = create(h(App, { initial: false }), { createNodeMock }) })
  assert.equal(instance.root.findAllByType('button').length, 0)
  assert.deepEqual(events(), [])
  await act(async () => { instance.unmount() })
}
console.log('OK · linha e destino reais, More aberto e fechado, eventos e conta inelegível')
