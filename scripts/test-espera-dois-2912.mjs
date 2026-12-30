// node scripts/test-espera-dois-2912.mjs — sem rede, sem chaves nem arquivos de ambiente.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import ts from 'typescript'
import vm from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { bancoFalso } from './test-support/rota-do-filme-2412.mjs'

const status = 'app/api/compose/status/[renderId]/route.ts'
const user = { id: '11111111-1111-4111-8111-111111111111' }
const video = '22222222-2222-4222-8222-222222222222'
const mp4 = 'https://cdn.creatomate.com/final.mp4'
const clip = 'https://fal.media/a.mp4'
const env = { OPENAI_API_KEY: 'simulado', FAL_KEY: 'simulado', CREATOMATE_API_KEY: 'simulado',
  NEXT_PUBLIC_SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'simulado' }
const next = { NextResponse: { json: (body, init) => ({ body, status: init?.status ?? 200 }) } }
const filtro='lib/safety/videoNudity.ts'
const politica='lib/safety/nudityPolicy.ts'
const base=new Map([status,filtro,politica,'lib/velocidade3011.ts'].map(f=>
  [f,execFileSync('git',['show','53a75fb61:'+f],{encoding:'utf8'}).replaceAll('\r\n','\n')]))
const originalDaBase=(f,t)=>base.get(f) ?? t
const semMedida=(f,t)=>f==='lib/velocidade2912.ts'?t.replace('medida: true','medida: false'):t

