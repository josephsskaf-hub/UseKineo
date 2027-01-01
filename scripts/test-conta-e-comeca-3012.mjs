// Offline. The screens and handlers run with in-memory storage, navigation and auth.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { loader } from './test-support/recreate-loader-2912.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { roteiros0101, tela, pessoa, GERADOR, FILMES, ESCRITOR, ANALISE, LONGA } from './test-support/pessoa-na-tela-2712.mjs'

const studio = 'components/studio/StudioSimples.tsx', signup = 'app/(auth)/signup/page.tsx'
const login = 'app/(auth)/login/page.tsx'
const helper = 'lib/create/signupFilm3012.ts'
const idea = 'A paper whale carries a blue lantern across the moon.'
const key = "kineo:signup-film:v1"
const base = 'https://kineo.test'
const field = p => p.id === 'cx-ideia'
const generate = p => p['data-testid'] === 'studio-simple-generate'
const status = 'Your account is ready. Starting your film…'
const free = {credits: 10, entitlementsResolved: true, hasPaid:false, filmsDelivered:0,
  trial:{phase:'active',creditsGranted:10,msLeft:10000,creditsUsedForDisplay:0}}
const empty = {credits:0, hasPaid:false}
const paid = {credits:150, hasPaid:true, plan:'basic'}
const source = f => fs.readFileSync(f,'utf8').replaceAll('\r','')
const url = path => new URL(path,base)
const tab = () => ({sessao:new Map(),local:new Map(),events:[],auth:[],calls:[],fontes:{}})
const noop = () => {}
const openScreens=new Set()
const realTimer = globalThis.setTimeout
const realClear = globalThis.clearTimeout
const warn = console.warn
console.warn=(...msg)=>{if(!String(msg[0]).includes('[freeTierOffer]'))warn(...msg)}
const tick = async t => { for(let i=0;i<3;i++) await t.assentar() }

