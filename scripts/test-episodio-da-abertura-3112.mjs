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
const request={duration:15,series_text_parent:pai,voice_mode:'narrator'}
const input={userId:USER,pai,aspect:'9:16',estilo:{look:'photoreal'},cena:'A clown holds his dog and meets a baker.',fala:'She hands him a roll.',
  ideia:'He wears a blue suit in the park.',roteiro:'An old clown moves to the park.',seed:5}
const cliente='reader@external.example'
const linhas=['Every night, a shy baker leaves a loaf of bread outside his door.', 'One morning, he finds an old iron key inside the empty basket.', 'The key opens a hidden pantry full of rare spices behind his oven.']
const script=linhas.map((t,i)=>['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: bakery '+i+'] '+t).join('\n\n')
const nome='episodio_da_abertura_3112'
const pass=JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95})
// Snapshot of origin/main used for the merge. Compare the route and its changed dependencies.
const main='9e580d2bcc80bae2146da31a3a1c8c23caacd93c'
const antigas=new Map([route,'lib/cinematic/recusaDoMotor2812.ts','lib/cinematic/personagemAjusteServer.ts',
  'lib/cinematic/conversaQueSoma3112.ts','lib/safety/contentModeration.ts'].map(file=>
  [file,execFileSync('git',['show',main+':'+file],{encoding:'utf8',maxBuffer:4e6}).replace(/\r/g,'')]))
const instante=Date.now()
async function filme({email=casa,modo,base=false,erro=false,vereditos=[],falha=false,dry=false,interromper=false}={}) {
  let fila=0
  const r=await pedirFilme({email,perfil:{plan:'creator',has_paid:true,trial_status:null,video_credits:300},script,idea:'a shy baker finds a key in the basket',segundosDaVoz:13.8,
    corpo:{...request,script_mode:'verbatim',dialogue_or_ask:undefined,dialogue_idea:undefined,...(dry?{dry_run:true,como_cliente:true,episodio_da_abertura_3112:true}:{})},
    tabelas:dados({vereditos}),source:(file,s)=>{
      if(base) s=antigas.get(file)??s
      if(file===ep && modo) s=s.replace("= 'internal'","= '"+modo+"'")
      if(interromper && file===route) s=s.replace('custoAbertura3112 += abertura.extracao',"throw new Error('after paid still')")
      // Each module runs in a fresh VM. Give both versions the same clock for the comparison.
      if((base||modo) && s.includes('Date.now(')) return 'Date.now = () => '+instante+';\n'+s
      return s
    },
    iaAntes:t=>t.includes(url(3))?pass:/\\"descriptions\\"/.test(t)?JSON.stringify({descriptions:linhas.map((_,i)=>'Wide shot '+i+'. A shy baker in a white apron stands in his small bakery at night, warm light, moment '+i+'.')}):/casting/i.test(t)&&/characters/.test(t)?JSON.stringify({characters:[]}):/verdict/i.test(t)?pass:null,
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
  console.log('POST',r.status,evt[0]?.resultado??'-',trial?.cost_usd,edits.length,flux.length)
  return {evt,gastos,trial,signed,edits,flux,video,raw:r.pedidos.filter(p=>p.metodo==='POST'&&p.url.includes('fal.run')).map(p=>p.url+' '+JSON.stringify(p.corpo)),envios:r.envios,json:r.json,status:r.status,credits:r.credito}
}

const cache=new Map()
function modulo(text,require,fetch,env=ENV_FALSO,timer=setTimeout) {
  if(!cache.has(text)) cache.set(text,ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText)
  const out={}
  new Function('exports','require','fetch','process','setTimeout',cache.get(text))(out,require,fetch,{env},timer)
  return out
}
async function sim(o={},mutation) {
  const tables=dados(o), db=bancoFalso(tables,{},{}), req={...input,db,...o.p}
  const probes=[],posts=[],frames=[],critics=[],moderated=[],charged=[]
  const env={...ENV_FALSO,...(o.noKey?{FAL_KEY:''}:{})}
  const timer=(fn,n)=>setTimeout(fn,(o.slow&&n===25000)||(o.slowFrame&&n===6000)?2:n)
  let late
  const fetch=async(u,init)=>{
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
  deps['./personagemAjusteServer']=modulo(read('lib/cinematic/personagemAjusteServer.ts'),resolve,fetch,env)
  const src=read(ep)
  const mod=modulo(mutation?src.replace(...mutation):src,resolve,fetch,env,timer)
  const result=o.dry?await mod.ensaioAbertura3112(req):await mod.abrirEpisodio3112(req,()=>charged.push(1))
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
      if(o.slowFrame)assert.ok(x.frames[0].signal.aborted)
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
  ['failures','if (!signal.aborted && Date.now() < fim) onPost()','return'],
  ['failures',"r?.motivo ?? 'prazo'","r?.motivo ?? 'falha'"],
]
for(const [name,...m] of mutants){
  assert.ok(read(ep).includes(m[0]))
  await assert.rejects(()=>cases[name](m),e=>e.code==='ERR_ASSERTION',m[0])
}
console.log('PASS',mutants.length,'mutants')
const real=await filme()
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
  const {abertura_3112:prova,...resto}=x.signed
  for(const [label,atual,anterior] of [['resposta',x.json,before.json],['claim',resto,before.signed]]){
    const v=JSON.stringify(atual), expected=JSON.stringify(anterior)
    const j=v===expected?-1:v.split('').findIndex((c,k)=>c!==expected[k])
    assert.ok(v===expected,label+' byte '+j+' '+v.slice(Math.max(j-26,0),j+60)+' vs '+expected.slice(Math.max(j-26,0),j+60))
  }
  assert.equal(x.evt.length,0)
  if(email===casa)assert.equal(real.trial.cost_usd,before.trial.cost_usd+0.15)
}
console.log('PASS POST, cost, JSON, fallback, parity')
