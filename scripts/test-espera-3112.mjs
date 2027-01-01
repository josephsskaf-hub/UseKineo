// Offline. node scripts/test-espera-3112.mjs [--public] [--compare] [--photos]
import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync, execFileSync } from 'node:child_process'
import ts from 'typescript'
import { mundoDaRota, ENV_FALSO } from './test-support/rota-do-filme-2412.mjs'
const publicMode=process.argv.includes('--public')
const read = path => {
  const source=readFileSync(path,'utf8')
  return path==='lib/espera3112.ts' && !publicMode ? source.replace(": Release = 'public'",": Release = 'internal'") : source
}
const compare=process.argv.includes('--compare')
const baseline=path=>compare?execFileSync('git',['show','2dcfe52eb:'+path],{encoding:'utf8',windowsHide:true}):read(path)
const code = (path, text = read(path)) => {
  const result = ts.transpileModule(text, { fileName: path, reportDiagnostics: true, compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true,
  } })
  assert.deepEqual(result.diagnostics, [], path)
  return result.outputText
}
const core = 'lib/espera3112.ts'
assert.match(readFileSync(core,'utf8'),/ESPERA_QUE_PRENDE_3112: Release = 'public'/)
console.log(publicMode?'public':'internal (simulated)')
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
  const args={internalWait3112:false,motorEspera:'standard',normalEspera:165,pendingFilm:true,stage:'starting',sent3112:id,
    structuredScriptRef:{current:'Approved script'},script:'Approved script',waiting:{id,start:10,models:[],retry:false},newWait:true,generationAttemptRef:{current:id},
    geracaoInicioRef:{current:10},duration:15,motor3112:model.motor3112,aiEngine:'seedance',phase:'generating',
    early3112:undefined,serverWatermark:null,recuperandoLongo:false,firstLook:{refilming:false},retry3112:null,historia2912:{voz:voice},voice}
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
  assert.equal(m.esperaAtiva3112(false), publicMode)
  assert.equal(m.esperaAtiva3112(false,'internal'),false)
  assert.equal(m.esperaAtiva3112(true), true)
  assert.equal(m.esperaAtiva3112(true, 'off'), false)
  assert.equal(m.esperaAtiva3112(false, 'public'), true)
  assert.equal(m.repetiu3112({motor_2912:{kling:'race'}}),false)
  assert.equal(m.repetiu3112({motor_2912:{reenvio:'enviando'}}),false)
  assert.equal(m.repetiu3112({motor_2912:{reenvio:'aceito'}}),true)
  assert.equal(m.repetiu3112({motor_2912:{segundaChance:{estado:'aceito'}}}),true)
  assert.equal(m.retryCount3112({motor_2912:{reenvio:'aceito',reenviosFala:2}}),2)
  const sample=(n,motor,s)=>Array.from({length:n},(_,i)=>({motor,duracao:15,pedido_ms:6000,ate_resposta_ms:6000+(s+i)*1000}))
  const rows=sample(12,'omni',170)
  assert.equal(m.normal3112(rows,'standard',15),178)
  assert.equal(m.percentil75(rows,'omni',30),null)
  assert.equal(m.percentil75(rows,'kling4',15),null)
  assert.equal(m.percentil75(rows.slice(0,9),'omni',15),null)
  assert.equal(m.percentil75(rows.slice(0,10),'omni',15),177)
  const pool=[...sample(38,'omni',120),...sample(12,'kling4',210),...sample(10,'h3',400)]
  assert.equal(m.normal3112(pool,'standard',15),407)
  const edge=[...sample(90,'omni',120),...sample(10,'h3',400)]
  assert.equal(m.normal3112(edge,'standard',15),407)
  assert.equal(m.normal3112([...edge,...sample(1,'omni',120)],'standard',15),187)
  assert.equal(m.normal3112(pool,'standard',45),null)
  // Os filmes mais novos mandam no relógio. Sem amostra nova que baste, vale a janela inteira.
  const conta=read('app/api/film-preview/wait/route.ts').split('\n').find(l=>l.includes('return Object.fromEntries([...engines]')).trim()
  const relogio=(rows,texto=conta)=>Function('rows','duration','engines','normal3112',texto)(rows,15,new Set(['standard','omni','kling4']),m.normal3112)
  const novas=[...sample(20,'omni',150),...sample(40,'omni',300)]
  assert.deepEqual(relogio(novas),{standard:164,omni:164,kling4:null})
  assert.deepEqual(relogio([...sample(6,'omni',150),...sample(14,'kling4',300),...sample(40,'omni',300)]),{standard:310,omni:328,kling4:310})
  assert.ok(relogio(novas,conta.replace('rows.slice(0, 20)','rows')).omni>300)
  assert.equal(m.referencia3112('standard', 30), 600)
  assert.equal(m.referencia3112('standard', 15), 300)
  const start=m.tick3112({elapsed:0,target:null},0,150,false,'omni')
  assert.ok(start.progress > 0)
  const fallback=m.tick3112({elapsed:0,target:null},0,300,false,'omni',true)
  const rolling=m.tick3112({...start,elapsed:119,target:300},120,300,0,'omni',false,true)
  assert.deepEqual([rolling.target,rolling.rolled,m.tempo3112(rolling),m.minutes3112(rolling)],[220,true,'About # min left',2])
  assert.equal(m.tempo3112(m.tick3112(rolling,190,300,0,'omni',false,true)),'Almost there')
  assert.equal(m.tick3112(m.tick3112(rolling,150,300,0,'omni'),151,400,0,'omni').target,220)
  assert.equal(m.tick3112(rolling,130,300,1,'omni',false,true).target,340)
  assert.equal(m.tick3112({...start,elapsed:119,target:150},120,300,0,'omni',false,true).target,150)
  assert.equal(m.tick3112({...start,elapsed:119,target:300},120,300,0,'omni').rolled,undefined)
  assert.equal(m.tick3112(fallback,2,401,false,'omni').target,401)
  const last=m.tick3112(start,100,150,false,'omni')
  const switched=m.tick3112(last,101,220,true,'kling4')
  assert.equal(switched.target,321)
  assert.equal(switched.notice,'switch')
  assert.equal(m.tick3112(switched,102,220,true,'kling4').noticeAt,101)
  const take=m.tick3112(start,60,150,1,'omni')
  assert.equal(take.target,270)
  assert.equal(m.tick3112(take,290,150,2,'omni').target,410)
  for(const saved of [last,switched,take]){
    const restored=m.tick3112(JSON.parse(JSON.stringify(saved)),120,600,2,'standard',true)
    for(const field of ['motor','target','notice','switches','noticeAt'])assert.equal(restored[field],saved[field],field)
    assert.equal(m.tick3112(restored,121,600,false,saved.motor).target,saved.target)
  }
  assert.equal(m.tick3112(take,65,150,2,'omni').target,390)
  assert.equal(m.tick3112(switched,102,220,true,'kling4').target,321)
  assert.ok(switched.progress >= last.progress)
  const back=m.tick3112(switched,120,150,true,'omni')
  assert.equal(back.target,270)
  const tab=new Map(), other={getItem:key=>tab.get(key),setItem:(k,v)=>tab.set(k,v)}
  assert.ok(m.retryNotice3112(other,'a'))
  assert.ok(!m.retryNotice3112({...other},'a'))
  assert.ok(m.retryNotice3112(other,'b'))
  assert.equal(m.motor3112('seedance', ['google/gemini-omni-flash/v1.2']), 'omni')
  assert.equal(m.tempo3112({ target: 120, elapsed: 0 }), 'About # min left')
  assert.equal(m.tempo3112({ target: 120, elapsed: 60 }), 'About 1 min left')
  for(const [left,min] of [[61,2],[120,2],[121,3]])assert.equal(m.minutes3112({target:left,elapsed:0}),min)
  for(const [left,label] of [[31,'About 1 min left'],[30,'Almost there'],[-14,'Almost there'],[-15,'Taking a little longer.']]) assert.equal(m.tempo3112({target:120,elapsed:120-left}),label)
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
      assert.equal(state.target, target + (retry && sec >= 98 ? 120 : 0))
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
  ["if (motor === 'standard' && previous.motor","if (false && previous.motor"],
  ['Math.max(target ?? seconds, seconds)','(target ?? seconds)'],['count * 10 < total','count * 5 < total'],
  ['count * 10 < total','count * 10 <= total'],['count * 10 < total','false'],['Math.max(longest ?? 0','Math.min(longest ?? Infinity'],['times.length < 10','times.length < 9'],
  ["motor?.reenvio === 'aceito'", "motor?.reenvio === 'enviando'"],
  ["mode === 'internal' && internal","mode === 'internal'"], ['second >= 50','second >= 51'],
  ['second >= 75','second >= 74'], ['if (motion)','if (false)'], ['if (ready)','if (false)'],
  ['row.motor !== motor','false'], ['row.duracao !== duration','false'],
  ['delta * 120','delta * 60'],['else if (delta > 0)','else if (delta > 0 && !previous.attempts)'],['motor.reenviosFala ?? 1','1'],
  ['times.length * 0.75','times.length * 0.5'],['left <= -15','left < -15'],['left <= 30','left < 30'],
  ['Math.ceil(((clock.target','Math.round(((clock.target'],["notice = 'switch'","notice = 'retry'"],
  ['previous.motor !== motor','false'],['previous.progress ?? 3','3'],['if (storage.getItem(key))','if (false)'],
  ['first.start + 5','first.start + 8'], ['voice.cenas[1] ?? Infinity','Infinity'],
  ['voice.palavras[words.length]?.start ?? Infinity','Infinity'], ['if (boundary >= 0) { found','if (false) { found'],
]
for (const [a,b] of mutants) {
  assert.ok(read(core).includes(a))
  const mutated = compile(read(core).replace(a,b))
  assert.throws(() => verify(mutated), assert.AssertionError, a)
}
console.log('Clock 0–240, cut, flags, p75, mutations:', mutants.length, 'OK')


