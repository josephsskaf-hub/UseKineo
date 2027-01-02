import assert from 'node:assert/strict'
import { createOfflineLoader } from './offline-ts-loader.mjs'

const rota = 'app/api/generate-script/route.ts'
const globals = { AbortController, AbortSignal, setTimeout, clearTimeout }
const pausa = () => new Promise(r=>setImmediate(r))
const devolver = content => ({choices:[{finish_reason:'stop',message:{content}}]})
export function salaHistoria({ source, casa, ideia, ligado, texto, velho, okIdeia, okHistoria, relogio, armazenamento }) {
  let a
  const cliente = {chat:{completions:{create:async (c,op)=>{
    if(c.model==='gpt-6-luna') {
      assert.ok(a.moderou)
      a.luna.push([c,op])
      if (c.response_format.json_schema.name==='leitura_pedido_0201') return {...devolver(await a.lerPedido?.(c,op)),usage:a.usoPedido}
      if (c.response_format.json_schema.name==='leitura_ideia_3112') return devolver(a.leituraIdeia ?? okIdeia)
      if (c.response_format.json_schema.name==='leitura_historia_3112') return devolver(a.leituraHistoria ?? okHistoria)
      if (c.response_format.json_schema.name==='leitura_dano_0101') return devolver(a.lerDano ? await a.lerDano(c,op) : a.dano)
      if (c.response_format.json_schema.name==='leitura_menor_3112') return a.lerMenor(op)
      return a.nova()
    }
    if(!c.messages.some(m=>m.content.includes('Write a viral YouTube Short'))) return devolver('{"hook_promises_answer":false,"ends_with_concrete_answer":true}')
    a.atuais.push([c,op])
    if (a.esperar) await pausa()
    if (op.signal?.aborted) throw Error('abort')
    if (a.atuais.length===1 && a.primeira) return a.primeira
    return devolver(a.antiga)
  }}}}
  cliente.moderations={create:async (corpo,op)=>{
    a.saidas.push({text:corpo.input[0].text,op})
    if(a.pararModeracao) return a.pararModeracao(op)
    return {results:[{flagged:!!a.aviso,category_scores:{sexual:a.barra?1:0,'sexual/minors':a.pontuacao?.(corpo.input[0].text)??0}}]}
  }}
  const q={maybeSingle:async()=>({data:{plan:a.pago?'creator':'free',has_paid:!!a.pago}}),then:ok=>ok({data:[],count:0})}
  for (const k of ['select','eq','neq','like','is','gte','order','limit']) q[k]=()=>q
  const load=createOfflineLoader({globals:{...globals,...relogio,console:{log(){},warn(){},error:console.error}},evaluationTimeoutMs:60000,
    source, env:armazenamento?.env,
    mocks:{
      ...(armazenamento && {'@supabase/supabase-js':{createClient:()=>armazenamento.db}}),
      'next/server':{NextResponse:{json:(body,i)=>({body,status:i?.status??200})}},
      '@/lib/supabase/server':{createClient:async()=>({auth:{getUser:async()=>({data:{user:a.user}})},from:()=>q})},
      '@/app/api/admin/_shared/mrr':{isPayingPlan:()=>false},
      '@/lib/serverEvents':{writeServerEvent:async e=>{a.eventos.push(e);return true}},
      '@/lib/openai':{openai:cliente,OPENAI_SCRIPT_TIMEOUT_MS:35000},'@/lib/openaiDireto2512':{openaiDireto2512:()=>cliente},
      '@/lib/openaiAlert':{looksOpenAiQuotaDead:()=>false,looksOpenAiHanging:()=>false},
      '@/lib/safety/topicModeration':{moderateTopic:async args=>{a.moderou=true;return a.moderarTema?.(args)??a.tema??{ok:true,mode:'enforce',wouldBlock:[]}}},
      '@/lib/reverseTrial':{getEffectiveEntitlement:()=>({maxDurationSeconds:null}),isTrialActive:()=>false,TRIAL_ENTITLEMENT_COLUMNS:'plan'}
    }})
  const post=load(rota).POST
  return async (b={},op={})=>{
    a={user:{id:'u-guardiao',email:casa},eventos:[],atuais:[],luna:[],saidas:[],nova:()=>devolver(texto),esperar:true,antiga:velho,...op}
    const res=await post({json:async()=>({topic:ideia,language:'en',language_chosen:true,engine:'cinematic_ai',targetSeconds:15,align_short_plan:true,...ligado,...b}),headers:new Headers()})
    const meta=a.eventos.find(x=>x.name==='script_written')?.metadata
    const prova=a.eventos.find(x=>x.name==='script_proof_2212')?.metadata
    if (meta?.historia) {
      assert.equal(res.status,200)
      assert.ok(res.body.script)
      for (const nome of ['script_written','script_proof_2212']) assert.equal(a.eventos.filter(e=>e.name===nome).length,1,nome)
    }
    if(prova) assert.equal(prova.sha256,load('lib/cinematic/falaLongaGratis2212.ts').impressaoDoRoteiro2212(res.body.script))
    return {...a,res,meta,prova}
  }
}
