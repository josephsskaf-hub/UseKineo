// Offline React mount. The browser receipt independently exercises IndexedDB and restores the photo pixels.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { aba, React } = require('../docs/studio-na-moldura-1011/runtime.cjs')
const requests = []
// The screen tells the rest of the page to read the balance again. The shared fixture has no event bus: the notices are only noted here.
const notices = []
let draft
const ref='165dc23c-b38f-4926-8027-e368d69c9961'
const signupPath='/signup?redirect='+encodeURIComponent('/create/image?draft='+ref+'&volta=1')
const fixture = {
  'lib/create/visitorMediaDraft.ts': 'export const saveMediaDraft = globalThis.imageTest.save; export const readMediaDraft = globalThis.imageTest.read',
  'components/InterfaceLanguage.tsx': 'export const useUiCopy = () => x => x; export const UiLabel = p => p.children',
  'components/create/ContagemSocial.tsx': 'export default () => null',
  'components/premiere/Premiere.tsx': 'export const usePremiereBeacon = () => {}; export const PremiereStage = () => null; export const PremiereResult = () => null',
}
globalThis.imageTest = {
  save: async (surface, fields, photos) => { assert.equal(surface, 'image'); draft = { fields, photos }; return signupPath },
  read: async surface => { assert.equal(surface, 'image'); return draft },
}
async function mount(props,back='',storage=[]) {
  const tab = aba(fixture)
  for(const pair of storage)tab.log.storage.set(...pair)
  window.history = { state:{}, replaceState(_,__,path){ window.location.search=new URL(path,'https://local.invalid').search } }
  window.location = { pathname:'/create/image', search: back || '?engine=schnell', assign: href => requests.push(href) }
  document.documentElement = { dataset: {} }
  window.dispatchEvent = event => { notices.push(event.type); return true }
  globalThis.fetch = async (url, init) => {
    if (init?.method === 'POST') requests.push([url, JSON.parse(init.body)])
    return { ok: true, json: async () => url === '/api/images/generate' ? { url: '/synthetic.webp', id: 'synthetic' } : { images: [], credits: 17 } }
  }
  const Editor = tab.m('app/(dashboard)/images/ImagesClient.tsx').default
  tab.mount(React.createElement(Editor, { publicEditor: true, ...props }))
  await tab.settle()
  return tab
}
const gen = p => p['data-testid'] === 'image-generate'
const field = p => p.id === 'cx-ideia'
let tab = await mount({ visitor: true })
const { IMG_ENGINES, imageCreditCost } = tab.m('lib/imageModels')
function choose(chip, label) {
  tab.click(p => p['data-cx-chip'] === chip, chip)
  tab.click((p, t) => t === 'button' && (p.children === label || p.children?.[0] === label), label)
}
tab.type(field, ' A lighthouse & a bird. ', 'idea')
for (const engine of IMG_ENGINES) {
  choose('engine', engine.name)
  assert.equal(tab.one(p => p.className === 'cx-custo', 'cost').props['aria-label'], imageCreditCost(engine.key) + ' credits')
}
choose('format', '□ 1:1 · Square')
assert.deepEqual(requests, [])
tab.click(gen, 'visitor Generate')
await tab.settle()
assert.deepEqual(requests, [signupPath])
assert.deepEqual(notices, [])
const back = window.location.search
assert.equal(new URLSearchParams(back).get('draft'),ref)
assert.ok(!back.includes('lighthouse'))
const stored = [...tab.log.storage]
const stranger=await mount({visitor:true},back)
assert.equal(stranger.one(field,'foreign tab').props.value,'')
const origin=await mount({visitor:true},back,stored)
assert.equal(origin.one(field,'original tab').props.value,' A lighthouse & a bird. ')
assert.deepEqual(requests,[signupPath])
tab = await mount({ visitor: false, restoring: true },back,stored)
assert.equal(tab.log.storage.has('kineo:image:guest-return:'+ref),false)
assert.equal(tab.one(field, 'restored text').props.value, ' A lighthouse & a bird. ')
assert.equal(tab.one(p => p['data-cx-chip'] === 'engine', 'engine').props['aria-label'], 'Engine: Nano Banana Pro')
assert.deepEqual(requests, [signupPath])
tab.click(gen, 'signed-in Generate')
await tab.settle()
assert.deepEqual(requests[1], ['/api/images/generate', { prompt: 'A lighthouse & a bird.', model: 'nanobanana', size: 'square_hd' }])
assert.deepEqual(notices, ['creditsChanged'])
console.log('Image: six tariffs, guest signup, restored text/size/model, no generation until second click.')
