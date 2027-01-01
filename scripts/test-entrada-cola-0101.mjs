// Offline UI, tab storage and Film recovery. No provider, account or render.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { loader } from './test-support/recreate-loader-2912.mjs'

const pages = [
  ['/', 'components/homeZero/Abertura.tsx', { signedIn:false, openingOwner:null, play(){} }, 'home_card', 'photoreal'],
  ['/free-ai-shorts/cartoon', 'app/free-ai-shorts/[niche]/CartoonLandingOffer.tsx', { cenas:true, ideas:[], example:{id:'raposa-lanterna'} }, 'push63_niche_cartoon', 'animated3d'],
  ['/ai-video-generator/for/story-videos', 'components/seo/ArrivalIdeaForm.tsx', { example:'A fox', scriptExample:'The fox ran home.' }, 'intent_story-videos', 'photoreal'],
  ['/ai-kids-cartoon-videos', 'components/seo/FirstFilmIdea1012.tsx', { cartoon:true, example:'A fox' }, 'kids_cartoon_page', 'animated3d'],
]
const script = ('At sunrise, the lighthouse keeper discovered a mysterious envelope.\nInside, someone had written tomorrow’s weather forecast. ').repeat(9).slice(0,895) + ' END.'
assert.equal(script.length, 900)
const local = loader()
const { TRIAL_FREE_FILM_SECONDS: seconds } = local('lib/freeTierOffer')
const estimate = local('lib/create/scriptTiming').scriptTiming(script)
assert.ok(estimate && estimate.seconds > seconds)
assert.equal(estimate.credits,local('lib/credits/vitrine2701').creditCostForDuration('cinematic_ai',true,estimate.seconds))
const url = href => new URL(href, 'https://example.test')
const noop = () => {}
const field = (_, tag) => tag === 'textarea'
const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r','')
function change(file, from, to) {
  assert.equal(read(file).split(from).length, 2, from)
  return { [file]: read(file).replace(from, () => to) }
}
function setup(tab, path, actor, fontes) {
  const loc = url(path)
  const t = abrir({ ...tab, fontes, caminho:loc.pathname, conta:()=>actor, soQuandoMuda:true, comoNoNavegador:true,
    elemento:()=>({play:async()=>{}, pause:noop, closest:()=>null,querySelector:()=>null,querySelectorAll:()=>[],focus:noop,blur:noop,scrollIntoView:noop,scrollTo:noop,addEventListener:noop,removeEventListener:noop,style:{},getBoundingClientRect:()=>({width:390,height:44})}) })
  Object.assign(window,{location:Object.assign(loc,{assign:href=>t.log.pushes.push(href)}),innerWidth:390,innerHeight:844,scrollTo:noop,setTimeout,clearTimeout,performance:{getEntriesByType:()=>[]}})
  globalThis.location=loc
  Object.assign(document,{getElementById:()=>null,documentElement:{dataset:{},style:{setProperty:noop},classList:{add:noop,remove:noop}},body:{style:{},dataset:{}},visibilityState:'visible'})
  t.m('react').useSyncExternalStore=(_,get)=>get()
  t.m('next/navigation').useSearchParams=()=>loc.searchParams
  const analytics=t.m('@/lib/analytics')
  for(const [,name] of read('lib/analytics.ts').matchAll(/^export (?:async )?function (\w+)/gm)) analytics[name]??=noop
  analytics.editorSignupAttribution=()=>new URLSearchParams()
  analytics.trackClosedEvent=async(...args)=>{t.log.events.push(args);return 'stored'}
  globalThis.fetch=async path=>{
    assert.doesNotMatch(path,/generate|analyze/)
    return {ok:true,json:async()=>path==='/api/geo'?{first_film_country_eligible:false,settlement_currency:'usd'}:{credits:150,hasPaid:true,plan:'basic'}}
  }
  t.wait=async()=>{for(let i=0;i<3;i++)await t.assentar()}
  return t
}

async function editor(tab, path, actor, expected) {
  const t=setup(tab,path,actor,{})
  const api=t.m('lib/create/publicEditor')
  const entry=api.filmEntry(Object.fromEntries(url(path).searchParams),!actor,true)
  await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default,{entry,caixaNova:true,fluxoA:true,showFilmStyle:true,motor:'seedance',campanha:'create_film',ideiaInicial:entry.text}))
  await t.wait()
  assert.equal(t.um(p=>p.id==='cx-ideia','Film').props.value,script,'editor text')
  const draft=t.m('lib/create/ideiaDaAba2512').ideiaDaAba(actor,'',actor ? entry.draftId : undefined)?.ajustes
  assert.ok(draft,'Film saves editor settings in the tab')
  assert.deepEqual([draft.text,draft.look,draft.duration,draft.verbatim,draft.engine,draft.aspect,draft.language],expected)
  let next
  if(!actor){
    await t.clicar(p=>p['data-testid']==='studio-simple-generate','Generate')
    const link=t.log.pushes[0]
    assert.equal(url(link).pathname,'/signup')
    next=url(link).searchParams.get('redirect')
    assert.equal(url(next).pathname,'/create/film')
    assert.ok(!decodeURIComponent(link).includes('lighthouse'))
    api.bindHomeFilmPasswordLogin(next,'reader')
  }
  await t.desmontar()
  return next
}