// Only the database adapter, external media, clock and authenticated session are doubles.
function offline(path, deps={}, globals={}, text=read(path)) {
  const exports={}
  Function('exports','require',...Object.keys(globals),code(path,text))(exports,k=>deps[k]??{},...Object.values(globals))
  return exports
}
const waitPath='app/api/film-preview/wait/route.ts', firstPath='app/api/film-preview/first/route.ts'
const photosPath='lib/growth/fotosDaEspera2712.ts', previewPath='lib/preview3112.ts'
const waitModel=compile(read(core))

const storyPath3112='lib/storyboard3112.ts'
const storyboard=text=>offline(storyPath3112,{'./scriptParser':{parseUserScript:narration=>({segments:[],narration})}}, {},text)
function steps(api) {
  for(const n of [3,5,9])for(const sound of [false,true])for(const photos of [[],[1],[2],[1,2]])for(const seen of [[],[2,3]]) {
    const board=api.middleCards3112(Array.from({length:n},(_,i)=>i===n-1?'Behind the last door there was a secret.':'Beat '+(i+1)+' arrived.').join(' '))
    const sequence=[]
    let turn=0
    const still=scene=>[scene===1?'portrait':'scene2',scene,photos.includes(scene)?scene:0]
    for(let scene=3;scene<n;scene++){
      if(seen.includes(scene-1))continue
      sequence.push(['scene3',scene,0])
      if(photos.length)sequence.push(still(photos[turn++%photos.length]))
    }
    if(sound)sequence.push(['line2',2,photos.includes(1)?1:0])
    sequence.push(['ending',n,0])
    while(sequence.length<24)sequence.push(still(1),still(2))
    assert.equal(board.ending,'Behind the last door there\u2026')
    let previous
    for(let sec=0;sec<=600;sec++){
      const pick=(motion,data=board)=>api.middleStep3112(sec,data,seen,sound,motion,photos.includes(1),photos.includes(2))
      if(sec<97){assert.deepEqual(pick(false),sec>=75&&photos.join()==='1'?{moment:'scene2',scene:2,text:board.cards[1],photo:0}:null);assert.equal(pick(true),null);continue}
      const step=pick(false), slot=Math.floor((sec-97)/22)
      assert.ok(step)
      assert.deepEqual(step,pick(false,JSON.parse(JSON.stringify(board))))
      assert.equal(pick(true),null)
      assert.deepEqual([step.moment,step.scene,step.photo],sequence[slot])
      if(step.moment!=='line2')assert.equal(step.text,step.moment==='ending'?board.ending:board.cards[step.scene-1])
      if((sec-97)%22===0)assert.notDeepEqual(step,previous)
      previous=step
      assert.ok(!step.text.includes('secret'))
    }
  }
  for(const end of ['He won.','Gone.','A single bell rings.'])assert.ok(!api.middleCards3112('First. Next. '+end).ending.includes(end))
}
steps(storyboard(read(storyPath3112)))
for(const [from,to] of [['seconds < 97','seconds < 98'],['seconds < 75','seconds < 76'],['portrait && !second && cards[1]','portrait && cards[1]'],['/ 22','/ 21'],['!shown.includes(i)','true'],['slot % 2 === 1','false'],['text: cards[index], photo: 0','text: cards[index], photo: 1'],
  ['Math.min(5,','Math.min(6,'],['if (next &&','if (false &&'],['|| motion','|| false'],['words.length - 1','words.length']]){
  assert.throws(()=>steps(storyboard(read(storyPath3112).replace(from,to))),assert.AssertionError,from)
}
function cutProof(api){
  const script='Nobody had ever seen that light. Until today. She opened it.'
  const full={...voice,cenas:[0,4.5,6],palavras:[...voice.palavras,{word:'She',start:6,end:6.4}]}
  const second=api.segundaFrase3112(full,script)
  assert.deepEqual([second.start,second.end,second.words.map(w=>w.word)],[4.5,5.85,['Until','today.']])
  assert.equal(api.segundaFrase3112(full,script.split(' She')[0]),null)
  assert.equal(api.segundaFrase3112(full,script.replace('Until','Later')),null)
  assert.equal(api.segundaFrase3112({...full,cenas:[0,4.5,5.4]},script),null)
  assert.equal(api.segundaFrase3112({...full,cenas:[0,4.5]},script),null)
  for(const text of ['Dr. Moss opened the door. Nobody spoke. The clock struck.','The night was quiet. He arrived at 5 p.m. with the gold.','It took 3.5 hours. He slept. Then he left.','The night was quiet. Mr. Lee won. He left.'])assert.ok(api.semCorte3112(text),text)
  for(const text of [script,'He ran. She did too. Nobody saw.','A cat sat. It slept. The end.'])assert.ok(!api.semCorte3112(text),text)
  for(const [i,k,v] of [[8,'start',5.6],[5,'end',4.8],[7,'end',11],[6,'word','Un.til']]){
    const altered=structuredClone(full);altered.palavras[i][k]=v
    assert.equal(api.segundaFrase3112(altered,script),null)
  }
}
cutProof(waitModel)
for(const from of ['voice.palavras[start - 1].end > words[0].start','words[words.length - 1].end > next.start']){
  assert.throws(()=>cutProof(compile(read(core).replace(from,'false'))),assert.AssertionError)
}
for(const path of ['lib/analytics.ts','app/api/events/route.ts'])assert.ok(read(path).includes("'scene2', 'scene3', 'line2', 'ending'"))
assert.equal(waitModel.meioAtivo3112(false),true)
const house=compile(read(core).replace("MEIO_DA_ESPERA_3112: Release = 'public'","MEIO_DA_ESPERA_3112: Release = 'internal'"))
assert.ok(house.meioAtivo3112(true)&&!house.meioAtivo3112(false))
console.log('Middle 0-600, second cut, flags and 11 mutants OK')
const example=waitModel.tick3112({elapsed:0,target:null},0,180,0,'omni')
for(const at of [0,60,150,195]){
  const clocks=['normal','retry','switch'].map(kind=>{
    const switched=at>=60&&kind==='switch', motor=switched?'kling4':'omni', seconds=Number(kind==='retry'&&at>=60)
    const state=waitModel.tick3112(example,Math.min(at,60),180,seconds,motor)
    const clock=waitModel.tick3112(state,at,180,seconds,motor)
    return waitModel.tempo3112(clock).replace('#',waitModel.minutes3112(clock))
  })
  console.log(at,...clocks)
}
const react=(await import('react')).default
const {renderToStaticMarkup}=await import('react-dom/server')
const stagePath='components/premiere/Premiere.tsx', viewPath='components/fluxoA/Espera3112.tsx'
const globals={React:react}
const view=offline(viewPath,{react,'@/lib/espera3112':waitModel,'./useFluxoCopy':{useFluxoCopy:()=>s=>s},
  '@/lib/storyboard3112':{...storyboard(read(storyPath3112))}},globals)
