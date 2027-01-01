// Offline route, intent and image pipeline with isolated provider and storage boundaries.
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import assert from 'node:assert/strict'
import { transform } from 'sucrase'
const fastTs=source=>transform(source,{transforms:['typescript','imports'],disableESTransforms:true}).code
import * as crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { posix } from 'node:path'
import { world, read, ts, USER, VIDEO, OTHER } from './test-support/upsell-filme15-harness-2610.mjs'

const route='app/api/film-complete/photos/route.ts', door='lib/filmComplete/fotosDaPorta2912.ts'
const photo='lib/filmComplete/fotoDeCena2912.ts', frame='lib/filmComplete/fotoDoMesmoFilme3112.ts'
const cinema='app/api/generate-video-cinematic/route.ts', redaction='lib/cinematic/recusaDoMotor2812.ts'
const files=[route,door,photo,frame,'lib/free15StillFlux0311.ts','lib/hollywood/anchors.ts']
const film='fal-ai/flux-pro/kontext', text='fal-ai/flux/schnell'
const secret='offline-fixture', url=n=>'https://v3.fal.media/files/opening-'+n+'.jpg'
const data=Uint8Array.of(255,216,255,...Array(20).fill(0))
const shots=['The old clown holds the caramel dog.', 'The dog runs to a new baker in blue.', 'The clown waves at the baker.']
const name='film15_door_photo_set', slot='film15_door_photo_slot'
const empty={photos:[null,null,null],pending:false}
const compileCache=new Map()
const legacy=new Map([route,door,photo].map(p=>[p,execFileSync('git',['show','a871b0a6e:'+p],{encoding:'utf8'})]))
function compile(src) {
  if(!compileCache.has(src)) compileCache.set(src,ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)
  return compileCache.get(src)
}


const leaks=['3D cartoon of a kindergartner painting','3D cartoon of Mia celebrating her 12th birthday',
  'blows out 9 candles','Desenho 3D sobre o 10º aniversário de Ana','Mara is 12','she is eleven',
  '3D cartoon of a freshman student in blue','b\u200boy','g\u200birl','мальчик','12歳','طفل','3D cartoon for ages 8 to 12','A club for ages 10 to 12 meets here']
leaks.push('ages: 8 to 12','ages 8 and 12','ages eight to twelve','idades 8 a 12','idades de 8 a 12',
  'edades 8 a 12','8 to 19 years old','de 8 a 18 anos')
const faixas=['8-19-year-old','8 to 19-year-old','8-19 yrs old','8 to 19 yrs old','8 to 18 y/o',
  'ages 8 through 12','ages 8 thru 12','de 8 até 18 anos','idades entre 8 e 12','edades entre 8 y 12']
faixas.push('8-19-year-olds','8 to 19-year-olds','8-19y/o','8-19yo','ages 8—12','ages 8~12',
  'Aged between 8 and 12','Ages from 8 to 12','8 to 12 yrs')
leaks.push(...faixas)
const adults=['The shop opens from 8 to 12 on Thursdays.', 'A baker serves between 8 and 12 guests.',
  'The clock reads 8—12 hours remaining.', 'The price is $8~12 per loaf.',
  'The route takes 8 to 12 minutes.', 'The curator labels shelves 8 through 12.',
  'Os músicos ensaiam de 8 até 12 horas.', 'El chef prepara entre 8 y 12 platos.',
  'The tailor is 28 years old.', 'The pottery class welcomes ages 28 to 42.',
  'from 8 to 12 o\'clock','8-12 hours later','between 8 and 12 people','8 through 12 on the dial',
  'The bakery opens at 6-7. The baker waves to the neighbors.',
  'The baker sells 2-3 loaves every morning.',
  'She has owned the shop for 30 years.',
  'The chef starts at 5 a.m. before the sun rises.',
  'He lights one of 12 lanterns outside the tavern.',
  'The florist sells roses for $12 a dozen.', 'At 6:30 a.m., the bus pulls away.',
  'Lunch for two costs $15. The couple leaves a tip.', 'The cyclist rides 12 miles before breakfast.',
  'A baker fills 4 trays and turns off the oven.', 'Every morning the chef buys 10 eggs.',
  'Two mechanics work from 9 to 5.', 'The shop closes at 7 p.m. The street falls silent.',
  'A musician plays three songs at the wedding.', 'The couple pays €8 for a ticket.',
  'A photographer uses a 35mm lens.', 'Two workers light the stage at 18:00.',
  'The waitress carries 3 cups of tea.', 'A mechanic repairs 2-4 bikes per day.',
  'A sailor sails for 12 hours.', 'They have been married for 25 years.',
  'The actor returns after 20 years abroad.', 'A pianist counts 4 beats.',
  'The manager opens the shop at 8 a.m.', 'He opens a box with 6 bottles.',
  'The courier rides 7 kilometers.', 'A guide sells 15 tickets for the tour.',
  'The customer pays $4.50 for his coffee.', 'A woman buys two apples for 1 dollar.',
  'At 11:30 the old clown bows.', 'She is 31 years old and runs a bakery.',
  'The ferry leaves at 5:15 p.m.', 'The dog chases 2 pigeons.',
  'A baker divides the dough into 8 pieces.', 'Three adults meet at noon.',
  'A 45-year-old doctor drives home.', 'A carpenter sands 12 wooden chairs.',
  'The customer asks for 3 more cookies.', 'A chef cooks for 6 people.',
  'The gardener works for 2 hours and plants 5 trees.'
]