async function screen(b, path, opts={}) {
  const u = url(path), authPage = u.pathname === '/signup' || u.pathname === '/login'
  const actor = opts.actor ?? null
  const listeners = {}, delayed = []
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:b.app?'Instagram iPhone':'Safari',language:'en'}})
  const t = abrir({...b, caminho:u.pathname,conta:()=>actor,soQuandoMuda:true,comoNoNavegador:true,
    elemento:()=>({play:async()=>{},pause:noop,closest:()=>null,querySelector:()=>null,querySelectorAll:()=>[],focus:noop,blur:noop,scrollIntoView:noop,scrollTo:noop,addEventListener:noop,removeEventListener:noop,style:{},getBoundingClientRect:()=>({width:390,height:40})})})
  openScreens.add(t)
  const dispose=t.desmontar
  t.desmontar=async()=>{openScreens.delete(t);await dispose()}
  const m = t.m
  m("react").useSyncExternalStore=(_,get)=>get()
  const visits = t.visits = []
  const go = v => visits.push(v)
  const loc = Object.assign(u,{assign:go,replace:go})
  Object.assign(window,{location:loc,innerWidth:390,innerHeight:844,opener:opts.opener,performance:{getEntriesByType:()=>[{type:opts.nav??'navigate'}]},
    addEventListener:(k,f)=>(listeners[k]??=new Set()).add(f),removeEventListener:(k,f)=>listeners[k]?.delete(f),
    dispatchEvent:e=>{for(const fn of listeners[e.type]??[])fn(e)},scrollTo:noop,setTimeout:realTimer,clearTimeout})
  window.history.replaceState=(s,_,v)=>{window.history.state=s;if(v) loc.href=url(v).href}
  Object.assign(document,{getElementById:id=>id==='signup-email'?{focus:()=>{t.focused=id}}:null,documentElement:{dataset:{},style:{setProperty:noop},classList:{add:noop,remove:noop}},body:{style:{},dataset:{}},visibilityState:'visible'})
  globalThis.location=loc
  globalThis.setTimeout=(fn,ms,...args)=>{if(ms===700 || (opts.clock && ms>=1000)){const h={run:fn,ms};delayed.push(h);return h}return realTimer(fn,ms,...args)}
  globalThis.clearTimeout=h=>{if(h?.run)h.run=noop;else realClear(h)}
  t.advance=async(ms=700)=>{
    for(const h of delayed.splice(0)){
      h.ms-=ms
      if(h.ms<=0)h.run()
      else delayed.push(h)
    }
    await tick(t)
  }
  const analytics=m('@/lib/analytics')
  for(const [,name] of source('lib/analytics.ts').matchAll(/^export (?:async )?function (\w+)/gm))analytics[name]??=noop
  analytics.editorSignupAttribution=()=>new URLSearchParams()
  analytics.trackClosedEvent=async(...args)=>{if(args[0]==='signup_continues_film')b.events.push(args);return 'stored'}
  m('next/link').default=p=>React.createElement('a',p)
  m('next/navigation').useSearchParams=()=>loc.searchParams
  m('@/lib/supabase/client').createClient=()=>({auth:{
    async signInWithOAuth(o){b.auth.push(o);return {error:null}},
    async signInWithPassword(o){
      b.auth.push(o)
      return b.failLogin ? {error:{message:'Invalid login credentials'}} : {data:{session:{user:{id:'u1'}}},error:null}
    },
    async signUp(o){b.auth.push(o);return {data:{user:{id:'u1',identities:[{}]},session:{}},error:null}},
    async getSession(){return {data:{session:null}}},async getUser(){return {data:{user:null}}}
  }})
  globalThis.fetch=async p=>{
    b.calls.push(p)
    if(p==='/api/credits' && opts.wait) await opts.wait
    const data=p==='/api/credits'?opts.credit??free:{}
    return {ok:true,status:200,json:async()=>data}
  }
  let el
  if(authPage){
    Object.assign(m('components/auth/useAppleLogin'),{useAppleLogin:()=>true,useAppleConfirmed:()=>true})
    el=React.createElement(m(u.pathname==='/login'?login:signup).default)
  }else{
    const entry=m('lib/create/publicEditor').filmEntry(Object.fromEntries(u.searchParams),!actor,opts.country??true)
    if(opts.callback)entry.homeDraftCallbackOwner=opts.callback
    if(opts.cartoonTalk)entry.cartoonTalk=true
    if(u.searchParams.has('example')){
      entry.exampleFilm=m('lib/create/exampleFilm').exampleFilm(u.searchParams.get('example'),entry.text)
      entry.initialSample=true
      entry.text=entry.exampleFilm.title
    }
    el=React.createElement(m('components/create/StudioNaMoldura').default,{entry,caixaNova:true,fluxoA:true,showFilmStyle:true,
      motor:'seedance',campanha:'create_film',ideiaInicial:entry.text})
  }
  await t.montar(el)
  await tick(t)
  t.hasStatus=()=>t.achar(p=>p.role==='status').some(n=>t.texto(n)===status)
  t.idea=()=>t.um(field).props.value
  return t
}
async function visitor(b,text=idea){
  const t=await screen(b,b.verbatim?'/create/film?script_mode=verbatim':'/create/film')
  await t.escrever(field,text)
  const btn=t.um(generate)
  assert.match(t.texto(btn),b.verbatim?/^Generate video$/:/First film free/)
  btn.props.onClick()
  btn.props.onClick()
  assert.equal(t.visits.length,1,'immediate signup')
  const path=t.visits[0]
  assert.equal(url(path).pathname,'/signup')
  assert.ok(!decodeURIComponent(path).includes(text))
  await tick(t)
  assert.ok(t.achar(p=>p.role==='status').some(n=>t.texto(n)==='Opening sign-up…'))
  await t.desmontar()
  return path
}
async function callback(link,provider,existing){
  const now=new Date().toISOString()
  const user={id:'u1',email:'author@example.test',app_metadata:{provider},created_at:existing?'2020-01-01T00:00:00Z':now,last_sign_in_at:now}
  const load=loader({
    'next/headers':{cookies:()=>({get:noop})},
    '@/lib/supabase/server':{createClient:()=>({auth:{exchangeCodeForSession:async()=>({data:{user}})}})},
    '@/lib/serverEvents':{writeServerEvent:async()=>{}},
    '@/lib/reverseTrial':{maybeActivateReverseTrial:async()=>{}},
    '@/lib/trialFingerprint':{trialFingerprintFromHeaders:()=>null},
    '@/lib/affiliateSignupFinalization':{finalizeAffiliateSignupAttribution:async()=>({clearCookies:false})},
  })
  const response=await load('app/auth/callback/route').GET(new Request(link+'&code=fixture'))
  const dest=url(response.headers.get('location'))
  assert.equal(dest.pathname,'/create/film')
  assert.equal(dest.searchParams.get('signup'),existing?null:'1')
  const cookie=response.cookies.get('kineo-film-draft-confirmed')
  assert.equal(cookie?.value,dest.searchParams.get('draft')+'.'+user.id)
  return dest.pathname+dest.search
}
async function signInLink(b,path){
  const t=await screen(b,path)
  const link=t.achar((p,k)=>k==='a'&&p.href?.startsWith('/login?')).find(n=>t.texto(n)==='Sign in')
  assert.ok(link,'Sign in link on sign-up')
  link.props.onClick?.()
  assert.equal(url(link.props.href).searchParams.get('redirect'),url(path).searchParams.get('redirect'))
  assert.equal(JSON.parse(b.sessao.get(key)).selected,undefined,'link alone grants nothing')
  await t.desmontar()
  return link.props.href
}
async function method(b,path,name){
  if(b.login)path=await signInLink(b,path)
  const prefix=b.login?'login':'signup'
  const t=await screen(b,path)
  const next=url(path).searchParams.get('redirect')
  assert.equal(t.m('lib/growth/visitanteEscreveAntes').destinoDoVisitanteQueEscreve('/signup',next),null)
  const social=provider=>t.achar((p,k)=>k==='button').find(n=>t.texto(n)==='Continue with '+provider)
  for(const provider of ['Google','Apple','Microsoft']) assert.ok(social(provider),provider)
  const details=t.um(p=>p.className==='ap-email')
  assert.equal(details.props.open,!!b.app,'embedded email open')
  assert.equal(details.props['data-primeiro']!==undefined,!!b.app,'embedded email first')
  if(b.app&&!b.login)assert.equal(t.focused,'signup-email','email focused')
  if (name==='email') {
    await t.escrever(p=>p.id===prefix+'-email','author@example.com')
    await t.escrever(p=>p.id===prefix+'-password','sample-password')
    await t.um((p,k)=>k==='form'&&!!p.onSubmit).props.onSubmit({preventDefault:noop})
    if(b.failLogin){
      assert.equal(t.visits.length,0)
      assert.equal(JSON.parse(b.sessao.get(key)).selected,undefined)
      await t.desmontar()
      return next
    }
    assert.equal(t.visits[0],next,'email destination')
  }else{
    await social(name).props.onClick()
    assert.equal(b.auth[0]?.provider,name==='Microsoft'?'azure':name.toLowerCase())
    assert.equal(url(b.auth[0].options.redirectTo).searchParams.get('next'),next,'callback destination')
  }
  assert.equal(b.auth.length,1)
  await t.desmontar()
  return name==='email'?next:callback(b.auth[0].options.redirectTo,b.auth[0].provider,b.login)
}
async function ready(name='Google',extra={},text=idea){
  const b=Object.assign(tab(),extra)
  const path=await visitor(b,text)
  b.next=await method(b,path,name)
  b.callback=name==='email'?undefined:'u1'
  return b
}
const back=(b,opts={})=>screen(b,b.next,{actor:'u1',callback:b.callback,...opts})
async function success(b,opts={},text=idea){
  const t=await back(b,opts)
  assert.equal(t.idea(),text,'restored idea')
  assert.ok(t.hasStatus(),'return status')
  await t.clicar(generate)
  await t.advance()
  assert.equal(t.visits.length,1,'one local order')
  assert.equal(b.sessao.has(key),false,'claim consumed')
  assert.deepEqual(t.log.pushes,[])
  assert.deepEqual(b.events,[['signup_continues_film',{},'/create/film']])
  const id=url(t.visits[0]).searchParams.get('pedido')
  const order=t.m('lib/create/pedidoNaAba2912').readFilmRequest('u1',id)
  assert.equal(order.query.get('prompt'),text.trim())
  assert.equal(order.query.get('signup_review'),'1')
  assert.ok(!decodeURIComponent(t.visits[0]).includes(text.trim()))
  await t.desmontar()
  return t.visits[0]
}

