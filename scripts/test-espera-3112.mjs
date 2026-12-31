// Offline. node scripts/test-espera-3112.mjs [--photos]
import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import ts from 'typescript'
const read = path => readFileSync(path, 'utf8')
const code = (path, text = read(path)) => {
  const result = ts.transpileModule(text, { fileName: path, reportDiagnostics: true, compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true,
  } })
  assert.deepEqual(result.diagnostics, [], path)
  return result.outputText
}
const core = 'lib/espera3112.ts'
const compile = (text) => {
  const exports = {}
  Function('exports', 'require', code(core, text))(exports, () => measurement)
  return exports
}
const measurement = {}
Function('exports', code('lib/renderWaitCopy.ts'))(measurement)
const words = ['Nobody', 'had', 'ever', 'seen', 'that', 'light.', 'Until', 'today.']
const voice = { geracao: 'test', url: 'voice', duracao: 9, cenas: [0, 4.6],
  palavras: words.map((word, i) => ({ word, start: i * .75, end: i * .75 + .6 })) }

function checkStage(path, surface) {
  const file=ts.createSourceFile(path,read(path),ts.ScriptTarget.Latest,true)
  assert.equal(file.parseDiagnostics.length,0,path)
  // Parsing the emitted function catches collisions between props and local declarations.
  assert.doesNotThrow(() => Function(code(path)), path)
  const bindings=[]
  function visit(node) {
    if(ts.isJsxOpeningElement(node)||ts.isJsxSelfClosingElement(node)){
      const attributes=node.attributes.properties.filter(ts.isJsxAttribute)
      const prop=name=>attributes.find(a=>a.name.getText(file)===name)?.initializer
      if(prop('wait3112')){
        assert.equal(node.tagName.getText(file),'PremiereStage')
        assert.equal(prop('surface').text,surface)
        assert.ok(prop('fotos'))
        bindings.push(prop('wait3112').expression.getText(file))
      }
    }
    ts.forEachChild(node,visit)
  }
  visit(file)
  assert.equal(bindings.length,1)
  const model=compile(read(core))
  const id='test'
  const args={motorEspera:'standard',normalEspera:165,pendingFilm:true,stage:'starting',sent3112:id,
    structuredScriptRef:{current:'Approved script'},script:'Approved script',waiting:{id,start:10,models:[],retry:false},newWait:true,generationAttemptRef:{current:id},
    geracaoInicioRef:{current:10},duration:15,motor3112:model.motor3112,aiEngine:'seedance',phase:'generating',
    recuperandoLongo:false,firstLook:{refilming:false},retry3112:null,historia2912:{voz:voice},voice}
  const evaluate=Function(...Object.keys(args),'return ('+bindings[0]+')')
  const active=evaluate(...Object.values(args))
  assert.equal(active.script,'Approved script')
  assert.equal(active.normal,165)
  assert.ok(active.pending && active.sent)
  assert.equal(active.id,id)
  assert.equal(active.voice,voice)
  assert.equal(active.start,10)
  args.waiting=undefined
  args.newWait=false
  assert.ok(!evaluate(...Object.values(args)))
}
checkStage('components/kidsCartoon/KidsCartoonTemplate.tsx','cartoon')
checkStage('app/(dashboard)/generate/GenerateClient.tsx','film')
console.log('React entry points: Film + Cartoon OK')
function verify(m) {
  assert.equal(m.esperaAtiva3112(false), false)
  assert.equal(m.esperaAtiva3112(true), true)
  assert.equal(m.esperaAtiva3112(true, 'off'), false)
  assert.equal(m.esperaAtiva3112(false, 'public'), true)
  assert.equal(m.repetiu3112({motor_2912:{kling:'race'}}),false)
  assert.equal(m.repetiu3112({motor_2912:{reenvio:'enviando'}}),false)
  assert.equal(m.repetiu3112({motor_2912:{reenvio:'aceito'}}),true)
  assert.equal(m.repetiu3112({motor_2912:{segundaChance:{estado:'aceito'}}}),true)
  const rows = [170, 200, 180, 190].map(s => ({ motor: 'omni', duracao: 15, pedido_ms: 6000, ate_resposta_ms: 6000 + s * 1000 }))
  rows.push({ ...rows[0], duracao: 30 }, { ...rows[0], motor: 'kling4' })
  assert.equal(m.normal3112(rows,'standard',15),185)
  assert.equal(m.normal3112(rows,'standard',45),null)
  assert.equal(m.mediana3112(rows, 'omni', 15), 185)
  assert.equal(m.mediana3112(rows, 'omni', 30), 170)
  assert.equal(m.mediana3112(rows, 'kling4', 30), null)
  assert.equal(m.referencia3112('standard', 30), null)
  assert.equal(m.motor3112('seedance', ['google/gemini-omni-flash/v1.2']), 'omni')
  assert.equal(m.tempo3112({ target: 120, elapsed: 0 }), 'About # min left')
  assert.equal(m.tempo3112({ target: 120, elapsed: 60 }), 'About 1 min left')
  assert.equal(m.tempo3112({ target: 120, elapsed: 180 }), 'Almost there')
  const line = m.primeiraFrase3112(voice)
  assert.ok(line)
  assert.equal(line.end, 4.35)
  assert.equal(line.words.length, 6)
  assert.equal(m.primeiraFrase3112({ ...voice, cenas: [0,3.5] }).end, 2.85)
  assert.equal(m.primeiraFrase3112({ ...voice, palavras: voice.palavras.map(w => ({ ...w, word: 'test' })) }), null)
  assert.equal(m.primeiraFrase3112({ ...voice, palavras: [{ word: 'One.Two', start: 0, end: 4 }] }), null)
  const overlap = structuredClone(voice)
  overlap.palavras[6].start = 4
  assert.equal(m.primeiraFrase3112(overlap).end, 4)
  const early = structuredClone(voice)
  early.palavras[1].word += '?'
  assert.equal(m.primeiraFrase3112(early).end, 1.35)
  const reversed = structuredClone(voice)
  reversed.palavras[3].start = .5
  assert.equal(m.primeiraFrase3112(reversed), null)
  const long = structuredClone(voice)
  long.palavras[5].word = 'light'
  long.cenas = [0]
  assert.ok(m.primeiraFrase3112(long).end <= 5)
  for (const duration of [15,30]) for (const retry of [false,true]) {
    const target = duration === 15 ? 165 : 210
    let state = { elapsed: 0, target: null }
    for (let sec = 0; sec <= 240; sec++) {
      state = m.tick3112(state, sec, sec > 75 ? 350 : target, retry && sec >= 98)
      assert.equal(state.target, target + (retry && sec >= 98 ? 60 : 0))
      assert.equal(state.elapsed, sec)
      assert.doesNotMatch(m.tempo3112(state), /\b0\b/)
      if (sec === 104) state = JSON.parse(JSON.stringify(state))
      if (sec === 110) assert.equal(m.tick3112(state, 0, target, retry).elapsed, 110)
      for (const photo of [true,false]) for (const audio of [true,false]) for (const second of [true,false]) {
        const moving = sec >= (retry ? 200 : 100)
        const expected = moving ? 'motion' : sec >= 75 ? second ? 'scene2' : null :
          sec >= 50 ? audio ? 'line' : null : sec >= 30 && photo ? 'portrait' : null
        for (const end of [10,32,50,58,78,105,230,250]) {
          assert.equal(m.momento3112(sec, photo && sec >= 30, audio, second, moving, sec >= end),
            sec >= end ? 'ready' : expected)
        }
      }
    }
  }
}
const dict=JSON.parse(read('lib/ui/espera3112.json'))
for(const messages of Object.values(dict)) {
  for(const label of Object.keys(dict.en)) assert.ok(messages[label],label)
}
verify(compile(read(core)))
const mutants = [
  ["b[1] - a[1]","a[1] - b[1]"],
  ["motor?.reenvio === 'aceito'", "motor?.reenvio === 'enviando'"],
  ["mode === 'internal' && internal","mode === 'internal'"], ['second >= 50','second >= 51'],
  ['second >= 75','second >= 74'], ['if (motion)','if (false)'], ['if (ready)','if (false)'],
  ['row.motor !== motor','false'], ['row.duracao !== duration','false'],
  ['Math.min(old ?? Infinity, median)','median'], ['+ 60','+ 120'], ['if (previous.retryAt !== undefined)','if (false)'],
  ['first.start + 5','first.start + 8'], ['voice.cenas[1] ?? Infinity','Infinity'],
  ['voice.palavras[words.length]?.start ?? Infinity','Infinity'], ['if (boundary >= 0) { found','if (false) { found'],
]
for (const [a,b] of mutants) {
  assert.ok(read(core).includes(a))
  const mutated = compile(read(core).replace(a,b))
  assert.throws(() => verify(mutated), assert.AssertionError, a)
}
console.log('Clock 0–240, cut, flags, median, mutations:', mutants.length, 'OK')

