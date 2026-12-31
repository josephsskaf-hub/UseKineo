import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const tela=fs.readFileSync('app/(dashboard)/generate/GenerateClient.tsx','utf8').replaceAll('\r','')
const historia='A small lighthouse appears on a floating island.'
const flush=()=>new Promise(r=>setImmediate(r))
async function efeito(src,mod,extra={}) {
  const i=src.indexOf('  useEffect(',src.indexOf('const comecaSozinho ='))
  const js=ts.transpileModule(src.slice(i,src.indexOf('const vaiPoderComecar',i)),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
  let limpar
  const ctx={...mod, currentUserIdRef:{current:'A'},initialUserId:'A',restoredReview:false,velocidade2912:{analise:true},
    comecaSozinho:false,filmPlanSource:historia,duration:60,language:'pt',scriptMode:'ai',showDialoguePlan:false,
    showScriptPreview:true,mode:'cinematic_ai',filmPlanEdit:null,estrelaRef:{current:null},filmPlanSaving:false,
    pedidoComoCliente3112:()=>({}),estrela:false,aiEngine:'seedance',filmPlanEditInvalid:false,analise3112:{current:null},filmPlanSaveLock:{current:false},
    origemColada:null,narracaoDoPlano:{pronta:true,segundos:60},analyzePromptMaxChars:()=>5000,
    analiseNaRevisaoRef:{current:null},useEffect:f=>{limpar=f()},...extra}
  ctx.edicao3112=ctx.filmPlanEdit
  vm.runInNewContext(js,ctx)
  await flush()
  return {ctx,limpar}
}
async function prova(source,src=tela){
  let t=0,seq=0
  const fila=new Map(),post=[]
  const globals={AbortController,Date:{now:()=>t},setTimeout:(f,ms)=>{fila.set(++seq,{f,at:t+ms});return seq},
    clearTimeout:id=>fila.delete(id),fetch:(_,opts)=>new Promise((resolve,reject)=>post.push({...opts,resolve,reject}))}
  async function avanca(ms){
    const fim=t+ms
    await flush()
    for(;;){
      const next=[...fila].sort((a,b)=>a[1].at-b[1].at)[0]
      if(!next||next[1].at>fim)break
      fila.delete(next[0]);t=next[1].at;next[1].f();await flush()
    }
    t=fim
  }
  const loader=createOfflineLoader({globals,source})
  const m=loader('lib/create/analiseNaRevisao2912.ts')
  const a=await efeito(src,m,globals)
  await avanca(0)
  assert.equal(post.length,1,'revisão paga de 60 s já deve ler')
  assert.deepEqual(JSON.parse(post[0].body),{prompt:historia,duration:60,language:'pt',scriptMode:'verbatim'})
  const eventos=[]
  const clicar=async(ctx,extra={})=>{
    const i=src.indexOf('const analyzeBody = ')
    const codigo=src.slice(i,src.indexOf('if (revision !== editorRevisionRef.current) return',i))
    const js=ts.transpileModule('(async()=>{'+codigo+';return res.status})()',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
    return vm.runInNewContext(js,{...ctx,phase:'script_preview',source:historia,alvoAnalise:60,analyzeStartedAt:t,
      opts:{skipPreview:true,scriptModeOverride:'verbatim'},trackClosedEvent:(n,d,p)=>eventos.push([n,{...d},p]),...extra})
  }
  const responder=(status=200)=>post.at(-1).resolve({ok:status===200,status,json:async()=>({niche:'nature'})})
  const medir=(motivo,esperou_ms)=>assert.deepEqual(eventos.at(-1),['analise_na_revisao_3112',{motivo,esperou_ms},'/generate'])
  await avanca(4000)
  const fim=clicar(a.ctx).catch(()=>null)
  await flush()
  assert.equal(post.length,1)
  a.ctx.analise3112.current.cancelar()
  assert.equal(post[0].signal.aborted,false)
  await avanca(4100)
  responder()
  await flush();await flush()
  assert.equal(post.length,1,'o clique usa a leitura que já estava a caminho')
  assert.equal(await fim,200)
  medir('aproveitada',4100)
  for(const patch of [{showDialoguePlan:true},{mode:'fast'},{showScriptPreview:false},{currentUserIdRef:{current:null}},{filmPlanEditInvalid:true}]){
    await efeito(src,m,{...globals,...patch});await avanca(1600)
    assert.equal(post.length,1)
  }
  const ref={current:null}
  const rever=async(extra={})=>(await efeito(src,m,{...globals,analise3112:ref,duration:15,language:'en',narracaoDoPlano:null,...extra})).ctx
  await rever({comecaSozinho:true})
  await avanca(0)
  assert.deepEqual(JSON.parse(post.at(-1).body),{prompt:historia,duration:15,language:'en',scriptMode:'ai'})
  await rever({duration:45,language:'fr',estrela:true,restoredReview:true})
  assert.equal(post.at(-1).signal.aborted,true)
  await avanca(0)
  assert.deepEqual(JSON.parse(post.at(-1).body),{prompt:historia,duration:45,language:'fr',scriptMode:'ai',estrela:true})
  const editar=async texto=>rever({filmPlanEdit:[{texto}],prepararEdicao3112:async()=>texto})
  await editar('A boat approaches.')
  assert.equal(post.at(-1).signal.aborted,true)
  await avanca(1100)
  const texto='A boat approaches the island.'
  const editado=await editar(texto)
  await avanca(1199)
  assert.equal(post.length,3)
  await avanca(1)
  assert.equal(post.length,4)
  assert.equal(JSON.parse(post.at(-1).body).prompt,texto)
  responder()
  await flush()
  const confirmado=clicar(editado,{source:texto,alvoAnalise:15,opts:{skipPreview:true}})
  await flush();assert.equal(post.length,4)
  assert.equal(await confirmado,200)
  medir('aproveitada',0)
  assert.equal(post.length,4)
  const cedo=await editar('A blue sail.')
  const direto=clicar(cedo,{source:'A blue sail.',alvoAnalise:15,opts:{skipPreview:true}})
  await avanca(1300)
  assert.equal(post.length,5)
  responder()
  assert.equal(await direto,200)
  medir('sem_antecipada',1300)
  for(const [motivo,extra] of [['corpo_diferente',{alvoAnalise:35}],['sem_antecipada',{currentUserIdRef:{current:'B'}}],['vencida',{}]]){
    const ctx=await rever({duration:60,narracaoDoPlano:{pronta:true},analise3112:{current:null}})
    await avanca(0)
    responder(200)
    await avanca(motivo==='vencida'?120000:5)
    const antes=post.length
    const pedido=clicar(ctx,extra).catch(()=>null)
    await flush()
    assert.equal(post.length,antes+1)
    responder()
    assert.equal(await pedido,200)
    medir(motivo,0)
  }
  // A antecipada que falhou não derruba o clique: ele pergunta de novo, uma vez, e o filme segue.
  for(const falha of [503,429,401,'rede']){
    const ctx=await rever({duration:60,narracaoDoPlano:{pronta:true},analise3112:{current:null}})
    await avanca(0)
    if(falha==='rede')post.at(-1).reject(new TypeError('Failed to fetch')); else responder(falha)
    await avanca(5)
    const antes=post.length
    const pedido=clicar(ctx).catch(()=>null)
    await flush()
    assert.equal(post.length,antes+1,'o clique pergunta de novo depois de '+falha)
    responder()
    assert.equal(await pedido,200,'o clique funciona depois de '+falha)
    medir('erro',0)
  }
  // Recusa que é sobre o texto (422) vale como está: o mesmo texto seria recusado outra vez.
  {
    const ctx=await rever({duration:60,narracaoDoPlano:{pronta:true},analise3112:{current:null}})
    await avanca(0);responder(422);await avanca(5)
    const antes=post.length
    assert.equal(await clicar(ctx),422)
    assert.equal(post.length,antes)
    medir('erro',0)
  }
  // Leitura travada: o clique espera 25 s por ela, depois pergunta de novo.
  {
    const ctx=await rever({duration:60,narracaoDoPlano:{pronta:true},analise3112:{current:null}})
    await avanca(0)
    const antes=post.length
    const pedido=clicar(ctx).catch(()=>null)
    await avanca(24000)
    assert.equal(post.length,antes)
    await avanca(1000)
    assert.equal(post.length,antes+1)
    responder()
    assert.equal(await pedido,200)
    medir('erro',25000)
  }
  // A rede pisca no próprio clique: segunda tentativa em silêncio, 2 s depois.
  {
    const ctx=await rever({duration:60,narracaoDoPlano:{pronta:true},analise3112:{current:null}})
    await avanca(0);responder(503);await avanca(5)
    const antes=post.length
    const pedido=clicar(ctx).catch(()=>null)
    await flush()
    post.at(-1).reject(new TypeError('Failed to fetch'))
    await avanca(2000)
    assert.equal(post.length,antes+2)
    responder()
    assert.equal(await pedido,200)
    medir('erro',2000)
  }
  const validacao=fs.readFileSync('app/api/events/route.ts','utf8')
  const inicio=validacao.indexOf("if (name === 'analise_na_revisao_3112')")
  const fimEvento=validacao.indexOf("if (name === 'roteiro_parou_o_filme')",inicio)
  const validar=new Function('name','body','NextResponse',validacao.slice(inicio,fimEvento)+';return body')
  const dados={metadata:{motivo:'aproveitada',esperou_ms:321,livre:historia},path:historia,session_id:historia}
  assert.deepEqual(validar('analise_na_revisao_3112',dados,{json:x=>x}),{
    metadata:{motivo:'aproveitada',esperou_ms:321},path:'/generate',session_id:null})
  assert.equal(validar('analise_na_revisao_3112',{metadata:{motivo:historia,esperou_ms:0}},{json:x=>x}).stored,false)
  const off=createOfflineLoader({globals,source:(f,s)=>s.replace("= 'public'\n","= 'off'\n")})('lib/create/analiseNaRevisao2912.ts')
  const antes=post.length
  await efeito(tela,off,globals);await avanca(0)
  assert.equal(post.length,antes)
  await efeito(tela,off,{...globals,comecaSozinho:true,duration:15})
  assert.equal(post.length,antes+1)
  assert.equal(post.at(-1).body,JSON.stringify({prompt:historia,duration:15,language:'pt',scriptMode:'ai'}))
}
await prova()

// Uma única tradução para a prévia e o clique. Usar a função real que recompõe as cenas.
const modulo=createOfflineLoader()('lib/growth/planoDoFilme.ts')
const roteiro='[Pexels: a boat] A boat glides. [Pexels: a lighthouse] The lighthouse shines.'
const plano=modulo.cenasDoPlano(roteiro,false)
const inicio=tela.indexOf('async function prepararEdicao3112(')
const preparar=ts.transpileModule(tela.slice(inicio,tela.indexOf('async function handleConfirmScript()',inicio)),
  {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
let traducoes=0
const contexto={...modulo,filmPlanEditOrigin:{current:{language:'pt',visuals:['barco','farol']}},
  filmPlanEdit:[{texto:'A fishing boat glides.',visual:'barco azul'},{texto:'The lighthouse shines.',visual:'farol'}],
  filmPlan:plano,filmPlanLimit:5000,filmPlanSource:roteiro,structuredScriptRef:{current:roteiro},
  ideiaDoRoteiroRef:{current:null},duration:45,aiEngine:'seedance',language:'pt',
  translateFilmPlanVisuals:async cues=>{assert.equal(cues.join(''),'barco azul');traducoes++;return ['blue boat']}}
const montar=vm.runInNewContext(preparar+';prepararEdicao3112',contexto)
const agendar=createOfflineLoader({globals:{AbortController,setTimeout:()=>1}})('lib/create/analiseNaRevisao2912.ts').agendarAnalise3112
const tarefa=agendar('A',contexto.filmPlanEdit,montar,x=>x)
assert.equal(await tarefa.texto(),await tarefa.texto())
assert.match(await tarefa.texto(),/blue boat.*A fishing boat glides.*a lighthouse/)
assert.equal(traducoes,1)
for(const [de,para] of [
  ["mode === 'cinematic_ai' && !showDialoguePlan","comecaSozinho && !showDialoguePlan"],
  ["&& !showDialoguePlan && conta","&& conta"],["narracaoDoPlano || (origemColada","false || (origemColada"],
  ['texto, duration, language, modo, estrela','texto, 15, language, modo, estrela'],
  ['texto, duration, language, modo, estrela',"texto, duration, 'en', modo, estrela"],
  ['anterior?.cancelar()','void 0'],['? prepararEdicao3112(signal)','? Promise.resolve(filmPlanSource)'],
  ['edicao ? 1200','edicao ? 1199'],['if (!entregue) cancelar()','cancelar()'],
  ['clearTimeout(timer)\n      if (dono','void 0\n      if (dono'],
  ["if (pedido !== corpo) return { motivo:", "if (false) return { motivo:"],
  ["dono !== conta || !leitura", "false || !leitura"],
  ["if (Date.now() - inicio >= 120_000) return {", "if (false) return {"],
  ["if (!resposta.res.ok ||", "if (false ||"],['esperou_ms: Date.now() - inicio','esperou_ms: 0'],
  ['medir({ motivo, esperou_ms','medir({ corpo, motivo, esperou_ms'],
  ['if (definitiva(antes)) resposta = antes','if (false) resposta = antes'],
  ['if (definitiva(antes)) resposta = antes','if (antes) resposta = antes'],
  ['![401, 408, 425, 429].includes','![401, 408, 425].includes'],['ESPERA_NO_CLIQUE_MS = 25_000','ESPERA_NO_CLIQUE_MS = 250_000'],
  ['setTimeout(resolve, 2000)','setTimeout(resolve, 60_000)'],
]){
  const transformar=(f,s)=>s.replace(de,para)
  let erro
  try{await prova(transformar,transformar('',tela))}catch(e){erro=e}
  if(erro?.code!=='ERR_ASSERTION'){console.error('Mutante vivo ou inválido',de,erro?.name);process.exitCode=1}
}
if (!process.exitCode) console.log('Revisão, clique, cancelamento, privacidade e mutantes OK')