function proofStage(surface,text) {
  const {PremiereStage}=offline(stagePath,{react,'@/components/fluxoA/Espera3112':view},globals,text)
  for (const checkedClip of [undefined,'#approved']) {
    const html=renderToStaticMarkup(react.createElement(PremiereStage,{surface,layout:'fluxo',notify:false,
      items:[{status:'ready',url:'#unchecked'}],wait3112:{id:'stage',script:'Opening.',duration:15,motor:'omni',checkedClip}}))
    assert.ok(!html.includes('#unchecked'))
    assert.equal(html.includes('First look'),!!checkedClip)
    assert.equal(html.includes('<video'),!!checkedClip)
  }
}
for(const surface of ['film','cartoon']) {
  const text=read(stagePath)
  proofStage(surface,text)
  assert.throws(()=>proofStage(surface,text.replace('wait={props.wait3112}',"wait={{...props.wait3112,checkedClip:items[0].url}}")),assert.AssertionError)
}
const preview=read(previewPath)
assert.ok(read('app/create/[tab]/page.tsx').includes('espera3112={!!user && esperaAtiva3112(contaDaCasaExata(user.email))}'))
async function mime(text,client) {
  const {isNdjson3112,readCompose3112}=offline(previewPath,{}, {},text)
  const gate=client.match(/if \((newWait && [^\n]+)\) \{\s*res = await readCompose3112/)[1]
  for(const type of ['application/x-ndjson','application/x-ndjson; charset=utf-8','application/x-ndjson-other']) {
    const res=new Response('{"checkedClip":"one"}\n{"status":200,"body":"done"}',{headers:{'Content-Type':type}})
    const ok=!type.endsWith('other')
    assert.equal(Function('newWait','isNdjson3112','res','return '+gate)(false,isNdjson3112,res),false)
    assert.equal(Function('newWait','isNdjson3112','res','return '+gate)(true,isNdjson3112,res),ok)
    const urls=[]
    const result=await readCompose3112(res,'one',(url,marked)=>urls.push([url,marked]))
    assert.deepEqual(urls,ok?[['one',true]]:[])
    if(ok)assert.equal(await result.text(),'done')
  }
}
const clientSource=read('app/(dashboard)/generate/GenerateClient.tsx')
await mime(preview,clientSource)
await assert.rejects(mime(preview.replace('show(checkedClip, watermark !== false','show(checkedClip, watermark === true'),clientSource),assert.AssertionError)
await assert.rejects(mime(preview.replace(".split(';', 1)[0]",''),clientSource),assert.AssertionError)
await assert.rejects(mime(preview,clientSource.replace("isNdjson3112(res.headers?.get('content-type'))","res.headers?.get('content-type') === 'application/x-ndjson'")),assert.AssertionError)
function cartoonGate(text) {
  const expr=text.match(/url: (pronta .*? : null),/)[1].replace('c!.','c.')
  const enabled=waitModel.esperaAtiva3112(!publicMode)
  const url=Function('pronta','espera3112','esperaAtiva3112','c','return '+expr)
  assert.equal(url(true,enabled,waitModel.esperaAtiva3112,{url:'#raw'}),null)
  assert.equal(url(true,false,waitModel.esperaAtiva3112,{url:'#raw'}),publicMode?null:'#raw')
}
const cartoonSource=read('components/kidsCartoon/KidsCartoonTemplate.tsx')
cartoonGate(cartoonSource)
assert.throws(()=>cartoonGate(cartoonSource.replace('pronta && !espera3112 && !esperaAtiva3112(false)','pronta')),assert.AssertionError)

async function verdictProof(text) {
  let now=0, expire
  const {earlyCheck3112}=offline(previewPath,{}, {Date:{now:()=>now},setTimeout:(fn,ms)=>{assert.equal(ms,8000);expire=fn},clearTimeout(){}},text)
  for (const [veredito,ms,ok] of [['limpo',7999,true],['barrado',500,false],['sem_conferir',10,false],['limpo',8000,false]]) {
    let count=0
    earlyCheck3112(async()=>{now+=ms;return {veredito,ms,usd:0}},()=>count++)
    await Promise.resolve()
    assert.equal(count,Number(ok))
  }
  let finished, seen=false
  earlyCheck3112(()=>new Promise(r=>{finished=r}),()=>seen=true)
  expire();finished({veredito:'limpo',ms:1});await Promise.resolve();assert.equal(seen,false)
}
await verdictProof(preview)
for(const [from,to] of [["v.veredito === 'limpo'",'true'],['remaining() > 0','true'],['active &&','']]){
  let mutant=preview.replace(from,to)
  if(from.startsWith('remaining'))mutant=mutant.replace('v.ms < limit3112','v.ms <= limit3112')
  await assert.rejects(verdictProof(mutant),assert.AssertionError)
}
const {stream3112,readCompose3112}=offline(previewPath)
function markProof(text) {
  const {Espera3112}=offline(viewPath,{react,'@/lib/espera3112':waitModel,'./useFluxoCopy':{useFluxoCopy:()=>s=>s},
    '@/lib/storyboard3112':{...storyboard(read(storyPath3112))}},globals,text)
  for(const watermark of [undefined,true,false]){
    const wait={id:'marked',script:'Opening.',duration:15,motor:'standard',checkedClip:'one',markWidth:1600,markY:'6%',watermark}
    const html=renderToStaticMarkup(react.createElement(Espera3112,{wait,surface:'film',photos:[]}))
    assert.ok(html.includes('<video'))
    assert.equal(html.includes('usekineo.com/free'),watermark!==false)
    if(watermark!==false)assert.match(html,/left:50%;top:6%.*width:80%.*font-size:2.5cqw/)
  }
}
markProof(read(viewPath))
assert.throws(()=>markProof(read(viewPath).replace('wait.watermark !== false','false')),assert.AssertionError)
for(const watermark of [true,false]){
  let decline,finish,seen=[]
  const response=await stream3112((send,stop)=>{
    decline=stop
    send('one',watermark,1600,'6%')
    return new Promise(resolve=>{finish=resolve})
  })
  const result=readCompose3112(response,'one',(...args)=>seen.push(args),()=>seen.push('gone'))
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(seen,[['one',watermark,1600,'6%']])
  decline()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(seen.at(-1),'gone')
  finish(new Response('refused',{status:422}))
  assert.equal((await result).status,422)
  assert.equal(seen.length,2)
}
const together=new Response('{"checkedClip":"one"}\n{"status":422,"body":"refused"}',{headers:{'Content-Type':'application/x-ndjson'}})
assert.equal((await readCompose3112(together,'one',()=>assert.fail('refused preview'))).status,422)
const refusedFirst=await stream3112(async(send,stop)=>{stop();send('one',false,1080,'5%');return new Response('no',{status:422})})
assert.equal(refusedFirst.status,422)
const plain=new Response('done')
assert.equal(await stream3112(async()=>plain),plain)
let finish
const stream=await stream3112(send=>{send('one');return new Promise(resolve=>{finish=resolve})})
let shown
const delivery=readCompose3112(stream,'one',url=>{shown=url})
await new Promise(resolve=>setImmediate(resolve))
assert.equal(shown,'one')
finish(new Response('final',{status:409}))
const result=await delivery
assert.equal(result.status,409);assert.equal(await result.text(),'final')
const compose=read('app/api/compose/route.ts')
assert.ok(compose.includes('previewClip && !early ?') && compose.includes('early ? approved : await previewCheck'))
assert.ok(compose.includes('cinematicBirthClaim.authorizedCompletedUrls[0] === clipUrls[0]'))
assert.ok(compose.indexOf('    watermarkApplied =') < compose.indexOf('const previewClip ='))
assert.ok(compose.includes('if (response.status === 422) withdrawPreview?.()'))
const block=compose.slice(compose.indexOf('const previewClip ='),compose.indexOf('// Step 1 — Scale the voiceover script'))
async function admission(overrides={}, internal=true) {
  let calls=0, published=[]
  const context={
    user:{email:'offline'},authenticatedUserId:'owner',quality:'cinematic_ai',avatarMode:false,isServiceFinish:false,
    cinematicBirthClaim:{userId:'owner',response:{duration:15},falRequestIds:['a'],authorizedCompletedUrls:['one']},
    req:{headers:{get:key=>key==='x-kineo-wait'?'early':'1'}},firstLookEnabled:()=>true,contaDaCasaExata:()=>internal,
    clipUrls:['one'],falaPedida2611:false,faladoPrevisto2611:false,desenhoDoClaim:()=>false,claimEhMultiBloco0912:()=>false,
    linhas2812:null,process:{env:{OPENAI_API_KEY:'offline'}},kling4TrialClipSecondsFromClaim:()=>15,CHECK_LIMIT_MS:10000,
    aspectRequested:'9:16',watermarkApplied:true,sendPreview:(url,marked)=>published.push(marked?url:'clean'),...overrides
  }
  const deps={'@/lib/renderProfile':{renderOutputSpecFor:()=>({width:1080})},'@/lib/aspect':{aspectSpec:()=>({watermarkY:'5%'})},'@/lib/preview3112':offline(previewPath),'@/lib/espera3112':waitModel,
    '@/lib/safety/videoNudity':{conferirNudezDoVideo:async()=>{calls++;return {veredito:'limpo',ms:1,usd:0}}}}
  const {run}=offline('admission.ts',deps,context,'export async function run(){'+block+';return previewCheck}')
  const original=await run()
  await new Promise(resolve=>setImmediate(resolve))
  return [calls,published,!!original]
}
assert.deepEqual(await admission({watermarkApplied:false}),[1,['clean'],false])
assert.deepEqual(await admission(),[1,['one'],false])
assert.deepEqual(await admission({},false),publicMode?[1,['one'],false]:[1,[],true])
for(const opts of [{clipUrls:['other']},{clipUrls:['one','two']},{falaPedida2611:true},{desenhoDoClaim:()=>true},
  {claimEhMultiBloco0912:()=>true},{authenticatedUserId:'stranger'}]) assert.deepEqual(await admission(opts),[0,[],false])
const owner='owner'
for(const fields of [{kling4_paid:true,quality:'cinematic_hollywood'},{kids_song:true},{scene_engines:['one']},
  {kling4_trial:{fala_2511:true}},{fala_longa_2412:true}]) {
  const response={generationId:'story',quality:'cinematic_ai',...fields}
  const claim={status:'done',userId:owner,...response,response}
  const deps={'@/lib/espera3112':waitModel,'@/lib/internalAccounts':{contaDaCasaExata:()=>true},
    '@/lib/cinematic/claim':{verifyCinematicClaimRow:()=>({ok:true,claim})}}
  const {historiaDoDono2912}=offline('lib/ouveHistoriaServer2912.ts',deps)
  const snapshot={row:{}}
  assert.equal(await historiaDoDono2912({},'offline',{id:owner},'story',true,snapshot),null)
  assert.equal(snapshot.semHistoria,true)
}
assert.ok(read(waitPath).includes("export const fetchCache = 'force-no-store'"))
assert.match(read('app/api/events/route.ts'),/if \(name === 'espera_momento_tocado'\) \{[^]*?deliveryImpressionId\([^]*?ignoreDuplicates: true/)
const id='22222222-3333-4444-8555-666666666666', uid='11111111-2222-4333-8444-555555555555'
const {load}=mundoDaRota({usuario:{id:uid},tabelas:{events:[]},rede:async()=>{throw Error('unexpected network')}})
const signing=load('@/lib/cinematic/claim')
const storyPath='lib/ouveHistoriaServer2912.ts'
const narration=Object.fromEntries(['cinematic/claim','vozDoFilmeCurto','narration/generoDoNarrador0112','textLanguage','scriptParser','vozGemini2212','kling4TrialScript','vozDoFilmeLongo2612','audioNoCliqueServer','compose'].map(name=>['@/lib/'+name,load('@/lib/'+name)]))
function signed(kind,duration) {
  const ids=duration===15&&kind!=='pair'?['one']:['one','two'], models=ids.map(()=>'seedance'), urls=ids.map(()=>null)
  const r={quality:'cinematic_ai',generationId:id,voiceover_script:words.join(' ')+(kind==='pair'?' She opened it.':''),language:'en',verbatim:true,
    ...(kind==='long'?{}:{narration_voice:{vertical:null,speed_factor:1}}),kids_cartoon:kind==='cartoon',
    ...(kind==='dialogue'?{kling4_trial:{fala_2511:true}}:kind==='pair'?{kling4_trial:{fallback_response:{clip_word_starts:[0,6,8]}}}:{}),fal_request_ids:ids,fal_models:models,clip_word_starts:[0],duration}
  const a={claimId:signing.cinematicClaimId(uid,id),userId:uid,generationId:id,fingerprint:signing.cinematicValueHash({}),creditCost:1,
    quality:r.quality,engine:'seedance',status:'done',falRequestIds:ids,falModels:models,authorizedCompletedUrls:urls,responseHash:signing.cinematicValueHash(r)}
  return {id:a.claimId,user_id:uid,session_id:id,name:signing.CINEMATIC_CLAIM_EVENT,path:signing.CINEMATIC_CLAIM_PATH,created_at:new Date().toISOString(),
    metadata:{generation_id:id,status:a.status,fingerprint:a.fingerprint,credit_cost:1,quality:r.quality,engine:a.engine,fal_request_ids:ids,
      fal_models:models,authorized_completed_urls:urls,response:r,response_hash:a.responseHash,authority:signing.signCinematicClaim(ENV_FALSO.SUPABASE_SERVICE_ROLE_KEY,a)}}
}

async function refused(reason,text) {
  const row=signed('narrated',15)
  const saved=row.metadata.response
  const db={}
  const {historiaDoDono2912}=offline(storyPath,{...narration,
    '@/lib/internalAccounts':{contaDaCasaExata:()=>!publicMode},
    '@/lib/espera3112':{...waitModel,...(reason==='cut'?{primeiraFrase3112:()=>null}:{})},
    '@/lib/cinematic/claim':{verifyCinematicClaimRow:()=>({ok:true,claim:{status:'done',userId:uid,generationId:id,startedAt:row.created_at,
      quality:saved.quality,falRequestIds:['one'],response:{...saved,omni_multibloco_0612:reason==='speed'}}})},
    '@/lib/vozDoFilmeLongo2612':{vozSeraRegravada2612:()=>reason==='retake',ritmoNaMontagem2612:()=>1.2},
    '@/lib/compose':{...narration['@/lib/compose'],velocidadeDaPersonaNaTts1112:()=>1,lookupCachedVoiceover:async key=>
      ({voiceoverUrl:'https://offline.invalid/voiceovers/cache/'+key+'.mp3',words:voice.palavras,audioDuration:9})}
  },{},text)
  const snapshot={row}
  assert.equal(await historiaDoDono2912(db,ENV_FALSO.SUPABASE_SERVICE_ROLE_KEY,{id:uid},id,true,snapshot),null)
  assert.equal(snapshot.semHistoria,true,reason)
}
for (const [reason,anchor] of [['cut','if (!cut)'],['speed','!== 1)'],['retake','lingua: language, casa }))']]){
  await refused(reason,read(storyPath))
  await assert.rejects(refused(reason,read(storyPath).replace(anchor+' return terminal()',anchor+' return null')),assert.AssertionError)
}
function memory3112(){
  const map=new Map()
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k),contents:()=>[...map.values()].join('')}
}
function storedProof(text) {
  const sessionStorage=memory3112(), api=offline(photosPath,{}, {sessionStorage},text)
  const photo={cena:1,url:'https://offline.invalid/ok'}, raw={cena:2,url:'https://offline.invalid/raw'}
  api.confirmed3112(id,[photo,raw],{[photo.url]:true,[raw.url]:false})
  assert.ok(!sessionStorage.contents().includes('raw'))
  assert.deepEqual(api.restorePhotos3112(id).photos,[photo])
  assert.deepEqual(api.restorePhotos3112('other').photos,[])
  api.forget3112(id)
  assert.equal(sessionStorage.contents(),'')
}
storedProof(read(photosPath))
assert.throws(()=>storedProof(read(photosPath).replace('photos: fotosNitidas2712(vistas, checked)','photos: vistas')),assert.AssertionError)
async function hiddenProof(text,cartoon,hadPhoto=false) {
  let now=0,listener,requests=0,next
  const sessionStorage=memory3112()
  const document={hidden:false,addEventListener:(_,fn)=>{listener=fn},removeEventListener:()=>{listener=null}}
  const lib=offline(photosPath,{}, {document,sessionStorage,Date:{now:()=>now},setTimeout:(fn,ms)=>{next={fn,at:now+ms}},clearTimeout:()=>{}},text)
  const mount=()=>lib.vigiaDasFotos2712({line:true,cartoon,geracao:()=>id,historia(){},recebe(){},
    busca:async()=>{requests++;return {ok:true,json:async()=>({})}}})
  const stop=mount()
  now=next.at;await next.fn()
  if(hadPhoto)lib.confirmed3112(id,[{url:'https://offline.invalid/photo',cena:1}],{'https://offline.invalid/photo':true})
  document.hidden=true;listener()
  now=210000
  document.hidden=false;listener()
  await new Promise(r=>setImmediate(r))
  stop()
  assert.equal(requests,hadPhoto?1:2)
  const again=mount()
  document.hidden=true;listener()
  now=310000
  document.hidden=false;listener()
  await new Promise(r=>setImmediate(r))
  again()
  assert.equal(requests,hadPhoto?1:2)
  assert.ok(requests+6<=(cartoon?8:15))
}
for(const cartoon of [false,true])for(const photo of [true,false])await hiddenProof(read(photosPath),cartoon,photo)
await assert.rejects(hiddenProof(read(photosPath).replace('recovered = !!saved.recovered','recovered = false'),false),assert.AssertionError)
async function timeoutProof(text) {
  let now=0,next,requests=0
  const lib=offline(photosPath,{}, {Date:{now:()=>now},setTimeout:(fn,ms)=>{next={fn,at:now+ms}},clearTimeout:()=>{}},text)
  const stop=lib.vigiaDasFotos2712({line:true,geracao:()=>id,historia(){},recebe(){},escondida:()=>now>=30000&&now<90000,
    busca:async()=>{requests++;return {ok:true,json:async()=>({singleClip:true})}}})
  while(next&&next.at<=120000){const item=next;next=null;now=item.at;await item.fn()}
  stop()
  assert.equal(requests,3)
}
await timeoutProof(read(photosPath))
await assert.rejects(timeoutProof(read(photosPath).replaceAll('90_000','120_000')),assert.AssertionError)
const cases=[
  ['narrated',15,100,44,20,13,6],['dialogue',15,100,null,20,10,3],
  ['long',60,200,null,41,14,9],['cartoon',35,180,44,0,9,7],
  ['pair',15,100,44,20,14,9],
]
async function reads([kind,duration,clip,voiceAt],active,{source=read(photosPath),warm=false,noPhotos=false,story=read(storyPath),route=read(waitPath)}={}) {
  let now=0,next,queries=0,lines=0,heard=0
  const sessionStorage=memory3112(), times=[]
  const cartoon=kind==='cartoon', row=signed(kind,duration), refresh=[]
  const clock={sessionStorage,Date:class extends Date {static now(){return now}},setTimeout:(fn,ms)=>{next={fn,at:now+ms}},clearTimeout:()=>{next=null}}
  const env={Date:clock.Date,process:{env:ENV_FALSO}}
  const db={from(table){
    assert.equal(table,'events')
    let filter
    const q={select:()=>q,eq:(k,v)=>{if(k==='metadata->>duracao')filter=Number(v);return q},in:()=>q,gte:()=>q,order:()=>q,limit:n=>{
      queries++
      if(filter){refresh.push([filter,n]);return {data:[]}}
      if(n===120)return {data:[]} // pedidos entregues: sem amostra, uma leitura só
      const data=n===61?[row]:[]
      for(const [cena,at] of [[0,32],[2,56]]) if(!noPhotos&&now>=at*1000&&(cena===0||row.metadata.fal_request_ids.length>1))data.push({name:'cinematic_still_critic',metadata:{cena,url_final:'https://offline.invalid/'+cena,estado_final:'PASS'}})
      return {data}
    }}
    return q
  }}
  const deps={'next/server':{NextResponse:{json:b=>b}},'@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:uid}}})}})},
    '@supabase/supabase-js':{createClient:()=>db},'@/lib/internalAccounts':{contaDaCasaExata:()=>active&&!publicMode},
    '@/lib/engineLabel':{recordedFilmEngine:x=>x},'@/lib/espera3112':waitModel}
  const wait=offline(waitPath,deps,env,route)
  const get=url=>wait.GET({nextUrl:new URL(url,'https://offline.invalid')})
  const lib=offline(photosPath,{}, {...clock,fetch:async url=>({ok:true,json:()=>get(url)})},source)
  deps['@/lib/growth/fotosDaEspera2712']=lib
  deps['@/lib/ouveHistoriaServer2912']=offline(storyPath,{...narration,...deps,
    '@/lib/compose':{...narration['@/lib/compose'],lookupCachedVoiceover:async key=>voiceAt&&now>=voiceAt*1000?
      {words:kind==='pair'?[...voice.palavras,{word:'She',start:6,end:6.5},{word:'opened',start:6.6,end:7.1},{word:'it.',start:7.2,end:7.6}]:voice.palavras,audioDuration:9,voiceoverUrl:'https://offline.invalid/voiceovers/cache/'+key+'.mp3'}:null}},env,story)
  const first=offline(firstPath,deps,env,active||source===read(photosPath)?read(firstPath):baseline(firstPath))
  if(active){
    if(warm){await get('?motor=standard&duration=90');queries=0}
    await lib.medirEspera3112(id,'standard',duration)
    now=599999
    for(const d of [15,30,35,45,60,90])await get('?motor=omni&duration='+d)
    assert.deepEqual(refresh,[15,30,35,45,60,90].map(d=>[d,60]))
    assert.equal(queries,warm?0:7)
    now=0
  }
  if(!active&&cartoon){
    assert.ok(read('components/kidsCartoon/KidsCartoonTemplate.tsx').includes('const waiting = newWait &&'))
    assert.ok(read('lib/create/useFilmeEmAndamento2812.ts').includes('if (!geracao) return'))
    return 0
  }
  const stop=lib.vigiaDasFotos2712({line:active,cartoon,geracao:()=>id,recebe(photos){
      if(active)lib.confirmed3112(id,photos,Object.fromEntries(photos.map(p=>[p.url,true])))
    },historia:()=>heard++,
    busca:async(url,init)=>{
      times.push(now)
      if(init.headers?.['X-Story-Preview']==='line')lines++
      const body=await first.GET({nextUrl:new URL(url,'https://offline.invalid'),headers:new Headers(init.headers)})
      return {ok:true,json:async()=>body}
    }})
  while(next&&next.at<clip*1000) {
    const current=next;next=null;now=current.at
    await current.fn()
  }
  stop()
  if(active && !noPhotos){
    const before=queries, key='kineo:photo-reads:'+id
    if(cartoon&&!warm)assert.deepEqual(times,[20000,60000])
    assert.ok(sessionStorage.getItem(key))
    now=95000
    const restored=offline(photosPath,{}, {...clock,fetch:async url=>({ok:true,json:()=>get(url)})},source)
    await restored.medirEspera3112(id,'standard',duration)
    assert.equal(restored.restorePhotos3112(id).photos[0].cena,0)
    let replay
    const stopReload=restored.vigiaDasFotos2712({line:true,cartoon,antes:0,geracao:()=>id,recebe(){},historia:v=>{replay=v},
      busca:async()=>{queries++;return {ok:false}}})
    while(next && next.at<=200000){const item=next;next=null;now=item.at;await item.fn()}
    stopReload()
    assert.equal(queries,before,kind+' no read on reload')
    assert.equal(replay?.geracao,voiceAt?id:undefined)
    if(voiceAt)assert.equal(replay.palavras.at(-1).word,'light.')
    if(kind==='pair')assert.deepEqual(replay.segunda?.map(w=>w.word),['Until','today.'])
    else assert.equal(replay?.segunda,undefined)
  }
  if(active){
    assert.equal(heard,Number(!!voiceAt),kind+' voice')
    if(!voiceAt)assert.equal(lines,1,kind+' terminal')
    assert.ok(queries<=(cartoon?9:16),kind+' budget '+queries)
    now=600000
    assert.equal((await get('?motor=standard&duration=15')).reads,7)
    queries-=7
  }
  return queries
}
for(const row of cases){
  const today=await reads(row,false,{source:baseline(photosPath)}), fresh=await reads(row,true), warm=await reads(row,true,{warm:true})
  assert.equal(await reads(row,false),today)
  console.log(row[0],today,fresh,warm,'reload +0')
  assert.deepEqual([today,fresh,warm],row.slice(4))
  for(const warm of [true,false])await reads(row,true,{noPhotos:true,warm})
}
const mutantReads=(i,opts)=>assert.rejects(async()=>assert.equal(await reads(cases[i],true,opts),cases[i][5]),assert.AssertionError)
await mutantReads(2,{story:read(storyPath).replace('snapshot.semHistoria = true','snapshot.semHistoria = false')})
await mutantReads(2,{source:read(photosPath).replace('j.semHistoria === true','false')})
await mutantReads(0,{source:read(photosPath).replace('single === g','false')})
await mutantReads(3,{noPhotos:true,source:read(photosPath).replace('cartoon ? 8 : 15','15')})
for(const [a,b] of [['limit(60)','limit(500)'],['600_000','599_000'],['600_000','601_000'],['String(duration)',"'15'"]])await mutantReads(0,{route:read(waitPath).replace(a,b)})
console.log('Safety, first response, cache, counted reads OK')

// O relógio lê a entrega de verdade: do pedido aceito ao filme pronto, só os mais novos.
async function entrega(filmes,route=read(waitPath)) {
  const pedidos=filmes.map(([duration,seconds],i)=>({session_id:'s'+i,created_at:new Date(1e12-i*1e6).toISOString(),duration,seconds}))
  const vistos=[]
  const db={from(table){
    let nome,dentro
    const q={select:()=>q,eq:(k,v)=>{if(k==='name')nome=v;return q},in:(k,v)=>{dentro=v;return q},gte:()=>q,order:()=>q,limit:n=>{
      if(table==='videos')return {data:pedidos.filter(p=>dentro.includes('r'+p.session_id)).map(p=>({render_id:'r'+p.session_id,created_at:new Date(Date.parse(p.created_at)+p.seconds*1000).toISOString()}))}
      if(nome==='compose_submission_claim')return {data:pedidos.filter(p=>dentro.includes(p.session_id)).map(p=>({session_id:p.session_id,render:'r'+p.session_id}))}
      if(nome==='cinematic_submission_claim'){vistos.push(n);return {data:pedidos.slice(0,n)}}
      return {data:[]}
    }}
    return q
  }}
  const wait=offline(waitPath,{'next/server':{NextResponse:{json:b=>b}},'@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:uid}}})}})},
    '@supabase/supabase-js':{createClient:()=>db},'@/lib/internalAccounts':{contaDaCasaExata:()=>true},
    '@/lib/engineLabel':{recordedFilmEngine:x=>x},'@/lib/espera3112':waitModel},{process:{env:ENV_FALSO}},route)
  const ler=async(motor,duration)=>(await wait.GET({nextUrl:new URL('?motor='+motor+'&duration='+duration,'https://offline.invalid')})).seconds
  return {curto:await ler('standard',15),omni:await ler('omni',15),reserva:await ler('kling4',15),longo:await ler('standard',60)}
}
const novos=Array.from({length:20},(_,i)=>[15,150+i]), velhos=Array.from({length:30},(_,i)=>[15,400+i])
assert.deepEqual(await entrega([...novos,...velhos,[30,260],[60,347],[45,214]]),{curto:164,omni:164,reserva:null,longo:347})
assert.deepEqual(await entrega([[15,150],[15,160]]),{curto:null,omni:null,reserva:null,longo:null})
assert.deepEqual(await entrega([[15,150],[15,190],[15,170],[15,4000]]),{curto:190,omni:190,reserva:null,longo:null})
for(const [a,b] of [['.slice(0, 20).map(f => f.seconds)','.map(f => f.seconds)'],['seconds < 3.6e6','true'],['times.length < 3','false'],['f.duration > 15 : f.duration <= 15','true : true']]){
  const texto=read(waitPath); assert.equal(texto.split(a).length,2,a)
  await assert.rejects(async()=>{
    assert.deepEqual(await entrega([...novos,...velhos,[30,260],[60,347],[45,214]],texto.replace(a,b)),{curto:164,omni:164,reserva:null,longo:347})
    assert.deepEqual(await entrega([[15,150],[15,160]],texto.replace(a,b)),{curto:null,omni:null,reserva:null,longo:null})
    assert.deepEqual(await entrega([[15,150],[15,190],[15,170],[15,4000]],texto.replace(a,b)),{curto:190,omni:190,reserva:null,longo:null})
  },assert.AssertionError,a)
}
console.log('Delivered films drive the clock OK')

const modules = {
  './scriptParser':'lib/scriptParser.ts', '@/lib/storyboard3112':'lib/storyboard3112.ts',
  './renderWaitCopy':'lib/renderWaitCopy.ts', '@/lib/renderWaitCopy':'lib/renderWaitCopy.ts', '@/lib/espera3112':core,
  '@/lib/growth/fotosDaEspera2712':'lib/growth/fotosDaEspera2712.ts',
  '@/components/KineoBolt':'components/KineoBolt.tsx', './useFluxoCopy':'components/fluxoA/useFluxoCopy.ts',
  './Palco':'components/fluxoA/Palco.tsx', '@/components/fluxoA/Espera':'components/fluxoA/Espera.tsx',
  '@/components/fluxoA/Espera3112':'components/fluxoA/Espera3112.tsx',
  wrongCaption:viewPath,
  ...(compare?{previous:stagePath}:{}),
  ...((process.argv.includes('--main')||process.argv.includes('--meio'))?{mainView:viewPath}:{}),
  film:'components/fluxoA/FilmeReal.tsx', premiere:'components/premiere/Premiere.tsx',
}
const bundle = Object.entries(modules).map(([key,path]) => 'M[' + JSON.stringify(key) + ']={};((exports,require)=>{' +
  code(path, key==='wrongCaption'?read(path).replace('board?.cards[photo.cena === 2 ? 1 : 0]','board?.cards[2]'):key==='previous'?baseline(path):key==='mainView'?execFileSync('git',['show','2213af569:'+path],{encoding:'utf8',windowsHide:true}):read(path)) + '\n})(M[' + JSON.stringify(key) + '],k=>M[k]||{});').join('\n')
const dir = resolve('scripts/.obra-local/espera3112')
mkdirSync(dir,{recursive:true})
const css = ['app/recreate/recreate.css','components/create/create.css','components/create/caixa-nova.css',
  'components/create/estudio-cinema.css','components/fluxoA/fluxoA.css','components/fluxoA/filmeReal.css',
  'components/fluxoA/espera3112.css'].map(read).join('\n').replace(/@import[^;]+;/g,'')
const fixture = name => {
  const path = 'public/' + name
  if (existsSync(path)) return pathToFileURL(resolve(path)).href
  // Checkout parcial. O mesmo arquivo do Git fica junto dos outros dados locais do teste.
  const local = dir + '/' + name.replaceAll('/', '-')
  writeFileSync(local,execFileSync('git',['show','HEAD:'+path],{maxBuffer:8e6}))
  return pathToFileURL(local).href
}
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
  let requests=0
  window.fetch=async()=>{requests++;return {ok:true,json:async()=>({seconds:165}),arrayBuffer:async()=>new ArrayBuffer(0)}}
  window.AudioContext=class {
    resume(){return Promise.resolve()}
    decodeAudioData(){return Promise.resolve({duration:9})}
    createBufferSource(){return latest={connect(){},start(...args){cuts.push(args);playing++},disconnect(){},stop(){playing--}}}
    close(){disposed++;return Promise.resolve()}
  }
  let started
  HTMLMediaElement.prototype.play=function(){started=this;return Promise.resolve()}
  HTMLMediaElement.prototype.pause=function(){}
  let {PremiereStage}=M.premiere
  const {TopoDoFilme,SalaDoFilme}=M.film
  const {useNormal3112,useReadyTitle3112}=M['@/components/fluxoA/Espera3112']
  M['@/lib/analytics'].trackClosedEvent=async(n,d)=>events.push({n,...d})
  const story='[Pexels: robot] Nobody had ever seen that light. [Pexels: signal] A signal came from the hills. [Pexels: sky] A small light crosses the sky. [Pexels: glass] Something stirs beneath the glass. [Pexels: door] When the door opens, the robot discovers the answer.'
  function App({draft,sample,scriptText,surface,duration,done,retry,before,photo,sound,second,clipAt,unchecked,motor='standard'}) {
    useReadyTitle3112(done)
    const measured=useNormal3112(!done&&!before,motor,duration,'test-'+motor)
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
      wait3112:before?undefined:{id:'test',start:base,duration,retry,motor,normal:mode==='test'?measured:320,draft,script:scriptText||script,pending:now<65,sent:now>=8,voice:sound&&now>=43?(sample||voice):null,checkedClip:moving&&!unchecked?'#clip':undefined}})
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
    for(const photoEl of host.querySelectorAll('.ew-photo[hidden] img'))flushSync(()=>photoEl.dispatchEvent(new Event('load')))
    if(started){const v=started;started=null;flushSync(()=>v.dispatchEvent(new Event('playing')))}
  }
  function reset(){flushSync(()=>root.render(null));sessionStorage.clear();Object.keys(localStorage).filter(k=>k.startsWith('kineo:retry:test:')).forEach(k=>localStorage.removeItem(k));events=[];hidden=false}
  function visibility(value,sec){now=sec;hidden=value;flushSync(()=>document.dispatchEvent(new Event('visibilitychange')))}
  async function run(){
    reset()
    const play=HTMLMediaElement.prototype.play, pause=HTMLMediaElement.prototype.pause
    let mutedRun=false, denied=true, calls=0
    HTMLMediaElement.prototype.play=function(){
      if(this.tagName==='VIDEO'){mutedRun=this.muted;started=this;return Promise.resolve()}
      calls++
      return denied ? Promise.reject(new DOMException('gesture','NotAllowedError')) : Promise.resolve()
    }
    HTMLMediaElement.prototype.pause=function(){if(this.tagName==='VIDEO')mutedRun=false}
    const placeholder=e=>{if(e.target.getAttribute?.('src')==='#draft')e.stopImmediatePropagation()}
    document.addEventListener('error',placeholder,true)
    show(86,{draft:'#draft'})
    check(document.title==='About 2 min left','draft title '+document.title)
    await new Promise(r=>setTimeout(r,40))
    check(mutedRun && get('.ew-sound') && calls===1,'muted draft')
    denied=false
    click('Tap for sound')
    await new Promise(r=>setTimeout(r,40))
    check(mutedRun && !get('.ew-sound') && calls===2,'draft sound')
    reset()
    document.removeEventListener('error',placeholder,true)
    HTMLMediaElement.prototype.play=play
    HTMLMediaElement.prototype.pause=pause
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
          if(i===78)check(host.textContent.includes('Scene 2, coming up')===(duration>15),'scene')
          if(i===90&&retry)check(host.textContent.includes('The first take failed.'),'retry')
          if(i===(retry?200:100)){
            const v=get('video')
            check(v?.muted&&host.textContent.includes('First look')&&get('[data-playing]'),'muted autoplay '+v?.muted+' '+!!get('[data-playing]'))
            check(Math.abs(v.getBoundingClientRect().width-innerWidth)<2,'full width '+v.getBoundingClientRect().width)
          }
          if(i>=230)check(get('#finished')&&document.title==='▶ Your film is ready','ready')
        }
        check(events.filter(e=>e.n==='espera_momento_visto').length===5,'impressions '+JSON.stringify(events))
        check(!cuts.length&&!playing,'unsolicited audio')
        check(events.some(e=>e.moment==='portrait'&&e.seconds===30&&e.surface===surface),'photo')
      }
      reset();show(31,{surface,duration});visibility(true,32);show(55,{surface,duration});visibility(false,77)
      check((get('h1').textContent==='Scene 2, coming up')===(duration>15)&&!events.some(e=>e.moment==='line'),'hidden')
      reset();show(79,{surface,duration,motor:'kling4'});check(host.textContent.includes('Scene 2, coming up'),'pictures of a multi-picture take')
      reset();show(32,{surface,duration});flushSync(()=>root.render(null));show(40,{surface,duration})
      check(get('.ew-caption')&&events.length===1,'reload')
      reset();show(35,{surface,duration,photo:false});check(!get('.ew-action button'),'missing photo')
      show(53,{surface,duration,sound:false});check(!get('.ew-action button'),'missing voice')
      show(79,{surface,duration,second:false});check(host.textContent.includes('Scene 2')&&!host.textContent.includes('coming up'),'missing second')
      for(const i of [32,50,78,100]){
        reset();show(i,{surface,duration})
        if(i===50){click('Hear the first line');await new Promise(r=>setTimeout(r,5));check(playing===1,'playing')}
        show(i,{surface,duration,done:true});check(get('#finished')&&!playing,'immediate')
      }
    }
    const cachedKey=id=>'kineo:photo-reads:'+id
    function Lifecycle({id,finished}){useNormal3112(!finished,'standard',15,id,finished);return null}
    const mount=(id,finished=false)=>flushSync(()=>root.render(h(Lifecycle,{id,finished})))
    mount('first')
    sessionStorage.setItem(cachedKey('first'),'{}')
    mount('second')
    check(!sessionStorage.getItem(cachedKey('first')),'discard previous film')
    sessionStorage.setItem(cachedKey('second'),'{}')
    mount('second',true)
    check(!sessionStorage.getItem(cachedKey('second')),'discard finished film')
    reset();show(32); flushSync(()=>get('.ew-photo img').dispatchEvent(new Event('error')))
    check(!get('.ew-photo img'),'expired photo')
    reset();show(50);click('Hear the first line');await new Promise(r=>setTimeout(r,5))
    check(host.textContent.includes('Nobody')&&!host.textContent.includes('Until')&&cuts.at(-1)[2]===4.35,'cut')
    flushSync(()=>latest.onended());show(58);check(host.textContent.includes('The rest is being filmed.'),'end')
    flushSync(()=>root.render(null));show(63);check(!get('.ew-action button'),'no replay')
    reset();show(50);click('Hear the first line');visibility(true,51);check(!playing&&disposed,'hidden audio')
    reset();show(50);click('Hear the first line');show(51,{clipAt:51});check(get('video')&&!playing,'clip preempts')
    for (const surface of ['film','cartoon']) {
      reset();show(100,{surface,unchecked:true})
      check(!get('video')&&!host.textContent.includes('First look')&&!events.some(e=>e.moment==='motion'),'raw '+surface)
      show(101,{surface})
      check(get('video')&&events.some(e=>e.moment==='motion'&&e.seconds===101),'cleared')
      for(let i=0;i<3;i++)flushSync(()=>get('.ew-play').click())
      check(events.filter(e=>e.n==='espera_momento_tocado'&&e.moment==='motion').length===1,'dedupe')
    }
    reset();show(45,{motor:'omni',duration:30});await new Promise(r=>setTimeout(r,20))
    check(document.title==='About 2 min left','measured title '+document.title)
    visibility(true,50);show(80,{motor:'omni',duration:30,retry:true});visibility(false,90)
    check(host.textContent.includes('The first take failed.'),'retry on return')
    flushSync(()=>root.render(null));show(95,{motor:'omni',duration:30,retry:true})
    check(!document.title.includes('Filming again')&&!host.textContent.includes('The first take failed.'),'retry after reload')
    flushSync(()=>root.render(null));sessionStorage.clear();show(96,{motor:'omni',duration:30,retry:true})
    check(!host.textContent.includes('The first take failed.'),'retry in another tab')
    reset();show(0,{duration:60,clipAt:900})
    check(!host.textContent.includes('elapsed')&&get('.ew-track i').style.width!=='0%','fallback')
    show(660,{duration:60,clipAt:900})
    check(host.textContent.includes('Taking a little longer.')&&host.textContent.includes('Your film is still being made.'),'late')
    reset();show(32,{motor:'omni'});show(60,{motor:'kling4'})
    check(host.textContent.includes('We switched cameras to keep your film moving'),'switch')
    visibility(true,61);show(65,{motor:'omni'});visibility(false,85)
    check(host.textContent.includes('We switched cameras to keep your film moving'),'switch on return')
    show(99,{motor:'omni'});check(!host.textContent.includes('We switched cameras'),'once')
    reset();show(32,{before:true});check(get('.fa-espera')&&!get('.ew-room'),'baseline')
    if(M.previous){
      for(const surface of ['film','cartoon']) for(const sec of [5,32,50,78,100]){
        reset();const n=requests
        PremiereStage=M.previous.PremiereStage
        show(sec,{surface,before:true})
        const html=host.innerHTML
        reset()
        PremiereStage=M.premiere.PremiereStage
        show(sec,{surface,before:true})
        check(host.innerHTML===html&&n===requests,'unchanged '+surface)
      }
    }
    const cutVoice={...voice,cenas:[0,4.5,6],segunda:voice.palavras.slice(6)}
    const late={clipAt:900,sample:cutVoice,scriptText:story,motor:'kling4'}
    function captionMatches(surface){
      const src=get('.ew-photo:not([hidden]) img')?.src
      return get('.ew-caption')?.textContent===['Nobody had ever seen that light.','A signal came from the hills.'][pics[surface].indexOf(src)]
    }
    const view=M['@/components/fluxoA/Espera3112'],correct=view.Espera3112
    view.Espera3112=M.wrongCaption.Espera3112
    reset();show(119,late)
    check(get('.ew-caption')?.textContent==='A small light crosses the sky.'&&!captionMatches('film'),'caption mutant survived')
    view.Espera3112=correct
    for(const surface of ['film','cartoon']){
      reset()
      const at=sec=>show(sec,{...late,surface})
      for(const [sec,title,image,bars] of [[75,'Scene 2, coming up',2],[97,'Scene 3',0,3],[119,'Scene 1',1],[141,'Scene 4',0,4],
        [163,'Scene 2',2],[185,'Camera rolling',1],[207,'How it ends',0,5],[229,'Scene 1',1],[251,'Scene 2',2]]){
        at(sec)
        check(get('h1').textContent===title,'step '+title)
        const visible=get('.ew-photo:not([hidden]) img')?.src
        check(visible===(image?pics[surface][image-1]:undefined),'wrong image')
        if(bars)check(host.querySelectorAll('.ew-story b').length===5&&host.querySelectorAll('.ew-story b[data-lit]').length===bars,'progress')
        if(sec===185)check(get('.ew-action button')&&!get('.ew-caption')&&!host.textContent.includes('Scene 2'),'next voice')
        if(sec>=97&&sec!==185&&image)check(captionMatches(surface),'caption')
        const count=events.length
        flushSync(()=>root.render(null));at(sec+1)
        check(get('h1').textContent===title&&events.length===count&&get('.ew-photo:not([hidden]) img')?.src===visible,'same step on reload')
      }
      for(const name of ['line2','ending'])check(events.filter(e=>e.moment===name).length===1,name+' once')
      check(events.filter(e=>e.moment==='scene3').length===1,'scene impression once')
      reset();at(97);visibility(true,102);at(150);visibility(false,180)
      check(get('h1').textContent==='Scene 3'&&!events.some(e=>e.moment==='line2'),'hidden step')
      at(197);check(get('h1').textContent==='Scene 1','visible seconds')
      reset();at(206);click('Hear the next line');await new Promise(r=>setTimeout(r,5))
      at(208);check(get('.ew-sub')?.textContent.includes('Until')&&cuts.at(-1)[1]===4.5,'second only')
      check(events.filter(e=>e.moment==='line2'&&e.n==='espera_momento_tocado').length===1,'line2 tap')
      show(209,{...late,surface,clipAt:209})
      check(get('video')&&!playing,'motion during line2')
      reset();at(106);show(107,{...late,surface,clipAt:107})
      check(get('video')&&!get('.ew-caption'),'motion during scene')
      reset();at(74);click('Hear the first line');await new Promise(r=>setTimeout(r,5))
      at(76);check(get('.ew-sub')?.textContent.includes('Nobody'),'held first')
      flushSync(()=>latest.onended());check(get('h1').textContent==='Scene 2, coming up','after held')
      at(185);const total=requests;click('Hear the next line');await new Promise(r=>setTimeout(r,5))
      check(requests===total&&playing,'reuse audio')
      show(186,{...late,surface,done:true});check(!playing,'ready during line2')
    }
    reset()
    for(const [sec,title,image] of [[75,'Scene 2',0],[97,'Scene 3',0],[119,'Scene 1',1],[141,'Scene 4',0],[163,'Scene 1',1],[185,'Camera rolling',1],[207,'How it ends',0],[229,'Scene 1',1],[251,'Scene 2',0]]){
      show(sec,{...late,motor:'omni'})
      check(get('h1').textContent===title&&get('.ew-photo:not([hidden]) img')?.src===(image?pics.film[0]:undefined)&&!!get('.ew-story')===!image,'one picture '+sec)
    }
    reset();show(80,late);show(100,late);show(120,late);show(208,late)
    check(!host.textContent.includes('the answer')&&host.textContent.includes('When the door opens, the…'),'teaser')
    reset();show(97,{...late,photo:false,second:false})
    check(get('.ew-story p')?.textContent==='A small light crosses the sky.','no photos')
    for(const [photo,second] of [[false,false],[true,false],[false,true],[true,true]]){
      reset()
      const config={...late,photo,second,sound:false}
      const end=photo||second?185:141
      for(let sec=97;sec<=end+88;sec+=22){
        show(sec,config)
        const img=get('.ew-photo:not([hidden]) img')
        check(!get('.ew-action button')&&(img?captionMatches('film'):!!get('.ew-story')),'silent scene')
        if(sec===end)check(get('h1').textContent==='How it ends'&&!img,'silent ending')
      }
    }
    if(M.mainView) {
      const module=M['@/components/fluxoA/Espera3112'], original=module.Espera3112, policy=M['@/lib/espera3112']
      policy.MEIO_DA_ESPERA_3112='off'
      for(const surface of ['film','cartoon'])for(const sec of [10,32,50,75,97,119,141,163,207,600]){
        reset();module.Espera3112=M.mainView.Espera3112;show(sec,{...late,surface});const html=host.innerHTML
        reset();module.Espera3112=original;show(sec,{...late,surface})
        check(host.innerHTML===html,'off vs main '+surface)
      }
      policy.MEIO_DA_ESPERA_3112='public'
    }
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
  if(mode[0]==='middle'){
    const [,width,height,capture,offset]=mode
    const extra='[Pexels: stairs] A spiral staircase unfolds. [Pexels: tunnel] The signal grows louder underground. [Pexels: key] A silver key turns by itself. [Pexels: silence] Suddenly, the signal stops. '
    const scriptText=capture===15?story.slice(0,story.indexOf('[Pexels: sky]'))+story.slice(story.indexOf('[Pexels: door]'))
      :capture===60?story.replace('[Pexels: door]',extra+'[Pexels: door]'):story
    const late={clipAt:900,sample:{...voice,cenas:[0,4.5,6],segunda:voice.palavras.slice(6)},scriptText,duration:capture||30}
    const frames=[]
    const head=document.head.innerHTML
    const viewport=document.createElement('iframe')
    viewport.style='position:absolute;left:0;top:0;width:'+width+'px;height:'+height+'px;border:none'
    document.body.appendChild(viewport)
    const doc=viewport.contentDocument
    doc.open();doc.write('<!doctype html>'+head+'<body><div id="app"></div>');doc.close()
    const module=M['@/components/fluxoA/Espera3112'], original=module.Espera3112
    for(const surface of capture?['film']:['film','cartoon'])for(const lang of capture?['en']:['en','ar']){
      window.locale=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr'
      let previous
      const times=Array.from({length:6},(_,i)=>offset+i===0?97:75+(offset+i-1)*22)
      for(const sec of capture?times:[97,119,141,163,185,207,229,251]){
        const old=capture&&!offset&&!frames.length
        module.Espera3112=old?M.mainView.Espera3112:original
        reset()
        show(sec,{...late,surface})
        if(!capture){
          doc.documentElement.dir=document.documentElement.dir
          doc.getElementById('app').innerHTML=host.innerHTML
          const bounds=s=>doc.querySelector(s).getBoundingClientRect()
          const rects=['.ew-frame','.ew-action','.ew-time','h1'].map(s=>{const r=bounds(s);return [Math.round(r.top+r.height/2),Math.round(r.left+r.width/2)]})
          check(!previous||JSON.stringify(previous)===JSON.stringify(rects),'layout moved '+width+' '+surface+' '+JSON.stringify([previous,rects]))
          previous=rects
          check(viewport.contentWindow.innerWidth===width&&bounds('.ew-frame').right<=width+1&&bounds('.ew-frame').left>=-1,'width '+innerWidth)
          const c=get('.ew-action button')
          if(c)check(bounds('.ew-action button').width<=bounds('.ew-action').width+1&&bounds('.ew-action button').bottom<=bounds('.ew-note').top+1,'button overflow')
          if(lang==='ar'&&sec===207)check(get('h1').textContent==='كيف تنتهي القصة','Arabic title')
        }else frames.push(host.innerHTML)
      }
    }
    if(!capture){document.body.innerHTML='<b>WAIT_OK</b>';return}
    document.body.innerHTML=''
    document.body.style='display:grid;grid-template-columns:repeat(2,'+width+'px)'
    for(const html of frames){
      const frame=document.createElement('iframe')
      frame.style='display:block;width:'+width+'px;height:'+height+'px;border:none'
      frame.srcdoc='<!doctype html>'+head+'<body><div id="app">'+html+'</div>'
      document.body.appendChild(frame)
    }
    return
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
    "react:React,'next/link':'a','@/lib/ui/useTextosCriacao':{useTextosCriacao:()=>null},'@/components/InterfaceLanguage':{useInterfaceLanguage:()=> window.locale||'en',useUiCopy:()=>s=>s},"+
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
function middleSheet() {
  const target='docs/obra-meio-3112'
  mkdirSync(target,{recursive:true})
  const images=[]
  for(const [w,h] of [[390,844],[1568,900]]){
    images.push('<section id="w'+w+'"><h2>'+w+' &times; '+h+'</h2>')
    for(const duration of [15,60]){
      const scenes=duration===15?3:9
      const labels=['Antes','Segunda foto']
      for(let i=3;i<scenes;i++)labels.push('Cena '+i,i%2?'Retrato':'Segunda foto')
      labels.push('Segunda fala','Come&ccedil;o do final','Retrato','Segunda foto')
      images.push('<h3>'+duration+' s &middot; '+scenes+' cenas</h3><div class="grid">')
      for(let start=0;start<labels.length;start+=6){
        const file=dir+'/middle-'+w+'-'+duration+'-'+start+'.png'
        browser(['middle',w,h,duration,start],2*w,h*3,file)
        const bytes=readFileSync(file), cls='f'+w+'-'+duration+'-'+start
        assert.equal(bytes.readUInt32BE(16),2*w);assert.equal(bytes.readUInt32BE(20),h*3)
        images.push('<style>.'+cls+'{background-image:url(data:image/png;base64,'+bytes.toString('base64')+')}</style>')
        labels.slice(start,start+6).forEach((label,i)=>{
          const sec=start+i?75+(start+i-1)*22:97
          images.push('<figure><figcaption>'+sec+' s &middot; '+label+'</figcaption><div class="'+cls+'" style="aspect-ratio:'+w+'/'+h+';background-position:'+(i%2)*100+'% '+Math.floor(i/2)*50+'%"></div></figure>')
        })
      }
      images.push('</div>')
    }
    images.push('</section>')
  }
  writeFileSync(target+'/index.html','<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Kineo | Meio da espera</title><style>body{background:#09090b;color:#eee;margin:4vw auto;max-width:1660px;padding:0 3vw;font:16px system-ui}h1{font-size:clamp(32px,5vw,68px);letter-spacing:-.05em;margin:0}p{color:#ccc}a,figcaption{color:#ff984f;font-weight:700}section{margin:42px 0}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}#w390 .grid{grid-template-columns:repeat(3,minmax(0,1fr))}figure{margin:0}figcaption{padding:12px 0}figure div{background-size:200% 300%;border:1px solid #38383b;border-radius:12px}@media(max-width:800px){.grid,#w390 .grid{grid-template-columns:1fr}}</style><h1>Meio da espera</h1><p>Filmes de 15 e 60 segundos. Dois primeiros quadros por filme para comparar a espera anterior e a segunda foto. Depois, um passo a cada 22 segundos.</p><a href="#w390">Celular</a> · <a href="#w1568">Computador</a>'+images.join('')+'</html>')
}
if(process.argv.includes('--gallery')) gallery()
else if(!existsSync(edge)) console.log('PULEI: sem navegador')
else if(!process.argv.includes('--photos')) {
  browser('test',390,844)
  for(const [w,h] of [[320,700],[390,844],[768,1024],[1568,900]]){
    browser(['middle',w,h,false],w,h);console.log('Layout and RTL',w,'OK')
  }
  if(process.argv.includes('--meio'))middleSheet()
  if(compare)console.log('Off: 10 DOM snapshots and read counts match 2dcfe52eb')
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

