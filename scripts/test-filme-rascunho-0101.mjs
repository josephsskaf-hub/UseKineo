import assert from 'node:assert/strict'
import ts from 'typescript'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const secret='offline', userId='00000000-0000-4000-8000-000000000001', generationId='00000000-0000-4000-8000-000000000002'
const gem='google/gemini-omni-flash/v1.2/text-to-video'
const entrada={duration:15,prompt:'A boat on the lake',resolution:'720p',aspect_ratio:'9:16'}
const url=id=>'https://v3.fal.media/'+id+'.mp4'
const arquivo='lib/cinematic/rascunho0101.ts'
const t0=Date.parse('2027-01-01T12:00:00Z'),iso=new Date(t0).toISOString()
const read=f=>readFileSync(f,'utf8').replaceAll('\r\n','\n')
const simple=x=>JSON.parse(JSON.stringify(x))

function mundo(opts={},mutante) {
  let now=t0,email,entregas=0
  const jobs=[],custos=[],events=[],args={secret,userId,generationId}
  const db={
    async rpc(nome,params){ custos.push([nome,params]);return {data:{code:'ok'}} },
    from(table) {
      const filters=[]
      let patch,insert,remover,one=false
      const q={
        select:()=>q, update(v){patch=v;return q}, insert(v){insert=v;return q},delete(){remover=true;return q},
        eq(k,v){filters.push(r=>k.split('->>').reduce((o,l)=>o?.[l],r)===v);return q},
        in(k,a){filters.push(r=>a.includes(r[k]));return q},order:()=>q,limit:()=>q,
        maybeSingle(){one=true;return q},
        then(ok,fail) {
          try {
            const rows=table==='events'?events:table==='profiles'?[{email,id:userId}]:table==='credit_debits'?[{render_id:'paid',refunded_at:null}]:[]
            const hits=rows.filter(r=>filters.every(fn=>fn(r)))
            if(patch) hits.forEach(r=>Object.assign(r,structuredClone(patch)))
            if(remover) hits.forEach(r=>rows.splice(rows.indexOf(r),1))
            if(insert){
              if(rows.some(r=>r.id===insert.id))return ok({error:{code:'23505'}})
              rows.push(structuredClone(insert))
            }
            ok({data:structuredClone(one?hits[0]??null:hits)})
          } catch(e){fail(e)}
        },
      }
      return q
    },
  }
  args.db=db
  const fake=async (path,init)=>{
    if(path.endsWith('/loudnorm')){
      assert.equal(JSON.parse(init.body).audio_url,url('up'))
      return Response.json({audio:{url:url('nivel')},summary:{input_integrated:-32,input_true_peak:-10,output_integrated:-15,output_true_peak:-2}})
    }
    if(init.method==='POST'){
      jobs.push([path,JSON.parse(init.body)])
      if(path.includes('trim-video') && opts.pausa) await opts.pausa
      if(path.includes('trim-video'))return Response.json({video:{url:url('trim')}},{status:opts.trim?422:200})
      if(path.includes('/upscale'))return Response.json({request_id:'up'},{status:opts.recusa?422:200})
      return Response.json({request_id:'g2'})
    }
    const id=path.includes('/requests/up')?'up':'g1'
    if(path.endsWith('/status'))return Response.json({request_id:id,status:id==='up'?opts.status??'IN_PROGRESS':'COMPLETED'})
    if(opts.tardia) now+=2000
    return Response.json({video:{url:url(id)}})
  }
  const load=createOfflineLoader({
    evaluationTimeoutMs:60000,
    env:{FAL_KEY:'offline',CRON_SECRET:secret,SUPABASE_SERVICE_ROLE_KEY:secret,NEXT_PUBLIC_SUPABASE_URL:'https://db.invalid'},
    globals:{Date:class extends Date{static now(){return now}},fetch:fake,AbortController,AbortSignal,clearTimeout,setTimeout},
    source(f,s){
      if(f==='lib/cinematic/claim.ts') return s+'\nexport const teste={withSignature,metadataForClaim}'
      if(f===arquivo && mutante){assert.ok(s.includes(mutante[0]));return s.replace(...mutante)}
      return s
    },
    mocks:{
      'next/server':{NextResponse:Response,NextRequest:Request},
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:userId,email}}})}})},
      '@supabase/supabase-js':{createClient:()=>db},'@fal-ai/client':{fal:{}},
      '@/lib/safety/videoNudity':{conferirNudezDoVideo:async()=>({veredito:opts.filtro??'limpo'})},
      '@/lib/serverEvents':{writeServerEvent:async()=>true},'@/lib/falAlert':{},
      '@/lib/credits/refund':{refundRenderCredits:()=>assert.fail('estorno')},
      '@/lib/kling4PaidAsyncStatus':{kling4PaidMarker:()=>null},
      '@/lib/cinematic/falaPerdida2412':{filmeParadoSemFala2412:()=>false},
      '@/lib/cinematic/sceneRecovery':{sceneRetryPollIdsMatch:()=>false},'@/lib/cinematic/sceneFailureFinalizer':{},
      '@/lib/kling4TrialFallback':{ensureKling4TrialFallback:()=>assert.fail('reserva indevida')},
      '@/lib/cinematic/filme15sSemH30212Server':{reservarKling4DaPorta0212:async()=>({ok:true})},
      '@/app/api/cron/finish-stranded-renders/route':{GET:async req=>{
        assert.equal(load('@/lib/cinematic/resgate3112').alvos3112.get(req).generationId,generationId)
        entregas++
      }},
    },
  })
  email=load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
  const mod=load(arquivo),c=load('@/lib/cinematic/claim')
  const m={version:'kling4_trial_2810',engine_used:'kling4',som_de_cena_0101:true,motor_do_clipe:'gemini_omni_flash',cost_usd:2.355,country:'BR',
    original_request_id:'g1',submitted_at:iso,kling4_reserva:{model:'kling/v4/text-to-video',input:entrada},motor_2912:{primeiro:'g1',conta:true}}
  const plano=mod.preparar0101(email)
  plano.marcar(m)
  const response={generationId,casa_2612:true,quality:'cinematic_ai',duration:15,aspect:'9:16',fal_request_ids:['g1'],fal_model:gem,fal_models:[gem],
    scene_fal_inputs:[entrada],terminal_failed_jobs:[],kling4_trial:m}
  const claim=c.teste.withSignature(secret,{id:c.cinematicClaimId(userId,generationId),userId,generationId,status:'settled',fingerprint:'a'.repeat(64),
    creditCost:1,quality:'cinematic_ai',engine:'seedance',falRequestIds:['g1'],falModels:[gem],authorizedCompletedUrls:[null],
    response,responseHash:c.cinematicValueHash(response),resolutionReason:'provider_submitted_and_debited',resolutionReference:'paid',
    startedAt:iso,completedAt:iso,resolvedAt:iso})
  events.push({id:claim.id,name:c.CINEMATIC_CLAIM_EVENT,user_id:userId,path:c.CINEMATIC_CLAIM_PATH,session_id:generationId,metadata:c.teste.metadataForClaim(claim),created_at:iso})
  now+=35000
  const ler=async()=>{const r=await c.loadVerifiedCinematicClaim(args);assert.ok(r.ok && r.claim,r.error);return r.claim}
  const consultar=async()=>{
    const {GET}=load('app/api/cinematic-clip-status/route.ts')
    const r=await GET({nextUrl:new URL('https://offline.invalid/?generationId='+generationId+'&ids='+encodeURIComponent('["g1"]'))})
    return r.json()
  }
  const andar=async original=>load('@/lib/kling4TrialAsyncStatus').advanceKling4TrialStatus({...args,claim:original??await ler()})
  return {plano,mod,load,events,custos,args,email,jobs,consultar,andar,ler,tempo:ms=>{now+=ms},entregas:()=>entregas}
}

