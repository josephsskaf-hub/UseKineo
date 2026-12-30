// Edge sem janela. React de produção, HTML do ReactDOMServer e componentes da árvore local.
// Só dados de ensaio. Não inicia Next nem lê ambiente do app. Executar na raiz com Node 22+.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join, posix } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const require = createRequire(import.meta.url)
const windows = process.platform === 'win32'
const swc = require(windows ? '@next/swc-win32-x64-msvc' : '@next/swc-linux-x64-gnu')
const read = path => readFileSync(path, 'utf8')
const base = execFileSync('git', ['show','66d4ad493:lib/tradutor2912.ts'], {encoding:'utf8'}).split('\x60').at(-2)
const guard = createOfflineLoader()('lib/tradutor2912.ts')
const atual = guard.TRADUTOR_2912 + ';\n' + guard.DOM_3012
const screens = {
  '/studio/create': ['app/(dashboard)/studio/create/PedidoLocal', {initialUserId:'owner', seedance15:true, kineo1Visible:true, initialVoiceMode:'characters'}],
  '/': ['app/KineoLanding', { initialUser:null, siteNovoActive:true }],
  '/create/film': ['components/create/StudioNaMoldura', { caixaNova:true, motor:'seedance', campanha:'' }],
  '/create/cartoon': ['components/create/KidsCartoonNaCaixa', { visitante:true, planSeries:true }],
  '/pricing': ['app/pricing/PricingClient', { initialBilling:'monthly', siteNovoActive:true }],
  '/library': ['components/library/LibraryCinema0912', { films:[], episode2:null }],
  '/login': ['app/(auth)/login/page', {}],
}
assert.match(read('app/layout.tsx'),/kineo-dom".*__html: DOM_3012/)
assert.match(read('components/SiteClient.tsx'),/useEffect\(iniciarProtecao3012, \[\]\)/)
for(const page of ['error','global-error'])assert.match(read('app/'+page+'.tsx'),/recuperarDom3012\(error\)/)
const reloads=[],sent=[],saved=new Map([['pedido','original']])
const globals={location:{pathname:'/studio/create',reload:()=>reloads.push(1)},document:{documentElement:{className:''},querySelector:()=>null},
  sessionStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}}
function boundary(){
  return createOfflineLoader({globals,mocks:{'./analytics':{trackClosedEvent:(...a)=>sent.push(a)}}})('lib/quebra2912.ts')
}
const safari={name:'NotFoundError',message:'The object can not be found here.'}
const firefox={name:'NotFoundError',message:'Node.removeChild: The node to be removed is not a child of this node'}
const first=boundary()
first.recuperarDom3012({name:'TypeError',message:'undefined is not an object'})
first.recuperarDom3012({name:'NotFoundError',message:'media device unavailable'})
assert.equal(reloads.length,0)
for(const e of [safari,firefox,{...firefox,message:'Node.insertBefore: Child to insert before is not a child of this node'}]){
  const b=boundary()
  b.contarQuebra2912('geral',e)
  assert.equal(sent.at(-1)[1].codigo,'dom_trocado')
  b.recuperarDom3012(e)
  assert.equal(reloads.length,1)
}
assert.equal(saved.get('pedido'),'original')
globals.sessionStorage.setItem=()=>{throw Error('privado')}
saved.clear()
boundary().recuperarDom3012(safari)
assert.equal(reloads.length,1)
// O coletor também fecha o evento se alguém enviar texto extra à mão.
const rows=[]
let sorteio=0
const { POST } = createOfflineLoader({
  env:{NEXT_PUBLIC_SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'dummy'},
  globals:{Headers,Math:Object.assign(Object.create(Math),{random:()=>sorteio})},mocks:{
    stripe:{__esModule:true,default:class {}},'@/lib/stripe':{stripe:{}},'../serverEvents':{writeServerEvent:async()=>{}},
    'next/server':{NextResponse:{json:v=>v}},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:null}})}})},
    '@supabase/supabase-js':{createClient:()=>({from:()=>({insert(row){rows.push(row);return {}}})})},
  },
})('app/api/events/route.ts')
const event = operacao=>POST({nextUrl:{hostname:'example.invalid'},headers:new Headers(),
  json:async()=>({name:'dom_break_prevented',path:'/studio/create?prompt=private',session_id:'private',metadata:{operacao,prompt:'private'}})})
