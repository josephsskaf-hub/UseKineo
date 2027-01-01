// Node 24. Offline, including the baseline. No real accounts, sessions or providers.
import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { registerHooks, stripTypeScriptTypes } from 'node:module'
import { pluginMemory } from './test-support/plugin-memory-2912.mjs'
import { memoryStore } from './test-support/plugin-oauth-2912.mjs'
import { testPluginPlayer } from './test-support/plugin-player-2912.mjs'
import { smoke } from './smoke-plugin-final-3012.mjs'

const base = '39700128d6b9caec39e73a9c450a8d3fe923bd12'
const root = new URL('../', import.meta.url)
const source = path => readFileSync(new URL(path,root),'utf8').replaceAll('\r\n','\n')
const old = path => execFileSync('git',['show',base+':'+path],{cwd:root,encoding:'utf8',env:{...process.env,GIT_NO_LAZY_FETCH:'1'}})
const path = 'api/mcp/chatgpt'
const film = path+'/film'
const www = 'https://www.usekineo.com'
const host = 'https://plugin.usekineo.com'
const resource = host+'/'+film
const digest = s => createHash('sha256').update(s).digest('hex')
const demoMark = 'c0da969bde8ebe1cf461f63717e916d61da9cbc3ef1013aa226483d658bb9da8'
const synthetic = 'Demo-Offline'
const acct = 'kineo_account', create = 'kineo_create_video'
const names = ['kineo_facts','create_video_handoff',acct,create,'kineo_video_status','kineo_list_videos']
const idea = 'Tide & sea + café #2?'
const rpc = (method,params={}) => ({jsonrpc:'2.0',id:1,method,params})
const tool = (name,args={}) => rpc('tools/call',{name,arguments:args})
const w = globalThis.world = pluginMemory()
const oauth = memoryStore()
const from = w.db.from
w.db.from = table => table in oauth.tables ? oauth.from(table) : from(table)
const auth = new Map()
w.db.auth.admin.getUserById = async id => ({data:{user:auth.get(id)},error:null})
Object.assign(process.env,{PLUGIN_FILMA_2912:'off', MCP_STUDIO_LIVE:'true', SUPABASE_SERVICE_ROLE_KEY:'offline',
  NEXT_PUBLIC_SUPABASE_URL:'https://memory.supabase.co',KLING4_PAID_LIVE:'true',KINEO_REVERSE_TRIAL_ENABLED:'false',
  MCP_STUDIO_INTERNAL_ORIGIN:www})
globalThis.fetch = async () => { throw Error('No network') }
const mocks = {
  'next/headers':'export const cookies=()=>({get:()=>undefined})',
  '@/lib/affiliateSignupFinalization':'export const AFFILIATE_ATTRIBUTION_COOKIE_NAMES=[], finalizeAffiliateSignupAttribution=async()=>({})',
  '@supabase/supabase-js':'export const createClient=()=>globalThis.world.db',
  '@/lib/supabase/server':'export const createClient=()=>({auth:{exchangeCodeForSession:async()=>({error:true}),getUser:async()=>({data:{user:globalThis.world.user}})}})',
  '@/lib/serverEvents':'export const writeServerEvent=async e=>globalThis.world.events.push(e)',
  '@/lib/mcp/studioSession':'export const mintUserSession=async id=>({ok:true,session:{cookie:id,dispose:async()=>{}}})',
  '@/lib/gptHandoffStore':'export const clientIp=()=>null, handoffPublicOrigin=()=>"https://www.usekineo.com"',
  '@/lib/mcp/chatgptIdentity':'export const chatgptRateIdentity=()=>({ip:null,key:"anon"})',
  '@/lib/mcp/connectorHandoff':'export const createConnectorHandoff=async a=>({ok:true,data:{script:a.script,url:"https://www.usekineo.com/go/example",words:32,seconds:15}})',
  '@/lib/safety/contentModeration':'export const moderateContent=async()=>({ok:true})',
  '@/lib/avatar/reservation':'export const loadVerifiedAvatarClaimForBillingReference=()=>{throw Error("avatar")}',
}
const changes = new Map()
// Production is open. The demo cases below keep proving the closed door by setting it back.
const flags='lib/mcp/pluginFilma.ts', mode=m=>["'off' = 'all'","'off' = '"+m+"'"]
changes.set('real',{[flags]:[mode('demo')]})
function replaceOnce(s, [needle,value]) {
  assert.equal(s.split(needle).length,2,needle)
  return s.replace(needle,value)
}
const hook = registerHooks({
  resolve(spec,ctx,next) {
    if (Object.hasOwn(mocks,spec)) return {url:'fake:'+spec,shortCircuit:true}
    if (spec==='next/server') return {url:new URL('node_modules/next/server.js',root).href,shortCircuit:true}
    const parent=ctx.parentURL
    if (parent?.startsWith(root.href) && new URL(parent).search) {
      const url=spec.startsWith('@/') ? new URL(spec.slice(2),root) : spec.startsWith('.') ? new URL(spec,parent) : null
      if (url) for(const ext of ['.ts','/index.ts','.tsx']) {
        if (existsSync(new URL(url.href+ext))) return {url:url.href+ext+new URL(parent).search,shortCircuit:true}
      }
    }
    return next(spec,ctx)
  },
  load(url,ctx,next) {
    if(url.startsWith('fake:')) return {format:'module',source:mocks[url.slice(5)],shortCircuit:true}
    if(url.startsWith(root.href) && url.includes('?')) {
      const [file,key]=url.slice(root.href.length).split('?')
      const src = key==='before3112' && ['lib/mcp/studioTools.ts','lib/enginePlanGate.ts','app/api/mcp/studio/route.ts'].includes(file)
        ? execFileSync('git',['show','ed5e1be29109bf0d89165703300cf23074f03e8d:'+file],{cwd:root,encoding:'utf8',env:{...process.env,GIT_NO_LAZY_FETCH:'1'}})
        : key==='base' ? old(file) : (changes.get(key)?.[file]??[]).reduce(replaceOnce, source(file))
      return {format:'module',source:stripTypeScriptTypes(src),shortCircuit:true}
    }
    return next(url,ctx)
  }
})
const load=(file,key='real')=>import(new URL(file+'?'+key,root))
const route=(p,key)=>load('app/'+p+'/route.ts',key)
const { NextRequest }=await import('next/server')
const req=(url,init={})=>new NextRequest(url,{...init,headers:{host:new URL(url).host,...init.headers}})
const post=(r,body,bearer,headers={},url=resource)=>r.POST(req(url,{method:'POST',headers:{
  'content-type':'application/json',...(bearer?{authorization:'Bearer '+bearer}:{}),...headers},
  body:typeof body==='string'?body:JSON.stringify(body)}))