let complete
async function builders(){
  const script=shots.map((q,i)=>['HOOK','MICRO REWARD 1','PAYOFF'][i]+': [Pexels: '+q+'] '+[
    'Every night, a shy baker leaves a loaf of bread outside his door.',
    'One morning, he finds an old iron key inside the empty basket.',
    'The key opens a hidden pantry full of rare spices behind his oven.'][i]).join('\n\n')
  const x=await pedirFilme({email:'reader@external.example',perfil:{plan:'creator',has_paid:true,trial_status:null,video_credits:300},
    script,idea:'a shy baker finds a key in the basket',segundosDaVoz:13.8,
    corpo:{script_mode:'verbatim',voice_mode:'narrator',dialogue_or_ask:undefined,dialogue_idea:undefined,abertura_3112:{de:'texto',url:url(7)}},
    source:Object.assign((path,s)=>path===cinema?s+'\nexport {buildFalInput,SEEDANCE_I2V_MODEL}':s,{oneWorld:true,fastTs}),
    iaAntes:t=>t.includes('fal.media/files/')?JSON.stringify({verdict:'PASS',issues:[],reason:'clear',score:95}):
      /\\"descriptions\\"/.test(t)?JSON.stringify({descriptions:shots.map((_,i)=>'Wide shot '+i+'. A shy baker in a white apron stands in his small bakery at night, warm light, moment '+i+'.')}):
      /casting/i.test(t)&&/characters/.test(t)?JSON.stringify({characters:[]}):null,
    redeAntes:async u=>u.includes('/requests/')&&!u.includes('/status')?Response.json({images:[{url:url(1),width:720,height:1280}]}):null})
  assert.equal(x.status,200)
  const signed=x.claim.find(e=>e.metadata?.response)?.metadata.response
  assert.equal(signed.abertura_3112?.url,url(1))
  assert.equal(signed.abertura_3112.de,'texto')
  assert.equal(signed.scene_fal_inputs[0].image_url,url(1))
  assert.ok(!JSON.stringify(x.json).includes('abertura_3112'))
  complete=structuredClone(signed)
  const {load}=x.mundo
  const {buildKling4TrialInput}=load('@/lib/kling4Trial.ts')
  const {geminiDoGratis0212,geminiDoKling4,GEMINI_OMNI_REF_MODEL}=load('@/lib/cinematic/geminiNaEsteira2511.ts')
  const {traduzirVidu3112}=load('@/lib/cinematic/reservaVidu3112.ts')
  const {buildFalInput,SEEDANCE_I2V_MODEL}=load('@/'+cinema)
  const kling=buildKling4TrialInput(shots,[url(1)])
  const omni=geminiDoGratis0212('on',kling.model,kling.input)
  const ref=buildKling4TrialInput(shots.slice(0,2),[],{voiceovers:shots.slice(0,2),wordsPerSecond:3,
    fixedCharacter:{imageUrl:url(1),continuity:'Keep @Image1 as the clown.'}})
  const omniRef=geminiDoKling4(ref.input,['the clown'])
  const vidu=traduzirVidu3112(omni.entrada),viduRef=traduzirVidu3112(omniRef)
  assert.ok(vidu.ok&&viduRef.ok,JSON.stringify([vidu.motivo,viduRef.motivo]))
  const classic=buildFalInput(SEEDANCE_I2V_MODEL,shots[0],true,false,5,url(1),42,false,'9:16')
  assert.equal(classic.duration,'5')
  assert.match(omni.entrada.prompt,/0-5 s/)
  assert.match(omniRef.prompt,/0-\d+ s/)
  return [{model:omni.model,input:omni.entrada},vidu.pedido,kling,{model:SEEDANCE_I2V_MODEL,input:classic},
    {model:GEMINI_OMNI_REF_MODEL,input:omniRef},viduRef.pedido,ref]
}
const motors=await builders()
global.gc?.()