const clone=b=>({...b,local:new Map(b.local),sessao:new Map(b.sessao),events:[],auth:[],calls:[]})
function alter(b,patch){
  const id=url(b.next).searchParams.get('draft')
  const k='kineo:guest-film:'+id
  const saved=JSON.parse(b.local.get(k))
  Object.assign(saved.draft,patch)
  b.local.set(k,JSON.stringify(saved))
}
async function stopped(b,opts={},act=noop){
  const t=await back(b,opts)
  await act(t)
  await t.advance()
  assert.equal(t.hasStatus(),false,'no pending status')
  assert.deepEqual(t.visits,[],'no automatic navigation')
  assert.deepEqual(t.log.pushes,[])
  assert.deepEqual(b.events,[])
  await t.desmontar()
}
async function secondaryButton(){
  const b={...tab(),app:true}
  const t=await screen(b,'/create/film')
  await t.escrever(field,idea)
  const alt=p=>p['data-testid']==='create-google-top'
  assert.equal(t.texto(t.um(alt)),'Continue with email')
  await t.clicar(alt)
  assert.equal(b.sessao.has(key),false)
  await t.desmontar()
  b.next=await method(b,t.visits[0],'email')
  await stopped(b,{},r=>assert.equal(r.idea(),idea))
}
await secondaryButton()
const sample=await ready()
const withSource=(file,from,to)=>{
  const code=source(file)
  assert.equal(code.split(from).length,2,'unique mutation anchor '+from)
  return {[file]:code.replace(from,()=>to)}
}
async function review(text,change,writer=text,trial=false,verbatim=false,login=false){
  const b=await ready('email',{app:true,login,verbatim},text)
  const path=await success(b,{credit:trial?free:paid},text)
  globalThis.setTimeout=realTimer
  globalThis.clearTimeout=realClear
  const props={id:url(path).searchParams.get('pedido'),initialViralPrompt:'',initialUserId:'u1',initialChipSeed:.5,refusalNotice:null,kineo1Visible:null,fluxoA:true,seedance15:true}
  const t=await tela(pessoa(150),'app/(dashboard)/studio/create/PedidoLocal.tsx',props,path,p=>{
    if(trial && p.endsWith('/credits'))return [{...free,plan:'free',trialActive:true,isCreator:false,isStudio:false,isStarter:false,entitlementTier:'free',seedance15:true,kineo1:false}]
    if(trial && p==='/api/me/plan')return [{plan:'free'}]
    if(p==='/api/compose/active')return [{state:'none'}]
    if(p===ESCRITOR)return writer?[{script:writer,language:'en'}]:[{error:'offline'},422]
    if(p===ANALISE||p===FILMES)return [{error:'offline'},422]
  },change,b.sessao)
  t.fala()
  try {
    await new Promise(resolve=>realTimer(resolve,500))
    const leituras=verbatim?[{estilo_apenas_0101:true,topic:text,targetSeconds:15}]:[]
    assert.equal(roteiros0101(t,leituras).length,verbatim?0:1,'one script')
    assert.equal(t.de(FILMES).length,0,'no render')
    assert.equal(t.acha(p=>p['data-fluxo-filme-criar']!==undefined).length,1,'confirm script on screen')
    assert.equal(t.acha(p=>p['data-comeca-sozinho']!==undefined).length,trial?1:0,'only the eligible first film can start on leave')
    if(!trial)assert.equal(t.de(ANALISE).length,1,'one early reading while the person reads the script, no film')
  } finally { await t.aba.desmontar() }
}
const script='[Pexels: A paper whale]\nA paper whale sails across the stars.\n\n[Pexels: Blue light]\nA lantern lights the moon.'
const altered=async b=>{alter(b,{text:idea+'!'});await stopped(b)}
const expire=async b=>{const p=JSON.parse(b.sessao.get(key));p.at-=1800001;b.sessao.set(key,JSON.stringify(p));await stopped(b)}
const edit=async b=>stopped(b,{},async t=>{await t.escrever(field,'A new scene');await t.escrever(field,idea)})
const backCache=async b=>stopped(b,{},()=>window.dispatchEvent({type:'pageshow',persisted:true}))
const noClick=async b=>{b.sessao.delete(key);await stopped(b)}
const otherTab=async b=>{b.sessao.clear();await stopped(b)}
const before=async()=>{const t=await screen(tab(),'/create/film');await t.clicar(generate);assert.equal(t.visits.length,0);await t.desmontar()}
const reload=async b=>{
  const first=await back(b)
  assert.ok(first.hasStatus())
  await first.desmontar()
  await first.advance()
  assert.deepEqual(first.visits,[])
  await success(b,{nav:'reload'})
  const after=clone(b)
  await stopped(after,{nav:'reload'})
  await stopped(clone(b),{nav:'back_forward'})
}
const noFunds=async b=>{await stopped(b,{credit:empty});await stopped(b,{credit:paid})}
const noProof=async b=>stopped(b,{actor:'u2'})
async function noReceipt(b){
  const t=await back(b,{callback:undefined})
  await t.advance()
  assert.equal(t.idea(),idea,'editor draft restored without receipt')
  assert.equal(t.hasStatus(),false)
  assert.deepEqual(t.visits,[])
  assert.deepEqual(t.log.pushes,[])
  await t.clicar(generate)
  await tick(t)
  assert.equal(t.log.pushes.length,1,'manual click sends the restored film')
  const id=url(t.log.pushes[0]).searchParams.get('pedido')
  const order=t.m('lib/create/pedidoNaAba2912').readFilmRequest('u1',id)
  assert.equal(order.query.get('prompt'),idea)
  assert.equal(order.query.has('signup_review'),false)
  assert.deepEqual(b.events,[])
  await t.desmontar()
}
async function chosenFilm(dialogue){
  const b=tab()
  const start=dialogue?'/create/film?look=animated3d&duration=15':'/create/film?example=jardim-na-lua&aspect=16:9&duration=15'
  const t=await screen(b,start,{cartoonTalk:true,country:dialogue})
  const text=dialogue?'A turtle and a bird race to a pond. The bird stops to brag.':'A tiny astronaut who finds a garden on the moon'
  if(dialogue){
    await t.escrever(field,text)
    await t.clicar(p=>p['data-cx-chip']==='voz')
    await t.clicar(p=>p['aria-pressed']!==undefined && [p.children].flat(9).includes('Characters talk'))
  }else{
    assert.equal(t.um(p=>p['data-exemplo-filme']==='jardim-na-lua').props['data-formato'],'16:9')
    await t.clicar(p=>p['data-cx-chip']==='narracao')
    await t.escrever(p=>p.id==='cx-lingua','es')
  }
  assert.equal(t.idea(),text)
  await t.clicar(generate)
  assert.equal(t.visits.length,1)
  await t.desmontar()
  b.next=await method(b,t.visits[0],dialogue?'Google':'email')
  const r=await back(b,{callback:dialogue?'u1':undefined,credit:{...paid,cartoonTalk:true}})
  assert.equal(r.idea(),text)
  await r.advance()
  assert.equal(r.visits.length,1,'automatic order without a second tap')
  const id=url(r.visits[0]).searchParams.get('pedido')
  const {query,draft}=r.m('lib/create/pedidoNaAba2912').readFilmRequest('u1',id)
  assert.equal(query.get('signup_review'),'1')
  assert.equal(query.get('prompt'),text)
  assert.equal(query.get('duration'),'15')
  assert.equal(query.get('voice_mode'),dialogue?'characters':'narrator')
  assert.equal(query.get('language'),dialogue?'en':'es')
  assert.equal(query.get('aspect')??'9:16',dialogue?'9:16':'16:9')
  if(dialogue)assert.equal(query.get('look'),'animated3d')
  else assert.equal(draft.linguaEscolhida,true)
  await r.desmontar()
}
await noReceipt(clone(sample))
await chosenFilm(true)
await chosenFilm(false)
const changedSettings=clone(sample)
alter(changedSettings,{aspect:'16:9'})
await stopped(changedSettings)
const historyBack=async b=>stopped(b,{nav:'back_forward'})
const notSelected=async b=>{const p=JSON.parse(b.sessao.get(key));delete p.selected;b.sessao.set(key,JSON.stringify(p));await stopped(b)}
const cloned=async b=>stopped(b,{opener:{}})
const paidReturn=async b=>success(b,{credit:paid,country:false})
const pending=async b=>{
  let resolve
  const wait=new Promise(r=>{resolve=r})
  const t=await back(b,{wait})
  assert.equal(t.hasStatus(),false)
  await t.escrever(field,'Changed before credits')
  resolve()
  await tick(t)
  await t.advance()
  assert.deepEqual(t.visits,[])
  assert.deepEqual(b.events,[])
  await t.desmontar()
}
const declined=async b=>{
  const t=await back(b)
  assert.ok(t.hasStatus())
  globalThis.fetch=async()=>({ok:true,json:async()=>empty})
  await t.advance()
  assert.deepEqual(t.visits,[],'recheck free')
  assert.deepEqual(b.events,[])
  await t.desmontar()
}
async function journey(b,name){
  const path=await visitor(b)
  b.next=await method(b,path,name)
  b.callback=name==='email'?undefined:'u1'
  await success(b,b.login?{credit:paid}:undefined)
}
for(const name of ['Google','Apple','Microsoft','email']) await journey(tab(),name)
await journey({...tab(),app:true},'email')
for(const name of ['Google','Apple','Microsoft','email']){
  await journey({...tab(),login:true},name)
  console.log('ok login',name)
}
await stopped(await ready('email',{login:true,failLogin:true}))
const returning=await ready('email',{login:true})
for(const check of [altered,expire,otherTab,reload,noFunds,noProof,historyBack,cloned])await check(clone(returning))
await review(idea,null,script,false,false,true)
await review(idea,null,script,true,false,true)
for(const check of [before,altered,expire,edit,backCache,noClick,otherTab,reload,noFunds,noProof,historyBack,notSelected,cloned,paidReturn,pending,declined]){
  await check(clone(sample))
  console.log('ok',check.name)
}
await stopped(clone(sample),{credit:{}})
await stopped(clone(sample),{credit:{credits:1}})
await review(idea)
await review(LONGA)
await review(idea,null,null)
await review(idea,null,script,true)
await review(idea,null,null,false,true)

