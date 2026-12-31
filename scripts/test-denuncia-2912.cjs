// Offline. No Next server, cookies, project credentials, real database or mail.
const fs = require('node:fs'), assert = require('node:assert/strict'), ts = require('typescript')
const { randomUUID } = require('node:crypto')
const read = p => fs.readFileSync(p, 'utf8')
const route = n => 'app/api/' + n + '/route.ts'
const api = 'https://example.invalid'
const env = { NEXT_PUBLIC_SUPABASE_URL: api, SUPABASE_SERVICE_ROLE_KEY:'offline-test', RESEND_API_KEY:'offline' }
const actor = { id:randomUUID(), email:'actor@example.invalid' }
const admin = { id:randomUUID(), email:'admin@example.invalid' }
const owner = { id:randomUUID() }
const notifications=[]
let channelUp=true, mailStatus=200
let user = actor, fault = '', mail = [], moves = 0
const film = { id:randomUUID(), user_id:owner.id, status:'completed', published_at:new Date().toISOString(),
  video_url:api+'/storage/v1/object/public/renders/film.mp4', enhanced_url:api+'/storage/v1/object/public/renders/hd.mp4',
  thumbnail_url:api+'/storage/v1/object/public/renders/poster.jpg',
  final_video_url:api+'/storage/v1/object/public/renders/final.mp4' }
