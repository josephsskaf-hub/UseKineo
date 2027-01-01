import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { transform } from 'sucrase'
const fastTs=source=>transform(source,{transforms:['typescript','imports'],disableESTransforms:true}).code
import { mundoDaRota, pedirFilme, ENV_FALSO, bancoFalso } from './test-support/rota-do-filme-2412.mjs'
const USER='11111111-1111-4111-8111-111111111111', OTHER='33333333-3333-4333-8333-333333333333'
const pai='44444444-4444-4444-8444-444444444444',render='render-one',gen='film-one-123'
const secret=ENV_FALSO.SUPABASE_SERVICE_ROLE_KEY, url=n=>'https://v3.fal.media/files/pic'+n+'.jpg'
const ep='lib/cinematic/episodioDaAbertura3112.ts', route='app/api/generate-video-cinematic/route.ts'
const arquivos=new Map()
function read(file){
  if(!arquivos.has(file)) arquivos.set(file,readFileSync(file,'utf8').replace(/\r/g,''))
  return arquivos.get(file)
}
const {load}=mundoDaRota({usuario:{id:USER},tabelas:{},rpc:{},source:Object.assign((_,s)=>s,{oneWorld:true,fastTs})})
const birth=load('@/lib/cinematic/claim.ts'),compose=load('@/lib/composeClaim.ts')
const casa=load('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
function dados(o={}) {
  const aspect=o.aspect??'9:16'
  const tables={videos:[{id:pai,user_id:o.wrong?OTHER:USER,render_id:render,status:o.status??'completed',published_via:o.quarantine?'quarantine':null,
    quality_mode:'cinematic_ai',duration:15,video_url:'https://example.test/final',topic:'A lonely old clown',script:o.script??'The clown holds a caramel dog.'}],events:[]}
  const quality='cinematic_ai', cost=15, engine='seedance'
  const composeId=compose.composeClaimId(USER,gen)
  tables.events[0]={id:composeId,user_id:USER,name:compose.COMPOSE_CLAIM_EVENT,path:compose.COMPOSE_CLAIM_PATH,session_id:gen,
    metadata:{generation_id:gen,status:'done',render_id:render,quality,cost,authority:compose.signComposeClaim(secret,{
      claimId:composeId,userId:USER,generationId:gen,status:'done',renderId:o.badCompose?'other':render,quality,cost})}}
  const userId=o.foreign?OTHER:USER, id=birth.cinematicClaimId(userId,gen)
  const status=o.released?'released':'settled', fingerprint='a'.repeat(64)
  const falRequestIds=o.multi?['job','job-2']:['job'],falModels=Array(falRequestIds.length).fill('google/gemini-omni-flash/v1.2/image-to-video')
  const authorizedCompletedUrls=[o.failedFirst?null:'https://v3.fal.media/files/movie.mp4']
  if(o.multi) authorizedCompletedUrls.push('https://v3.fal.media/files/second.mp4')
  const first=o.first??{image_url:url(1),aspect_ratio:aspect,duration:'15',prompt:'0-5 s (shot 1), 5-10 s (shot 2)'}
  const response={generationId:gen,quality,aspect,fal_request_ids:falRequestIds,fal_models:falModels,
    prompt:'An old clown in a dim room.',voiceover_script:'He tells a story.',duration:15,quality_snapshot:{style:{look:'photoreal'}},
    scene_fal_inputs:[first],abertura_3112:{url:url(1),de:'texto'},...o.response}
  if(o.semProva) delete response.abertura_3112
  if(o.sheet) response.quality_snapshot={version:'film_quality_2910_v1',sourceGenerationId:gen,
    style:{look:'photoreal',lookPhrase:'photorealistic',suffix:'natural light'},
    characters:[{nome:'Mara',nucleo:'Mara',canonica:'Mara, an adult baker in a white apron',protagonista:true,genero:'woman',tipo:'humano'}],
    characterReferences:[{nome:'Mara',url:sheetUrl}],approvedStills:[]}
  const responseHash=birth.cinematicValueHash(response)
  const resolutionReason=o.released?'provider_failed_refunded':'provider_submitted_and_debited',resolutionReference='cinematic-'+id
  const authority=birth.signCinematicClaim(secret,{claimId:id,userId,generationId:gen,status,fingerprint,creditCost:cost,quality,engine,
    falRequestIds,falModels,authorizedCompletedUrls,responseHash,resolutionReason,resolutionReference})
  if(o.tamper) response.scene_fal_inputs[0].image_url=url(4)
  if(!o.missing) tables.events.push({id,user_id:userId,name:birth.CINEMATIC_CLAIM_EVENT,path:birth.CINEMATIC_CLAIM_PATH,session_id:gen,
    metadata:{generation_id:gen,credit_cost:cost,quality,engine,status,fingerprint,fal_request_ids:falRequestIds,
      fal_models:falModels,authorized_completed_urls:authorizedCompletedUrls,response,response_hash:responseHash,
      resolution_reason:resolutionReason,resolution_reference:resolutionReference,authority}})
  for(const veredito of o.vereditos??[]) tables.events.push({name:'content_safety_video_checked',user_id:USER,metadata:{render_id:render,veredito,evidencia:[],video_url:'https://example.test/creatomate'}})
  return tables
}
const sheetUrl='https://v3.fal.media/files/mara-sheet-ep1.jpg'
const request={duration:15,series_text_parent:pai,voice_mode:'narrator'}
const input={userId:USER,pai,aspect:'9:16',estilo:{look:'photoreal'},cena:'A clown holds his dog and meets a baker.',fala:'She hands him a roll.',
  ideia:'He wears a blue suit in the park.',roteiro:'An old clown moves to the park.',seed:5}
const cliente='reader@external.example'
const linhas=['Every night, a shy baker leaves a loaf of bread outside his door.', 'One morning, he finds an old iron key inside the empty basket.', 'The key opens a hidden pantry full of rare spices behind his oven.']
const script=linhas.map((t,i)=>['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: bakery '+i+'] '+t).join('\n\n')
const nome='episodio_da_abertura_3112'
const pass=JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95})
// Snapshot of origin/main used for the merge. Compare the route and its changed dependencies.
const main='83b2969d3',terceira='d93241d50'
const antigas=new Map()
for(const rev of [main,terceira]){
  const files=[route,'lib/filmComplete/fotoDoMesmoFilme3112.ts',...(rev===terceira?[ep]:[
    'lib/cinematic/recusaDoMotor2812.ts','lib/cinematic/personagemAjusteServer.ts','lib/safety/contentModeration.ts',
    'lib/cinematic/idadePresa2512.ts','lib/limiteCampanha3012.ts'])]
  const keys=files.map(f=>rev+':'+f)
  const bytes=execFileSync('git',['cat-file','--batch'],{input:keys.join('\n')+'\n',maxBuffer:5e6})
  let pos=0
  for(const key of keys){
    const end=bytes.indexOf(10,pos),size=Number(bytes.toString('utf8',pos,end).split(' ')[2])
    assert.ok(size>0,key)
    antigas.set(key,bytes.toString('utf8',end+1,end+1+size).replace(/\r/g,''))
    pos=end+2+size
  }
}
const instante=Date.now()
async function filme({email=casa,modo,base=false,erro=false,vereditos=[],falha=false,dry=false,interromper=false,sheet=false,comum=false,cast=false,pet=false,credit=300,seconds=13.8,mutate}={}) {
  let fila=0
  const subject='Mara'+(pet?' and her caramel dog Toby':'')
  const actors=cast?[{name:'Mara',description:'an adult woman, a baker with brown hair and a white apron'},
    ...(pet?[{name:'Toby',description:'a small scruffy caramel dog with short legs'}]:[])]:[]
  const idea=cast?subject+' find an old iron key at the bakery':'a shy baker finds a key in the basket'
  const roteiro=cast?[
    'Mara walks into her bakery and holds '+(pet?'her dog Toby':'a basket')+' beside the oven.',
    pet?'Toby runs to the door and finds a key by the basket.':'Mara finds a little key inside an empty basket by the door.',
    'Mara opens a hidden pantry full of rare spices behind the oven.'
  ].map((t,i)=>['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+subject+' in the bakery '+i+'] '+t).join('\n\n'):script
  const since=Date.now()
  const razao=[]
  const r=await pedirFilme({email,perfil:comum?{}:{plan:'creator',has_paid:true,trial_status:null,video_credits:credit},script:roteiro,idea,segundosDaVoz:seconds,
    bancoDoCredito:()=>({record_kling4_trial_film:p=>{razao.push(p.p_cost_milliusd);return {data:{code:'ok'},error:null}}}),
    corpo:{...(comum?{duration:15,voice_mode:'narrator'}:sheet?{duration:15,voice_mode:'narrator',series_parent_video_id:pai}:request),script_mode:'verbatim',dialogue_or_ask:undefined,dialogue_idea:undefined,...(dry?{dry_run:true,como_cliente:true,episodio_da_abertura_3112:true}:{})},
    tabelas:comum?{}:dados({vereditos,sheet}),source:Object.assign((file,s)=>{
      if(file===route && mutate) s=s.replace(...mutate)
      if(base) s=antigas.get(base+':'+file)??s
      if(file==='lib/growth/episodioRelease3112.ts' && modo) s=s.replace("= 'internal'","= '"+modo+"'")
      if(interromper && file===route) s=s.replace('custoAbertura3112 += abertura.extracao',"throw new Error('after paid still')")
      // Each request runs in a fresh VM. Give both versions the same clock for the comparison.
      if((base||modo) && file===route) return 'Date.now = () => '+instante+';\n'+s
      return s
    },{oneWorld:true,fastTs}),
    iaAntes:t=>t.includes(url(3))?pass:/\\"descriptions\\"/.test(t)?JSON.stringify({descriptions:linhas.map((_,i)=>'Wide shot '+i+'. '+(cast?subject:'A shy baker')+' in a white apron stands in his small bakery at night, warm light, moment '+i+'.')}):/casting/i.test(t)&&/characters/.test(t)?JSON.stringify({characters:actors}):/verdict/i.test(t)?pass:null,
    redeAntes:async(u,init)=>{
      if(u.includes('extract-nth-frame')){
        await new Promise(resolve=>setTimeout(resolve,12))
        return Response.json({images:[1,2,4].map(n=>({url:url(n)}))})
      }
      if(u===url(1)) return new Response(null,{headers:{'content-type':'image/jpeg'}})
      if(u.includes('nano-banana-pro/edit')) {
        if(init.method==='POST'&&falha) return Response.json({error:'x'},{status:500})
        if(u.includes('/requests/')&&!u.includes('/status')) return Response.json({images:[{url:url(3),width:720,height:1280}]})
      }
      if(erro&&init.method==='POST'&&/queue.fal.run\/(google|kling|fal-ai\/(kling|vidu)|bytedance)/.test(u)) return Response.json({detail:'error'},{status:422})
      if(init.method==='POST'&&u.startsWith('https://queue.fal.run/')){
        const id='99999999-9999-4999-8999-'+String(++fila).padStart(12,'0'), b=u.split('?')[0]+'/requests/'+id
        return Response.json({request_id:id,status:'IN_QUEUE',status_url:b+'/status',response_url:b,cancel_url:b+'/cancel'})
      }
    }})
  const evt=r.evento('episodio_3112')

  const gastos=r.tabelas.events.find(e=>e.metadata?.fotos_com_ficha)?.metadata.fotos_com_ficha
  const signed=r.claim.find(x=>x.session_id!==gen&&x.metadata?.response)?.metadata.response
  const trial=signed?.kling4_trial
  const edits=r.envios.filter(x=>x.includes('nano-banana-pro/edit'))
  const flux=r.envios.filter(x=>x.includes('flux'))
  const video=r.envios.filter(x=>/queue.fal.run\/(google|kling|fal-ai\/(kling|vidu)|bytedance)/.test(x))
  console.log('POST',Date.now()-since,r.status,evt[0]?.resultado??'-',trial?.cost_usd,edits.length,flux.length)
  return {evt,gastos,trial,signed,edits,flux,video,razao,fotos:r.evento('custo_fotos_3112'),raw:r.pedidos.filter(p=>p.metodo==='POST'&&p.url.includes('fal.run')).map(p=>p.url+' '+JSON.stringify(p.corpo)),envios:r.envios,json:r.json,status:r.status,credits:r.credito}
}

const cache=new Map()
function modulo(text,require,fetch,env=ENV_FALSO,timer=setTimeout,clock=Date) {
  if(!cache.has(text)) cache.set(text,fastTs(text))
  const out={}
  new Function('exports','require','fetch','process','setTimeout','Date',cache.get(text))(out,require,fetch,{env},timer,clock)
  return out
}
async function sim(o={},mutation) {
  const tables=dados(o), db=bancoFalso(tables,{},{}), req={...input,db,...o.p}
  const probes=[],posts=[],frames=[],critics=[],moderated=[],charged=[]
  const env={...ENV_FALSO,...(o.noKey?{FAL_KEY:''}:{})}
  const timer=(fn,n)=>setTimeout(fn,(o.slow&&n===25000)||(o.slowFrame&&n===6000)?2:n)
  let late, tick=0
  const clock={now:()=>Date.now()+tick}
  const fetch=async(u,init)=>{
    if(u===url(2)){probes.push('primeira');return new Response(null,{status:o.expiredRoot?410:200})}
    if(u.startsWith('https://queue.fal.run/')){posts.push(init);return Response.json({request_id:USER})}
    if(u===url(1)){probes.push(init.method);return new Response(null,{status:o.expired?410:200})}
    if(u.includes('extract-nth-frame')){
      frames.push(init)
      if(o.slowFrame) await new Promise(resolve=>init.signal.addEventListener('abort',resolve))
      return Response.json({images:[1,2,4].map(n=>({url:url(n)}))},{status:o.badFrame?500:200})
    }
    if(u.includes('openai.com')){
      critics.push(init)
      if(o.slow) await new Promise(resolve=>{late=resolve})
      const content=o.reject?JSON.stringify({verdict:'FAIL',issues:['text'],score:1,reason:'visible text'}):pass
      return Response.json({choices:[{message:{content}}]})
    }
    throw Error('offline '+u)
  }
  const real=key=>load(key.startsWith('.')?'@/lib/cinematic/'+key.slice(2):key)
  const deps={
    '@fal-ai/client':{fal:{config(){},queue:{status:async(_,q)=>({status:q.abortSignal?'COMPLETED':'FAILED'}),result:async()=>({data:{images:[{url:url(3),width:720,height:1280}]}})}}},
    '@/lib/falQueue':{submitFalQueueOnce:async(model,body,onPost,signal)=>{
      posts.push({body,model,signal})
      if(o.before) throw Error('before')
      onPost()
      if(o.fail) throw Error('after')
      return 'edit'
    }},
    '@/lib/safety/contentModeration':{moderateContent:async m=>{moderated.push(m);return {ok:!o.block,reason:'unavailable'}}},
  }
  const resolve=k=>deps[k]??real(k)
  deps['@/lib/filmComplete/fotoDoMesmoFilme3112']=modulo(read('lib/filmComplete/fotoDoMesmoFilme3112.ts'),resolve,fetch,env)
  if(o.race){
    const queue=modulo(read('lib/falQueue.ts'),k=>k.startsWith('.')?load('@/lib/'+k.slice(2)):resolve(k),fetch,env)
    deps['@/lib/falQueue']={submitFalQueueOnce:(...args)=>{tick=25000;return queue.submitFalQueueOnce(...args)}}
  }
  deps['./personagemAjusteServer']=modulo(read('lib/cinematic/personagemAjusteServer.ts'),resolve,fetch,env)
  const src=read(ep)
  const mod=modulo(mutation?src.replace(...mutation):src,resolve,fetch,env,timer,clock)
  const result=o.dry?await mod.ensaioAbertura3112(req):await mod.abrirEpisodio3112(req,()=>charged.push(1),async()=>!o.denied)
  return {result,posts,probes,frames,critics,moderated,charged,tables,late,mod}
}
function ofertaPlanos(m,library=false){
  const origin='https://example.test', data=new Map()
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
  const card=load('@/lib/library/libraryCinema0912.ts')
  const initial=origin+(library?card.LIBRARY_EP2_UPGRADE_HREF:'/pricing?from=post_film#plans')
  let destino=initial
  const window={sessionStorage:storage,location:{origin,hash:'',search:'',assign:s=>{destino=s}}}
  function local(file,drafts){
    const out={}
    const require=k=>k==='./libraryFilmDraft'?drafts:load(k.startsWith('.')?'@/lib/create/'+k.slice(2):k)
    new Function('exports','require','window','sessionStorage','crypto',fastTs(read('lib/create/'+file+'.ts')))(out,require,window,storage,crypto)
    return out
  }
  const drafts=local('libraryFilmDraft')
  const editor=local('editorAttemptClient',drafts)
  const tela=read('app/(dashboard)/generate/GenerateClient.tsx')
  const lib=read('components/library/LibraryCinema0912.tsx')
  const handler=library?lib.match(/function handleEpisode2Click\([^]*?\n  \}/)[0]:tela.match(/function planosDoEpisodio3112\([^]*?\n  \}/)[0]
  const env={window,publicVideoId:pai,initialUserId:USER,episode2Seed:'Bakery',episodiosDoPronto:[{seed:input.ideia,language:'pt'}],
    ...card,actor:USER,trackEvent(){},NEXT_STEP_CLICKED:'next',
    motorDoEpisodio:'seedance',aspectRequested:'9:16',normalizeAspect:s=>s,filmLook:'photoreal',language:'en',
    ...drafts,...editor,...load('@/lib/create/validEditorFilmDraft.ts')}
  const code=fastTs(m?handler.replace(...m):handler)
  const run=new Function(...Object.keys(env),'EPISODIO_DA_ABERTURA_3112','duration','voiceMode','offerOwner',
    code+`;const ev={button:0,currentTarget:{href:"${initial}"},preventDefault(){}}
      ${library?`const own=offerOwner
      const draft={parentVideoId:publicVideoId,parentDuration:duration,parentQualityMode:'cinematic_ai',balance:0,estimatedCost:15,
        parentSettings:{voiceMode,language:'pt',aspect:'16:9'},scriptPreview:episodiosDoPronto[0].seed,source:'season_written'}
      handleEpisode2Click(ev,draft,buildEpisode2CardModel(draft))`:'planosDoEpisodio3112(ev)'}`)
  for(const args of [['internal',15,'narrator',true],['off',15,'narrator',true],['public',30,'narrator',true],
    ['public',15,'narrator',false],['public',15,'characters',true]]){
    run(...Object.values(env),...args)
    assert.equal(destino,initial)
    assert.equal(data.size,0)
  }
  run(...Object.values(env),'public',15,'narrator',true)
  const plans=new URL(destino)
  assert.equal(plans.hash,library?'':'#plans')
  if(library)assert.equal(plans.searchParams.get('intent_campaign'),'library_episode2_upgrade')
  assert.ok(plans.searchParams.has('editor_attempt'))
  assert.ok(!destino.includes(pai))
  const pay=editor.editorCheckoutLink('/api/stripe/checkout?tier=starter',USER,plans.searchParams)
  const q=new URL(pay,origin).searchParams
  assert.equal(editor.purchasedEditorHref(q,OTHER),null)
  const back=new URL(editor.purchasedEditorHref(q,USER),origin)
  const draft=drafts.checkoutForEditor(USER,back.searchParams.get('checkout_return'))
  assert.equal(draft?.origem?.episodioDe,pai)
  assert.equal(draft.text,input.ideia)
  assert.equal(draft.language,'pt')
  if(library)assert.equal(draft.aspect,'16:9')
  return {...draft,data,back}
}
function caminho(m){
  const {linkDoProximoEpisodio,filmeDeOrigemDoLink,duracaoDoStudio}=load('@/lib/proximoEpisodioLink.ts')
  const {chegadaNaTelaNova,pedidoComOrigem}=load('@/lib/create/chegadaNaTelaNova2412.ts')
  const {episodeReviewHref}=load('@/lib/growth/episodeReview1212.ts')
  const {portaCheckoutHref}=load('@/lib/growth/portaCheckout2912.ts')
  const {paiDaAbertura3112}=load('@/'+ep)
  const url=href=>new URL(href,'https://example.test').searchParams
  const spread=read('app/(dashboard)/generate/GenerateClient.tsx').split('\n').find(s=>s.includes('...(searchParams && filmeDeOrigemDoLink(searchParams) ? { series_text_parent:'))
  const body=new Function('searchParams','filmeDeOrigemDoLink','return ({'+(m==='field'?spread.replace('series_text_parent','parent'):spread)+'})')
  for(const path of ['components/growth/ProximosEpisodios2512.tsx','components/library/FilmNextSteps.tsx']){
    const setup=read(path).match(/linkDoProximoEpisodio\((\{ prompt:[^}]*?(?:\$\{title\}[^}]*?)?\})\)/)[1]
    const href=new Function('linkDoProximoEpisodio','duracaoDoStudio','videoId','duration','e','title',`
      const engine='seedance',motor=engine,language='en',aspect='9:16',voiceMode=undefined
      return linkDoProximoEpisodio(${setup})`)(linkDoProximoEpisodio,duracaoDoStudio,pai,15,{seed:input.ideia},'Bakery')
    const params=url(href)
    if(m==='link')params.delete('series_parent')
    const {origem}=chegadaNaTelaNova(Object.fromEntries(params),'public')
    const query=url(pedidoComOrigem('/studio/create',origem))
    if(m==='studio')query.delete('continuation_source')
    assert.equal(params.get('duration'),'15')
    assert.equal(paiDaAbertura3112({duration:15,...body(query,filmeDeOrigemDoLink)},false,'public'),pai)
  }
  assert.equal(body(url(episodeReviewHref(pai)),filmeDeOrigemDoLink).series_text_parent,pai)
  const draft=ofertaPlanos()
  const query=url(pedidoComOrigem('/studio/create',draft.origem))
  assert.equal(paiDaAbertura3112({duration:draft.duration,...body(query,filmeDeOrigemDoLink)},false,'public'),pai)
  assert.equal(url(portaCheckoutHref(pai,'en')).get('v'),pai)
  const dispatch=read('lib/filmComplete/server.ts').split('\n').find(l=>l.includes('body: JSON.stringify({ generationId: intent.generationId,'))
  const post=new Function('seconds','useKling4','intent',`const dispatchPrompt='story',engine='seedance',text=String,next={}
    return (${dispatch.split('JSON.stringify(')[1].split('), //')[0]})`)
  for(const seconds of [30,35]){
    const sent=post(seconds,seconds===30,{id:OTHER,metadata:{}})
    assert.equal(sent.film_complete_id,OTHER)
    assert.equal(sent.duration,seconds)
    assert.equal(paiDaAbertura3112(sent,false,'public'),null)
  }
}
caminho()
for(const m of ['field','link','studio'])assert.throws(()=>caminho(m),{code:'ERR_ASSERTION'})
for(const key of ["EPISODIO_DA_ABERTURA_3112 !== 'public'",'duration !== 15',"voiceMode === 'characters'",'!offerOwner','episodioDe: publicVideoId'])
  assert.throws(()=>ofertaPlanos([key,key.startsWith('episodioDe')?'episodioDe: null':'false']),{code:'ERR_ASSERTION'},key)