// O banco genérico sobrescreve até com ignoreDuplicates. Aqui a hora da
// primeira falha e a primeira reprodução precisam sobreviver às releituras.
function bancoDoFilme(tabelas) {
  const db=bancoFalso(tabelas,{},user)
  const from=db.from
  db.from=t=>{
    const q=from(t)
    if(t!=='events' && t!=='videos')return q
    return new Proxy(q,{get(target,k){
      if(t==='events' && k==='upsert')return (row,opts)=>{
        if(opts?.ignoreDuplicates && opts.onConflict==='id' && tabelas.events.some(e=>e.id===row.id))
          return Promise.resolve({data:null,error:null})
        return target.upsert(row,opts)
      }
      if(t==='videos' && k==='insert')return row=>target.insert({id:video,...row})
      return target[k]
    }})
  }
  return db
}
function mundo(op = {}, mutar) {
  let tempo = 50000, devolver = 0, copiar = 0, liberar, liberarCopia, liberarMetrica
  const fundo = [], extracoes = [], log = [], avisos = []
  const tabelas = { profiles:[], events:[], videos:[], broll_metrics:[] }
  const db = bancoDoFilme(tabelas)
  const original = db.from
  db.from = t => {
    if (op.esperar && t === 'broll_metrics') return {
      select:()=>({eq:()=>({maybeSingle:async()=>{await op.esperar(300);return {data:{submitted_at:new Date(10000).toISOString()}}}})}),
      update:()=>({eq:()=>op.esperar(300)}),
    }
    if (t === 'broll_metrics' && op.lento) return { select:()=>({eq:()=>({maybeSingle:()=>new Promise(r=>{liberarMetrica=r})})}) }
    return original(t)
  }
  const claim = { userId:user.id, generationId:'geracao', status:'settled', resolutionReference:'cinematic-um',
    quality:'cinematic_ai', creditCost:10, authorizedCompletedUrls:[clip], falModels:['google/gemini-omni-flash/test'],
    falRequestIds:['a'], response:{duration:15, ...(op.juiz ? { free15_gate_version:'v' } : {})} }
  const mocks = {
    'next/server':next, '@/lib/supabase/server':{ createClient:()=>db }, '@supabase/supabase-js':{createClient:()=>db},
    '@/lib/credits/renderIntent':{getRenderIntent:async()=>({userId:user.id, quality:'cinematic_ai',cost:10})},
    '@/lib/credits/engineCost':{ normalizeQuality:x=>x },
    '@/lib/credits/composeHold':{settleComposeCreditHoldForRender:async()=>true},
    '@/lib/credits/refund':{refundRenderCredits:async ref=>{assert.equal(ref,'cinematic-um');devolver++; return 10}},
    '@/lib/cinematic/claim':{
      loadSettledCinematicClaimForRender:async()=>{log.push('credito');if(op.esperar)await op.esperar(600);return {ok:true,claim}},
      releaseCinematicClaim:async()=>{claim.status='released';return {ok:true}},
    },
    '@/lib/compose':{pollCreatomateRender:async()=>{log.push('poll');if(op.esperar)await op.esperar(900);return {status:'succeeded',url:mp4,exactDurationSeconds:15,durationSeconds:15}}},
    '@/lib/renderAssets':{persistRenderAssets:async a=>{copiar++; if(op.lento)await new Promise(r=>{liberarCopia=r});return {videoUrl:a.videoUrl}}},
    '@/lib/serverEvents':{writeServerEvent:async e=>{if(e.name.startsWith('content_'))avisos.push(e);return true}},
    '@/lib/cinematic/preDeliveryVision':{reviewBeforeDelivery:async()=>op.revisao?'wait':'skip'},
    '@/lib/cinematic/deliveryReview':{reviewDuration:()=>null,shortStandardCut:()=>!!op.curto},
    '@/lib/durationByEngine':{isSeedanceShortClaim:()=>true}, '@/lib/free15Gate':{FREE15_GATE_VERSION:'v'},
    '@/lib/free15GateServer':{runFree15Gate:async()=>({status:'passed',media:{url:op.juiz,durationSeconds:15}})},
    '@/lib/kling4TrialClaim':{kling4TrialFallbackPorFalaLonga:()=>false,kling4TrialFalaEncurtada:()=>false},
    '@/lib/copiaLimpa0712Server':{agendarGuardaDaCopiaLimpa0712(){}},
    '@/lib/pedidoCerto':{escolherTemaDoFilme:()=>({tema:'Tema'}),limparPreviaDoRoteiro:()=>''},
    '@/lib/scriptParser':{tituloDoTema:()=>null},'@/lib/library/nomeSemFalante2412':{nomeDoFilmeFalado:()=>null},
    '@/lib/cinematic/falaDosPersonagens2511':{falaEnviadaNoClaim2611:()=>false},
    '@/lib/regua95/contexto':{produtoDoVideo:()=>null},
    '@/lib/openai':{openai:{moderations:{create: async input=>{
      const quadro=input.input[0].image_url.url
      const leitura=quadro.startsWith(mp4)?op.final:op.novo
      if(leitura==='queda')throw Error('moderador indisponível')
      const sexual=leitura==='barra'&&quadro.endsWith('#3') ? 0.6 : leitura==='incompleto'&&quadro.endsWith('#3') ? null : 0.01
      return {results:[{category_scores:{sexual}}]}
    }}}},
  }
  for (const [,p] of fs.readFileSync(status,'utf8').matchAll(/from '(@\/lib\/[^']+)'/g)) {
    if (!['engineLabel','filmEngineUsed','velocidade2912','velocidade3011','posResposta','create/filmReturnTiming3012'].includes(p.slice(6))) mocks[p] ??= {}
  }
  const load = createOfflineLoader({ mocks, source:mutar, env:{...env,...(op.semChave?{OPENAI_API_KEY:''}:{})},
    globals:{
      Date:class extends Date {static now(){return tempo}}, AbortController,setTimeout,clearTimeout,
      console:{log(){},warn(){},error(...a){log.push(a.join(' '))}},
      [Symbol.for('@vercel/request-context')]:{get:()=>({waitUntil:p=>fundo.push(p)})},
      fetch:async (url,init)=>{
        assert.match(url,/^https:\/\/fal.run\/fal-ai\/workflow-utilities\/extract-nth-frame$/)
        const u=JSON.parse(init.body).video_url
        extracoes.push(u)
        if(op.esperar)await op.esperar(9319)
        const modo=u===mp4?op.final:op.novo
        if(modo==='erro')throw Error('offline')
        if(modo==='lento')await new Promise(r=>{liberar=r})
        return {ok:true,json:async()=>({images:Array.from({length:8},(_,i)=>({url:u+'#'+i}))})}
      },
    },
  })
  const req={headers:new Headers(),nextUrl:new URL('https://example.invalid/status?resume=1&rapido=1&topic=Tema')}
  const get=()=>load(status).GET(req,{params:{renderId:'r'}})
  const consultar=async()=>(await get()).body
  return {load,db,consultar,get,avisos,tabelas,extracoes,fundo,log, avancar:n=>{tempo+=n},
    liberar:()=>liberar(), concluir:()=>{liberarCopia();liberarMetrica({data:null})},
    get estornos(){return devolver},get copias(){return copiar}}
}
const novo='https://cdn.creatomate.com/novo'
const sem='sem_conferir_entregue'
const casos = [
  ['limpo',{},['done']],
  ['barrado',{final:'barra'},['failed','failed']],
  ['erro de extração',{final:'erro'},['processing']],
  ['sem chave',{semChave:true},['done']],
  ['falha curta',{final:'queda'},['processing','processing','done'],[[1000],[2000,'ok']]],
  ['falha prolongada',{final:'queda'},['processing','processing','done'],[[179999],[1]],sem],
  ['registro antigo',{cache:sem,final:'barra'},['done'],[],sem],
  ['arquivo trocado',{juiz:novo,novo:'barra'},['failed','failed']],
  ['limpo gravado',{cache:'limpo'},['done'],[],'limpo'],
  ['barrado gravado',{cache:'barrado'},['failed','failed'],[],'barrado'],
  ['leitura incompleta',{final:'incompleto'},['processing','done'],[[181000]],sem],
  ['falha e bloqueio',{final:'erro'},['processing','failed','failed'],[[5000,'barra']]],
  ['extração fora do ar',{final:'erro'},['processing','done'],[[181000]],sem],
  ['juiz mantém',{juiz:mp4},['done']],
  ['juiz mantém barrado',{juiz:mp4,final:'barra'},['failed','failed']],
  ['juiz troca por limpo',{juiz:novo,final:'barra',novo:'ok'},['done']],
  ['juiz troca com registro antigo',{juiz:novo,cache:sem,novo:'barra'},['failed','failed']],
  ['revisão pendente',{revisao:true},['processing']],
  ['duração insuficiente',{curto:true},['failed','failed']],
  ['final atrasado',{final:'lento'},['done']],
  ['juiz e queda prolongada',{juiz:mp4,final:'queda'},['processing','done'],[[180000]],sem],
]