async function fluxo(mutante){
  const opts={}
  const w=mundo(opts,mutante),c=await w.ler()
  await Promise.all([w.andar(c),w.andar(c)])
  assert.equal(w.jobs.length,2,'um corte e uma ampliação')
  assert.deepEqual(w.jobs[0][1],{video_url:url('g1'),start_time:0,end_time:14.95})
  assert.deepEqual(w.jobs[1][1],{video_url:url('trim'),resolution:'720p'})
  const hook=new URL(w.jobs[1][0]).searchParams.get('fal_webhook')
  assert.equal(w.load('@/lib/cinematic/aviso3112').identificar3112(new URL(hook).searchParams).claim,c.id)
  const salvo=await w.ler()
  assert.ok(w.load('@/lib/cinematic/resgate3112').pedidoAtual(salvo,'up'))
  assert.equal(salvo.authorizedCompletedUrls[0],null)
  assert.equal(salvo.response.scene_fal_inputs[0].resolution,'720p')
  for(let i=0;i<2;i++){
    const j=await w.consultar()
    assert.equal(j.pending,true)
    assert.equal(j.rascunho_0101,url('g1'),'retomada')
    assert.equal(j.allDone,false)
  }
  assert.equal(w.jobs.length,2)
  opts.status='COMPLETED'
  w.tempo(47500)
  const final=await w.andar()
  assert.equal(final.url,url('up'))
  assert.match(w.jobs[1][0],/google\/gemini-omni-flash\/v1\.2\/upscale\?/)
  const assinado=await w.ler()
  assert.equal(assinado.falModels[0],gem)
  const {clipeComSom0101,iniciarSom0101}=w.load('@/lib/cinematic/somDeCena0101')
  const clipe=clipeComSom0101(assinado,[url('up')])
  assert.equal(clipe,url('up'))
  assert.equal(clipeComSom0101(assinado,[url('g1')]),null)
  for(const segundos of [14.95,14.6]){
    const incluir=iniciarSom0101({clipe,userId,generationId,
      contar:async origem=>{assert.equal(origem,url('up'));return 0},
      guardar:async ({origem})=>{assert.equal(origem,url('nivel'));return {url:url('som'),segundos}}})
    const fonte={elements:[{type:'video',source:clipe,time:0,duration:15,volume:'0%'},{type:'audio',track:4,source:url('voz')}]}
    const resultado=await incluir(fonte)
    assert.equal(resultado.motivo,segundos===14.95?'limpo':'arquivo')
    assert.equal(fonte.elements.find(e=>e.track===16)?.source,segundos===14.95?url('som'):undefined)
  }
  assert.equal((await w.ler()).authorizedCompletedUrls[0],url('up'))
  assert.equal(w.custos.length,1)
  assert.equal(w.custos[0][1].p_result,'omni_0101')
  assert.equal(w.load('@/lib/kling4TrialBudget').seloDoFilmeGratis2511(final.claim.response.kling4_trial,{engine_used:'kling4'}).cost_usd,1.04)
  const iniciou=new Date(t0+82500).toISOString()
  w.tempo(20000)
  await w.mod.medir0101(w.args.db,final.claim,iniciou)
  await w.mod.medir0101(w.args.db,final.claim,iniciou)
  const medidos=w.events.filter(r=>r.name==='rascunho_0101')
  assert.equal(medidos.length,1)
  assert.equal(medidos[0].metadata.montagem_ms,20000)
  assert.equal(medidos[0].metadata.caminho,'final')
}
async function queda(opts,mutante){
  const w=mundo(opts,mutante)
  await w.andar()
  w.tempo(opts.tardia?99000:opts.status?50000:100000)
  const final=await w.andar()
  assert.equal(final.url,url('g1'),'prazo e falha')
  assert.equal(w.mod.estado0101(final.claim).saiu_do_rascunho,true)
  opts.status='COMPLETED'
  assert.equal((await w.andar()).url,url('g1'))
  assert.equal(w.custos.length,1)
}
async function filtro(mutante){
  for(const valor of ['barrado','sem_conferir']){
    const w=mundo({filtro:valor},mutante)
    await w.andar()
    assert.equal((await w.consultar()).rascunho_0101,undefined,'filtro')
  }
}
async function reserva(){
  const w=mundo(),mod=w.load('@/lib/cinematic/geminiNaEsteiraAsync2511')
  const pollGemini=async id=>id==='g1'?{status:'failed',erro:'http_503',url:null}:{status:'done',url:url(id),erro:null}
  const andar=async()=>mod.avancarGemini2511({...w.args,claim:await w.ler()},{pollGemini,cancelGemini:async()=>true})
  assert.equal((await andar()).kind,'pending')
  w.tempo(26000)
  assert.equal((await andar()).kind,'pending')
  assert.equal(w.jobs.length,1)
  assert.equal(w.jobs[0][1].resolution,'720p')
  const pronto=await andar()
  assert.equal(pronto.url,url('g2'))
  assert.equal(w.jobs.length,1)
  await w.mod.medir0101(w.args.db,pronto.claim,iso)
  assert.equal(w.events.at(-1).metadata.caminho,'reserva')
}
async function bytes(){
  const w=mundo()
  assert.equal(w.mod.preparar0101(w.email,'off'),undefined)
  const cliente=w.mod.preparar0101('outside@example.invalid')
  assert.equal(cliente,undefined)
  const original=execFileSync('git',['show','d660b6542:lib/cinematic/geminiNaEsteira2511.ts'],{encoding:'utf8'})
  const base=createOfflineLoader({globals:{AbortSignal},source:(f,s)=>f.endsWith('/geminiNaEsteira2511.ts')?original:s})
  async function post(load,plano){
    let bytes
    await load('@/lib/cinematic/geminiNaEsteira2511').submitGeminiTrialVideo(plano?plano.entrada(entrada):entrada,{apiKey:'offline',fetchImpl:async(u,i)=>{
      bytes=[u,i.body];return Response.json({request_id:'g1'})
    }},gem)
    return bytes
  }
  assert.deepEqual(await post(w.load,cliente),await post(base))
  assert.deepEqual(JSON.parse((await post(w.load,w.plano))[1]),{...entrada,resolution:'360p'})
  assert.equal(entrada.resolution,'720p')
}
function tela(emenda){
  const eventos=[],cache=new Map()
  const componente='components/fluxoA/Espera3112.tsx'
  const hook=fn=>typeof fn==='function'?fn():fn
  const jsx=(type,props)=>({type,props})
  const load=createOfflineLoader({mocks:{
    'react/jsx-runtime':{jsx,jsxs:jsx},
    react:{useState:v=>[hook(v),()=>{}],useMemo:hook,useRef:current=>({current}),useCallback:f=>f,useEffect(){},useLayoutEffect(){}},
    '@/lib/analytics':{trackClosedEvent:(...x)=>eventos.push(x)},
    './useFluxoCopy':{useFluxoCopy:()=>x=>x},'./espera3112.css':{},'@/lib/growth/fotosDaEspera2712':{},
    '@/lib/storyboard3112':{storyboard3112:()=>[],middleCards3112:()=>null},
  },source:(f,s)=>f===componente && emenda?s.replace(...emenda):s,
  globals:{document:{hidden:false},sessionStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)}}})
  const {Espera3112}=load(componente)
  const wait={id:generationId,duration:15,script:'Hello',motor:'omni',retry:false,sent:true,
    draft:url('g1'),voice:{geracao:generationId,url:url('voice'),palavras:[],duracao:14}}
  function render(){
    const tags=[]
    const visit=node=>{
      if(Array.isArray(node))return node.forEach(visit)
      if(node?.type){tags.push(node);visit(node.props.children)}
    }
    visit(Espera3112({wait,photos:[],surface:'film'}))
    assert.equal(tags.some(t=>t.props.download||t.props.controls),false)
    assert.ok(tags.some(t=>t.props.children==='Your first cut. We are finishing it in full quality.'))
    assert.ok(tags.some(t=>t.props.className==='ew-time'))
    assert.ok(tags.some(t=>t.type==='audio' && t.props.src===url('voice')))
    return tags.find(t=>t.type==='video').props
  }
  const v=render()
  assert.equal(v.src,url('g1'))
  v.onTimeUpdate({currentTarget:{currentTime:4.99}})
  assert.equal(eventos.length,0,'cinco segundos')
  v.onTimeUpdate({currentTarget:{currentTime:5}})
  render().onTimeUpdate({currentTarget:{currentTime:6}})
  assert.deepEqual(eventos.map(x=>x[0]),['rascunho_visto_0101'])
}

