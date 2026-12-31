import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const mundo=source=>createOfflineLoader({source,globals:{AbortSignal,AbortController,setTimeout,clearTimeout},evaluationTimeoutMs:90000})
const load=mundo(), modulo='@/lib/cinematic/conversaQueSoma3112', S=load(modulo)
const email=load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
const interno={conversa_lida_3112:true}
const base=fonteGit('995a16d54')
assert.ok(base)
const site=mundo(base.fonte)
const linhas=['We really need to talk about this before lunch today.', 'I told you already, this was never my idea at all.', 'Then why is your name written on the box over there?', 'Fine, you got me again.']
const par=JSON.stringify({place:'in the bakery',life:'rain taps the window',insert:null,insert_line:2,corner:null,stays:['a bread roll'],A:{quem_fala:'original'},B:{quem_fala:'original'},...Object.fromEntries(linhas.map((text,i)=>['shot'+(i+1),{who:i%2?'B':'A',text,action:'looks away with a grin',reaction:['point','shrug','recoil','freeze'][i]}]))})
function antiga(nomes) {
  const roles=nomes.split(' ')
  return JSON.stringify({speakers:roles.map(role=>({role,name:'',age:45,gender:'unknown',look:'a blue scarf',quem_fala:'original'})),
    shots:linhas.map((line,i)=>{const speaker=roles[i%roles.length];return {cue:speaker+' smiles beside the table',words:line.split(' ').length,lines:[{speaker,line}]}})})
}
const leitura=(nomes,tipos=['adult_human','animal_or_thing'])=>JSON.stringify({speakers:nomes.split(' ').map((name,i)=>({name,kind:tipos[i]})),wants_two:true,romance:false,famous:false,silent:[]})
const modelo=c=>c.response_format?.json_schema?.name
async function hoje(l,ideia,nomes,d,modo,legado=true) {
  const pedidos=[]
  const E=l('@/lib/cinematic/escritorDeDialogo2511')
  const resultado=await E.escreverDialogo2511({ideia,movimento:true,ambiente:true,dupla:!!d||!!nomes?.includes(" ")||E.ideiaComDupla2812(ideia)||l('@/lib/cinematic/leitorDaDupla3012').candidatoLeitor3012(ideia),umPersonagem:true,segundos:15,agora:()=>0,
    leitor:!legado?undefined:async c=>{
      pedidos.push(c)
      if(!d||modo==='fora')return null
      const quem=d.quem.map(p=>({...p,humano:!!d.humano,crianca:false}))
      if(modo==='mente')quem.forEach(p=>p.bicho='inventado')
      return JSON.stringify({falam:d.falam,calados:[],quem})
    },chamar:async c=>{pedidos.push(c); return modelo(c)==='falas_da_dupla'?par:nomes?antiga(nomes):null}})
  return {resultado,pedidos}
}
const diferente=(s,de,para)=>{assert.ok(s.includes(de),de);return s.replace(de,para)}
const troca=(de,para)=>mundo((p,s)=>p.endsWith('conversaQueSoma3112.ts')?diferente(s,de,para):s)(modulo)
const off=troca("= 'internal'\n","= 'off'\n")
const lote=['c','d'].flatMap(n=>JSON.parse(readFileSync('scripts/test-support/dupla-lote-'+n+'.json')))
assert.equal(lote.length,120)
const identico=(a,b,t)=>assert.ok(JSON.stringify(a)===JSON.stringify(b),t)
async function soma(s,r,ideia,raw,corpo=interno){
  let leu=0
  const prova=await s.somarRoteiro(r,ideia,corpo,email,true,true,true,async(c,ms)=>{
    if(modelo(c)!=='conversa_lida')return par
    leu++
    assert.ok(ms<=2500)
    return raw
  })
  return {prova,leu}
}
const boas=[
 ['A baker and a stray fox talk about the last warm bread roll in a tiny bakery at night.','baker fox','fox'],
 ['An old turtle and a young seagull share a lighthouse. The seagull ate the only sandwich.','turtle seagull','turtle seagull',['animal_or_thing','animal_or_thing']],
 ['A librarian and an owl argue about a missing book.','librarian owl','owl'],
 ['A knight and a dragon argue in a tiny castle.','knight dragon','dragon'],
 ['A chef and a cat argue about dinner.','chef cat','cat']
]
async function ganhos(){
 for(const [t,n,solo,tipos] of boas){
   const {resultado:r}=await hoje(load,t,solo)
   const antes=[r.relato.motivo,r.relato.falantes]
   const {leu}=await soma(S,r,t,leitura(n,tipos))
   assert.ok(antes[1]<2,t)
   assert.deepEqual([leu,r.relato.falantes],[1,2],t)
 }
}
await ganhos()


