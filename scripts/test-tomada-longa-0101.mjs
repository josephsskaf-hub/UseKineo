import crypto from 'node:crypto'
import { syncBuiltinESMExports } from 'node:module'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { semEstilo0101 } from './test-support/modos-historia-0101.mjs'
import { fichaNaCasa } from './test-support/filme-com-ficha-2712.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lib = 'lib/cinematic/tomadaLonga0101.ts'
const rota = 'app/api/generate-video-cinematic/route.ts'
const load = createOfflineLoader()
const casa = load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const script = [
  '[Take 1] place: A repair shop at night, tools behind a workbench under cool lamps.',
  '1. action: The robot taps one foot beside a spinning floor polisher. | line: Every night the little robot waits for the last mechanic to leave.',
  '2. action: The robot spreads both arms and copies the spin. | line: Then it copies the floor polisher and spins with both arms wide.',
  '3. action: The robot bumps a stool and catches it. | line: It almost knocks a stool over but catches it just in time.',
  '[Take 2] place: An empty dance hall at dawn, wooden floor and pale morning light.',
  '1. action: The robot sets the stool on the floor. | line: At dawn it carries that same stool into the empty dance hall.',
  '2. action: The robot turns in a slow circle around the stool. | line: This time it makes a perfect turn without touching a single leg.',
  '3. action: A teacher in red walks in and claps. The robot bows. | line: The teacher walks in and claps once and the robot finally bows.',
  '[Character] robot: A small silver robot with round blue eyes and red boots.',
].join('\n')
const corpo = { engine:'seedance', duration:30, aspect:'9:16', language:'en', script_mode:'verbatim', voice_mode:'narrator',
  dialogue_or_ask:false, dialogue_idea:null, look:'photoreal', look_source:'create_film', tomada_longa_0101:{personagem:'ficha'} }
const perfil = { plan:'creator', has_paid:true, video_credits:400, trial_status:null }
const filmar = (extra={}, op={}) => pedirFilme({ email:casa, perfil, script, corpo:{...corpo,...extra}, segundosDaVoz:27,
  folha:{medium:'photo_or_realistic_render',characters:1,traits:[{trait:'robot',category:'species',appearance:'yes',visible:'yes'}]},
  iaAntes:t=>t.includes('fal.media/') && !t.includes('You describe one character') ? JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95}) : undefined,

  ...op })