const modules = {
  './scriptParser':'lib/scriptParser.ts', '@/lib/storyboard3112':'lib/storyboard3112.ts',
  './renderWaitCopy':'lib/renderWaitCopy.ts', '@/lib/renderWaitCopy':'lib/renderWaitCopy.ts', '@/lib/espera3112':core,
  '@/lib/growth/fotosDaEspera2712':'lib/growth/fotosDaEspera2712.ts',
  '@/components/KineoBolt':'components/KineoBolt.tsx', './useFluxoCopy':'components/fluxoA/useFluxoCopy.ts',
  './Palco':'components/fluxoA/Palco.tsx', '@/components/fluxoA/Espera':'components/fluxoA/Espera.tsx',
  '@/components/fluxoA/Espera3112':'components/fluxoA/Espera3112.tsx',
  film:'components/fluxoA/FilmeReal.tsx', premiere:'components/premiere/Premiere.tsx',
}
const bundle = Object.entries(modules).map(([key,path]) => 'M[' + JSON.stringify(key) + ']={};((exports,require)=>{' +
  code(path) + '\n})(M[' + JSON.stringify(key) + '],k=>M[k]||{});').join('\n')
const dir = resolve('scripts/.obra-local/espera3112')
mkdirSync(dir,{recursive:true})
const css = ['app/recreate/recreate.css','components/create/create.css','components/create/caixa-nova.css',
  'components/create/estudio-cinema.css','components/fluxoA/fluxoA.css','components/fluxoA/filmeReal.css',
  'components/fluxoA/espera3112.css'].map(read).join('\n').replace(/@import[^;]+;/g,'')