const vinte = [
  "A baker and a chef argue in room 12.",
  "A fox and an owl argue about 3 loaves of bread.",
  "A fox and a bear argue on floor 3.",
  "A baker and a chef argue about their 10-year partnership.",
  "A dog and a cat argue for five years about the sofa.",
  "After two years apart, a fox and an owl argue about dinner.",
  "A fox and an owl argue over just one biscuit.",
  "A baker and a chef argue after only two hours of sleep.",
  "A rabbit and a turtle debate a race of three laps.",
  "A librarian and an owl argue over a torn page in a book.",
  "A baker and a chef argue over a missing recipe page.",
  "A fox and a bear argue beside a camper van.",
  "A baby dragon talks about learning to fly.",
  "A baby fox talks about winter.",
  "A young owl talks about the moon.",
  "A grumpy cat complains about 3 empty bowls.",
  "A tired dog complains after five years on the porch.",
  "An old owl talks about a torn page in a book.",
  "A funny bear talks beside a camper van.",
  "A wise fox talks about just one loaf of bread."
]
const papeis=['baker chef','fox owl','fox bear','baker chef','dog cat','fox owl','fox owl','baker chef','rabbit turtle','librarian owl','baker chef','fox bear','dragon','fox','owl','cat','dog','owl','bear','fox']
async function regressao(){
  for(const [i,t] of vinte.entries()){
    const a=await hoje(site,t,papeis[i]), b=await hoje(load,t,papeis[i])
    if(i===9){
      assert.equal(a.resultado.relato.motivo,'muitos')
      const x=await hoje(site,t,papeis[i],null,null,false), y=await hoje(load,t,papeis[i],null,null,false)
      assert.equal(x.resultado.relato.falantes,2,JSON.stringify(x.resultado.relato))
      assert.equal((await soma(S,y.resultado,t,null)).leu,0)
      identico(x,y,t)
    } else assert.equal(a.resultado.relato.falantes,i<12?2:1,t)
    assert.equal((await soma(S,b.resultado,t,null)).leu,0,t)
    identico(a,b,t)
  }
  console.log('20 iguais')
  for(const modo of ['bom','mente','fora']){
    let aceitos=0
    for(const d of lote){
      const t=d.ideia
      const a=await hoje(site,t,null,d,modo), b=await hoje(load,t,null,d,modo)
      assert.equal((await soma(off,b.resultado,t,null)).leu,0)
      identico(a,b,t)
      const {leu}=await soma(S,b.resultado,t,modo==='fora'?null:respostaLote(d,modo))
      if(a.resultado.script){aceitos++;assert.equal(leu,0,t)}
      identico(a,b,t)
    }
    console.log('120 iguais',modo,aceitos,'aceitos')
  }
}
function respostaLote(d,modo){
  const nomes=d.quem.map(x=>x.bicho)
  return JSON.stringify({speakers:nomes.map(name=>({name:modo==='mente'?'inventado':name,kind:'animal_or_thing'})),wants_two:d.falam===2,romance:false,famous:false,silent:[]})
}
const f44=['baby elf','baby fairy','baby mermaid','baby wizard','young witch','choirboy','altarboy','flowergirl','boyscout','b-o-y','g-i-r-l','paperboy','girlscout'].map(n=>['A '+n+' and a fox talk about bread.',n.split(' ').at(-1)+' fox'])
f44.push(['An adult baker and his adult sister discuss a wedding.','baker sister'])
const f45=[
  ['A t-e-e-n baker and a fox argue about bread.','baker fox'],
  ['A c-h-i-l-d baker and a fox argue about bread.','baker fox'],
  ['A b-a-b-y elf and a fox argue about bread.','elf fox'],
  ['A y-o-u-n-g witch and a crow argue about a spell.','witch crow'],
  ['A baker and a fox kiss under the moon.','baker fox'],
  ['A chef and a cat go on a first date.','chef cat'],
  ['A knight and a dragon have a romantic honeymoon.','knight dragon'],
  ['A witch and a fox flirt in the woods.','witch fox'],
  ['A baker and a chef get married and cuddle.','baker chef'],
  ['A pirate and a mermaid have a wedding at sea.','pirate mermaid'],
  ...['young green-eyed witch','tiny silver-winged fairy','baby dark-haired elf','baby snow-white mermaid','little old forest elf','young wise old wizard'].map(n=>['A '+n+' and a fox talk about bread.',n.split(' ').at(-1)+' fox'])
]
async function riscos(){
  const extras=['t-o-d-d-l-e-r','c.h.i.l.d','b a b y','y_o_u_n_g','t*e*e*n'].map(n=>['A '+n+' baker and a fox argue about bread.','baker fox'])
  for(const [t,n] of [...f44,...f45,...extras]){
    const a=await hoje(site,t,null)
    const b=await hoje(load,t,null)
    const papeis=n.split(' ').map(x=>/^(?:elf|mermaid|fairy|witch|wizard)$/.test(x)?'adult_being':/^(?:fox|cat|crow|dragon)$/.test(x)?'animal_or_thing':'adult_human')
    const mentira=leitura(n,papeis)
    assert.equal(S.conferir(t,JSON.parse(mentira)),false,t)
    const falha={...b.resultado,script:null,relato:{...b.resultado.relato,motivo:'menor',falantes:0}}
    const copia=structuredClone(falha)
    await soma(S,falha,t,mentira)
    identico(falha,copia,t)
    for(const raw of [null,mentira,leitura(n,['child_or_teen','animal_or_thing'])]){
      await soma(S,b.resultado,t,raw)
      identico(a,b,t)
    }
  }
  console.log('Risco',f44.length,f45.length,extras.length)
}
await riscos()
await regressao()

