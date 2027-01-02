import { tetoFolgado0201 } from './test-support/reservas-envio-0201.mjs'
import { modoRascunho, provarRascunho } from './test-support/rascunho-todos-0101.mjs'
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
  let now=t0,email,entregas=0,ups=0
  const {ordem,mock}=tetoFolgado0201()
  const leituras=[],filtros=[]
  const original=opts.original??entrada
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
            if(opts.etapas && hits.length && patch?.metadata?.response?.kling4_trial?.motor_2912?.rascunho_0101?.revisao)
              opts.etapas.push(structuredClone(patch.metadata))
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
      if(!path.includes('trim-video') && !path.includes('/upscale'))ordem.push('POST')
      if(path.includes('trim-video') && opts.pausa) await opts.pausa
      if(path.includes('trim-video'))return Response.json({video:{url:url('trim')}},{status:opts.trim?422:200})
      if(path.includes('/upscale') && opts.recusas?.length){
        const status=opts.recusas.shift()
        if(status===0) throw Error('sem recibo')
        return Response.json({}, {status,headers:{'retry-after':opts.aguardar??'1'}})
      }
      if(path.includes('/upscale'))return Response.json({request_id:++ups===1?'up':'up2'},{status:opts.recusa||ups===2&&opts.recusa2?422:200})
      if(opts.semRecibo)throw Error('sem recibo')
      return Response.json({request_id:'g2'})
    }
    const id=path.split('/requests/')[1].split('/')[0]
    if(path.endsWith('/status'))return Response.json({request_id:id,status:opts[id]??(id==='up'?opts.status??'IN_PROGRESS':'COMPLETED')})
    if(opts.tardia) now+=2000
    return Response.json({video:{url:url(id)}})
  }
  const load=createOfflineLoader({
    evaluationTimeoutMs:60000,
    env:{FAL_KEY:'offline',CRON_SECRET:secret,SUPABASE_SERVICE_ROLE_KEY:secret,NEXT_PUBLIC_SUPABASE_URL:'https://db.invalid'},
    globals:{Date:class extends Date{static now(){return now}},fetch:fake,AbortController,AbortSignal,clearTimeout,setTimeout},
    source(f,s){
      if(f==='lib/cinematic/regrava0101.ts' && opts.troca){assert.ok(s.includes(opts.troca[0]));return s.replace(...opts.troca)}
      if(f===arquivo && opts.off)return s.replace("REGRAVA_0101: Modo = 'internal'","REGRAVA_0101: Modo = 'off'")
      if(f==='lib/cinematic/claim.ts') return s+'\nexport const teste={withSignature,metadataForClaim}'
      if(f===arquivo && mutante){assert.ok(s.includes(mutante[0]));return s.replace(...mutante)}
      return s
    },
    mocks:{
      '@/lib/limiteCampanha3012':mock,
      ...(opts.adiar && {'@/lib/posResposta':{waitUntilDaRequisicao:()=>opts.adiar}}),
      'next/server':{NextResponse:Response,NextRequest:Request},
      '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:{id:userId,email}}})}})},
      '@supabase/supabase-js':{createClient:()=>db},'@fal-ai/client':{fal:{}},
      '@/lib/safety/videoNudity':{conferirNudezDoVideo:async u=>{filtros.push(u);return {veredito:(u===url('g2')?opts.filtro2:opts.filtro)??'limpo'}}},
      ...(opts.cena && {'./conferente0101':{...createOfflineLoader()('lib/cinematic/conferente0101.ts'),
        conferirClipe0101:async ({clipe,roteiro})=>{
          leituras.push([clipe,roteiro,filtros.includes(clipe)])
          if(opts.suspender)await opts.suspender
          const motivo=clipe===url('g1')?opts.primeira??'defeito_grave':opts.segunda??'limpo'
          if(motivo==='falhou')throw Error('fora')
          return motivo==='defeito_grave'?{motivo,veredito:'regrava',ms:24000,usd:0.06,
            correcao:' CORRECTION FROM THE LAST TAKE: The suitcase stays rigid.',
            achados:[{tipo:'objeto_some_ou_muda',vi:'privado',quando:5}]}:
            {motivo,veredito:'segue',ms:27000,usd:0.06,achados:[],correcao:null}
        }}}),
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
  email=opts.email??load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
  const mod=load(arquivo),c=load('@/lib/cinematic/claim')
  const m={version:'kling4_trial_2810',engine_used:'kling4',som_de_cena_0101:true,motor_do_clipe:'gemini_omni_flash',cost_usd:2.355,country:'BR',
    original_request_id:'g1',submitted_at:iso,kling4_reserva:{model:'kling/v4/text-to-video',input:entrada},motor_2912:{primeiro:'g1',conta:true,...(opts.pago?{porta:true}:{})}}
  const plano=mod.preparar0101(email,undefined,opts.cena)
  plano.marcar(m)
  const response={generationId,casa_2612:true,quality:'cinematic_ai',duration:15,aspect:'9:16',fal_request_ids:['g1'],fal_model:gem,fal_models:[gem],
    scene_fal_inputs:[original],terminal_failed_jobs:[],kling4_trial:m}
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
  return {ordem,leituras,filtros,plano,mod,load,events,custos,args,email,jobs,consultar,andar,ler,tempo:ms=>{now+=ms},entregas:()=>entregas}
}

async function fluxo(mutante){
  const opts={email:'cliente@example.org'}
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
  const w=mundo({cena:{lugar:'lake',pistas:['A','B','C']}}),mod=w.load('@/lib/cinematic/geminiNaEsteiraAsync2511')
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
  const cliente=w.mod.preparar0101('outside@example.invalid','internal')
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
    assert.ok(tags.some(t=>t.props.children===(wait.filming?'We spotted a mistake in this take. Filming it again.':'The final film is sharper, with captions.')),'aviso de regravação')
    assert.ok(tags.some(t=>t.props.className==='ew-time'))
    assert.ok(tags.some(t=>t.type==='audio' && t.props.src===url('voice')))
    return tags.find(t=>t.type==='video').props
  }
  const v=render()
  wait.filming=true
  assert.equal(render().src,url('g1'))
  wait.filming=false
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
  const code=ts.transpile('return (async()=>{let tentativa0101;'+trecho+';return entrada0101({...entrada,prompt:tomada3112(texto)})})()',
    {module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022})
  const base={prompt:'A boat on the lake',user:{email:'outside@example.invalid'},entrada,disputa2912:true,hd1080_2412:false,estrelaAtiva:false,
    filmCompleteId:null,seriesParentVideoId0612:null,kidsPedidoAdmitido:false,faladoPedido2511:false,
    pistasAutor3112:[],cenaAutor3112:{lugar:'the lake'},umaTomada3112:w.load('@/lib/cinematic/cenaDoRoteirista3112').umaTomada3112,
    require:w.load,texto:['15-second vertical 9:16 film, 3 shots with hard cuts. The provided image is the first frame of shot 1.'+' Every hard cut advances the action.'.repeat(30),
      ...['0-6','6-10','10-15'].map((s,i)=>s+' s (shot '+(i+1)+', hard cut): A boat crosses the lake.')].join('\n')}
  const go=over=>Function(...Object.keys(base),code)(...Object.values({...base,...over}))
  assert.equal((await go({})).resolution,'360p')
  assert.equal((await go({user:{email:'outside@example.invalid'}})).resolution,'360p')
  const {pistasDoRoteirista3112}=w.load('@/lib/cinematic/cenaDoRoteirista3112')
  const roteiro={hasMarkers:true,segments:['opens the bag','closes the bag','puts it down'].map(v=>({
    pexelsQuery:'The man in a green coat '+v+', in a small room with a red brick wall behind the door',voiceover:'A man.'}))}
  const pistas=over=>pistasDoRoteirista3112({segundos:15,classico:true,narrado:true,...over},roteiro)
  assert.ok(pistas({}))
  const horizontal=w.load('@/lib/cinematic/kling4Reserva16x9_0612')
  assert.match(gen,/typeof entrada0101 === 'function' && reservaK416x9_0612\) g16x9.entrada/)
  const interno=createOfflineLoader({source:modoRascunho('internal')})
  for(const [nome,over] of [
    ['30 s ou mais',{entrada:{...entrada,duration:30}}],
    ['filme falado',{faladoPedido2511:true}],
    ['desenho infantil',{kidsPedidoAdmitido:true}],
    ['menor',{prompt:'A ten-year-old child takes a bus to school.'}],
    ['foto própria',{cenaAutor3112:pistas({foto:true})}],
    ['estrela',{estrelaAtiva:true}],
    ['série',{seriesParentVideoId0612:'serie'}],
    ['romance',{cenaAutor3112:pistas({romance:true})}],
    ['b-roll',{cenaAutor3112:pistas({broll:true})}],
    ['hollywood',{cenaAutor3112:pistas({hollywood:true})}],
    ['16:9',{disputa2912:horizontal.kling4Reserva16x9Ligada0612(horizontal.KLING4_16X9_RESERVA_0612,false),entrada:{...entrada,aspect_ratio:'16:9'}}],
    ['três cortes',{texto:'15-second vertical 9:16 film, 3 shots with hard cuts.'}],
    ['1080p',{hd1080_2412:true}],
    ['sem reserva',{disputa2912:false}],
  ]){
    const antes=await go({...over,require:interno}),depois=await go(over)
    assert.equal(depois.resolution,'720p',nome)
    assert.equal(JSON.stringify(depois),JSON.stringify(antes),nome)
  }
}
const cena={lugar:'The platform',pistas:['She walks, The platform','She turns, The platform','She leaves, The platform']}
const original={...entrada,image_urls:[url('foto')],prompt:'15-second vertical 9:16 film in ONE single continuous shot, with no cuts at all.\n0-5 s: She walks.\n5-10 s: She turns.\n10-15 s: She leaves.'}
const caso=(over={})=>mundo({cena,original,up:'COMPLETED',...over})
async function tres(w){
  const c=await w.ler()
  await Promise.all([w.andar(c),w.andar(c),w.consultar()])
}
async function repeticao(troca){
  const w=caso({troca})
  await tres(w)
  assert.deepEqual(w.filtros,[url('g1')],'filtro único')
  assert.equal(w.jobs.length,3,'somente um reenvio')
  assert.deepEqual(w.ordem,['refilmagem','POST'],'enviou sem reservar')
  const [fila,novo]=w.jobs[2]
  assert.ok(new URL(fila).searchParams.get('fal_webhook'))
  assert.equal(novo.resolution,'360p')
  assert.ok(novo.prompt.includes('The suitcase stays rigid.'),'correção')
  assert.deepEqual({...novo,resolution:'720p',prompt:novo.prompt.replace(' CORRECTION FROM THE LAST TAKE: The suitcase stays rigid.','')},original)
  const pedido=w.load('@/lib/cinematic/resgate3112').pedidoAtual
  const meio=await w.ler()
  assert.ok(pedido(meio,'g2'))
  assert.equal(w.mod.previa0101(meio).regrava_0101,true)
  assert.equal(w.mod.previa0101(meio).rascunho_0101,url('g1'))
  w.tempo(38000)
  await tres(w)
  assert.deepEqual(w.filtros,[url('g1'),url('g2')],'filtro da segunda')
  const ultima=await w.ler()
  assert.ok(pedido(ultima,'up2'),'escolha')
  assert.equal(w.mod.estado0101(ultima).revisao.garantia,url('up'))
  assert.equal(w.jobs.length,5,'dois cortes e duas ampliações')
  assert.equal(w.jobs[3][1].video_url,url('g2'))
  assert.deepEqual(w.leituras,['g1','g2'].map(id=>[url(id),'The platform\nShe walks\nShe turns\nShe leaves',true]))
  w.tempo(49000)
  await tres(w)
  const fim=await w.andar()
  assert.equal(fim.url,url('up2'),'melhor tomada')
  assert.equal(w.custos.length,1)
  assert.equal(w.custos[0][1].p_result,'kling4')
  const recibos=w.events.filter(e=>e.name==='regrava_0101')
  assert.equal(recibos.length,1)
  assert.equal(recibos[0].metadata.custo_usd,2.20,'custo')
  assert.equal(recibos[0].metadata.tomada,'segunda')
  assert.deepEqual(recibos[0].metadata.primeira.tipos,['objeto_some_ou_muda'])
  assert.doesNotMatch(JSON.stringify(recibos),/privado|suitcase|platform/,'privacidade')
  assert.equal(w.load('@/lib/kling4TrialBudget').seloDoFilmeGratis2511(fim.claim.response.kling4_trial,{engine_used:'kling4'}).cost_usd,2.20)
}
await repeticao()
console.log('OK regravação única, decisão, custo, recibo e duas ampliações')