const plain = x=>JSON.parse(JSON.stringify(x))
const motores = r=>r.pedidos.filter(p=>p.url.includes('google/gemini-omni') && !p.url.includes('/requests/'))
const parou = r=>{ assert.equal(r.status,422,JSON.stringify(r.json).slice(0,180));assert.equal(r.credito.length,0);assert.equal(motores(r).length,0) }
const seco = await filmar({dry_run:true, tomada_longa_0101:{personagem:'abertura'}})
assert.equal(seco.status,200,JSON.stringify(seco.json))
assert.equal(seco.json.tomada_longa_0101.estimado,true)
assert.ok(!seco.mundo.registro.some(x=>['voz','ia','rede'].includes(x.tipo)))
assert.equal(seco.credito.length,0)
assert.equal(seco.json.scene_prompts.length,2)
assert.deepEqual(seco.json.scene_fal_inputs.map(x=>x.image_url),['<opening 1>','<opening 2>'])
assert.deepEqual(seco.json.tomada_longa_0101.tomadas.map(x=>x.sobra_letras),[62,62])
const api = seco.mundo.load(lib)
const ler = api.lerTomadas0101, b={...corpo,prompt:script}
const plano = ler(b,true)
assert.equal(api.TOMADA_LONGA_0101,'internal')
const longo = script.replace('Every night','x'.repeat(63)+'Every night')
function verificar(h){
  const {lerTomadas0101:ler, medirTomadas0101:medir, blocos0101:montar}=h
  assert.equal(ler(b,false),null)
  assert.equal(ler(b,true,'off'),null)
  assert.equal(ler({...b,tomada_longa_0101:undefined},true),null)
  for(const alterado of [{aspect:'16:9'},{duration:35},{engine:'kling'},{voice_mode:'characters'},{como_cliente:true},{characterId:'x'},
    {own_voiceover:true},{series_parent_video_id:'x'},{dialogue_or_ask:true},{dry_run:'false'},{tomada_longa_0101:{personagem:'x'}},
    ...[script.replace('Take 2','Take 1'),script.replace('3. action','2. action'),script+'\nx',script.replace('[Character]','')].map(prompt=>({prompt}))])
    assert.equal(ler({...b,...alterado},true)?.reason,'tomadas_formato')
  const p = ler(b,true), med=medir(p)
  assert.equal(p.partes.length,2)
  assert.deepEqual(plain(med.tomadas.map(x=>x.sobra_letras)),[62,62])
  assert.equal(medir(ler({...b,prompt:longo},true))?.retirar_letras?.[0],1)
  const palavras=p.narracao.split(' ').map((word,i)=>({word,start:i*.37,end:i*.37+.35}))
  assert.equal(medir(p,{palavras:[],segundos:28}),null)
  const medido=medir(p,{palavras,segundos:27})
  assert.ok(medido)
  assert.deepEqual(plain(medido?.tomadas.map(x=>x.inicios)),[[0,4.44,8.88],[0,4.44,8.88]])
  assert.equal(medir(p,{palavras,segundos:30})?.retirar_letras?.[1],20)
  for(const modo of ['ficha','abertura']){
    const blocos=montar({...p,personagem:modo},medido,['a','b'])
    assert.equal(blocos.length,2)
    for (const [i,{input:x,duration}] of blocos.entries()){
      assert.equal(duration,15)
      assert.equal(x.duration,15)
      assert.equal(x.image_url,modo==='abertura'?['a','b'][i]:undefined)
      assert.equal(x.image_urls?.[0],modo==='ficha'?'a':undefined)
      assert.ok(x.prompt.includes('ONE single continuous shot'))
      assert.equal(x.prompt.split(p.partes[i].lugar).length,modo==='ficha'?2:1)
      assert.ok(!x.prompt.includes(p.partes[1-i].lugar))
      for(const acao of p.partes[i].acoes) assert.ok(x.prompt.includes(acao))
      for(const acao of p.partes[1-i].acoes) assert.ok(!x.prompt.includes(acao))
      assert.ok(x.prompt.includes('8.88-15 s: still the same shot,'))
    }
  }
}
verificar(api)
const mutantes=[
  ['!casa ||',''],["chave !== 'internal' ||",''],['b.tomada_longa_0101 === undefined','false'],
  ['b.duration !== 30','false'],["b.voice_mode !== 'narrator'",'false'],["b.engine !== 'seedance'",'false'],
  ["(b.aspect !== undefined && b.aspect !== '9:16') ||",''],['b.como_cliente ||',''],['b.characterId ||',''],['b.own_voiceover ||',''],['b.dialogue_or_ask ||',''],['b.series_parent_video_id ||',''],
  ["typeof b.dry_run !== 'boolean'",'false'],["personagem !== 'abertura'",'false'],['linhas.length !== 9','false'],
  ['+local[1] !== i + 1','false'],['+m[1] !== j','false'],['15 * 16.8','15 * 16'],['p.sobra_letras < 0','false'],
  ['voz.segundos - corte','14'],['marcas[3 * i + j]','marcas[j]'],['image_url: fotos[i]','image_url: fotos[0]'],
  ['image_urls: [fotos[0]]','image_urls: [fotos[i]]'],['ONE single continuous shot','three cuts'],["throughout: ' + p.lugar","throughout: ' + f.partes[0].lugar"],
  ['p.acoes[j]','p.acoes[0]'],['end: tempos[j + 1] ?? 15','end: tempos[j + 1] ?? 14'],['duration: 15','duration: 16']
]
const codigo=readFileSync(lib,'utf8')
for(const [de,para] of mutantes){
  const novo=codigo.replace(de,para)
  assert.notEqual(novo,codigo,de)
  const h=createOfflineLoader({source:(p,s)=>p===lib?novo:s,
    mocks:Object.fromEntries(['corteNaFala2612','folhaDePersonagem','trialOmni0212'].map(n=>['./'+n,seco.mundo.load('lib/cinematic/'+n+'.ts')]))})(lib)
  assert.throws(()=>verificar(h),{name:'AssertionError'},de)
}
console.log(mutantes.length+' mutantes detectados')

