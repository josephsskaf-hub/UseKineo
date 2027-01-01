import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import ts from 'typescript'
import { mundoDaRota, pedirFilme, ENV_FALSO, bancoFalso } from './test-support/rota-do-filme-2412.mjs'
const USER='11111111-1111-4111-8111-111111111111', OTHER='33333333-3333-4333-8333-333333333333'
const pai='44444444-4444-4444-8444-444444444444',render='render-one',gen='film-one-123'
const secret=ENV_FALSO.SUPABASE_SERVICE_ROLE_KEY, url=n=>'https://v3.fal.media/files/pic'+n+'.jpg'
const ep='lib/cinematic/episodioDaAbertura3112.ts', route='app/api/generate-video-cinematic/route.ts'
const read=file=>readFileSync(file,'utf8').replace(/\r/g,'')
const {load}=mundoDaRota({usuario:{id:USER},tabelas:{},rpc:{}})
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
const main='273050859f0dd8c17cfb53ab5b9c06516d57bfcf'
const antigas=new Map([route,'lib/cinematic/recusaDoMotor2812.ts','lib/cinematic/personagemAjusteServer.ts',
  'lib/filmComplete/fotoDoMesmoFilme3112.ts','lib/safety/contentModeration.ts'].map(file=>
  [file,execFileSync('git',['show',main+':'+file],{encoding:'utf8',maxBuffer:4e6}).replace(/\r/g,'')]))
