// node scripts/test-rede-janeiro-n3-3112.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const regra='lib/modelosDesligados2512.ts', sdk='lib/llmFallback.ts', rede='lib/redeNoFetch2512.ts'
const admin='app/api/admin/rede-janeiro/route.ts', url='https://api.openai.com/v1/chat/completions'
const base=Object.fromEntries([regra,sdk,rede].map(f=>[f,execFileSync('git',['show','6b45f5718:'+f],{encoding:'utf8'})]))
const puro=x=>JSON.parse(JSON.stringify(x))
const volta=()=>new Promise(ok=>setImmediate(ok))
const antigo='gpt-4o-mini', luna='gpt-6-luna'
const corpo={model:antigo,n:3,seed:11,max_tokens:3000,temperature:0.3,stop:['fim'],top_p:1,
  presence_penalty:0,frequency_penalty:0,logprobs:true,top_logprobs:1,logit_bias:{1:2},
  messages:[{role:'user',content:'A clock by the river.'}],response_format:{type:'json_object'}}
const versao=i=>({id:'c'+i,model:luna+'-snapshot',object:'chat.completion',
  choices:[{index:0,message:{role:'assistant',content:'version '+i},finish_reason:'stop'}],
  usage:{prompt_tokens:10,completion_tokens:i+1,total_tokens:11+i,prompt_tokens_details:{cached_tokens:4},completion_tokens_details:{reasoning_tokens:i}}})