const fixture = (name) => pathToFileURL(resolve('public/'+name)).href
const base = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
  '<style>*{box-sizing:border-box}body{margin:0;background:#050607} @font-face{font-family:Manrope;font-weight:200 800;src:url('+fixture('fonts/manrope-v23/latin.woff2')+')}'+
  css+' *,*::after,*::before{animation:none!important;transition:none!important} .ew-play::after,.fa-carta::after{display:none!important}</style>'
const pics = {film:['ideias/robo.webp','ideias/antena.webp','vitrine/robo-m.webp','ideias/robo.webp'],
  cartoon:['ideias/lumi.webp','ideias/lumi-5.webp','ideias/lumi-35.webp','vitrine/lumi-m.webp']}
for(const [key,names] of Object.entries(pics)) pics[key]=names.map(name=>fixture('home-zero/'+name))
function screen(voice, pics, mode) {
  const h=React.createElement, {flushSync}=ReactDOM
  const host=document.getElementById('app')
  const root=ReactDOM.createRoot(host)
  let now=0, hidden=false, events=[], cuts=[], latest, disposed=0, playing=0
  const base=Date.now()
  Date.now=()=>base+now*1000
  Object.defineProperty(document,'hidden',{get:()=>hidden})
  const ticks=new Set()
  window.setInterval=(fn)=>{ticks.add(fn);return fn}
  window.clearInterval=fn=>ticks.delete(fn)
  window.fetch=async()=>({ok:true,json:async()=>({seconds:165}),arrayBuffer:async()=>new ArrayBuffer(0)})
  window.AudioContext=class {
    resume(){return Promise.resolve()}
    decodeAudioData(){return Promise.resolve({duration:9})}
    createBufferSource(){return latest={connect(){},start(...args){cuts.push(args);playing++},disconnect(){},stop(){playing--}}}
    close(){disposed++;return Promise.resolve()}
  }
  let started
  HTMLMediaElement.prototype.play=function(){started=this;return Promise.resolve()}
  HTMLMediaElement.prototype.pause=function(){}
  const {PremiereStage}=M.premiere, {TopoDoFilme,SalaDoFilme}=M.film
  const {useNormal3112,useReadyTitle3112}=M['@/components/fluxoA/Espera3112']
  M['@/lib/analytics'].trackClosedEvent=async(n,d)=>events.push({n,...d})
  function App({surface,duration,done,retry,before,photo,sound,second,clipAt,unchecked,motor='standard'}) {
    useReadyTitle3112(done)
    const measured=useNormal3112(!done&&!before,motor,duration)
    const script=surface==='film'
      ? '[Pexels: robot] Nobody had ever seen that light. [Pexels: antenna] A signal came from the hills. [Pexels: stars] Something stirred beneath the glass. [Pexels: ending] Hidden ending.'
      : 'Lumi carried a tiny lantern. A path appeared between the trees. A glow danced in the mist. Hidden ending.'
    if(done)return h('div',{id:'finished'},'Your film is ready')
    const [one,two]=pics[surface], moving=now>=clipAt
    const photos=photo&&now>=30?[{url:one,cena:0}]:[]
    if(second&&now>=55) photos.push({url:two,cena:2})
    const items=[{key:'a',label:'Scene 1',status:moving?'ready':'working',url:moving?'#clip':null,posterUrl:moving?two:null,posterLimpo:moving}]
    const stage=h(PremiereStage,{surface,layout:'fluxo',items,fotos:photos,notify:false,title:'The signal',canLeave:now>=65,
      now:now<65?{text:'Waiting for confirmation'}:null,
      footnote:now<65?'Keep this tab open until we confirm your film request.':undefined,
      wait:'3–5 min left',status:now<65?'Getting your scenes ready to film':'Filming your scenes',desfocarPrevia:surface==='film',
      wait3112:before?undefined:{id:'test',start:base,duration,retry,motor,normal:mode==='test'?measured:165,script,pending:now<65,sent:now>=8,voice:sound&&now>=43?voice:null,checkedClip:moving&&!unchecked?'#clip':undefined}})
    return surface==='film'?h('main',{'data-fluxo-a-filme':'filming',className:'fluxo-filme render-workspace'},
      h(TopoDoFilme,{passo:'Filming'}),h('section',{className:'gv-card render-workspace-primary'},h(SalaDoFilme,{capa:one},stage)))
      : h(M['./Palco'].Palco,{tela:'filming',dados:{'data-create-shell':'cartoon'}},
        h(M['./Palco'].Topo,{produto:'cartoon',passo:'Filming',semConta:true}),
        h('div',{className:'fa-sala'},h('section',{className:'kkc-sec'},stage)))
  }
  const get=s=>host.querySelector(s)
  function check(value,msg){if(!value)throw Error(now+' '+msg+' '+host.innerText.slice(-150))}
  function click(text){
    const b=[...host.querySelectorAll('button')].find(b=>b.textContent.includes(text))
    check(b,'button '+text)
    flushSync(()=>b.click())
  }
  function show(sec,options={}) {
    now=sec
    flushSync(()=>{for(const tick of ticks)tick()
      root.render(h(App,{surface:'film',duration:15,sound:true,photo:true,second:true,clipAt:100,...options}))})
    const photoEl=get('.ew-photo[hidden] img')
    if(photoEl)flushSync(()=>photoEl.dispatchEvent(new Event('load')))
    if(started){const v=started;started=null;flushSync(()=>v.dispatchEvent(new Event('playing')))}
  }
  function reset(){flushSync(()=>root.render(null));sessionStorage.clear();events=[];hidden=false}
  function visibility(value,sec){now=sec;hidden=value;flushSync(()=>document.dispatchEvent(new Event('visibilitychange')))}
  async function run(){
    reset()
    for(const surface of ['film','cartoon'])for(const duration of [15,30]){
      cuts=[]
      for(const retry of [false,true]) {
        reset()
        for(let i=0;i<=240;i++) {
          show(i,{surface,duration,retry:retry&&i>=90,clipAt:retry?200:100,done:i>=230})
          check(!/Not quite|Waiting for confirmation|Keep this tab open|Hidden ending|Pexels:/.test(host.textContent),'retired text or spoiler')
          if(i<30)check(get('.ew-story p')?.textContent.length>0,'empty board')
          if(i===5)check(get('.ew-story span').textContent==='Scene 1'&&get('h1').textContent==='Casting your lead'&&host.textContent.includes('Stay a few more seconds'),'casting')
          if(i===10)check(get('.ew-story span').textContent==='Scene 2'&&get('h1').textContent==='Setting the light for scene 1','light')
          if(i===20)check(get('.ew-story span').textContent==='Scene 3','third card')
          if(i===40)check(get('h1').textContent==='Checking every picture'&&!host.textContent.includes('Stay a few more seconds'),'checking')
          if(i===65)check(get('h1').textContent==='Camera rolling','rolling')
          if(i===32)check(get('.ew-caption')?.textContent===(surface==='film'?'Nobody had ever seen that light.':'Lumi carried a tiny lantern.')&&!get('.ew-action button'),'caption')
          if(i===50)check(host.textContent.includes('Hear the first line'),'line')
          if(i===78)check(host.textContent.includes('Scene 2, coming up'),'scene')
          if(i===90&&retry)check(host.textContent.includes('The first take failed.'),'retry')
          if(i===(retry?200:100)){
            const v=get('video')
            check(v?.muted&&host.textContent.includes('First look')&&get('[data-playing]'),'muted autoplay '+v?.muted+' '+!!get('[data-playing]'))
            check(Math.abs(v.getBoundingClientRect().width-innerWidth)<2,'full width '+v.getBoundingClientRect().width)
          }
          if(i>=230)check(get('#finished')&&document.title==='▶ Your film is ready','ready')
        }
        check(events.filter(e=>e.n==='espera_momento_visto').length===4,'impressions '+JSON.stringify(events))
        check(!cuts.length&&!playing,'unsolicited audio')
        check(events.some(e=>e.moment==='portrait'&&e.seconds===30&&e.surface===surface),'photo')
      }
      reset();show(31,{surface,duration});visibility(true,32);show(55,{surface,duration});visibility(false,77)
      check(get('h1').textContent==='Scene 2, coming up'&&!events.some(e=>e.moment==='line'),'hidden')
      reset();show(32,{surface,duration});flushSync(()=>root.render(null));show(40,{surface,duration})
      check(get('.ew-caption')&&events.length===1,'reload')
      reset();show(35,{surface,duration,photo:false});check(!get('.ew-action button'),'missing photo')
      show(53,{surface,duration,sound:false});check(!get('.ew-action button'),'missing voice')
      show(79,{surface,duration,second:false});check(!host.textContent.includes('Scene 2'),'missing second')
      for(const i of [32,50,78,100]){
        reset();show(i,{surface,duration})
        if(i===50){click('Hear the first line');await new Promise(r=>setTimeout(r,5));check(playing===1,'playing')}
        show(i,{surface,duration,done:true});check(get('#finished')&&!playing,'immediate')
      }
    }
    reset();show(50);click('Hear the first line');await new Promise(r=>setTimeout(r,5))
    check(host.textContent.includes('Nobody')&&!host.textContent.includes('Until')&&cuts.at(-1)[2]===4.35,'cut')
    flushSync(()=>latest.onended());show(58);check(host.textContent.includes('The rest is being filmed.'),'end')
    flushSync(()=>root.render(null));show(63);check(!get('.ew-action button'),'no replay')
    reset();show(50);click('Hear the first line');visibility(true,51);check(!playing&&disposed,'hidden audio')
    reset();show(50);click('Hear the first line');show(51,{clipAt:51});check(get('video')&&!playing,'clip preempts')
    reset();show(100,{unchecked:true});check(get('video[data-protected]')&&!events.some(e=>e.moment==='motion'),'safety before clearance')
    show(101);check(!get('video[data-protected]')&&events.some(e=>e.moment==='motion'&&e.seconds===101),'cleared')
    reset();show(45,{motor:'omni',duration:30});await new Promise(r=>setTimeout(r,20))
    check(document.title==='About 2 min left','measured title '+document.title)
    visibility(true,50);show(80,{motor:'omni',duration:30,retry:true});visibility(false,90)
    check(host.textContent.includes('The first take failed.'),'retry on return')
    flushSync(()=>root.render(null));show(95,{motor:'omni',duration:30,retry:true})
    check(document.title.includes('Filming again'),'retry after reload')
    reset();show(32,{before:true});check(get('.fa-espera')&&!get('.ew-room'),'baseline')
    // Use the browser's native offline audio graph. Mark the next sentence
    // with a different sample value so that even a single leaked sample fails.
    reset()
    const hz=16000
    const graph=new OfflineAudioContext(1,6*hz,hz)
    const samples=graph.createBuffer(1,6*hz,hz)
    samples.getChannelData(0).fill(.25)
    samples.getChannelData(0).fill(.75,Math.round(4.36*hz))
    let render
    window.AudioContext=class {
      resume(){return Promise.resolve()}
      decodeAudioData(){return Promise.resolve(samples)}
      get destination(){return graph.destination}
      createBufferSource(){
        const source=graph.createBufferSource()
        const start=source.start.bind(source)
        source.start=(...args)=>{start(...args);render=graph.startRendering()}
        return source
      }
      close(){return Promise.resolve()}
    }
    const line=M['@/lib/espera3112'].primeiraFrase3112(voice)
    M['@/components/fluxoA/Espera3112'].playLine(voice,line,()=>{},()=>{throw Error('offline audio')})
    await new Promise(r=>setTimeout(r,5))
    const rendered=(await render).getChannelData(0)
    check(rendered[hz]===.25&&rendered.slice(Math.ceil(4.35*hz)).every(v=>v===0),'offline cut')
    document.body.innerHTML='<b>WAIT_OK</b>'
  }
  if(mode==='test'){run().catch(e=>{document.body.textContent='WAIT_ERROR '+e.stack});return}
  const [width,height]=mode
  document.body.style='display:grid;grid-template-columns:repeat(4,'+width+'px)'
  const frames=[]
  for(const surface of ['film','cartoon']) for(const before of ['old','new']){
  reset()
  if(before==='new')sessionStorage.setItem('kineo:wait:test',JSON.stringify({start:base,clock:{elapsed:0,target:165},seen:[]}))
  const fragments=[]
  for(const n of [5,10,20,32,40,50,58,78,100,130]){
    show(n,{surface,before:before==='old'})
    if(n===58&&before!=='old'){
      flushSync(()=>root.render(null))
      const saved=JSON.parse(sessionStorage.getItem('kineo:wait:test'))
      saved.heard=true
      sessionStorage.setItem('kineo:wait:test',JSON.stringify(saved));show(n,{surface})
    }
    for(const v of host.querySelectorAll('video')){
      v.removeAttribute('src');v.poster=pics[surface][n===100?2:3]
    }
    for(const img of host.querySelectorAll('img')) {img.loading='eager';img.decoding='sync'}
    fragments.push(host.innerHTML)
  }
  frames.push(fragments)
  }
  document.body.innerHTML=''
  const head=document.head.innerHTML
  for(let i=0;i<10;i++)for(const column of frames){
    const html=column[i]
    const frame=document.createElement('iframe')
    frame.style='display:block;width:'+width+'px;height:'+height+'px;border:none'
    frame.srcdoc='<!doctype html>'+head+html
    document.body.appendChild(frame)
  }
}

