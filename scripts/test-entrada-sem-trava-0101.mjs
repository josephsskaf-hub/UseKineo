// Offline landing forms and editor handoff, with simulated account and country responses.
import React from 'react'
import assert from 'node:assert/strict'
import { pages, setup, editor, field, url, noop, change } from './test-support/script-entry-0101.mjs'
import { loader } from './test-support/recreate-loader-2912.mjs'

const local = loader()
const short = local('lib/freeTierOffer').TRIAL_FREE_FILM_SECONDS
const cost = seconds => local('lib/credits/vitrine2701').creditCostForDuration('cinematic_ai', true, seconds)
const available = { credits:cost(short), filmsDelivered:0, hasPaid:false, entitlementsResolved:true,
  trial:{ phase:'active', creditsGranted:cost(short), creditsUsedForDisplay:0, msLeft:100000 } }
const profiles = [
  {name:'visitor', actor:null, free:true},
  {name:'trial', actor:'trial', wallet:available, free:true},
  {name:'used', actor:'used', wallet:{...available, credits:0,filmsDelivered:1}},
  {name:'subscriber', actor:'subscriber', wallet:{plan:'basic',isCreator:true,credits:180,hasPaid:true}, exact:true},
  {name:'empty',actor:'empty',wallet:{...available,credits:0}},
  {name:'outside', actor:null, outside:true},
  {name:'balance',actor:'balance',wallet:{plan:'free',credits:180},exact:true},
]
const sample = length => ('At sunrise, the lighthouse keeper discovered a mysterious envelope.\nInside, someone had written tomorrow’s weather forecast. ').repeat(30).slice(0,length-5)+' END.'
const radio = value => p => p.type==='radio' && p.value===value
const primary = t => t.um(p=>p.type==='submit','primary action').props
const toggle = p => p.className==='cena-roteiro'
const tab = () => ({sessao:new Map(),local:new Map()})
async function mount(page,profile,storage,fontes={}) {
  const [path,file,props,campaign] = page
  const {actor,wallet,outside} = profile
  const t=setup(storage,path,actor,fontes)
  globalThis.fetch=async endpoint=>{
    assert.ok(['/api/geo','/api/credits'].includes(endpoint),endpoint)
    if(endpoint==='/api/credits') assert.ok(actor)
    return {ok:true,json:async()=>endpoint==='/api/geo'?{first_film_country_eligible:!outside,settlement_currency:'usd'}:wallet}
  }
  await t.montar(React.createElement(t.m(file).default,{...props,campaign,...(path==='/'?{signedIn:!!actor,openingOwner:actor}:{})}))
  await t.wait()
  return t
}
async function paste(t,value) {
  t.um(field).props.onChange({target:{value},currentTarget:{value}})
  await t.wait()
  assert.equal(t.um(field).props.value,value)
}
function submit(t,page,profile,text,mode,band){
  assert.equal(primary(t).disabled,false,'valid script disabled')
  t.um((p,tag)=>tag==='form'&&!!p.onSubmit).props.onSubmit({preventDefault:noop,currentTarget:{}})
  const href=t.log.pushes.shift()
  const dest=url(href)
  const event=t.log.events.filter(e=>e[0]==='script_entry_clicked').at(-1)
  assert.deepEqual(event,['script_entry_clicked',{source:page[3],choice:mode,length_band:band},page[0]])
  assert.ok(!decodeURIComponent(href+JSON.stringify(t.log.events)).includes('lighthouse'))
  const exact=mode==='verbatim'
  assert.equal(dest.searchParams.get('script_mode'),exact?'verbatim':'ai')
  const id=dest.searchParams.get('draft')
  const draft=t.m('lib/create/publicEditor').restoreFilm(id,!!profile.actor,profile.actor)
  assert.deepEqual([draft.text,draft.duration,draft.verbatim,draft.look],[text,exact&&band!=='short'?60:short,exact,page[4]])
  return href
}
async function check(page,profile,fontes={}){
  for(const [size,band] of [[200,'short'],[900,'long'],[2500,'very_long']]){
    const storage=tab()
    const t=await mount(page,profile,storage,fontes)
    await t.clicar(toggle)
    assert.equal(primary(t).disabled,true)
    assert.match(t.texto(t.um((p,tag)=>tag==='form'&&!!p.onSubmit)),/Paste your script first/)
    const text=sample(size)
    assert.equal(text.length,size)
    await paste(t,text)
    const radios=t.achar(p=>p.type==='radio')
    if(size===200){
      assert.equal(radios.length,0)
      submit(t,page,profile,text,'verbatim',band)
      await t.desmontar()
      continue
    }
    assert.equal(primary(t).disabled,false,'valid script disabled')
    assert.equal(radios.length,2)
    assert.equal(radios.filter(r=>r.props.checked).length,1)
    const line=t.texto(t.um(p=>p.className==='script-timing'))
    assert.match(line,/Estimated narration · \d+ s/)
    assert.doesNotMatch(line,/Shorten it myself/)
    assert.ok(line.includes(profile.free?'Fit it to my free '+short+' s film':'Fit it to '+short+' s · '+cost(short)+' credits'),profile.name+' '+line)
    if(!profile.free)assert.doesNotMatch(line,/free/i)
    assert.ok(line.includes(size===2500?'Film every word in parts':'Film every word · 60 s · '+cost(60)+' credits'),line)
    const initial=profile.exact?'verbatim':'fit'
    assert.equal(t.um(radio(initial)).props.checked,true,'default for '+profile.name)
    submit(t,page,profile,text,initial,band)
    const other=profile.exact?'fit':'verbatim'
    t.um(radio(other)).props.onChange()
    await t.wait()
    assert.equal(t.um(radio(other)).props.checked,true)
    submit(t,page,profile,text,other,band)
    await t.desmontar()
    const back=await mount(page,profile,storage)
    assert.equal(back.um(field).props.value,text,'back text')
    assert.equal(back.um(radio(other)).props.checked,true,'back selection')
    await back.desmontar()
  }
  const t=await mount(page,profile,tab(),fontes)
  await t.clicar(toggle)
  await paste(t,'a'.repeat(local('lib/analyzeLimits').analyzePromptMaxChars('ai')+1))
  assert.equal(primary(t).disabled,true)
  await t.desmontar()
}
async function login(page,mode,size){
  const storage=tab(),text=sample(size)
  const t=await mount(page,profiles[0],storage)
  await t.clicar(toggle)
  await paste(t,text)
  if(mode==='verbatim') {t.um(radio(mode)).props.onChange();await t.wait()}
  const href=submit(t,page,profiles[0],text,mode,size===900?'long':'very_long')
  await t.desmontar()
  const expected=[text,page[4],mode==='fit'?short:60,mode==='verbatim','seedance','9:16','auto']
  const next=await editor(storage,href,null,expected)
  await editor(storage,next,'reader',expected)
  await editor(storage,next,'reader',expected)
  const back=await mount(page,{...profiles[3],actor:'reader'},storage)
  assert.equal(back.um(field).props.value,text,'back after login')
  assert.equal(back.um(radio(mode)).props.checked,true,'choice after login')
  await back.desmontar()
}
for(const page of pages){
  for(const profile of profiles)await check(page,profile)
  for(const size of [900,2500])for(const mode of ['fit','verbatim'])await login(page,mode,size)
  console.log('PASS',page[0],'profiles, both modes, signup, reload and back')
}
const mutant=change('components/seo/ScriptEntry.tsx','const blocked = active &&','const blocked = !!timing || active &&')
await assert.rejects(check(pages[0],profiles[0],mutant),/valid script disabled/)
console.log('PASS disabled-button counterexample')