const privateObjects = new Set()
const poster = film.thumbnail_url
const publicObjects = new Set([poster,film.video_url,film.enhanced_url,film.final_video_url])
const tables = { events:[], videos:[film], profiles:[{id:owner.id,signup_country:'BR'}] }
const db = {
  auth:{ admin:{
    getUserById:async id=>({data:{user:id===owner.id?owner:{id}}}),
    updateUserById:async (id,patch)=>{
      assert.equal(id,owner.id)
      owner.banned_until=patch.ban_duration==='none'?null:'2126-01-01T00:00:00Z'
      return {data:{user:owner}}
    },
  }},
  storage:{from: bucket=>({
    list:async (dir,{search})=>({data:privateObjects.has(dir+'/'+search)?[{name:search}]:[]}),
    move:async (path,to,opts)=>{
      assert.equal(opts.destinationBucket,'quarantine')
      assert.ok(tables.videos.some(v=>to.startsWith(v.id+'/'+bucket+'/')))
      if(fault==='move' && path.endsWith('.jpg'))return {error:{message:'storage busy'}}
      if(privateObjects.has(to))return {error:{message:'not found'}}
      privateObjects.add(to)
      assert.ok(publicObjects.delete(api+'/storage/v1/object/public/'+bucket+'/'+path))
      moves++
      return {error:null}
    },
  })},
  from(name){
    const filters = []
    let columns, insert, patch, single=false, lo=0, hi=Infinity
    const query = {
      or(expr){
        assert.equal(expr,'published_via.is.null,published_via.neq.quarantine')
        filters.push(r=>r.published_via!=='quarantine')
        return query
      },
      eq(k,v){filters.push(r=>r[k]===v);return query},
      is(k,v){return query.eq(k,v)},
      in(k,v){filters.push(r=>v.includes(r[k]));return query},
      gte(k,v){filters.push(r=>r[k]>=v);return query},
      select(fields){columns=fields;return query},order(){return query},range(a,b){lo=a;hi=b+1;return query},limit(n){hi=n;return query},
      insert(v){insert=v;return query},update(v){patch=v;return query},
      single(){single=true;return query},maybeSingle(){single=true;return query},
      then(done,fail){
        return Promise.resolve().then(()=>{
          if(fault==='read' || (insert && fault==='insert')) return {error:{code:'offline'}}
          let rows=tables[name].filter(r=>filters.every(f=>f(r))).slice(lo,hi)
          if(insert){
            if(insert.id && tables[name].some(r=>r.id===insert.id))return {error:{code:'23505'}}
            const row={created_at:new Date().toISOString(),id:randomUUID(),...insert}
            tables[name].push(row)
            rows=[row]
          }
          if(columns?.includes('code:metadata->>code'))rows=rows.map(r=>({...r,code:r.metadata.code}))
          if(fault==='clear' && patch && 'thumbnail_url' in patch)return {error:{code:'offline'}}
          if(patch)for(const row of rows)Object.assign(row,patch)
          return {data:structuredClone(single?rows[0]??null:rows),error:null}
        }).then(done,fail)
      },
    }
    return query
  },
}
const fakeFetch = async (url,init)=>{
  assert.equal(url,'https://api.resend.com/emails')
  const message=JSON.parse(init.body)
  assert.ok(tables.events.some(e=>message.subject.endsWith(e.metadata.code)))
  mail.push(message)
  if(!mailStatus)throw Error('mail offline')
  return new Response(null,{status:mailStatus})
}
const mocks = {
  '@/lib/growth/emailFilmePronto':{videoIdValido:id=>typeof id==='string'},
  'next/server':{NextResponse:Response},
  '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user},error:user?null:{name:'AuthSessionMissingError'}})}})},
  '@supabase/supabase-js':{createClient:()=>db},
  '@/lib/supplier/notify':{notifyFounder:async (subject,text,opts)=>{
    notifications.push({subject,text,key:opts.idempotencyKey})
    return {delivered:channelUp}
  }},
  '@/lib/email/quota':{claimEmailSlot:async()=>({allowed:true}),recordResendResponse:async()=>{}},
  '@/lib/nextEpisodeMemoria':{EPISODIO_ESCRITO_EVENT:'next_episode_written',memoriaAindaVale:()=>true,lerGravado:m=>m},
  '@/lib/serverEvents':{writeServerEvent:async()=>true},
  '@/lib/internalAccounts':{isConfirmedFounder:()=>false,isInternalEmail:()=>false},
  '@/lib/kidsVenda/planoDoDesenho':{kidsAcessoAoDesenho:async()=>true,kidsRecusaDeAcesso:()=>null},
  '@/lib/kidsCartoon/kidsCartoon':{kidsCartoonOn:()=>true,validateKidsCartoonRequest:value=>({ok:true,value}),
    kidsContentRefusal:idea=>idea==='flag'?'test':null,KIDS_REFUSAL_MESSAGE:{en:'Child safety'}},
  '@/lib/safety/topicModeration':{moderateTopic:async()=>({ok:true})},
  '@/lib/safety/contentModeration':{moderateContent:async()=>({ok:false,reason:fault})},
}
const shared={serviceClient:()=>db,isAdminEmail:email=>email===admin.email}
function load(p,src=read(p)){
  const exports={}
  const js=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
  const use=n=>n.startsWith('node:')?require(n):n.endsWith('_shared/db')?shared:mocks[n]||{}
  new Function('exports','require','process','fetch',js)(exports,use,{env},fakeFetch)
  return exports
}
for(const n of ['library/readVisibleFilms','safety/report','safety/accountSuspension','safety/quarantine','safety/moderationPolicy','contentPolicy/sexualContent','supabase/readAll','safety/reportAlerts','admin/contentReports']){
  mocks['@/lib/'+n]=load('lib/'+n+'.ts')
}
const {accountSuspended,suspendedError}=mocks['@/lib/safety/accountSuspension']
const post=load(route('report')).POST, panel=load(route('admin/denuncias'))
const request=(body,ip='192.0.2.14')=>new Request(api,{method:'POST',headers:{'Content-Type':'application/json','x-forwarded-for':ip},body:JSON.stringify(body)})
const payload={film_id:film.id,kind:'minor',details:'Review',from:'app',app_version:'9'}
const report=(b={},ip)=>post(request({...payload,...b},ip))
const check=async (response,status,body)=>{
  const r=await response
  assert.equal(r.status,status)
  if(body)assert.deepEqual(await r.json(),body)
}