const libs = ['react','react-dom'].map(lib=>'<script src="'+pathToFileURL(resolve('node_modules/'+lib+'/umd/'+lib+'.production.min.js')).href+'"></script>').join('')
const init = {
  '@/lib/ui/espera3112.json':JSON.parse(read('lib/ui/espera3112.json')),
  '@/lib/ui/criacao/ideias.json':{}, '@/lib/analytics':{},
}
const edge=process.env.EDGE_EXE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
function browser(mode,width,height,output) {
  const html=base+'<body><div id="app"></div>'+libs+'<script>window.onerror=(m)=>{document.body.textContent="WAIT_ERROR "+m};const M=Object.assign('+JSON.stringify(init)+',{' +
    "react:React,'next/link':'a','@/lib/ui/useTextosCriacao':{useTextosCriacao:()=>null},'@/components/InterfaceLanguage':{useInterfaceLanguage:()=> 'en',useUiCopy:()=>s=>s},"+
    "'@/lib/analytics':{trackEvent:async()=>{}},'@/lib/siteNovoContext':{useSiteNovoActive:()=>false},'@/components/homeZero/emCena':{useMovimento:()=>true},"+
    "'./luz':{useLuzDoFilme:()=>'#ff934e'},'./EsperaPerguntas0511':()=>null});"+bundle+'\n;('+screen.toString()+')('+JSON.stringify(voice)+','+JSON.stringify(pics)+','+JSON.stringify(mode)+')</script>'
  writeFileSync(dir+'/stage.html',html)
  const result=spawnSync(edge,['--headless','--disable-background-networking','--disable-gpu','--no-first-run',
    '--disable-extensions','--no-default-browser-check','--user-data-dir='+dir+'/local','--force-device-scale-factor=1',
    '--host-resolver-rules=MAP * ~NOTFOUND','--hide-scrollbars','--window-size='+width+','+height,
    '--virtual-time-budget=2000',...(process.env.EDGE_LOCAL_TEST?['--no-sandbox']:[]),
    output?'--screenshot='+output:'--dump-dom',pathToFileURL(dir+'/stage.html').href],
    {timeout:180000,windowsHide:true,maxBuffer:8000000,encoding:'utf8'})
  assert.equal(result.status,0,[result.error?.message,result.stderr?.slice(-400)].join(' '))
  if(!output)assert.ok(result.stdout.includes('<body><b>WAIT_OK</b>'),result.stdout.split('<body>').at(-1).slice(0,720)||result.stderr?.slice(-400))
}
if(process.argv.includes('--gallery')) gallery()
else if(!existsSync(edge)) console.log('PULEI: sem navegador')
else if(!process.argv.includes('--photos')) {
  browser('test',390,844)
  console.log('Film + Cartoon: React, visibility, reload, sound, delivery, events OK')
} else {
  for(const [w,h] of [[390,844],[1440,900]]){
    if(process.env.FRAME_WIDTH && +process.env.FRAME_WIDTH!==w) continue
    const target=dir+'/'+w+'.png'
    browser([w,h],4*w,10*h,target)
    const bytes=readFileSync(target)
    assert.equal(bytes.readUInt32BE(16),4*w)
    assert.equal(bytes.readUInt32BE(20),10*h)
    const crop=String.raw`
param([int]$width)
Add-Type -AssemblyName System.Drawing
$dir=(Resolve-Path scripts/.obra-local/espera3112).Path
$source=[Drawing.Bitmap]::new("$dir/$width.png")
$height=[int]($source.Height/10)
$small=[Drawing.Bitmap]::new(1000,[int]($source.Height*1000/$source.Width))
$graphics=[Drawing.Graphics]::FromImage($small)
$graphics.DrawImage($source,0,0,$small.Width,$small.Height)
$graphics.Dispose()
$small.Save("$dir/m$width.jpg",[Drawing.Imaging.ImageFormat]::Jpeg)
$small.Dispose()
for ($row=0;$row -lt 10;$row++) {
 for ($col=0;$col -lt 4;$col++) {
  $rect=[Drawing.Rectangle]::new(($col*$width),($row*$height),$width,$height)
  $picture=$source.Clone($rect,$source.PixelFormat)
  $picture.Save("$dir/$width-$row-$col.jpg",[Drawing.Imaging.ImageFormat]::Jpeg)
  $picture.Dispose()
 }
}
$source.Dispose()
`
    const result=spawnSync('powershell.exe',['-NoProfile','-Command','& { '+crop+'\n} '+w],{windowsHide:true,encoding:'utf8'})
    assert.equal(result.status,0,result.stderr)
    console.log('Captured',w,h)
  }
  if (!process.env.FRAME_WIDTH) gallery()
}