assert.throws(()=>ofertaPlanos(['episodiosDoPronto?.[0]?.language || language','language']),{code:'ERR_ASSERTION'})
ofertaPlanos(null,true)
for(const key of ["EPISODIO_DA_ABERTURA_3112 !== 'public'",'!own',"studioDuration !== '15'","settings?.voiceMode === 'characters'",'episodioDe: draft.parentVideoId'])
  assert.throws(()=>ofertaPlanos([key,key.startsWith('episodioDe')?'episodioDe: null':'false'],true),{code:'ERR_ASSERTION'},key)
console.log('PASS paths + 14 mutants')
async function provaDaAba(){
  const {abrir}=await import('./test-support/tela-viva-2312.mjs')
  const {pedidoLocal}=await import('./test-support/pedido-local-2912.mjs')
  const {default:React}=await import('react')
  const release='lib/growth/episodioRelease3112.ts',studio='components/studio/StudioSimples.tsx'
  const fontes={[release]:read(release).replace("= 'internal'","= 'public'")}
  const campo=p=>p.id==='cx-ideia', limpar=p=>p['data-proximo-limpar']!==undefined
  const texto=input.ideia+'a'
  const view=t=>JSON.stringify(t.achar(()=>true).map(({type,props:{children,...props}})=>[type,props,t.texto({props:{children}})]))
  async function montar(data,href,owner=USER,src=fontes){
    const t=abrir({fontes:src,conta:()=>owner,sessao:data,comoNoNavegador:true,campo:{style:{},value:'',focus(){}}})
    window.location=new URL(href,'https://example.test')
    window.location.assign=u=>t.log.pushes.push(u)
    window.history.replaceState=(_,__,path)=>{if(path)window.location.href=new URL(path,window.location).href}
    window.dispatchEvent=()=>true
    window.requestIdleCallback=f=>{f();return 1}
    window.cancelIdleCallback=()=>{}
    t.m('@/lib/analytics').editorSignupAttribution=()=>new URLSearchParams()
    const entry=t.m('lib/create/publicEditor').filmEntry(Object.fromEntries(window.location.searchParams),false,true)
    await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default,{
      entry,showFilmStyle:true,caixaNova:true,fluxoA:true,ideiaInicial:entry.text,motor:'seedance',campanha:'create_film'}))
    await t.assentar()
    return t
  }
  const value=t=>t.um(campo,'idea').props.value
  async function editar(data,back,src){
    const t=await montar(data,back,USER,src)
    assert.equal(value(t),input.ideia)
    assert.equal(t.m('lib/create/libraryFilmDraft').checkoutForEditor(USER,back.searchParams.get('checkout_return')),null)
    await t.escrever(campo,texto,'edit')
    assert.equal(window.location.search,'')
    await t.desmontar()
    return montar(data,'/create/film',USER,src)
  }
  const ui=read('app/(dashboard)/generate/GenerateClient.tsx')
  const spread=ui.split('\n').find(s=>s.includes('...(searchParams && filmeDeOrigemDoLink(searchParams) ? { series_text_parent:'))
  const enviar=async t=>{
    await t.clicar(p=>p['data-testid']==='studio-simple-generate','Generate')
    const pedido=pedidoLocal(t,0,USER)
    return new Function('searchParams','filmeDeOrigemDoLink','return ({'+spread+'})')(pedido.query,t.m('lib/proximoEpisodioLink').filmeDeOrigemDoLink)
  }
  const {data,back}=ofertaPlanos(null,true)
  const old={}
  for(const file of [studio,'components/fluxoA/FilmeNoFluxo.tsx'])
    old[file]=execFileSync('git',['show',main+':'+file],{encoding:'utf8'})
  const snapshots=[]
  for(const src of [old,{}]){
    const t=await editar(new Map(data),back,src)
    snapshots.push(view(t))
    await t.desmontar()
  }
  assert.equal(snapshots[0]===snapshots[1],true,'internal screen')
  const t=await editar(data,back,fontes)
  assert.equal(value(t),texto)
  const copia=new Map(data)
  assert.deepEqual(await enviar(t),{series_text_parent:pai})
  await t.desmontar()
  const outro=await montar(new Map(copia),'/create/film',OTHER)
  assert.notEqual(value(outro),texto)
  assert.equal(outro.achar(limpar).length,0)
  await outro.desmontar()
  const sair=await montar(copia,'/create/film')
  await sair.clicar(limpar,'Clear')
  await sair.escrever(campo,'A sailor travels around the world.','new story')
  await sair.desmontar()
  const nova=await montar(copia,'/create/film')
  assert.equal(value(nova),'A sailor travels around the world.')
  assert.deepEqual(await enviar(nova),{})
  await nova.desmontar()
  console.log('PASS edited episode, reload, owner, clear, screen parity')
}
if(process.argv.includes('--tela')){await provaDaAba();process.exit(0)}
const cases={
  async gates(m){
    const {mod}=await sim({dry:true},m)
    const f=mod.paiDaAbertura3112
    assert.equal(f(request,true),pai)
    assert.equal(f(request,false),null)
    assert.equal(f(request,true,'off'),null)
    assert.equal(f(request,false,'public'),pai)
    assert.equal(f({...request,como_cliente:true},true),null)
    assert.equal(f({...request,como_cliente:true,[nome]:true},true),pai)
    assert.equal(f({...request,como_cliente:true,[nome]:true},false),null)
    assert.equal(f({duration:15,series_parent_video_id:pai},true),pai)
    for(const extra of [{duration:30},{voice_mode:'characters'},{kids_cartoon:{}},{duration:16},{series_text_parent:'bad'}]) assert.equal(f({...request,...extra},true),null)
  },
  async privacy(m){
    for(const o of [{wrong:true},{status:'processing'},{quarantine:true},{foreign:true},{released:true},{tamper:true},{badCompose:true},{missing:true},
      {response:{scene_prompts:['Elon Musk opens the door.']}},{response:{scenes:[{description:'Elon Musk smiles.'}]}},
      {response:{quality_snapshot:{characterSheet:'Elon Musk',style:{look:'photoreal'}}}},
      {semProva:true,vereditos:['limpo']},{response:{abertura_3112:{url:url(2),de:'texto'}}},
      {response:{abertura_3112:{url:url(1),de:'folha'}}},{first:{image_urls:[url(1)]}},
      {response:{scene_captions:['Mara is 12.']}},{multi:true},{aspect:'16:9'},{vereditos:['limpo','barrado']},{script:'A 7-year-old boy.'},
      {response:{prompt:'A child plays with a dog.'}},{response:{kids_cartoon:true}},{response:{estrela_sobretaxa_cr:10}},{response:{brand:true}},
      {response:{prompt:'Donald Trump waves at the camera.'}},{response:{own_photo:true}},{response:{reference:['portrait']}},{response:{kling4_trial:{fala_2511:{modo:'falado'}}}},
      {response:{quality_snapshot:{style:{look:'animated3d'}}}},{p:{estilo:{look:'anime'}}},
      {p:{estilo:{look:'illustration'}},response:{quality_snapshot:{style:{look:'illustration',suffix:'flat line art'}}}},
      {first:{image_url:'https://unsafe.example/files/x'}},{first:{}},{p:{ideia:'A young boy at home'}}]){
      const x=await sim(o,m)
      assert.equal(x.result.evento.fonte,'nada',JSON.stringify(o))
      assert.equal(x.posts.length+x.probes.length+x.frames.length,0)
    }
    const x=await sim({expired:true,vereditos:['limpo']},m)
    assert.equal(x.result.evento.fonte,'nada')
    assert.deepEqual(x.probes,['HEAD'])
    assert.equal(x.frames.length,0)
  },
  async extra(m){
    for(const response of [{scene_captions:['Batman smiles.']},{dialogue:[{line:'Pikachu leaves.'}]},
      {kling4_trial:{scene_plan:[{action:'Spider-Man jumps.'}]}},{prompt:'Inspector Gadget returns home.'},
      {prompt:'The old man visits Arendelle.'}]){
      const x=await sim({response},m)
      assert.equal(x.result.evento.fonte,'nada',JSON.stringify(response))
      assert.equal(x.posts.length+x.frames.length+x.probes.length,0)
    }
  },
  async figures(m){
    for(const name of ['Spider-Man','Pikachu','Mickey','Batman']){
      for(const o of [...['prompt','idea','script','original_idea','voiceover_script'].map(k=>({response:{[k]:name+' returns.'}})),
        ...['ideia','roteiro','cena','fala'].map(k=>({p:{[k]:name+' returns.'}})),{script:name+' returns.'}]){
        const x=await sim(o,m)
        assert.equal(x.result.evento.fonte,'nada',JSON.stringify(o))
        assert.equal(x.posts.length+x.frames.length+x.probes.length,0)
      }
    }
  },
  async limits(m){
    const {mod}=await sim({dry:true},m)
    const db=bancoFalso({events:[]},{},{})
    let acessos=0
    const from=db.from
    db.from=(...args)=>{acessos++;return from(...args)}
    const take=(id,n)=>mod.reservarAbertura3112(db,id,String(n))
    assert.equal(await take(USER,0),true)
    acessos=0
    assert.equal(await take(USER,0),false)
    assert.equal(acessos,1)
    for(let i=1;i<3;i++) assert.equal(await take(USER,i),true)
    assert.equal(await take(USER,3),false)
    for(let i=3;i<40;i++) assert.equal(await take(String(i),i),true)
    assert.equal(await take(OTHER,41),false)
    const refused=await sim({denied:true,vereditos:['limpo']},m)
    assert.equal(refused.frames.length+refused.posts.length,0)
  },
  async clock(m){
    const x=await sim({race:true},m)
    assert.equal(x.result.evento.motivo,'prazo')
    assert.equal(x.posts.length,0)
    assert.equal(x.charged.length,0)
  },
  async chain(m){
    const response={abertura_3112:{de:'episodio',url:url(1),primeira:url(2)}}
    const root=await sim({response},m)
    assert.deepEqual(root.posts[0].body.image_urls,[url(2)])
    assert.equal(root.result.primeira,url(2))
    const last=await sim({response,expiredRoot:true},m)
    assert.deepEqual(last.posts[0]?.body.image_urls,[url(1)])
    assert.equal(last.result.primeira,url(2))
    const expired=await sim({response,expiredRoot:true,expired:true},m)
    assert.equal(expired.posts.length,0)
    const two=await sim({response,vereditos:['limpo']},m)
    assert.equal(two.result.primeira,url(2))
    assert.deepEqual(two.posts[0].body.image_urls,[url(2),url(4)])
  },
  async sources(m){
    for(const o of [{},{first:{start_image_url:url(1)}},{vereditos:['sem_conferir_entregue']},{vereditos:['limpo'],badFrame:true},{vereditos:['limpo'],slowFrame:true},{vereditos:['limpo']}]){
      const x=await sim(o,m),fim=o.vereditos?.[0]==='limpo'&&!o.badFrame&&!o.slowFrame
      const {body,model,signal}=x.posts[0]
      assert.equal(model,'fal-ai/nano-banana-pro/edit')
      assert.equal(x.posts.length,1)
      assert.equal(x.charged.length,1)
      assert.equal(x.result.foto?.url,url(3))
      assert.equal(x.result.evento.fonte,fim?'abertura+fim':'abertura')
      assert.deepEqual(body.image_urls,fim?[url(1),url(4)]:[url(1)])
      assert.equal(x.frames.length,o.vereditos?.[0]==='limpo'?1:0)
      if(x.frames.length)assert.equal(JSON.parse(x.frames[0].body).video_url,'https://v3.fal.media/files/movie.mp4')
      if(o.slowFrame){assert.ok(x.frames[0].signal.aborted);assert.equal(x.result.extracao,0.006)}
      assert.equal(x.moderated[0].signal,signal)
      assert.equal(x.critics.length,1)
      assert.doesNotMatch(JSON.stringify(x.result.evento),/http|park|dog/)
      assert.doesNotMatch(JSON.stringify(x.tables),/pic4/)
      for(const s of ['clown holds his dog','baker','blue suit in the park','overrides clothing and location','new pose','No text'])assert.ok(body.prompt.includes(s))
    }
    for(const vereditos of [[],['limpo']]){
      const x=await sim({dry:true,vereditos},m)
      assert.equal(x.result.fonte,vereditos.length?'abertura+fim':'abertura')
      assert.ok(x.result.pedido.includes('dog'))
      assert.equal(x.frames.length+x.posts.length,0)
    }
  },
  async failures(m){
    for(const o of [{noKey:true},{before:true},{fail:true},{block:true},{reject:true},{slow:true}]){
      const x=await sim(o,m)
      assert.equal(x.result.foto,null,JSON.stringify(o))
      assert.equal(x.charged.length,o.noKey||o.before?0:1)
      assert.equal(x.posts.length,o.noKey?0:1)
      if(o.reject)assert.equal(x.result.evento.motivo,'critico')
      if(o.slow){
        assert.equal(x.result.evento.motivo,'prazo')
        assert.ok(x.critics[0].signal.aborted&&x.posts[0].signal.aborted)
        x.late()
        await new Promise(r=>setImmediate(r))
        assert.equal(x.result.foto,null)
        assert.equal(x.charged.length,1)
      }
    }
  },
}
for(const [name,run] of Object.entries(cases)){await run();console.log('PASS',name)}
const mutants=[
  ['gates',"modo !== 'public'","false"],
  ['gates','body.episodio_da_abertura_3112 !== true','false'],
  ['gates','Number(body.duration) !== 15','false'],
  ['gates',"body.voice_mode === 'characters'",'false'],
  ['privacy',"v.status !== 'completed'",'false'],
  ['privacy',"v.published_via === 'quarantine'",'false'],
  ['privacy',"r.metadata?.veredito === 'barrado'",'false'],
  ['privacy','clipes.length !== 1','false'],
  ['privacy','anterior.look !== estilo.look','false'],
  ['privacy','linha(anterior) !== linha(estilo)','false'],
  ['privacy','aspect: p.aspect','aspect: "16:9"'],
  ['sources','fim.quadros.at(-1)','fim.quadros.at(0)'],
  ['sources','limpo ? midiaFal3112','true ? midiaFal3112'],
  ['sources','overrides clothing and location','ignores'],
  ['sources','referencias.push(url)','referencias.push(plano.foto)'],
  ['failures','stillFoiAprovado(visto.relato, edit.url)','true'],
  ['failures','          onPost()','          return'],
  ['clock',"throw new Error('prazo')","return"],
  ['limits',"ids('global', 40)","ids('global', 41)"],
  ['limits','ids(userId, 3)','ids(userId, 4)'],
  ['limits','ocupados.has(pedido)','false'],
  ['limits','!await autorizar().catch(() => false)','false'],
  ['chain','preferirPrimeira: true','preferirPrimeira: false'],
  ['chain','r?.foto ? plano.primeira','r?.foto && referencias.length===1 ? plano.primeira'],
  ['chain','primeira: origem.primeira','primeira: undefined'],
  ...['r.scene_captions,','r.dialogue,','registro(r.kling4_trial).scene_plan,',' || conhecidoNoDesenho2412(valor)'].map(k=>['extra',k,'']),
  ['figures','[textos, r.idea, r.script,','[r.idea, r.script,'],
  ...['r.idea,','r.script,'].map(k=>['figures',k,'']),
  ['sources','enviado ? 6','false ? 6'],
  ...['r.scene_prompts','r.scenes','r.quality_snapshot]'].map(k=>['privacy',k,k.endsWith(']')?'null]':'null']),
  ['failures',"r?.motivo ?? 'prazo'","r?.motivo ?? 'falha'"],
]
for(const [name,...m] of mutants){
  assert.ok(read(ep).includes(m[0]))
  await assert.rejects(()=>cases[name](m),e=>e.code==='ERR_ASSERTION',m[0])
}
console.log('PASS',mutants.length,'mutants')
async function checkCast(options,mutate){
  global.gc?.()
  const x=await filme({...options,cast:true,mutate})
  assert.equal(x.status,200,JSON.stringify(x.json).slice(0,260))
  assert.equal(x.edits.length,1)
  assert.equal(x.evt[0]?.resultado,'aprovada')
  const first=x.signed.scene_fal_inputs[0]
  const snapshot=x.signed.quality_snapshot
  console.log('cast',snapshot?.characters?.map(c=>c.nome),snapshot?.approvedStills?.[0]?.characterNames)
  assert.ok(snapshot?.characters?.some(c=>c.nome==='Mara'&&c.protagonista))
  assert.equal(x.gastos.no_motor,1)
  assert.match(x.video[0],/image-to-video/)
  assert.equal(first.image_url,url(3))
  assert.ok(!first.image_urls && !first.reference_image_urls)
  assert.ok(x.video[0].includes(url(3))&&!x.video[0].includes(sheetUrl))
  if(options.sheet) assert.ok(JSON.stringify(x.signed.quality_snapshot).includes(sheetUrl),'old sheet was actually loaded')
  if(options.pet){
    assert.ok(x.edits[0].includes('Toby') && x.edits[0].includes('dog'))
    assert.deepEqual(snapshot.approvedStills[0].characterNames,['Mara','Toby'])
  }
  assert.deepEqual(x.signed.abertura_3112,{de:'episodio',url:url(3),primeira:url(1)})
  assert.ok(!JSON.stringify(x.json).includes('abertura_3112'))
  console.log('PASS cast',options,x.signed.fal_models[0],first.image_url)
  return x
}
// Exercise the real preflight with the free-film ledger, the cohort checks and the paid boundary isolated.
const source=read(route)
async function motorDoPedido(src){
  const porta=src.match(/const reservaDaPorta0212 = async [^]*?\n    \}/)[0]
  const envio=src.match(/const lerMotor = async [^]*?const motor2511 = await [^\n]+/)[0]
  for(const valor of [null,'gemini','kling4','reserva']){
    let leituras=0
    const ler=async()=>{leituras++;return valor}
    const usar=new Function('motorDoFilmeGratis2511','cinematicAdmin','antecipada3112',fastTs(`
      return (async()=>{
        ${porta}
        await motorDaPorta3112()
        const vaga=await reservaDaPorta0212()
        if(!vaga.allowed)return vaga.reason
        ${envio}
        return motor2511
      })()`))
    assert.equal(await usar(ler,{},{}),valor==='reserva'?'chave_reserva':valor)
    assert.equal(leituras,1)
  }
}
await motorDoPedido(source)
for(const [de,para] of [['antecipada3112.motor || lerMotor()','lerMotor()'],['antecipada3112.motor ??= ler()','ler()']]){
  await assert.rejects(motorDoPedido(source.replace(de,para)),assert.AssertionError)
}
const start=source.indexOf('if (voz?.cabe && activeBirthClaim?.debitConfirmed')
const end=source.indexOf('        custoAbertura3112 += abertura.extracao',start)
assert.ok(start>0&&end>start)
async function budget(mutation){
  if(mutation) assert.ok(source.includes(mutation[0]),mutation[0])
  const original=source.slice(start,end)
  const local=mutation&&original.includes(mutation[0])
  const src=mutation&&!local?source.replace(...mutation):source
  const slice=local?original.replace(...mutation):original
  const release=src.match(/const soltarAntecipada3112 = async \(\) => \{[^]*?\n  \}/)[0]
  const transfer=src.match(/\.\.\.\(typeof reservada !== 'undefined' && reservada \? \{ reserve: async [^]*?\} : \{\}\),/)[0]
  const motor=src.match(/function motorDaPorta3112\(\) \{[^]*?\n    \}/)[0]
  const cleanup=src.slice(src.lastIndexOf('return publishCinematicResponse(')).split('\n').filter(l=>l.includes('await soltarAntecipada3112()'))
  assert.equal(cleanup.length,2)
  const code=`
    ${release}
    ${motor}
    let anchorActive=true,providerSubmissionMayExist,editEnviado3112,custoAbertura3112
    try {
      ${slice}
      }
      if (scenario==='throwAfter') throw Error('interrupted')
      if (scenario==='ready' || scenario==='retry') {
        const reservada=antecipada3112.reserva
        const taken=await ({${transfer}}).reserve()
        assert.ok(taken && taken===reservada)
      }
      if (['margin','quota','nullAfter','after'].includes(scenario)) assert.equal(antecipada3112.reserva,undefined)
      return anchorActive ? null : antecipada3112.teto
    } catch(err) {
      ${cleanup[0]}
      if(err.message!=='interrupted') throw err
      assert.equal(antecipada3112.reserva,undefined)
    } finally {
      ${cleanup[1]}
    }`
  for(const scenario of ['nullBefore','nullAfter','throwQuota','throwAfter','earlyReturn','ready','retry','group','cap','after','duplicate','margin','credit','voice','repeat','quota']){
    let paid=0,reserves=0,released=0,retries=0
    const admin=bancoFalso({events:[],kling4_trial_films:scenario==='margin'?[{
      request_day:new Date().toISOString().slice(0,10),reserved_milliusd:60000,country:'US'}]:[]},{},{})
    const env={scenario,assert,voz:{cabe:scenario!=='voice'},activeBirthClaim:{debitConfirmed:scenario!=='credit'},
      falaExigida2412:false,dupla2812:false,kling4TrialClipSeconds:()=>15,k4GratisMaxSeconds:15,
      porta0212:scenario==='repeat'?'gratis_repetido':null,retomadaSemH3_1012:false,casaExata0212:false,isPaidUser:false,
      paisDoRequest:()=> 'US',req:{headers:{}},aspectRequested:'9:16',acessoVidu3112:()=>({ativo:false}),
      contaDaCasaNoEnsaio2412:false,contaDaCasaExata2511:()=>false,user:{id:USER},body:{},cinematicAdmin:admin,
      grupoCheio:async(_a,_b,_c,after)=>scenario===(after?'nullAfter':'nullBefore')?null:scenario==='group'||scenario==='repeat'||(scenario==='after'&&after),
      cabemPerdas3112:load('@/lib/limiteCampanha3012.ts').cabemPerdas3112,
      antecipada3112:{},generationId:gen,novaTentativa1412:scenario==='retry',
      refDoDebito1412:id=>'debit-'+id,motorDoFilmeGratis2511:async()=>null,
      reservarNovaTentativaDoGratis1412:async(db,p)=>{
        retries++
        assert.equal(db,admin)
        assert.equal(p.refDoDebito?.(p.jobId),'debit-'+gen)
        return {allowed:true,release:async()=>released++}
      },
      reserveKling4Trial:async()=>{reserves++;return ['cap','duplicate'].includes(scenario)
        ?{allowed:false,reason:scenario}:{allowed:true,release:async()=>released++}},
      reservarAbertura3112:async()=>{if(scenario==='throwQuota')throw Error('interrupted');return scenario!=='quota'},pararNoTeto:t=>t,ctxDespacho:()=>({}),
      pedidoAbertura3112:()=>({}),pai3112:pai,abrirEpisodio3112:async(_,post,allow)=>{if(await allow()){paid++;post()}return {}}}
    const verdict=await new Function(...Object.keys(env),'return (async()=>{'+code+'})()')(...Object.values(env))
    assert.equal(paid,Number(['ready','retry','throwAfter','earlyReturn'].includes(scenario)),scenario)
    assert.equal(retries,Number(scenario==='retry'))
    if(['group','after','cap','nullBefore','nullAfter'].includes(scenario))assert.equal(verdict,scenario==='cap'?'geral':'outros')
    assert.equal(released,Number(['after','nullAfter','margin','quota','throwAfter','throwQuota','earlyReturn'].includes(scenario)),scenario)
    if(!['duplicate','cap'].includes(scenario))assert.equal(env.antecipada3112.reserva,undefined,scenario)
    if(['group','nullBefore'].includes(scenario))assert.equal(reserves,0)
    if(scenario==='ready')assert.equal(reserves,1)
  }
}
await budget()
const budgetMutants=[
  ['{ ...dados, refDoDebito: refDoDebito1412 }','dados'],
  ['novaTentativa1412 ? reservarNovaTentativaDoGratis1412 : reserveKling4Trial','reserveKling4Trial'],
  ['if (cheio !== false)','if (cheio)'],['if (excedido !== false)','if (excedido)'],
  ['if (!aceita) await soltarAntecipada3112()', 'if (false) await soltarAntecipada3112()'],
  ['delete antecipada3112.reserva','void 0'],
  ['delete antecipada3112.reserva\n          return reservada','return reservada'],
  ["&& antecipada3112.reserva) await soltarAntecipada3112()", "&& false) await soltarAntecipada3112()"],
  ['}, autorizar)','}, async () => true)'],['if (!reserva.allowed)','if (false)'],
  ['if (cheio !== false)','if (false)'],['if (excedido !== false)','if (false)'],
  ['activeBirthClaim?.debitConfirmed','true'],['voz?.cabe','true'],['undefined, 156','undefined, 0'],
  ['if (!gratis && await grupoCheio','if (false && await grupoCheio']]