const saiu={status:404,code:'model_retired',message:'model has been retired'}
const http=e=>Response.json({error:e},{status:e.status})
const carrega=(fontes={},mocks={})=>createOfflineLoader({
  source:(f,t)=>fontes[f]??t,env:{OPENAI_API_KEY:'simulado'},
  globals:{setTimeout,clearTimeout,AbortController,AbortSignal,Response,Headers,Request},
  mocks:{openai:{__esModule:true,default:{APIError:class extends Error{},APIConnectionError:class extends Error{}}},
    '@/lib/serverEvents':{writeServerEvent:async()=>true},'@/lib/openaiAlert':{looksOpenAiQuotaDead:()=>false},
    '@/lib/falAlert':{looksExhausted:()=>false},'@/lib/posResposta':{waitUntilDaRequisicao:()=>null},
    '@/lib/regua95/coherenceV2':{usdFromUsage:()=>0},...mocks}
})
function cliente(L,via,servidor){
 const f=via==='sdk'?L(sdk).withLlmFallback(servidor,{defaultTimeoutMs:2000}):L(rede).comRede2512(
   (_,op)=>servidor(JSON.parse(op.body),op))
 return (b,o)=>via==='sdk'?f(b,o):f(url,{...o,method:'POST',headers:{'content-length':'999'},body:JSON.stringify(b)})
}
async function vivo(fontes,via){
 const L=carrega(fontes),o={signal:new AbortController().signal,timeout:500,maxRetries:0},p=structuredClone(corpo)
 const original={...versao(0),model:antigo,choices:[0,1,2].map(index=>({...versao(index).choices[0],index}))}
 const resposta=via==='sdk'?original:Response.json(original),feitos=[]
 const f=via==='sdk'?L(sdk).withLlmFallback((b,op)=>{assert.equal(b,p);assert.equal(op,o);feitos.push(JSON.stringify(b));return resposta},{defaultTimeoutMs:500}):
   L(rede).comRede2512((u,op)=>{assert.equal(u,url);assert.equal(op,o);feitos.push(op.body);return resposta})
 if(via==='fetch')o.body=JSON.stringify(p,null,2)
 assert.equal(await (via==='sdk'?f(p,o):f(url,o)),resposta)
 assert.equal(feitos.length,1)
 assert.deepEqual(p,corpo)
 return feitos
}
async function redeReal(fontes,via,perdas=[],n=3){
 const L=carrega(fontes),op={signal:new AbortController().signal,timeout:777,maxRetries:0}
 const voltar=x=>via==='sdk'?x:Response.json(x)
 const erros=Array.from({length:n},(_,i)=>{const e={status:400,message:'e'+i};return via==='sdk'?e:http(e)})
 let anteriores=0
 const recebidos=[],terminos=[],pendentes=[]
 const f=cliente(L,via,(b,o)=>{
   if(b.model===antigo){anteriores++;if(via==='sdk')throw saiu;return http(saiu)}
   const i=recebidos.push({b,o})-1
   if('n'in b)throw Error('n')
   return new Promise((resolve,reject)=>pendentes.push(()=>{
     terminos.push(i)
     if(!perdas.includes(i))resolve(voltar(versao(i)))
     else if(via==='sdk')reject(erros[i])
     else resolve(erros[i])
   }))
 })
 const enviar=async()=>{
   const inicio=recebidos.length
   const r=f({...corpo,n},op).then(v=>({v}),e=>({e}))
   for(let i=0;i<20&&recebidos.length===inicio;i++)await volta()
   assert.equal(recebidos.length-inicio,n,'lado a lado')
   for(const liberar of pendentes.splice(0).reverse())liberar()
   const {v,e}=await r
   if(perdas.length===n){assert.equal(via==='sdk'?e:v,erros[0],'primeiro erro');return}
   assert.equal(e,undefined)
   const obtido=puro(via==='sdk'?v:await v.json())
   const indices=Array.from({length:n},(_,i)=>i+inicio).filter(i=>!perdas.includes(i))
   assert.equal(obtido.model,luna+'-snapshot')
   assert.equal(obtido.id,'c'+indices[0])
   assert.deepEqual(obtido.choices,indices.map((i,index)=>({...versao(i).choices[0],index})))
   const soma=indices.reduce((a,b)=>a+b,0),m=indices.length
   assert.deepEqual(obtido.usage,{prompt_tokens:10*m,completion_tokens:soma+m,total_tokens:11*m+soma,
     prompt_tokens_details:{cached_tokens:4*m},completion_tokens_details:{reasoning_tokens:soma}})
 }
 await enviar()
 if(!perdas.length)await enviar()
 assert.equal(anteriores,1)
 assert.equal(terminos[0],n-1)
 for(const {b,o}of recebidos){
   assert.deepEqual(puro(b),{model:luna,reasoning_effort:'none',max_completion_tokens:3000,messages:corpo.messages,response_format:corpo.response_format})
   assert.equal(o.signal,op.signal)
   if(via==='sdk')assert.equal(o,op)
   else assert.equal(new Headers(o.headers).has('content-length'),false)
 }
}
async function parar(fontes,via,tempo,parcial=false){
 const L=carrega(fontes),ctrl=new AbortController(),sinal=tempo?AbortSignal.timeout(60):ctrl.signal
 L(regra).marcarSaida2512(antigo)
 let abertas=0,canceladas=0
 const f=cliente(L,via,(_,op)=>{
  assert.equal(op.signal,sinal)
  if(via==='sdk')assert.equal(op.timeout,60)
  abertas++
  if(parcial&&abertas===1)return via==='sdk'?versao(0):Response.json(versao(0))
  return new Promise((_,falhou)=>op.signal.addEventListener('abort',()=>{canceladas++;falhou(op.signal.reason)},{once:true}))
 })
 const p=f(corpo,{signal:sinal,timeout:60})
 p.catch(()=>{})
 const limite=setTimeout(()=>ctrl.abort(),500)
 try{
  assert.equal(abertas,3)
  if(parcial){
   await volta()
   ctrl.abort()
   const r=await p
   assert.deepEqual(puro(via==='sdk'?r:await r.json()),versao(0))
   assert.equal(canceladas,2)
   return
  }
  if(!tempo)ctrl.abort()
  await assert.rejects(p,e=>e===sinal.reason&&e.name===(tempo?'TimeoutError':'AbortError'))
  assert.equal(canceladas,3)
 }finally{clearTimeout(limite)}
}
async function consumidores(){
 const L=carrega(),J=L('lib/juizDoPlano.ts'),W=L('lib/roteiroTresPartes2512.ts'),F=L('lib/cinematic/fala15sGratis0212.ts')
 const entrada={caminho:'kling4_gratis',engine:'kling4',verbatim:true,seconds:15,pedido:'A golden clock',
   cenas:[{fala:'A clock fell.',prompt:'A golden clock falls into the river.'}]}
 const voto=i=>({index:i,message:{content:JSON.stringify({planos:[],cenas_genericas_a2:[],d_sujeito_aparece:i===1?'sim':'nao',d_sujeito:'clock',e_final_entrega:'sim'})}})
 L(regra).marcarSaida2512(antigo)
 for(const indices of [[0,1,2],[0,2],[1,2],[2],[0]]){
  for(const conferirCenaA2 of [true,false]){
   let n=0
   const nativo=async()=>Response.json({choices:indices.map(voto)})
   const junto=L(rede).comRede2512(async(_,init)=>{
    const i=n++
    return indices.includes(i)?Response.json({choices:[voto(i)]}):http({status:400})
   })
   const decide=async fetchImpl=>{
    const h=J.iniciarJuizDoPlano({...entrada,conferirCenaA2},{modo:'log_only',fetchImpl,waitUntil:null})
    const {modelo,ms,usd,...v}=await h.veredito
    return puro(v)
   }
   const v=await decide(junto)
   assert.deepEqual(v,await decide(nativo))
   assert.equal(n,3)
   if(conferirCenaA2&&indices.length===1)assert.equal(v.motivo,'sem_quorum_de_acao')
   else {assert.equal(v.status,'JUDGED');assert.equal(v.reprovado,indices.length!==2||!indices.includes(1))}
  }
  const textos=[29,31,32].map(n=>'HOOK: '+Array(n-4).fill('river').join(' ')+'.\nPAYOFF: The clock stopped.')
  let i=0
  const f=cliente(L,'sdk',async()=>{const j=i++;if(!indices.includes(j))throw Error('fora');return {choices:[{message:{content:textos[j]}}]}})
  const junto=(await f(corpo,{})).choices.map(c=>c.message.content),nativo=indices.map(i=>textos[i])
  const faixa={min:31,max:32},contar=t=>t.split(' ').length
  const escolher=ts=>W.melhorDosCandidatos2512(ts,{faixa,contar,partes:()=>[],serve:()=>true})
  const ajustar=async ts=>(await F.reescreverFala0212({palavras:42,secoes:[],faixa,original:textos[2],
    prazoMs:()=>1000,escrever:async()=>ts,medir:script=>({script,palavras:contar(script),pisoContado:contar(script),estruturaIntacta:true})})).script
  const esperado=textos[indices.includes(1)?1:indices.includes(2)?2:0]
  assert.equal(escolher(junto),escolher(nativo));assert.equal(escolher(junto),esperado)
  assert.equal(await ajustar(junto),await ajustar(nativo));assert.equal(await ajustar(junto),esperado===textos[0]?null:esperado)
 }
}
async function sonda(fontes){
 let permitida=false,reserva=false,n=0,perdas=0
 const segredo='the lighthouse at the shore of the empty lake'
 const L=carrega(fontes,{
   '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'u',email:'a@example.org'}}})}})},
   '../_shared/db':{isAdminEmail:()=>permitida,serviceClient:()=>reserva?{from:()=>({insert:async()=>({error:null})})}:null},
   'next/server':{NextResponse:Response},'@/lib/openaiDireto2512':{openaiDireto2512:()=>({chat:{completions:{create:async b=>{
     assert.equal(b.model,luna);assert.ok(!('n'in b));n++
     if(perdas-- > 0)throw Object.assign(Error(segredo),{status:400})
     return {model:luna,choices:[{message:{content:segredo}}]}
   }}}})}
 })
 const pedir=()=>L(admin).POST(new Request('https://test.invalid/',{method:'POST',body:'{"n":3}'}))
 assert.equal((await pedir()).status,403);permitida=true
 assert.equal((await pedir()).status,429);assert.equal(n,0)
 reserva=true
 const r=await (await pedir()).json()
 assert.equal(n,3);assert.equal(r.versoes,3);assert.equal(r.ok,true)
 assert.ok(r.ms>=0&&!JSON.stringify(r).includes(segredo))
 for(const k of [1,2,3]){
  perdas=k
  const parcial=await (await pedir()).json()
  assert.equal(parcial.versoes,3-k);assert.equal(parcial.ok,false)
  assert.ok(parcial.ms>=0&&!JSON.stringify(parcial).includes(segredo))
 }
}
for(const via of ['sdk','fetch']){
 assert.deepEqual(await vivo({},via),await vivo(base,via))
 for(const p of [[],[1],[0,1],[0,1,2]])await redeReal({},via,p)
 await redeReal({},via,[],2)
 for(const t of [false,true])await parar({},via,t)
 await parar({},via,false,true)
}
await consumidores()
await sonda({})
console.log('OK SDK, fetch, base, ordem, prazo, cancelamento, juiz, escritor e sonda')