const barrado = await filmar({}, {script:longo})
parou(barrado)
assert.deepEqual(barrado.json.retirar_letras,[1,0])
assert.ok(!barrado.mundo.registro.some(x=>['voz','ia','moderacao','rede'].includes(x.tipo)))
const moderado = await filmar({}, {modera:t=>t.includes('workbench')?{sexual:1}:{}})
parou(moderado)
const devagar = await filmar({}, {segundosDaVoz:32})
parou(devagar)
assert.ok(devagar.json.retirar_letras.every(n=>n>0))
assert.equal(devagar.mundo.registro.filter(x=>x.tipo==='voz').length,1)
const abertura = {tomada_longa_0101:{personagem:'abertura'}}
const ficha = await filmar()
const foto = await filmar({...abertura,dry_run:false})
for (const r of [ficha,foto]) {
  assert.equal(r.status,200,JSON.stringify(r.json).slice(0,240))
  const resp=r.claim.find(e=>e.metadata?.response)?.metadata.response
  assert.deepEqual(plain(resp.clip_seconds),[15,15])
  assert.deepEqual(plain(resp.clip_word_starts),[0,36])
  assert.equal(resp.voiceover_script,plano.narracao)
  assert.equal(resp.tomada_longa_0101.corte,13.5)
  assert.equal(resp.tomada_longa_0101.estimado,false)
  assert.equal(r.mundo.registro.filter(x=>x.tipo==='voz').length,1)
  assert.equal(motores(r).length,2)
  assert.equal(r.credito.length,1)
  assert.equal(-r.credito[0],r.json.credits_charged)
  const ref=resp.quality_snapshot.characterReferences[0].url
  const pedidos=resp.scene_fal_inputs
  const destino=r.mundo.load('lib/cinematic/longoNaoCai3112.ts').destino3112
  for(const [i,p] of pedidos.entries()){
    const enviado=motores(r)[i]
    assert.deepEqual(plain(typeof enviado.corpo==='string'?JSON.parse(enviado.corpo):enviado.corpo),plain(p))
    const local=plano.partes[i].lugar
    if (r===ficha){
      assert.deepEqual(plain(p.image_urls),[ref])
      assert.ok(enviado.url.includes('reference-to-video') && !p.image_url)
      assert.equal(p.prompt.split(local).length,2)
    } else {
      assert.ok(enviado.url.includes('image-to-video') && !p.image_urls && p.image_url)
      assert.notEqual(pedidos[0].image_url,pedidos[1].image_url)
      assert.ok(resp.quality_snapshot.approvedStills.some(x=>x.url===p.image_url&&x.prompt.includes(local)))
      assert.ok(r.pedidos.some(e=>JSON.stringify(e.corpo).includes(local)&&JSON.stringify(e.corpo).includes(ref)))
      assert.ok(!p.prompt.includes(local))
    }
    assert.deepEqual(plain(resp.tomada_longa_0101.tomadas[i].inicios),[0,4.5,9])
    assert.ok(p.prompt.includes('4.5-9 s: still the same shot,'))
    const model=resp.fal_models[i], requestId=resp.fal_request_ids[i]
    const claim={response:{...resp,terminal_failed_jobs:[{model,requestId}]},falModels:resp.fal_models,
      falRequestIds:resp.fal_request_ids,status:'settled',authorizedCompletedUrls:[null,null]}
    assert.deepEqual(plain(destino(claim,i,'omni_2').input),plain(p))
    const v=destino(claim,i,'vidu')
    assert.equal(v.input.prompt,p.prompt.replace('first reference image','[@reference_image_1]'))
    assert.equal(v.input.image_url??v.input.reference_image_urls[0],p.image_url??ref)
    const k=destino(claim,i,'kling')
    assert.equal(k.input.multi_prompt.length,3)
    assert.equal(k.input.multi_prompt.reduce((s,x)=>s+x.duration,0),15)
    assert.equal(destino(claim,1-i,'omni_2'),null)
  }
}
const replay = await filmar({}, {tabelas:{...ficha.tabelas}})
assert.equal(replay.status,200,JSON.stringify(replay.json).slice(0,140))
assert.deepEqual(replay.json.fal_request_ids,ficha.json.fal_request_ids)
assert.equal(motores(replay).length+replay.credito.length,0)
assert.ok(!replay.mundo.registro.some(x=>x.tipo==='voz'))
const recusada = await filmar(abertura,{modera:t=>t.includes('fal.media/img2')?{sexual:1}:{}})
assert.equal(recusada.status,422)
assert.equal(motores(recusada).length,0)
assert.equal(recusada.saldo,perfil.video_credits)
const compose=ficha.mundo.load('lib/compose.ts')
function montar(C){
  const palavras=plano.narracao.split(' ').map((word,i)=>({word,start:i*.375,end:(i+1)*.375-.03}))
  const s=C.buildCreatomateSource({clipUrls:['https://cdn.example/1.mp4','https://cdn.example/2.mp4'],clipSeconds:[15,15],
    whisperWords:palavras,voiceoverUrl:'https://cdn.example/v.mp3',voiceoverScript:plano.narracao,sceneCaptions:['a','b'],
    duration:30,aspect:'9:16',quality:'cinematic_ai',realAudioDuration:27,omniMultiBloco:true,fimDaCasa2612:true,corte0101:13.5})
  assert.equal(s.duration,30)
  const trilha=n=>plain(s.elements.filter(e=>e.track===n))
  assert.deepEqual(trilha(2).map(x=>[x.time,x.duration]),[[0,15],[15,15]])
  assert.deepEqual(trilha(4).map(x=>[x.time,x.duration,x.trim_start??0]),[[0,13.5,0],[15,13.5,13.5]])
  const textos=s.elements.filter(e=>e.type==='text')
  assert.ok(textos.some(x=>x.time>=15))
  assert.ok(textos.every(x=>x.time>=15 || x.time+x.duration<=15.001))
}
montar(compose)
console.log('OK rota, crédito, reserva e montagem')