async function respostas([nome,inicial,fases,passos=[],veredito],fonte){
  const op={...inicial}
  const m=mundo(op,fonte)
  const {idVeredito}=m.load(filtro).chavesDaNudez('film','r',mp4)
  if(op.cache)m.tabelas.events.push({id:idVeredito,name:'content_safety_video_checked',metadata:{veredito:op.cache}})
  const resultado=[]
  for(const [i,fase] of fases.entries()){
    const [ms,modo]=passos[i-1]??[0]
    m.avancar(ms)
    if(modo)op.final=modo
    const leitura=m.get()
    if(op.final==='lento'){
      await new Promise(r=>setImmediate(r))
      assert.equal(m.copias+m.tabelas.videos.length,0)
      m.liberar()
    }
    const {status:http,body}=await leitura
    await Promise.all(m.fundo)
    // Somente o relógio adicionado à resposta da V não existe na base.
    const {espera2912,...resposta}=body
    if(fonte===semMedida || fonte===originalDaBase)assert.ok(!Object.hasOwn(body,'espera2912'))
    assert.equal(resposta.phase,fase,nome+' consulta '+(i+1)+' '+JSON.stringify(resposta))
    if(fase==='done'){
      assert.equal(resposta.final_video_url,op.juiz??mp4)
      assert.equal(m.copias,1)
      assert.equal(m.tabelas.videos.length,1)
      assert.equal(resposta.video_id,video)
      if(!fonte)assert.ok(espera2912?.conferencia_ms>=0)
    }else{
      assert.equal(m.copias+m.tabelas.videos.length,0)
      assert.ok(!resposta.final_video_url)
      if(fase==='failed' && fases[i-1]!=='failed')
        assert.equal(resposta.failure_reason,op.curto?'cinematic_timeline_too_short':'content_safety_blocked')
    }
    assert.equal(m.estornos,fase==='failed'?1:0)
    const registros=m.tabelas.events.filter(e=>e.name?.startsWith('content_safety_video_'))
      .map(({id,name,metadata})=>({id,name,metadata}))
    resultado.push(structuredClone({http,resposta,registros,extracoes:m.extracoes,
      avisos:m.avisos,copias:m.copias,estornos:m.estornos,gravados:m.tabelas.videos.length}))
  }
  if(veredito)assert.equal(m.tabelas.events.find(e=>e.id===idVeredito)?.metadata.veredito,veredito,nome)
  if(op.semChave || (op.cache && !op.juiz))assert.equal(m.extracoes.length,0)
  else assert.ok(m.extracoes.includes(op.juiz??mp4),nome)
  return resultado
}

