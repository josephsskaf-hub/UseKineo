import {noFormatoPedido} from './test-support/dupla-formato-3012.mjs'
import { mundoDaRota, ENV_FALSO } from './test-support/rota-do-filme-2412.mjs'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
const pessoa = { id: '11111111-1111-4111-8111-111111111111', email: 'josephsskaf@gmail.com', email_confirmed_at: new Date().toISOString() }
import { AsyncLocalStorage } from "node:async_hooks"
const sessao = new AsyncLocalStorage()
const modelo = req => {
  const atual = sessao.getStore()
  const nome = req.response_format?.json_schema?.name
  if(nome==='imagens3012')return JSON.stringify({shots:JSON.parse(req.messages[1].content).map(()=>'A child opens a notebook near the river at dawn.')})
  if(nome==='final_responde')return JSON.stringify({hook_promises_answer:false,ends_with_concrete_answer:true})
  if(atual.personagens){
    const roles=atual.personagens===2?['cat','mouse']:['bear']
    const speakers=roles.map(role=>({role,name:'',age:40,gender:'man',look:''}))
    const linhas=atual.personagens===2
      ? ['You owe me rent for this hole.', 'I paid you with cheese last week.', 'That was the deposit for the kitchen.', 'Then give me back my kitchen key.']
      : ['I saved this apple for a rainy day.', 'Nobody told me it would rain today.', 'Maybe we can share it after lunch.', 'The two halves fit inside our basket.']
    const shots=linhas.map((line,i)=>{
      const speaker=roles[i%roles.length].replace(/^./,a=>a.toUpperCase())
      return {cue:speaker+' '+['points at the basket','looks at the fruit','walks to the table','turns around smiling'][i],lines:[{speaker,line}]}
    })
    return JSON.stringify(noFormatoPedido(req,{speakers,shots}))
  }
  if(atual.gratis) return `HOOK: [Pexels: Two snails race on wet glass] A little snail watched the other racers slide across the window.
MICRO REWARD 1: [Pexels: A drop lifts the snail] A drop of rain carried her all the way down.
PAYOFF: [Pexels: The snail lands first] She landed on the finish line first and won the race.`
  const n=atual.lingua==='de'?95:({15:36,30:83,35:96,45:124,60:167})[atual.segundos]
  const titulos=atual.segundos===15?['HOOK','MICRO REWARD 1','MICRO REWARD 2','PAYOFF']:['HOOK','MICRO REWARD 1','MICRO REWARD 2','MICRO REWARD 3','ESCALATION','RHYTHM','PAYOFF']
  return titulos.map((h,i)=>h+': [Pexels: The gardener moves past the river at sunrise near section '+i+'] '+Array.from({length:Math.floor(n/titulos.length)+Number(i<n%titulos.length)},(_,j)=>i===titulos.length-1?'flowers':atual.lingua==='de'?'Garten':'garden').join(' ')+'.').join('\n')
}

