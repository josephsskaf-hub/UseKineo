// Offline. Mount real components with separate accounts in the same tab.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

const T = 'A blue owl flies over a green lake at midnight.'
const box = (p, tag) => tag === 'textarea' && !p.readOnly &&
  (window.location.pathname !== '/create/ads' || p.maxLength === 1200)
const edit = async (t, v) => {
  t.um(box, 'text').props.onChange({ target: { value: v }, currentTarget: { value: v, setCustomValidity() {} } })
  await t.assentar()
}
const value = t => t.um(box, 'text').props.value
async function screen(path, file, props, sessao, actor = null, query = '') {
  const t = abrir({ sessao, caminho: path, conta: () => actor, comoNoNavegador: true,
    fontes: {
      'components/PublicSiteHeader.tsx': 'export default function Header(){return null}',
      'components/seo/CitationFilmExperiment.tsx': 'export function useCitationFilmExperiment(){return {enabled:false}}',
      'components/StickyFreeShortCTA.tsx': 'export default function Sticky(p){return <a data-sticky="1" {...p}/>}',
      'components/AffiliateLandingContext.tsx': 'export default function Affiliate(){return null}',
      'lib/recreate/seuVideoDraft.ts': 'export const restoreSeuVideoDraft = async () => null',
      'components/kidsCartoon/CartoonPlanDialog.tsx': 'export default function P() {return null}' } })
  history.replaceState = state => { history.state = state }
  Object.assign(window.location, { pathname: path, search: query, href: 'https://x.test' + path + query, assign: url => t.log.pushes.push(url) })
  window.requestIdleCallback = f => { f(); return 1 }
  window.cancelIdleCallback = () => {}
  globalThis.location = window.location
  Object.assign(document, { body: { style: {}, dataset: {} }, documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {}, contains: () => false } }, visibilityState: 'visible' })
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ credits: 200, cartoon_plan: false, free_film: true }) })
  if (file === 'components/create/StudioNaMoldura') {
    props.entry = t.m('lib/create/publicEditor').filmEntry(Object.fromEntries(new URLSearchParams(query)), actor === null, true)
    props.ideiaInicial = props.entry.text
  }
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
// Incoming links must still win after hydration, even in an already edited tab.
for (const actor of [null, 'signed']) {
  const storage = new Map()
  const old = await film(storage,actor)
  await edit(old,'Earlier work')
  await old.desmontar()
  const get = await screen('/create/film','components/create/StudioNaMoldura',
    {showFilmStyle:true,caixaNova:true,fluxoA:true,motor:'seedance',campanha:'create_film'},
    storage,actor,'?' + new URLSearchParams({prompt:T,script_mode:'verbatim'}))
  assert.equal(value(get), T, 'external GET prompt after hydration')
  await get.desmontar()
}
for (const [path,file,field] of [
  ['/free-script-generator','app/free-script-generator/FreeScriptClient','initialTopic'],
  ['/for-creators','app/for-creators/CreatorsPage','initialIdea'],
  ['/comment-to-video','app/comment-to-video/CommentToVideoClient','initialComment'],
]) {
  const storage = new Map()
  const visit = text => screen(path,file,{[field]:text},storage)
  const previous = await visit('')
  await edit(previous,'Earlier work')
  await previous.desmontar()
  const incoming = await visit(T)
  assert.equal(value(incoming),T,'new external input '+path)
  await edit(incoming, 'Edited in this entry')
  await incoming.desmontar()
  const fresh = await visit('A different topic')
  assert.equal(value(fresh),'A different topic','new entry '+path)
  await fresh.desmontar()
  if (field !== 'initialTopic') continue
  const key = 'kineo_web_share_target_v1'
  storage.set(key, JSON.stringify({topic:T,inputKind:'text',capturedAt:Date.now()}))
  for (const received of [true,false]) {
    const share = await screen(path,file,{fromWebShareTarget:true},storage)
    assert.equal(value(share),received ? T : '', 'only the fresh share supplies a topic')
    assert.equal(storage.has(key),false)
    assert.equal(!!share.um(p=>p['data-sticky']==='1','sticky').props.onCtaClick,received)
    await share.desmontar()
  }
}
console.log('OK external GET visitor/account, feed, creator, comment, one-shot mobile share')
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

