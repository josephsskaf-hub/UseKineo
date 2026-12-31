// node scripts/test-roteiro-no-tempo-3112.mjs — sem rede, banco ou voz.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { runInNewContext } from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { world } from './test-support/roteiro3012.mjs'
const G = 'app/api/generate-script/route.ts', E = 'app/api/expand-script/route.ts'
const R = 'lib/cinematic/reguaMultiBloco0912.ts', L = 'lib/roteiroPorLetras3112.ts'
const D = 'lib/cinematic/classicDryRun.ts', C = 'lib/roteiroComCena3012.ts'
const read = f => readFileSync(f,'utf8').replaceAll('\r\n','\n')
const base = f => execFileSync('git',['show','d311cc771:'+f],{encoding:'utf8',maxBuffer:4e6}).replaceAll('\r\n','\n')
const load = createOfflineLoader()
const {parseUserScript} = load('lib/scriptParser.ts')
const {reguaPorLetras3112, guardaFatos3112, mesmoPayoff3112} = load(L)
const {classicDryRunReport} = load(D)
const faixa = s => load(R).faixaDoRoteiroEmBlocos0912({segundos:s,palavrasPorSegundo:2.85})
const regua = (segundos=30,opts={}) => reguaPorLetras3112({segundos, emBlocos:true, nosso:true, casa:false, language:'en', ...opts})
const fala = t => parseUserScript(t).narration.replace(/\s+/g,' ').trim()
const bytes = x => Buffer.from(JSON.stringify(x))

// Reutilizar apenas os geradores locais. Nenhum outro ensaio é iniciado aqui.
function fixture(f,start,end,name) {
  const src = read('scripts/test-'+f+'.mjs')
  assert.ok(src.indexOf(start)>=0 && src.indexOf(end)>src.indexOf(start))
  return runInNewContext(src.slice(src.indexOf(start),src.indexOf(end))+'\n'+name, {})
}
const pie = fixture('roteiro-nosso-no-tamanho-3012','const cues','import { world','script')
const bread = fixture('roteiro-com-cena-3012','const planos','const ideias','roteiro')
const lake = fixture('escritor-teto-blocos-0912','const PAYOFF','let pass','roteiro')
let changes=0
for (const [s,teto] of [[30,490],[35,571],[45,739],[60,988]]) {
  const {min,max}=faixa(s), r=regua(s)
  assert.equal(r.teto,teto)
  assert.deepEqual(bytes(r.faixa), bytes({min,max}))
  for (const raw of [pie(min),pie(max),bread(82),lake(min),lake(max)]) {
    const n=fala(raw),w=n.split(' ').length
    const {speech_seconds_by:m,segundos}=r.medir(n,w,2.85)
    const delta=+(segundos-w/2.85).toFixed(2)
    console.log(s,w,n.length,m.words,m.letters,delta)
    if (delta>0) changes++
  }
}
assert.equal(changes,16)
for (const [s,real,w,n,v,erro] of [[30,36.6,82,611,1,-.23],[30,29,82,506,1,1.12],
  [35,33.4,96,543,.92,1.73],[45,45.7,129,804,1,2.16],[45,43.6,108,685,.91,1.21],
  [60,53.5,139,912,1,.79],[60,59.7,165,1050,1,2.8],[60,62.2,178,1022,1,-1.37],[60,55.6,170,977,1,2.55]]) {
  const r=regua(s,{speed:v})
  assert.equal(+(r.medir('a'.repeat(n),0,2.85).segundos-real).toFixed(2),erro)
  console.log('medido',s,w,n,erro)
}
for (const language of 'ja zh yue ko th ar he hi ru uk el bg bn ur'.split(' ')) assert.equal(regua(30,{language}),null)
for (const language of 'es pt fr de it vi'.split(' ')) assert.equal(regua(30,{language}),null)
for (const opts of [{emBlocos:false},{nosso:false},{modo:'off'},{modo:'internal'}]) assert.equal(regua(30,opts),null)
assert.ok(regua(30,{modo:'internal',casa:true}))
assert.equal(regua(15),null)
assert.equal(regua(90),null)
const citacao='A NASA ouviu Ana dizer “12,5%”.'
assert.equal(regua().contar('  '+citacao.replace(' ','  \n')+' '),citacao.length)
for(const a of ['NASA','Ana','12','dizer “12,5%”']) assert.ok(!guardaFatos3112(citacao,citacao.replace(a,'a')))
assert.ok(guardaFatos3112(citacao,citacao))
assert.ok(!guardaFatos3112('Érica won.', 'She won.', 'Tell the story of Érica'))