async function porta(){
  const w=mundo()
  const gen=read('app/api/generate-video-cinematic/route.ts')
  const trecho=gen.slice(gen.indexOf('      const usarTomada3112'),gen.indexOf('      const viaVidu = async'))
  const code=ts.transpile('return (async()=>{let tentativa0101;'+trecho+';const prompt=tomada3112(texto);return entrada0101({...entrada,prompt})})()',
    {module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022})
  const base={user:{email:w.email},entrada,disputa2912:true,hd1080_2412:false,estrelaAtiva:false,
    filmCompleteId:null,seriesParentVideoId0612:null,kidsPedidoAdmitido:false,faladoPedido2511:false,
    pistasAutor3112:[],cenaAutor3112:{lugar:'the lake'},umaTomada3112:w.load('@/lib/cinematic/cenaDoRoteirista3112').umaTomada3112,
    require:w.load,texto:['15-second vertical 9:16 film, 3 shots with hard cuts. The provided image is the first frame of shot 1.'+' Every hard cut advances the action.'.repeat(30),
      ...['0-6','6-10','10-15'].map((s,i)=>s+' s (shot '+(i+1)+', hard cut): A boat crosses the lake.')].join('\n')}
  const go=over=>Function(...Object.keys(base),code)(...Object.values({...base,...over}))
  assert.equal((await go({})).resolution,'360p')
  for(const over of [{user:{email:'outside@example.invalid'}},{faladoPedido2511:true},{kidsPedidoAdmitido:true},
    {estrelaAtiva:true},{seriesParentVideoId0612:'serie'},{entrada:{...entrada,duration:30}},{hd1080_2412:true},
    {texto:'no shot'},{cenaAutor3112:null},{disputa2912:false}])assert.equal((await go(over)).resolution,'720p')
}
tela()
assert.throws(()=>tela(['v.currentTime < 5','v.currentTime < 4']),/cinco segundos/)
await porta()
console.log('OK espera, narração, 5 segundos, recarga, tomada única e exclusões')
await bytes()
console.log('OK envio e cliente byte a byte')
await fluxo()
let soltar
const cortando=mundo({pausa:new Promise(resolve=>{soltar=resolve})})
const iniciado=cortando.andar()
await new Promise(resolve=>setImmediate(resolve))
const retomada=await cortando.consultar()
assert.equal(retomada.rascunho_0101,url('g1'),'a espera não depende do corte')
assert.equal(cortando.jobs.length,1)
soltar()
await iniciado
console.log('OK concorrência, recarga, consulta do dono, assinatura, montagem e medição única')
for(const op of [{trim:true},{recusa:true},{status:'FAILED'},{},{tardia:true,status:'COMPLETED'}])await queda(op)
await filtro()
await reserva()
console.log('OK falhas, prazo, aviso tardio, filtro e reenvio 720p')
const fechado=mundo()
await fechado.load('@/lib/cinematic/vigiaMotor2912').vigiaMotor2912(fechado.args,t0,async ms=>fechado.tempo(ms))
assert.equal(fechado.entregas(),1)
assert.equal(fechado.mod.estado0101(await fechado.ler()).saiu_do_rascunho,true)
console.log('OK aba fechada, vigia acorda a montagem')
await assert.rejects(()=>fluxo(['if (!dono?.ok) return esperar()', 'if (!dono?.ok) dono.claim = claim']),/um corte e uma ampliação/)
await assert.rejects(()=>queda({tardia:true,status:'COMPLETED'},['fim < estado.pronto! + PRAZO_0101','true']),/prazo e falha/)
await assert.rejects(()=>filtro(['e?.limpo && daFal(e.clipe)','e && daFal(e.clipe)']),/filtro/)
console.log('OK 3 mutantes mortos')
async function ponta(){
  const {pedirFilme}=await import('./test-support/rota-do-filme-2412.mjs')
  const mesmaSala='a narrow flower shop with a bare brick wall behind the counter, under warm ceiling bulbs'
  const ator='The old boxer, gray-haired and broad-shouldered in a green apron'
  const texto=[
    ['HOOK',ator+', grips stems beside a bucket','The old boxer arranges every stem in his shop with both fists closed.'],
    ['MICRO REWARD 1','The same old boxer ducks and raises his fists in front of his face','He ducks as the shop bell rings and raises his hands to his face.'],
    ['PAYOFF','A slim gray-haired man in a red coat enters from the side, offering his cheek to the boxer','His old rival steps in and offers his cheek for a soft tap.'],
  ].map(([k,v,s])=>k+': [Pexels: '+v+', '+mesmaSala+'] '+s).join('\n\n')
  const gravar=async email=>{
    const r=await pedirFilme({email,script:texto,idea:'An old boxer with a secret',segundosDaVoz:14,
      corpo:{script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:false,dialogue_idea:null,look:'photoreal',look_source:'create_film'},
      iaAntes:(t,p)=>{
        if(p.response_format?.json_schema?.name==='abertura_3112')return JSON.stringify({main:ator,kind:'human',gender:'man'})
        if(t.includes('return its CAST'))return '{"protagonist":null,"supporting":[],"places_and_orgs":[]}'
        if(t.includes('props master of a short film'))return '{"object":null}'
        if(t.includes('continuity supervisor'))return '{"scenes":[]}'
        if(t.includes('You are the casting director'))return '{"characters":[]}'
      }})
    assert.equal(r.status,200)
    const cena=r.pedidos.find(p=>p.url.includes('queue.fal.run/google/gemini'))
    const corpo=typeof cena?.corpo==='string'?JSON.parse(cena.corpo):cena?.corpo
    assert.match(corpo.prompt,/ONE single continuous shot/)
    return [corpo,r.claim.find(x=>x.name==='cinematic_submission_claim').metadata.response]
  }
  const [casa,nascimento]=await gravar(mundo().email)
  assert.equal(casa.resolution,'360p')
  assert.equal(nascimento.kling4_trial.som_de_cena_0101,true)
  assert.ok(casa.prompt.includes(mundo().load('@/lib/cinematic/pedidoSomDeCena0101').PEDIDO_SOM_0101))
  assert.equal(nascimento.scene_fal_inputs[0].prompt,casa.prompt)
  assert.equal(nascimento.scene_fal_inputs[0].resolution,'720p')
  assert.ok(nascimento.kling4_trial.motor_2912.rascunho_0101)
  const [fora,pedido]=await gravar('cliente@example.org')
  assert.equal(fora.resolution,'720p')
  assert.equal(pedido.kling4_trial.motor_2912?.rascunho_0101,undefined)
}
await ponta()
console.log('OK rota de geração com conta interna e externa')