// Use the actual cron request and compose authentication branch. Only the
// downstream renderer and storage write are simulated.
async function serviceFinish(){
  const {confirmedSuspension}=mocks['@/lib/safety/accountSuspension']
  const job=read(route('cron/finish-stranded-renders'))
  const compose=read(route('compose'))
  const headers=job.slice(job.indexOf('function serviceHeaders('),job.indexOf('function rescueText('))
  const call=job.slice(job.indexOf('const composeReq = new NextRequest('),job.indexOf('const res = await composePost(composeReq)'))
  const service=compose.slice(compose.indexOf('const serviceSecret = process.env.CRON_SECRET'),compose.indexOf('let body: ComposeBody'))
  assert.ok(service.includes('confirmedSuspension') && call.includes('serviceHeaders(userId)'))
  const fixture=load('fixture.ts',headers+'\nexport async function run(userId, admin, confirmedSuspension, accountSuspended, suspendedError, deliver){'+
    'const NextRequest=Request, NextResponse=Response, APP_URL="https://example.invalid",payload={paid:true},createAdminClient=()=>admin;'+
    call+'const req=composeReq;'+service+'return deliver(authenticatedUserId)}')
  env.CRON_SECRET='test-only'
  const original=db.auth.admin.getUserById
  const paidFilm={user_id:owner.id,render_id:'offline-paid',status:'completed',video_url:api+'/paid.mp4'}
  const run=async readOwner=>{
    const delivered=[]
    db.auth.admin.getUserById=readOwner
    const result=await fixture.run(owner.id,db,confirmedSuspension,accountSuspended,suspendedError,id=>{
      assert.equal(id,owner.id)
      delivered.push({...paidFilm,user_id:id})
      return Response.json({renderId:paidFilm.render_id})
    })
    return [result.status,await result.text(),delivered]
  }
  const baseline=await run(original)
  assert.deepEqual(baseline,[200,JSON.stringify({renderId:paidFilm.render_id}),[paidFilm]])
  const blocked={id:owner.id,banned_until:'2126-01-01T00:00:00Z'}
  for(const failure of [
    async()=>{throw Error('Auth offline')},async()=>null,async()=>({data:null,error:null}),
    async()=>({data:{user:null}}),async()=>({data:{user:blocked},error:{status:503}}),
    async()=>({data:{user:{banned_until:'bad date'}}}),async()=>({data:{user:{banned_until:'2001-01-01T00:00:00Z'}}}),
    ()=>new Promise(()=>{}),
  ]) assert.deepEqual(await run(failure),baseline)
  assert.deepEqual(await run(async()=>({data:{user:blocked},error:null})),[403,JSON.stringify(suspendedError),[]])
  db.auth.admin.getUserById=original
  for(const p of ['compose','generate-video-fast','retry-hollywood-scene','shopify/ads','mcp/studio'].map(route).concat('lib/mcp/pluginMcp.ts')){
    assert.match(read(p),/if \(await confirmedSuspension\(.+?\.auth\.admin, .+?\)\) return /,p)
  }
  console.log('AD · paid service path unchanged through missing, failed and stalled Auth, positive suspension denied')
}

async function alarmTests(){
  assert.equal(notifications.length,0,'no alert for successful support email')
  tables.events=[]
  user=actor
  const clock=Date.now(), hours=18*3600000
  const add=(age,code)=>{
    const row={id:randomUUID(),created_at:new Date(clock-age).toISOString(),name:'content_report',metadata:{code,details:'do not forward'}}
    tables.events.push(row)
    return row
  }
  add(hours+1,'K-AABBCC')
  add(hours,'K-DDDDEE')
  add(hours-1,'K-EEEEEE')
  const resolved=add(hours+2000,'K-FF0000')
  tables.events.push({id:randomUUID(),name:'content_report_resolved',metadata:{report_id:resolved.id}})
  const {checkReportDeadlines:tick}=mocks['@/lib/safety/reportAlerts']
  await Promise.all([tick(db,clock),tick(db,clock)])
  await tick(db,clock)
  assert.equal(notifications.length,1)
  assert.match(notifications[0].subject,/18 horas.*K-AABBCC/)
  assert.doesNotMatch(JSON.stringify(notifications),/do not forward/)
  // The cron itself must reject missing authorization. Avoid leaving its
  // original one-minute timeout running in the test process.
  mocks['@/lib/admin/fastCoherence']={listFastCoherence:async()=>[]}
  mocks['@/lib/regua95/coletar']={julgarPendentesRegua:async()=>null,resumoRegua95:()=>''}
  const path='/api/cron/quality-radar'
  const source=read(route('cron/quality-radar'))
  const radar=load('radar',source.replace('60_000))','5))'))
  assert.ok(JSON.parse(read('vercel.json')).crons.some(r=>r.path===path && r.schedule==='4,19,34,49 * * * *'))
  tables.events=[]
  add(hours+60000,'K-112233')
  const req={headers:new Headers(),nextUrl:new URL(api+path)}
  await check(radar.GET(req),401)
  assert.equal(notifications.length,1)
  req.headers.set('authorization','Bearer '+env.CRON_SECRET)
  await check(radar.GET(req),200)
  await check(radar.GET(req),200)
  assert.equal(notifications.length,2)
  assert.match(notifications[1].text,/K-112233/)
  // A failed initial notification never changes the recorded report or its code.
  for(const status of [500,0]){
    mailStatus=status
    const before=notifications.length
    const body={film_id:null,details:'mail '+status}
    const result=await (await report(body)).json()
    assert.equal(result.ok,true)
    await check(report(body),200,result)
    assert.equal(notifications.length,before+1)
    assert.ok(notifications.at(-1).subject.endsWith(result.code))
    assert.match(notifications.at(-1).subject,/Falha/)
  }
  channelUp=false
  await check(report({film_id:null,details:'both channels down'}),200)
  const key=notifications.at(-1).key
  channelUp=true
  await Promise.all([tick(db,clock),tick(db,clock)])
  await tick(db,clock)
  assert.equal(notifications.filter(n=>n.key===key).length,2,'one failed attempt then one delivery')
  assert.equal(new Set(notifications.map(n=>n.key)).size,5)
  console.log('AD · 18h boundary, resolved, simultaneous ticks, authorized cron, mail failure and channel recovery OK')
}