const referencias=new Map()
for(const caso of casos){
  const esperado=await respostas(caso,originalDaBase)
  const atual=await respostas(caso)
  assert.deepEqual(atual,esperado,caso[0])
  assert.deepEqual(await respostas(caso,semMedida),esperado,caso[0]+' sem medida')
  referencias.set(caso[0],esperado)
  console.log(caso[0],atual.map(r=>r.resposta.phase).join(' → '))
}
console.log(casos.length,'casos e', [...referencias.values()].flat().length,'respostas iguais à base com e sem medida')

// Cada alteração é aplicada só ao código local. O teste precisa detectar a
// divergência de comportamento, inclusive a que deixa um filme preso.
const mutacoes=[
  ['barrado',status,'const nudez = await portaoDeNudez(', "const nudez = {acao:'entrega',veredito:'limpo'} ?? await portaoDeNudez("],
  ['barrado',status,'; break entregaDoArquivo }','; return NextResponse.json({ phase:"done", final_video_url:state.url }) }'],
  ['arquivo trocado',status,'url: gate.media.url','url: state.url'],
  ['leitura incompleta',politica,'NUDEZ_FRACAO_LIDA = 1','NUDEZ_FRACAO_LIDA = 0.75'],
  ['sem chave',filtro,"acao: 'entrega', veredito: 'sem_chave'","acao: 'espera', veredito: 'sem_chave'"],
  ['falha prolongada',status,"if (nudez.acao === 'espera')","if (nudez.acao === 'espera' || nudez.veredito === 'sem_conferir_entregue')"],
  ['falha prolongada',filtro,'if (esperouDemais(primeira, agora()))','if (false)'],
  ['falha curta',filtro,'if (esperouDemais(primeira, agora()))','if (true)'],
  ['registro antigo',filtro,'if (ja) return','if (ja && ja !== "sem_conferir_entregue") return'],
]
for(const [nome,path,de,para] of mutacoes){
  let alterou=false
  await assert.rejects(async()=>{
    const atual=await respostas(casos.find(c=>c[0]===nome),(f,t)=>{
      if(f!==path)return t
      const s=t.replace(de,para)
      alterou=s!==t
      return s
    })
    assert.deepEqual(atual,referencias.get(nome))
  },{name:'AssertionError'},de)
  assert.ok(alterou,de)
}
console.log(mutacoes.length,'contraprovas rejeitadas')
{
  const m=mundo({lento:true})
  const r=await Promise.race([m.consultar(),new Promise((_,falhar)=>setTimeout(()=>falhar(Error('bloqueou na cópia ou métrica')),2000).unref())])
  assert.equal(r.phase,'done',JSON.stringify(m.log))
  assert.equal(r.espera2912.copia_adiada,true)
  assert.ok(m.log.indexOf('poll')<m.log.indexOf('credito'))
  m.concluir()
  await Promise.all(m.fundo)
  const off=mundo({},(f,t)=>f==='lib/velocidade2912.ts'?t.replace('entrega: true','entrega: false'):t)
  assert.equal((await off.consultar()).phase,'done')
  assert.deepEqual(off.log.slice(0,2),['credito','poll'])
}
// A resposta não pode depender do envio da telemetria. Recarregar a mesma aba,
// duas abas com o mesmo vídeo, evento adulterado e tentativa de misturar contas.
{
  const session=new Map(), tabelas={events:[],videos:[{id:video,user_id:user.id}]}
  const db=bancoDoFilme(tabelas)
  let agora=10000
  const load=createOfflineLoader({env,globals:{setTimeout,clearTimeout,Headers,Date:class extends Date {static now(){return agora}},
    sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)}},
    mocks:{'next/server':next,'@/lib/supabase/server':{createClient:()=>db},'@supabase/supabase-js':{createClient:()=>db}}})
  const lib=load('lib/esperaDoFilme2912.ts')
  assert.equal(lib.intervalo2912(2500,'composing',600),1900)
  assert.equal(lib.intervalo2912(2500,'composing',5000),1000)
  assert.equal(lib.intervalo2912(2500,'processing',5000),2500)
  assert.equal(lib.intervalo2912(5000,'composing',5000),5000)
  const clique=lib.espera2912('id',agora,'studio')
  clique.roteiro(13000,6000)
  clique.analise(11000,9000)
  agora+=20000
  clique.pediu('pt',15)
  const rota=lib.medirRota2912()
  agora+=800
  rota.fim('entrada')
  agora+=1400
  rota.envio()
  agora+=200
  rota.envio()
  rota.aceito()
  agora+=125
  clique.recebido({...rota.resposta().espera2912,prompt:'SIGILO'})
  agora+=65000
  clique.filmado()
  clique.montando()
  const inicio=agora
  agora+=36000
  const aceite=agora
  const montagem=lib.montagem2912({musica_ms:35000,envio_creatomate_ms:250},inicio,agora,{motivo_musica:'sem_job',musica:'sem'})
  clique.montado('r',montagem.espera2912)
  await new Promise(r=>setTimeout(r,5))
  assert.ok(!JSON.stringify([...session]).includes('SIGILO'))
  assert.equal(lib.retomarEspera2912('id','errado'),null)
  const volta=lib.retomarEspera2912('id','r')
  assert.ok(volta)
  const eventos=[]
  for(const t of [clique,volta]){
    t.consulta('r',{pronto:aceite+21000,conferencia_ms:9500,nudez_ms:9319},1900)
    t.consulta('r',{pronto:aceite+33000,conferencia_ms:10,gravacao_ms:260,copia_adiada:true},100)
    agora=aceite+34000
    t.pronto('r',video,'omni')
    agora+=600
    const antes=eventos.length
    const registrar=(...args)=>{
      eventos.push(args)
      if(t===clique)throw Error('sem rede')
      return new Promise(()=>{}) // a segunda aba nunca recebe resposta
    }
    t.tela('outro',video,registrar)
    assert.equal(t.tela('r',video,registrar),undefined)
    t.tela('r',video,registrar)
    assert.equal(eventos.length,antes,'o envio precisa ficar fora da chamada do player')
    await Promise.resolve()
  }
  assert.equal(eventos.length,2)
  const [nome,dados]=eventos[0]
  assert.equal(nome,'espera_do_filme_2912')
  assert.deepEqual(eventos[1][1],dados)
  for(const [k,v] of Object.entries({render_ms:21000,intervalo_consulta_ms:1900,nudez_ms:9319,conferencia_ms:9510,
    rota_entrada_ms:800,ate_envio_ms:2200,rota_envio_ms:200,rota_liquidacao_ms:125,rota_ms:2525,script_ms:6000,
    musica_ms:35000,motivo_musica:'sem_job',envio_creatomate_ms:250,lingua:'pt',duracao:15,motor:'omni',
    analise_ms:11000,pedido_ms:20000,camera_ms:65000,montagem_ms:36000,player_ms:600,na_tela_ms:agora-10000}))assert.equal(dados[k],v,k)
  const post=async metadata=>(await load('app/api/events/route.ts').POST({headers:new Headers(),nextUrl:new URL('https://example.invalid/api/events'),
    json:async()=>({name:nome,metadata:{...metadata,roteiro:'SIGILO'},session_id:'SIGILO',path:'SIGILO'})})).body
  assert.equal((await post(eventos[0][1])).stored,true)
  assert.equal((await post({...eventos[1][1],na_tela_ms:999999})).stored,true)
  assert.equal((await post({...dados,video_id:user.id})).stored,false)
  assert.equal(tabelas.events.length,1)
  assert.ok(!JSON.stringify(tabelas.events).includes('SIGILO'))
  const gravado=tabelas.events[0].metadata
  assert.equal(gravado.na_tela_ms,agora-10000)
  assert.deepEqual(gravado,structuredClone(dados))
  for(const [k,v] of Object.entries(gravado)){
    if(k.endsWith('_ms')||k==='duracao')assert.ok(Number.isInteger(v)&&v>=0,k)
    else assert.equal(v,({video_id:video,origem:'studio',lingua:'pt',motor:'omni',motivo_musica:'sem_job',copia_adiada:true})[k],k)
  }
  const outro='33333333-3333-4333-8333-333333333333'
  tabelas.videos.push({id:outro,user_id:user.id})
  assert.equal((await post({...dados,video_id:outro})).stored,true)
  assert.equal(tabelas.events.length,2)
  console.log('Evento único, dono, privacidade, retomada, relógio, cópia e erros OK')
}