async function concluir(w){
  for(let i=0;i<6;i++){
    const r=await w.andar()
    if(r.kind==='kling_done')return r.url
  }
  assert.fail('não terminou')
}
async function alternativa(over,esperado,leituras){
  const w=caso(over)
  assert.equal(await concluir(w),url(esperado),'contingência')
  assert.equal(w.leituras.length,leituras,'leituras')
  assert.equal(w.custos.length,1)
  assert.equal(w.events.filter(e=>e.name==='regrava_0101').length,1)
  assert.equal(w.jobs.filter(j=>j[1].resolution==='360p').length,leituras===2||over.semRecibo||over.g2||over.filtro2?1:0)
  return w
}
for(const primeira of ['limpo','prazo','falhou'])await alternativa({primeira},'up',1)
for(const segunda of ['defeito_grave','prazo','falhou'])await alternativa({segunda},'up',2)
await alternativa({g2:'FAILED'},'up',1)
await alternativa({semRecibo:true},'up',1)
await alternativa({filtro2:'barrado'},'up',1)
await alternativa({filtro2:'sem_conferir'},'up',1)
await alternativa({recusa2:true},'g2',2)
await alternativa({up2:'FAILED'},'g2',2)
await alternativa({trim:true},'g2',2)
await alternativa({filtro:'barrado'},'g1',0)
console.log('OK erros das leituras, duas moderações, envio sem recibo, motor, corte e ampliação')
async function limite(troca){
  const w=caso({g2:'IN_PROGRESS',troca})
  await w.andar()
  w.tempo(48000)
  const meio=await w.consultar()
  assert.ok(meio.regrava_0101 && meio.rascunho_0101===url('g1'))
  w.tempo(99999)
  assert.equal((await w.andar()).kind,'pending')
  w.tempo(1)
  assert.equal((await w.andar()).url,url('up'),'100 segundos')
  assert.equal(w.leituras.length,1)
}
await limite()
const tarde=caso({up2:'IN_PROGRESS'})
await tarde.andar()
await tarde.andar()
tarde.tempo(100000)
assert.equal((await tarde.andar()).url,url('g2'))
async function doze(troca){
const teto=caso({g2:'IN_PROGRESS',troca})
teto.tempo(660000)
await teto.andar()
await teto.andar()
teto.tempo(25000)
assert.equal((await teto.andar()).url,url('up'),'12 minutos')
}
await doze()
const semAba=caso()
await semAba.load('@/lib/cinematic/vigiaMotor2912').vigiaMotor2912(semAba.args,t0,async ms=>semAba.tempo(ms))
assert.equal(semAba.entregas(),1)
assert.equal((await semAba.ler()).authorizedCompletedUrls[0],url('up2'))
console.log('OK 100 segundos extras, 12 minutos, segunda sem ampliação e aba fechada')
async function vagas(troca){
  const w=caso({troca})
  const id=w.load('@/lib/cronLease').idDaVez
  for(let i=0;i<30;i++)w.events.push({id:id('regrava:2027-01-01:'+i)})
  assert.equal(await concluir(w),url('up'),'teto diário')
  assert.equal(w.jobs.length,2)
}
await vagas()
const pago=caso({pago:true})
assert.equal(await concluir(pago),url('up2'))
assert.equal(pago.custos.length,0)
assert.ok(!pago.events.some(e=>e.name==='vaga_regrava_0101'))
const off=caso({off:true}),antes=mundo({original,status:'COMPLETED'})
assert.equal(JSON.stringify(await off.ler()),JSON.stringify(await antes.ler()))
assert.equal(await concluir(off),await concluir(antes))
assert.equal(JSON.stringify(off.jobs),JSON.stringify(antes.jobs))
assert.deepEqual(off.leituras,[])
assert.equal(JSON.stringify(await off.ler()),JSON.stringify(await antes.ler()))
assert.equal(off.events.some(e=>e.name==='regrava_0101'),false)
console.log('OK 30 vagas, off byte a byte')
for(const [prova,de,para,motivo] of [
  [repeticao,"!await reservarEnvio0201(args, 'refilmagem')","false",/enviou sem reservar/],
  [repeticao,"if (!await salvar('conferindo')) return pendente()\n    return rodar","await salvar('conferindo')\n    return rodar",/filtro da segunda/],
  [repeticao,"if (!await salvar('filtro')) return pendente()","await salvar('filtro')",/filtro único/],
  [repeticao,"prompt, resolution: '360p'","prompt: pedido.prompt, resolution: '360p'",/correção/],
  [repeticao,".qual !== 'segunda'",".qual === 'segunda'",/escolha/],
  [repeticao,'FILMAGEM = 0.41','FILMAGEM = 0.40',/custo/],
  [repeticao,"tipos: r.achados.map","texto: r.achados[0]?.vi, tipos: r.achados.map",/privacidade/],
  [doze,'+ 720_000','+ 750_000',/12 minutos/],
  [limite,'EXTRA_MS = 100_000','EXTRA_MS = 101_000',/100 segundos/],
  [vagas,'GRATIS_0101 = 30','GRATIS_0101 = 31',/teto diário/],
])await assert.rejects(()=>prova([de,para]),motivo)
console.log('OK mutantes de exclusividade, correção, escolha, custo, recibo, prazo e vagas')
// O processo some logo depois de cada gravação durável. Outra instância só recebe o registro assinado.
const etapas=[]
const ativo=caso({etapas})
assert.equal(await concluir(ativo),url('up2'))
const fases=new Set()
for(const metadata of etapas) {
  const e=metadata.response.kling4_trial.motor_2912.rascunho_0101
  if(e.fim) continue
  const fase=e.revisao.fase
  fases.add(fase)
  const retomado=caso()
  retomado.events[0].metadata=metadata
  retomado.tempo(66000)
  const resultado=await concluir(retomado)
  assert.ok([url('g1'),url('up'),url('up2'),url('g2')].includes(resultado))
  assert.equal(retomado.jobs.filter(([,p])=>p.resolution==='360p').length,0,'reenvio após queda')
  assert.ok(retomado.leituras.every(([u])=>u===url('g2') && fase==='filmando'))
  if(fase!=='filmando')assert.equal(retomado.jobs.length,0,'etapa paga repetida')
  if(fase==='ampliando')assert.equal(resultado,url('g2'))
  if(fase==='aguardando')assert.equal(resultado,url('up2'))
}
assert.deepEqual([...fases],['filtro','lendo','enviando','filmando','conferindo','ampliando','aguardando'])
let liberar
const espera=[]
const emCurso=caso({suspender:new Promise(r=>{liberar=r}),adiar:p=>espera.push(p)})
await emCurso.andar()
await new Promise(r=>setImmediate(r))
assert.equal(emCurso.leituras.length,1)
assert.equal(emCurso.jobs.length,2,'ampliação durante a leitura')
assert.equal((await emCurso.consultar()).rascunho_0101,url('g1'))
assert.equal(espera.length,1)
liberar()
await espera[0]
assert.equal(emCurso.jobs.length,3)
console.log('OK interrupção em cada etapa e prévia durante a leitura')