async function test(){
  for(const b of [{kind:'wrong'},{from:'x'},{details:'a'.repeat(1001)},{film_id:'abc'},{film_id:randomUUID()}])
    await check(report(b),400,{reason:'invalid'})
  film.published_at=null
  await check(report(),400)
  user=owner
  await check(report(),200)
  assert.equal(tables.events[0].metadata.own,true)
  film.published_at=new Date().toISOString()
  user=actor
  for(fault of ['read','insert'])await check(report(),503,{reason:'not_recorded'})
  fault=''
  const pair=await Promise.all([report(),report()])
  const result=await pair[0].json()
  assert.match(result.code,/^K-[A-F0-9]{6}$/)
  assert.equal(result.ok,true)
  await check(pair[1],200,result)
  assert.equal(tables.events.length,2)
  const row=tables.events[1]
  assert.deepEqual(row.metadata,{...payload,own:false,code:result.code})
  assert.equal(mail.length,2)
  assert.equal(mail[1].to,'support@usekineo.com')
  assert.match(mail[1].subject,/^Kineo · Content report K-[A-F0-9]{6}$/)
  for(let i=1;i<19;i++)await check(report({details:String(i)}),200)
  const last=await Promise.all([report({details:'a'}),report({details:'b'})])
  assert.deepEqual(last.map(r=>r.status).sort(),[200,429])
  await check(report(),200,result)
  user=null
  await check(report(),401)
  const guest={from:'site',film_id:null}
  await check(post(new Request(api,{method:'POST',headers:{authorization:'Bearer fake'},body:JSON.stringify({...payload,...guest})})),401)
  await check(report(guest,''),503,{reason:'not_recorded'})
  for(let i=0;i<20;i++)await check(report({...guest,details:String(i)}),200)
  await check(report(guest),429,{reason:'too_many_reports'})
  await check(report({...guest,film_id:film.id},'192.0.2.15'),200)
  assert.ok(!JSON.stringify(tables).includes('192.0.2.'))
  console.log('1 OK · own, shared, visitor, invalid, DB failures, mail failure, simultaneous duplicates and 20th slot')

  user=actor
  const kids=load(route('kids-cartoon/story')), episode=load(route('next-episode'))
  await check(kids.POST(request({idea:'flag'})),422,{content_refused:true,error:'Child safety',reason:'kids_rule',charged:false})
  fault='unavailable'
  const retry=await kids.POST(request({idea:'cloud'}))
  assert.equal(retry.status,503)
  assert.equal((await retry.json()).content_refused,undefined)
  fault='blocked'
  assert.equal((await (await kids.POST(request({idea:'cloud'}))).json()).content_refused,true)
  fault=''
  const refused=await episode.POST(request({previousTopic:'explicit pornography'}))
  assert.equal((await refused.json()).content_refused,true)
  await check(episode.POST(request({previousTopic:'a rainy morning'})),503,{error:'unavailable'})
  const cinema=read(route('generate-video-cinematic'))
  for(const prefix of ['sexualContentRefusalMessage(pedidoSexual','crivo.message']){
    const line=cinema.split('\n').find(l=>l.includes('error: '+prefix))
    const expr=line.slice(line.indexOf('NextResponse.json(')).split(' //')[0]
    const respond=new Function('NextResponse','sexualContentRefusalMessage','pedidoSexual','crivo','recusaAtiva3112','return '+expr)
    for(const active of [false,true]){
      const topic=prefix==='crivo.message'
      const response=respond(Response,()=> 'No',{reason:'sexual'},{message:'No',reason:'topic',category:'graphic_violence',status:422},()=>active)
      await check(response,topic?422:400,{error:'No',reason:topic?'topic':'sexual',charged:false,retryable:false,content_refused:true,
        ...(active && {category:topic?'graphic_violence':'sexual'})})
    }
  }
  console.log('2 OK · refusal responses vs technical failure')
  const now=Date.parse('2026-12-29T12:00:00Z')
  for(const banned_until of [undefined,{},false,null,0,'2027','bad','2027-02-31T23:00:00Z','2026-12-29T12:00:00Z','2026-01-01T00:00:00Z'])
    assert.equal(accountSuspended({banned_until},now),false)
  assert.equal(accountSuspended({banned_until:'2026-12-29T13:00:00+00:00'},now),true)
  for(const r of [episode,kids]){
    user={...actor,banned_until:'2126-01-01T00:00:00Z'}
    await check(r.POST(request({})),403,suspendedError)
  }
  for(const n of ['generate-video','generate-video-fast','generate-video-cinematic','generate-script','kids-cartoon/story','images/edit','images/generate','clips','generate-clip','generate-avatar','avatar/scene','ads/render','ads/v2/start','compose'])
    assert.match(read(route(n)),/if \(accountSuspended\(.*?\)\) return NextResponse.json\(suspendedError, \{ status: 403 \}\)/,n)
  const baseline=p=>require('node:child_process').execFileSync('git',['show','12e03e668:'+p],{encoding:'utf8',windowsHide:true})
  const oldCartoon=load(route('kids-cartoon/story'),baseline(route('kids-cartoon/story')))
  const oldEpisode=load(route('next-episode'),baseline(route('next-episode')))
  user=actor
  const compare=async (oldRoute,currentRoute,body)=>{
    const old=await oldRoute.POST(request(body))
    const current=await currentRoute.POST(request(body))
    assert.equal(current.status,old.status)
    assert.equal(await current.text(),await old.text())
  }
  fault='unavailable'
  await compare(oldCartoon,kids,{idea:'cloud'})
  fault=''
  await compare(oldEpisode,episode,{previousTopic:'A cloud'})
  const cached={fromVideoId:film.id,previousTopic:'The dawn'}
  tables.events.push({id:randomUUID(),user_id:actor.id,session_id:film.id,name:'next_episode_written',
    created_at:new Date().toISOString(),metadata:{title:'Morning',script:'A cloud',words:2,markersVia:'local'}})
  await check(episode.POST(request(cached)),200,{title:'Morning',script:'A cloud',words:2,markersVia:'local',episodeNumber:2,hadMemory:true,cached:true})
  await compare(oldEpisode,episode,cached)
  user={...actor,banned_until:'2126-01-01T00:00:00Z'}
  await check(episode.POST(request(cached)),403,suspendedError)
  const idea={idea:'flag'}
  user=actor
  const former=await (await oldCartoon.POST(request(idea))).json()
  assert.deepEqual(await (await kids.POST(request(idea))).json(),{...former,content_refused:true})
  const common=await (await kids.POST(request(idea))).text()
  for(const value of ['invalid','2000-01-01T00:00:00Z',null]){
    user={...actor,banned_until:value}
    assert.equal(await (await kids.POST(request(idea))).text(),common)
  }
  console.log('3 OK · dates, suspension, unchanged ordinary responses and creation gates')

  const act=(action,overrides={})=>panel.POST(request({target:row.id,action,confirm:true,reason:'Reviewed',...overrides}))
  user=actor
  for(const action of ['remove','suspend','reactivate','resolve'])await check(act(action),403)
  user=null
  await check(act('remove'),401)
  assert.equal(moves,0)
  user=admin
  await check(act('remove',{reason:'  '}),400)
  await check(act('remove',{confirm:false}),400)
  await check(act('suspend',{target:actor.id}),409)
  for(const reason of ['sexual/minors','sexual_deepfake','violent_threat','graphic_violence','self_harm','hate'])
    tables.events.push({id:randomUUID(),user_id:owner.id,name:'content_moderation_blocked',created_at:new Date().toISOString(),metadata:{reasons:[reason]}})
  tables.events.push({id:randomUUID(),user_id:owner.id,name:'content_moderation_blocked',created_at:'2020-01-01',metadata:{reasons:['sexual']}})
  const queue=()=>mocks['@/lib/admin/contentReports'].reviewQueue(db)
  assert.equal((await queue()).accounts[0].count,4)
  fault='insert'
  await check(act('remove'),503)
  assert.equal(moves,0)
  fault=''
  await check(act('suspend'),200)
  assert.ok(accountSuspended(owner))
  await check(act('reactivate'),200)
  assert.ok(!accountSuspended(owner))
  // A temporarily failed cover move must not undo the three protected videos.
  fault='move'
  await check(act('remove'),503)
  assert.deepEqual([...publicObjects],[poster])
  assert.equal(film.thumbnail_url,poster)
  assert.equal(film.video_url,null)
  assert.deepEqual((await queue()).reports.find(r=>r.id===row.id).pending,[{label:'capa',external:false}])
  // If the row update failed after a move, confirm the private copy on retry.
  fault='clear'
  await check(act('remove'),503)
  assert.equal(publicObjects.has(poster),false)
  assert.equal(film.thumbnail_url,poster)
  fault=''
  await check(act('remove'),200)
  assert.equal(film.thumbnail_url,null)
  assert.ok(privateObjects.has(film.id+'/renders/poster.jpg'))
  assert.equal((await queue()).reports.find(r=>r.id===row.id).removed,true)
  assert.equal(publicObjects.size,0)
  assert.equal(moves,4)
  assert.equal(film.video_url,null)
  assert.equal(film.final_video_url,null)
  assert.equal(film.enhanced_url,null)
  assert.equal(film.published_at,null)
  assert.equal((await load('lib/publicVideos.ts').getPublicVideoResult(film.id)).status,'missing')
  assert.equal(tables.videos.length,1)
  const library=load('lib/library/libraryEpisode2Server.ts')
  const shelf=await library.loadLibraryCinemaData(db,owner.id,false,film.id)
  assert.equal(shelf.loadError,false)
  assert.deepEqual(shelf.films,[])
  const other={id:randomUUID(),status:'processing',user_id:owner.id}
  tables.videos.push(other)
  const withOther=await library.loadLibraryCinemaData(db,owner.id,false,film.id)
  assert.deepEqual(withOther.films.map(f=>f.id),[other.id])
  for(const name of ['compose/status/[renderId]','render/[id]']){
    const code=read(route(name))
    assert.match(code,/eq\('published_via', 'quarantine'\)\.limit\(1\)/)
    assert.match(code,/if \(hidden.data\?\.length\).*status: 404/)
  }
  for(const p of ['components/library/VideoCollection.tsx','lib/library/libraryEpisode2Server.ts',route('videos')])
    assert.match(read(p),/published_via.neq.quarantine/)
  const before=(await (await panel.GET()).json()).open
  await check(act('resolve'),200)
  await check(panel.GET(),200,{open:before-1})
  assert.equal((await queue()).reports.at(-1).id,row.id)
  for(const code of ['account_suspended','account_reactivated','film_quarantined','report_resolved'])
    assert.ok(tables.events.some(e=>e.name==='content_'+code && e.user_id===admin.id && e.metadata.reason==='Reviewed'))
  const foreign={id:randomUUID(),user_id:owner.id,status:'completed',published_at:new Date().toISOString(),video_url:'https://external.invalid/film.mp4'}
  foreign.thumbnail_url=api+'/storage/v1/object/public/renders/other.jpg'
  publicObjects.add(foreign.thumbnail_url)
  tables.videos.push(foreign)
  user=actor
  await check(report({film_id:foreign.id,details:'external'}),429)
  user=owner
  await check(report({film_id:foreign.id,details:'external'}),200)
  const external=tables.events.at(-1)
  user=admin
  await check(act('remove',{target:external.id}),503)
  assert.equal(foreign.published_at,null)
  assert.equal(foreign.published_via,'quarantine')
  assert.equal((await queue()).reports.find(r=>r.id===external.id).removed,false)
  assert.equal(moves,5)
  assert.equal(foreign.thumbnail_url,null)
  assert.deepEqual((await queue()).reports.find(r=>r.id===external.id).pending,[{label:'vídeo original',external:true}])
  assert.equal(tables.events.some(e=>e.name==='content_film_quarantined' && e.metadata.film_id===foreign.id),false)
  await serviceFinish()
  await alarmTests()
  console.log('4 OK · admin-only, reason, audit, severity, owner, suspension, private moves, public page, open count')
}
test().catch(e=>{console.error(e);process.exitCode=1})
