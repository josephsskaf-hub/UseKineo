// Edge offline. Extract the two actual ready-screen JSX calls and their closure. No app server.
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const pairNotice='Up to two characters talk. Anyone else stays silent.'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const esbuild=require(process.env.ESBUILD || 'esbuild')
const file='app/(dashboard)/generate/GenerateClient.tsx'
const current=readFileSync(file,'utf8')
const before=execFileSync('git',['show','446964133:'+file],{encoding:'utf8',maxBuffer:4e6})
const css=['fluxoA','studioVivo'].map(x=>readFileSync('components/fluxoA/'+x+'.css','utf8')).join('\n') + readFileSync('components/library/filmDirections.css','utf8')
const mock={
 'next/navigation':"export const useRouter=()=>({push:go,replace:go,prefetch(){}}),usePathname=()=>location.pathname,useSearchParams=()=>new URLSearchParams(location.search)",
 'next/link':"export default 'a'",'next/image':"export default 'img'",
 '@/lib/supabase/client': `const db={auth:{getUser:async()=>({data:{user:{id:'tester'}}})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){},from(){return new Proxy({},{get:(o,k)=>k==='then'?resolve=>resolve({data:[]}):()=>this.from()})}}
 export const createClient=()=>db`,
}
const id='33333333-3333-4333-8333-333333333333'
const idea="After Mouse mocks Cat's ferocity, Cat offers a rent discount test. Mouse wins by scaring Cat."
function delivery(src) {
  const start=src.indexOf('  const savedIdeas = submitted?.ideas')
  const end=src.indexOf('  const capaDaSerie =',start)
  const snippets=Array.from(src.slice(end).matchAll(/<FilmDirections episodios=[\s\S]*?\/>/g),m=>m[0])
  assert.equal(snippets.length,2)
  const block=src.slice(start,end)
  const writer=src.slice(src.indexOf('  function writerVoiceFields('),src.indexOf('  const pollTimerRef =',src.indexOf('  function writerVoiceFields(')))
  return `(function({FilmDirections,editorForDraft,voiceModeFields},kind,voiceMode){
    const proximoEpisodioOcupado=()=>false, trackEvent=()=>{},normalizeAspect=x=>x, router={push:go},
      initialUserId='tester',publicVideoId='${id}',episode2Seed='Rent day',capaDaSerie=null,finalVideoUrl=undefined,
      submitted=null,returningFilm=false,mostrarEpisodio=true,telaDoFluxo='ready',showFilmNextSteps=false,
      duration=15,language='en',aspectRequested='9:16',filmLook='animated3d',motorDoEpisodio='seedance',
      episode2Engine=null,nextEpisodeLoading=false,editionNextStory=null,continuationFailed=null,setContinuationFailed=()=>{},
      publicLookEntry=true,episodeParentId=publicVideoId,voiceForFilm=()=>voiceMode,
      episodiosDoPronto=[2,3,4].map(n=>({n,title:'Rent '+n,seed:n===2?\`${idea}\`:'Cat and Mouse trade keys for the room '+n+'.',language:'en',rotulo:'Episode '+n}))
    ${writer}
    ${block}
    window.writer=writerVoiceFields(15,'')
    if(kind==='email') return <main data-film-ready-reveal="ok" style={{maxWidth:576,margin:"auto",padding:16}}><EmailDirections film={{id:publicVideoId,title:episode2Seed,poster:null,seconds:15,settings:{look:filmLook,aspect:aspectRequested,voiceMode,seconds:15,language}}}/></main>
    if(kind==='library') return <FilmDirections episodios={episodiosDoPronto} settings={{look:filmLook,aspect:aspectRequested,voiceMode,seconds:15,language}} title={episode2Seed} videoId={publicVideoId} engine={motorDoEpisodio} surface="library"/>
    return kind==='window' ? ${snippets[0]} : ${snippets[1]}
  })`
}
const mail=readFileSync('app/(dashboard)/studio/film-ready/FilmReadyReveal.tsx','utf8')
const contents=`
const {useState}=require('react')
const ProximosEpisodios=require('@/components/growth/ProximosEpisodios2512').default
const FilmDirections=require('@/components/library/FilmDirections').default
${mail.slice(mail.indexOf('export function EmailDirections'),mail.indexOf('export default function FilmReadyReveal'))}
const React=require('react'), dom=require('react-dom')
const {AccountActorContext}=require('@/components/AccountActorContext')
const Maestro=require('@/components/Maestro2912').default
const Studio=require('@/components/create/StudioNaMoldura').default
const {filmEntry}=require('@/lib/create/publicEditor')
const {chegadaNaTelaNova}=require('@/lib/create/chegadaNaTelaNova2412')
const deps={FilmDirections:require('@/components/library/FilmDirections').default,
  editorForDraft:require('@/lib/create/libraryFilmDraft').editorForDraft,voiceModeFields:require('@/lib/cinematic/filmVoice2511').voiceModeFields}
const root=dom.createRoot(document.getElementById('app'))
const screens=[${delivery(before)},${delivery(current)},
  ${delivery(current.replace('dialogue: episodeVoice ? setup : null','dialogue: null'))},
  ${delivery(current.replaceAll('voiceMode: episodeVoice','voiceMode: undefined'))}]
const draw=node=>root.render(<AccountActorContext.Provider value="tester"><Maestro>{node}</Maestro></AccountActorContext.Provider>)
window.ready=(index,kind='page',mode='characters')=>draw(screens[index](deps,kind,mode))
window.go=(path,account=true)=>{
 const url=new URL(path,location.href)
 history.replaceState(null,'','/create/film'+url.search)
 const q=Object.fromEntries(url.searchParams),entry=filmEntry(q,false,true)
 Object.assign(entry,{origem:chegadaNaTelaNova(q).origem,cartoonTalk:account,pairTalk:account})
 draw(<Studio key={Math.random()} entry={entry} caixaNova fluxoA showFilmStyle motor="seedance" campanha="create_film" ideiaInicial={entry.text} initialVoiceMode={q.voice_mode}/>)
}
document.addEventListener('click',e=>{const a=e.target.closest('a');if(a){e.preventDefault();go(a.href)}})
window.stories=()=>require('@/lib/create/historiasDoStudio2412').continuarHistoria({id:'${id}',titulo:'Rent day',segundos:15,qualidade:'cinematic_ai'}, {preventDefault(){}})
`
const result=await esbuild.build({stdin:{contents,loader:'tsx',resolveDir:process.cwd()},bundle:true,write:false,jsx:'automatic',
 loader:{'.css':'empty'},alias:{react:'next/dist/compiled/react','react-dom':'next/dist/compiled/react-dom'},
 define:{'process.env.NODE_ENV':'"production"','process.env':'{}'},
 plugins:[{name:'offline',setup(b){
   b.onResolve({filter:/^(next\/|@\/lib\/supabase\/client$)/},({path})=>mock[path]?{path,namespace:'mock'}:null)
   b.onLoad({filter:/.*/,namespace:'mock'},({path})=>({contents:mock[path]}))
 }}]})
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking','--disable-gpu','--host-resolver-rules=MAP * ~NOTFOUND']})
const images=[], mailImages=[]
try {
 const page=await browser.newPage({locale:'en-US'})
 page.setDefaultTimeout(4500)
 page.on('pageerror',e=>console.error(e.message))
 await page.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><style>body{margin:0;background:#050607;color:white;font-family:Arial}*{box-sizing:border-box}'+css+'</style><div id="app"></div>'}):r.abort())
 const start=async(clear=true)=>{
   await page.goto('https://offline.invalid/create/film')
   await page.evaluate(({clear,idea,id})=>{
     if(clear)sessionStorage.clear()
     window.fetch=async url=>String(url).includes('/api/season')?Response.json({season:{fromVideoId:id,language:'en',episodes:[2,3,4].map(n=>({n,title:'Rent '+n,seed:n===2?idea:'Cat and Mouse discuss rent '+n}))}}):String(url).includes('cartoon-sequel')?Response.json({settings:{voiceMode:'characters',seconds:15,engine:'seedance',look:'animated3d'}}):
       String(url).includes('credits')?Response.json({credits:150,plan:'creator',has_paid:true}):Response.json({},{status:503})
   },{clear,idea,id})
   await page.addScriptTag({content:result.outputFiles[0].text})
 }
 const chip=page.locator('[data-cx-chip=voz]').first()
 async function voice(text){
   await page.waitForFunction(t=>document.querySelector('[data-cx-chip=voz]')?.textContent.includes(t),text)
   assert.ok((await chip.innerText()).includes(text))
 }
 async function open(index,kind,n,mode='characters'){
   await start()
   await page.evaluate(args=>window.ready(...args),[index,kind,mode])
   const link=page.locator(n===0?'.kc-custom':'[data-episodio-pronto="'+n+'"]')
   await link.click()
   await voice(index && mode==='characters'?'Characters talk':'Narrator')
   assert.equal(await page.getByText(pairNotice,{exact:true}).count(),index && mode==='characters'?1:0)
   const text=await page.locator('#cx-ideia').inputValue()
   if(n===2)assert.equal(text,idea)
   const labels=await page.locator('[data-cx-chip]').allTextContents()
   assert.match(labels.join(' '),/15\s*s/i)
   assert.equal(await page.locator('[data-sv-tipo=animated3d]').getAttribute('aria-pressed'),'true')
   if(index && mode==='characters') assert.equal(await page.evaluate(()=>window.writer.series_text_parent),id)
   console.log('PASS',index,kind,n,mode)
 }
 for(const width of [1280,390]){
   await page.setViewportSize({width,height:900})
   for(const index of [0,1]){
     await open(index,'page',2)
     const box=page.locator('.fa-caixa').first()
     assert.match(await box.innerText(),/10 credits/)
     const bounds=await box.boundingBox(), notice=index && await page.locator('[data-sv-voz]').boundingBox()
     images.push([width,index?'Depois':'Antes',await page.screenshot({animations:'disabled',clip:{...bounds,height:notice?notice.y+notice.height-bounds.y:bounds.height}})])
   }
   await start()
   await page.evaluate(()=>window.ready(1,'email'))
   await page.locator('[data-episodio-pronto="2"]').waitFor()
   mailImages.push([width,await page.locator('.k-direction').screenshot({animations:'disabled'})])
 }
 for(const kind of ['window','page','library','email'])for(const n of [2,3,4,0])await open(1,kind,n)
 for(const [variant,n] of [[2,2],[3,3]]) {
   await start()
   await page.evaluate(i=>window.ready(i),variant)
   await page.locator('[data-episodio-pronto="'+n+'"]').click()
   await voice('Narrator')
   console.log('KILLED ready',n)
 }
 await start()
 await Promise.all([page.waitForURL('**/studio?**'),page.evaluate(()=>window.stories())])
 const fallback=page.url()
 assert.equal(new URL(fallback).searchParams.get('voice_mode'),'characters')
 await start()
 await page.evaluate(path=>window.go(path),fallback)
 await voice('Characters talk')
 console.log('PASS Continue your stories on writer failure')
 await open(1,'page',2,'narrator')
 await open(1,'page',2)
 await chip.click()
 await page.getByRole('button',{name:'Narrator',exact:true}).click()
 await voice('Narrator')
 const saved=page.url()
 await start(false)
 await page.evaluate(path=>window.go(path),saved)
 await voice('Narrator')
 assert.equal(await page.locator('#cx-ideia').inputValue(),idea)
 console.log('PASS narrator after reopening')
 for(const [lang,text,account,reason] of [['es',idea,true,'English'],['en','Three characters argue about rent.',true,'two characters'],
   ['en','4 friends argue about the rent.',true,'only two characters can talk'],
   ['en','A cat named Nori, a mouse called Pip and a bear named Rex talk.',true,'only two characters can talk'],
   ['en',idea,false,'account']]){
   await start()
   const path='/create/film?'+new URLSearchParams({duration:15,engine:'seedance',voice_mode:'characters',prompt:text,language:lang,look:'animated3d',series_parent:id,series:1,continuation_source:'next_episode_button'})
   await page.evaluate(a=>window.go(...a),[path,account])
   await voice('Narrator')
   const notice=page.locator('[data-sv-voz]')
   assert.ok((await notice.innerText()).includes(reason))
   if (reason==='English') {
     await page.setViewportSize({width:390,height:1800})
     await notice.scrollIntoViewIfNeeded()
     const box=await page.locator('.fa-caixa').first().boundingBox(), end=await notice.boundingBox()
     images.push([390,'Idioma incompatível',await page.screenshot({animations:'disabled',clip:{x:0,y:Math.max(box.y-4,0),width:390,height:end.y+end.height-box.y+12}})])
   }
   await notice.locator('button').click()
   await voice('Characters talk')
   console.log('PASS',reason,'+ one tap')
 }
 if(process.argv.includes('--preview')){
   writeFileSync('docs/semana-3/EPISODIO-2-CONVERSA-3012.html','<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Episódio 2 · Voz</title><style>body{background:#101419;color:#f5f6f7;font:16px system-ui;margin:4vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:22px}img{max-width:100%;display:block;border-radius:16px}figure{margin:0}figcaption{margin:14px 0;font-size:20px}</style><h1>Episódio 2 · Voz da continuação</h1><p>Edge local · 30/12/2026 · Conta e filme fictícios</p>'+[1280,390].map(w=>'<h2>'+w+' px</h2><main>'+images.filter(a=>a[0]===w).map(([,t,img])=>'<figure><figcaption>'+t+'</figcaption><img alt="'+t+'" src="data:image/png;base64,'+img.toString('base64')+'"></figure>').join('')+'</main>').join('')+'<h2>Página aberta pelo e-mail</h2><p>Antes, a seção de próximos episódios não existia nesta página.</p><main>'+mailImages.map(([w,img])=>'<figure><figcaption>Depois · '+w+' px</figcaption><img alt="Próximos episódios" src="data:image/png;base64,'+img.toString('base64')+'"></figure>').join('')+'</main></html>')
 }
} finally { await browser.close() }
