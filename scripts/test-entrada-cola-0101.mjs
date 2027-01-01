import assert from 'node:assert/strict'
import React from 'react'
import { loader } from './test-support/recreate-loader-2912.mjs'
import { pages, setup, editor, field, url, noop, change } from './test-support/script-entry-0101.mjs'

const script = ('At sunrise, the lighthouse keeper discovered a mysterious envelope.\nInside, someone had written tomorrow’s weather forecast. ').repeat(9).slice(0,895) + ' END.'
assert.equal(script.length, 900)
const local = loader()
const { TRIAL_FREE_FILM_SECONDS: seconds } = local('lib/freeTierOffer')
const estimate = local('lib/create/scriptTiming').scriptTiming(script)
assert.ok(estimate && estimate.seconds > seconds)
assert.equal(estimate.credits,local('lib/credits/vitrine2701').creditCostForDuration('cinematic_ai',true,estimate.seconds))
async function journey([path,file,props,campaign,look],fontes={},full=true) {
  const tab={sessao:new Map(),local:new Map()}
  const t=setup(tab,path,null,fontes)
  await t.montar(React.createElement(t.m(file).default,{...props,campaign}))
  const toggle=p=>p.className==='cena-roteiro'
  assert.equal(t.texto(t.um(toggle,'entry')), 'Use my script')
  await t.clicar(toggle)
  assert.ok(t.achar((_,tag)=>tag==='label').some(n=>t.texto(n).includes('ChatGPT, Claude or your own')))
  assert.equal(t.um(field).props.value,'')

  const paste=async value=>{
    t.um(field).props.onChange({target:{value},currentTarget:{value}})
    await t.wait()
  }
  await paste('Three bells rang.')
  assert.equal(t.achar(p=>p.className==='script-timing').length,0)
  const form=()=>t.um((p,tag)=>tag==='form'&&!!p.onSubmit)
  form().props.onSubmit({preventDefault:noop,currentTarget:{}})
  assert.deepEqual(t.log.events.filter(e=>e[0]==='script_entry_clicked'),[['script_entry_clicked',{source:campaign,choice:'verbatim',length_band:'short'},path]],'page attribution')
  const small=url(t.log.pushes.shift())
  assert.equal(small.searchParams.get('duration'),String(seconds),'short film default')
  assert.equal(small.searchParams.get('script_mode'),'verbatim')
  await paste(script)
  const submit=()=>t.um(p=>p.type==='submit','primary action').props
  assert.equal(submit().disabled,false,'valid script must continue')
  const options=()=>t.um(p=>p.className==='script-timing','timing')
  assert.match(t.texto(options()),/Kineo shortens it and keeps your story/)
  assert.equal(t.um(p=>p.value==='fit').props.checked,true)
  assert.equal(t.um(field).props.value,script)
  await t.clicar(toggle)
  await t.clicar(toggle)
  assert.equal(t.um(field).props.value,script)
  await t.wait()
  const longer=p=>p.type==='radio'&&p.value==='verbatim'
  t.um(longer).props.onChange()
  await t.wait()
  assert.equal(submit().disabled,false)
  assert.equal(t.um(longer).props.checked,true)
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
  ['dialogue: null, verbatim,','dialogue: null, verbatim: false,',/verbatim/],
  ['text, duration, look','text: text.slice(0,500), duration, look',/whole script/],
  ["cartoon ? 'animated3d'","!cartoon ? 'animated3d'",/look/],
  ['text, duration, look','text, duration: short, look',/duration/],
  ["window.location.pathname","'/'",/page attribution/],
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