async function journey([path,file,props,campaign,look],fontes={},full=true) {
  const tab={sessao:new Map(),local:new Map()}
  const t=setup(tab,path,null,fontes)
  await t.montar(React.createElement(t.m(file).default,{...props,campaign}))
  const toggle=p=>p.className==='cena-roteiro'
  assert.equal(t.texto(t.um(toggle,'entry')), 'Use my script')
  await t.clicar(toggle)
  assert.ok(t.achar((_,tag)=>tag==='label').some(n=>t.texto(n).includes('ChatGPT, Claude or your own')))
  assert.equal(t.um(field).props.value,'')
  const event=t.log.events.filter(e=>e[0]==='script_entry_clicked')
  assert.deepEqual(event,[['script_entry_clicked',{source:campaign},path]],'page attribution')
  const paste=async value=>{
    t.um(field).props.onChange({target:{value},currentTarget:{value}})
    await t.wait()
  }
  await paste('Three bells rang.')
  assert.equal(t.achar(p=>p.className==='script-timing').length,0)
  const form=()=>t.um((p,tag)=>tag==='form'&&!!p.onSubmit)
  form().props.onSubmit({preventDefault:noop,currentTarget:{}})
  const small=url(t.log.pushes.shift())
  assert.equal(small.searchParams.get('duration'),String(seconds),'short film default')
  assert.equal(small.searchParams.get('script_mode'),'verbatim')
  await paste(script)
  const submit=()=>t.um(p=>p.type==='submit','primary action').props
  assert.equal(submit().disabled,true,'choice before submission')
  const options=()=>t.um(p=>p.className==='script-timing','timing')
  assert.match(t.texto(options()),/Shorten it myself/)
  await t.clicar(p=>p.children==='Shorten it myself')
  assert.equal(t.um(field).props.value,script)
  await t.clicar(toggle)
  await t.clicar(toggle)
  assert.equal(t.um(field).props.value,script)
  await t.wait()
  const longer=p=>Array.isArray(p.children)&&p.children.includes(' credits')&&p['aria-pressed']!==undefined
  await t.clicar(longer,'longer')
  assert.equal(submit().disabled,false)
  assert.equal(t.um(longer).props['aria-pressed'],true)
  t.um((p,tag)=>tag==='form'&&!!p.onSubmit).props.onSubmit({preventDefault:noop,currentTarget:{}})
  const href=t.log.pushes[0], dest=url(href)
  assert.equal(dest.pathname,'/create/film')
  assert.ok(!decodeURIComponent(href+JSON.stringify(t.log.events)).includes('lighthouse'))
  assert.equal(dest.searchParams.get('intent_campaign'),campaign)
  const api=t.m('lib/create/publicEditor')
  const draft=api.restoreFilm(dest.searchParams.get('draft'),false,null)
  const expected=[script,look,estimate.seconds,true,'seedance','9:16','auto']
  assert.equal(draft.text,script,'whole script')
  assert.equal(draft.look,look,'look')
  assert.equal(draft.verbatim,true,'verbatim')
  assert.equal(draft.duration,estimate.seconds,'duration')
  await t.desmontar()
  if(!full)return
  const next=await editor(tab,href,null,expected)
  await editor(tab,next,'reader',expected)
  await editor(tab,next,'reader',expected)
  console.log('PASS',path,'→ Film → simulated login → reload')
}
for(const page of pages) {
  await journey(page)
  const source=page[0]==='/'?'components/home/HomeIdeaBox.tsx':page[1]
  const active = source.endsWith('ArrivalIdeaForm.tsx') ? 'verbatim' : 'exact'
  await assert.rejects(journey(page,change(source,'<ScriptToggle active={'+active+'}', '<ScriptToggle active={true}'),false),/Use my script/)
}
const common='components/seo/ScriptEntry.tsx'
for(const [from,to,reason] of [
  ['verbatim: true','verbatim: false',/verbatim/],
  ['text, duration, look','text: text.slice(0,500), duration, look',/whole script/],
  ["cartoon ? 'animated3d'","!cartoon ? 'animated3d'",/look/],
  ['text, duration, look','text, duration: TRIAL_FREE_FILM_SECONDS, look',/duration/],
  ["{ source }, window.location.pathname","{ source }, '/'",/page attribution/],
])await assert.rejects(journey(pages[1],change(common,from,to),false),reason)
async function lead(fontes={}) {
  const [path,file,props]=pages[1]
  const t=setup({sessao:new Map(),local:new Map()},path,null,fontes)
  globalThis.fetch=async()=>({ok:true,json:async()=>({first_film_country_eligible:true,settlement_currency:'usd'})})
  await t.montar(React.createElement(t.m(file).default,props))
  await t.wait()
  const line=t.texto(t.um(p=>p['data-cartoon-opening-promise']!==undefined))
  await t.desmontar()
  assert.equal(line,'Make a narrated 3D cartoon. Eligible new accounts get their first '+seconds+'-second film free.')
}
await lead()
await assert.rejects(lead(change(pages[1][1],'accounts get their first {TRIAL_FREE_FILM_SECONDS}', 'accounts get their first {TRIAL_FREE_FILM_SECONDS + 1}')),assert.AssertionError)
const price='lib/seo/serieDaAbertura.ts'
function verifyPrice(load) {
  const cost=load('lib/credits/vitrine2701').creditCostForDuration('cinematic_ai',true,seconds)
  const copy=load('lib/seo/serieDaAbertura').custoDaSerie
  assert.equal(copy(true),'After your free film, each '+seconds+'-second episode costs '+cost+' credits.')
  assert.doesNotMatch(copy(false),/free/)
}
verifyPrice(local)
assert.throws(()=>verifyPrice(loader({},change(price,'const creditos = creditCostForDuration','const creditos = 1 + creditCostForDuration'))),assert.AssertionError)
console.log('PASS timing, copy and negative controls')