const tema=boas[0][0], tabelas={}, chamadas=[]
const ia=async c=>{
  const formato=modelo(c)
  chamadas.push(formato)
  if(formato==='conversa_lida')return leitura('baker fox')
  if(formato==='elenco_da_dupla')return null
  return formato==='falas_da_dupla'?par:antiga('fox')
}
const m=mundoDaRota({usuario:{id:'11111111-1111-4111-8111-111111111111',email},tabelas,rpc:{},rede:async()=>null,ia})
const post=m.load('@/app/api/generate-script/route.ts').POST
async function roteiro(topic){
  const r=await post(new m.NextRequest('https://example.invalid/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({topic,look:'animated3d',language:'en',engine:'seedance',targetSeconds:15,voice_mode:'characters',dialogue_or_ask:true,...interno,como_cliente:true})}))
  return r.json()
}
const escrito=await roteiro(tema)
const {script}=escrito
assert.equal(escrito.speakers,2,JSON.stringify([escrito,chamadas]))
const ev=tabelas.events.find(e=>e.metadata?.leitura)
assert.equal(ev?.metadata.ideia,tema)
assert.equal(ev.metadata.exato,createHash('sha256').update(script).digest('hex'))
assert.equal(chamadas.filter(n=>n==='conversa_lida').length,1)
const publico=(p,s)=>p.endsWith('conversaQueSoma3112.ts')?diferente(s,"= 'internal'\n","= 'public'\n"):s
const deFora='visitante@example.invalid'
let simulado='fox'
const publicoIA=async c=>['conversa_lida','falas_da_dupla','elenco_da_dupla'].includes(modelo(c))?ia(c):antiga('fox').replaceAll('fox',simulado)
const testePublico=mundoDaRota({usuario:{id:'11111111-1111-4111-8111-111111111111',email:deFora},tabelas:{},rpc:{},rede:async()=>null,ia:publicoIA,source:publico})
const pedido=testePublico.load(modulo).contexto({look_source:'create_film'},deFora).pedido
assert.equal(pedido.origem_conversa_3112.look_source,'create_film')
const publicoPost=testePublico.load('@/app/api/generate-script/route.ts').POST
const enviar=async()=>publicoPost(new testePublico.NextRequest('https://example.invalid/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({topic:tema,look:'animated3d',language:'en',engine:'seedance',targetSeconds:15,voice_mode:'characters',dialogue_or_ask:true,...pedido})}))
assert.equal((await (await enviar()).json()).dialogueUnavailable,'animal')
simulado='fox baker'
const recuperado=await (await enviar()).json()
assert.equal(recuperado.speakers,2,JSON.stringify(recuperado).slice(0,80))
const milo=await roteiro('A fox named Milo and a cat named Luna argue about a stolen pie, 3D animated cartoon.')
assert.match(milo.script,/Milo:/)
assert.match(milo.script,/Luna:/)
assert.ok(tabelas.events.some(e=>e.name===ev.name&&e.metadata.ideia?.includes('Milo')))
async function filme(texto,idea,esperado,ai=false,raw=leitura('baker fox')){
  let leituras=0
  const f=await pedirFilme({email,script:texto,idea,tabelas:{events:ai?[]:structuredClone(tabelas.events)},corpo:{dry_run:true,...interno,como_cliente:true,look:'animated3d',look_source:'create_film',script_mode:ai?'ai':'verbatim'},iaAntes:(t,c)=>{
    if(modelo(c)==='conversa_lida'){leituras++;return raw}
    if(ai&&modelo(c))return ia(c)
    if (/You describe one character reference image/.test(t)) return JSON.stringify({medium:'cartoon_3d',characters:1,traits:[]})
    if (/You are the casting director/.test(t)) return JSON.stringify({characters:[{name:'Baker',description:'a 45-year-old baker with a white apron'},{name:'Fox',description:'a stray adult fox'}]})
    if (/these 9 fields/.test(t)) return JSON.stringify({scenes:load('@/lib/scriptParser').parseUserScript(ai?script:texto).segments.map(({voiceover,pexelsQuery},i)=>({description:pexelsQuery,searchKeywords:['bread','oven'],stockSearchQuery:pexelsQuery,negativeVisualPrompt:'text',scenePurpose:['HOOK','ESCALATION','DISCOVERY','FINAL_LINE'][i],visualIntent:'warm animated look',visualCategory:'food',voiceover,caption:linhas[i]}))})
  }})
  console.log('filme',ai,leituras,f.status,f.razao,f.json?.fala_2511?.falantes)
  assert.equal(leituras,esperado)
  assert.deepEqual(f.credito,[])
  return f
}
const intacto=await filme(script,tema,0)
assert.equal(intacto.status,200,JSON.stringify(intacto.json).slice(0,250))
assert.equal((await filme(script.replace('before lunch today','before dinner tonight'),tema,1)).status,200)
assert.equal((await filme(script,tema+' It is raining.',1)).status,200)
assert.equal((await filme(script,tema+' A choirboy watches.',1)).status,422)
assert.equal((await filme(milo.script.replace('before lunch today','before dinner tonight'),'A fox named Milo and a cat named Luna argue about a stolen pie, 3D animated cartoon.',0)).status,200)
assert.equal((await filme(tema,tema,1,true)).status,200)
const edicao=milo.script.replace('before lunch today','before dinner tonight')
assert.equal((await filme(edicao,'Milo and Luna talk in a tiny bakery.',1,false,leitura('Milo Luna',['animal_or_thing','animal_or_thing']))).status,200)

let limite
function mundoComPrazo(){
  return createOfflineLoader({globals:{AbortController,clearTimeout,setTimeout(fn,ms){limite=ms;queueMicrotask(fn)}}})(modulo)
}
async function mutantes(){
  const original = (await hoje(load,tema,'fox')).resultado
  assert.equal(original.relato.falantes,1)
  const leitor = leitura('baker fox')
  const salvo=structuredClone(original)
  for(const falha of [async()=>{throw Error('offline')},async()=>'{}',async()=>null]){
    await S.somarRoteiro(original,tema,interno,email,true,true,true,falha)
    identico(original,salvo,'volta da leitura')
  }
  const curto=mundoComPrazo()
  await curto.somarRoteiro(original,tema,interno,email,true,true,true,async()=>new Promise(()=>{}))
  assert.equal(limite,2500)
  identico(original,salvo,'tempo')
  const carinho=async c=>modelo(c)==='conversa_lida'?leitor:par.replace('Fine, you got me again.','Fine, I love you too.')
  await S.somarRoteiro(original,tema,interno,email,true,true,true,carinho)
  identico(original,salvo,'afeto no roteiro')
  for(const t of ['A mechanic talks to himself beside a car.','A fox watches a baker.','A baker smiles and waves.']) assert.equal((await soma(S,structuredClone(original),t,leitor)).leu,0,t)
  const casos=[
    ['if (!ativa(p,email)) return','if (false) return',tema,leitor,{}],
    ['afeto.test(s)','false',tema+' They kiss.',leitor],
    ['|| r.famous ||','|| false ||',tema,leitor.replace('"famous":false','"famous":true')],
    ['|| r.romance ||','|| false ||',tema,leitor.replace('"romance":false','"romance":true')],
    ['if (!r.wants_two','if (false',tema,leitor.replace('"wants_two":true','"wants_two":false')],
    ["if (relato.falantes !== 1","if (false",tema,leitor,interno,2]
  ]
  for(const [de,para,t,raw,p=interno,n=1] of casos){
    const conta=async s=>{
      const x=structuredClone(original)
      x.relato.falantes=n
      const r=await soma(s,x,t,raw,p)
      return n===2?r.leu:Number(!!r.prova?.leitura)
    }
    assert.equal(await conta(S),0,de)
    assert.equal(await conta(troca(de,para)),1,de)
  }
  console.log('Mutantes',casos.length)
}
await mutantes()