// Pending account, mounted controls and a deterministic clock. Never wait for wall time.
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const { NextRequest } = require('next/server')
const { getServerActionRequestMetadata: metadata } = require('next/dist/server/lib/server-action-request-meta')
const hook = 'lib/create/useTextoPublico.ts'
const hookSource = fs.readFileSync(hook, 'utf8')
async function pendingCase(kind, delay, source = hookSource) {
  let account, now = 0
  const arrival = kind.startsWith('arrival')
  const sessao = new Map(), calls = [], timers = new Map(), attributes = new Map()
  const path = arrival ? '/ai-video-generator/for/story-videos' : '/faceless-video-generator'
  const t = abrir({ sessao, caminho:path, conta:()=>account, comoNoNavegador:true, fontes:{[hook]:source} })
  Object.assign(window.location,{pathname:path,assign:href=>calls.push(['GET',href,now])})
  t.m('@/lib/analytics').editorSignupAttribution = () => new URLSearchParams()
  const text = T + ' ' + kind
  const input = {style:{},setAttribute:(k,v)=>attributes.set(k,v), removeAttribute:k=>attributes.delete(k)}
  const target = { ...input, querySelector:() => input }
  const event = {currentTarget:target,preventDefault(){}}
  const saved = { FormData, setTimeout, clearTimeout }
  globalThis.FormData = class extends saved.FormData { constructor(){ super();this.set('prompt',text);this.set('duration','30') } }
  document.body.appendChild = () => {}
  document.createElement = tag => tag !== 'form' ? {} : {
    fields:{},appendChild(field){this.fields[field.name]=field.value},remove(){},
    submit(){calls.push([this.method.toUpperCase(),this.action,now,this.fields,this.enctype])},
  }
  const advance = end => {
    for (const [fn,at] of [...timers].sort((a,b)=>a[1]-b[1])) {
      if (at<=end && timers.delete(fn)) { now=at; fn() }
    }
    now=end
  }
  globalThis.setTimeout = (fn,ms) => {timers.set(fn,now+ms);return fn}
  globalThis.clearTimeout = fn => timers.delete(fn)
  try {
    const h=t.m(hook)
    function Link() {
      const [, , , owner]=h.useTextoPublico('link')
      return React.createElement('a',h.linkDoTexto('/create/film?'+new URLSearchParams({prompt:text,duration:'30'}),owner))
    }
    const component = kind==='link' ? Link : t.m(arrival?'components/seo/ArrivalIdeaForm':'app/youtube-shorts-from-topic/TopicGeneratorForm').default
    await t.montar(React.createElement(component,{example:text,campaign:'intent_story-videos'}))
    if(kind!=='link' && !arrival) await edit(t,text)
    const props=t.um((p,tag)=>tag===(kind==='link'?'a':'form'),'start').props
    const click=()=>kind==='link'?props.onClickCapture(event):props.onSubmit(event)
    if(kind==='blocked'||kind==='arrival-blocked')sessionStorage.setItem=()=>{throw Error('blocked storage')}
    click()
    assert.equal(attributes.get('aria-busy'),'true','busy')
    click()
    advance(Math.min(1499,delay-1))
    assert.equal(calls.length,0,'premature')
    if(delay<1500){
      now=delay;account=delay===200?null:'signed-a'
      await t.assentar()
    } else advance(1500)
    if (kind==='arrival-blocked') {
      assert.equal(calls.length,0)
      assert.match(t.texto(t.um(p=>p.role==='alert','storage error')), /Enable browser storage/)
      return
    }
    assert.equal(calls.length,1,'one request')
    account='late'
    await t.assentar()
    advance(4000)
    assert.equal(calls.length,1,'no duplicate')
    const [method,href,at,fields,encoding]=calls[0]
    assert.equal(at,Math.min(1500,delay),'deadline')
    assert.doesNotMatch(href,/owl|prompt=|ideia=|script=|redirect=/,'private text')
    assert.equal(method,delay>=1500||kind==='blocked'?'POST':'GET','transport')
    if(method==='POST'){
      assert.equal(href,'/create/film')
      assert.equal(encoding,'multipart/form-data')
      assert.equal(fields.prompt,text,'native prompt')
    } else if(kind==='arrival'){
      const id=new URL(href,'https://x.test').searchParams.get('draft')
      assert.equal(t.m('lib/create/publicEditor').restoreFilm(id,true,'signed-a')?.text,text)
    } else assert.equal(t.m('lib/create/ideiaDaAba2512').ideiaDaAba(delay===200?null:'signed-a')?.texto,text)
  } finally {await t.desmontar(); Object.assign(globalThis,saved)}
}
for (const [kind,ms] of [['topic',200],['topic',1000],['topic',Infinity],['arrival',1000],['arrival',Infinity],['link',200],['link',Infinity],['blocked',200],['arrival-blocked',200]]) {
  await pendingCase(kind,ms)
  console.log('OK double tap',kind,ms)
}
for(const [before,after,kind,ms,error] of [
  ["control?.setAttribute?.('aria-busy', 'true')",'void 0','topic',200,/busy/],
  ['wait.resolve?.(actor)','void 0','arrival',1000,/one request/],
  ['setTimeout(finish, 1500)','setTimeout(finish, 2000)','topic',Infinity,/one request/],
  ['if (done) return false','if (false) return false','link',200,/no duplicate/],
  ['if (wait?.resolve) return false','', 'topic',Infinity,/one request/],
  ["add('prompt', text)","add('prompt', '')",'link',Infinity,/native prompt/],
  ['else post(text, query)','else return false','blocked',200,/one request/],
]){
  const changed = before==='if (done) return false'
    ? hookSource.replace('clearTimeout(timer)','void 0').replace(before,after)
    : before.includes('wait?.resolve') ? hookSource.replace('sending.has(target)','false').replace(before,after)
    : hookSource.replace(before,after)
  assert.notEqual(changed,hookSource)
  await assert.rejects(pendingCase(kind,ms,changed),error)
  console.log('REJECTED',before)
}

