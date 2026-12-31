import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { noFormatoPedido, comGestosPedidos } from './test-support/dupla-formato-3012.mjs'

const load = createOfflineLoader({ evaluationTimeoutMs:90000 })
const casa = load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
const escritor = load('@/lib/cinematic/escritorDeDialogo2511')
const casos = [
  ["children's animation style",'citacao'],
  ['minor detail','expressao'],
  ['baby lion','filhote'],
  ['tiny cafe','tamanho'],
  ['2 day old sandwich','coisa'],
  ['young at heart','expressao']
]
const linhas = [
  'Why did you leave the last sandwich behind the counter?',
  'I thought you said that we should save it for later.',
  'That was yesterday and the cafe is closing right now.',
  'Better bring two plates then.'
]
const ideia = 'A lion and an owl argue about a sandwich.'
const papeis = ['lion','owl'], nomes = ['Lion','Owl']
const speakers = papeis.map((role,i)=>({role,name:'',age:34,gender:'unknown',look:i?'brown feathers and round glasses':'golden fur and a blue scarf',quem_fala:'original'}))
let falas = linhas
const shots = linhas.map((line,i)=>({cue:'looks away with a grin',words:line.split(' ').length,lines:[{speaker:papeis[i%2],line}]}))
const resultado = await escritor.escreverDialogo2511({ideia,segundos:15,umPersonagem:true,dupla:true,regua:'cliente',
  chamar:async c=>JSON.stringify(comGestosPedidos(c,noFormatoPedido(c,{speakers,shots})))})
assert.ok(resultado.script,resultado.relato.motivo)
let chamadas=0
const iaAntes=(texto,c)=>{
  if(c.response_format?.json_schema?.name==='quem_fala'){
    chamadas++
    const {trechos}=JSON.parse(c.messages[1].content)
    return JSON.stringify({falantes:nomes.map(nome=>({nome,tipo:'bicho',idade:'nao_dito',trecho:''})),
      sinais:trechos.map(trecho=>({trecho,classe:casos.find(([s])=>s===trecho)?.[1]}))})
  }
  if (/You describe one character reference image/.test(texto)) return JSON.stringify({medium:'cartoon_3d',characters:1,traits:[]})
  if (/You are the casting director/.test(texto)) return JSON.stringify({characters:speakers.map((p,i)=>({name:nomes[i],description:p.look}))})
  if (/these 9 fields/.test(texto)) return JSON.stringify({scenes:shots.map(({cue},i)=>({
    description:cue,searchKeywords:['sandwich','counter'],stockSearchQuery:cue,negativeVisualPrompt:'text',
    scenePurpose:['HOOK','ESCALATION','DISCOVERY','FINAL_LINE'][i],visualIntent:'warm animated look',
    visualCategory:'nature',voiceover:nomes[i%2]+': '+falas[i],caption:falas[i]
  }))})
}
let teste
for(const [termo] of casos){
  chamadas=0
  const idea=termo==='baby lion'?ideia.replace('lion',termo):ideia+' Theme: '+termo+'.'
  falas = [...linhas]
  if(termo==='minor detail') falas[0]='You forgot one minor detail about the sandwich behind the counter.'
  const script = resultado.script.replace(linhas[0],falas[0])
  assert.ok(script.includes(falas[0]))
  let status,json,inicio=0
  if(!teste){
    teste=await pedirFilme({email:casa,perfil:{video_credits:100},script,idea,iaAntes,corpo:{look:'animated3d',quem_fala_3112:true}})
    ;({status,json}=teste)
  }else{
    const {mundo,tabelas,body}=teste
    for(const t of ['events','videos','credit_debits']) tabelas[t].length=0
    teste.credito.length=0
    inicio=mundo.registro.length
    const req=new mundo.NextRequest('https://www.usekineo.com/api/generate-video-cinematic',{method:'POST',
      headers:{'content-type':'application/json','x-vercel-ip-country':'US'},
      body:JSON.stringify({...body,generationId:randomUUID(),prompt:script,original_idea:idea,dialogue_idea:idea})})
    const res=await mundo.load('@/app/api/generate-video-cinematic/route.ts').POST(req)
    status=res.status
    json=await res.json()
  }
  const motores=teste.mundo.registro.slice(inicio).filter(e=>e.tipo==='rede' && e.metodo==='POST' && /gemini-omni/.test(e.url) && e.corpo?.prompt)
  console.log(termo,status,chamadas,teste.credito,motores.length,json.reason,json.dialogueUnavailable)
  assert.equal(status,200,JSON.stringify(json).slice(0,300))
  assert.deepEqual(teste.credito,[-10])
  assert.equal(motores.length,1)
  assert.ok(motores[0].corpo.prompt.includes(falas[0]))
  assert.equal(chamadas,1)
}