// Mesmas contagens da ocorrência, sem fingir conhecer seu texto.
function make(chars,words=82) {
  const t=pie(words).replace('sorts apples','sorts fruit'), n=(t.match(/apples/g)||[]).length
  const extra=chars-fala(t).length
  let i=0
  const s=t.replace(/apples/g,()=> 'a'.repeat(6+Math.floor(extra/n)+Number(i++<((extra%n)+n)%n)))
  assert.equal(fala(s).length,chars)
  assert.equal(fala(s).split(' ').length,words)
  return s
}
const longo=make(611), justo=make(490), cabe=make(489), menor=make(550)
const opts={scenes:[{voiceover:fala(longo)}],targetSeconds:30,secondsPerClip:10,verbatim:true,wordsPerSecond:2.85,
  multiBloco:{alvoPalavras:82,maxPalavras:83,imagemUtilSegundos:29.68,tetoSegundos:29.18}}
const report=classicDryRunReport({...opts,letras:regua()})
assert.equal(report.speech_seconds,36.4)
assert.equal(report.speech_seconds_by.words,28.8)
assert.equal(report.speech_seconds_by.letters,36.4)
assert.equal(report.scenes[0].speech_seconds,36.4)
assert.equal(report.pass,false)
const anterior=createOfflineLoader({source:(f,s)=>f===D?base(D):s})(D).classicDryRunReport
assert.equal(anterior(opts).pass,true)
assert.deepEqual(bytes(anterior(opts)),bytes(classicDryRunReport(opts)))
assert.equal(classicDryRunReport({...opts,letras:regua(),scenes:[{voiceover:fala(bread(82))}]}).pass,false)
assert.equal(classicDryRunReport({...opts,letras:regua(),scenes:[{voiceover:fala(make(490,80))}]}).pass,true)
assert.equal(classicDryRunReport({...opts,letras:regua(),scenes:[{voiceover:fala(bread(65))}]}).pass,false)
const mutate=(f,a,b)=>{
  const s=read(f)
  assert.equal(s.split(a).length,2,a)
  return {[f]:s.replace(a,()=>b)}
}
const mode=m=>mutate(L,"ROTEIRO_POR_LETRAS_3112: Modo = 'public'","ROTEIRO_POR_LETRAS_3112: Modo = '"+m+"'")
const run=world()
const event=r=>r.events.find(e=>e.name==='script_written').metadata.teto_em_blocos_0912
// Casos de revisão. Distinguir a rede do site da usada para comparações internas.
const rede=[]
const cliente=world({},'pro',m=>rede.push(m))
const falha=status=>Object.assign(new Error('unavailable'),{status})
const recusaModelo="I'm sorry, but I can't assist with that request."
for (const [status,respostas] of [[429,[cabe]],[500,[recusaModelo,cabe]]]) {
  rede.length=0
  const x=await cliente(30,[[falha(status)],...respostas.map(t=>[t])])
  assert.equal(x.script,cabe)
  assert.deepEqual(rede,['gpt-6.1-sol',...respostas.map(()=>'gpt-4o')])
  if (status===500) assert.ok(x.events.some(e=>e.metadata.reason==='story_only_accepted'))
}
rede.length=0
const semSol=world(mutate('lib/escritorDoFilme2512.ts',"ESCRITOR_LONGO_2512: 'off' | 'public' = 'public'","ESCRITOR_LONGO_2512: 'off' | 'public' = 'off'"),'pro',m=>rede.push(m))
assert.equal((await semSol(30,[[longo],[cabe]])).script,cabe)
assert.deepEqual(rede,['gpt-4o','gpt-4o'])
for (const extra of [{speed:.92},{topic:'Speed: 0.92\nMara bakes a pie for her family'}]) {
  const ok=await run(30,[[make(448,76)]],extra)
  assert.deepEqual([ok.fits,ok.calls.length,ok.minWords,ok.maxWords,parseUserScript(ok.script).speed],[true,1,75,76,.92])
  const wrong=await run(30,[[justo],[new Error('offline')]],extra)
  assert.equal(wrong.calls.length,2)
  assert.notEqual(wrong.script,justo)
  assert.equal(wrong.maxWords,76)
}
for (const [s,w,n,status,voz,sugestao] of [[45,120,800,422,47.6,60],[60,160,1050,422,62.5,null],
  [30,80,520,200,31,35],[30,78,480,200,null,null],[30,98,450,422,34.4,45]]) {
  const script=make(n,w)
  const x=await run(s,[[make(531)]],{script,baseScript:script,writerLetters:true,writerMinWords:faixa(s).min,writerMaxWords:faixa(s).max},E,true)
  assert.deepEqual([x.status,x.script===script,x.calls.length,x.speechSeconds??null,x.suggestedDuration??null],[status,true,0,voz,sugestao])
  if(voz) assert.equal(x.originalTooLong,true)
  if(status===200) assert.equal(x.outcome,voz?'review_duration':'already_fits')
}
const tela=read('app/(dashboard)/generate/GenerateClient.tsx')
const bloco=tela.slice(tela.indexOf('      if (data?.originalTooLong'),tela.indexOf("      if (data?.outcome === 'already_fits')"))
assert.ok(bloco.includes('pararNaCaixa(data.script)') && !bloco.includes('setPhase(\'failed\')'))
for (const pendente of [null,{plan:{}}]) for (const [voz,d] of [[47.6,60],[62.5,null]]) {
  let aviso,texto
  const noop=()=>{}
  const env={STANDARD_DURATIONS:load('lib/standardDurations.ts').STANDARD_DURATIONS,data:{originalTooLong:true,script:longo,speechSeconds:voz,suggestedDuration:d},
    scriptTooShort:{pendingFit:pendente},currentPlan:noop,samePlan:()=>true,savePendingFit:noop,requestId:'r',
    aprovacao3012:{},writtenPlan:{},setExpandState:noop,setExpandedScript:noop,setScriptTooShort:noop,setCaixaDoRoteiro:noop,
    setVozLonga3112:x=>aviso=x,pararNaCaixa:t=>texto=t}
  new Function(...Object.keys(env),bloco)(...Object.values(env))
  assert.equal(texto,longo)
  assert.equal(aviso.sugerida,d)
  assert.equal(aviso.aviso,'This script is about '+voz+' seconds long. '+(d?'Make the film 60 s, or shorten it.':'Shorten it to fit a 60 s film.'))
}
assert.ok(tela.includes('sugerida: longa3112 ? longa3112.sugerida') && tela.includes('setDuration(longa3112.sugerida)'))
const boas=[
  ['Unfortunately,','Sadly,'],['Everybody','All'],['Nevertheless,','Still,'],['It cannot','It can’t'],
  ['It is','It’s'],['They do not','They don’t'],['We will not','We won’t'],['She did not','She didn’t'],
  ['However,','Yet'],['Consequently,','So'],['Finally,','At last'],['Immediately,','Now'],
  ['Suddenly,','Then'],['Because of this,','So'],['At that moment','Then'],['Previously,','Once'],
  ['In reality,','Really,'],['Before long,','Soon'],['In addition,','Also,'],['As a result,','So'],
]
const dados=['London','Paris','Nina','Milan','Boston','Peru','Berlin','India','Rome','Lisbon','1956','42%','$500','€80','1.25','12','1999','70%','85','300']
function exemplo(n,inicio,dado) {
  const t=make(n,81-inicio.split(' ').length).replace('Red ',inicio+' in '+dado+' ')
  const sobra=fala(t).length-n
  let falta=sobra
  const texto=t.replace(/\ba{2,}\b/g,w=>{const tirar=Math.min(w.length-1,falta); falta-=tirar;return w.slice(tirar)})
  assert.equal(fala(texto).length,n)
  return texto
}
for (const [i,[a,b]] of boas.entries()) {
  const original=exemplo(570,a,dados[i]), boa=exemplo(480,b,dados[i])
  const ruim=boa.replace(' in '+dados[i]+' ',' in '+dados[(i+1)%dados.length]+' ')
  assert.ok(guardaFatos3112(fala(original),fala(boa)),a)
  assert.ok(!guardaFatos3112(fala(original),fala(ruim)),a)
  const sim=await run(30,[[original],[boa]])
  assert.deepEqual([sim.script===boa,sim.fits,event(sim).adotada],[true,true,true],a+' '+JSON.stringify(event(sim)))
  const nao=await run(30,[[original],[ruim]])
  assert.equal(event(nao).adotada,false,a)
  assert.notEqual(nao.script,ruim)
}
assert.ok(mesmoPayoff3112("PAYOFF: It is over!  \nCTA: Please follow for more.", "PAYOFF: It's  over. \nCTA: Follow."))
assert.ok(!mesmoPayoff3112('PAYOFF: It is over!', 'PAYOFF: It is open!'))
console.log('PASS 3112 · Plano B, resgate, velocidade, 20 boas e 20 alterações de fato')
async function proof(post) {
  const good=await post(30,[[longo],[cabe.replace(/\[Pexels: [^\]]+\] /g,'')]])
  assert.equal(good.calls.length,2)
  assert.equal(good.script,cabe)
  assert.ok(good.fits)
  assert.equal(event(good).letras.antes,611)
  assert.equal(event(good).letras.depois,489)
  assert.equal(good.minWords,81)
  assert.equal(good.writerLetters,true)
  assert.match(good.calls[0].req.messages[0].content,/83 spoken words and 490 characters/)
  assert.match(good.calls[0].req.messages[0].content,/at least 479 characters/)
  assert.equal(good.calls[1].op.maxRetries,0)
  assert.equal((await post(30,[[justo]])).calls.length,1)
  const still=await post(30,[[longo],[menor]])
  assert.equal(still.script,longo)
  assert.equal(still.fits,false)
}
await proof(run)
await proof(world(mutate(C,"'public' = 'internal'","'public' = 'public'")))
const dado=t=>t.replace(/Red a+ a+ a+ a+\b/,'Red NASA data says “42%”')
for(const errado of ['“43%”','NASA','“42%”']) {
  const alterado=errado==='“43%”'?dado(cabe).replace('“42%”',errado):dado(cabe).replace(errado,'news')
  const r=await run(30,[[dado(longo)],[alterado]])
  assert.equal(r.script,dado(longo))
  assert.equal(r.calls.length,2)
}
const semFormato=await run(30,[[fala(longo)],[cabe]])
assert.equal(semFormato.calls.length,2)
assert.equal(semFormato.script,fala(longo))
for (const alt of [new Error('offline'),'', 'just some text', make(625),bread(65),cabe.replace('Mara brings','Lena brings'),cabe.slice(0,-7)]) {
  const out=await run(30,[[longo],[alt]])
  assert.equal(out.calls.length,2)
  assert.equal(out.script,longo)
  assert.equal(out.fits,false)
}
const curto=await run(30,[[bread(65)],[bread(82)]])
assert.equal(curto.script,bread(82))
assert.equal(curto.fits,false)
assert.equal(curto.calls.length,2)
const tarde=await run(30,[[longo,48000],[cabe]])
assert.equal(tarde.calls.length,1)
assert.equal(tarde.script,longo)
assert.equal((await run(30,[[longo,30000],[cabe,27001]])).script,longo)
assert.match((await run(30,[[justo],[cabe]],{speed:.92})).calls[0].req.messages[0].content, /451 characters/)
const V='app/api/generate-video-cinematic/route.ts'
const fontes=Object.fromEntries([G,E,R,V,D,C,'lib/pastedScript.ts','lib/escritorDoFilme2512.ts'].map(f=>[f,base(f)]))
const old=world(fontes)
const off=world(mode('off')), internal=world(mode('internal'))
const args=[30,[[longo],[cabe]]]
for(const fn of [off,internal]) assert.deepEqual(bytes(await fn(...args)),bytes(await old(...args)))
for (const extra of [{targetSeconds:15},{targetSeconds:90},{engine:'fast'},{script_mode:'verbatim'},
  ...['Use my exact words','word for word','exactly as written','verbatim','use my text','Use minhas palavras exatas'].map(t=>({topic:t+' for this short film.'})),
  {engine:'cinematic_kling'},{engine:'cinematic_veo'},{aspect:'1:1'},{series_text_parent:'episode'},
  {voice_mode:'characters'}, {topic:bread(82)}, {topic:fala(longo)}, {revisao_3012:'colado'},
  ...'de fi fr es pt ja zh ko th ar he hi ru'.split(' ').map(language=>({language}))]) {
  assert.deepEqual(bytes(await run(...args,extra)),bytes(await old(...args,extra)),JSON.stringify(extra))
}
for(const f of ['lib/checkoutPricing.ts','lib/durationByEngine.ts','lib/credits/refund.ts','lib/standardDurations.ts']) assert.equal(read(f),base(f))
const sentence=(n,len)=>Array(n).fill('x'.repeat(len)).join(' ')+'.'
const script=sentence(74,4), baseScript=script, expanded=script+' '+sentence(21,8), excess=expanded+' '+sentence(3,12)
const input={script,baseScript,gateWordsPerSecond:2.7,writerMinWords:95,writerMaxWords:96}
const expand=(post,extra={})=>post(35,[[excess]],{...input,...extra},E)
assert.deepEqual(bytes(await expand(run)),bytes(await expand(old)))
const auto=await expand(run,{writerLetters:true})
assert.equal(auto.script,expanded)
assert.equal(auto.calls.length,1)
assert.match(auto.calls[0].req.messages[1].content,/571 characters/)
for (const mutation of [mutate(G,'        letras,\n        piso: faixaNossa.min','        piso: faixaNossa.min'),
  mutate(G,'preservarCenas3012(atual, aparado)','aparado'), mutate(L,'16.8 * velocidade','18 * velocidade'),
  mutate(R,'if (l && l.contar(texto) > l.teto)', 'if (false)')]) {
  await assert.rejects(proof(world(mutation)), assert.AssertionError)
}