const base='ac0bafd20e1481ac03b7c9fcad5b3ced626c0fb0'
const velhos=new Map([rota,'lib/compose.ts','lib/vozDoFilmeLongo2612.ts','lib/cinematic/falaLonga30_2412.ts'].map(p=>[p,
  execFileSync('git',['show',base+':'+p],{encoding:'utf8',maxBuffer:8e6})]))
// Na base, as leituras da casa ainda usavam os mesmos modelos do público.
const politicaDaBase = source => (p,s) => {
  const texto=semEstilo0101(p,fichaNaCasa(p,source?.(p,s)??s))
  return p==='lib/leiturasDeJaneiro2612.ts' ? texto.replace(/^(  \w+: )'casa',/gm,"$1'off',") : texto
}
const instante=Date.now()
class Relogio extends Date {constructor(...args){super(...(args.length?args:[instante]))}static now(){return instante}}
async function recibo(email,extra,source){
  const executar=vm.runInNewContext, data=Date, uuid=crypto.randomUUID
  let seq=0
  globalThis.Date=Relogio
  crypto.randomUUID=()=>'00000000-0000-4000-8000-'+String(++seq).padStart(12,'0')
  syncBuiltinESMExports()
  const fixos={Date:Relogio,performance:{now:()=>0},Math:Object.assign(Object.create(Math),{random:()=>0.5})}
  vm.runInNewContext=(code,ctx,opts)=>executar(code,{...ctx,...fixos},opts)
  try {
    const titulos=['HOOK','MICRO REWARD 1','MICRO REWARD 2','ESCALATION','RHYTHM','PAYOFF']
    const antigo=plano.partes.flatMap(p=>p.acoes.map((acao,i)=>'[Pexels: '+acao+' '+p.lugar+'] '+p.falas[i]+' Just then.'))
      .map((p,i)=>titulos[i]+': '+p).join('\n\n')
    const r=await filmar(extra,{source:politicaDaBase(source),email,script:antigo,idea:'A robot learns to dance',iaAntes:t=>{
      if (/return its CAST/.test(t)) return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
      if (/props master of a short film/.test(t)) return '{"object":null}'
      if (/continuity supervisor/.test(t)) return '{"scenes":[]}'
      if (/You are the casting director/.test(t)) return '{"characters":[]}'
      if (/inspect ONE still|You check ONE still/.test(t)) return JSON.stringify({seen:'robot',medium:'photo',people_visible:0,subject_kind_ok:true,ground_side:'bottom',head_from_body:'above',turn_needed:0,verdict:'PASS',issues:[],reason:'',score:95})
    }})
    assert.equal(r.status,200,JSON.stringify(r.json).slice(0,220))
    assert.ok(!r.json.tomada_longa_0101)
    assert.equal(r.json.credits_charged,ficha.json.credits_charged)
    return JSON.stringify([r.pedidos,r.mundo.registro.filter(x=>x.tipo==='ia'||x.tipo==='voz'),r.json,r.claim,r.credito,r.saldo,r.tabelas.events])
  } finally {vm.runInNewContext=executar; globalThis.Date=data; crypto.randomUUID=uuid; syncBuiltinESMExports()}
}
for(const [email,extra] of [[casa,{tomada_longa_0101:undefined}],['cliente@example.org',abertura]]){
  const x=await recibo(email,extra,(p,s)=>velhos.get(p)??s),y=await recibo(email,extra)
  if(x!==y){
    let i=0
    while(x[i]===y[i])i++
    assert.fail('Diferença no byte '+i+'\n'+[x,y].map(t=>t.slice(i-75,i+110)).join('\n'))
  }
}
console.log('OK recibos da base',base.slice(0,9))
