// Offline. PLAYWRIGHT_CORE may point to a local installation. FOTOS_0201 is optional.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const require = createRequire(import.meta.url)
const read = file => readFileSync(file,'utf8').replaceAll('\r','')
const id = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
const actor = 'synthetic'
const scenes = ['At midnight, the lighthouse went dark. Then the sea lit up.', 'A tiny boat answered.', 'The keeper waved.']
const draft = { id, actor, line: 'At midnight, the lighthouse went dark.' }
const route = 'app/api/library/written-film/route.ts'
const gate = 'lib/library/roteiroPronto0201.ts'
const gen = read('app/(dashboard)/generate/GenerateClient.tsx')
assert.equal(gen.split('earlyNotify={renderEarlyNotice}').length, 3)
assert.match(gen,/earlyNotice = newWait && esperaAtiva3112\(internalWait3112, AVISO_DESDE_O_COMECO_0201\)/)
assert.match(gen,/pushOnly: earlyNotice/)
assert.match(read('app/film-complete/page.tsx'), /currentStatus.second.scenes.map[\s\S]{0,200}<FilmPlanComparison key=\{oferta.intentId\} second/)
assert.match(read('app/api/events/route.ts'), /'film15_full_intent'/)
const load = createOfflineLoader()
const labels = load('lib/ui/esperaVolta0201.ts').esperaVoltaCopy
assert.deepEqual(Object.keys(labels), Object.keys(JSON.parse(read('lib/ui/espera3112.json'))))
const price = load('lib/growth/portaOferta2912.ts').portaOferta('usd','standard',0,'segundo')
const terms = Object.fromEntries(Object.keys(labels).map(l => [l,load('lib/growth/portaCopy2912.ts').portaCopy(l)]))
const server = read('lib/filmComplete/server.ts')
const canCheckout = server.slice(server.indexOf('const CLOCK_SKEW_MS'),server.indexOf('/**',server.indexOf('const CLOCK_SKEW_MS')))
const summary = read('lib/filmComplete/secondFilm0101.ts').split('export function secondSummary')[1].split('type Reason')[0]
async function proof(change) {
  async function get(test={}) {
    const owner = { id: actor, email:test.outside?'outside':'house', email_confirmed_at:'yes', banned_until:test.banned?'2099-01-01T00:00:00Z':null }
    const db = { from(table) {
      const filters = {}
      return {select(){return this},eq(k,v){filters[k]=v;return this},order(){return this},limit(){return this},
        maybeSingle:async()=>({ data:table==='profiles' ? {plan:'free',has_paid:!!test.paid} :
          filters.user_id===actor && filters.name==='film15_full_intent' && filters.path==='/api/film-complete/second' &&
          filters['metadata->>surface']==='second_film' ? {id} : null }) }
    } }
    const mocks = {
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:owner}})}})},
      '@/lib/internalAccounts':{contaDaCasaExata:s=>s==='house'},
      '@/lib/contentPolicy/sexualContent':{decideSexualContentRefusal:()=>({refuse:!!test.unsafe})},
    }
    const offline = createOfflineLoader({globals:{Response},mocks,source:(file,s)=>{
      if (file==='lib/filmComplete/server.ts') return "function text(x){return x || ''}\n"+canCheckout
      if (file==='lib/filmComplete/secondFilm0101.ts') return 'const CENAS_NOVAS=3;export function secondSummary'+summary
      return change && change[0]===file ? s.replace(change[1],change[2]) : s
    }})
    const module = offline('lib/filmComplete/server.ts')
    module.filmCompleteAdmin=()=>db
    module.loadFilmCompleteIntent=async (d,a,i)=>a===actor && i===id ? {
      id, userId:test.foreign?'foreign':actor, topic:'The last light', script:scenes.join(' '),
      metadata:{surface:test.other?'other':'second_film',second_title:'Beacon',preview_scenes:scenes,
        created_at:'2026-12-31',state:test.done?'completed':'awaiting_payment',preview_refused:test.refused}
    }:null
    const res = await offline(route).GET()
    assert.equal(res.headers.get('cache-control'),'private, no-store')
    return (await res.json()).draft
  }
  assert.deepEqual(await get(),draft)
  for (const key of ['outside','banned','foreign','paid','done','other','unsafe','refused']) assert.equal(await get({[key]:true}),null,key)
}
await proof()
for(const change of [
  [gate,"'internal' as","'public' as"],[route,".eq('user_id', user.id)",""],[route,'!canCheckoutFilm(order, user.id)','false'],
  [route,'order.metadata.preview_refused','false'],[route,'.refuse)', '.ignored)'],[route,'line })','line: first })']
]) {
  assert.ok(read(change[0]).includes(change[1]))
  await assert.rejects(proof(change),assert.AssertionError)
}
console.log('Server, account, moderation, order, opening line + six mutants OK')
if(process.argv.includes('--server'))process.exit(0)

