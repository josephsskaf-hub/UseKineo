// Offline by default. NODE_PATH may point at playwright and esbuild.
// Run with "size" for a local gzip comparison. Only "live-size" opens the public page.
import { createRequire } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
process.env.NODE_ENV='production'
const {renderToString}=require('react-dom/server')
await eventSink()
await keyboardWithoutBrowser()
console.log('OK offline event payload, typing, erase, keyboard, paste and selection')
for (const dependency of ['playwright','esbuild']) {
  try { require.resolve(dependency) } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error
    console.warn('SKIP browser hydration and bundle tests (missing '+dependency+')')
    process.exit(0)
  }
}
const { chromium } = require('playwright')
const { build } = require('esbuild')
assert.match(require('react-dom').version,/^18\./)

// Static dependencies of the actual Film editor and layout. Separate from
// Next's runtime, CDN compression, RSC, route prefetch and marketing tags.
async function editorSize(eager) {
  const {gzipSync}=await import('node:zlib')
  const {relative}=await import('node:path')
  const built=await build({
    entryPoints:['components/SiteClient.tsx','app/create/[tab]/Editores.tsx','components/create/StudioNaMoldura.tsx'],
    outdir:'measurement',bundle:true,write:false,minify:true,metafile:true,splitting:true,format:'esm',
    define:{'process.env.NODE_ENV':'"production"'},
    plugins:[{name:'browser-only',setup(b){
      if(eager) b.onLoad({filter:/FilmeEmAndamento\.tsx$/},a=>({
        loader:'tsx',contents:readFileSync(a.path,'utf8').replace("import { VideoQualityFailurePanel } from './DepoisDoToque'", "import VideoQualityFailurePanel from '@/components/VideoQualityFailurePanel'")
      }))
      b.onLoad({filter:/(Editores|DepoisDoToque|RecargaSobDemanda)\.tsx$/},a=>({loader:'tsx',contents:readFileSync(a.path,'utf8').replaceAll("typeof window === 'undefined' ?", "false ?")}))
    }}],
    loader:{'.css':'empty','.module.css':'empty'},jsx:'automatic',logLevel:'silent'
  })
  const files=built.metafile.outputs, seen=new Set()
  function follow(name) {
    if(seen.has(name)) return
    seen.add(name)
    for(const dep of files[name].imports) if(dep.kind!=='dynamic-import'&&!dep.external) follow(dep.path)
  }
  const size=()=>built.outputFiles.reduce((sum,file)=>seen.has(relative(process.cwd(),file.path).replaceAll('\\','/'))?sum+gzipSync(file.contents).length:sum,0)
  for(const f of Object.keys(files)) if(/\/(SiteClient|Editores)\.js$/.test(f)) follow(f)
  const layout=size()
  const film=Object.keys(files).find(f=>f.endsWith('/StudioNaMoldura.js'))
  follow(film)
  const bytes=new Map()
  for(const f of seen) for(const [file,{bytesInOutput}] of Object.entries(files[f].inputs)) bytes.set(file,(bytes.get(file)||0)+bytesInOutput)
  assert.equal(bytes.has('components/VideoQualityFailurePanel.tsx'),eager)
  return {layout,film:size()-layout,total:size()}
}
if(process.argv[2]==='size') {
  const before=await editorSize(true)
  const after=await editorSize(false)
  console.log('Local gzip bytes',{before,after,saved:before.total-after.total})
  process.exit(0)
}
const entry = `
import React from 'react'
import Maestro from '@/components/Maestro2912'
import { AccountMenuScopeProvider } from '@/components/AccountMenuScope'
import { InterfaceLanguageProvider } from '@/components/InterfaceLanguage'
import { StudioNaMoldura, KidsCartoonNaCaixa } from '@/app/create/[tab]/Editores'
import { AberturaComSerie } from '@/components/seo/AberturasDeBusca'
import { nicheIdeas } from '@/lib/seo/shortsNiches'
import { filmEntry } from '@/lib/create/publicEditor'
function tree({ tab, user, prompt }) {
 const entry={...filmEntry({prompt}, !user, false),editorActor:user}
 const child=tab==='film'
 ? <StudioNaMoldura caixaNova fluxoA entry={entry} showFilmStyle motor="seedance" campanha="test" ideiaInicial={entry.text}/>
 : tab==='cartoon'
 ? <KidsCartoonNaCaixa fluxoA accountId={user} visitante={!user} prompt={prompt} falaNoDesenho />
 : <AberturaComSerie titulo="How much do YouTube Shorts pay?" serie="dinheiro" campanha="test" ancora="shorts" starter={{label:'Choose your niche', submit:'Start my Short', niches:nicheIdeas}}/>
 return <InterfaceLanguageProvider><AccountMenuScopeProvider><Maestro>{child}</Maestro></AccountMenuScopeProvider></InterfaceLanguageProvider>
}`
const mocks = {
 'next/navigation': `export const useRouter=()=>({push:u=>window.requests.push(u),replace(){},prefetch(){}}), usePathname=()=>globalThis.route, useSearchParams=()=>new URLSearchParams()`,
 'next/link': `export default function Link({href,children,prefetch,...props}) {return <a href={href} {...props} onClick={e=>{e.preventDefault();window.requests.push(href)}}>{children}</a>}`,
 '@/lib/supabase/client': `export const createClient=()=>({auth:{onAuthStateChange(fn){
 window.account=id=>fn('SIGNED_IN',id?{user:{id}}:null)
 queueMicrotask(()=>window.account(window.options.mode==='other'?'B':window.options.mode==='expired'?'A':window.options.user))
 return {data:{subscription:{unsubscribe(){}}}}
 },getUser:async()=>({data:{user:null}})},channel(){return {on(){return this},subscribe(){}}},removeChannel(){}})`,
}
async function bundle(server) {
 const tail = server ? 'module.exports=tree' : `
 import { hydrateRoot } from 'react-dom/client'
 window.start=()=>hydrateRoot(document.querySelector('#root'),tree(window.options),{onRecoverableError:e=>errors.push(e.message.slice(0,25))})`
 const result=await build({
  stdin:{contents:entry+ '\n'+tail,loader:'tsx',resolveDir:process.cwd()}, bundle:true,write:false,platform:server?'node':'browser',
  external:server?['react','react-dom']:[],format:server?'cjs':'iife',jsx:'automatic',minify:!server,
  define:{'process.env.NODE_ENV':'"production"',...server?{window:'undefined'}:{}},
  outfile:'test.js',loader:{'.css':'empty','.module.css':'empty'},logLevel:'silent',
  plugins:[{name:'offline',setup(b){
   b.onResolve({filter:/^(next\/|@\/lib\/supabase\/client)/},a=>Object.hasOwn(mocks,a.path)?{path:a.path,namespace:'stub'}:undefined)
   b.onLoad({filter:/.*/,namespace:'stub'},a=>({contents:mocks[a.path],loader:'tsx',resolveDir:process.cwd()}))
   if(!server)b.onLoad({filter:/Editores\.tsx$/},a=>({loader:'tsx',contents:readFileSync(a.path,'utf8').replaceAll('() => import(', 'async () => (await window.gate) && import(')}))
   if(!server)b.onLoad({filter:/KidsCartoonTemplate\.tsx$/},a=>({loader:'tsx',contents:readFileSync(a.path,'utf8').replace('window.location.assign(signup)','window.requests.push(signup)').replace('window.location.assign(destino)','window.requests.push(destino)')}))
  }}]
 })
 return result.outputFiles[0].text
}
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
if(process.argv[2]==='live-size') {
  const browser=await chromium.launch({executablePath:existsSync(edge)?edge:undefined})
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate:4})
    const scripts=[]
    page.on('requestfinished',req=>{
      if(req.resourceType()==='script') scripts.push(req.sizes().then(s=>s.responseBodySize))
    })
    await page.goto('https://www.usekineo.com/create/film?utm_medium=teste_interno',{waitUntil:'commit'})
    await page.waitForFunction(()=>Object.keys(document.querySelector('#cx-ideia')??{}).some(k=>k.startsWith('__reactProps')))
    const bytes=async()=> (await Promise.all(scripts)).reduce((a,b)=>a+b,0)
    const ready=await bytes()
    await page.waitForTimeout(9000)
    console.log('Completed external script bodies, bytes',{ready,plusNineSeconds:await bytes()})
  } finally {await browser.close()}
  process.exit(0)
}
const mod={}
new Function('module','require',await bundle(true))(mod,require)
const js=await bundle(false)
const browser=await chromium.launch({executablePath:existsSync(edge)?edge:undefined})
const selectIdea=readFileSync('lib/create/selectIdea.ts','utf8').split('`')[1]
const failures = []
const page = await browser.newPage({ hasTouch:true })
const cdp = await page.context().newCDPSession(page)
page.on('pageerror', error => failures.push(error.message))
let html
await page.route('**/*', route => {
  if (route.request().url().endsWith('/test.js')) return route.fulfill({ contentType:'text/javascript', body:js })
  if (!route.request().isNavigationRequest()) return route.abort()
  return route.fulfill({ contentType:'text/html', body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="img-src data:; media-src data:"><script>'+selectIdea+'</script><div id="root">'+html+'</div>' })
})
const cpu = rate => cdp.send('Emulation.setCPUThrottlingRate',{rate})
const story = 'A lighthouse keeper finds a paper boat'
const field = page.locator('textarea').first()
const click = selector => page.evaluate(selector => document.querySelector(selector).click(),selector)
const state = () => page.evaluate(()=>{
  const f=document.querySelector('textarea')
  return {
    errors, value:f?.value, same:f===original, focus:f===document.activeElement,
    start:f?.selectionStart, end:f?.selectionEnd, direction:f?.selectionDirection,
    kept:events.filter(e=>e.event_name==='early_text_kept'), requests,
    alert:document.body.innerText.includes('Write your idea first'),
    style:document.querySelector('[data-sv-tipo=animated3d]')?.ariaPressed,
    saved:[...Object.values(sessionStorage),...Object.values(localStorage)].map(raw=>{try{return JSON.parse(raw)}catch{return null}}),
  }
})
async function visit(tab,user,width,rate,mode) {
  const example = tab==='film'?'An old fisherman sees a light where no boat should be.':'A little fox crosses the night sky on a paper bird.'
  const prompt = mode==='range' ? example : tab!=='answer' && ['clear','request'].includes(mode) ? 'The original idea from a link' : ''
  const checkout='d6190ff0-4a43-4fd7-9d63-6a27cd1ab457'
  const options={tab,user,prompt,story,checkout}
  const restore=['checkout','saved','empty'].includes(mode)
  const mismatch=['other','expired'].includes(mode)
  const route=globalThis.route=tab==='answer'?'/how-much-do-youtube-shorts-pay':'/create/'+tab
  html=renderToString(mod.exports(options))
  assert.ok(html.includes('<textarea'))
  await cpu(1)
  await page.setViewportSize({width,height:844})
  await page.goto('https://example.test'+route+(mode==='checkout'?'?checkout_return='+checkout:prompt?'?prompt='+encodeURIComponent(prompt):''),{waitUntil:'domcontentloaded'})
  const setup=({options,reset})=>{
    if(reset) { sessionStorage.clear(); localStorage.clear() }
    if(options.mode==='saved') sessionStorage.setItem('kineo:ideia-da-aba',JSON.stringify({tela:'film',dono:options.user,texto:options.story,em:Date.now()}))
    if(options.mode==='checkout') sessionStorage.setItem('kineo:film-library-return:v1:checkout:'+options.checkout,JSON.stringify({
      owner:options.user,at:Date.now(),search:location.search,draft:{text:options.story,engine:'seedance',duration:60,aspect:'9:16',language:'auto',verbatim:false,dialogue:null,retomadaPaga:true}
    }))
    if(options.mode==='language') localStorage.setItem('kineo:interface-language:v1','es')
    Object.assign(window,{process:{env:{}},options,route:location.pathname,errors:[],requests:[],events:[],
      gate:new Promise(r=>window.release=()=>r(true)),original:document.querySelector('textarea')})
    window.fetch=async (url,init)=>{
      if(url==='/api/kids-venda/status') {
        if(options.mode==='free') {
          await new Promise(resolve=>window.statusReady=resolve)
          return Response.json({cartoon_plan:false,free_film:true})
        }
        return Response.json({cartoon_plan:true,free_film:false})
      }
      if(url==='/api/events') {
        const event=JSON.parse(init.body)
        if(event.event_name==='early_text_kept' && init.referrerPolicy!=='no-referrer') errors.push('referrer')
        events.push(event)
      } else if(init?.method==='POST') requests.push([url,init.body])
      return Response.json({credits:100,balance:100,plan:'pro',hasPaid:true,has_paid:true})
    }
  }
  await page.evaluate(setup,{options:{...options,mode},reset:true})
  await page.addScriptTag({url:'/test.js'})
  await cpu(rate)
  const initial=await field.inputValue()
  if(prompt) assert.equal(initial,prompt)
  const untouched=mode==='idle'||mode==='late'
  const answer=tab==='answer'
  if(mode==='scene') await click(tab==='film'?'.fa-carta':'[data-cx-exemplo]')
  else if(!untouched && !restore) {
    if(mode==='tabPaste') {
      assert.ok(initial)
      await field.evaluate(f=>{
        f.setSelectionRange(1,4)
        f.click()
        if(f.selectionStart!==1||f.selectionEnd!==4) throw Error('partial selection replaced')
        const before=document.createElement('button')
        before.id='tab-start'
        f.before(before)
        before.focus()
      })
      await page.keyboard.press('Tab')
      assert.ok(await field.evaluate(f=>f===document.activeElement))
      await page.evaluate(()=>document.getElementById('tab-start').remove())
      await page.keyboard.press('End')
    } else await field.tap()
    if(prompt) {
      assert.ok(await field.evaluate(f=>f.selectionStart===f.selectionEnd),'own prompt selected on tap')
      await page.keyboard.press('Control+a')
    } else if(initial && mode!=='tabPaste') assert.deepEqual(await field.evaluate(f=>[f.selectionStart,f.selectionEnd]),[0,initial.length],'first tap')
    if(mode==='clear') await page.keyboard.press('Backspace')
    else if(mode==='paste'||mode==='tabPaste') {
      await page.evaluate(text=>{
        const data=new DataTransfer()
        data.setData('text/plain',text)
        if(original.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}))) document.execCommand('insertText',false,text)
      },story)
    } else if(mode==='typing') await page.keyboard.type('A light',{delay:25})
    else await page.keyboard.insertText(story)
    if(mode==='range') await field.evaluate(f=>f.setSelectionRange(2,9,'backward'))
    if(mode==='request' && tab==='film') await click('[data-sv-tipo=animated3d]')
    if(mode==='voice') await click('[data-cx-chip=voz]')
    if(mode==='tab') await click('[data-create-tab=cartoon]')
  }
  await page.evaluate(()=>{window.start()})
  if(!answer) await page.waitForFunction(()=>!!window.account)
  if(mode==='typing') await page.keyboard.type('house ',{delay:25})
  if(mode==='shortcut') await page.keyboard.press('Control+Enter')
  if(mode==='request'||restore||mismatch||mode==='free') {
    await click('.fa-vai')
    await click('.fa-vai')
  }
  await page.evaluate(()=>release())
  if(mode==='typing') await page.keyboard.type('keeper finds a ',{delay:35})
  await page.waitForFunction(()=>Object.keys(document.querySelector('textarea')??{}).some(k=>k.startsWith('__reactProps')))
  if(!answer) await page.waitForFunction(()=>events.some(e=>e.event_name==='create_tab_viewed'))
  if(mode==='typing') await page.keyboard.type('paper boat',{delay:20})
  if(mode==='free') {
    await page.waitForFunction(()=>!!window.statusReady)
    await page.waitForTimeout(600)
    assert.deepEqual((await state()).requests,[],'sent before plan response')
    await page.evaluate(()=>statusReady())
  }
  if(mismatch||mode==='empty') await page.waitForTimeout(600)
  if(['request','tab','shortcut','saved','checkout','free'].includes(mode)) await page.waitForFunction(()=>requests.length,null,{timeout:8000})
  if(mode==='scene') await page.waitForFunction(()=>events.some(e=>e.event_name==='create_example_clicked')&&original.value,null,{timeout:10000})
  if(mode==='voice') await page.waitForFunction(()=>document.querySelector('[data-cx-chip=voz]')?.ariaExpanded==='true')
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const result=await state()
  assert.deepEqual(result.errors,[])
  assert.ok(result.same,'server field replaced')
  if(mismatch||mode==='empty') {
    assert.deepEqual(result.requests,[])
    assert.equal(result.alert,false)
    assert.equal(result.value,mismatch?story:'')
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('kineo:ideia-da-aba')),null)
    console.log('OK',tab,mode)
    return
  }
  if(mode==='scene') {
    assert.ok(result.value && result.value!==initial)
    await field.tap()
    await page.keyboard.insertText(story)
    assert.equal(await field.inputValue(),story)
  } else assert.equal(result.value,untouched?initial:mode==='clear'?'':story,'final text')
  assert.equal(result.alert,false)
  assert.equal(result.kept.length,untouched?0:1,'event count')
  if(!untouched) {
    const event=result.kept[0]
    assert.equal(event.path,route)
    assert.deepEqual(Object.keys(event.metadata),['awake_ms'])
    assert.ok(Number.isInteger(event.metadata.awake_ms)&&event.metadata.awake_ms>=0)
    assert.equal(event.session_id,undefined)
    if(!restore && !['voice','request','tab','scene','free','shortcut'].includes(mode)) assert.ok(result.focus,'focus')
    if(mode==='range') assert.deepEqual([result.start,result.end,result.direction],[2,9,'backward'])
    if(mode==='typing') assert.equal(result.start,story.length)
  }
  if(mode==='free') {
    assert.equal(result.requests.length,1)
    assert.match(result.requests[0],/^\/create\/film\?/)
    assert.ok(result.saved.some(v=>v?.draft?.text===story&&v.draft.duration===15))
  }
  if(mode==='request'||restore||mode==='shortcut') {
    assert.equal(result.requests.length,1)
    if(tab==='film') {
      if(mode==='request') assert.equal(result.style,'true')
      if(user) {
        const query=new URLSearchParams(result.saved.find(v=>v?.query)?.query)
        assert.equal(query.get('prompt'),story)
        if(mode==='request') assert.equal(query.get('look'),'animated3d')
      } else assert.ok(result.saved.some(v=>v?.draft?.text===story&&(mode!=='request'||v.draft.look==='animated3d')))
    } else if(user) assert.equal(JSON.parse(result.requests[0][1]).idea,story)
    else assert.ok(JSON.stringify(result.saved).includes(story))
  }
  if(mode==='tab') {
    assert.deepEqual(result.requests,['/create/cartoon'])
    assert.ok(result.saved.some(v=>v?.texto===story))
  }
  if(mode==='late') {
    await field.tap()
    await page.keyboard.insertText(story)
    assert.equal(await field.inputValue(),story)
  }
  if(mode==='back') {
    await cpu(1)
    await page.goto('https://example.test/away',{waitUntil:'domcontentloaded'})
    await page.goBack({waitUntil:'domcontentloaded'})
    if(!await page.evaluate(()=>!!window.start)) {
      await page.evaluate(setup,{options,reset:false})
      await page.addScriptTag({url:'/test.js'})
      await cpu(rate)
      await page.evaluate(()=>{window.start();release()})
    }
    await page.waitForFunction(text=>document.querySelector('textarea')?.value===text,story,{timeout:10000})
    assert.equal((await state()).requests.length,0)
    await field.tap()
    assert.ok(await field.evaluate(f=>f.selectionStart===f.selectionEnd),'saved draft selected on tap')
  }
  if(mode==='typing'||mode==='late') {
    await field.tap()
    assert.equal(await field.evaluate(f=>f.selectionStart===f.selectionEnd),true,'own text selected')
    await page.evaluate(()=>history.pushState({},'',location.pathname+'#more'))
    await page.evaluate(()=>history.back())
    await page.waitForFunction(()=>!location.hash)
    assert.equal(await field.inputValue(),story)
    if(user) {
      await page.evaluate(()=>account('B'))
      await page.waitForFunction(text=>!document.body.innerText.includes(text)&&document.querySelector('textarea')?.value!==text,story,{timeout:4000})
    }
  }
  console.log('OK',tab,user??'guest',width,rate,mode)
}
// Exercise actual SSR script in a browser, one faulty source edit per run.
// A capture blocker emulates React suspending a discrete event at its root.
async function mutations() {
  globalThis.route='/create/film'
  const markup=renderToString(mod.exports({tab:'film',user:null,prompt:'An original idea'}))
  const source=markup.match(/<script>([^<]*?m\.earlyEditor[\s\S]*?)<\/script>/)?.[1]
  assert.ok(source)
  const defects=[
    ['capture:true','capture:false','input'],
    ['a.text=f.value','a.text=f.value||a.text','erase'],
    ["f.defaultValue=''","f.defaultValue=f.defaultValue",'default'],
    ['a.style=b','a.style=null','style'],
    ['a.scene=b','a.scene=null','scene'],
    ['delete a.scene','void a.scene','latest'],
    ['else a.menu=b','else a.menu=null','voice'],
    ['a.action=b','a.action=null','generate'],
    ['a.action=b;delete a.menu;', 'a.action=b;void a.menu;', 'last'],
    ['if(b.href&&a.text===undefined','if(false&&a.text===undefined','free'],
    ['&&a.text===undefined&&!a.style&&!a.scene&&!a.menu)return',')return','carry'],
    ['if(m.earlyEditor===a&&a.action===b)location','if(false)location','limit'],
    ['if(m.earlyEditor===a&&a.action===b)location','location','awake'],
    ['e.preventDefault();e.stopImmediatePropagation();\n if(b.matches','void 0;e.stopImmediatePropagation();\n if(b.matches','link'],
    ['e.stopImmediatePropagation();\n if(b.matches','void 0;\n if(b.matches','once'],
    ['delete a.action','void a.action','back'],
    ['c.abort()','void 0','stop'],
  ]
  // Each run uses a fresh isolated document. No access to a real account.
  async function run(script) {
    return page.evaluate(script=>{
      const iframe=document.createElement('iframe')
      document.body.appendChild(iframe)
      const w=iframe.contentWindow,d=w.document
      d.open()
      d.write('<main><textarea id="cx-ideia">Example</textarea><button data-sv-tipo="animated3d"></button><button class="fa-carta"></button><button data-cx-chip="voz"></button><button class="fa-vai"></button><a data-create-tab="cartoon"></a><a data-create-tab="ads" href="#ads"></a><script>'+script+'</script></main>')
      d.close()
      const root=d.querySelector('main'),f=d.querySelector('textarea'),a=root.earlyEditor
      const [style,scene,voice,go,link,tab]=d.querySelectorAll('button,a')
      const checks={},timers=[],tap=b=>b.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}))
      w.setTimeout=(fn,ms)=>{timers.push([fn,ms]);return 0}
      // Nothing to carry: the link opens by itself. With text it waits, at most 10 seconds.
      checks.free=tap(tab)&&!a.action
      w.location.hash=''
      style.click()
      checks.style=a.style===style
      scene.click()
      checks.scene=a.scene===scene
      root.addEventListener('input',e=>e.stopPropagation(),true)
      function change(text) {
        f.value=text
        f.dispatchEvent(new w.Event('input',{bubbles:true}))
      }
      change('New idea')
      checks.input=a.text==='New idea'
      checks.default=f.defaultValue===''
      checks.latest=!a.scene
      change('')
      checks.erase=a.text===''
      change('Carried idea')
      checks.carry=!tap(tab)&&a.action===tab&&timers.length===1&&timers[0][1]===10000
      timers.pop()?.[0]()
      checks.limit=w.location.hash==='#ads'
      w.location.hash=''
      tap(tab)
      const kept=root.earlyEditor
      delete root.earlyEditor
      timers.pop()?.[0]()
      checks.awake=w.location.hash===''
      root.earlyEditor=kept
      w.location.hash=''
      change('')
      voice.click()
      checks.voice=a.menu===voice
      let calls=0
      go.addEventListener('click',()=>calls++)
      go.click()
      checks.once=!calls
      checks.generate=a.action===go
      checks.last=!a.menu
      checks.link=!link.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}))&&a.action===link
      w.dispatchEvent(new w.PageTransitionEvent('pagehide'))
      checks.back=!a.action
      a.stop()
      change('Late')
      checks.stop=a.text===''
      iframe.remove()
      return checks
    },script)
  }
  const baseline=await run(source)
  for (const [from,to,key] of defects) {
    assert.equal(baseline[key],true,key)
    assert.equal(source.split(from).length,2,'unique target '+key)
    assert.equal((await run(source.replace(from,to)))[key],false,'survived '+key)
  }
  console.log('OK',defects.length,'mutations')
}