const result=async (...a)=>{
  const res=await post(...a)
  assert.equal(res.status,200)
  const json=await res.json()
  assert.ok(json.result,JSON.stringify(json.error))
  return json.result
}
const bytes=async res=>[res.status,[...res.headers],Buffer.from(await res.arrayBuffer())]
const transport='app/'+path+'/route.ts'
// The battery checks out without old file contents. The byte comparison needs them.
const hasBase=spawnSync('git',['cat-file','-e',base+':lib/mcp/pluginFilma.ts'],{cwd:root,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}}).status===0
const live=await route(path), current=await route(film)
const original=hasBase ? await route(path,'base') : live
if (hasBase) assert.equal(source(transport),old(transport))
else console.log('NOTE · old file contents absent: public bytes compared only where the history exists')
const cases=[rpc('initialize'),rpc('ping'),rpc('tools/list'),rpc('resources/list'),rpc('resources/read',{uri:'ui://kineo/film-2912.html'}),
  ...names.map(n=>tool(n,{idea,script:idea})),{jsonrpc:'2.0',method:'notifications/initialized'},null,[],{},'{','x'.repeat(33000)]
for (const msg of cases) for (const bearer of [null,'kst_memory']) {
  const [a,b,c]=await Promise.all([post(original,msg,bearer,{},host+'/'+path),post(live,msg,bearer,{},host+'/'+path),result(current,rpc('tools/list'))])
  assert.deepEqual(await bytes(a),await bytes(b))
  assert.equal(c.tools.length,6)
}
for(const method of ['GET','DELETE','OPTIONS']) assert.deepEqual(await bytes(original[method]()),await bytes(live[method]()))
for(const headers of [{origin:'https://example.invalid'},{'mcp-protocol-version':'bad'}])
  assert.deepEqual(await bytes(await post(live,cases[0],null,headers)),await bytes(await post(original,cases[0],null,headers)))