const normal=f=>redeReal(f,'sdk'),direto=f=>redeReal(f,'fetch')
const mutantes=[
 [sdk,'trocado && variasVersoes3112','variasVersoes3112',f=>vivo(f,'sdk')],
 [rede,'if (r.ok) return r\n','if (r.ok) return r.clone()\n',f=>vivo(f,'fetch')],
 [regra,'p.n > 1','p.n > 2',f=>redeReal(f,'sdk',[],2)],
 [regra,'await enviar(uma)','await enviar({...uma,n})',direto],
 [regra,'Array.from({ length: n }','Array.from({ length: n - 1 }',normal],
 [regra,'{ length: n }, async () => {','{ length: n }, async (_,i) => { if(i)await new Promise(ok=>setTimeout(ok,50))',normal],
 [regra,'...r.choices[0], index','...r.choices[0], index:0',normal],
 [regra,'boas.map','boas.reverse().map',normal],
 [regra,'Number(total[campo] ?? 0) + valor','valor',normal],
 [regra,"campo.endsWith('_details')",'false',normal],
 [regra,'...boas[0], choices','...boas[0], model:"outro", choices',direto],
 [regra,'if (!boas.length)','if (boas.length < 2)',f=>assert.doesNotReject(parar(f,'sdk',false,true))],
 [regra,'if (!boas.length)','if (boas.length < 3)',f=>redeReal(f,'sdk',[0])],
 [regra,'if (!boas.length)','if (boas.length < 2)',f=>redeReal(f,'sdk',[0,1])],
 [regra,'voltas[0] as PromiseRejectedResult','voltas[1] as PromiseRejectedResult',f=>redeReal(f,'sdk',[0,1,2])],
 [rede,'if (!r.ok) throw r','if (!r.ok) return {choices:[{}]}',f=>redeReal(f,'fetch',[0])],
 [rede,'if (e instanceof Response) return e','if (e instanceof Response) return e.clone()',f=>redeReal(f,'fetch',[0,1,2])],
 [sdk,'run(uma, options,','run(uma, {...options,signal:undefined},',f=>parar(f,'sdk',false)],
 [sdk,'run(uma, options,','run(uma, {...options,timeout:1},',f=>parar(f,'sdk',true)],
 [rede,'...semTamanho(init), body:', '...semTamanho(init), signal:undefined, body:',f=>parar(f,'fetch',true)],
 [regra,'delete r.seed','void r.seed',normal],
 [regra,'for (const k of FORA) delete r[k]','for (const k of FORA) void r[k]',normal],
 [regra,'r.max_completion_tokens = simples','r.max_tokens = simples',direto],
 [admin,'if (!quem) return','if (false) return',sonda],
 [admin,'if (parou) return','if (false) return',sonda],
 [admin,'versoes: r.choices.length, ms:', 'texto:r.choices, versoes:r.choices.length, ms:',sonda]
]
for(const [arquivo,de,para,prova] of mutantes){
 const t=readFileSync(arquivo,'utf8').replaceAll('\r','')
 assert.equal(t.split(de).length,2,de)
 await assert.rejects(()=>prova({[arquivo]:t.replace(de,para)}),{code:'ERR_ASSERTION'},de)
}
console.log('OK',mutantes.length,'mutantes')
