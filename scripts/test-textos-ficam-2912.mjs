// Offline. Mount real components with separate accounts in the same tab.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

const T = 'A blue owl flies over a green lake at midnight.'
const box = (p, tag) => tag === 'textarea' && !p.readOnly &&
  (window.location.pathname !== '/create/ads' || p.maxLength === 1200)
const edit = async (t, v) => {
  t.um(box, 'text').props.onChange({ target: { value: v }, currentTarget: { value: v } })
  await t.assentar()
}
const value = t => t.um(box, 'text').props.value
async function screen(path, file, props, sessao, actor = null, query = '') {
  const t = abrir({ sessao, caminho: path, conta: () => actor, comoNoNavegador: true,
    fontes: {
      'lib/recreate/seuVideoDraft.ts': 'export const restoreSeuVideoDraft = async () => null',
      'components/kidsCartoon/CartoonPlanDialog.tsx': 'export default function P() {return null}' } })
  Object.assign(window.location, { pathname: path, search: query, href: 'https://x.test' + path + query, assign: url => t.log.pushes.push(url) })
  window.requestIdleCallback = f => { f(); return 1 }
  window.cancelIdleCallback = () => {}
  globalThis.location = window.location
  Object.assign(document, { body: { style: {}, dataset: {} }, documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {}, contains: () => false } }, visibilityState: 'visible' })
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ credits: 200, cartoon_plan: false, free_film: true }) })
  if (file === 'components/create/StudioNaMoldura') props.entry = t.m('lib/create/publicEditor').filmEntry({}, actor === null, true)
  await t.montar(React.createElement(t.m(file).default, props))
  await t.assentar()
  return t
}
const film = (tab, owner = null) => screen('/create/film', 'components/create/StudioNaMoldura', { showFilmStyle: true, caixaNova: true, fluxoA: true, motor: 'seedance', campanha: 'create_film', ideiaInicial: '' }, tab, owner)
for (const [path, file, props] of [
  ['/chatgpt', 'app/chatgpt/ChatgptPastePanel', { defaultDuration: 15, durations: [15,30], assistants: [], scriptMaxChars: 1000, prompt: 'demo' }],
  ['/ai-video-generator/for/story-videos', 'components/seo/ArrivalIdeaForm', { example: 'A fox', scriptExample: 'The fox speaks.', campaign: 'intent_story-videos' }],
  ['/faceless-video-generator', 'app/youtube-shorts-from-topic/TopicGeneratorForm', {}],
  ['/text-to-video-shorts', 'app/text-to-video-shorts/TextToVideoIntentForm', { formId: 'text' }],
]) {
  const tab = new Map()
  const open = (owner = null) => screen(path, file, props, tab, owner)
  await edit(await open(), T)
  assert.equal(value(await film(tab)), T, path + ' -> Create')
  assert.equal(value(await open()), T, path + ' -> Back')
  assert.notEqual(value(await open('b')), T, path + ' visitor -> B')
  await edit(await open('a'), T + ' A')
  assert.notEqual(value(await open('b')), T + ' A', path + ' A -> B')
  assert.equal(value(await film(tab,'a')), T + ' A')
  await edit(await open('a'), '')
  assert.equal(value(await open('a')), '', path + ' clear, reload')
  assert.equal(value(await film(tab,'a')), '', path + ' clear, Create')
  assert.ok(!JSON.stringify([...tab]).includes('blue owl'))
  console.log('OK', path)
}
const cartoon = (tab, owner = null, props = {}, query = '') => screen('/create/cartoon', 'components/create/KidsCartoonNaCaixa', { fluxoA: true, showClip: false, showRecreate: false, visitante: !owner, accountId: owner, gratisNoPais: true, falaNoDesenho: true, ...props }, tab, owner, query)
const chip = key => p => p['data-cx-chip'] === key
const tab = new Map()
const first = await cartoon(tab, null, {prompt:T})
assert.equal(value(first), T)
await edit(first, 'Edited')
assert.equal(value(await cartoon(tab,null,{prompt:T})), 'Edited')
assert.equal(value(await cartoon(tab,null,{prompt:'New link'})), 'New link')
const viaLogin = await cartoon(new Map(), 'a')
const ref = crypto.randomUUID()
const saved = { idea:T, ideaId:null, character:'mia', language:'en', duration:30, captions:true, stage:'idle', script:'', caption:'' }
assert.ok(viaLogin.m('lib/kidsCartoon/cartoonReturnDraft').saveCartoonReturn(ref, 'a', saved))
const back = await cartoon(viaLogin.log.sessao,'a',{},'?draft=' + ref + '&resume=1')
assert.equal(value(back),T)
assert.match(back.texto(back.um(chip('duracao'))),/30/)
assert.match(back.texto(back.um(chip('personagem'))),/Mia/)
await edit(back,'')
assert.equal(value(await cartoon(viaLogin.log.sessao,'a',{},'?draft=' + ref + '&resume=1')), '')
console.log('OK Cartoon, prompt, guest, account and explicit return')