async function keyboardWithoutBrowser() {
  const {runInNewContext}=await import('node:vm')
  const read=file=>readFileSync(file,'utf8').split('`')[1]
  const listeners={}, window={addEventListener(type,fn){(listeners[type]??=[]).push(fn)}}
  let clicks=0, selects=0
  const root={contains:()=>true,querySelector:()=>({click(){clicks++}})}
  const target={tagName:'TEXTAREA',id:'cx-ideia',value:'Sample',defaultValue:'Sample',closest:s=>s==='[data-idea-sample]'?root:null,select(){selects++}}
  const send=(type,fields)=>listeners[type].forEach(fn=>fn({target,preventDefault(){},stopImmediatePropagation(){},...fields}))
  const context={window,document:{currentScript:{closest:()=>root}},AbortController,location:{},setTimeout}
  runInNewContext(read('lib/create/selectIdea.ts'),context)
  runInNewContext(read('components/fluxoA/earlyEditor.ts'),context)
  send('keydown',{key:'Enter',ctrlKey:true,isComposing:true})
  send('keydown',{key:'Enter'})
  assert.equal(clicks,0)
  send('keydown',{key:'Enter',ctrlKey:true})
  assert.equal(clicks,1)
  target.selectionStart=1; target.selectionEnd=3
  send('click'); send('paste')
  assert.equal(selects,0)
  target.selectionEnd=1
  send('paste'); send('click')
  assert.equal(selects,1)
  for (const value of ['A', 'A longer idea', '']) {
    target.value=value
    send('input',{stopPropagation(){}})
    assert.equal(root.earlyEditor.text,value)
    assert.equal(target.defaultValue,'')
  }
}
async function eventSink() {
  const {createOfflineLoader}=await import('./test-support/offline-ts-loader.mjs')
  const rows=[]
  const {POST}=createOfflineLoader({
    env:{NEXT_PUBLIC_SUPABASE_URL:'https://example.test',SUPABASE_SERVICE_ROLE_KEY:'fixture'},
    mocks:{
      'next/server':{NextResponse:{json:value=>value}},
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'A'}}})}})},
      '@supabase/supabase-js':{createClient:()=>({from:()=>({insert:row=>{rows.push(row);return {error:null}}})})},
    }
  })('@/app/api/events/route')
  for(const path of ['/create/film','/create/film?prompt=private']) await POST({
    headers:new Headers(),cookies:{get(){}},nextUrl:new URL('https://example.test'),
    json:async()=>({event_name:'early_text_kept',path,metadata:{awake_ms:35,text:'private'},session_id:'guest'}),
  })
  assert.deepEqual(JSON.parse(JSON.stringify(rows)),[{name:'early_text_kept',path:'/create/film',metadata:{awake_ms:35}}])
}
try {
  await mutations()
  const cases=[
    ['film', 'A', 390,4,'request'],['cartoon','A',390,4,'request'],['answer',null,390,4,'typing'],
    ['film',null,320,6,'typing'],['cartoon','A',768,6,'typing'],['answer','A',1440,6,'late'],
    ['film','A',1440,4,'typing'],['cartoon',null,390,4,'typing'],
    ['film',null,768,4,'request'],['cartoon',null,320,6,'request'],
    ['film','A',390,6,'tab'],
  ]
  for(const tab of ['film','cartoon']) {
    for(const [i,mode] of ['paste','clear','range','voice','idle'].entries())
      cases.push([tab,i%2?'A':null,[320,768,390,1440,1440][i],i%2?4:6,mode])
  }
  const extra=[['answer',null,320,6,'clear'],['film',null,320,4,'scene'],['cartoon','A',390,6,'scene'],['film','A',390,4,'back'],['cartoon',null,390,6,'back'],['film',null,390,6,'language']]
  const review=[['answer',null,390,4,'tabPaste'],['film','A',390,4,'checkout'],['film',null,390,4,'saved'],['film','A',390,4,'empty'],['cartoon','A',390,6,'free'],['film','A',390,4,'other'],['film',null,390,4,'expired'],['film','A',390,4,'shortcut'],['cartoon','A',390,4,'shortcut']]
  const selected=process.argv[2]==='review'?review:process.argv[2]==='extra'?extra:cases.concat(extra,review).filter(c=>!process.argv[2]||c.includes(process.argv[2]))
  assert.ok(selected.length)
  for(const c of selected) {
    try { await visit(...c) } catch(e) {
      const info=await state().catch(()=>({}))
      console.error('FAIL',c,e.message.slice(0,250),info.errors,info.value,info.requests?.length,info.kept?.length)
      failures.push(c)
    }
  }
  assert.deepEqual(failures,[])
} finally { await browser.close() }