async function setup(o={}, mutation) {
  const ctx=world(), { db,tables }=ctx
  const { uuidFrom,utcDay }=ctx.load('lib/freeRedo/core.ts')
  const birth=ctx.load('lib/cinematic/claim.ts'), compose=ctx.load('lib/composeClaim.ts')
  const from=db.from
  db.from=table=>{
    const q=from(table)
    q.contains=(col,obj)=>{
      for(const [key,value] of Object.entries(obj)) q.eq(col+'->>'+key,value)
      return q
    }
    return q
  }
  Object.assign(tables.videos[0],{topic:'An old clown',script:o.script??'The old clown holds a dog. He takes a bow.',published_via:o.quarantine?'quarantine':null})
  const owner=ctx.load('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
  ctx.user={id:USER,email:o.house?owner:'external@fixture.invalid'}
  const aspect=o.aspect??'9:16'
  const render=tables.videos[0].render_id, gen='original-generation'
  if(!o.sample) {
    const intent=await ctx.service.createFilmCompleteIntent(db,USER,VIDEO,'film_ready')
    const lines=['One evening.','A new visitor.','The show ends.']
    Object.assign(tables.events.find(e=>e.id===intent.id).metadata,{
      created_at:new Date(ctx.now).toISOString(),
      preview_scenes:lines,preview_version:ctx.load('lib/filmComplete/continuacao2412.ts').CONTINUACAO_VERSION,
      dispatch_prompt:'[Pexels: opening] Before.\n[Pexels: second] Before again.\n'+
        shots.map((s,i)=>'[Pexels: '+s+'] '+lines[i]).join('\n\n'),
      source_generation_id:o.noSnapshot?null:o.mismatch?'another':gen,source_aspect:o.format??aspect,source_quality:o.noSnapshot?null:{version:'film_quality_2910_v1',sourceGenerationId:o.mismatch?'another':gen,
        style:{look:'animated3d',suffix:'clay animation',lookPhrase:'3D cartoon'},characters:[]}
    })
  }
  const quality='cinematic_ai', cost=15, engine='seedance'
  const composeId=compose.composeClaimId(USER,gen)
  tables.events[0]={id:composeId,user_id:USER,name:compose.COMPOSE_CLAIM_EVENT,path:compose.COMPOSE_CLAIM_PATH,session_id:gen,
    metadata:{generation_id:gen,status:'done',render_id:render,quality,cost,authority:compose.signComposeClaim(secret,{
      claimId:composeId,userId:USER,generationId:gen,status:'done',renderId:o.badCompose?'other':render,quality,cost})}}
  const userId=o.foreign?OTHER:USER, id=birth.cinematicClaimId(userId,gen)
  const status=o.released?'released':'settled', fingerprint='a'.repeat(64)
  const falRequestIds=['019b7a12-11-45af','job-2'],falModels=Array(2).fill((o.motor??motors[0]).model)
  const authorizedCompletedUrls=[o.failedFirst?null:'https://v3.fal.media/files/movie.mp4','https://v3.fal.media/files/end.mp4']
  const first=structuredClone(o.first??o.motor?.input??(aspect==='9:16'?motors[0].input:{image_url:url(1),aspect_ratio:aspect}))
  const response={generationId:gen,quality,aspect,fal_request_ids:falRequestIds,fal_models:falModels,
    prompt:'An old clown in a dim room.',voiceover_script:'He tells a story.',quality_snapshot:{portraitUrl:null,characterReferences:[]},
    still_critic:{cenas:[{cena:1,url_final:url(1)}]},abertura_3112:{de:'texto',url:first.image_url??first.start_image_url??url(1)},
    scene_fal_inputs:[first,{image_url:url(2)}],...o.response}
  if(o.old) delete response.abertura_3112
  if(o.complete) Object.assign(response,complete,{generationId:gen,fal_request_ids:falRequestIds,fal_models:falModels})
  const responseHash=birth.cinematicValueHash(response)
  const resolutionReason=o.released?'provider_failed_refunded':'provider_submitted_and_debited',resolutionReference='cinematic-'+id
  const authority=birth.signCinematicClaim(secret,{claimId:id,userId,generationId:gen,status,fingerprint,creditCost:cost,quality,engine,
    falRequestIds,falModels,authorizedCompletedUrls,responseHash,resolutionReason,resolutionReference})
  if(o.tamper) response.scene_fal_inputs[0].image_url=url(4)
  if(!o.missing) tables.events.push({id,user_id:userId,name:birth.CINEMATIC_CLAIM_EVENT,path:birth.CINEMATIC_CLAIM_PATH,session_id:gen,
    metadata:{generation_id:gen,credit_cost:cost,quality,engine,status,fingerprint,fal_request_ids:falRequestIds,
      fal_models:falModels,authorized_completed_urls:authorizedCompletedUrls,response,response_hash:responseHash,
      resolution_reason:resolutionReason,resolution_reference:resolutionReference,authority}})
  if(o.incomplete) tables.videos[0].status='processing'
  if(o.paid) ctx.pay()
  if(o.wrong) tables.videos[0].user_id=OTHER
  if(o.full) for(let i=0;i<40;i++) tables.events.push({name:slot,id:uuidFrom('kineo:film-door:slot:'+utcDay(ctx.now)+':'+i)})
  const jobs=[],reads=[],filesSaved=[],checks=[],submissions=[],timeouts=[],clocks=new Map()
  const snapshots=structuredClone(tables.events)
  db.storage={
    getBucket:async b=>({data:{public:o.publicBucket||b!=='quarantine'}}),
    from:b=>({
      upload:async(path,bytes,opts)=>{
        filesSaved.push({path,b,upsert:opts.upsert,bytes:bytes.length})
        return {error:null}
      },
      list:async folder=>({data:filesSaved.filter(f=>f.path.startsWith(folder+'/')).map(f=>({name:posix.basename(f.path)}))}),
      createSignedUrls:async(paths,ttl)=>({data:paths.map(path=>({path,signedUrl:'https://private.invalid/'+path+'?ttl='+ttl}))})
    })
  }
  const providers={
    'node:crypto':crypto,
    'next/server':{NextResponse:Response},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user:ctx.user}})}})},
    '@/lib/filmComplete/server':{...ctx.service,filmCompleteAdmin:()=>db},
    '@/lib/posResposta':{depoisDaResposta:()=>false},
    '@/lib/safety/contentModeration':{moderateContent:async c=>{
      checks.push(c)
      if(o.payDuring && c.stage==='input') ctx.pay()
      const denied=c.stage==='input'?o.blockText:o.blockImage
      return {ok:!(denied && c.text.includes('runs to'))}
    }},
    '@/lib/falQueue':{submitFalQueueOnce:async(model,input,_,signal)=>{
      submissions.push(model)
      if(model===film && input.prompt.includes('runs to') && o.refused) throw Object.assign(Error('422'),{ambiguous:false})
      jobs.push({model,input})
      if(model===film && input.prompt.includes('runs to') && o.ambiguous) throw Object.assign(Error('lost'),{ambiguous:true})
      return String(jobs.length)
    }},
    '@fal-ai/client':{fal:{config(){},queue:{
      subscribeToStatus:async(model,{requestId,abortSignal})=>{
        if(o.payInQueue) ctx.pay()
        if(o.slow && jobs[+requestId-1].input.prompt.includes('runs to')) {
          clocks.get(abortSignal).abort()
          return new Promise(()=>{})
        }
        return {request_id:requestId,status:'COMPLETED'}
      },
      result:async(_, {requestId})=>({data:{images:[{url:'https://v3.fal.media/files/'+requestId}]}})
    }}}
  }
  const fetch=async(u,init)=>{
    if(/^https:\/\/v3\.fal\.media\/files\/\d+$/.test(u)) return new Response(data)
    reads.push(u)
    if(init.method!=='HEAD'||init.redirect!=='error'||init.cache!=='no-store'||!clocks.has(init.signal)) throw Error('unsafe probe')
    if(o.headTimeout) { clocks.get(init.signal).abort(); throw Error('timeout') }
    if(o.payHead) ctx.pay()
    return new Response(null,{status:o.expired?410:200,headers:{'content-type':o.html?'text/html':'image/jpeg'}})
  }
  const signals={timeout(ms){const c=new AbortController();clocks.set(c.signal,c);timeouts.push(ms);return c.signal}}
  const cache=new Map()
  function load(file) {
    if(cache.has(file)) return cache.get(file)
    const out={}
    cache.set(file,out)
    let src=o.base && legacy.has(file)?legacy.get(file):read(file)
    if(o.off && file===frame) src=src.replace("'public' = 'public'","'public' = 'off'")
    if(mutation && mutation[0]===file) src=src.replace(mutation[1],()=>mutation[2])
    function resolve(key) {
      if(Object.hasOwn(providers,key)) return providers[key]
      const rel=(key.startsWith('@/')?key.slice(2):posix.join(posix.dirname(file),key))+'.ts'
      return files.includes(rel)?load(rel):ctx.load(rel)
    }
    const Clock=class extends Date {static now(){return ctx.now}}
    new Function('require','exports','process','fetch','Date','AbortSignal',compile(src))(resolve,out,{env:{FAL_KEY:'fake',SUPABASE_SERVICE_ROLE_KEY:secret}},fetch,Clock,signals)
    return out
  }
  const post=async(extra={})=>{
    const req=ctx.request('https://www.usekineo.com/api/film-complete/photos',
      {videoId:VIDEO,shot:'browser text',image_url:'https://arbitrary.invalid/image',...(o.sample?{sample:o.sample}:{}),...extra})
    const res=await load(route).POST(req)
    return {status:res.status,body:await res.json()}
  }
  const [res,other]=o.tabs?await Promise.all([post(),post()]):[await post()]
  const report=tables.events.find(e=>e.name===name)?.metadata
  return {res,other,pay:ctx.pay,jobs,reads,checks,filesSaved,report,post,submissions,timeouts,events:tables.events,snapshots}
}