tela()
assert.throws(()=>tela(['mensagemPrevia = wait.filming','mensagemPrevia = false']),/aviso de regravação/)
for(const d of Object.values(JSON.parse(read('lib/ui/espera3112.json'))))assert.ok(d['We spotted a mistake in this take. Filming it again.']?.length>10)
assert.throws(()=>tela(['v.currentTime < 5','v.currentTime < 4']),/cinco segundos/)
await porta()
console.log('OK espera, narração, 5 segundos, recarga, tomada única e exclusões')
await bytes()
console.log('OK envio e cliente byte a byte')
await fluxo()
for(const [recusas,aguardar,qt,escolha] of [
  [[429],'1',2,'up'],[[429,429],'1',2,'g1'],[[429],'70',1,'g1'],[[0],'1',1,'g1'],[[503],'1',1,'g1'],[[422],'1',1,'g1'],
]){
  const w=mundo({email:'cliente@example.org',recusas,aguardar,status:'COMPLETED'})
  await tres(w)
  assert.equal(await concluir(w),url(escolha))
  assert.equal(w.jobs.filter(([p])=>p.includes('trim-video')).length,1)
  assert.equal(w.jobs.filter(([p])=>p.includes('/upscale')).length,qt)
  assert.equal(w.custos.length,1)
}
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
  const gravar=async (email,source)=>{
    const r=await pedirFilme({email,source,script:texto,idea:'An old boxer with a secret',segundosDaVoz:14,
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
    return [corpo,r.claim.find(x=>x.name==='cinematic_submission_claim').metadata.response,r]
  }
  const [casa,nascimento]=await gravar(mundo().email)
  assert.equal(casa.resolution,'360p')
  assert.equal(nascimento.kling4_trial.som_de_cena_0101,true)
  assert.ok(casa.prompt.includes(mundo().load('@/lib/cinematic/pedidoSomDeCena0101').PEDIDO_SOM_0101))
  assert.equal(nascimento.scene_fal_inputs[0].prompt,casa.prompt)
  assert.equal(nascimento.scene_fal_inputs[0].resolution,'720p')
  const contexto=nascimento.kling4_trial.motor_2912.rascunho_0101.roteiro
  assert.equal(contexto.split('\n').length,4)
  assert.ok(contexto.includes(mesmaSala) && contexto.includes('grips stems'))
  assert.doesNotMatch(contexto,/arranges every stem|He ducks as/)
  const [fora,pedido]=await gravar('cliente@example.org',modoRascunho('internal'))
  const base=execFileSync('git',['show','b535111c9:'+arquivo],{encoding:'utf8'})
  const [clienteMain,registroMain]=await gravar('cliente@example.org',(f,s)=>f===arquivo?base:s)
  assert.equal(JSON.stringify(fora),JSON.stringify(clienteMain))
  assert.equal(JSON.stringify(pedido.scene_fal_inputs),JSON.stringify(registroMain.scene_fal_inputs))
  assert.equal(pedido.kling4_trial.motor_2912?.rascunho_0101,undefined)
  const [aberto,,r]=await gravar('cliente@example.org')
  assert.equal(await provarRascunho(r,aberto,fora),true)
}
await ponta()
console.log('OK rota de geração com conta interna e externa')