// O candidato cabe sem as frases supérfluas. Se perder uma marca, deve
// vencer exatamente o mesmo corte local do site, até quando a IA cai.
const erro = new Error('offline')
const recusa = "I'm sorry, but I can't assist with that request."
async function limite(post) {
  for (const inicio of [make(340,60), recusa, erro]) {
    const x = await post(30,[[inicio],[make(560)],[cabe]])
    const caiu=inicio===recusa || inicio===erro
    assert.equal(x.calls.length,caiu?3:2)
    assert.equal(x.fits,caiu)
    assert.equal(x.script,caiu ? cabe : inicio)
  }
  const queda=await post(30,[[erro],[recusa],[make(560)],[cabe]])
  assert.equal(queda.calls.length,3)
  assert.equal(queda.fits,false)
  const abaixo=await post(30,[[longo],[make(475,80)]])
  assert.equal(abaixo.fits,false)
  assert.equal(abaixo.script,longo)
}
await limite(run)
const caro=make(703,105)
async function corte(post) {
  const resultado=await post(30,[[caro],[erro]])
  assert.equal(resultado.calls.length,2)
  assert.equal(resultado.script,(await old(30,[[caro],[erro]])).script)
  assert.equal(resultado.words,74)
  assert.equal(fala(resultado.script).length,490)
  assert.equal(resultado.fits,true)
}
await corte(run)