for(const m of budgetMutants){
  await assert.rejects(()=>budget(m),e=>e.code==='ERR_ASSERTION',m[0])
}
console.log('PASS budget',budgetMutants.length,'mutants')
const real=await checkCast({sheet:true})
await checkCast({})
await checkCast({pet:true,vereditos:['limpo']})
const allowRef=["if (!(typeof abriu3112 !== 'undefined' && abriu3112)) try {","try {"]
assert.ok(source.includes(allowRef[0]))
for(const sheet of [true,false]) await assert.rejects(()=>checkCast({sheet},allowRef),e=>e.code==='ERR_ASSERTION')
console.log('PASS 2 cast mutants')
assert.equal(real.evt[0]?.resultado,'aprovada')
assert.equal(real.status,200)
assert.ok(real.video.some(v=>v.includes(url(3))))
assert.equal(real.gastos.no_motor,1)
assert.equal(real.gastos.usd,0.15)
assert.equal(real.edits.length,1)
assert.equal(real.flux.length,0)
assert.equal(real.json.kling4_trial.cost_usd,undefined)
assert.equal(real.trial.episodio_3112,true)
assert.equal(real.json.kling4_trial.episodio_3112,undefined)
assert.ok(!JSON.stringify(real.json).includes('abertura_3112'))
const {semDetalheDaQueda}=load('@/lib/cinematic/recusaDoMotor2812.ts')
const ambos={abertura_3112:{url:url(1),de:'texto'},kling4_trial:{episodio_3112:true,cost_usd:0.15,version:'v1'}}
assert.equal(JSON.stringify(semDetalheDaQueda(ambos)),JSON.stringify({kling4_trial:{version:'v1'}}))
assert.equal(ambos.kling4_trial.cost_usd,0.15)
assert.ok(ambos.abertura_3112)
assert.deepEqual(Object.keys(real.evt[0]).sort(),['fonte','motivo','ms','referencias','resultado'])
global.gc?.()
const semFim=await filme({erro:true,vereditos:[]})
assert.equal(semFim.status,502)
assert.equal(semFim.evt[0].fonte,'abertura')
assert.equal(semFim.edits.length,1)
assert.equal(semFim.gastos.usd,0.15)
assert.equal(semFim.gastos.feitas,1)
assert.ok(semFim.video.length>0)
global.gc?.()
const interrompido=await filme({interromper:true})
assert.equal(interrompido.edits.length,1)
assert.equal(interrompido.video.length,0)
assert.equal(interrompido.status,503)
assert.equal(interrompido.json.pending,true)
global.gc?.()
const fail=await filme({erro:true,vereditos:['limpo']})
assert.equal(fail.status,502)
assert.equal(fail.evt[0].fonte,'abertura+fim')
assert.equal(fail.edits.length,1)
assert.ok(fail.edits[0].includes(url(4)))
assert.ok(fail.gastos.usd>0.15&&fail.gastos.usd<0.157)
assert.ok(fail.video.length>=2&&fail.video.every(v=>v.includes(url(3))))
assert.ok(fail.video.some(v=>v.includes('start_image_url')))
global.gc?.()
const fallback=await filme({falha:true})
assert.equal(fallback.status,200)
assert.equal(fallback.edits.length,1)
assert.ok(fallback.flux.length>0)
assert.ok(fallback.envios.indexOf(fallback.edits[0])<fallback.envios.indexOf(fallback.flux[0]))
assert.deepEqual(fallback.credits,real.credits)
global.gc?.()
const dry=await filme({dry:true})
assert.equal(dry.json[nome].fonte,'abertura')
assert.equal(dry.edits.length,0)
assert.match(dry.json[nome].pedido,/bakery 0/)
assert.ok(!JSON.stringify(dry.json[nome]).includes('https:'))
global.gc?.()
const atualCliente=await filme({email:cliente,modo:'internal'})
for(const [email,rev,comum] of [[cliente,main,true],[cliente,main],[cliente,terceira],[casa,main]]){
  global.gc?.()
  const x=comum?await filme({email,comum,cast:true,modo:'internal'}):email===cliente?atualCliente:await filme({email,modo:'off'})
  const before=await filme({email,base:rev,comum,cast:!!comum})
  assert.equal(x.status,200)
  assert.equal(before.status,200)
  assert.ok(x.video.length>0)
  assert.equal(x.raw.length,before.raw.length)
  for(const [i,v] of x.raw.entries()){
    const expected=before.raw[i], j=[...v].findIndex((c,k)=>c!==expected[k])
    assert.ok(v===expected,'POST '+i+' byte '+j+' '+v.slice(Math.max(j-26,0),j+60)+' vs '+expected.slice(Math.max(j-26,0),j+60))
  }
  assert.deepEqual(x.credits,before.credits)
  assert.deepEqual(x.razao,before.razao)
  if(comum){
    assert.deepEqual(x.razao,[2355])
    assert.equal(x.fotos.length,1)
    assert.deepEqual(x.fotos,before.fotos)
  }
  for(const [label,atual,anterior] of [['resposta',x.json,before.json],['claim',x.signed,before.signed]]){
    const v=JSON.stringify(atual), expected=JSON.stringify(anterior)
    const j=v===expected?-1:v.split('').findIndex((c,k)=>c!==expected[k])
    assert.ok(v===expected,label+' byte '+j+' '+v.slice(Math.max(j-26,0),j+60)+' vs '+expected.slice(Math.max(j-26,0),j+60))
  }
  assert.equal(x.evt.length,0)
  if(email===casa){
    assert.equal(real.trial.cost_usd,before.trial.cost_usd+0.15)
    assert.deepEqual(real.razao,before.razao)
  }
}
console.log('PASS POST, cost, JSON, fallback, parity')
await provaDaAba()
