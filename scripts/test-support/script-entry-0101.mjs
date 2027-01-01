// Offline UI, tab storage and Film recovery. No provider, account or render.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { abrir } from './tela-viva-2312.mjs'

const pages = [
  ['/', 'components/homeZero/Abertura.tsx', { signedIn:false, openingOwner:null, play(){} }, 'home_card', 'photoreal'],
  ['/free-ai-shorts/cartoon', 'app/free-ai-shorts/[niche]/CartoonLandingOffer.tsx', { cenas:true, ideas:[], example:{id:'raposa-lanterna'} }, 'push63_niche_cartoon', 'animated3d'],
  ['/ai-video-generator/for/story-videos', 'components/seo/ArrivalIdeaForm.tsx', { example:'A fox', scriptExample:'The fox ran home.' }, 'intent_story-videos', 'photoreal'],
  ['/ai-kids-cartoon-videos', 'components/seo/FirstFilmIdea1012.tsx', { cartoon:true, example:'A fox' }, 'kids_cartoon_page', 'animated3d'],
]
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
  Object.assign(document,{getElementById:()=>null,documentElement:{dataset:{creditRule:'segundo'},style:{setProperty:noop},classList:{add:noop,remove:noop}},body:{style:{},dataset:{}},visibilityState:'visible'})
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
  assert.equal(t.um(p=>p.id==='cx-ideia','Film').props.value,expected[0],'editor text')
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

export { pages, setup, editor, field, url, noop, change }