const nomes='It was Armstrong who landed first. Then Aldrin followed closely.'
const preco='It cost $500 million and never failed for fifty years.'
const citacoes="She shouted «liberté totale» and 'never quit' twice."
for(const [a,b] of [[nomes,'He landed first. One followed closely.'],[preco,'It cost 500 and failed for years.'],
  [citacoes,'She shouted loudly twice.'],['He said „turn left“ now.', 'He said „turn right“ now.'],
  ["He said 'we can't go' here.", "He said 'we can't stay' here."],
  ...'no not never without nobody billion thousand million hundred fifty 1956 € $ %'.split(' ').map(x=>['It was '+x+' here.', 'It was here.'])]) assert.equal(guardaFatos3112(a,b),false,a)
for(const quote of ['“42%”','«42%»','„42%“',"'42%'",'‘42%’','「42%」']) assert.ok(guardaFatos3112(quote,'"42%"'))
const meter=(t,frase)=>t.replace(/Red(?: a+){10}/,frase+' '+Array(11-frase.split(' ').length).fill('a').join(' '))
async function fatos(post) {
  const mudou=await post(30,[[exemplo(570,'Unfortunately,','London')],[exemplo(480,'Sadly,','Paris')]])
  assert.equal(event(mudou).adotada,false)
  for(const [a,b] of [[nomes,'He landed first. One followed closely.'],[citacoes,'She shouted loudly twice.'],
    [preco,'It cost 500 and failed for years.'],['She said „hold tight“ twice.','She said it twice.'],
    ["She said 'hold tight' twice.",'She said it twice.']]) {
    const o=meter(caro,a), x=await post(30,[[o],[meter(make(430),b)]])
    assert.equal(x.script,(await old(30,[[o],[erro]])).script,a)
  }
  const ouro=t=>t.replace('Mara brings','The secret vault held zero gold bars at all. Mara brings')
  const original=ouro(caro), sem=await post(30,[[original],[cabe]])
  assert.equal(sem.script,(await old(30,[[original],[erro]])).script)
  const aspas=await post(30,[[dado(longo)],[dado(cabe).replace('“42%”','"42%"')]])
  assert.equal(aspas.fits,true)
  assert.equal(aspas.script,dado(cabe).replace('“42%”','"42%"'))
}
await fatos(run)
for (const [m,check] of [
  [mutate(G,'{ restantes: 2 }','{ restantes: 3 }'),limite],
  [mutate(G,'if (acima(script) || excedeLetras(script))','if (false)'),corte],
  [mutate(G,'!guardaFatos3112(', 'false && !guardaFatos3112('),fatos],
  [mutate(G,'!detectPastedScript(topic, true, true).pasted','true'),async post=>
    assert.equal((await post(...args,{topic:'Use my text word for word.'})).writerLetters,undefined)]
]) await assert.rejects(check(world(m)),assert.AssertionError,'mutante vivo '+check.name)
console.log('PASS 3112 · ataques, corte e mutantes')