console.log('PASS · 39700128d actual Git graph vs public HTTP bytes, headers and status during /film calls')
const localFetch=async(url,init={})=>{
  const parsed=new URL(url)
  assert.equal(parsed.origin,host)
  const p=parsed.pathname.slice(1)
  const endpoint=p===path ? original : await route(p)
  return endpoint[init.method??'GET'](req(url,init))
}
await smoke(localFetch)
const config=p=>{
  const file='docs/chatgpt-plugin/final-3012/package/'+p+'.json'
  return JSON.parse(existsSync(new URL(file,root)) ? source(file) :
    execFileSync('git',['show','HEAD:'+file],{cwd:root,encoding:'utf8',env:{...process.env,GIT_NO_LAZY_FETCH:'1'}}))
}
const pkg=config('plugin')
const servers=config('mcp').mcpServers
assert.deepEqual(Object.keys(servers),['kineo-scripts'])
const server=servers['kineo-scripts'], mixed=server.extensions['com.openai'].auth
assert.equal(server.url,resource)
assert.equal(mixed.type,'mixed')
assert.equal(mixed.client.mode,'dcr')
assert.equal(mixed.authorizationServerBase,resource)
assert.equal(mixed.resource,resource)
const {serverInfo}=await result(current,rpc('initialize'))
assert.equal(serverInfo.name,pkg.name)
assert.equal(serverInfo.version,pkg.version)
assert.equal((await post(await route(path+'/review'),rpc('tools/list'))).status,404)
assert.equal((await post(current,cases[0],null,{host:'www.usekineo.com'})).status,404)
assert.ok((await result(current,tool(names[0]))).structuredContent.engines)
assert.ok((await result(current,tool(names[1],{script:idea}))).structuredContent.url)
for (const n of names.slice(2)) assert.match((await result(current,tool(n)))._meta['mcp/www_authenticate'][0],/chatgpt\/film"/)
const player=await load('lib/mcp/pluginPlayer.ts')
const widget=async uri=>(await result(current,rpc('resources/read',{uri}))).contents[0]
const card=await widget(player.PLUGIN_CONFIRM_URI), playback=await widget(player.PLUGIN_PLAYER_URI)
await testPluginPlayer({...player,pluginConfirmContent:()=>card,pluginPlayerContent:()=>playback},'/'+film)
const {INTERNAL_EXACT_EMAILS}=await load('lib/internalAccounts.ts')
const {hashToken,pkceChallengeOf,matchesOauthClient}=await load('lib/mcp/studioOauth.ts')
const outside='outside'
for(const id of [outside,'house',synthetic]){
  const email=id==='house'?INTERNAL_EXACT_EMAILS[0]:'test-'+id+'@example.invalid'
  auth.set(id,{id,email})
  w.tables.profiles.push({id,email:INTERNAL_EXACT_EMAILS[0],video_credits:10,credit_rule:'filme',plan:'free',trial_status:'active',trial_credits_used:0,has_paid:false})
}
// KINEO-VOLTA-DO-PLUGIN-3112 — o portal da OpenAI registra cada plugin com um endereço de volta próprio.
const PADRAO='https://chatgpt.com/connector_platform_oauth_redirect', PROPRIO='https://chatgpt.com/connector/oauth/vWVput9jBoHU'
const FORA=[PROPRIO+'/',PROPRIO+'?a=1',PROPRIO+'#a',PROPRIO+'\n',PROPRIO+'%2F..',PROPRIO.replace('https','http'),PROPRIO.replace('.com','.com.example.net'),
  PROPRIO.replace('chatgpt.com','chatgpt.com@example.net'),PROPRIO.replace('chatgpt.com','www.chatgpt.com'),PROPRIO.replace('chatgpt.com','chatgpt.com:8443'),PROPRIO.replace('/oauth/','/oauth/../oauth/'),
  PROPRIO.replace('/connector/','/Connector/'),PROPRIO.replace('chatgpt.com','chatgptxcom'),'https://chatgpt.com/connector/oauth/','https://chatgpt.com/connector/oauth/abc','https://chatgpt.com/connector/oauth/'+'a'.repeat(65),
  'https://chatgpt.com/connector/oauth/vWVput9jRoHU','https://chatgpt.com/connector/oauth/vWVput9jBoHV','https://chatgpt.com/connector/oauth/MFqQ3YG_LGPO','https://example.net/connector/oauth/vWVput9jBoHU','https://chatgpt.com/c/vWVput9jBoHU']
async function connect(p,scope,callback,country="IN"){
  const isFilm=p===film
  const url=www+'/'+p+'/oauth/'
  const audience=(isFilm?host:www)+'/'+p
  const form=async(verb,values,cookie='')=>{
    const json=verb==='register'
    return (await route(p+'/oauth/'+verb)).POST(req(url+verb,{method:'POST',
      headers:{cookie,'x-vercel-ip-country':country,'content-type':json?'application/json':'application/x-www-form-urlencoded'},
      body:json?JSON.stringify(values):new URLSearchParams(values).toString()}))
  }
  const register=uri=>form('register',{redirect_uris:[uri]})
  if(isFilm) {
    for(const uri of [callback+'/',...FORA]) assert.equal((await register(uri)).status,400,uri)
    assert.equal((await form('register',{redirect_uris:[PADRAO,PROPRIO]})).status,400)
    assert.equal(mixed.registrationUrl,url+'register')
    assert.equal(mixed.authorizationUrl,url+'authorize')
    assert.equal(mixed.tokenUrl,url+'token')
  }
  const {client_id}=await (await register(callback)).json()
  assert.ok(matchesOauthClient(client_id,isFilm,false,isFilm))
  assert.ok(!matchesOauthClient(client_id,true,true) && !matchesOauthClient(client_id,true,false))
  const proof='P'.repeat(54)
  const params={client_id,redirect_uri:callback,resource:audience,scope,response_type:'code',state:'local',
    code_challenge_method:'S256',code_challenge:pkceChallengeOf(proof)}
  const begin=async extra=>(await route(p+'/oauth/authorize')).GET(req(url+'authorize?'+new URLSearchParams({...params,...extra})))
  w.user=null
  const location=res=>new URL(res.headers.get('location'))
  if(isFilm) {
    assert.equal(location(await begin({resource:host+'/'+path})).searchParams.get('error'),'invalid_target')
    const back=location(await begin()).searchParams.get('redirect')
    const {resolveAuthRedirect}=await load('lib/authRedirect.ts')
    assert.equal(resolveAuthRedirect(back),back)
    assert.equal(new URL(back,www).pathname,'/'+p+'/oauth/authorize')
  }
  w.user=auth.get(outside)
  const page=await begin()
  assert.equal(page.status,200)
  const nonce=(await page.text()).match(/name="nonce" value="([^"]+)"/)[1]
  const redirect=location(await form('authorize',{...params,nonce,action:'allow'},page.headers.get('set-cookie').split(';')[0]))
  if(isFilm) assert.equal(redirect.searchParams.get('iss'),audience)
  assert.equal(redirect.origin+redirect.pathname,callback)
  const grant={grant_type:'authorization_code',client_id,resource:audience,redirect_uri:callback,code:redirect.searchParams.get('code'),code_verifier:proof}
  if(isFilm) assert.equal((await form('token',{...grant,resource:host+'/'+path})).status,400)
  const first=await (await form('token',grant)).json()
  assert.ok(first.access_token && first.refresh_token)
  const refresh={grant_type:'refresh_token',client_id,resource:audience,refresh_token:first.refresh_token}
  const pair=await (await form('token',refresh)).json()
  assert.ok(pair.access_token && pair.refresh_token)
  assert.equal((await form('token',refresh)).status,400)
  if(isFilm) {
    // O cliente continua preso ao endereço que registrou, na permissão e na troca do código.
    const outro=callback===PADRAO?PROPRIO:PADRAO
    assert.equal((await begin({redirect_uri:outro})).status,400)
    const de_novo=await begin(), prova=(await de_novo.text()).match(/name="nonce" value="([^"]+)"/)[1]
    const volta=location(await form('authorize',{...params,nonce:prova,action:'allow'},de_novo.headers.get('set-cookie').split(';')[0]))
    assert.equal((await form('token',{...grant,code:volta.searchParams.get('code'),redirect_uri:outro})).status,400)
  }
  return {bearer:pair.access_token,revoke:token=>form('revoke',{token})}
}
const external=await connect(film,'kineo:video',PADRAO)
const portal=await connect(film,'kineo:video',PROPRIO)
assert.equal((await result(current,tool(acct),portal.bearer)).structuredContent.credits,10)
// Fora do caminho que filma, a entrada continua só com o endereço fixo.
const {pluginRedirectOk}=await load('lib/mcp/pluginOauth.ts'), {pluginReview}=await load('lib/mcp/pluginFilma.ts')
assert.equal(pluginRedirectOk(PROPRIO),false)
assert.equal(pluginReview.run({film:true},()=>pluginRedirectOk(PROPRIO)),true)
assert.equal(pluginReview.run({film:false},()=>pluginRedirectOk(PROPRIO)),false)
assert.equal(pluginRedirectOk(PADRAO),true)
const studio=await connect('api/mcp/studio','kineo:studio','https://claude.ai/api/mcp/auth_callback')
await studio.revoke(external.bearer)
assert.equal((await result(current,tool(acct),external.bearer)).structuredContent.credits,10)
assert.ok((await result(current,tool(acct),studio.bearer)).isError)
assert.deepEqual((await result(current,rpc('tools/list'),external.bearer)).tools.map(t=>t.name),names)
console.log('PASS · mixed tools, widgets, package, OAuth DCR, consent, PKCE, refresh, Studio isolation')
const accountToken = (id,client_id='kineo-film_local')=>{
  const token='kst_'+id+client_id
  oauth.tables.mcp_oauth_tokens.push({user_id:id,client_id,scope:'kineo:video',access_hash:hashToken(token),
    access_expires_at:'2100-01-01',revoked_at:null})
  return token
}
const house=accountToken('house'), demo=accountToken(synthetic)
for(const client of ['kineo-review_local','kineo-video_local','kineo_local'])
  assert.ok((await result(current,tool(acct),accountToken('house',client))).isError)