const actionUrl='https://x.test/create/film'
async function transport(source = fs.readFileSync('lib/create/filmForm.ts','utf8')) {
  const load=loader({}, {'lib/create/filmForm.ts':source})
  const transport=load('lib/create/filmForm')
  const fields=new FormData()
  fields.set('prompt',body)
  const make=(origin='https://x.test')=>new Request(actionUrl,{method:'POST',body:fields,headers:{host:'x.test',...(origin?{origin}:{})}})
  const request=make()
  assert.equal(metadata(request).isServerAction,true,'baseline multipart')
  assert.equal(await transport.acceptFilmPost(request),null)
  assert.equal(metadata(request).isServerAction,false,'Next classification')
  assert.equal(transport.postedFilm(request.headers)?.prompt,body)
  for(const origin of ['', 'null']){
    const result=await transport.acceptFilmPost(make(origin))
    assert.equal(result?.status,200,'no Origin')
    assert.equal(await result.text(),body,'copyable text')
    assert.match(result.headers.get('content-type'),/^text\/plain/)
  }
  const odd=make()
  odd.headers.set('content-length','999999')
  assert.equal((await transport.acceptFilmPost(odd)).status,400)
  assert.equal(odd.bodyUsed,false)
  const huge=make()
  fields.set('prompt','x'.repeat(66000))
  assert.equal((await transport.acceptFilmPost(make())).status,400,'actual stream bound')
  huge.headers.set('next-action','unknown')
  assert.equal((await transport.acceptFilmPost(huge)).status,400)
  assert.equal(huge.bodyUsed,false)
}
await transport()
const serverSource=fs.readFileSync('lib/create/filmForm.ts','utf8')
for(const [before,after,error] of [
  ["request.headers.set('content-type', 'application/octet-stream')","void 0",/Next classification/],
  ["return plain(known.prompt, 200)","return null",/no Origin/],
  ["const maxBytes = 65536","const maxBytes = 131072",/actual stream bound/],
]){
  const changed=serverSource.replace(before,after)
  assert.notEqual(changed,serverSource)
  await assert.rejects(transport(changed),error)
  console.log('REJECTED',before)
}
let sessions=0, parses=0
const middleware=loader({
  '@/lib/seo/aiFetchLog':{registrarLeituraDeRoboIa(){}},
  '@/lib/supabase/middleware':{async updateSession(){sessions++;return new Response('ok')}},
  '@/lib/create/filmForm':{filmFormHeader,async acceptFilmPost(){parses++;return null}},
})('middleware.ts').middleware
for(const route of ['/create/film','/chatgpt','/faceless-video-generator']){
  const req=new NextRequest('https://www.usekineo.com'+route,{headers:{cookie:'kineo_sn_vid=existing-visitor-for-test'}})
  const previous=sessions
  const initial=[...req.headers]
  await middleware(req,{waitUntil(){}})
  assert.equal(sessions-previous,1)
  assert.equal(parses,0)
  assert.deepEqual([...req.headers],initial)
}
console.log('OK Next 14.2.5, missing Origin, bounded body, GET without POST parser or extra session')