const instante=Date.now()
async function filme({email=casa,modo,base=false,erro=false,vereditos=[],falha=false,dry=false,interromper=false,sheet=false,cast=false,pet=false,credit=300,seconds=13.8,mutate}={}) {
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
  const r=await pedirFilme({email,perfil:{plan:'creator',has_paid:true,trial_status:null,video_credits:credit},script:roteiro,idea,segundosDaVoz:seconds,
    corpo:{...(sheet?{duration:15,voice_mode:'narrator',series_parent_video_id:pai}:request),script_mode:'verbatim',dialogue_or_ask:undefined,dialogue_idea:undefined,...(dry?{dry_run:true,como_cliente:true,episodio_da_abertura_3112:true}:{})},
    tabelas:dados({vereditos,sheet}),source:Object.assign((file,s)=>{
      if(file===route && mutate) s=s.replace(...mutate)
      if(base) s=antigas.get(file)??s
      if(file===ep && modo) s=s.replace("= 'internal'","= '"+modo+"'")
      if(interromper && file===route) s=s.replace('custoAbertura3112 += abertura.extracao',"throw new Error('after paid still')")
      // Each request runs in a fresh VM. Give both versions the same clock for the comparison.
      if((base||modo) && s.includes('Date.now(')) return 'Date.now = () => '+instante+';\n'+s
      return s
    },{oneWorld:true}),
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
  return {evt,gastos,trial,signed,edits,flux,video,raw:r.pedidos.filter(p=>p.metodo==='POST'&&p.url.includes('fal.run')).map(p=>p.url+' '+JSON.stringify(p.corpo)),envios:r.envios,json:r.json,status:r.status,credits:r.credito}
}

const cache=new Map()
function modulo(text,require,fetch,env=ENV_FALSO,timer=setTimeout,clock=Date) {
  if(!cache.has(text)) cache.set(text,ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText)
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
    const response={abertura_3112:{de:'texto',url:url(1),primeira:url(2)}}
    const root=await sim({response},m)
    assert.deepEqual(root.posts[0].body.image_urls,[url(2)])
    assert.equal(root.result.primeira,url(2))
    const last=await sim({response,expiredRoot:true},m)
    assert.deepEqual(last.posts[0].body.image_urls,[url(1)])
    const expired=await sim({response,expiredRoot:true,expired:true},m)
    assert.equal(expired.posts.length,0)
    const two=await sim({response,vereditos:['limpo']},m)
    assert.equal(two.result.primeira,null)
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
  ['chain','referencias.length === 1','true'],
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
  assert.deepEqual(x.signed.abertura_3112,{de:'texto',url:url(3),primeira:url(1)})
  assert.ok(!JSON.stringify(x.json).includes('abertura_3112'))
  console.log('PASS cast',options,x.signed.fal_models[0],first.image_url)
  return x
}
// Exercise the real preflight with the free-film ledger, the cohort checks and the paid boundary isolated.
const source=read(route)
const start=source.indexOf('if (voz?.cabe && activeBirthClaim?.debitConfirmed')
const end=source.indexOf('        custoAbertura3112 += abertura.extracao',start)
assert.ok(start>0&&end>start)
async function budget(mutation){
  const slice=source.slice(start,end)
  if(mutation) assert.ok(slice.includes(mutation[0]))
  const code=(mutation?slice.replace(...mutation):slice)+'\n}'
  for(const scenario of ['ready','group','cap','after','duplicate','margin','credit','voice','repeat','quota']){
    let paid=0,reserves=0,released=0
    const admin=bancoFalso({events:[],kling4_trial_films:scenario==='margin'?[{
      request_day:new Date().toISOString().slice(0,10),reserved_milliusd:60000,country:'US'}]:[]},{},{})
    const env={voz:{cabe:scenario!=='voice'},activeBirthClaim:{debitConfirmed:scenario!=='credit'},
      falaExigida2412:false,dupla2812:false,kling4TrialClipSeconds:()=>15,k4GratisMaxSeconds:15,
      porta0212:scenario==='repeat'?'gratis_repetido':null,retomadaSemH3_1012:false,casaExata0212:false,isPaidUser:false,
      paisDoRequest:()=> 'US',req:{headers:{}},aspectRequested:'9:16',acessoVidu3112:()=>({ativo:false}),
      contaDaCasaNoEnsaio2412:false,contaDaCasaExata2511:()=>false,user:{id:USER},body:{},cinematicAdmin:admin,
      grupoCheio:async(_a,_b,_c,after)=>scenario==='group'||scenario==='repeat'||(scenario==='after'&&after),
      cabemPerdas3112:load('@/lib/limiteCampanha3012.ts').cabemPerdas3112,
      antecipada3112:{},generationId:gen,novaTentativa1412:false,
      reservaDaPorta0212:async()=>({allowed:true}),reserveKling4Trial:async()=>{reserves++;return ['cap','duplicate'].includes(scenario)
        ?{allowed:false,reason:scenario}:{allowed:true,release:async()=>released++}},
      reservarAbertura3112:async()=>scenario!=='quota',pararNoTeto:t=>t,ctxDespacho:()=>({}),
      pedidoAbertura3112:()=>({}),pai3112:pai,abrirEpisodio3112:async(_,post,allow)=>{if(await allow()){paid++;post()}return {}}}
    const verdict=await new Function(...Object.keys(env),'return (async()=>{let anchorActive=true,providerSubmissionMayExist,editEnviado3112,custoAbertura3112;'+code+';return anchorActive ? null : antecipada3112.teto})()')(...Object.values(env))
    assert.equal(paid,Number(scenario==='ready'),scenario)
    if(['group','after','cap'].includes(scenario))assert.equal(verdict,scenario==='cap'?'geral':'outros')
    if(scenario==='after')assert.equal(released,1)
    if(scenario==='group')assert.equal(reserves,0)
    if(scenario==='ready')assert.equal(reserves,1)
  }
}
await budget()
for(const m of [['}, autorizar)','}, async () => true)'],['if (!reserva.allowed)','if (false)'],
  ['if (cheio !== false)','if (false)'],['if (excedido !== false)','if (false)'],
  ['activeBirthClaim?.debitConfirmed','true'],['voz?.cabe','true'],['undefined, 156','undefined, 0'],
  ['if (!gratis && await grupoCheio','if (false && await grupoCheio']]){
  await assert.rejects(()=>budget(m),e=>e.code==='ERR_ASSERTION',m[0])
}
console.log('PASS budget + 8 mutants')
const real=await checkCast({sheet:true})
await checkCast({})
await checkCast({pet:true})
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
const base=await filme({email:cliente,base:true})
for(const email of [cliente,casa]){
  global.gc?.()
  const x=await filme({email,modo:email===casa?'off':'internal'})
  const before=email===cliente?base:await filme({email,base:true})
  assert.equal(x.status,200)
  assert.equal(before.status,200)
  assert.ok(x.video.length>0)
  assert.equal(x.raw.length,before.raw.length)
  for(const [i,v] of x.raw.entries()){
    const expected=before.raw[i], j=[...v].findIndex((c,k)=>c!==expected[k])
    assert.ok(v===expected,'POST '+i+' byte '+j+' '+v.slice(Math.max(j-26,0),j+60)+' vs '+expected.slice(Math.max(j-26,0),j+60))
  }
  assert.deepEqual(x.credits,before.credits)
  for(const [label,atual,anterior] of [['resposta',x.json,before.json],['claim',x.signed,before.signed]]){
    const v=JSON.stringify(atual), expected=JSON.stringify(anterior)
    const j=v===expected?-1:v.split('').findIndex((c,k)=>c!==expected[k])
    assert.ok(v===expected,label+' byte '+j+' '+v.slice(Math.max(j-26,0),j+60)+' vs '+expected.slice(Math.max(j-26,0),j+60))
  }
  assert.equal(x.evt.length,0)
  if(email===casa)assert.equal(real.trial.cost_usd,before.trial.cost_usd+0.15)
}
console.log('PASS POST, cost, JSON, fallback, parity')