// POSTs reais. Só os serviços externos, a conta e o áudio são simulados.
import { mundoDaRota } from './test-support/rota-do-filme-2412.mjs'
const email=load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const usuario={ id:'11111111-1111-4111-8111-111111111111', email, email_confirmed_at:'2026-01-01',created_at:'2026-01-01' }
function cinema(fontes={}) {
  const tabelas={profiles:[{...usuario,plan:'creator',has_paid:true,video_credits:400,credit_rule:null,trial_status:null}],events:[],videos:[],credit_debits:[]}
  const registro=[]
  const mundo=mundoDaRota({usuario,tabelas,registro,relogio:class extends Date { static now(){return 1798632000000} },source:(f,s)=>fontes[f]??s,segundosDaVoz:28.5,
    rpc:{debit_video_credits_service:()=>({data:400,error:null}),refund_render_credits:()=>({data:400,error:null})},
    rede:async()=>{throw Error('offline')},ia:async c=>{
      const texto=JSON.stringify(c.messages)
      if (/return its CAST/.test(texto)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if (/props master of a short film/.test(texto)) return '{"object":null}'
      if (/continuity supervisor/.test(texto)) return '{"scenes":[]}'
      if (/You are the casting director/.test(texto)) return '{"characters":[]}'
      return null
    }})
  const post=mundo.load(V).POST
  let id=0
  return async (prompt,duration=30,language='en',extra={})=>{
    registro.length=0
    const generationId='11111111-1111-4111-8111-'+String(++id).padStart(12,'0')
    const body={generationId,prompt,duration,engine:'seedance',voice_mode:'narrator',language,language_chosen:true,
      script_mode:'ai',look:'photoreal',look_source:'create_film',dry_run:true,como_cliente:true,...extra}
    const req=new mundo.NextRequest('https://www.usekineo.com/api/generate-video-cinematic',
      {method:'POST',headers:{'content-type':'application/json','x-vercel-ip-country':'US'},body:JSON.stringify(body)})
    const res=await post(req)
    const json=await res.json()
    assert.ok([200,422].includes(res.status),JSON.stringify(json).slice(0,320))
    assert.equal(tabelas.credit_debits.length,0)
    return {status:res.status,...json}
  }
}
const film=cinema()
const expandir=(post,s,w,answers=[],language='en')=>post(s,answers,{script:w.script,baseScript:w.script,
  language,writerMinWords:w.minWords,writerMaxWords:w.maxWords,gateWordsPerSecond:2.81,
  ...(w.writerLetters?{writerLetters:true}:{})},E,true)
if (Number(process.env.PARTE || 0) === 0) {
  for(const s of [30,35,45,60]) {
    const r=regua(s), n=r.pisoLetras+2
    for (const densidade of [6.2,6.4,6.6]) {
      const w=Math.round(n/densidade), script=make(n,w)
      const x=await run(s,[[script]])
      assert.deepEqual([x.fits,x.calls.length,x.script===script],[true,1,true],s+' '+densidade)
      assert.equal((await expandir(run,s,x)).outcome,'already_fits')
      const v=await film(script,s)
      assert.equal(v.pass,true,JSON.stringify([s,w,n,v.status,v.problems]))
    }
    const curto=make(Math.round(r.faixa.min*5.2),r.faixa.min)
    const y=await run(s,[[curto],[make(n,r.faixa.max)]])
    assert.deepEqual([y.calls.length,y.fits],[2,true])
    assert.match(y.calls[1].req.messages.at(-1).content,/Add words or expand details/)
    assert.notEqual((await film(curto,s)).pass,true)
  }
  const baseFilm=cinema(fontes)
  for (const language of 'fr es pt it tr nl pl ru uk ja zh ko ar hi vi'.split(' ')) {
    const a=make(490,80)
    for(const [url,extra] of [[G,{}],[E,{script:a,baseScript:a,writerLetters:true,writerMinWords:82,writerMaxWords:83}]]){
      const invoke=post=>post(30,[[a],[cabe]],{...extra,language},url,true)
      assert.ok(bytes(await invoke(run)).equals(bytes(await invoke(old))),language+' '+url)
    }
  }
  for (const [language,w,c] of [['de',58,716],['fi',52,840]]) {
    const a=make(494,w), b=make(c,75)
    async function fluxo(post,movie) {
      const x=await post(30,[[a],[a]],{language},G,true)
      assert.equal(x.writerLetters,undefined)
      const y=await movie(x.script,30,language)
      const z=await expandir(post,30,x,[[b]],language)
      const d=await movie(make(490),30,language)
      assert.equal(d.status,200)
      assert.equal(d.speech_seconds_by,undefined)
      return [x,y,z,d]
    }
    const atual=await fluxo(run,film),original=await fluxo(old,baseFilm)
    for (let i=0;i<4;i++) assert.ok(bytes(atual[i]).equals(bytes(original[i])),language+' '+i+' '+Object.keys(atual[i]).filter(k=>JSON.stringify(atual[i][k])!==JSON.stringify(original[i][k])))
    console.log(language,'bytes OK',atual.map(x=>x.status))
  }
  // A entrada acima do teto continua intacta. Só há apara se o piso já foi atingido.
  for (const [script,atingiuPiso] of [[longo,true],[make(611,80),true]]) {
    const e=await expandir(run,30,{script,minWords:82,maxWords:83,writerLetters:true})
    assert.deepEqual([e.status,e.outcome,e.calls.length,e.script,e.candidate,e.candidateFits],
      [422,'growth_limit',0,script,script,false])
    assert.equal(!!e.trimAttempt,atingiuPiso)
  }
  async function cadeia(answers) {
    const w=await run(30,answers)
    const v=await film(w.script)
    const e=await expandir(run,30,w,[[w.script]])
    assert.equal(w.calls.length,answers[0][0]===recusa?3:answers[0][0]===justo || answers[0][0]===make(490,80)?1:2)
    assert.equal(v.status===200 && v.pass,w.fits,JSON.stringify([w.words,fala(w.script).length,v.status,v.problems]))
    assert.equal(e.outcome==='already_fits',w.fits)
    return [w,v,e]
  }
  for (const answers of [[[longo],[cabe]],[[longo],[erro]],[[make(490,80)],[erro]],[[caro],[erro]],[[make(340,60)],[make(560)],[cabe]],[[recusa],[make(560)],[cabe]]]) {
    const [w,v,e]=await cadeia(answers)
    console.log('fluxo',w.words,fala(w.script).length,w.fits,v.status,v.pass,e.outcome,w.calls.length)
  }
  const curto80=make(469,80), completo=curto80.replace('\nPAYOFF:', '\nHot food.\nPAYOFF:')
  const ampliado=await expandir(run,30,{script:curto80,minWords:82,maxWords:83,writerLetters:true},[[completo]])
  assert.equal(ampliado.outcome,'expanded_ready',JSON.stringify(ampliado).slice(0,290))
  assert.equal((await film(ampliado.script)).pass,true)
}
// A rota completa nas quatro durações pode passar de 120 s no PC em jogo.
// PARTE=0..3 com PARTES=4 executa uma duração por vez, sem amostrar o intervalo.
const duracoes=[[30,490],[35,571],[45,739],[60,988]]
for(const [i,[s,max]] of duracoes.entries()) {
  if (i % Number(process.env.PARTES || 1) !== Number(process.env.PARTE || 0)) continue
  const {min}=faixa(s)
  const ns=new Set([...Array.from({length:141},(_,i)=>480+i),max-1,max,max+1,regua(s).pisoLetras-1,regua(s).pisoLetras,regua(s).pisoLetras+1])
  let quantos=0
  for(const n of ns) {
    const texto=make(n,min)
    const w=await run(s,[[texto],[erro]])
    assert.equal(w.script,texto)
    const e=await expandir(run,s,w)
    const v=await film(w.script,s)
    const label=JSON.stringify([s,min,n,w.fits,e.status,e.outcome,v.status,v.pass,v.problems])
    const passa=n>=regua(s).pisoLetras && n<=max
    assert.equal(w.fits,passa,label)
    assert.equal(w.calls.length,passa?1:2,label)
    assert.equal(e.outcome==='already_fits',w.fits,label)
    assert.equal(v.status,200,label)
    assert.equal(v.pass,w.fits,label)
    assert.equal(v.speech_seconds_by.letters,Math.round(n/16.8*10)/10,label)
    quantos++
  }
  console.log('PASS 3112',s,min,max,quantos)
}