assert.equal((await event('private')).stored,false)
for(let i=0;i<10;i++){
  sorteio=i/10
  assert.equal((await event('tirar')).stored,i===0)
}
assert.deepEqual(JSON.parse(JSON.stringify(rows)),[{name:'dom_break_prevented',path:'/studio/create',metadata:{operacao:'tirar'}}])
const modules = new Map()
function collect(key) {
  if (modules.has(key)) return
  const path = key.endsWith('.json') ? key : ['.tsx','.ts','/index.tsx','/index.ts','.json','.js'].map(e=>key+e).find(existsSync)
  if (!path) throw Error(key)
  let src = read(path)
  if (path.endsWith('.json')) return modules.set(key,'module.exports='+src)
  // Dirige os setters reais no lugar das respostas do gerador. O aviso usa a própria
  // função de falha do Studio, inclusive a volta a idle e o portal no body.
  if (path.endsWith('/GenerateClient.tsx')) src = src.replace('const showScriptPreview =', [
    'window.stage = {phase, setPrompt, setPhase, avisarSemDialogo, setSemDialogo, setFinalVideoUrl, structuredScriptRef, setExpandedScript};',
    '  const showScriptPreview =',
  ].join('\n'))
  const opts = { filename:path, jsc:{target:'es2021',parser:{syntax:'typescript',tsx:path.endsWith('tsx')},transform:{react:{runtime:'automatic'}}},module:{type:'commonjs'} }
  const js = swc.transformSync(src,false,Buffer.from(JSON.stringify(opts))).code
  modules.set(key,'')
  const code = js.replace(/\brequire\(["']([^"']+)["'](?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*\)/g,(all,s)=>{
    if (/\.css$/.test(s)) return '({})'
    if (!/^(@\/|\.)/.test(s)) return all
    const name = s.startsWith('@/') ? s.slice(2) : posix.join(posix.dirname(key),s)
    if (!['lib/supabase/client','lib/analytics','components/CargaLocal'].includes(name)) collect(name)
    return 'require('+JSON.stringify(name)+')'
  })
  modules.set(key,code+'\n//# sourceURL='+key+'.js')
}
for (const [name] of Object.values(screens)) collect(name)
collect('lib/quebra2912')
function fixture(sources) {
  const h = React.createElement, noop = ()=>{}, router = {replace:noop,push:noop,prefetch:noop,refresh:noop,back:noop}
  const params = new URLSearchParams()
  const empty = new Proxy(()=>empty,{get:(_,k)=>k==='then'?undefined:empty})
  const supa = {auth:{getUser:async()=>({data:{user:window.route==='/studio/create'?{id:'owner'}:null}}),getSession:async()=>({data:{session:null}}),
    onAuthStateChange:()=>({data:{subscription:{unsubscribe:noop}}})}, from:()=>empty, channel:()=>empty, removeChannel:noop}
  const errors = window.errors = [], events = window.events = []
  const original=console.error
  console.error=(...args)=>{
    for(const arg of args)if(arg?.name==='NotFoundError')errors.push(arg.name+': '+arg.message)
    original.apply(console,args)
  }
  window.onerror = (m,s,l,c,e)=>errors.push(e?.stack||m)
  window.onunhandledrejection = e=>errors.push(e.reason?.stack||String(e.reason))
  window.fetch = async()=>new Response('{"credits":200,"activeRender":null,"annual":{"open":false}}',{status:200,headers:{'Content-Type':'application/json'}})
  window.process = {env:{NODE_ENV:'production'}}
  const dynamic = (loader,nome)=>{
    const key=/require\("([^"]+)"\)/.exec(String(loader))?.[1]
    if(key&&key in sources)return function Loaded(p){const m=window.load(key);return h(m[nome]??m.default,p)}
    return React.lazy(async()=>{const m=await loader();return m.default?m:{default:m}})
  }
  const cache = {
    react:React, 'react-dom':ReactDOM,
    'react/jsx-runtime':{jsx:(t,p,k)=>h(t,{...p,key:k}),jsxs:(t,p,k)=>h(t,{...p,key:k}),Fragment:React.Fragment},
    'next/navigation':{usePathname:()=>window.route,useSearchParams:()=>params,useRouter:()=>router,useParams:()=>({})},
    'next/link':'a','next/image':'img','next/script':()=>null,'next/dynamic':dynamic,'components/CargaLocal':dynamic,
    'lib/supabase/client':{createClient:()=>supa},
    openai:class {},'@supabase/supabase-js':{},'@fal-ai/client':{},
    'lib/analytics':new Proxy({trackClosedEvent:(...a)=>events.push(a)},{get:(t,k)=>t[k]||(()=>Promise.resolve(false))}),
  }
  window.load = function load(key) {
    if (key in cache) return cache[key]
    if (!(key in sources)) throw Error('externo '+key)
    const mod = {exports:cache[key]={}}
    new Function('require','module','exports',sources[key])(load,mod,mod.exports)
    return cache[key]=mod.exports
  }
  window.start = async (path,[name,props])=>{
    window.route=path
    const Page=load(name).default
    function App(){
      React.useEffect(()=>{window.ready=true;load('lib/quebra2912').iniciarProtecao3012?.()},[])
      return h(Page,props)
    }
    const root=document.getElementById('root')
    root.innerHTML=ReactDOMServer.renderToString(h(App))
    await Promise.resolve()
    window.hidratar=()=>{window.tree=ReactDOM.hydrateRoot(root,h(App),{onRecoverableError:e=>errors.push(e.message)})}
  }
}
function trocar(modo='texto'){
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),nodes=[]
  while(w.nextNode()){
    const t=w.currentNode
    if(t.data.trim()&&!t.parentElement.closest('style,script,textarea,noscript,svg,option'))nodes.push(t)
  }
  for(const t of nodes){
    const v='DE '+t.data
    if(modo==='font'){
      const f=document.createElement('font')
      f.appendChild(f.cloneNode()).textContent=v
      t.replaceWith(f)
    }else if(modo==='varios')t.replaceWith('DE ',t.data)
    else t.replaceWith(document.createTextNode(v))
  }
  if(!nodes.length)throw Error('nenhum texto')
  return nodes.length
}
const libs = ['react/umd/react','react-dom/umd/react-dom','react-dom/umd/react-dom-server-legacy.browser'].map(p=>read('node_modules/'+p+'.production.min.js')).join('\n')
const dir = mkdtempSync(join(tmpdir(),'tradutor-3012-'))
writeFileSync(join(dir,'app.js'),libs+'\n;('+fixture+')('+JSON.stringify(Object.fromEntries(modules))+')')
const navegador = windows ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  : ['/usr/bin/microsoft-edge','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>existsSync(p))
assert(navegador,'sem navegador para a prova')
const edge = spawn(navegador,[
  '--headless=new','--no-sandbox','--disable-gpu','--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions',
  '--host-resolver-rules=MAP * ~NOTFOUND','--renderer-process-limit=1','--user-data-dir='+dir,'--remote-debugging-port=0','about:blank'
],{windowsHide:true,stdio:'ignore'})
let socket
try {
  const dev = join(dir,'DevToolsActivePort')
  for(let i=0;i<120&&!existsSync(dev);i++)await wait(100)
  const tabs=await fetch('http://127.0.0.1:'+parseInt(read(dev))+'/json/list').then(r=>r.json())
  socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
  await new Promise(r=>socket.onopen=r)
  let id=0
  const pending=new Map()
  const exceptions=[]
  socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}}
  const send=async(method,params={})=>{
    const res=await new Promise(resolve=>{pending.set(++id,resolve);socket.send(JSON.stringify({id,method,params}))})
    if(res.error)throw Error(res.error.message)
    return res.result
  }
  let contextId
  const isolado=expression=>js(expression,contextId)
  const js=async (expression,contextId)=>{
    const r=await send('Runtime.evaluate',{expression,contextId,awaitPromise:true,returnByValue:true,timeout:10000})
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
    return r.result.value
  }
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
  await send('Runtime.enable')
  await send('Network.enable')
  await send('Network.setBlockedURLs',{urls:['http://*','https://*']})
  // Só o tempo dentro da proteção. Inclui instalação, observador, chamadas
  // nativas envolvidas e primeira ativação. Exclui layout e o render do React.
  function meter() {
    window.cost={install:0,observer:0,dom:0,ready:0}
    window.timed=(key,fn)=>function(...args){
      const start=performance.now()
      try{return fn.apply(this,args)}finally{cost[key]+=performance.now()-start}
    }
    const Native=MutationObserver
    window.MutationObserver=class extends Native{constructor(fn){super(timed('observer',fn))}}
    window.t0=performance.now()
  }
  function endMeter(){
    cost.install=performance.now()-t0
    window.MutationObserver=Object.getPrototypeOf(MutationObserver)
    const p=Node.prototype
    for(const key of ['removeChild','insertBefore'])p[key]=timed('dom',p[key])
    const desc=Object.getOwnPropertyDescriptor(p,'nodeValue')
    Object.defineProperty(p,'nodeValue',{...desc,set:timed('dom',desc.set)})
    if(window.__kineoHidratou)window.__kineoHidratou=timed('ready',window.__kineoHidratou)
  }
  async function open(code,medir=false) {
    if(medir)code='('+meter+')();'+code+';('+endMeter+')()'
    exceptions.length=0
    const file=join(dir,'page'+id+'.html')
    writeFileSync(file,'<!doctype html><html><head><meta charset=utf-8><script>'+code+'</script><script src="app.js"></script></head><body><div id="root"></div></body></html>')
    const url=pathToFileURL(file).href
    await send('Page.navigate',{url})
    for(let i=0;i<120;i++){await wait(30);if(await js('location.href==='+JSON.stringify(url)+'&&!!window.start')){
      const {frameTree}=await send('Page.getFrameTree')
      const world=await send('Page.createIsolatedWorld',{frameId:frameTree.frame.id,worldName:'tradutor'})
      contextId=world.executionContextId
      assert(await isolado('!window.__kineoTradutor && !window.start'))
      await isolado('window.trocar='+trocar+';void 0')
      return
    }}
    throw Error('carregamento')
  }
  async function* contratos(){
    const tick = ()=>Promise.resolve()
    const check=(v,n)=>{if(!v)throw Error(n)}
    const p=document.createElement('button')
    document.body.append(p)
    p.append('Generate ', '35', ' / ', '1')
    const [,price,sep,count]=p.childNodes
    const off=document.createElement('i')
    for(const op of [()=>p.removeChild(off),()=>p.insertBefore(document.createTextNode('a'),off)]){
      let err
      try{op()}catch(e){err=e}
      check(err?.name==='NotFoundError','erro nativo')
    }
    load('lib/quebra2912').iniciarProtecao3012()
    // O vizinho sumiu na tradução: o elemento novo entra assim mesmo, no fim. Perder um aviso ou um botão é pior que a ordem.
    const q=document.createElement('p'),novo=document.createElement('b')
    document.body.append(q)
    q.append('Um',' dois')
    const vizinho=q.lastChild
    yield "document.querySelector('p').lastChild.remove()"
    await tick()
    try{q.insertBefore(novo,vizinho)}catch{}
    check(novo.parentNode===q,'novo entra')
    q.remove()
    yield "document.querySelector('button').childNodes[1].replaceWith('DE 35')"
    price.nodeValue='70'
    check(p.textContent==='Generate 70 / 1','preço síncrono')
    yield "document.querySelector('button').lastChild.replaceWith('DE',' 1')"
    await tick()
    count.nodeValue='2'
    check(p.textContent==='Generate 70 / 2','contagem')
    yield "document.querySelector('button').lastChild.replaceWith('DE 2')"
    await tick()
    count.nodeValue='3'
    check(p.textContent==='Generate 70 / 3','segunda troca')
    p.insertBefore(document.createTextNode('$'),price)
    check(p.textContent==='Generate $70 / 3','posição')
    p.removeChild(price)
    check(p.textContent==='Generate $ / 3','remoção')
    let clicked=false
    p.onclick=()=>{clicked=true}
    yield "const p=document.querySelector('button'),copy=p.cloneNode(true);copy.firstChild.data='Erstellen ';p.replaceWith(copy)"
    await tick()
    document.querySelector('button').click()
    count.nodeValue='4'
    check(clicked&&document.querySelector('button').textContent==='Erstellen $ / 4','cópia')
    yield "document.querySelector('button').childNodes[2].remove()"
    await tick()
    p.insertBefore(document.createTextNode('!'),sep)
    sep.nodeValue='velho'
    p.removeChild(sep)
    check(p.textContent==='Erstellen $4!','oculto')
    check(events.length===1&&JSON.stringify(events[0])===JSON.stringify(['dom_break_prevented',{operacao:'inserir'},'/…']),'evento fechado')
    return true
  }
  async function rodar(fn){
    await js('window.casos=('+fn+')();void 0')
    for(;;){
      const {done,value}=await js('casos.next()')
      if(done)return value
      await isolado(value)
    }
  }
  const custos = new Map()
  async function prova(path,code,antes,medir=false){
    await open(code,true)
    const step=async expression=>{
      if(expression)await js('void ('+expression+')')
      await wait(220)
      const errors=exceptions.concat(await js('window.errors||[location.href]'))
      if(errors.length)throw Error(errors.slice(0,3).join('\n'))
    }
    await js('start('+[path,screens[path]].map(v=>JSON.stringify(v)).join(',')+')')
    if(antes){
      const n=await isolado('trocar('+JSON.stringify(antes)+')')
      if(path==='/')console.log('home',n,'textos antes da hidratação')
    }
    await js('hidratar()')
    await step()
    assert(await js('!!window.ready'))
    if(medir&&code===base)return await js('cost')
    if(code===atual&&!antes){
      assert.deepEqual(await js('events.filter(([name])=>name==="dom_break_prevented")'),[],path+' sem troca')
      const report=await js('cost')
      if(!medir)console.log(path,'detalhe ms',JSON.stringify(report))
      const ms=Object.values(report).reduce((a,b)=>a+b,0)
      if(!custos.has(path))custos.set(path,[])
      custos.get(path).push(ms)
      if(medir)return
    }
    if(code===atual)await isolado('trocar()')
    if(path==='/studio/create'){
      await step("stage.setPrompt('A cat and a dog talk in the park')")
      if(code===atual)await isolado('trocar()')
      await step("stage.setPhase('scripting')")
      assert.equal(await js('stage.phase'),'scripting')
      // Safari também refaz elementos. O React vai desmontar a cortina
      // e abrir o portal, mantendo referências para o elemento anterior.
      await isolado('trocar();const main=document.querySelector("main");main.replaceWith(main.cloneNode(true));void 0')
      await step("stage.avisarSemDialogo('language','script','A cat and a dog talk in the park',15,'ai')")
      assert(await js('stage.phase==="idle"&&!!document.querySelector("body > [data-dialogo-nao-deu]")'))
      await isolado('trocar()')
      await step('stage.setSemDialogo(null)')
      assert(!await js('!!document.querySelector("[data-dialogo-nao-deu]")'))
      for(const phase of ['scripting','script_preview','generating','done']){
        await isolado('trocar()')
        if(phase==='script_preview')await js("stage.structuredScriptRef.current='The cat and dog talk in a park under a tall tree.';stage.setExpandedScript(stage.structuredScriptRef.current)")
        if(phase==='done')await js("stage.setFinalVideoUrl('https://example.invalid/film.mp4')")
        await step("stage.setPhase('"+phase+"')")
        assert.equal(await js('stage.phase'),phase)
        assert(await js('document.body.innerText.trim().length>5'),phase)
        const title={scripting:'Writing your script',script_preview:'Review your script',generating:'Making your film',done:'Your film is ready'}[phase]
        assert((await js('document.body.innerText')).includes(title),phase)
      }
      await isolado('trocar()')
    }else if(path==='/pricing'){
      const before=await js('document.body.innerText')
      assert(before.includes('Monthly'))
      await step('[...document.querySelectorAll("button")].find(b=>/Annual/i.test(b.innerText)).click()')
      assert.notEqual(await js('document.body.innerText'),before)
    }else if(await js('!!document.querySelector("textarea,input[type=email]")')){
      await step(`(()=>{const t=document.querySelector("textarea,input[type=email]");Object.getOwnPropertyDescriptor(Object.getPrototypeOf(t),"value").set.call(t,"Speaking cat");t.dispatchEvent(new Event("input",{bubbles:true}))})()`)
    }
    console.log(path,antes||'após','OK')
    await step('tree.unmount()')
    const e=await js('events.filter(([name])=>name==="dom_break_prevented")')
    assert(e.length<=1&&e.every(([name,data])=>name==='dom_break_prevented'&&Object.keys(data).join()==='operacao'))
    if(antes&&code===atual)assert.equal(e[0]?.[1].operacao,'hidratar')
  }
  const failures=[]
  try { await prova('/studio/create',base,false); throw Error('base não caiu') }
  catch(e){console.log('base',e.message.slice(0,600));if(!/NotFoundError/.test(e.message))failures.push('base')}
  await assert.rejects(prova('/studio/create',base,'texto'),e=>{
    console.log('base hidratação',e.message.slice(0,400))
    if(!/#(425|418|423)/.test(e.message))failures.push('base hidratação')
    return true
  })
  for(const path of Object.keys(screens))for(const before of [false,'texto']){
    try{await prova(path,atual,before)}catch(e){console.error('ERRO',path,before,e.message.slice(0,650));failures.push(path)}
  }
  for(const mode of ['font','varios'])try{await prova('/studio/create',atual,mode)}catch(e){console.log(mode,e.message.slice(0,480));failures.push(mode)}
  // Mesma árvore, dois mundos. A marca deve proteger até trocas visualmente
  // indistinguíveis de uma tradução (mesma estrutura, só o texto mudou).
  async function* pagina(){
    const check=(v,n)=>{if(!v)throw Error(n)}
    const div=()=>document.createElement('div')
    const box=div(),loadingDiv=div(),paymentDiv=div(),readyDiv=div()
    box.id='box'
    document.body.append(box)
    box.append(loadingDiv)
    paymentDiv.innerHTML='<iframe></iframe>'
    loadingDiv.replaceWith(paymentDiv)
    await Promise.resolve()
    check(box.firstChild===paymentDiv&&paymentDiv.firstChild.isConnected,'iframe do cartão')
    readyDiv.innerHTML='<button>Ready</button>'
    box.replaceChildren(readyDiv)
    await Promise.resolve()
    check(box.firstChild===readyDiv,'replaceChildren')
    box.innerHTML='<div><video></video></div>'
    await Promise.resolve()
    check(box.querySelector('video'),'player')
    const novo=box.firstChild.cloneNode(true)
    box.firstChild.replaceWith(novo)
    await Promise.resolve()
    check(box.firstChild===novo,'marca replaceWith')
    box.innerHTML='<div><video></video></div>'
    const player=box.firstChild
    await Promise.resolve()
    check(box.firstChild===player,'marca innerHTML')
    const valor='<span class="amount">$9</span><span class="period">/mo</span>'
    box.textContent='Loading...'
    box.innerHTML=valor
    await Promise.resolve()
    check(box.innerHTML===valor,'dois spans')
    const ocultar=box.firstChild
    ocultar.remove()
    await Promise.resolve()
    check(!ocultar.isConnected,'marca remove')
    for(const tipo of ['replaceChild','replaceChildren','outerHTML']){
      const antes=box.firstChild
      if(tipo==='outerHTML')antes.outerHTML=antes.outerHTML
      else if(tipo==='replaceChild')check(box.replaceChild(antes.cloneNode(true),antes)===antes,tipo)
      else box.replaceChildren(antes.cloneNode(true))
      const esperado=box.firstChild
      await Promise.resolve()
      check(esperado===box.firstChild&&esperado!==antes,tipo)
    }
    for(const tipo of ['innerText','textContent','replaceWith','remove','removeChild','normalize','deleteContents','extractContents']){
      box.textContent='Loading...'
      const old=box.firstChild
      if(tipo==='innerText'||tipo==='textContent')box[tipo]='Ready'
      else if(tipo==='replaceWith')old.replaceWith('Ready')
      else if(tipo==='remove')old.remove()
      else if(tipo==='removeChild')check(box.removeChild(old)===old,tipo)
      else if(tipo==='normalize'){box.append('!');box.normalize()}
      else{
        const range=document.createRange()
        range.selectNode(old)
        const result=range[tipo]()
        check(tipo==='deleteContents'?result===undefined:result.firstChild===old,tipo)
      }
      const esperado=box.firstChild
      await Promise.resolve()
      check(esperado===box.firstChild&&box.childNodes.length===(esperado?1:0),tipo)
    }
    box.textContent='Loading...'
    await Promise.resolve()
    load('lib/quebra2912').iniciarProtecao3012()
    check(events.length===0,'evento falso')
    // Depois da hidratação a própria página também pode substituir o texto,
    // sem manter nenhum vínculo com o preço antigo nem ativar a tolerância.
    box.innerHTML=valor
    await Promise.resolve()
    check(box.innerHTML===valor,'spans depois da hidratação')
    box.textContent='Loading...'
    const original=box.firstChild
    box.textContent='Pago'
    await Promise.resolve()
    original.nodeValue='fora'
    check(box.textContent==='Pago','texto da página')
    let erro
    try{box.removeChild(original)}catch(e){erro=e}
    check(erro?.name==='NotFoundError','erro da página')
    // Mesma chamada com erro e reutilização do nó não deixam a marca ativa.
    try{box.replaceChild(document.body,box.firstChild);throw Error('aceitou ciclo')}
    catch(e){check(e.name==='HierarchyRequestError','exceção nativa')}
    const copia=box.cloneNode(true)
    box.replaceWith(copia)
    await Promise.resolve()
    check(document.querySelector('#box')===copia,'cópia da página')
    copia.replaceWith(box)
    await Promise.resolve()
    yield 'document.querySelector("#box").innerHTML='+JSON.stringify(valor)
    check(box.innerHTML===valor,'atributos dos spans')
    box.innerHTML='<div><b>Loading...</b></div>'
    yield 'document.querySelector("#box b").parentNode.outerHTML=\'<div><b title="novo">Ready</b></div>\''
    check(box.querySelector('b')?.title==='novo','atributos da cópia')
    yield 'document.querySelector("#box").innerHTML="<div><i>Ready</i></div>"'
    check(box.querySelector('i'),'árvore da cópia')
    check(events.length===0,'evento sem proteção')
    box.textContent='Loading...'
    const preco=box.firstChild
    box.removeChild(preco)
    box.append(preco)
    box.removeChild(preco)
    box.append(preco)
    await Promise.resolve()
    yield 'document.querySelector("#box").firstChild.replaceWith("DE 9")'
    preco.nodeValue='10'
    check(box.textContent==='10'&&events.length===1,'tradução depois da marca')
    return true
  }
  function assinaturas(){
    const nomes='removeChild insertBefore replaceChild remove replaceWith replaceChildren innerHTML outerHTML textContent innerText nodeValue normalize deleteContents extractContents'.split(' ')
    const result=[]
    for(const cls of [Node,Element,CharacterData,DocumentType,Document,DocumentFragment,HTMLElement,Range])
      for(const nome of nomes){
        const d=Object.getOwnPropertyDescriptor(cls.prototype,nome)
        const f=d?.set??d?.value
        if(f)result.push([cls.name,nome,f.name,f.length,d.enumerable,d.configurable])
      }
    return result
  }
  await open(atual)
  assert.deepEqual(await js('('+assinaturas+')()'),await isolado('('+assinaturas+')()'))
  for(const [nome,de] of [
    ['página original'],
    ['marca replaceWith',"instalar(tipo,'replaceWith')"],
    ['marca innerHTML',"instalar(w.Element,'innerHTML','filhos');"],
    ['marca remove',"instalar(tipo,'remove');"],
    ['atributos da cópia','if(!mesmosAtributos(t,x))return false;'],
  ]){
    if(de){assert(atual.includes(de),de);await open(atual.replace(de,''))}
    try{
      if(de)await assert.rejects(rodar(pagina),new RegExp(nome))
      else assert(await rodar(pagina))
      console.log('controle',nome,'OK')
    }catch(e){console.error('ERRO',nome,e.message.slice(0,250));failures.push(nome)}
  }
  // Sem SiteClient. Controlar só o relógio do script e conferir a árvore real.
  for(const limite of ['prazo','teto']){
    await open('window.setTimeout=(fn,ms)=>{if(ms===12000)window.prazo=fn};'+atual)
    await js('document.getElementById("root").append("Loading...")')
    await isolado('document.querySelector("#root").firstChild.remove()')
    assert.equal(await js('root.textContent'),'Loading...')
    if(limite==='prazo')await js('prazo()')
    else {
      await js('for(let i=0;i<1030;i++)document.body.append(document.createElement("p"))')
      await isolado('document.querySelectorAll("p").forEach(x=>x.remove())')
    }
    assert.equal(await js('root.textContent'),'',limite)
    await isolado('document.querySelector("#root").remove()')
    assert(await js('!document.querySelector("#root")'),limite)
    console.log('sem SiteClient',limite,'OK')
  }
  const mutants=[
    ['preço síncrono','if(f.nodeType===3)return valor.set.call(f,v);','if(f.nodeType===3)return;'],
    ['contagem','i<l.length;i++){x.textContent','i<0;i++){x.textContent'],
    ['segunda troca','anota(dono.get(t)||t,x)}\nelse','anota(t,x)}\nelse'],
    ['posição','var x=naTela(ref)||ref;','var x=ref;'],
    ['remoção','if(soTexto(f))tira.call(f.parentNode,f);else escreve(f,\'\');',''],
    ['cópia','repor(t,l);copia(t,x);',''],
    ['novo entra',"api.antes(ref,this,'inserir');","if(api.antes(ref,this,'inserir'))return novo;"],
    ['oculto','x.parentNode===this?x:null)};','x.parentNode===this?x:this.firstChild)};'],
    ['evento fechado','!contado&&aviso','aviso'],
  ]
  for(const [name,from,to] of [['original'],...mutants]){
    if(from)assert(atual.includes(from),name)
    await open(from?atual.replace(from,to):atual)
    const test=rodar(contratos)
    try{
      if(from)await assert.rejects(test,new RegExp(name))
      else assert(await test)
    }catch(e){console.error(name,e.message.slice(0,350));failures.push(name);continue}
    console.log('contrato',name)
  }
  for(const path of Object.keys(screens)){
    if(failures.includes(path))continue
    const controles=[]
    for(let i=0;i<5;i++){
      const orig=await prova(path,base,false,true)
      controles.push(Object.values(orig).reduce((a,b)=>a+b,0))
      if(i!==4)await prova(path,atual,false,true)
    }
    const times=custos.get(path).sort((a,b)=>a-b)
    console.log(path,'ms por abertura',times.map(t=>t.toFixed(2)).join(' '),'mediana',times[2].toFixed(2))
    const anterior=controles.sort((a,b)=>a-b)[2]
    console.log(path,'base',anterior.toFixed(2),'adicional',(times[2]-anterior).toFixed(2))
    if(times.length!==5||times[2]-anterior>=3 /* folga para máquina ocupada; 3 ms ainda não se vê */)failures.push(path+' custo')
  }
  assert.deepEqual(failures,[])
  console.log('Edge OK')
} finally {
  if(socket?.readyState===1)socket.send(JSON.stringify({id:999999,method:'Browser.close'}))
  for(let i=0;i<40&&edge.exitCode===null;i++)await wait(100)
  socket?.close()
  if(edge.exitCode===null)edge.kill()
  try{rmSync(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100})}catch{console.warn('Perfil temporário ocupado',dir)}
}
