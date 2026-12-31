// node scripts/test-quem-fala-filme-3112.mjs — rotas reais, transportes locais.
import './test-support/plain-node-3012.mjs'
import { fonteGit } from './test-support/dupla-abre-3012.mjs'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { mundoDaRota, pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const tema='A baker and a stray fox talk about the last warm bread roll in a tiny bakery at night.'
const load=createOfflineLoader({})
const linhas=['You said this roll was safe inside the locked oven!', 'It was, until you gave me the only key.', 'Then why did you leave the whole crust behind?', 'That was the spare key.']
function resposta(solo=false){
return JSON.stringify({place:'in the bakery',life:'rain taps the window',insert:null,insert_line:2,corner:null,stays:['a bread roll'],A:{quem_fala:'original'},B:{quem_fala:'original'},...Object.fromEntries(linhas.map((text,i)=>['shot'+(i+1),{who:solo||i%2?'B':'A',text,action:['raises one paw','wags its tail','Fox baker smiles','raises one paw'][i],reaction:['point','shrug','recoil','freeze'][i]}]))})
}

let leituras=0, autores=0
const tabelas={}
function ler(c) {
  if (c.response_format?.json_schema?.name!=='conversa_lida') return
  leituras++
  return JSON.stringify({speakers:[{name:'baker',kind:'adult_human'},{name:'fox',kind:'animal_or_thing'}],silent:[],romance:false,famous:false,wants_two:true})
}
const email=load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]

async function roteiro(solo=false,source,topic=tema,pedidos=[]) {
const m=mundoDaRota({source,usuario:{id:'11111111-1111-4111-8111-111111111111',email},tabelas,rpc:{},rede:async()=>null,ia:async c=>(pedidos.push(c),ler(c))??(autores++,resposta(solo))})
const r=await m.load('@/app/api/generate-script/route.ts').POST(new m.NextRequest('https://example.invalid/api/generate-script',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({topic,look:'animated3d',language:'en',engine:'seedance',targetSeconds:15,voice_mode:'characters',dialogue_or_ask:true,conversa_lida_3112:true,como_cliente:true})}))
return await r.json()
}
async function filme(script,dry_run,source,idea=tema){
return pedirFilme({email,script,source,idea,tabelas:{events:structuredClone(tabelas.events)},corpo:{...(dry_run?{dry_run}:{}),conversa_lida_3112:true,como_cliente:true,look:'animated3d',script_mode:'verbatim'},iaAntes:(t,c)=>{
if (c.response_format?.json_schema?.name==="conversa_lida") return ler(c)
if (/You describe one character reference image/.test(t)) return JSON.stringify({medium:'cartoon_3d',characters:1,traits:[]})
if (/You are the casting director/.test(t)) return JSON.stringify({characters:[{name:'Baker',description:'a 45-year-old baker with a white apron'},{name:'Fox',description:'a stray adult fox'}]})
if (/these 9 fields/.test(t)) return JSON.stringify({scenes:load('@/lib/scriptParser').parseUserScript(script).segments.map(({voiceover,pexelsQuery},i)=>({description:pexelsQuery,searchKeywords:['bread','oven'],stockSearchQuery:pexelsQuery,negativeVisualPrompt:'text',scenePurpose:['HOOK','ESCALATION','DISCOVERY','FINAL_LINE'][i],visualIntent:'warm animated look',visualCategory:'food',voiceover,caption:linhas[i]}))})
}})
}
const {script,speakers}=await roteiro()
assert.deepEqual([leituras,autores,speakers],[1,1,2])
assert.ok(tabelas.events.some(ev=>ev.metadata?.leitura?.wants_two),JSON.stringify(tabelas.events.map(e=>e.name)))
assert.equal((await roteiro(true)).dialogueUnavailable,'single')
leituras=0
const dry=await filme(script,true)
assert.equal(dry.status,200,JSON.stringify([leituras,dry.json,script]))
assert.equal(dry.json.charged,false)
assert.equal(dry.credito.length,0)
assert.equal(dry.envios.length,0)
const ensaio=dry.json.fala_2511
assert.equal(ensaio.veredito,'PASS')
assert.deepEqual(ensaio.falantes,['Baker','Fox'])
assert.deepEqual(ensaio.fichas.map(f=>f.tipo),['humano','animal'])
assert.equal(new Set(ensaio.vozes).size,2)
assert.equal(ensaio.falas.length,4)
const envio=await filme(script,false)
assert.equal(envio.status,200)
assert.equal(envio.fala,'falado')
assert.deepEqual(envio.credito,[-10])
const motores=envio.pedidos.filter(p=>/gemini-omni/.test(p.url)&&p.corpo?.prompt)
assert.equal(motores.length,1)
const {prompt,image_urls}=motores[0].corpo
assert.equal(new Set(image_urls).size,2)
for(const t of [ensaio.planos.join('\n'),prompt]){
  assert.match(t,/Baker, a 45-year-old baker with a white apron/)
  assert.match(t,/Fox, a stray adult fox/)
  assert.doesNotMatch(t,/Fox baker|baker fox|Baker raises one paw/i)
  assert.match(t,/Fox wags its tail/)
  assert.match(t,/Fox raises one paw/)
  assert.match(t,/rain taps the window/)
  for(const line of linhas) assert.ok(t.includes(line),line)
}
assert.match(prompt,/Baker speaks in a .*adult cartoon voice.*Fox speaks in a .*adult cartoon voice/)
assert.match(prompt,/first reference image shows Baker.*second reference image shows Fox/)
console.log('PASS padeiro, raposa, duas vozes, duas referências, dry_run sem débito, envio com um débito simulado')

assert.equal(leituras,0)
const editado=await filme(script.replace('locked oven','warm oven'),true)
assert.equal(leituras,1)
assert.equal(editado.status,200,JSON.stringify(editado.json))
const negado=await filme(script.replace('locked oven','schoolkid’s oven'),false)
assert.equal(leituras,2)
assert.equal(negado.status,422)
assert.equal(negado.credito.length,0)

const site=fonteGit('ecd110c0a')
if(site){
  const off=(p,s)=>p.endsWith('/modoLeitor3012.ts')?s.replace("= 'internal'\nexport function usarConversa3112","= 'off'\nexport function usarConversa3112"):s
  const antes=[],depois=[]
  const temaBase='A fox and a cat argue over bread.'
  const a=await roteiro(false,site.fonte,temaBase,antes)
  const b=await roteiro(false,off,temaBase,depois)
  assert.ok(a.script)
  assert.equal(JSON.stringify(b),JSON.stringify(a))
  assert.equal(JSON.stringify(depois),JSON.stringify(antes))
  const ideia=tema.replace('tiny ','')
  const comparar=async source=>{
    const f=await filme(script.replace('locked oven','warm oven'),true,source,ideia)
    assert.equal(f.status,200,JSON.stringify(f.json).slice(0,250))
    return JSON.stringify(f.json.fala_2511)
  }
  const contador=leituras
  assert.equal(await comparar(off),await comparar(site.fonte))
  assert.equal(leituras,contador)
  console.log('PASS off ecd110c0a nas duas rotas')
}
