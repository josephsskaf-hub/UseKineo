// Só os laboratórios em memória dos guardiões. Não executa as baterias deles.
import assert from 'node:assert/strict'
import fs, { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'
import vm from 'node:vm'
import * as asyncHooks from 'node:async_hooks'
import ts from 'typescript'
import { fixture } from './test-support/retry-budget-fixture-3010.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const env = { assert, URL, fs, readFileSync, execFileSync, crypto, vm, asyncHooks, ts, fixture, createOfflineLoader }
const lab = code => Function(...Object.keys(env),code)(...Object.values(env))
const read = file => readFileSync(file,'utf8').replaceAll('\r','')
const guardian = name => read('scripts/test-'+name+'.mjs').replace(/^import .*$/gm,'')
const trecho = (s,de,ate) => {
  const a=s.indexOf(de),b=s.indexOf(ate,a)
  assert.ok(a>=0&&b>a,de)
  return s.slice(a,b)
}
const V='lib/cinematic/reservaVidu3112.ts'
const load=createOfflineLoader({})
const {VIDU_REF,VIDU_INICIAL,acessoVidu3112,custoVidu3112}=load(V)
const base={duration:15,resolution:'720p',aspect_ratio:'9:16',prompt:'A boat crosses a moonlit lake.'}
const fotos=['https://foto.invalid/1','https://foto.invalid/2']
const plain=x=>JSON.parse(JSON.stringify(x))
const erros=[]
async function caso(nome,fn){
  try{await fn()}catch(e){erros.push(nome);console.error(nome,e.message.slice(0,110))}
}
function tradutor(t) {
  for(const n of [4999,5000,5001]) assert.equal(t({...base,image_url:fotos[0],prompt:'🌊'.repeat(n)}).ok,n<=5000)
  for(const n of [2,3,15,16,17,4.5]) assert.equal(t({...base,image_url:fotos[0],duration:n}).ok,[3,15,16].includes(n))
  for(const n of [1,2]){
    const image_urls=fotos.slice(0,n)
    const p=t({...base,image_urls,prompt:'<IMAGE_REF_0> first reference image'+(n===2?' second reference image <IMAGE_REF_1>':'')}).pedido
    assert.equal(p.model,VIDU_REF)
    assert.deepEqual(plain(p.input.reference_image_urls),image_urls)
    assert.equal(p.input.prompt,'[@reference_image_1] [@reference_image_1]'+(n===2?' [@reference_image_2] [@reference_image_2]':''))
    assert.equal(p.input.audio,false)
  }
  const inicial=t({...base,image_url:fotos[0]}).pedido
  assert.equal(inicial.model,VIDU_INICIAL)
  const {audio,...imagem}=plain(inicial.input);assert.deepEqual(imagem,{prompt:base.prompt,duration:15,resolution:'720p',image_url:fotos[0]})

  for(const e of [{image_url:'http://foo.invalid'},{image_urls:fotos,prompt:'<IMAGE_REF_0>'},{prompt:'second reference image'},{image_urls:[fotos[0]],prompt:'<IMAGE_REF_0> <IMAGE_REF_1>'},
    {aspect_ratio:'3:1'},{image_urls:['http://bad'],prompt:'<IMAGE_REF_0>'},{prompt:'<IMAGE_REF_1>'},
    {image_urls:[fotos[0]],prompt:'x'.repeat(4987)+'<IMAGE_REF_0>'}])assert.equal(t({...base,...e}).ok,false)
}
tradutor(load(V).traduzirVidu3112)
await caso('B4 sem foto',()=>assert.equal(load(V).traduzirVidu3112(base).ok,false))
await caso('B4 audio',()=>assert.equal(load(V).traduzirVidu3112({...base,image_url:fotos[0]}).pedido.input.audio,false))
for(const [de,para] of [['[...prompt].length > 5000','prompt.length > 5000'],['i + 1','i + 2'],['citadas.size !== fotos.length','false'],['audio: false','audio: true'],['[...texto].length > 5000','false']]){
  const l=createOfflineLoader({source:(f,s)=>f===V?s.replace(de,para):s})
  assert.throws(()=>tradutor(l(V).traduzirVidu3112),{code:'ERR_ASSERTION'},de)
}
const flags={como_cliente:true,reserva_forcada_3112:true,reserva_vidu_3112:true}
assert.deepEqual(plain(acessoVidu3112(false,flags,'internal')),{ativo:false,forcado:false})
assert.equal(acessoVidu3112(true,{como_cliente:true},'internal').ativo,false)
// Aberta: todos têm a reserva, e só a casa pode forçar um ensaio.
assert.deepEqual(plain(acessoVidu3112(false,flags)),{ativo:true,forcado:false})
assert.equal(acessoVidu3112(true,flags).forcado,true)
assert.equal(acessoVidu3112(true,flags,'off').ativo,false)
assert.equal(acessoVidu3112(false,flags,'public').ativo,true)
assert.equal(acessoVidu3112(false,flags,'public').forcado,false)
assert.equal(load('lib/engineLabel.ts').engineLabelFor(null,'vidu_q4'),'Vidu Q4')
assert.equal(load('lib/filmEngineUsed.ts').filmEngineUsed({falModels:[VIDU_REF],authorizedCompletedUrls:['x'],falRequestIds:['id']}),'vidu_q4')
console.log('OK tradutor, selo, chave e cinco mutantes')
const onda=guardian('onda-do-motor-3112')
const codigo=trecho(onda,'const O=','function regras')+trecho(onda,'async function nascer(','async function nascimento(')
const {mundo,nascer,dois}=lab(codigo
  .replace('function fonte(f,s,m) {',`
const site = new Map([A,C,O,'lib/kling4TrialAsyncStatus.ts','lib/cinematic/geminiNaEsteira2511.ts',
  'lib/cinematic/motorCaiu2912.ts','lib/kling4TrialBudget.ts','lib/cinematic/recusaDoMotor2812.ts']
  .map(f=>[f,execFileSync('git',['show','51b43cdec:'+f],{encoding:'utf8',maxBuffer:4e6}).replaceAll('\\r','')]))
function fonte(f,s,m) {
  if(m==='site'&&site.has(f))return site.get(f)
  if(f==='lib/cinematic/reservaVidu3112.ts')return s.replace(/3112: Chave = '[a-z]+'/,"3112: Chave = '"+(m==='public'?'public':m==='viduOff'?'off':'internal')+"'")`)
  .replace("gte(k,v){q.desde", "gte(k,v){if(filtros.some(([,v])=>v==='reserva_vidu_3112'))return {data:[],count:0};q.desde")
  .replaceAll('text-to-video','image-to-video')
  .replace("prompt:'texto privado'","image_url:'https://foto.invalid/1',prompt:'texto privado'")
  .replace("input:{...entrada,multi_prompt","input:{...entrada,start_image_url:entrada.image_url,multi_prompt")
  .replace("if(p.method==='PUT')return resposta(200,{})","if(p.method==='PUT')return resposta(503,{})")
  .replace("if(u.endsWith('/status'))", "if(v==='vivo')return resposta(200,{request_id:id,status:'IN_PROGRESS'});if(v==='vazio'&&!u.endsWith('/status'))return resposta(200,{});if(u.endsWith('/status'))")
  .replace("return resposta(200,{request_id:id})","if(id==='k'&&op.recusaK)return resposta(op.recusaK,{detail:[{type:'content_policy'}]});return resposta(200,{request_id:id})")
  .replace("const deps={","const deps={releaseBirthClaim:async()=>{caminho.push(['devolveu']);return true},NextResponse:{json:body=>({birth:{...body,caminho}})},")
  .replace("const {kling4Trial:r,response}=await fn","const retorno=await fn")
  .replace("const assinatura=r.job","if(retorno.birth)return retorno.birth;const {kling4Trial:r,response}=retorno;const assinatura=r.job")
  .replace("u.endsWith(kling)?'k':'?'","u.endsWith(kling)?'k':u.includes('/vidu/q4/')?'v':'?'")
  .replace('return resposta(200,{request_id:id})',"if(id==='v'&&op.recusa==='rede')throw Error('offline');if(id==='v'&&op.recusa)return resposta(op.recusa,{detail:[{type:op.tipo??'schema'}]});return resposta(200,{request_id:id})")
  .replace("const id=u.split('/requests/')","if(u.includes('/requests/v')&&!u.startsWith('https://queue.fal.run/fal-ai/vidu/requests/'))throw Error('fila');const id=u.split('/requests/')")
  .replace("if(v==='rede')","if(v==='falha'||v==='conteudo')return resposta(200,{request_id:id,status:'FAILED',error:v==='conteudo'?'content policy violation':'downstream unavailable'}); if(v==='rede')")
  .replace('const deps={','const deps={...a.load("lib/cinematic/recusaDoMotor2812.ts"),...a.load("lib/cinematic/reservaVidu3112.ts"),...a.load("lib/cinematic/envioVidu3112.ts"),body:op.body??{},faladoPedido2511:false,contaDaCasaNoEnsaio2412:null,contaDaCasaExata2511:()=>!!op.casa,tempos2912:{envio(){}},ctxDespacho:()=>({totalPosts:0}),')
  .replace("caminho.push(['kling',e]);return", "caminho.push(['kling',e]);if(op.semKling)throw Error('offline');return")
  .replace('const deps={','const deps={complementoVidu3112:async()=>!op.semTeto,acertarTeto2912:async()=>true,')
  .replace('return {caminho:caminho','return {posts:a.posts,response,caminho:caminho')
  .replace("const base=f=>execFileSync('git',['show','96526af94:'+f]","const base=f=>execFileSync('git',['show','ab2b6dd71:'+f]")
  +'\nreturn {mundo,nascer,dois}')
for(const rows of [[],dois]){
  assert.equal((await nascer(null,{rows,body:flags})).bytes,(await nascer('base',{rows})).bytes)
}
for(const forced of [true,false]){
  const w=await nascer(null,{rows:forced?[]:dois,casa:true,body:forced?flags:{},porta:'pago'})
  assert.equal(w.motor,VIDU_INICIAL,JSON.stringify(w))
  assert.equal(w.response.kling4_trial.vidu_3112.caminho,forced?'forcado':'onda')
  assert.deepEqual(w.caminho,['vaga'])
}
await caso('onda, recusa no POST Vidu',async()=>{
  const op={rows:dois,porta:'pago',recusa:422,tipo:'content_policy_violation'}
  const k=await nascer('public',op)
  assert.match(k.motor,/^kling/)
  assert.deepEqual(k.caminho,['vaga','kling'])
  assert.equal(k.response.kling4_trial.vidu_3112.recusaVidu,true)
  const b=await nascer('public',{...op,semKling:true})
  assert.equal(b.refunded,true)
  assert.equal(b.motivo,undefined)
  assert.equal(b.caminho.filter(x=>x[0]==='devolveu').length,1)
})
for(const recusa of [503,'rede'])await caso('nascimento externo '+recusa,async()=>{
  const k=await nascer('public',{rows:dois,porta:'pago',recusa})
  assert.match(k.motor,/^kling/)
  assert.deepEqual(k.caminho,['vaga','kling'])
  assert.equal(k.response.kling4_trial.vidu_3112.kling,true)
  const b=await nascer('public',{rows:dois,porta:'pago',recusa,semKling:true})
  assert.equal(b.refunded,true);assert.equal(b.retryable,false)
  assert.equal(b.caminho.filter(x=>x[0]==='devolveu').length,1)
  const cheio=await nascer('public',{rows:dois,semTeto:true,recusa})
  assert.equal(cheio.refunded,true)
  assert.equal(cheio.caminho.some(x=>x[0]==='kling'),false)
})
{
  const externo=await nascer('public',{rows:dois,porta:'pago',body:flags})
  assert.equal(externo.motor,VIDU_INICIAL)
  assert.equal(externo.response.kling4_trial.vidu_3112.caminho,'onda')
  const normal=await nascer('public',{rows:[],porta:'pago',body:flags})
  const antes=await nascer(null,{rows:[],porta:'pago',body:flags})
  assert.equal(normal.motor,antes.motor)
  assert.deepEqual(normal.caminho,antes.caminho)
  assert.equal(normal.response.kling4_trial.ativar_vidu_3112,true)
}
// O percurso do cliente fora da chave preserva o claim assinado, a fila e os eventos do site.
const original5A=mundo('site',{rows:[]})
const externos=[mundo(null,{rows:[]}),mundo('viduOff',{rows:[]})]
for(const [i,m] of externos.entries()){
  const t=m.load(V)
  assert.equal(t.RESERVA_VIDU_3112,i?'off':'internal')
  assert.equal(t.acessoVidu3112(!!i,flags).ativo,false)
}
for(const ms of [10000,35000,45000,90000,100000]){
  for(const m of [original5A,...externos]){
    if(ms===100000)m.estado.g3='ok'
    const r=await m.status(ms)
    if(ms===100000){
      assert.equal(r.url,'https://v3.fal.media/g3.mp4')
      assert.equal(r.claim.falRequestIds[0],'g2')
    }
    assert.equal(m.bytes(),original5A.bytes())
  }
}
console.log('OK 5A externo/internal e off, bytes de 51b43cdec')
// No ar para todos. As provas acima escolhem a chave; esta lê a do código.
assert.match(createOfflineLoader()(V).RESERVA_VIDU_3112,/^public$/)
const curto=op=>mundo(null,{rows:[],...op,marker:{ativar_vidu_3112:true,...op?.marker}})
const evento=w=>w.eventos.filter(e=>e.name==='reserva_vidu_3112').map(e=>e.metadata)
const post=w=>w.posts.map(p=>p[0])
{
  const w=curto()
  await w.status(10000);await w.duas(35000);await w.duas(45000)
  assert.deepEqual(post(w),['g2','v'])
  w.estado.v='ok'
  const r=await w.status(65000)
  assert.equal(r.kind,'kling_done')
  assert.equal(r.claim.falModels[0],VIDU_INICIAL)
  assert.deepEqual(w.rpc,['reserve_race','both'])
  assert.equal(evento(w)[0].cost_usd,3.882)
  assert.equal(evento(w)[0].segundos_ate_pronto,20)
  assert.ok(!JSON.stringify(evento(w)).includes('privado'))
}
for(const ganha of ['g1','v']){
  const w=curto({estado:{g1:'fila',v:'fila'}})
  await w.duas(150000)
  assert.deepEqual(post(w),['v'])
  w.estado[ganha]='ok'
  const r=await w.status(175000)
  assert.equal(r.claim.falRequestIds[0],ganha)
  assert.equal(evento(w)[0].caminho,'corrida')
}
for(const corrida of [true,false]){
  const w=corrida ? curto({estado:{g1:'fila',v:'falha'}})
    : mundo(null,{rows:[],estado:{g1:'falha'},marker:{motor_do_clipe:'vidu_q4',
      vidu_3112:custoVidu3112({caminho:'forcado',inicio:Date.parse('2026-12-30T23:10:00-03:00'),id:'g1',segundos:15,omni:0,vidu:true,kling:false})},
      response:{fal_model:VIDU_REF,fal_models:[VIDU_REF],scene_fal_inputs:[base]}})
  if(corrida) await w.duas(150000)
  await w.duas(170000)
  assert.deepEqual(post(w),corrida?['v','k']:['k'])
  w.estado.k='ok'
  const r=await w.status(190000)
  assert.equal(r.kind,'kling_done')
  assert.equal(r.claim.falRequestIds[0],'k')
  assert.equal(evento(w).length,1)
  assert.equal(evento(w)[0].cost_usd,corrida?5.0085:3.78)
  assert.deepEqual(w.rpc,['reserve_race','both'])
}
for(const recusa of [422,503,0]){
  const w=curto({recusa,marker:{porta_0212:'pago'},estado:{v:'falha'}})
  await w.duas(125000)
  if(!recusa)await w.duas(140000)
  assert.deepEqual(post(w),recusa===503?['v']:['v','k'])
  if(recusa!==503){
    w.estado.k='ok'
    assert.equal((await w.status(190000)).kind,'kling_done')
    assert.equal(evento(w)[0].caiu_no_kling,true)
  }
}
for(const op of [{cheio:true},{grupoCheio:true},{marker:{porta_0212:'pago'},portaCheia:true}]){
  const w=curto(op)
  await w.status(125000)
  assert.deepEqual(post(w),[])
}
console.log('OK nascimento, queda, corrida, duas abas, tetos, recusa e bytes externos')
for(const [nome,op] of Object.entries({
  conteudo:{v:'conteudo'},prazo:{v:'rede'},post:{recusa:503},kling:{v:'falha',recusaK:422},incerto:{v:'falha',recusaK:503}
}))await caso('B1 corrida '+nome,async()=>{
  const w=curto({...op,estado:{g1:'vivo',v:op.v}})
  assert.equal((await w.status(150000)).kind,'pending')
  assert.equal((await w.status(710000)).kind,'pending')
  w.estado.g1='ok'
  assert.equal((await w.status(715000)).kind,'kling_done')
  assert.equal((await w.verificar()).falRequestIds[0],'g1')
})
for(const http of [503,408])for(const recusa of [true,false])await caso('B1 POST incerto '+http+' '+recusa,async()=>{
  const w=curto({marker:{porta_0212:'pago'},estado:{v:'falha'},...(recusa?{recusa:http}:{recusaK:http})})
  for(const ms of [125000,140000,300000])assert.equal((await w.status(ms)).kind,'pending')
  assert.deepEqual(post(w),recusa?['v']:['v','k'])
})
await caso('B1 504 terminal estruturado',async()=>{
  const w=curto({marker:{porta_0212:'pago'},estado:{v:504}})
  await w.status(125000);await w.duas(140000)
  assert.deepEqual(post(w),['v','k'])
})
await caso('B2 Vidu vazio',async()=>{
  const w=curto({marker:{porta_0212:'pago'},estado:{v:'vazio'}})
  await w.status(125000);await w.status(604999);assert.deepEqual(post(w),['v'])
  await w.duas(605000);assert.deepEqual(post(w),['v','k'])
})
const fecha=guardian('reserva-fecha-na-hora-3112')
const montarFilme=(vidu=true)=>lab(trecho(fecha,'const K =','const base =')+trecho(fecha,'const kling =','// Isole a releitura')
 .replace("const kling = 'kling/v4/text-to-video'",vidu?"const kling = 'fal-ai/vidu/q4/reference-to-video'": "const kling = 'kling/v4/text-to-video'")
 .replace("if (op.rede)", "if(init.method==='PUT')return op.cancelou?json({request_id:id,status:'CANCELLED'}):op.aceitou?json({request_id:id,status:'CANCELLATION_REQUESTED'}):json({status:'IN_PROGRESS'},503);if (op.rede)")
 .replace('new Date(Date.now()-','new Date(10000000-')
 .replace("globals:{fetch:fila,AbortSignal}","globals:{fetch:fila,AbortSignal,Date:class extends Date {static now(){return 10000000}}}")
 +'\nreturn filme')
const filme=montarFilme()
for(const op of [{httpStatus:503},{http:422,corpo:{request_id:'outro'}},{id:'outro'},{rede:true},{estado:{status:'IN_PROGRESS'}},{troca:true},{aceitou:true,estado:{status:'IN_PROGRESS'}}])await caso('B1 '+JSON.stringify(op),async()=>{
  const w=filme({...op,marca:{motor_do_clipe:'vidu_q4',vidu_3112:custoVidu3112({caminho:'forcado',inicio:1,id:'kling-1',segundos:15,omni:0,vidu:true,kling:false,...(op.troca&&{troca:'x',troca_em:9800000})})}})
  await Promise.all([w.robo(),w.aba()])
  assert.equal((await w.ler()).status,'settled');assert.equal(w.chamadas.length,0)
})
for(const min of [7,8,12,50])await caso('B2 Kling '+min,async()=>{
  const w=montarFilme(false)({min,http:200,corpo:{},marca:{vidu_3112:custoVidu3112({
    caminho:'queda',inicio:1,segundos:15,omni:1,vidu:true,kling:true,fim:'falha_tecnica'})}})
  await Promise.all([w.robo(),w.aba()])
  assert.equal(w.chamadas.length,min>=8?1:0)
})
for(const prazo of [false,true]){
  const w=filme({cancelou:prazo,estado:prazo?{status:'IN_PROGRESS'}:{status:'FAILED',error:'content policy violation'},
    marca:{motor_do_clipe:'vidu_q4',vidu_3112:custoVidu3112({caminho:'forcado',inicio:prazo?1:9900000,id:'kling-1',segundos:15,omni:0,vidu:true,kling:false})}})
  await Promise.all([w.robo(),w.aba()])
  const c=await w.ler()
  assert.equal(c.status,'released',JSON.stringify(w.f.logs))
  assert.equal(w.chamadas.length,1)
  assert.equal(w.posts.length,0)
  if(!prazo)assert.equal(c.response.motivo,undefined)
}
console.log('OK prazo, recusa de conteúdo, aba e robô, devolução única')
const fixturePrazo=lab(read('scripts/test-support/retry-budget-fixture-3010.mjs').replace(/^import .*$/gm,'').replace('export function fixture','function criar')
  .replace("detail: 'SENTINEL_SECRET'","detail: outcome===422?'content policy violation':'SENTINEL_SECRET'")
  .replace('let clockNow = Date.now()', 'const puts=[];let clockNow=Date.now()')
  .replace('ok(api.mutex(), \'Mutex exists before every actual Fal POST\')', "if(init.method==='PUT'){puts.push(url);return {ok:true,status:202}};ok(api.mutex(),'mutex')")
  .replace('advance: ms =>', 'puts,now:()=>clockNow,advance: ms =>')+'\nreturn criar')
function blocos(segundos,mutacao){
  const ids=segundos.map((_,i)=>i===0?'old-request-id':i===1?'meio':'fim'+i)
  return lab(trecho(guardian('longo-nao-cai-3112'),'const plain =','async function onda()')
  .replace("['old-request-id', 'meio', 'fim']",JSON.stringify(ids))
  .replace('[12,12,11]',JSON.stringify(segundos)).replace('duration: 35','duration: '+segundos.reduce((a,b)=>a+b)+', ativar_vidu_3112: true')
  .replace('source(file, text) {',`source(file, text) {
    if(file.endsWith('/reservaVidu3112.ts'))return text.replace(/3112: Chave = '[a-z]+'/,"3112: Chave = 'public'")`)
  .replace('const w = fixture({', 'const debits=[];const w = fixturePrazo({debits,')
  .replace('return { ...w, identity', 'debits.push({reference:w.birth.metadata.resolution_reference,amount:w.birth.metadata.credit_cost,user_id:w.userId});return { ...w,debits, identity')
  .replace("if (code === 'ok')","if(code==='vazio')return {data:{}}; if (code === 'ok')")
  .replace('false, c.authorizedCompletedUrls)',"false, c.authorizedCompletedUrls,false,w.load('@/lib/cinematic/recusaDoMotor2812').recusasDaRodada().observar,c.response,c.startedAt)")
  .replace('A woman opens','<IMAGE_REF_0> A woman opens')
  +'\nmutante='+JSON.stringify(mutacao??null)+';return mundo')
}
env.fixturePrazo=fixturePrazo
const longo=blocos([15,15])
async function blocoComRecusa(criar,via,post=false){
  const w=criar({falhas:[1],outcomes:post?[200,422,200]:undefined}),p=via==='aba'?w.poll:w.rotina
  await p();w.advance(25000);await p()
  w.jobs[(await w.claim()).falRequestIds[1]]=504
  await p()
  const v=await w.claim()
  if(!post){
    assert.equal(v.falModels[1],VIDU_REF)
    w.jobs[v.falRequestIds[1]]=422
  }
  await p()
  const k=await w.claim()
  assert.equal(k.falModels[1],'kling/v4/reference-to-video')
  assert.equal(k.falRequestIds[0],v.falRequestIds[0])
  assert.equal(k.response.scene_retry_replacements.at(-1).vidu_3112.recusaVidu,true)
  w.jobs[k.falRequestIds[1]]='ok'
  await p()
  assert.equal((await w.poll()).body.allDone,true)
  assert.equal(w.posts.length,3)
  assert.equal(w.debits.length,1)
  assert.equal(w.debits[0].reference,k.resolutionReference)
  assert.ok(!w.operations.some(o=>o.table==='credit_debits'&&o.action!=='select'))
  assert.equal(w.refunds(),0)
}
for(const via of ['aba','robo'])for(const post of [false,true])
  await caso('bloco com recusa '+via+' POST '+post,()=>blocoComRecusa(longo,via,post))
const semTroca=blocos([15,15],['recuperarLongo3112',"if (classe === 'saldo' || recusado", "if (classe === 'conteudo' || classe === 'saldo' || recusado"])
await assert.rejects(blocoComRecusa(semTroca,'aba'),assert.AssertionError)
{
  const w=longo({falhas:[0,1]})
  await w.poll();w.advance(25000);await w.poll()
  for(const id of (await w.claim()).falRequestIds)w.jobs[id]=504
  w.advance(90000);await Promise.all([w.poll(),w.rotina()])
  let c=await w.claim()
  assert.deepEqual(plain(c.falModels),[VIDU_REF,VIDU_REF],JSON.stringify(w.logs))
  w.jobs[c.falRequestIds[0]]='ok';w.jobs[c.falRequestIds[1]]=504
  w.advance(30000);await w.poll()
  c=await w.claim()
  assert.equal(c.falModels[1],'kling/v4/reference-to-video')
  w.jobs[c.falRequestIds[1]]='ok'
  assert.ok((await w.poll()).body.allDone)
  assert.equal(w.posts.length,5)
  assert.deepEqual(w.events.filter(e=>e.name==='kling4_longo_reserva_3112').map(e=>e.metadata.custo),[1425,1425,2355])
}
console.log('PASS RESERVA-VIDU-3112 · dois blocos e último Kling')

for(const status of [503,'transport'])await caso('B1 longo POST '+status,async()=>{
  const w=longo({falhas:[1],outcomes:[200,status]})
  await w.poll();w.advance(25000);await w.poll()
  w.jobs[(await w.claim()).falRequestIds[1]]=504
  await w.poll();w.advance(130000);await Promise.all([w.poll(),w.rotina()])
  assert.equal(w.refunds(),0);assert.equal(w.posts.length,2)
  w.advance(470000);await w.poll()
  assert.equal(w.refunds(),1)
  assert.equal((await w.claim()).status,'released')
})
for(const segundos of [[15,15],[12,12,11],[15,15,15],[15,15,15,15],[15,15,15,15,15,15]]){
  const duracao=segundos.reduce((a,b)=>a+b)
  const criar=blocos(segundos)
  for(const via of ['aba','robo'])await caso('prazo '+duracao+' '+via,async()=>{
    const w=criar(), inicio=w.now()
    assert.equal(w.load('@/lib/cinematic/reservaVidu3112').acessoVidu3112(false,{}).ativo,true)
    w.jobs.meio=null
    w.updateBirth(m=>{
      m.response.envios_blocos_3112=segundos.map((_,i)=>inicio+(i===1?5000:0))
      m.fal_models[1]=m.response.fal_models[1]=VIDU_REF
    })
    const {encerrarLongo3112}=w.load('@/lib/cinematic/prazoLongoVidu3112')
    const rodada=async()=>via==='aba'?w.poll():encerrarLongo3112(w.identity,await w.claim(),'robo',[])
    w.advance(724999);await rodada()
    assert.equal(w.refunds(),0)
    w.advance(1)
    const c=await w.claim()
    const prontos=c.falRequestIds.flatMap((requestId,i)=>i===1?[]:[{requestId,model:c.falModels[i],url:'https://fixture.invalid/'+requestId+'.mp4'}])
    const r=via==='aba'?await w.poll():await encerrarLongo3112(w.identity,c,'robo',prontos)
    assert.equal(via==='aba'?r.status:r.closed,via==='aba'?502:true)
    assert.equal(w.refunds(),1)
    assert.equal((await w.claim()).status,'released')
    assert.equal(w.puts.length,1)
    assert.match(w.puts[0],/vidu\/requests\/meio\/cancel/)
    w.jobs.meio='ok'
    await rodada()
    assert.equal(w.refunds(),1)
    assert.equal(w.puts.length,1)
  })
}
await caso('limite do filme inteiro',async()=>{
  const w=longo(),inicio=w.now()
  w.updateBirth(m=>{m.response.envios_blocos_3112=[inicio,inicio+540000];m.fal_models[1]=m.response.fal_models[1]=VIDU_REF})
  w.jobs.meio=null
  w.advance(1199999);await w.poll();assert.equal(w.refunds(),0)
  w.advance(1);await w.poll();assert.equal(w.refunds(),1)
})
for(const tipo of ['falha','aba','robo','abaK','roboK'])await caso(tipo==='falha'?'B3 omni_3':'B2 longo '+tipo,async()=>{
  const w=longo({falhas:[1]}),ler=w.claim
  const original=(await ler()).response.scene_fal_inputs[1]
  await w.poll();w.advance(25000);await w.poll()
  w.jobs[(await ler()).falRequestIds[1]]=504
  await w.poll()
  const p=tipo.startsWith('robo')?w.rotina:w.poll
  for(const m of [VIDU_REF,'kling/v4/reference-to-video']){
    const c=await ler()
    assert.equal(c.falModels[1],m)
    // Oito minutos em cada reserva ultrapassariam o prazo do bloco. Isolar os dois relógios.
    const vazio=tipo!=='falha'&&tipo.endsWith('K')===(m!==VIDU_REF)
    w.jobs[c.falRequestIds[1]]=vazio?'vazio':504
    if(vazio){w.advance(479999);await p();assert.equal((await ler()).falModels[1],m);w.advance(1)}
    await p()
  }
  w.advance(60000);await p()
  const c=await ler()
  assert.match(c.falModels[1],/gemini/)
  assert.deepEqual(plain(c.response.scene_fal_inputs[1]),plain(original))
  assert.equal(w.refunds(),0)
})
assert.deepEqual(erros,[])
console.log('PASS F25')
