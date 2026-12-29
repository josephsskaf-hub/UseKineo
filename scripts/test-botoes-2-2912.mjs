import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pessoa, tela, FILMES, ANALISE, ESCRITOR } from './test-support/pessoa-na-tela-2712.mjs'

const origin = 'https://kineo.invalid'
const storage = new Map(), tab = {
  getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)
}
const document = {}, local = new Map()
const m = createOfflineLoader({globals:{ window:{location:{origin},sessionStorage:tab}, sessionStorage:tab,
  document, localStorage:{getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},crypto:{randomUUID} }})
const {sendFilmRequest,readFilmRequest,routingOptions} = m('lib/create/pedidoNaAba2912.ts')
const {editorForDraft,peekFilmDraft,takeLibraryFilmDraft,leaveFilmForLibrary}=m('lib/create/libraryFilmDraft.ts')
const {pedidoDoStudioSimples}=m('lib/growth/studioSimples.ts')
const {guardarIdeiaDoFilme,lerIdeiaDoFilme}=m('lib/create/ideiaPorFilme2912.ts')
const {filmCheckoutAttempt,freeFilmAfterCheckout}=m('lib/create/editorAttemptClient.ts')
const owner='u1'
const sample = {text:'Á'.repeat(2990)+' órbita 🌈!',duration:35,engine:'seedance',aspect:'16:9',language:'es',verbatim:false,
  dialogue:null,look:'anime',camera:'orbit',hd1080:true,linguaEscolhida:true}
const input = {...sample,text:'á'.repeat(2000)+' end 12345'}
const params = url => new URL(url,origin).searchParams
function dispatch(draft){
  return sendFilmRequest(owner,draft,pedidoDoStudioSimples({texto:draft.text+'\n\n[camera: orbit]',duracao:draft.duration,
    motor:draft.engine,formato:draft.aspect,lingua:draft.language,palavraPorPalavra:draft.verbatim,campanha:'studio_simple',
    look:draft.look,publicFilm:true,hd1080:draft.hd1080}))
}
const route = dispatch(input)
assert.match(route,/^\/studio\/create\?studio=1&autoanalyze=1&pedido=[a-f0-9-]{36}$/)
assert.doesNotMatch(document.cookie,/12345|camera|orbit|%C3|u1/)
const hints = routingOptions(document.cookie.split(';')[0].split('=')[1])
assert.equal(hints.duration,'35')
assert.equal(hints.engine,'seedance')
const id=params(route).get('pedido')
assert.deepEqual({...readFilmRequest(owner,id).draft},input)
assert.equal(readFilmRequest('wrong',id),null)
assert.equal(readFilmRequest(owner,randomUUID()),null)
const saved = [...storage]
dispatch(sample)
assert.deepEqual({...readFilmRequest(owner,id).draft},input,'a later submission cannot replace this one')
const ref=params(editorForDraft(owner,sample)).get('checkout_return')
assert.equal(peekFilmDraft('wrong',ref),null)
assert.deepEqual({...takeLibraryFilmDraft(owner,ref)},sample)
const stale = params(dispatch(sample)).get('pedido')
const key='kineo:film-library-return:v1:checkout:'+stale
storage.set(key,JSON.stringify({...JSON.parse(storage.get(key)),at:Date.now()-3_600_000}))
assert.equal(readFilmRequest(owner,stale),null)
const ticket=randomUUID()
leaveFilmForLibrary(owner,sample,ticket)
const q = new URLSearchParams({editor_attempt:filmCheckoutAttempt(owner,ticket)})
const base='/create/film?engine=seedance&duration=15'
const path=freeFilmAfterCheckout(q,owner,15,base)
const free=peekFilmDraft(owner,params(path).get('checkout_return'))
assert.equal(free.text,sample.text)
assert.equal(free.duration,15)
assert.equal(free.hd1080,undefined)
assert.equal(free.camera,'orbit')
assert.deepEqual({...peekFilmDraft(owner,ticket)},sample,'paid original unchanged')
assert.equal(freeFilmAfterCheckout(q,'other',15,base),base)
const generation=randomUUID()
assert.ok(guardarIdeiaDoFilme(owner,generation,sample))
guardarIdeiaDoFilme(owner,generation,input)
assert.deepEqual({...lerIdeiaDoFilme(owner,generation)},sample,'retry cannot overwrite A')
assert.equal(lerIdeiaDoFilme('wrong',generation),null)
assert.doesNotMatch(m('lib/create/fluxoDoFilme.ts').rotaDeMudarIdeia(null,sample.text),/prompt|%C3/)
assert.doesNotMatch(readFileSync('app/checkout/cancelled/page.tsx','utf8'),/studio\/create\?engine=/)
assert.match(readFileSync('app/(dashboard)/studio/create/page.tsx','utf8'),/id && !user.*encodeURIComponent\(editor\)/)

// Submit a real local request, expire auth mid-analysis and inspect the editable destination.
const page=await tela(pessoa(150),'app/(dashboard)/studio/create/PedidoLocal.tsx',
  {id,initialUserId:owner,fluxoA:true,seedance15:true,filmLook:'anime',publicLookEntry:true},route,
  p=>p==='/api/compose/active'?[{state:'none'}]:[ESCRITOR,ANALISE].includes(p)?[{error:'expired'},401]:null,
  null,saved)
page.fala()
await page.ate(()=>page.idas.length,'login after 401')
assert.equal(page.de(FILMES).length,0)
const login=page.idas[0]
assert.match(login,/^\/login\?redirect=/)
const dest=params(login).get('redirect')
assert.match(dest,/^\/create\/film\?checkout_return=[a-f0-9-]{36}$/)
assert.deepEqual({...page.aba.m('lib/create/libraryFilmDraft').peekFilmDraft(owner,params(dest).get('checkout_return'))},input)
const session=[...page.aba.log.sessao]
await page.aba.desmontar()
const editor=await tela(pessoa(150),'components/create/StudioNaMoldura.tsx',{entry:m('lib/create/publicEditor.ts').filmEntry({},false,true),
  caixaNova:true,fluxoA:true,showFilmStyle:true,motor:'seedance',campanha:'create_film',ideiaInicial:''},dest,()=>null,null,session)
editor.fala()
assert.equal(editor.acha(p=>p.id==='cx-ideia')[0].props.value,input.text)
assert.equal(editor.de(FILMES).length,0)
await editor.aba.desmontar()
console.log('PASS complete order, free film, owner, expiry, library, failed film, login and first editable field')
const { testarEspera2912 } = await import('./test-support/espera-botoes-2912.mjs')
await testarEspera2912()
process.exit(0)