const permissions='lib/mcp/pluginOauth.ts', dispatcher='lib/mcp/pluginMcp.ts'
assert.match(source(flags),/PLUGIN_FILME_ABERTO_3012: 'demo' \| 'all' \| 'off' = 'all'/)
assert.ok(source(permissions).includes(demoMark))
const mark=[demoMark,digest(synthetic.toLowerCase())]
const ask=(r,t,args={idea})=>result(r,tool(create,args),t)
const approve=q=>({...q._meta.kineoConfirm.args,confirmed:true,confirmation:q._meta.kineoConfirm.confirmation})
async function fallback(r,token,args={idea}){
  const data=await ask(r,token,args)
  assert.ok(!data.isError && !data._meta?.kineoConfirm)
  assert.equal(data.structuredContent.status,'opening_soon')
  assert.ok(data.content[0].text.startsWith('Filming inside ChatGPT is opening soon. You can make the film on Kineo now.'))
  const url=new URL(data.structuredContent.editor_url)
  assert.equal(url.origin+url.pathname,www+'/create/film')
  const text=args.script??args.idea, fits=text.length<=500
  assert.equal(url.searchParams.get('ideia'),fits?text:null)
  assert.equal(url.searchParams.get('script_mode'),args.script&&fits?'verbatim':null)
  assert.equal(data.content[0].text.includes('create_video_handoff'),!fits)
  assert.ok(url.href.length<6000)
  assert.equal(url.searchParams.has('confirmation'),false)
}
async function policy(key,m){
  const endpoint=await route(film,key)
  if(m==='off'){
    for(const t of [null,house,external.bearer]) {
      assert.deepEqual((await result(endpoint,rpc('tools/list'),t)).tools.map(t=>t.name),names.slice(0,2))
      assert.deepEqual(await bytes(await post(endpoint,tool(create,{idea}),t)),await bytes(await post(live,tool(create,{idea}),t)))
    }
    for(const kind of ['protected-resource','authorization-server']){
      const p='.well-known/oauth-'+kind+'/'+film
      assert.equal((await (await route(p,key)).GET(req(host+'/'+p))).status,404)
    }
    assert.equal((await (await route(film+'/oauth/register',key)).POST(req(www+'/'+film+'/oauth/register',{method:'POST'}))).status,404)
    return
  }
  assert.deepEqual((await result(endpoint,rpc('tools/list'))).tools.map(t=>t.name),names)
  if(m==='demo'){
    await fallback(endpoint,external.bearer)
    await fallback(endpoint,external.bearer,{script:idea})
    for(const n of [500,501,12000]) for(const k of ['script','idea']) await fallback(endpoint,external.bearer,{[k]:'é'.repeat(n)})
    assert.equal((await ask(endpoint,demo)).structuredContent.status,'confirmation_required')
    assert.equal((await ask(endpoint,house)).structuredContent.status,'confirmation_required')
  } else assert.equal((await ask(endpoint,external.bearer)).structuredContent.status,'confirmation_required')
}
changes.set('demo',{[flags]:[mode('demo')],[permissions]:[mark]})
for(const m of ['all','off']) changes.set(m,{[flags]:[mode(m)]})
for(const m of ['demo','all','off']) await policy(m,m)
await fallback(current,demo) // synthetic identity does not match production digest
await fallback(current,external.bearer)
const houseQuote=await ask(current,house)
const link=houseQuote.structuredContent.confirm_url
assert.equal(new URL(link).pathname,'/'+film+'/confirm')
const web=await route(film+'/confirm')
w.user=auth.get('house')
assert.equal((await web.GET(req(link))).status,200)
const actual=w.user.email
w.user.email='test-outside@example.invalid'
assert.equal((await web.GET(req(link))).status,403)
await fallback(current,house,approve(houseQuote))
w.user.email=actual
assert.equal(w.posts.length+w.rpcCalls.length+w.tables.mcp_studio_jobs.length,0)
const mutants=[
  ['demo','allow everyone',permissions,"demoAccount(userId) || contaDaCasaExata(email)","true"],
  ['demo','deny demo',permissions,'demoAccount(userId) ||','false ||'],
  ['demo','case-sensitive ID',permissions,'userId.toLowerCase()','userId'],
  ['demo','deny house',permissions,'|| contaDaCasaExata(email)','|| false'],
  ['demo','trust profile',dispatcher,'if (inPluginReview() || inPluginFilm())','if (inPluginReview())'],
  ['demo','no editor',dispatcher,"'/create/film'","'/library'"],
  ['demo','lose idea',dispatcher,"set('ideia', idea)","set('ideia', '')"],
  ['demo','whole text in address',dispatcher,'EDITOR_LINK_CHARS = 500','EDITOR_LINK_CHARS = 50000'],
  ['demo','no word on long text',dispatcher,"(fits ? '' :","(true ? '' :"],
  ['demo','error instead of link',dispatcher,"return answer({ status: 'opening_soon'","return fail('No access', { status: 'opening_soon'"],
  ['all','deny external',permissions,"PLUGIN_FILME_ABERTO_3012 === 'all'","false"],
  ['off','keep private tools',flags,"PLUGIN_FILME_ABERTO_3012 === 'all'","true"],
]
for (const [m,key,file,needle,value] of mutants){
  const patch=structuredClone(changes.get(m))
  ;(patch[file]??=[]).push([needle,value])
  changes.set(key.replaceAll(' ','-'),patch)
  const id=key.replaceAll(' ','-')
  await route(film,id) // compile before counting a behavioral failure
  await assert.rejects(policy(id,m),{code:'ERR_ASSERTION'},key)
}
console.log('PASS · demo, all, off, identity recheck, editor, '+mutants.length+' mutants rejected')
const open=await route(film,'all')
const {debitVideoCredits}=await load('lib/credits/debit.ts')
const {matchesPluginQuote}=await load('lib/mcp/pluginDispatch.ts')
const {conferirPorta2912}=await load('lib/safety/portaDoFilme2912.ts')
const {filmRequestHeaders,filmGrantCountry}=await load('lib/mcp/pluginCountry.ts')
const {paisDoRequest,filmeGratisPermitido,REGION_PAID_ONLY_TRIAL_STATUS}=await load('lib/freeFilmPolicy.ts')
const {freeWeeklyFilmEligibility}=await load('lib/freeWeeklyFilm.ts')
const {estimateCredits,CREATES_PER_HOUR}=await load('lib/mcp/studioMcp.ts')
const {STUDIO_TOOL_EVENT}=await load('lib/mcp/studioTools.ts')
const siteSource=source('app/api/generate-video-cinematic/route.ts')
for(const s of ['filmRequestHeaders(req.headers, user.id, body.generationId)','await conferirPorta2912(','freeWeeklyFilmEligibility(profile, paisDoRequest(req.headers))','profile?.trial_status === REGION_PAID_ONLY_TRIAL_STATUS','!matchesPluginQuote(']){
  assert.ok(siteSource.includes(s) && siteSource.indexOf(s)<siteSource.indexOf('await debitVideoCredits('))
}
let refused=0, region=0
globalThis.fetch=async(target,init)=>{
  assert.equal(target,www+'/api/generate-video-cinematic')
  const userId=init.headers.cookie, p=w.profile(userId)
  const body=JSON.parse(init.body)
  const cost=estimateCredits(body.engine,body.duration,p.credit_rule)
  assert.ok(matchesPluginQuote(init.headers['x-kineo-plugin-quote'],userId,body.generationId,body.duration,cost))
  const raw=new Headers({...init.headers,'x-vercel-ip-country':'US'})
  const verified=filmRequestHeaders(raw,userId,body.generationId)
  assert.ok(verified)
  const country=paisDoRequest(verified)
  assert.equal(country,userId===outside?'IN':null)
  assert.equal(filmRequestHeaders(raw,userId,'wrong-job'),null)
  raw.set('x-kineo-film-country','US.'+raw.get('x-kineo-film-country').split('.')[1])
  assert.equal(filmRequestHeaders(raw,userId,body.generationId),null)
  w.posts.push(body)
  const verdict=await conferirPorta2912({...body,userId,cenas:[]},async ({text})=>text==='refuse fixture'?
    {ok:false,status:422,reason:'content_not_allowed',category:'fixture',message:'internal'}:{ok:true})
  if(!verdict.ok){
    refused++
    return Response.json({reason:verdict.reason,error:verdict.message,charged:false,content_refused:true},{status:verdict.status})
  }
  if(p.trial_status===REGION_PAID_ONLY_TRIAL_STATUS && !p.has_paid && freeWeeklyFilmEligibility(p,country)==='region_paid_only'){
    region++
    return Response.json({reason:'plan_ai_engine',region:p.trial_status,error:'internal'},{status:402})
  }
  const debit=await debitVideoCredits(w.db,{userId,service:true,renderId:'cinematic-'+body.generationId,cost})
  assert.equal(debit.error,null)
  return Response.json({generationId:body.generationId,credits_charged:cost})
}
let guardCount=0
async function guard(file,needle,value,check) {
  const id='guard-'+(++guardCount)
  changes.set(id,{[flags]:[mode('all')],[file]:[[needle,value]]})
  const baseline=file===dispatcher ? open : await load(file)
  const mutant=file===dispatcher ? await route(film,id) : await load(file,id)
  await check(baseline)
  await assert.rejects(async()=>check(mutant),{code:'ERR_ASSERTION'},needle)
}
const token=external.bearer
const profile=w.profile(outside)
const {testShortOption}=await import('./test-support/plugin-cabe-0101.mjs')
await testShortOption({open,profile,token,ask,w,player,rpc,post,digest,changes,route,film})
const {testFilmInHand}=await import('./test-support/plugin-encontra-0101.mjs')
await testFilmInHand({profile,outside,token,w,tool,result,rpc,post,digest,changes,route,film,flags,mode})
const render=async text=>ask(open,token,approve(await ask(open,token,{idea:text})))
profile.video_credits=0
const zero=await ask(open,token)
if (hasBase) {
  const before=await route('api/mcp/studio','before3112'), after=await route('api/mcp/studio','all')
  for (const msg of [rpc('initialize'),rpc('tools/list'),tool(acct),tool(create,{idea})]) {
    const call=r=>post(r,msg,studio.bearer,{},www+'/api/mcp/studio')
    const previous=await call(before)
    assert.equal(previous.status,200)
    assert.ok((await previous.clone().json()).result)
    assert.deepEqual(await bytes(previous),await bytes(await call(after)))
  }
  console.log('PASS · ed5e1be29 Studio body, status and headers')
}
const noSales=r=>assert.doesNotMatch(JSON.stringify(r),/\$|price|buy|upgrade|subscribe|\/pricing|checkout/i)
function editor(r,reason) {
  noSales(r)
  assert.ok(!r.isError && !r._meta?.kineoConfirm)
  assert.equal(r.structuredContent.status,'open_in_kineo')
  assert.equal(r.structuredContent.reason,reason)
  const url=new URL(r.structuredContent.editor_url)
  assert.equal(url.origin+url.pathname,www+'/create/film')
  return url
}
assert.equal(editor(zero,'no_balance').searchParams.get('ideia'),idea)
assert.equal(zero.content[0].text.split('\n')[0],'This film uses 10 credits and this account has 0. Nothing was charged. You can open this idea in Kineo: '+zero.structuredContent.editor_url)
for (const key of ['idea','script']) for (const n of [500,501]) {
  const text='x'.repeat(n)
  const reply=await ask(open,token,{[key]:text})
  const url=editor(reply,'no_balance')
  assert.equal(url.searchParams.get('ideia'),n===500?text:null)
  assert.equal(url.searchParams.get('script_mode'),key==='script'&&n===500?'verbatim':null)
  if(n===501) assert.ok(!JSON.stringify(reply).includes(text))
}
const shared='lib/mcp/studioTools.ts', callback='app/auth/callback/route.ts'
const destination='/'+film+'/oauth/authorize?client_id=fixture&state=a%2Bb%26c&resource='+encodeURIComponent(resource)
async function cancelled(key,next,failed=false) {
  const endpoint=await load(callback,key)
  const query=new URLSearchParams({next,...(failed?{code:'test'}:{error:'access_denied'})})
  const response=await endpoint.GET(req(www+'/auth/callback?'+query))
  const login=new URL(response.headers.get('location'))
  assert.equal(login.pathname,'/login')
  assert.equal(login.searchParams.get('error'),'oauth_failed')
  return login.searchParams.get('redirect')
}
for(const failed of [false,true]){
  assert.equal(await cancelled('all',destination,failed),destination)
  for(const other of ['/studio',destination.replace('/authorize','/authorize/x'),destination.replace('/film/','/review/'),'//example.invalid'+destination])
    assert.equal(await cancelled('all',other,failed),null)
}
async function premium(r) {
  const a=await result(r,tool(acct),token)
  noSales(a)
  return a.structuredContent.engines.some(e=>e.engine==='hollywood')
}
const kling={idea,engine:'hollywood',duration:15}
Object.assign(profile,{plan:'free',trial_status:'expired',video_credits:45,created_at:'2026-12-01'})
assert.equal(await premium(open),false)
editor(await ask(open,token,kling),'plan_studio_engine')
profile.plan='creator'
assert.equal(await premium(open),true)
const quote=await ask(open,token,kling)
noSales(quote)
assert.equal(quote.structuredContent.status,'confirmation_required')
Object.assign(profile,{plan:'free',video_credits:10})
let sequence=0
async function refusedFilm(endpoint,status,body) {
  const before=globalThis.fetch
  const q=await ask(endpoint,token,{idea:'fiction '+(++sequence)})
  const args=approve(q)
  globalThis.fetch=async()=>Response.json({error:'buy $ price upgrade subscribe /pricing checkout',...body},{status})
  try{return await ask(endpoint,token,args)}finally{globalThis.fetch=before}
}
const plan={reason:'plan_ai_engine',charged:false}
const unavailable=await refusedFilm(open,402,plan)
editor(unavailable,plan.reason)
assert.deepEqual((await ask(open,token,{idea:'fiction '+sequence})).structuredContent,unavailable.structuredContent)
assert.equal(unavailable.content[0].text.split('\n')[0],'This account cannot start this film from ChatGPT. Nothing was charged. Open the idea in Kineo to see what is available: '+unavailable.structuredContent.editor_url)
const unknown=await refusedFilm(open,402,{reason:'trial_ended'})
editor(unknown,'trial_ended')
assert.doesNotMatch(JSON.stringify(unknown),/Nothing was charged/)
const used={reason:'film_engine_unavailable',freeAttemptUnavailable:true,charged:false}
editor(await refusedFilm(open,422,used),'free_attempt_unavailable')
const late=await refusedFilm(open,402,{reason:'insufficient_credits',needed:10,balance:2,charged:false})
editor(late,'insufficient_credits')
assert.match(late.content[0].text,/uses 10 credits and this account has 2/)
const changed=await refusedFilm(open,402,{needed:10,balance:1})
editor(changed,'insufficient_credits')
assert.equal(changed.content[0].text.split('\n')[0],'This film uses 10 credits and this account has 1. You can open this idea in Kineo: '+changed.structuredContent.editor_url)
const returned={...plan,charged:true,refunded:true,refundConfirmed:true}
const refund=await refusedFilm(open,402,returned)
editor(refund,plan.reason)
assert.match(refund.content[0].text,/Credits were returned/)
assert.doesNotMatch(refund.content[0].text,/Nothing was charged/)
let detected=0
for(const [file,bad,replace,check] of [
  [shared,'data.freeAttemptUnavailable === true)))','false)))',async r=>editor(await refusedFilm(r,422,used),'free_attempt_unavailable')],
  [shared,"? data.reason : fallback","? 'no_balance' : fallback",async r=>editor(await refusedFilm(r,402,plan),plan.reason)],
  [dispatcher,"details.refunded ? 'Credits were returned. '","false ? 'Credits were returned. '",async r=>assert.match((await refusedFilm(r,402,returned)).content[0].text,/Credits were returned/)],
  [shared,'inPluginFilm() && !await hollywoodAllowed(p)','false',async r=>assert.equal(await premium(r),false)],
  [dispatcher,"input.engine === 'hollywood' && !balance.hollywoodAllowed","false",async r=>editor(await ask(r,token,kling),'plan_studio_engine')],
  [callback,"login.searchParams.set('redirect', destination)","login.searchParams.delete('redirect')",async (_,key)=>assert.equal(await cancelled(key,destination),destination)],
]){
  const key='exit'+detected
  changes.set(key,{[file]:[[bad,replace]]})
  const r=await route(film,key)
  if(file===callback) await load(file,key)
  await assert.rejects(check(r,key),{code:'ERR_ASSERTION'})
  detected++
}
assert.equal(detected,6)
const pending=await refusedFilm(open,402,{...returned,refundConfirmed:false})
noSales(pending)
assert.ok(pending.isError)
assert.match(pending.content[0].text,/Check kineo_video_status/)
assert.doesNotMatch(pending.content[0].text,/Nothing was charged|Credits were returned/)
console.log('PASS · editor, late refusals, refunds, engine access, login and 6 mutants')
profile.video_credits=0
assert.equal(w.posts.length,0)
await guard(dispatcher,'if (!balance.canRender || balance.credits < credits)','if (false)',async r=>{
  assert.equal((await ask(r,token)).structuredContent.status,'open_in_kineo')
})
profile.video_credits=10
await guard(dispatcher,'const credits = estimateCredits(', 'const credits = 1 + estimateCredits(',async r=>{
  assert.equal((await ask(r,token)).structuredContent.credits,estimateCredits('seedance',15,profile.credit_rule))
})
for(let i=0;i<CREATES_PER_HOUR;i++) w.tables.events.push({user_id:outside,name:STUDIO_TOOL_EVENT,metadata:{tool:create,charged:true},created_at:w.now()})
await guard(dispatcher,'if (limit) return fail(limit)','if (false) return fail(limit)',async r=>{
  assert.match((await ask(r,token)).structuredContent.error??'',/hour/)
})
w.tables.events.splice(w.tables.events.findIndex(e=>e.name===STUDIO_TOOL_EVENT),CREATES_PER_HOUR)
const grant=oauth.tables.mcp_oauth_tokens.find(t=>t.access_hash===hashToken(token)).code_hash
assert.equal(await filmGrantCountry(w.db,outside,grant),'IN')
assert.equal(await filmGrantCountry(w.db,'house',grant),'XX')
for(const [country,expected] of [['IN','country'],['XX','country'],['BR','eligible']])
  assert.equal(freeWeeklyFilmEligibility({trial_status:'expired',plan:'free'},country),expected)