const cases={
  async motors(m){
    if(!m){
      const full=await setup({complete:true})
      assert.deepEqual(full.report.fontes,['filme','filme','filme'],'full film submission')
    }
    for(const [i,motor] of motors.entries()){
      const x=await setup({motor},m)
      const expected=i<4?'filme':'texto'
      assert.deepEqual(x.report.fontes,Array(3).fill(expected),motor.model)
      assert.deepEqual(x.reads,i<4?[url(1)]:[])
    }
  },
  async origin(m){
    const get=file=>{
      const out={},src=read(file)
      const code=m&&m[0]===file?src.replace(m[1],m[2]):src
      const w=world()
      new Function('require','exports',compile(code))(k=>w.load((k.startsWith('@/')?k.slice(2):posix.join(posix.dirname(file),k))+'.ts'),out)
      return out
    }
    const make=get(frame).provarAbertura3112
    const response={scene_fal_inputs:[motors[2].input]}
    const set=new Set([url(1)])
    assert.equal(make(response,url(1),new Set()),null)
    assert.equal(make(response,url(2),set),null)
    const prova=make(response,url(1),set)
    assert.deepEqual(prova,{url:url(1),de:'texto'})
    assert.deepEqual(make(response,url(1),null,url(2)),{url:url(1),de:'episodio',primeira:url(2)})
    assert.equal(make(response,url(2),null,url(1)),null)
    assert.equal(make(response,url(1),null,'https://invalid.example/picture'),null)
    const full={...response,abertura_3112:prova}
    assert.deepEqual(get(redaction).semDetalheDaQueda(full),response)
    assert.equal(full.abertura_3112,prova)
  },
  async derived(m){
    const response={abertura_3112:{url:url(1),de:'episodio',primeira:url(2)}}
    const x=await setup({response},m)
    assert.deepEqual(x.reads,[url(2)])
    assert.deepEqual(x.report.fontes,['filme','filme','filme'])
    assert.ok(x.jobs.every(j=>j.input.image_url===url(2)))
    const expired=await setup({response,expired:true},m)
    assert.deepEqual(expired.reads,[url(2)])
    assert.deepEqual(expired.report.fontes,['texto','texto','texto'])
    for(const change of [{de:'folha'},{url:url(3)},{primeira:undefined},{primeira:url(1)},{primeira:'http://invalid.example/a'}]){
      const y=await setup({response:{abertura_3112:{...response.abertura_3112,...change}}},m)
      assert.deepEqual(y.reads,[],JSON.stringify(change))
    }
  },
  async ranges(m){
    const source=read(frame).match(/function faixaDeIdade\([^]*?\n\}/)[0]
    if(m)assert.ok(source.includes(m[1]))
    const fn=new Function('numeroDeMenor2512',fastTs(m?source.replace(m[1],m[2]):source)+';return faixaDeIdade')(
      world().load('lib/cinematic/idadePresa2512.ts').numeroDeMenor2512)
    for(const prompt of faixas)assert.equal(fn(prompt),true,prompt)
    for(const prompt of adults)assert.equal(fn(prompt),false,prompt)
  },
  async proof(m){
    const old=await setup({base:true,old:true})
    for(const opts of [{old:true},{response:{abertura_3112:{url:url(1),de:'folha'}}},
      {response:{abertura_3112:{url:url(2),de:'texto'}}},{first:{image_url:url(1),image_urls:[url(2)]}}]){
      const x=await setup(opts,m)
      assert.deepEqual(x.jobs,old.jobs)
      assert.deepEqual(x.reads,[])
    }
  },
  async rules(m){
    for(const prompt of ['3D cartoon of a kindergartner painting','Mara is 12','blows out 9 candles',
      'g\u200birl','طفل','A trainee sings','ze is tien jaar','born in 2015','a 12 y.o.','👶']){
      const x=await setup({response:{prompt}},m)
      assert.deepEqual(x.reads,[],prompt)
    }
    for(const response of [{scene_prompts:['A boy']},{quality_snapshot:{characterSheet:'Mara is 12'}},
      {kling4_trial:{scene_plan:[{text:'A young boy.'}]}},{kling4_trial:{scene_plan:[{description:'A young girl.'}]}}]){
      assert.deepEqual((await setup({response},m)).reads,[],JSON.stringify(response))
    }
    const x=await setup({response:{scene_fal_inputs:[{image_url:url(1),text:'A boy'}],scene_prompts:['0-5 s (shot 1): The baker opens at 6-7.'],duration:'15',prompt:'Scene 1: The baker smiles.',
      quality_snapshot:{characters:[{id:'12',name:'Mara',canonica:'An adult baker.'}]}}},m)
    assert.deepEqual(x.reads,[url(1)])
  },
  async age(m){
    const missed=[],blocked=[]
    for(const prompt of leaks){
      const x=await setup({response:{prompt}},m)
      if(x.reads.length||x.report.fontes[0]!=='texto') missed.push(prompt)
    }
    for(const prompt of adults){
      const x=await setup({response:{prompt}},m)
      if(x.reads.length!==1||x.report.fontes[0]!=='filme') blocked.push(prompt)
    }
    if(!m) console.log('ages',leaks.length-missed.length,leaks.length,'adults',adults.length-blocked.length,adults.length,{missed,blocked})
    assert.equal(leaks.length,41)
    assert.equal(adults.length,54)
    assert.deepEqual(blocked,[])
    assert.deepEqual(missed,[])
  },
  async names(m){
    const sample=['Donald J. Trump opens the door.','Mickey Mouse and Spider-Man meet Pikachu.',
      "Nike, Coca-Cola, McDonald's, iPhone, Louis Vuitton and Ferrari."]
    const x=await setup({sample,house:true},m)
    assert.ok(x.jobs.length===3&&x.jobs.every(j=>j.model===film))
    if(!m)console.log('names',x.jobs.map(j=>j.input.prompt.split('picture. ')[1].split(' New pose')[0]))
    assert.doesNotMatch(x.jobs[0].input.prompt,/Donald|Trump/)
    assert.doesNotMatch(x.jobs[1].input.prompt,/Mickey|Spider-Man|Pikachu/)
  },
  async opening(m) {
    const x=await setup({},m)
    assert.equal(x.jobs.length,3)
    assert.deepEqual(x.reads,[url(1)])
    assert.equal(x.checks.filter(c=>c.stage==='input').length,3)
    assert.equal(x.checks.filter(c=>c.stage==='output').length,3)
    assert.ok(x.checks.every(c=>c.omitEvidenceText===true && c.userId===USER))
    for(const [i,{model,input}] of x.jobs.entries()) {
      assert.equal(model,film)
      assert.equal(input.image_url,url(1))
      assert.equal(input.output_format,'png')
      assert.equal(input.aspect_ratio,'9:16')
      assert.equal(input.prompt,'A new moment in the same film. The same characters, faces, hair, makeup, clothes, animals, place and light as in this picture. '+shots[i]+' New pose and framing, vertical. No text, captions or logos.')
      assert.ok(input.prompt.length<=500)
    }
    assert.equal(x.report.usd,0.12)
    assert.deepEqual(x.report.fontes,['filme','filme','filme'])
    assert.equal(x.filesSaved.length,3)
    assert.ok(x.filesSaved.every(f=>f.b==='quarantine' && f.upsert===false && f.bytes>0))
    assert.ok(x.res.body.photos.every(p=>p.endsWith('?ttl=3600')))
    assert.equal(x.events.filter(e=>e.name===slot).length,1)
    assert.doesNotMatch(JSON.stringify(x.events.filter(e=>[slot,name].includes(e.name))),/clown|baker|https:|browser text/)
    assert.deepEqual(await x.post(),x.res)
    assert.equal(x.jobs.length,3)
    assert.deepEqual((await x.post({readOnly:true})).body,x.res.body)
    assert.equal(x.jobs.length,3)
  },
  async fallback(m) {
    for(const opts of [{missing:true},{foreign:true},{mismatch:true},{released:true},{badCompose:true},{tamper:true},
      {failedFirst:true},{first:{}},{first:{image_urls:[null,url(2)]}},{format:'16:9'},{format:'invalid'},
      {first:{image_url:url(1),aspect_ratio:'16:9'}},{response:{scene_fal_inputs:[]}},
      ...['http://v3.fal.media/files/1','https://fal.media/files/1','https://v3.fal.media.evil.com/files/1',
        'https://a@v3.fal.media/files/1','https://v3.fal.media:99/files/1','https://v3.fal.media/other/1',
        'https://v3.fal.media/files/../1'].map(image_url=>({first:{image_url}}))]) {
      const x=await setup(opts,m)
      assert.deepEqual(x.report.fontes,['texto','texto','texto'],JSON.stringify(opts))
      assert.equal(x.report.usd,0.009)
      assert.equal(x.jobs.length,3)
      assert.ok(x.jobs.every(j=>j.model===text && j.input.prompt.includes('clay animation') && !j.input.image_url),JSON.stringify(opts))
      assert.deepEqual(x.reads,[])
    }
    for(const o of [{expired:true},{headTimeout:true},{html:true}]) {
      const x=await setup(o,m)
      assert.deepEqual(x.reads,[url(1)])
      assert.deepEqual(x.report.fontes,['texto','texto','texto'])
      assert.equal(x.timeouts[0],2000)
    }
    const x=await setup({noSnapshot:true,first:{start_image_url:url(1)}},m)
    assert.deepEqual(x.reads,[url(1)])
    assert.deepEqual(x.report.fontes,['filme','filme','filme'])
  },
  async privacy(m) {
    for(const response of [
      ...['logo_url','productImage','saved_character','characterImage','selfie_url','face_url'].map(key=>({[key]:url(1)})),
      ...['user-footage','renders/images','quarantine','brands','logos','characters'].map(folder=>({quality_snapshot:{characterReferences:[{url:'https://server.invalid/'+folder+'/private'}]}})),
      ...['Show my brand logo on a mug','foto do meu rosto','saved character'].map(prompt=>({prompt})),
      {estrela_sobretaxa_cr:0},{estrela_sobretaxa_cr:20},{kids_cartoon:{character:'cat'}},
      {has_reference:true},{useOwnPhoto:true},{source:'brand_kit'},{asset:'images/user/refs/p.jpg'},
      {reference:['a']},{own_photo:true},{brand:{logo:'private'}},{characterId:'saved'},{mode:'own photo'},
      {prompt:'A clown and his 9-year-old niece'},{voiceover_script:'Uma menina chega à sala.'},
      {scenes:['The toddler waves.']},{scene_captions:['A child sings']},{scene_captions:['👶']},
      {prompt:'The protagonist is the person in the reference photo(s)'},{quality_snapshot:{portraitUrl:'private'}},
      {scene_fal_inputs:[{image_url:url(1)},{referenceImageUrls:['private']}]},
      {brollScenes:[{userFootageUrl:'private'}]}]) {
      const x=await setup({response},m)
      assert.deepEqual(x.reads,[],JSON.stringify(response))
      assert.deepEqual(x.report.fontes,['texto','texto','texto'])
    }
    const y=await setup({script:'A boy runs to the lake. He sees the sun.'},m)
    assert.deepEqual(y.reads,[])
    assert.equal(y.jobs.length,3)
    const z=await setup({house:true,sample:shots,response:{ownPhoto:true}},m)
    assert.deepEqual(z.reads,[])
    assert.deepEqual(z.res.body.fontes,['texto','texto','texto'])
  },
  async race(m) {
    const x=await setup({tabs:true},m)
    assert.ok(x.other.body.pending||x.res.body.pending)
    assert.equal(x.events.filter(e=>e.name===slot).length,1)
    assert.equal(x.events.filter(e=>e.name===name).length,1)
    assert.equal(x.jobs.length,3)
    assert.deepEqual(x.reads,[url(1)])
    x.pay()
    assert.deepEqual((await x.post({readOnly:true})).body,empty)
    const late=await setup({payInQueue:true},m)
    assert.deepEqual(late.res.body,empty)
    assert.equal(late.jobs.length,3)
    assert.equal(late.report.usd,0.12)
    assert.deepEqual((await late.post()).body,empty)
    for(const opts of [{payHead:true},{payDuring:true}]) {
      const y=await setup(opts,m)
      assert.equal(y.jobs.length,0)
      assert.equal(y.filesSaved.length,0)
      assert.deepEqual(y.res.body,empty)
      assert.equal(y.report.usd,0)
    }
  },
  async declined(m) {
    const x=await setup({refused:true},m)
    assert.equal(x.submissions.length,4)
    assert.equal(x.jobs.length,3)
    assert.deepEqual(x.report.fontes,['filme','texto','filme'])
    assert.equal(x.jobs.filter(j=>j.model===text && j.input.prompt.includes('runs to')).length,1)
    assert.equal(x.report.usd,0.083)
  },
  async timeout(m) {
    for(const opts of [{slow:true},{ambiguous:true}]) {
      const x=await setup(opts,m)
      assert.equal(x.submissions.length,3)
      assert.equal(x.jobs.length,3)
      assert.deepEqual(x.report.fontes,['filme',null,'filme'])
      assert.equal(x.report.usd,0.12)
      assert.equal(x.filesSaved.length,2)
      assert.equal(x.res.body.photos[1],null)
      assert.equal(x.timeouts.filter(t=>t>=20000 && t<=25000).length,3)
      await x.post()
      assert.equal(x.jobs.length,3)
    }
  },
  async moderation(m) {
    for(const blockText of [true,false]) {
      const x=await setup({blockText,blockImage:!blockText},m)
      assert.deepEqual(x.report.fontes,['filme',null,'filme'])
      assert.equal(x.filesSaved.length,2)
      assert.equal(x.jobs.length,blockText?2:3)
      assert.equal(x.report.usd,blockText?0.08:0.12)
    }
  },
  async guards(m) {
    for(const o of [{wrong:true},{quarantine:true},{incomplete:true},{paid:true},{full:true},{publicBucket:true}]) {
      const x=await setup(o,m)
      assert.deepEqual(x.res.body,empty)
      assert.equal(x.jobs.length,0)
      assert.equal(x.reads.length,0)
      assert.equal(x.report,undefined)
    }
  },
  async landscape(m) {
    const x=await setup({aspect:'16:9'},m)
    assert.ok(x.jobs.length===3 && x.jobs.every(j=>j.input.aspect_ratio==='16:9' && j.input.prompt.includes('horizontal')))
  },
  async house(m) {
    const sample=[...shots.slice(0,2),'The dog '+ 'walks '.repeat(80)]
    const x=await setup({house:true,sample,paid:true,full:true,aspect:'16:9'},m)
    assert.equal(x.jobs.length,3)
    assert.ok(x.jobs.every(j=>j.input.aspect_ratio==='16:9' && j.input.prompt.length<=500))
    assert.match(x.jobs[2].input.prompt,/No text, captions or logos\.$/)
    assert.deepEqual(x.res.body.fontes,['filme','filme','filme'])
    assert.equal(x.res.body.usd,0.12)
    assert.ok(x.res.body.photos.every(p=>p.includes('/sample/') && p.endsWith('?ttl=3600')))
    assert.deepEqual(x.events,x.snapshots)
    for(const o of [{sample},{sample,house:true,wrong:true},{sample:shots.slice(0,2),house:true},{sample,house:true,publicBucket:true}]) {
      const y=await setup(o,m)
      assert.equal(y.jobs.length,0)
      assert.deepEqual(y.events,y.snapshots)
      if(!o.house) assert.equal(y.res.status,403)
    }
  },
  async off(m) {
    for(const opts of [{},{house:true,sample:shots},{quarantine:true},{paid:true},{full:true}]) {
      const before=await setup({...opts,base:true},m), after=await setup({...opts,off:true},m)
      for(const key of ['res','jobs','reads','checks','filesSaved','events','timeouts']) {
        assert.equal(JSON.stringify(after[key]),JSON.stringify(before[key]),key)
      }
    }
  }
}
for(const [name,run] of Object.entries(cases)) {
  await run()
  console.log('PASS',name)
}
const mutants=[
  ['origin',frame,"de: 'episodio'","de: 'texto'"],
  ['origin',frame,'primeira && midiaFal3112(primeira)','primeira'],
  ['derived',frame,"prova.de === 'episodio'","true"],
  ['derived',frame,'raiz && raiz !== url','true'],
  ['derived',frame,'raiz !== url','true'],
  ['derived',frame,'const primeira = raiz || url','const primeira = url'],
  ['derived',frame,'foto || !preferirPrimeira','foto'],
  ...['through|','thru|','at[eé]|','|entre','|yrs?(?:[\\s-]+old)?','|yo','from|','between|','—','~'].map(k=>['ranges',frame,k,'']),
  ['ranges',frame,'olds?', 'old'],
  ['ranges',frame,'years?[\\s-]+','years?\\s+'],
  ['ranges',frame,String.raw`y\/o|yo`,'yo'],
  ['origin',frame,'geradas.has(url)','true'],
  ['origin',frame,'url === cenaUm','true'],
  ['origin',redaction,'if (response?.abertura_3112)','if (false)'],
  ['proof',frame,"prova.de !== 'texto'",'false'],
  ['proof',frame,'prova.url !== url','false'],
  ['proof',frame,'first.image_urls != null','false'],
  ['motors',frame,'first.image_url ?? first.start_image_url','first.image_url'],
  ['rules',frame,'r.scene_prompts,',''],
  ['rules',frame,'objeto(r.quality_snapshot).characterSheet,',''],
  ['rules',frame,'objeto(r.kling4_trial).scene_plan,',''],
  ['rules',frame,'r.scene_captions,','r.scene_captions, r.scene_fal_inputs,'],
  ['age',frame,'faixaDeIdade(forma)','false'],
  ['age',frame,'numeroDeMenor2512(a)','false'],
  ['rules',frame,'jovem3112.test(forma)','false'],
  ['rules',frame,'mentionsMinor(limpo)','false'],
  ['rules',frame,'aniversarioDeMenor2512(forma)','false'],
  ['rules',frame,'idadePresaAPessoa2512(limpo)','false'],
  ['rules',frame,'idadeDeOutraEscrita2512(forma)','false'],
  ['rules',frame,'idadePorOutroCaminho2412(forma)','false'],
  ['rules',frame,'podeSerMenor2412(forma)','false'],
  ['rules',frame,'textoDizMenor2511(semFaixa)','false'],
  ['rules',frame,'emojiDeCrianca2412(texto)','false'],
  ['rules',frame,'escritaNaoLatina2511(texto)','false'],
  ['rules',frame,'formasDaIdeia2412(texto)','[texto]'],
  ['names',photo,'prepararPapeisVisuais2411(semNome, semNome)','null'],
  ['names',photo,'semFamosoNoTextoDoMotor2511(shot.query, { contexto: shot.query })','shot.query'],
  ['opening',frame,'response.scene_fal_inputs[0]','response.scene_fal_inputs[1]'],
  ['opening',frame,"method: 'HEAD'","method: 'GET'"],
  ['opening',photo,'as in this picture','as in this frame'],
  ['opening',photo,'image_url: frame','image_url: null'],
  ['opening',photo,'omitEvidenceText: true','omitEvidenceText: false'],
  ['opening',door,'filme: 40','filme: 4'],
  ['opening',door,'upsert: false','upsert: true'],
  ['fallback',frame,"claim.status !== 'settled'",'false'],
  ['fallback',frame,'pedido.generation !== claim.generationId','false'],
  ['fallback',frame,'pedido.aspect !== aspect','false'],
  ['fallback',frame,'!claim.authorizedCompletedUrls[0]','false'],
  ['fallback',frame,"url.protocol !== 'https:'",'false'],
  ['fallback',frame,'res.ok &&','true &&'],
  ['fallback',frame,'2_000','9_000'],
  ['privacy',frame,"field === 'estrelasobretaxacr'",'false'],
  ['privacy',frame,'|kidscartoon',''],
  ['privacy',frame,'privateField.test(field)','false'],
  ['privacy',frame,'restrito([response, claim.studioOrder, textos])','false'],
  ['guards',door,"film.published_via === 'quarantine'",'false'],
  ['race',door,'await generate()\n  if (ativa && !await autorizada()) return SEM_FOTOS','await generate()'],
  ['race',photo,'oferta?.autorizada &&','false &&'],
  ['race',door,'ativa && !await autorizada()','false'],
  ['declined',photo,'if (frame && oferta','if (false && oferta'],
  ['timeout',photo,'?.ambiguous === false','?.ambiguous === true'],
  ['timeout',photo,'21_000','45_000'],
  ['moderation',photo,"if (!(await moderateContent({ ...check, stage: 'output'","if (false && !(await moderateContent({ ...check, stage: 'output'"],
  ['guards',door,'!isNonPayingAccount(','false && !isNonPayingAccount('],
  ['guards',door,'FILMES_POR_DIA = 40','FILMES_POR_DIA = 41'],
  ['landscape',photo,'aspect_ratio: shot.aspect',"aspect_ratio: '9:16'"],
  ['house',route,'if (!casa)','if (false)'],
  ['house',photo,'500 - start.length - end.length','500'],
]
for(const [which,...mutation] of mutants) {
  assert.ok(read(mutation[0]).includes(mutation[1]),mutation[1])
  await assert.rejects(()=>cases[which](mutation),e=>e.code==='ERR_ASSERTION',which+' '+mutation[1])
}
console.log('PASS',mutants.length,'mutants')