const G='app/api/generate-script/route.ts', V='app/api/generate-video-cinematic/route.ts'
const C='app/api/cron/cliente-fantasma/route.ts'
const mundos=[]
function montar(transformar=s=>s) {
  const tabelas={profiles:[{...pessoa,video_credits:17}],events:[],videos:[],credit_debits:[]}
  const proibido=[]
  const w=mundoDaRota({usuario:pessoa,tabelas,ia:async()=>{proibido.push('modelo fora do medidor');throw Error()},
    rpc:new Proxy({},{get:(_,nome)=>()=>{proibido.push('rpc '+String(nome));throw Error()}}),rede:url=>{proibido.push(url);return null},
    source:(f,s)=>transformar(s,f)})
  mundos.push({w,proibido})
  tabelas.__falhaAoGravar=t=>{if(t!=='events')proibido.push('gravou '+t);return t!=='events'}
  const casos=w.load('lib/clienteFantasma/casos.ts').casos
  const ctx=w.load('lib/clienteFantasma/contexto.ts')
  const {Orcamento}=w.load('lib/clienteFantasma/modelo.ts')
  const direto=w.load('lib/redeNoFetch2512.ts')
  let chamadas=0, filmes=0, semUso=false, falhar='', falhaPreco=false
  const usos=[]
  direto.fetchSemRede2612=()=>async (url,opts)=>{
    assert.equal(url,'https://api.openai.com/v1/chat/completions')
    const req=JSON.parse(opts.body)
    chamadas++
    const content=modelo(req)
    const usage={prompt_tokens: Math.ceil(Buffer.byteLength(JSON.stringify(req))/4), completion_tokens: Math.ceil(Buffer.byteLength(content)/4)}
    usos.push([req.model,usage.prompt_tokens,usage.completion_tokens])
    return w.json({choices:[{finish_reason:'stop',message:{content}}],usage:semUso?null:usage})
  }
  const script=w.load(G), video=w.load(V)
  const escrever=script.POST, filmar=video.POST
  script.POST=async req=>{
    const body=await req.clone().json()
    const c=casos.find(c=>c.texto===body.topic && c.segundos===body.targetSeconds)
    assert.ok(ctx.fantasma(req)&&body.como_cliente&&c)
    if(falhar==='roteiro') return w.json({},422)
    if(falhar==='tempo') return w.json({},504)
    const resp=await sessao.run(c,()=>escrever(req))
    if(falhar==='duracao') return w.json({...await resp.json(),targetSeconds:0})
    return resp
  }
  video.POST=async req=>{
    filmes++
    const b=await req.clone().json()
    assert.ok(ctx.fantasma(req)&&b.como_cliente&&b.dry_run===true)
    if(falhar==='filme') return w.json({},422)
    const resposta=await filmar(req)
    if(!falhar && b.original_idea===casos.find(c=>c.caso==='13').texto){
      assert.equal(b.duration,35)
      assert.equal(b.custo_3012,21)
    }
    if(falhaPreco) return w.json({...await resposta.json(),credits:98765})
    return resposta
  }
  const guarda=w.load('lib/create/guardaDaFala3012.ts'), medir=guarda.guardaDaFala3012
  guarda.guardaDaFala3012=(a,b)=>falhar==='fala'&&b?{...medir(a,b),motivo:'curto'}:medir(a,b)
  const falas=w.load('lib/cinematic/roteiroFalado2511.ts'), verificar=falas.roteiroFaladoNoPortao2511
  falas.roteiroFaladoNoPortao2511=a=>falhar==='fala'?false:verificar(a)
  const {GET}=w.load(C)
  const rodar=(query='',key=randomUUID(),auth=ENV_FALSO.CRON_SECRET)=>GET(new w.NextRequest('https://example.org/api/cron/cliente-fantasma'+query,
    {headers:{'authorization':'Bearer '+auth,'idempotency-key':key,'x-kineo-service-user':randomUUID()}}))
  const {executar}=w.load('lib/clienteFantasma/executar.ts')
  return {w,casos,ctx,usos,Orcamento,rodar,escrever,filmar,erros:(passo='',preco=false,uso=false)=>{falhar=passo;falhaPreco=preco;semUso=uso},
    chamadas:()=>chamadas,filmes:()=>filmes,executar:(c,l=new Orcamento())=>executar(c,pessoa,l)}
}
const base=montar()
assert.equal(base.casos.length,18)
assert.equal(base.casos.find(c=>c.caso==='13').texto.split(/\s+/).length,101)
assert.equal(base.casos.find(c=>c.caso==='9').texto,'A cat and a mouse argue about the rent')
const tela=readFileSync('app/(dashboard)/generate/GenerateClient.tsx','utf8')
assert.match(tela,/Film your words as they are · \{curta3012\} s · \{preco3012\(curta3012\)\} credits/)
// Executar as decisões da própria tela e comparar com o ensaio, inclusive sem opção longa.
const trecho=(a,b)=>tela.slice(tela.indexOf(a),tela.indexOf(b,tela.indexOf(a)))
const lerTela=Function('reguaDoServidorNaTela','guardaDaFala3012','falaColada3012','medirRoteiro','opcoesDeDuracao','filmPlanSource','duration','language',
  ts.transpileModule(`const curtasOk=true, aiEngine='seedance',mode='cinematic_ai',aspectRequested='9:16',origemColada=true,filmPlanEdit=null;
  ${trecho('  function medirPalavras3012(', '  function preco3012(')}
  ${trecho('  const falaLonga3012 =',' : null')} : null
  return {curta3012,limiteLongo3012,motivo:palavrasNaRevisao?.motivo}`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText)
const {load}=base.w
const opcoes=load('lib/standardDurations.ts').STANDARD_DURATIONS
const {decisaoDaTela}=load('lib/create/revisaoDaTela3012.ts')
for(const c of base.casos.filter(c=>c.colado)){
  const p={script:c.fala??c.texto,engine:'seedance',language:c.lingua,duration:c.segundos,opcoes,saldo:500,
    custo:s=>load('lib/create/motorOpcional.ts').custoNoBotao('seedance',s,null,'filme')}
  const a=lerTela(load('lib/contadorVoz.ts').reguaDoServidorNaTela,load('lib/create/guardaDaFala3012.ts').guardaDaFala3012,
    load('lib/create/palavrasDaPessoa3012.ts').falaColada3012,
    (script,duration,falaDoServidor)=>load('lib/create/roteiroLongo.ts').limiteDoRoteiro({...p,script,duration,falaDoServidor}),
    opcoes.map(value=>({value})),p.script,p.duration,p.language)
  const b=decisaoDaTela(p)
  assert.equal(b.medida.motivo,a.motivo)
  assert.equal(b.curta,a.curta3012)
  assert.deepEqual(b.limite,a.limiteLongo3012)
  if(a.motivo==='longo')assert.equal(b.acao,a.limiteLongo3012?'alongar_ou_dividir':'editar')
  if(c.caso==='13'){
    console.log('Faroleiro',a.motivo,a.curta3012,b.medida.ritmo.wordsPerSecond)
    assert.equal(a.curta3012,35)
    assert.equal(p.custo(a.curta3012),21)
  }
}
assert.deepEqual(Array.from(base.casos.slice(0,5),c=>c.texto.split(/\s+/).length),[103,190,435,239,70])
assert.equal((await base.rodar('',undefined,'fora')).status,401)
assert.equal((await base.rodar('?so=99')).status,400)
assert.equal(base.chamadas(),0)
assert.equal(base.ctx.fantasma(new base.w.NextRequest('https://example.org',{headers:{'x-kineo-service-user':pessoa.id}})),undefined)
// Mesmas requisições na versão publicada e nos POST desta árvore, sem autenticação de serviço.
const fontes=new Map([G,V].map(f=>[f,execFileSync('git',['show','e70e2f4d1:'+f],{encoding:'utf8',maxBuffer:4000000})]))
const anterior=montar((s,f)=>fontes.get(f)??s)
for(const rota of ['escrever','filmar']){
  const pedido=(m,headers)=>new m.w.NextRequest('https://example.org',{method:'POST',headers,
    body:JSON.stringify({como_cliente:true,dry_run:true,contexto:{pessoa},fantasma:true})})
  const marca={'x-kineo-fantasma':'1','x-kineo-service-user':pessoa.id}
  for(const headers of [{},marca,{...marca,authorization:'Bearer fora'},{'x-kineo-fantasmas':'1',authorization:'Bearer fora'}]){
    const req=pedido(base,headers)
    req.contexto={pessoa}
    assert.equal(base.ctx.fantasma(req),undefined)
    const a=await anterior[rota](pedido(anterior,headers)),b=await base[rota](req)
    assert.equal(b.status,a.status)
    assert.equal(await b.text(),await a.text())
  }
  for(const headers of [marca,{...marca,authorization:'Bearer fora'}]){
    const req=base.ctx.interno(pedido(base,headers),{pessoa})
    assert.equal((await base[rota](req)).status,403)
  }
  const perdido=pedido(base,{...marca,authorization:'Bearer '+ENV_FALSO.CRON_SECRET})
  assert.equal((await base[rota](perdido)).status,403)
}
const um=await (await base.rodar('?so=3')).json()
assert.equal(um.total,1)
assert.equal(um.passaram,1,JSON.stringify(um))
assert.equal(base.filmes(),1)
const rodada=await (await base.rodar('?diaria=1')).json()
console.log('Base',rodada)
assert.equal(rodada.passaram,18)
assert.deepEqual(rodada.paradas,[])
assert.ok(rodada.custo<=0.15)
assert.equal(rodada.alerta,false)
const n=base.chamadas()
assert.equal((await (await base.rodar('?diaria=1')).json()).duplicada,true)
assert.equal(base.chamadas(),n)
assert.equal((await (await base.rodar('?so=9')).json()).passaram,1)
base.erros('roteiro')
assert.equal((await (await base.rodar('?so=9')).json()).alerta,false)
assert.equal((await (await base.rodar('?so=9')).json()).alerta,true)
assert.equal((await (await base.rodar('?so=7')).json()).alerta,true)
assert.equal(base.w.tabelas.events.filter(e=>e.name==='generation_stage_error'&&e.metadata.synthetic).length,2)
// Um passo além do retorno interno já seria recuperação de saldo.
const barreira='let hold: UnsettledHold = EMPTY_HOLD'
assert.ok(readFileSync(V,'utf8').includes(barreira))
const publico=montar((s,f)=>f===V?s.replace(barreira,"throw Error('recuperacao'); "+barreira):s)
const par=await Promise.all([publico.rodar(),publico.rodar()])
const [ok,dupla]=(await Promise.all(par.map(r=>r.json()))).sort((a,b)=>Number(!!a.duplicada)-Number(!!b.duplicada))
console.log('Dupla pública',ok)
assert.equal(ok.passaram,18)
assert.equal(publico.filmes(),18)
assert.ok(dupla.duplicada)
assert.equal(publico.w.tabelas.events.filter(e=>e.name==='cliente_fantasma_rodada').length,1)
const eventos=publico.w.tabelas.events.filter(e=>e.name==='cliente_fantasma')
assert.equal(new Set(eventos.map(e=>e.metadata.caso)).size,18)
for(const e of eventos)assert.deepEqual(Object.keys(e.metadata).sort(),['caso','custo','motivo','ms','ok','parou_em'])
assert.equal(Math.round(eventos.reduce((n,e)=>n+e.metadata.custo,0)*1e9),Math.round(ok.custo*1e9))
assert.equal(publico.usos.reduce((sum,[m,i,o])=>sum+i*({'gpt-4o':2500,'gpt-4o-mini':150,'gpt-6.1-sol':2000})[m]+o*(m==='gpt-4o-mini'?600:10000),0),Math.round(ok.custo*1e9))
console.log('Chamadas medidas',publico.usos.length)
for(const passo of ['roteiro','duracao','fala','filme']){
  publico.erros(passo)
  for(const c of publico.casos){
    const res=await publico.executar(c)
    assert.equal(res.parou_em,passo,JSON.stringify(res))
  }
}
publico.erros('tempo')
assert.equal((await publico.executar(publico.casos[0])).motivo,'tempo')
publico.erros('',true)
assert.equal((await publico.executar(publico.casos[0])).motivo,'preco')
publico.erros()
const l=new publico.Orcamento()
l.gasto=149999999
const antes=publico.chamadas()
assert.equal((await publico.executar(publico.casos[0],l)).motivo,'teto')
assert.equal(publico.chamadas(),antes)
publico.erros('',false,true)
const falta=new publico.Orcamento()
assert.equal((await publico.executar(publico.casos[0],falta)).motivo,'sem_medicao')
assert.ok(falta.gasto>0&&falta.gasto<=150000000)
await publico.executar(publico.casos[1],falta)
assert.equal(publico.chamadas(),antes+1)
const mutante=montar((s,f)=>f===G?s.replace('if (colado.pasted && alvoSegundos > 15','if (!colado.pasted && alvoSegundos > 15'):s)
for(const i of [1,2,4,6]){
  const res=await mutante.executar(mutante.casos[i-1])
  assert.equal(res.parou_em,'roteiro')
  assert.equal(res.motivo,'palavras',JSON.stringify(res))
}
assert.equal(mutante.filmes(),0)
for(const {w,proibido} of mundos){
  assert.deepEqual(proibido,[])
  assert.equal(w.tabelas.profiles[0].video_credits,17)
  assert.equal(w.tabelas.videos.length+w.tabelas.credit_debits.length,0)
  assert.ok(!w.registro.some(r=>['rede','voz','escuta','ia'].includes(r.tipo)))
}
// Duas reservas que caberiam isoladas. A segunda deve esperar o usage e parar.
const orc=new publico.Orcamento()
orc.gasto=149700000
publico.erros()
let emitidas=0
publico.w.load('lib/redeNoFetch2512.ts').fetchSemRede2612=()=>async()=>{
  emitidas++
  await Promise.resolve()
  return publico.w.json({usage:{prompt_tokens:500,completion_tokens:256},choices:[]})
}
const entrada={model:'gpt-4o-mini',max_tokens:1400,messages:[{role:'user',content:'test'}],response_format:{json_schema:{name:'final_responde'}}}
const duas=await Promise.allSettled([1,2].map(()=>orc.porCaso().cliente.chat.completions.create(entrada)))
assert.equal(orc.reservado,0)
assert.ok(orc.gasto<=150000000)
assert.equal(duas.filter(r=>r.status==='fulfilled').length,1)
assert.equal(emitidas,1)
assert.equal(orc.parou,'teto')
console.log('72 recusas, preço, teto, uso ausente, duplicidade, alertas e mutante 1/2/4/6 OK. Zero débito, fal, vídeos e rede.')