await guard('lib/freeFilmPolicy.ts','return PAISES_FILME_GRATIS.includes(c)\n','return true\n',
  p=>assert.equal(p.filmeGratisPermitido('IN'),false))
await guard('lib/freeWeeklyFilm.ts',"return 'region_paid_only'","return 'eligible'",
  p=>assert.equal(p.freeWeeklyFilmEligibility({trial_status:REGION_PAID_ONLY_TRIAL_STATUS},'BR'),'region_paid_only'))
await guard('lib/mcp/pluginCountry.ts',"verified.set('x-vercel-ip-country', parts[0])","verified.set('x-vercel-ip-country', 'US')",
  p=>{
    const headers=new Headers({...p.filmCountryHeaders(outside,'job','IN'),'x-vercel-ip-country':'US'})
    assert.equal(paisDoRequest(p.filmRequestHeaders(headers,outside,'job')),'IN')
  })
await guard('lib/safety/portaDoFilme2912.ts','if (!v.ok &&','if (false &&',async p=>{
  const verdict=await p.conferirPorta2912({prompt:idea,cenas:[],userId:outside},async()=>({ok:false,status:422,reason:'content_not_allowed'}))
  assert.equal(verdict.ok,false)
})
console.log('PASS · '+guardCount+' mutants rejected for pricing, limits, moderation and country')
assert.equal(filmeGratisPermitido('IN'),false)
profile.trial_status=REGION_PAID_ONLY_TRIAL_STATUS
editor(await render('region fixture'),'region_paid_only')
assert.equal(region,1)
assert.equal(filmeGratisPermitido('BR'),true)
Object.assign(profile,{plan:'creator',has_paid:true,trial_status:'converted'})
const denied=await render('refuse fixture')
assert.equal(refused,1)
assert.ok(denied.isError && !JSON.stringify(denied).includes('internal'))
assert.match(denied.structuredContent.error,/content/)
assert.equal(w.rpcCalls.length,0)
assert.equal(profile.video_credits,10)
for (const [endpoint,bearer,id] of [[current,house,'house'],[await route(film,'demo'),demo,synthetic],[open,token,outside]]) {
  const review=await ask(endpoint,bearer)
  const approved=approve(review)
  const before=w.posts.length, debits=w.rpcCalls.length, jobs=w.tables.mcp_studio_jobs.length
  const [one,two]=await Promise.all([ask(endpoint,bearer,approved),ask(endpoint,bearer,approved)])
  const job=one.structuredContent.job_id
  assert.ok(job && job===two.structuredContent.job_id)
  assert.equal((await ask(endpoint,bearer,approved)).structuredContent.job_id,job)
  assert.equal(w.posts.length,before+1)
  assert.equal(w.tables.mcp_studio_jobs.length,jobs+1)
  assert.deepEqual(w.rpcCalls.slice(debits),['debit_video_credits_service'])
  assert.equal(w.profile(id).video_credits,0)
}
const observation=w.tables.events.find(e=>e.name==='chatgpt_plugin_region')
observation.metadata.country='US'
assert.equal(await filmGrantCountry(w.db,outside,grant),'XX')
await external.revoke(token)
assert.ok((await result(current,tool(acct),token)).isError)
hook.deregister()
// The plugin and the film route ask who may use the premium engines: both answers must stay the same.
const paidPlans = text => [...text.match(/const PAID_PLANS[^=]*= new Set\(\[([^\]]*)\]\)/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1])
const planGate = source('lib/enginePlanGate.ts')
assert.equal(paidPlans(siteSource).length,10)
assert.deepEqual(paidPlans(planGate),paidPlans(siteSource))
for (const text of [planGate,siteSource]) assert.match(text,/const TRIAL_UNLOCKS_PREMIUM = true\n/)
console.log('PASS · zero balance, hourly limit, country, moderation, double click and replay = one dispatch, job and debit per account')