const { readFilmForm, postedFilm, filmFormHeader } = viaLogin.m('lib/create/filmForm')
const form = new FormData()
const body = T + '\nינשוף azul 🦉'
form.set('script',body)
form.set('durationSec','30')
form.set('redirect','/other')
form.set('user_id','visitor')
const post = origin => new Request('https://x.test/create/film', { method:'POST', headers:{origin,host:'x.test'}, body:form })
assert.equal(await readFilmForm(post('https://elsewhere.test')),null)
const encoded = await readFilmForm(post('https://x.test'))
const parsed = postedFilm(new Headers({[filmFormHeader]:encoded}))
assert.deepEqual(parsed,{prompt:body,script_mode:'verbatim',duration:'30'})
assert.equal(postedFilm(new Headers({[filmFormHeader]:'!'})),null)
const long = '漢字'.repeat(1200)
form.set('script',long)
const copy = await readFilmForm(post('https://x.test'))
assert.equal(copy.status,413)
assert.equal(copy.headers.get('cache-control'),'private, no-store')
assert.ok((await copy.text()).endsWith(long))
const { linkDoTexto } = viaLogin.m('lib/create/useTextoPublico')
const link = linkDoTexto('/signup?redirect='+encodeURIComponent('/studio/create?'+new URLSearchParams({prompt:body,script_mode:'verbatim'})),'a')
assert.equal(link.href, '/create/film?script_mode=verbatim')
assert.equal(link.onClickCapture({ preventDefault:assert.fail }),true)
const { ideiaDaAba } = viaLogin.m('lib/create/ideiaDaAba2512')
assert.equal(ideiaDaAba('a')?.texto,body)
assert.equal(ideiaDaAba('b'),null)
console.log('OK native POST, Unicode, fields, nested link and owner')

for (const [path, file, props] of [
  ['/create/image','app/(dashboard)/images/ImagesClient',{publicEditor:true,visitor:true}],
  ['/create/ads','app/(dashboard)/ads/v2/AdsV2Escolha',{moldura:true,guest:true,ownerKey:'visitante',lang:'en'}],
  ['/recreate-preview','app/recreate-preview/SeuVideoRecreateClient',{signedIn:false,generationAllowed:false,accountKey:null,presentation:{minSeconds:3,maxSeconds:8}}],
]) {
  const storage = new Map()
  const visit = () => screen(path,file,props,storage)
  const initial = await visit()
  await edit(initial,T)
  await initial.desmontar()
  const reload = await visit()
  assert.equal(value(reload),T,path + ' reload')
  await edit(reload,'')
  await reload.desmontar()
  const cleared = await visit()
  assert.equal(value(cleared),'',path + ' clear')
  await cleared.desmontar()
  assert.ok(!JSON.stringify([...storage]).includes('blue owl'))
  console.log('OK',path)
}