const cancelledSignup=async b=>{
  const path=await visitor(b)
  const signupScreen=await screen(b,path,{nav:'back_forward'})
  await signupScreen.desmontar()
  b.next=await method(b,path,'Google')
  await stopped(b)
}
const manual=async b=>{
  const t=await back(b,{credit:empty})
  await t.advance()
  assert.equal(t.hasStatus(),false)
  assert.deepEqual(t.visits,[])
  await t.clicar(generate)
  assert.equal(t.log.pushes.length,1,'manual path still available')
  assert.deepEqual(b.events,[])
  await t.desmontar()
}
const failedSave=async b=>{
  const t=await screen(b,'/create/film')
  await t.escrever(field,idea)
  localStorage.setItem=()=>{throw Error('unavailable')}
  await t.clicar(generate)
  assert.equal(t.idea(),idea)
  assert.deepEqual(t.visits,[])
  assert.equal(b.sessao.has(key),false)
  await t.desmontar()
}
const interrupted=async b=>{
  const t=await back(b)
  let resume
  globalThis.fetch=()=>new Promise(r=>{resume=()=>r({ok:true,json:async()=>free})})
  await t.advance()
  window.dispatchEvent({type:'popstate'})
  resume()
  await tick(t)
  assert.deepEqual(t.visits,[],'back during final credit check')
  assert.deepEqual(b.events,[])
  await t.desmontar()
}
for(const check of [cancelledSignup,manual,interrupted]) await check(clone(sample))
await failedSave(tab())
async function opening(b,history=false){
  const t=await screen(b,'/create/film',{clock:true})
  const covered=()=>t.achar(p=>p.role==='status').some(n=>t.texto(n)==='Opening sign-up…')
  await t.escrever(field,idea)
  await t.clicar(generate)
  const first=b.sessao.get(key)
  assert.ok(first && covered())
  if(history){
    window.dispatchEvent({type:'pagehide',persisted:true})
    await tick(t)
    assert.equal(covered(),false,'no cover in cached page')
    await t.advance(8000)
    assert.equal(b.sessao.get(key),first,'navigation keeps handoff')
    window.dispatchEvent({type:'pageshow',persisted:true})
    await tick(t)
  }else{
    await t.advance(7999)
    assert.ok(covered(),'still opening')
    await t.advance(1)
  }
  assert.equal(covered(),false,'editor released')
  assert.equal(b.sessao.has(key),false,'old handoff cancelled')
  assert.equal(t.idea(),idea)
  await t.clicar(generate)
  assert.equal(t.visits.length,2,'can retry immediately')
  assert.notEqual(t.visits[1],t.visits[0])
  assert.ok(covered())
  await t.desmontar()
}
async function backLogin(b){
  const path=await signInLink(b,await visitor(b))
  const t=await screen(b,path)
  window.dispatchEvent({type:'pageshow',persisted:true})
  assert.equal(b.sessao.has(key),false)
  await t.desmontar()
}
await opening(tab())
await opening(tab(),true)
await backLogin(tab())
const cases=[
  ['opening timeout',studio,'}, 8_000)', '}, 8_001)',opening],
  ['back without cover',studio,"window.addEventListener('pagehide', leaving)",'void 0',b=>opening(b,true)],
  ['back at login',login,'useEffect(() => cancelOnHistoryReturn(), [])','',backLogin],
  ['login email',login,'selectFilmSignup(destination, data.session.user.id)','void 0',b=>journey({...b,login:true},'email')],
  ...['Google','Apple','Microsoft'].map(name=>['login '+name,login,
    '<'+name+'SignInButton redirectTo={getRedirect()} analyticsSurface="login_page" onSelect={selectFilmLogin}',
    '<'+name+'SignInButton redirectTo={getRedirect()} analyticsSurface="login_page"',b=>journey({...b,login:true},name)]),
  ['back at signup',signup,'useEffect(() => cancelOnHistoryReturn(), [])','',cancelledSignup],
  ['back at last check',helper,"window.addEventListener('popstate', cancel)",'void 0',interrupted],
  ['immediate action',studio,'window.location.assign(next)','router.push(next)',visitor],
  ['double tap',studio,'if (enviado.current.texto === t','if (false && enviado.current.texto === t',visitor],
  ['editor draft without receipt',studio,'filmSignup(draft, fromHome)','filmSignup(draft, true)',async b=>noReceipt(await ready('Google',{fontes:b.fontes}))],
  ['account receipt',helper,'(value.emailOwner ?? callbackOwner) === actor','true',noProof],
  ['same idea',helper,'value.order === order','true',altered],
  ['same draft',helper,'value.id !== id','false',async b=>{const p=JSON.parse(b.sessao.get(key));p.id=crypto.randomUUID();b.sessao.set(key,JSON.stringify(p));await stopped(b)}],
  ['time',helper,'> lifetime','> lifetime * 2',expire],
  ['method required',helper,'value?.selected === true','!!value',notSelected],
  ['no tab grant',helper,"sessionStorage.getItem(key) ?? 'null'","sessionStorage.getItem(key) ?? "+JSON.stringify(sample.sessao.get(key)),otherTab],
  ['copied tab',helper,'|| window.opener','',cloned],
  ['back',helper,"nav?.type === 'back_forward'",'false',historyBack],
  ['cached back',helper,'if (event.persisted)','if (false)',backCache],
  ['no credits',studio,'|| saldo < preco','',noFunds],
  ['unknown balance',studio,'saldo === null || !Number.isFinite(saldo) || semPreco || saldo < preco','false',b=>stopped(b,{credit:{}})],
  ['paid',studio,'|| saldo < preco','|| true',paidReturn],
  ['free recheck',studio,'if (!filmeGratisNaCaixa(checked))','if (false)',declined],
  ['one use',helper,'sessionStorage.removeItem(key)','void 0',reload],
  ['reload',helper,"nav?.type === 'back_forward'","nav?.type !== 'navigate'",reload],
  ['return message',studio,"ready={signupStep === 'starting'}",'ready={false}',success],
  ['event',studio,"'signup_continues_film'","'other_event'",success],
  ['review marker',studio,"'&signup_review=1'","''",success],
  ['email focus',signup,"document.getElementById('signup-email')?.focus()","undefined",b=>journey({...b,app:true},'email')],
  ['embedded email','components/auth/AuthEmail.tsx','setNoApp(isInAppBrowser())','setNoApp(false)',b=>journey({...b,app:true},'email')],
  ['provider email',signup,'selectFilmSignup(nextDestination, data.user.id)','void 0',b=>journey(b,'email')],
  ...['google','apple','microsoft'].map(name=>['provider '+name,signup,"trackOrganicMethod('"+name+"')","void 0",b=>journey(b,name[0].toUpperCase()+name.slice(1))]),
]
for(const [label,file,from,to,test] of cases){
  const b=clone(sample)
  b.fontes=withSource(file,from,to)
  try { await assert.rejects(()=>test(b),{name:'AssertionError'},label);console.log('caught',label) }
  catch(err){console.log('SURVIVED',label,err.message);process.exitCode=1}
  finally { for(const t of openScreens)await t.desmontar() }
}
const guards=[
  ['review fallback',GERADOR,"if (signupReview && phase !== 'script_preview'","if (false && phase !== 'script_preview'"],
  ['hidden tab',GERADOR,'especial: avatarImageUrl','especial: signupReview || avatarImageUrl'],
]
for(const change of guards){
  const [label]=change
  await assert.rejects(()=>label==='hidden tab'?review(idea,change,script,true):review(idea,change),{name:'AssertionError'},label)
  console.log('caught',label)
}
globalThis.setTimeout=realTimer
globalThis.clearTimeout=realClear
console.warn=warn
if(!process.exitCode)console.log('CONTA-E-COMECA-3012 passed, mutations:',cases.length+guards.length)
