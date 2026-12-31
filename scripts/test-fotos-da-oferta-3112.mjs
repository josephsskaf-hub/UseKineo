// Offline route, intent and image pipeline with isolated provider and storage boundaries.
import assert from 'node:assert/strict'
import * as crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { posix } from 'node:path'
import { world, read, ts, USER, VIDEO, OTHER } from './test-support/upsell-filme15-harness-2610.mjs'

const route='app/api/film-complete/photos/route.ts', door='lib/filmComplete/fotosDaPorta2912.ts'
const photo='lib/filmComplete/fotoDeCena2912.ts', frame='lib/filmComplete/fotoDoMesmoFilme3112.ts'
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
  const falRequestIds=['job','job-2'],falModels=Array(2).fill('google/gemini-omni-flash/v1.2/image-to-video')
  const authorizedCompletedUrls=[o.failedFirst?null:'https://v3.fal.media/files/movie.mp4','https://v3.fal.media/files/end.mp4']
  const first=o.first??{image_url:url(1),aspect_ratio:aspect}
  const response={generationId:gen,quality,aspect,fal_request_ids:falRequestIds,fal_models:falModels,
    prompt:'An old clown in a dim room.',voiceover_script:'He tells a story.',quality_snapshot:{portraitUrl:null,characterReferences:[]},
    scene_fal_inputs:[first,{image_url:url(2)}],...o.response}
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
    const x=await setup({noSnapshot:true,first:{image_urls:[url(1),url(2)]}},m)
    assert.deepEqual(x.reads,[url(1)])
    assert.deepEqual(x.report.fontes,['filme','filme','filme'])
  },
  async privacy(m) {
    for(const response of [{estrela_sobretaxa_cr:0},{estrela_sobretaxa_cr:20},{kids_cartoon:{character:'cat'}},
      {has_reference:true},{useOwnPhoto:true},{source:'brand_kit'},{asset:'images/user/refs/p.jpg'},
      {reference:['a']},{own_photo:true},{brand:{logo:'private'}},{characterId:'saved'},{mode:'own photo'},
      {prompt:'A clown and his 9-year-old niece'},{voiceover_script:'Uma menina chega à sala.'},
      {scenes:['The toddler waves.']},{scene_captions:['A child sings']},{scene_prompts:['👶']},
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
    const before=await setup({base:true},m), after=await setup({off:true},m)
    for(const key of ['res','jobs','reads','checks','filesSaved','events','timeouts']) {
      assert.equal(JSON.stringify(after[key]),JSON.stringify(before[key]),key)
    }
  }
}
for(const [name,run] of Object.entries(cases)) {
  await run()
  console.log('PASS',name)
}
const mutants=[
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
