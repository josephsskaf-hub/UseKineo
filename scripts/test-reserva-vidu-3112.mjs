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
function tradutor(t) {
  for(const n of [4999,5000,5001]) assert.equal(t({...base,prompt:'🌊'.repeat(n)}).ok,n<=5000)
  for(const n of [2,3,15,16,17,4.5]) assert.equal(t({...base,duration:n}).ok,[3,15,16].includes(n))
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
  assert.deepEqual(plain(inicial.input),{prompt:base.prompt,duration:15,resolution:'720p',image_url:fotos[0]})
  assert.equal(t(base).pedido.input.reference_image_urls,undefined)
  for(const e of [{image_url:'http://foo.invalid'},{image_urls:fotos,prompt:'<IMAGE_REF_0>'},{prompt:'second reference image'},
    {aspect_ratio:'3:1'},{image_urls:['http://bad'],prompt:'<IMAGE_REF_0>'},{prompt:'<IMAGE_REF_1>'},
    {image_urls:[fotos[0]],prompt:'x'.repeat(4987)+'<IMAGE_REF_0>'}])assert.equal(t({...base,...e}).ok,false)
}
tradutor(load(V).traduzirVidu3112)
for(const [de,para] of [['[...prompt].length > 5000','prompt.length > 5000'],['i + 1','i + 2'],['citadas.size !== fotos.length','false'],['audio: false','audio: true'],['[...texto].length > 5000','false']]){
  const l=createOfflineLoader({source:(f,s)=>f===V?s.replace(de,para):s})
  assert.throws(()=>tradutor(l(V).traduzirVidu3112),{code:'ERR_ASSERTION'},de)
}
const flags={como_cliente:true,reserva_forcada_3112:true,reserva_vidu_3112:true}
assert.deepEqual(plain(acessoVidu3112(false,flags)),{ativo:false,forcado:false})
assert.equal(acessoVidu3112(true,{como_cliente:true}).ativo,false)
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
  .replace("u.endsWith(kling)?'k':'?'","u.endsWith(kling)?'k':u.includes('/vidu/q4/')?'v':'?'")
  .replace('return resposta(200,{request_id:id})',"if(id==='v'&&op.recusa)return resposta(op.recusa,{detail:[{type:op.tipo??'schema'}]});return resposta(200,{request_id:id})")
  .replace("const id=u.split('/requests/')","if(u.includes('/requests/v')&&!u.startsWith('https://queue.fal.run/fal-ai/vidu/requests/'))throw Error('fila');const id=u.split('/requests/')")
  .replace("if(v==='rede')","if(v==='falha'||v==='conteudo')return resposta(200,{request_id:id,status:'FAILED',error:v==='conteudo'?'content policy violation':'downstream unavailable'}); if(v==='rede')")
  .replace('const deps={','const deps={...a.load("lib/cinematic/reservaVidu3112.ts"),...a.load("lib/cinematic/envioVidu3112.ts"),body:op.body??{},faladoPedido2511:false,contaDaCasaNoEnsaio2412:null,contaDaCasaExata2511:()=>!!op.casa,tempos2912:{envio(){}},ctxDespacho:()=>({totalPosts:0}),')
  .replace('return {caminho:caminho','return {posts:a.posts,response,caminho:caminho')
  .replace("const base=f=>execFileSync('git',['show','96526af94:'+f]","const base=f=>execFileSync('git',['show','ab2b6dd71:'+f]")
  +'\nreturn {mundo,nascer,dois}')
for(const rows of [[],dois]){
  assert.equal((await nascer(null,{rows,body:flags})).bytes,(await nascer('base',{rows})).bytes)
}
for(const forced of [true,false]){
  const w=await nascer(null,{rows:forced?[]:dois,casa:true,body:forced?flags:{},porta:'pago'})
  assert.equal(w.motor,VIDU_REF,JSON.stringify(w))
  assert.equal(w.response.kling4_trial.vidu_3112.caminho,forced?'forcado':'onda')
  assert.deepEqual(w.caminho,['vaga'])
}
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
  assert.equal(r.claim.falModels[0],VIDU_REF)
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
const fecha=guardian('reserva-fecha-na-hora-3112')
const filme=lab(trecho(fecha,'const K =','const base =')+trecho(fecha,'const kling =','// Isole a releitura')
 .replace("const kling = 'kling/v4/text-to-video'","const kling = 'fal-ai/vidu/q4/reference-to-video'")
 .replace("globals:{fetch:fila,AbortSignal}","globals:{fetch:fila,AbortSignal,Date:class extends Date {static now(){return 10000000}}}")
 +'\nreturn filme')
for(const prazo of [false,true]){
  const w=filme({estado:prazo?{status:'IN_PROGRESS'}:{status:'FAILED',error:'content policy violation'},
    marca:{motor_do_clipe:'vidu_q4',vidu_3112:custoVidu3112({caminho:'forcado',inicio:prazo?1:9900000,id:'kling-1',segundos:15,omni:0,vidu:true,kling:false})}})
  await Promise.all([w.robo(),w.aba()])
  const c=await w.ler()
  assert.equal(c.status,'released',JSON.stringify(w.f.logs))
  assert.equal(w.chamadas.length,1)
  assert.equal(w.posts.length,0)
  if(!prazo)assert.equal(c.response.motivo,'conteudo')
}
console.log('OK prazo, recusa de conteúdo, aba e robô, devolução única')
const longo=lab(trecho(guardian('longo-nao-cai-3112'),'const plain =','async function onda()')
  .replace("['old-request-id', 'meio', 'fim']","['old-request-id', 'meio']")
  .replace('[12,12,11]','[15,15]').replace('duration: 35','duration: 30, ativar_vidu_3112: true')
  .replace('A woman opens','<IMAGE_REF_0> A woman opens')
  +'\nreturn mundo')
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