function gallery(){
  const seconds=[5,10,20,32,40,50,58,78,100,130]
  const notes=['Primeira cena','Segunda cena','Terceira cena','A primeira foto','A frase na foto','Convite para ouvir','Depois da primeira frase','A segunda cena','Primeira imagem em movimento','Reta final']
  const sections=[]
  for(const width of [390,1440])for(const [offset,name] of [[0,'Film'],[2,'Cartoon']]){
    const height=width===390?844:900
    const label=name+' · '+width+' × '+height
    const photos=seconds.map((second,i)=>{
      const pair=['Antes','Interno'].map((version,j)=>{
        const jpg=readFileSync(dir+'/'+width+'-'+i+'-'+(offset+j)+'.jpg')
        return '<figure><figcaption>'+version+'</figcaption><img width="'+width+'" height="'+height+'" alt="'+label+' · '+second+' s · '+version+'" src="data:image/jpeg;base64,'+jpg.toString('base64')+'"></figure>'
      }).join('')
      return '<article><h3><b>'+second+' s</b>'+notes[i]+'</h3><div class="pair">'+pair+'</div></article>'
    }).join('')
    sections.push({id:name+width,label,photos,width})
  }
  const html='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kineo · A espera pelo primeiro filme</title><style>'+
    '*{box-sizing:border-box}body{margin:0 auto;background:#101113;color:#eee;font:17px/1.5 system-ui,sans-serif}header,section,nav{max-width:1480px;margin:auto;padding:2rem 4%}header{padding-bottom:0}h1{font-size:clamp(2rem,5vw,4.5rem);line-height:1.04;letter-spacing:-.04em;margin:.4em 0}p{max-width:72ch;color:#bbc0c6}b,small,figcaption{color:#ff994e}small{letter-spacing:.1em}nav{display:flex;gap:12px;flex-wrap:wrap;padding-block:1rem;background:#101113}a{font-size:14px;text-decoration:none;color:white;border:1px solid #555;border-radius:30px;padding:8px 14px}a:hover,a:focus-visible{background:#ff994e;color:#111}section{border-top:1px solid #474749}h2{font-size:32px}article{margin-bottom:48px;break-inside:avoid}h3{font-weight:500}b{display:inline-block;width:4em}figure{margin:0;min-width:0}figcaption{font-size:14px;margin-bottom:10px}figure:first-child figcaption{color:#bbc0c6}.pair{display:grid;grid-template-columns:repeat(2,1fr);gap:clamp(8px,2vw,24px)}img{display:block;width:100%;height:auto;border-radius:12px;outline:1px solid #343539}.phone{max-width:940px}@media(max-width:650px){.desktop .pair{grid-template-columns:1fr}}'+
    '</style><header id="top"><small>KINEO · 31 DE DEZEMBRO · 2026</small><h1>A espera pelo primeiro filme</h1><p>Capturas locais dos componentes React no Edge. À esquerda, a espera atual. À direita, a versão interna.</p><p>Cenário simulado de 15 s com imagens da casa e mediana de teste de 165 s a partir do envio. As fotos chegam aos 30 e 55 s. O pedido volta aos 65 s. O quadro de 58 s mostra o fim da fala. Em 100 e 130 s, imagens estáticas representam o vídeo liberado. Avisos do navegador e perguntas auxiliares estão ocultos.</p></header><nav>'+
    sections.map(s=>'<a href="#'+s.id+'">'+s.label+'</a>').join('')+'</nav>'+
    sections.map(s=>'<section id="'+s.id+'" class="'+(s.width===390?'phone':'desktop')+'"><h2>'+s.label+'</h2>'+s.photos+'<a href="#top">Voltar ao início</a></section>').join('')+'</html>'
  assert.equal(html.match(/<img /g).length,80)
  assert.doesNotMatch(html,/<script|https?:\/\//i)
  for(const [,w,h,b64] of html.matchAll(/<img width="(\d+)" height="(\d+)"[^>]+base64,([^"]+)"/g)) {
    const jpeg=Buffer.from(b64,'base64')
    const i=jpeg.indexOf(Buffer.from([255,192]))
    assert.equal(jpeg.readUInt16BE(i+5),Number(h))
    assert.equal(jpeg.readUInt16BE(i+7),Number(w))
  }
  writeFileSync('docs/semana-3/espera-3112.html',html)
  console.log('Saved 80 images')
}

