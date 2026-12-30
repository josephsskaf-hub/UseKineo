// Local only. Real editor components with in-memory accounts. Stop at the first API request.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { tela, pessoa, LONGA, IDEIA, GERADOR, EDITOR, DESENHO, ESCRITOR, ANALISE, FILMES } from './test-support/pessoa-na-tela-2712.mjs'
import { loader } from './test-support/recreate-loader-2912.mjs'

const load = loader()
const path = 'app/(dashboard)/studio/create/PedidoLocal.tsx'
const draft = {text:LONGA,engine:'seedance',duration:35,verbatim:true,aspect:'16:9',language:'en',dialogue:null}
const origin = 'https://example.test'
function photo(t, name) {
  if (!process.env.B2_PHOTOS) return
  const dom = n => {
    if (Array.isArray(n)) return n.map(dom)
    if (!n || typeof n !== 'object') return n
    if (typeof n.type !== 'string') return dom(n.props?.children)
    const {fetchPriority,children,...props}=n.props
    return React.createElement(n.type,{...props,ref:undefined,children:dom(children)})
  }
  const main = t.acha((_,tag)=>tag==='main')[0]
  assert.ok(main)
  fs.writeFileSync('scripts/.obra-local/b2-'+process.env.B2_PHOTOS+'-'+name+'.html',renderToStaticMarkup(dom(main)))
}
async function generate({change, edit=false, plans=false, server=true, text=LONGA, verbatim=true, paid=false, stale=false, seconds=35, balance=paid?150:10}={}) {
  const memory = new Map()
  const storage = {getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
  Object.assign(globalThis,{sessionStorage:storage,document:{},window:{sessionStorage:storage,location:new URL('/create/film',origin)}})
  const destination = load('lib/growth/studioSimples').pedidoDoStudioSimples({motor:'seedance',texto:text,duracao:seconds,formato:draft.aspect,lingua:'en',palavraPorPalavra:verbatim,campanha:'kineo_chatgpt_plugin',publicFilm:true})
  const url = load('lib/create/pedidoNaAba2912').sendFilmRequest('u1',{...draft,text,verbatim,duration:seconds},destination)
  assert.ok(url && !decodeURIComponent(url).includes(text.slice(0,10)))
  const id = new URL(url,origin).searchParams.get('pedido')
  const props = {id,reducedFrom:server&&(!paid||stale)?String(seconds):undefined,initialViralPrompt:'',initialUserId:'u1',initialChipSeed:.5,refusalNotice:null,kineo1Visible:null,fluxoA:true,seedance15:true}
  const account = {credits:balance,balance,plan:'free',hasPaid:false,isStarter:false,isCreator:false,isStudio:false,entitlementsResolved:true,entitlementTier:'free',filmsDelivered:0,trialActive:true,seedance15:true,kineo1:false}
  const t = await tela(pessoa(balance),path,props,url,p=>{
    if (!paid && p.endsWith('/credits')) return [account]
    if (!paid && p==='/api/me/plan') return [{plan:'free'}]
    if (p==='/api/compose/active') return [{state:'none'}]
    if ([ESCRITOR,ANALISE,FILMES].includes(p)) return [{error:'Offline test stop'},422]
  },change,memory)
  t.fala()
  try {
    const actions=()=>t.pedidos.filter(([p])=>[ESCRITOR,ANALISE,FILMES].includes(p))
    const short=()=>t.botao(/Make the 15-second version/)
    if (!verbatim || (paid && !stale && seconds !== 15) || text===IDEIA) {
      assert.ok(!short())
      assert.equal(actions()[0]?.[0],verbatim?ANALISE:ESCRITOR,'no extra step')
      return
    }
    if (server && !plans && !change && !paid && !edit) photo(t,'film')
    assert.equal(actions().length,0,'no rewriting before consent')
    assert.ok(short(),'short version option')
    assert.match(t.texto(t.acha((_,tag)=>tag==='main')[0]),/rewrite/i)
    const full=t.botao(/See plans for the full script/)
    const backToEditor=t.botao(/^Edit idea$/)
    assert.ok(backToEditor,'Edit idea missing')
    const longer=t.botao(/^Make it \d+ s · \d+ credits$/)
    assert.equal(!!full,!paid,'offer plans only when needed')
    assert.equal(!!longer,paid,'offer the duration covered by the balance')
    if (paid && text !== LONGA) {
      assert.match(t.texto(longer),balance===18 ? /Make it 30 s · 18 credits/ : /Make it 60 s/)
      await t.clica(longer)
      assert.equal(actions().length,0)
      assert.ok(t.classe('rl-ir'), 'review the first part')
    } else if (edit) {
      await t.clica(backToEditor)
      assert.equal(actions().length,0)
      const dest=new URL(t.idas.at(-1),origin)
      assert.equal(dest.pathname,'/create/film')
      assert.ok(!decodeURIComponent(dest.href).includes('lighthouse'))
      const saved=load('lib/create/libraryFilmDraft').peekFilmDraft('u1',dest.searchParams.get('checkout_return'))
      assert.deepEqual([saved?.text,saved?.duration,saved?.verbatim,saved?.aspect],[LONGA,seconds,true,draft.aspect])
    } else if (paid && !plans) {
      const target=Number(t.texto(longer).match(/\d+/)[0])
      assert.ok(target>15)
      await t.clica(longer)
      await t.clica(longer)
      assert.equal(t.de(ESCRITOR).length,0)
      assert.equal(t.de(ANALISE).length,1)
      assert.deepEqual(t.de(ANALISE)[0],{prompt:LONGA,duration:target,language:'en',scriptMode:'verbatim'})
      assert.ok(!decodeURIComponent(window.location.href).includes('lighthouse'))
    } else if (plans && !paid) {
      await t.clica(full)
      assert.equal(actions().length,0)
      const dest=new URL(t.idas.at(-1),origin)
      assert.equal(dest.pathname,'/pricing')
      assert.ok(!decodeURIComponent(dest.href).includes('lighthouse'))
      const back=load('lib/create/editorAttemptClient').purchasedEditorHref(dest.searchParams,'u1')
      const ref=new URL(back,origin).searchParams.get('checkout_return')
      const saved=load('lib/create/libraryFilmDraft').peekFilmDraft('u1',ref)
      assert.deepEqual([saved?.text,saved?.duration,saved?.verbatim,saved?.aspect],[LONGA,seconds,true,draft.aspect])
    } else {
      const action=short()
      await t.clica(action)
      await t.clica(action)
      assert.equal(t.de(ESCRITOR).length,1)
      assert.equal(t.de(ESCRITOR)[0].targetSeconds,15)
      assert.equal(t.de(ESCRITOR)[0].topic,LONGA)
    }
  } finally { await t.aba.desmontar() }
}

const old = {character:'nori',idea:'My wolf follows a yellow kite over the hills.',ideaId:null,language:'en',duration:35,captions:true}
async function watch(change,character='otto',tabOnly=false) {
  const href=load('lib/home/twoDoorsShowcase').showcaseEditorHref('cartoon',true,{character})
  const session=tabOnly
    ? [['kineo:ideia-da-aba',JSON.stringify({tela:'cartoon',texto:old.idea,ajustes:old,dono:'u1',em:Date.now()})]]
    : [['kineo:visitante:desenho:v1:u1',JSON.stringify({t:Date.now(),dados:old})]]
  const open=(url,data)=>tela(pessoa(150),DESENHO,{accountId:'u1',fluxoA:true,personagemInicial:new URL(url,origin).searchParams.get('character')??undefined},url,p=>p==='/api/kids-venda/status'?[{cartoon_plan:true}]:null,change,data)
  const t=await open(href,session)
  t.fala()
  try {
    const field=()=>t.acha((_,type)=>type==='textarea')[0]?.props.value
    assert.ok(!field()?.includes(old.idea),'selected character wins')
    assert.ok(t.texto(t.acha((_,tag)=>tag==='main')[0]).includes(character==='otto'?'Otto':'Leo'),'selected cast')
    if(!change && character==='otto' && !tabOnly)photo(t,'cartoon')
    const restore=t.botao(/Restore previous draft/)
    assert.ok(restore,'one-tap return')
    assert.equal(sessionStorage.getItem(session[0][0]),session[0][1])
    await t.clica(restore)
    assert.equal(field(),old.idea,'previous text')
    assert.ok(t.texto(t.acha((_,tag)=>tag==='main')[0]).includes('Nori'),'previous character')
    assert.ok(!t.botao(/Restore previous draft/))
  } finally {await t.aba.desmontar()}
}
for (const [item,check] of [[5,generate],['Edit idea',()=>generate({edit:true})],['subscriber',()=>generate({paid:true,stale:true})],[9,()=>watch()]]) {
  try { await check(); console.log('PASS',item) }
  catch(e) {console.error(item,e);process.exitCode=1}
}
function checkLabels() {
  const {INTERFACE_LANGUAGE_OPTIONS} = load('lib/ui/interfaceLanguage')
  const labels = new Set(), retries = new Set()
  for (const lang of [...INTERFACE_LANGUAGE_OPTIONS.map(x=>x.code),'he']) {
    const {ShortScriptChoice} = loader({'@/components/InterfaceLanguage':{useInterfaceLanguage:()=>lang}})('components/fluxoA/ShortScriptChoice')
    const full = renderToStaticMarkup(React.createElement(ShortScriptChoice,{longer:{segundos:35,creditos:27}}))
    const plans = renderToStaticMarkup(React.createElement(ShortScriptChoice,{longer:null}))
    assert.equal((full.match(/<button/g)||[]).length,3)
    assert.equal((plans.match(/<button/g)||[]).length,3)
    assert.ok(full.includes('35') && full.includes('27') && !full.includes('{'))
    const edit = [...full.matchAll(/<button[^>]*>([^<]+)<\/button>/g)].at(-1)[1]
    assert.ok(plans.includes(edit))
    labels.add(edit)
    retries.add(load('lib/growth/portaCopy2912').portaCopy(lang).retryScenes)
  }
  assert.equal(labels.size,17)
  assert.equal(retries.size,17)
}
if(!process.exitCode) {
  checkLabels()
  const over = {paid:true,seconds:15,text:LONGA.repeat(6)}
  await generate(over)
  await generate({...over,balance:18})
  await generate({balance:18})
  await assert.rejects(generate({balance:18,change:['free',GERADOR,'paid && credits !== null ? medirRoteiro','credits !== null ? medirRoteiro']}),/offer plans/)
  await assert.rejects(generate({...over,change:['long',GERADOR,'fit && fit.segundos > SEEDANCE_SHORT_SECONDS',"fit?.tipo === 'sobe' && fit.segundos > SEEDANCE_SHORT_SECONDS"]}),/offer plans/)
  await generate({plans:true})
  await generate({plans:true,seconds:60})
  await generate({server:false})
  await generate({verbatim:false})
  await generate({paid:true})
  await generate({paid:true,stale:true,plans:true})
  await generate({paid:true,seconds:15,server:false})
  await generate({paid:true,stale:true,edit:true})
  await assert.rejects(generate({paid:true,stale:true,change:['skip subscriber consent',GERADOR,'if (needsShortConsent)',"if (needsShortConsent && activationAccountStatus !== 'paid')"]}),/no rewriting before consent/)
  await generate({text:IDEIA})
  await watch(undefined,'leo')
  await watch(undefined,'otto',true)
  await assert.rejects(generate({change:['skip consent',GERADOR,'if (needsShortConsent)', 'if (false)']}),/no rewriting before consent/)
  await assert.rejects(watch(['ignore explicit cast',EDITOR,'if (explicitHomeCast)', 'if (false)'],'leo'),/selected character wins/)
  console.log('PASS shortcuts, plans, explicit choice, mutants 5 and 9')
}