// Serviço de duração programada. Um relógio isolado por cenário. As promessas
// de fundo não entram no tempo até a resposta.
async function simular(acao) {
  let agora=0, fim=false, fila=[]
  const esperar=ms=>new Promise(ok=>fila.push({quando:agora+ms,ok}))
  const resultado=acao(esperar).finally(()=>{fim=true})
  while (!fim) {
    await new Promise(ok=>setImmediate(ok))
    if (fim) break
    const p=fila.sort((a,b)=>a.quando-b.quando).shift()
    assert.ok(p,'espera sem fonte')
    agora=p.quando
    p.ok()
  }
  await resultado
  return agora
}
for(const base of [true,false]){
  const ms=await simular(async esperar=>{
    const m=mundo({esperar},base?originalDaBase:undefined)
    const r=await m.consultar()
    assert.equal(r.phase,'done',JSON.stringify(m.log))
  })
  assert.equal(ms,base?11419:10219)
  console.log('GET do MP4 aprovado, serviços simulados',base?'base':'V',ms)
}
const rota=fs.readFileSync('app/api/generate-video-cinematic/route.ts','utf8')
const trecho=(de,ate)=>{
  const i=rota.indexOf(de),j=rota.indexOf(ate,i)
  assert.ok(i>0&&j>i)
  return rota.slice(i,j)
}
const traducao=trecho('let traducao2912:', 'if (narrationLanguage.switched)')+
  trecho('if (velocidade2912.rota && seedanceShortFilm','const descricoesDasSecoesK4:')+
  'await esperar(6000);'+trecho('const historia = await contextoDoFiltro(comVocabularioDoLugar(', 'const cenarioRemovido:')+'return historia'
for(const ligada of [false,true]){
  let chamadas=0
  const ms=await simular(async esperar=>{
    const texto=await vm.runInNewContext(ts.transpile('(async()=>{'+traducao+'})()', {target:ts.ScriptTarget.ES2022}),{
      velocidade2912:{rota:ligada}, seedanceShortFilm:true, verbatim:true, hollywoodPath:false, precisaTraducao:()=>true,
      traduzirAssunto:async t=>{chamadas++;assert.equal(t,'tema fala');await esperar(2000);return {ms:2000,nomes:[]}},
      esperar, vocabularioDoAssunto:()=> 'contexto',ctxDespacho:()=>({}),prompt:'tema',scenes:[{voiceover:'fala'}],
      narrationLanguage:{language:'pt'},comVocabularioDoLugar:t=>t,
    })
    assert.equal(texto,'tema fala contexto')
  })
  assert.equal(chamadas,1)
  assert.equal(ms,ligada?6000:8000)
  console.log('Descrições e tradução simuladas',ligada?'V':'off',ms)
}