const { chromium }=require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const { loader }=require('../docs/recreate-0911/test-recreate.cjs')
const h=React.createElement
const assets={}
const asset=p=>assets[p]??=existsSync(p)?readFileSync(p):execFileSync('git',['show','HEAD:'+p],{maxBuffer:8e6,windowsHide:true})
const photo='/home-zero/astronauta-p.webp'
const shell=loader({
  'next/link':({href,children,prefetch,...rest})=>h('a',{href,...rest},children),
  'next/navigation':{useRouter:()=>({}),usePathname:()=>'/library',useSearchParams:()=>new URLSearchParams()},
  '@/components/AccountActorContext':{useAccountActor:()=>actor},
  './WrittenFilm0201':()=>h('div',{id:'slot'}),
})('components/library/LibraryCinema0912').default
const films=[{id,title:'Beyond the blue', topic:'A journey beyond the moon',video_url:'https://example.test/f.mp4',thumbnail_url:photo,
  status:'completed',quality_mode:'cinematic_ai',duration:15,created_at:'2027-01-01T11:00:00Z',cartoon:null,shelfStyle:'Film'}]
const library=renderToStaticMarkup(h(shell,{ownerId:actor,films,episode2:null,writtenEnabled:true}))
assert.ok(library.includes('id="slot"'))
const surveyTest=process.argv.includes('--pergunta')
const files={
  './Pergunta0201':'components/premiere/Pergunta0201.tsx',
  '@/lib/growth/pergunta0201':'lib/growth/pergunta0201.ts','./checkoutSaida3011':'lib/growth/checkoutSaida3011.ts',
  '@/lib/ui/pergunta0201':'lib/ui/pergunta0201.ts',report:'components/admin/painel/PerguntasIA0201.tsx',
  './scriptParser':'lib/scriptParser.ts','@/lib/storyboard3112':'lib/storyboard3112.ts','./renderWaitCopy':'lib/renderWaitCopy.ts',
  '@/lib/espera3112':'lib/espera3112.ts','@/lib/growth/filmeProntoAviso0912':'lib/growth/filmeProntoAviso0912.ts',
  '@/components/fluxoA/Espera3112':'components/fluxoA/Espera3112.tsx','@/lib/ui/esperaVolta0201':'lib/ui/esperaVolta0201.ts',
  '@/components/KineoBolt':'components/KineoBolt.tsx','./Palco':'components/fluxoA/Palco.tsx',frame:'components/fluxoA/FilmeReal.tsx',
  stage:'components/premiere/Premiere.tsx',beacon:'components/video/useReadyBeacon.ts',
  card:'components/library/WrittenFilm0201.tsx','@/lib/growth/filmComplete':'lib/growth/filmComplete.ts',
}
const bundle=Object.fromEntries(Object.entries(files).map(([key,fileName])=>[key,ts.transpileModule(read(fileName),{fileName,compilerOptions:{
  target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText]))
const css=['components/admin/painel/perguntasIA0201.css','app/globals.css','app/appearance.css','app/recreate/recreate.css','components/create/create.css',
  'components/create/caixa-nova.css','components/create/estudio-cinema.css','components/fluxoA/fluxoA.css',
  'components/fluxoA/filmeReal.css','components/fluxoA/espera3112.css','components/library/libraryCinema0912.css','components/library/libraryA.css']
  .map(read).join('\n').replace(/@import[^;]+;/g,'')
const react=['react','react-dom'].map(p=>read('node_modules/'+p+'/umd/'+p+'.production.min.js')).join('\n')
function mount({bundle,actor,price,terms,mode,before,lang,permission,touched,mail,survey,photo}) {
  const h=React.createElement
  window.events=[];window.calls=0;window.subs=0;window.chimes=0;window.system=0;window.now=0
  const base=Date.now()
  Date.now=()=>base+window.now*1000
  window.hiddenTest=false
  Object.defineProperty(document,'hidden',{get:()=>window.hiddenTest})
  Object.defineProperty(navigator,'userActivation',{value:{hasBeenActive:touched}})
  Object.defineProperty(navigator,'permissions',{value:null})
  window.AudioContext=class {constructor(){chimes++}resume(){return Promise.resolve()}createOscillator(){throw Error('mock')}}
  window.Notification=class {static permission=permission;static async requestPermission(){calls++;return this.permission='granted'}constructor(){system++}}
  if(permission==='unsupported')delete window.Notification
  const modules={
    react:React,'next/link':'a','@/components/InterfaceLanguage':{useInterfaceLanguage:()=>lang},
    '@/components/NaLingua':{useNaLingua:()=>x=>x},'./useFluxoCopy':{useFluxoCopy:()=>x=>x,comNumeros:(_,s)=>s},
    '@/lib/videoDownload':{aparelhoIOS:()=>permission==='ios'},
    '@/lib/analytics':{trackEvent:async(name,data)=>events.push({name,...data}),trackClosedEvent:async()=>{}},
    '@/lib/inscricaoDoAviso2712':{podeInscrever2712:()=>!!window.Notification,inscreverAviso2712:async()=>{subs++;return true}},
    '@/lib/siteNovoContext':{useSiteNovoActive:()=>false},'@/components/homeZero/emCena':{useMovimento:()=>false},
    './luz':{useLuzDoFilme:()=>'#ff934e'},'./premiere.module.css':{__esModule:true,default:{}},
    '@/lib/growth/filmReturn0101':{nativeFilmApp:()=>false},'@/lib/growth/portaCopy2912':{portaCopy:l=>terms[l]},
    '@/lib/growth/portaOferta2912':{portaOferta:()=>price},'@/lib/credits/regraNaTela2701':{useRegraDaCompra:()=>'segundo'},
    '@/components/growth/useSameFilmQuote':{useSameFilmQuote:()=>({confirmed:true,currency:'usd',remaining:()=>0})},
  }
  function get(k){
    if(!bundle[k]||modules[k])return modules[k]||{}
    const exports=modules[k]={}
    Function('require','exports',bundle[k])(get,exports)
    return exports
  }
  const root=ReactDOM.createRoot(document.querySelector('#slot'))
  if(mode==='admin'){
    if(!before)root.render(h(get('report').default))
    return
  }
  if(mode==='library') {
    if(!before)root.render(h(get('card').default,{actor}))
    return
  }
  if(survey && before)get('@/lib/growth/pergunta0201').PERGUNTA_DA_IA_0201='off'
  window.language=value=>{lang=value;window.step(3)}
  const {PremiereStage,PremiereNotify}=get('stage')
  const {Espera3112,useReadyTitle3112}=get('@/components/fluxoA/Espera3112')
  const {TopoDoFilme,SalaDoFilme}=get('frame')
  const {useReadyBeacon}=get('beacon')
  function App({step}) {
    useReadyBeacon(step===2,undefined,undefined,{som:true,steady:true,pushOnly:true})
    useReadyTitle3112(step===2)
    if(step===2)return h('div',null,'Ready')
    const wait={id:'test-film',start:base,script:'At midnight, the lighthouse went dark. Then the sea lit up.',
      duration:15,motor:'standard',pending:true,sent:false,normal:170,retry:false}
    const earlyNotify=before && !survey?undefined:(id,start,photoSeen)=>h(PremiereNotify,{surface:'film',steady:true,timing:{id,start,email:mail,actor:survey && !before?actor:undefined,photoSeen}})
    const stage=step===0?h(Espera3112,{wait,surface:'film',photos:[],earlyNotify})
      :h(PremiereStage,{surface:'film',items:[],layout:'fluxo',wait3112:wait,earlyNotify,notify:false,fotos:survey && step===3?[{cena:1,url:photo}]:[]})
    return h('main',{className:'fluxo-filme render-workspace','data-fluxo-a-filme':'filming'},
      h(TopoDoFilme,{passo:'Filming'}),h(SalaDoFilme,null,stage))
  }
  window.step=n=>ReactDOM.flushSync(()=>root.render(h(App,{step:n})))
  window.step(survey?1:0)
}
const browser=await chromium.launch({channel:'msedge',args:['--disable-background-networking']})
const out=process.env.FOTOS_0201
const pairs=[]
if(out)mkdirSync(out,{recursive:true})
try {
  const page=await browser.newPage({reducedMotion:'reduce'})
  page.setDefaultTimeout(6000)
  const errors=[],requests=[]
  let response=draft
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>{
    const path=new URL(r.request().url()).pathname
    if(path==='/api/library/written-film')return r.fulfill({json:{draft:response}})
    if(path===photo)return r.fulfill({body:asset('public'+photo),contentType:'image/webp'})
    if(path==='/font')return r.fulfill({body:asset('public/fonts/manrope-v23/latin.woff2'),contentType:'font/woff2'})
    if(path.startsWith('/api/') || path==='/film-complete')requests.push(r.request().url())
    if(r.request().isNavigationRequest())return r.fulfill({contentType:'text/html',body:'<!doctype html><html data-theme="dark"><body></body></html>'})
    return r.abort()
  })
  async function show(mode,options={}) {
    await page.goto('https://example.test/'+mode)
    await page.addStyleTag({content:css+'\n@font-face{font-family:Manrope;font-weight:200 800;src:url(/font)}*{box-sizing:border-box}body{margin:0;background:#050607;color:white;font-family:Manrope,Arial}button,a{color:inherit}*{animation:none!important;transition:none!important}'})
    await page.evaluate(html=>document.body.innerHTML=html,mode==='library'?'<div data-dashboard-moldura><div data-create-moldura="topo"></div><main>'+library+'</main></div>':'<div id="slot"></div>')
    await page.addScriptTag({content:react})
    await page.evaluate(mount,{bundle,actor,price,terms,mode,survey:surveyTest,photo,lang:'en',permission:'default',touched:true,mail:true,...options})
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
    assert.deepEqual(errors,[])
  }
  const invite=page.locator('[data-notify-invite]')
  const card=page.locator('.la-written')
  if(surveyTest) {
    const {testBrowser}=await import('./test-support/pergunta0201.mjs')
    await testBrowser({page,show,invite,errors,files,bundle,read})
  } else {
  for(const width of [390,1920]) {
    await page.setViewportSize({width,height:width===390?844:1080})
    for(const mode of ['espera','library']) {
      const images=[]
      for(const before of [true,false]){
        if (page.url().startsWith('https://')) await page.evaluate(()=>sessionStorage.clear())
        await show(mode,{before})
        if(!before)await (mode==='library'?card:invite).waitFor()
        if(out) {
          const data=await page.screenshot({path:join(out,mode+'-'+width+(before?'-antes':'')+'.png')})
          images.push('<figure><figcaption>'+(before?'Antes':'Depois')+'</figcaption><img src="data:image/png;base64,'+data.toString('base64')+'"></figure>')
        }
      }
      if(out)pairs.push('<h2>'+mode+' · '+width+' px</h2><section>'+images.join('')+'</section>')
      if(mode==='espera'){
        assert.equal(await page.evaluate(()=>calls),0)
        const pos=await page.locator('.ew-frame').boundingBox()
        await page.evaluate(()=>{now=4;step(1)})
        await invite.waitFor()
        await invite.locator('button').first().click()
        await page.locator('.ew-enabled').waitFor()
        assert.deepEqual(await page.locator('.ew-frame').boundingBox(),pos)
        assert.deepEqual(await page.evaluate(()=>[calls,subs,events.filter(e=>['premiere_notify_shown','premiere_notify_opted'].includes(e.name)).map(e=>[e.name,e.seconds])]),[1,1,[['premiere_notify_shown',0],['premiere_notify_opted',4]]])
        await page.evaluate(()=>{hiddenTest=true;step(2);step(2)})
        assert.match(await page.title(),/Your film is ready/)
        assert.deepEqual(await page.evaluate(()=>{hiddenTest=false;for(let i=0;i<2;i++)document.dispatchEvent(new Event('visibilitychange'));return [chimes,system,events.filter(e=>e.name==='film_ready_tab_returned').length]}),[1,0,1])
      }else{
        assert.ok((await card.innerText()).includes(price.today))
        assert.equal(await card.locator('p').innerText(),draft.line)
        await card.locator('a').click()
        assert.equal(page.url(),'https://example.test/film-complete?intent='+id)
      }
    }
  }
  assert.ok(requests.every(x=>x==='https://example.test/film-complete?intent='+id))
  if(out)writeFileSync(join(out,'comparacao.html'),'<!doctype html><meta charset=utf-8><style>body{background:#101114;color:white;font:16px system-ui;margin:3vw}section{display:flex;gap:20px}figure{margin:0;max-width:48%}img{max-width:100%;margin-top:8px}</style>'+pairs.join(''))
  await page.setViewportSize({width:390,height:844})
  await page.evaluate(()=>sessionStorage.clear())
  for (const [module,from,to,symptom] of [
    ['@/components/fluxoA/Espera3112','earlyNotify(id, memory.start, photoSeen)','wait.pending ? null : earlyNotify(id, memory.start, photoSeen)','hidden'],
    ['stage',"trackEvent('premiere_notify_shown'", "trackEvent('ignored'",'unmeasured'],
    ['beacon',"!opcoes.pushOnly && 'Notification'", "'Notification'",'duplicate'],
    ['beacon','if (!document.hidden) return','if (false) return','foreground'],
  ]) {
    const fileName=files[module], src=read(fileName)
    assert.ok(src.includes(from))
    const mutated=ts.transpileModule(src.replace(from,to),{fileName,compilerOptions:{
      target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText
    await show('espera',{bundle:{...bundle,[module]:mutated}})
    await assert.rejects(async()=>{
      assert.equal(await invite.count(),1,'hidden')
      assert.equal(await page.evaluate(()=>events.filter(e=>e.name==='premiere_notify_shown').length),1,'unmeasured')
      await page.evaluate(hidden=>{hiddenTest=hidden;Notification.permission='granted';step(2)},symptom!=='foreground')
      assert.equal(await page.evaluate(()=>system),0,'duplicate')
      if(symptom==='foreground')assert.equal(await page.evaluate(()=>chimes),0,'foreground')
    },new RegExp(symptom))
    await page.evaluate(()=>sessionStorage.clear())
  }
  console.log('Four notice mutants detected')
  for (const [lang,copy] of Object.entries(labels)) {
    await show('espera',{lang})
    assert.equal(await invite.locator('button').first().textContent(),copy.notify)
    assert.ok(await invite.evaluate(node=>{
      const r=node.getBoundingClientRect()
      return r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight
    }),lang+' notice out of view')
    await show('library',{lang})
    assert.equal(await card.locator('h2').textContent(),copy.written)
    assert.equal(await card.locator('a').textContent(),copy.review)
    assert.ok(await card.evaluate(node=>node.scrollWidth<=node.clientWidth),lang+' card overflow')
  }
  console.log('Mobile notice and card OK in all catalog languages')
  await show('espera',{permission:'unsupported',mail:false,touched:false})
  assert.equal(await page.locator('.ew-fallback').innerText(),labels.en.tab)
  assert.equal(await page.evaluate(()=>{hiddenTest=true;step(2);return chimes}),0)
  await show('espera',{permission:'denied'})
  assert.match(await page.locator('.ew-fallback').innerText(),/email/)
  await show('espera',{permission:'ios'})
  assert.equal(await invite.count(),0)
  assert.match(await page.locator('.ew-fallback').innerText(),/email/)
  await show('espera')
  await invite.locator('button').last().click()
  await page.evaluate(()=>step(1))
  assert.equal(await invite.count(),0)
  assert.equal(await page.evaluate(()=>calls),0)
  await show('library')
  await card.locator('button').click()
  await show('library')
  assert.equal(await card.count(),0)
  response={...draft,actor:'other',id:'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb'}
  await show('library')
  assert.equal(await card.count(),0)
  assert.deepEqual(errors,[])
  console.log('Edge: invitation, permission, remount, title, chime, return, dismissal, owner, price, link OK')
  }
} finally {await browser.close()}
