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
let user = actor, fault = '', mail = [], moves = 0
const film = { id:randomUUID(), user_id:owner.id, status:'completed', published_at:new Date().toISOString(),
  video_url:api+'/storage/v1/object/public/renders/film.mp4', enhanced_url:api+'/storage/v1/object/public/renders/hd.mp4',
  final_video_url:api+'/storage/v1/object/public/renders/final.mp4' }
const publicObjects = new Set([film.video_url,film.enhanced_url,film.final_video_url])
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
    move:async (path,to,opts)=>{
      assert.equal(opts.destinationBucket,'quarantine')
      assert.ok(to.startsWith(film.id+'/'))
      assert.ok(publicObjects.delete(api+'/storage/v1/object/public/'+bucket+'/'+path))
      moves++
      return {error:null}
    },
  })},
  from(name){
    const filters = []
    let insert, patch, single=false, lo=0, hi=Infinity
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
      select(){return query},order(){return query},range(a,b){lo=a;hi=b+1;return query},limit(n){hi=n;return query},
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
  throw Error('mail offline')
}
const mocks = {
  '@/lib/growth/emailFilmePronto':{videoIdValido:id=>typeof id==='string'},
  'next/server':{NextResponse:Response},
  '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user},error:user?null:{name:'AuthSessionMissingError'}})}})},
  '@supabase/supabase-js':{createClient:()=>db},
  '@/lib/email/quota':{claimEmailSlot:async()=>({allowed:true})},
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
for(const n of ['safety/report','safety/accountSuspension','safety/quarantine','safety/moderationPolicy','contentPolicy/sexualContent','supabase/readAll','admin/contentReports']){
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
    const response=new Function('NextResponse','sexualContentRefusalMessage','pedidoSexual','crivo','return '+expr)(Response,()=> 'No',{reason:'sexual'},{message:'No',reason:'topic',status:422})
    await check(response,prefix==='crivo.message'?422:400,{error:'No',reason:prefix==='crivo.message'?'topic':'sexual',charged:false,retryable:false,content_refused:true})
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
  for(const n of ['generate-video','generate-video-fast','generate-video-cinematic','generate-script','kids-cartoon/story','images/edit','images/generate','clips','generate-clip','generate-avatar','avatar/scene','ads/render','ads/v2/start','mcp/studio','shopify/ads','compose'])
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
  await check(act('remove'),200)
  assert.equal(publicObjects.size,0)
  assert.equal(moves,3)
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
  assert.equal(moves,3)
  assert.equal(tables.events.some(e=>e.name==='content_film_quarantined' && e.metadata.film_id===foreign.id),false)
  console.log('4 OK · admin-only, reason, audit, severity, owner, suspension, private moves, public page, open count')
}
test().catch(e=>{console.error(e);process.exitCode=1})
