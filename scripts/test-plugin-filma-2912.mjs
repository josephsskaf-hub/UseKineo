// Offline only. Node 24. Fake MCP client -> real HTTP handlers -> real Studio
// reservation/quote + debit/refund wrappers -> memory RPCs. No provider or database.
import './test-support/plain-node-3012.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { registerHooks, stripTypeScriptTypes } from 'node:module'
import { beforePluginFilma } from './test-support/plugin-off-2912.mjs'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve, dirname } from 'node:path'
import { pluginMemory } from './test-support/plugin-memory-2912.mjs'
import { testPluginOauth } from './test-support/plugin-oauth-2912.mjs'
import { testPluginPlayer } from './test-support/plugin-player-2912.mjs'

const base = '44da6e58160f72067cd0af0ee5b31a3e9a6c0a26'
const root = fileURLToPath(new URL('../', import.meta.url))
const file = path => pathToFileURL(resolve(root, path)).href
const routePath = 'app/api/mcp/chatgpt/route.ts'
const read = path => readFileSync(resolve(root, path), 'utf8')
const realNow = Date.now
let time = realNow()
Date.now = () => time

Object.assign(process.env, {
  KINEO_REVERSE_TRIAL_ENABLED: 'false', SUPABASE_SERVICE_ROLE_KEY: 'mock-only',
  NEXT_PUBLIC_SUPABASE_URL: 'https://memory.supabase.co', KLING4_PAID_LIVE: 'true',
  MCP_STUDIO_INTERNAL_ORIGIN: 'https://www.usekineo.com', MCP_STUDIO_LIVE: 'true',
})
globalThis.fetch = async () => { throw Error('Network forbidden') }
// Preserve the historical restricted /review suite in memory. The real
// route is permanently closed and tested without this hook in plugin-final.
const reviewFixture = registerHooks({
  load(url, ctx, next) {
    const path = url.split('?')[0]
    if (path === file('lib/mcp/pluginFilma.ts') || path === file('lib/mcp/pluginOauth.ts')) {
      const source = readFileSync(fileURLToPath(path), 'utf8')
        .replace("if (inPluginReview()) return PLUGIN_REVIEW_3012 ?", "if (inPluginReview()) return globalThis.reviewOpen ?")
        .replace("userId && demoAccount(userId)", "userId && globalThis.reviewDemo === userId")
      return { format:'module', source:stripTypeScriptTypes(source), shortCircuit:true }
    }
    return next(url, ctx)
  },
})
await testPluginOauth()
console.log('PASS · 05/11 discovery, fixed callback, login, PKCE, iss, scopes, refresh, revocation')
const w = globalThis.__pluginWorld = pluginMemory()
const mocks = {
  '@supabase/supabase-js': 'export const createClient = () => globalThis.__pluginWorld.db',
  '@/lib/supabase/server': 'export const createClient = () => ({auth:{ getUser: async () => ({data:{user:globalThis.__pluginWorld.user}})}})',
  '@/lib/serverEvents': 'export const writeServerEvent = async e => { globalThis.__pluginWorld.events.push(e); return true }',
  '@/lib/mcp/studioSession': `export const mintUserSession = async id => ({ok:true, session:{cookie:'mock=' + id, dispose:async()=>{}}})`,
  '@/lib/gptHandoffStore': 'export const handoffPublicOrigin = () => "https://www.usekineo.com"',
  '@/lib/mcp/chatgptIdentity': 'export const chatgptRateIdentity = () => ({ip:null, key:"anon"})',
  '@/lib/mcp/connectorHandoff': `export const createConnectorHandoff = async args => ({ok:true,data:{script:args.script,url:'https://www.usekineo.com/go/example',words:32,seconds:15}})`,
  '@/lib/safety/contentModeration': 'export const moderateContent = async () => ({ok:true})',
  '@/lib/avatar/reservation': 'export const loadVerifiedAvatarClaimForBillingReference = () => {throw Error("Unexpected avatar")}',
}
// Pin the complete deployed transport before comparing off-mode HTTP bytes.
const deployed = read(routePath).replace(/\r\n/g,'\n')
assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(deployed)+'\0'+deployed).digest('hex'),
  '7025e2ac4d5de37f74fd7d17dfb58381e4e9cfa1', '032ccee4c transport changed')
// The only changed dependency in the off path. Keep the actual Git blob
// for shallow checkouts and load it independently of the review flag.
const deployedFlag = `/** Fail closed, including spelling, casing and old Studio flag values. */
export type PluginFilmaMode = 'off' | 'internal' | 'public'

export function pluginFilmaMode(): PluginFilmaMode {
  const mode = process.env.PLUGIN_FILMA_2912
  return mode === 'internal' || mode === 'public' ? mode : 'off'
}

export function pluginFilmaEnabled(): boolean {
  return pluginFilmaMode() !== 'off'
}
`
assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(deployedFlag)+'\0'+deployedFlag).digest('hex'),
  'b0373788a83a84168d2a9379aa3b62241e4c0505')
const oldSource = beforePluginFilma(read(routePath)) // exact Git blob, even with a shallow checkout
assert.throws(() => beforePluginFilma(read(routePath).replace('export const maxDuration = 300', 'export const maxDuration = 301')), /Unexpected change/)
registerHooks({
  resolve(spec, ctx, next) {
    if (ctx.parentURL === file(routePath)+'?deployed' && spec === '@/lib/mcp/pluginFilma') {
      return {url:'deployed:flag',shortCircuit:true}
    }
    if (Object.hasOwn(mocks, spec)) return {url:'mock2912:' + encodeURIComponent(spec),shortCircuit:true}
    if (spec === 'next/server') return { url:file('node_modules/next/server.js'),shortCircuit:true }
    let path
    if (spec.startsWith('@/')) path = resolve(root, spec.slice(2))
    else if (spec.startsWith('.') && ctx.parentURL?.startsWith('file:') && /\/(lib|app)\//.test(ctx.parentURL)) {
      path = resolve(dirname(fileURLToPath(ctx.parentURL)), spec)
    }
    if (path) for (const ext of ['.ts', '/index.ts', '.tsx']) {
      if (existsSync(path + ext)) return { url:file(path + ext), shortCircuit:true }
    }
    return next(spec, ctx)
  },
  load(url, ctx, next) {
    if (url === 'deployed:flag') return {format:'module',source:stripTypeScriptTypes(deployedFlag),shortCircuit:true}
    if (url.startsWith('mock2912:')) return { format:'module', source:mocks[decodeURIComponent(url.slice(9))], shortCircuit:true }
    if (url === file(routePath) + '?baseline') return { format:'module', source:stripTypeScriptTypes(oldSource),shortCircuit:true }
    return next(url, ctx)
  },
})

const { NextRequest } = await import('next/server')
const route = await import(file(routePath))
const live = await import(file(routePath) + '?deployed')
const baseline = await import(file(routePath) + '?baseline')
const web = await import(file('app/api/mcp/chatgpt/confirm/route.ts'))
const info = await import(file('app/api/mcp/chatgpt/credits/route.ts'))
const player = await import(file('lib/mcp/pluginPlayer.ts'))
const { hashToken } = await import(file('lib/mcp/studioOauth.ts'))
const { cinematicClaimId, cinematicRequestFingerprint, acquireCinematicClaim, completeCinematicClaim,
  settleCinematicClaim, loadVerifiedCinematicClaim } = await import(file('lib/cinematic/claim.ts'))
const { refundCinematicBirthOnProviderRejection } = await import(file('lib/cinematic/refundOnRejection.ts'))
const { COMPOSE_CLAIM_EVENT } = await import(file('lib/composeClaim.ts'))
const { estimateCredits } = await import(file('lib/mcp/studioMcp.ts'))
const { debitVideoCredits } = await import(file('lib/credits/debit.ts'))
const { refundRenderCredits, sweepAbandonedCinematicDebits } = await import(file('lib/credits/refund.ts'))
const { matchesPluginQuote } = await import(file('lib/mcp/pluginDispatch.ts'))
const { INTERNAL_EXACT_EMAILS } = await import(file('lib/internalAccounts.ts'))
const site = 'https://www.usekineo.com'
const url = 'https://plugin.usekineo.com/api/mcp/chatgpt'
const owner = '11111111-1111-4111-8111-111111111111'
const other = '22222222-2222-4222-8222-222222222222'
const acct = 'kineo_account', create = 'kineo_create_video', status = 'kineo_video_status', list = 'kineo_list_videos'
const film = { idea:'A blue bicycle races the tide.', language:'en' }
const token = 'kst_owner'
function addToken(id, user_id, patch = {}) {
  w.tables.mcp_oauth_tokens.push({ id, user_id, client_id:'kineo-video_demo', access_hash:hashToken(id),
    scope:'kineo:video', access_expires_at:'2100-01-01T00:00:00.000Z', revoked_at:null, ...patch })
}
for (const id of [owner, other]) w.tables.profiles.push({ id, email:id.slice(0,4)+'@example.test',
  video_credits:10, plan:'free', credit_rule:'filme', has_paid:false, trial_status:'active', trial_credits_used:0 })
addToken(token, owner)
addToken('kst_other', other)
addToken('kst_expired', owner, {access_expires_at:'2000-01-01'})
addToken('kst_revoked', owner, {revoked_at:w.now()})
addToken('kst_studio', owner, {scope:'kineo:studio'})
addToken('kst_wrongclient', owner, {client_id:'kineo_wrong'})
const rpc = (method, params={}, id=1) => ({jsonrpc:'2.0', id, method, params})
const tool = (name, args={}, meta={}) => rpc('tools/call',{name,arguments:args,_meta:meta})
async function post(body, bearer, endpoint=route, headers={}) {
  return endpoint.POST(new NextRequest(url, {
    method:'POST', headers:{host:new URL(url).host, 'content-type':'application/json', ...(bearer ? {authorization:'Bearer '+bearer}:{}), ...headers},
    body:typeof body === 'string' ? body : JSON.stringify(body),
  }))
}
async function send(body,bearer) {
  const response = await post(body,bearer)
  assert.equal(response.status,200)
  const json = await response.json()
  assert.equal(json.id,body.id)
  assert.ok(json.result,JSON.stringify(json.error))
  return json.result
}
const call = (name,args={},bearer=token,meta) => send(tool(name,args,meta),bearer)
const bytes = async response => [response.status,[...response.headers],Buffer.from(await response.arrayBuffer())]
globalThis.reviewOpen=true
const cases = [rpc('initialize'),rpc('tools/list'),rpc('resources/list'),rpc('resources/read',{uri:player.PLUGIN_PLAYER_URI}),
  rpc('ping'),tool('kineo_facts'),tool('create_video_handoff',{script:'Approved narration'}),tool(acct),tool(create,film),tool(status),tool(list),
  {jsonrpc:'2.0',method:'notifications/initialized'}, {id:4,method:'tools/list'}, [],null,'{','x'.repeat(33000)]
for (const setting of [undefined,'off','true','PUBLIC']) {
  if (setting === undefined) delete process.env.PLUGIN_FILMA_2912
  else process.env.PLUGIN_FILMA_2912=setting
  for (const message of cases) assert.deepEqual(await bytes(await post(message,token)),await bytes(await post(message,token,baseline)))
  for (const method of ['OPTIONS','GET','DELETE']) assert.deepEqual(await bytes(route[method]()), await bytes(baseline[method]()))
  assert.equal(info.GET().status,404)
}
assert.ok(!w.events.some(e=>e.name.startsWith('chatgpt_plugin_')))
console.log('PASS · off identical to '+base.slice(0,9)+' including HTTP body, headers and status')
process.env.PLUGIN_FILMA_2912='internal'
assert.equal((await call(acct)).isError,true)
w.profile(owner).email=INTERNAL_EXACT_EMAILS[0]
assert.equal((await call(acct)).structuredContent.credits,10)
w.profile(owner).email='test-not-an-internal-account@example.test'
assert.equal((await call(acct)).isError,true)
process.env.PLUGIN_FILMA_2912='public'
assert.ok(route.OPTIONS().headers.get('access-control-allow-headers').includes('Authorization'))
assert.equal((await send(rpc('initialize'))).serverInfo.version,'1.3.0')
const {tools}=await send(rpc('tools/list'))
assert.deepEqual(tools.map(t=>t.name),['kineo_facts','create_video_handoff',acct,create,status,list])
for (const [i,t] of tools.entries()) {
  const schemes=i<2?[{type:'noauth'}]:[{type:'oauth2',scopes:['kineo:video']}]
  assert.deepEqual(t.securitySchemes,schemes)
  assert.deepEqual(t._meta.securitySchemes,schemes)
  assert.match(t.description,/^Use this when /)
  assert.doesNotMatch(JSON.stringify(t),/\bfree\b|\bprice\b|\bpricing\b|[$]\d|chatgpt/i)
  const write = i===1 || i===3
  assert.equal(t.annotations.readOnlyHint,!write)
  assert.equal(t.annotations.destructiveHint,i===3)
  assert.equal(t.annotations.openWorldHint,write)
  if (i>=2) {
    const auth=await send(tool(t.name))
    assert.equal(auth.isError,true)
    assert.match(auth._meta['mcp/www_authenticate'][0],/plugin\.usekineo\.com.*kineo:video/)
  }
}
for(const t of ['kst_studio','kst_expired','kst_revoked','kst_unknown','kst_wrongclient']) {
  const response=await post(tool(acct),t)
  assert.match(response.headers.get('www-authenticate'),/invalid_token|insufficient_scope/)
  assert.equal((await response.json()).result.isError,true)
}
assert.ok((await send(tool('kineo_facts'))).structuredContent.engines)
assert.ok((await send(tool('create_video_handoff',{script:'A short narration.'}))).structuredContent.url)
assert.equal((await call(acct)).structuredContent.id,(await call(acct)).structuredContent.id)
assert.notEqual((await call(acct)).structuredContent.id,(await call(acct,{},'kst_other')).structuredContent.id)
assert.doesNotMatch(JSON.stringify(await call(acct)),/pricing|plans_url|email|\bfree\b/i)
assert.equal((await call(acct,{user_id:other})).isError,true)
for(const item of (await send(rpc('resources/list'))).resources) {
  const [resource]=(await send(rpc('resources/read',{uri:item.uri}))).contents
  assert.equal(resource.mimeType,'text/html;profile=mcp-app')
  assert.deepEqual(resource._meta.ui.csp.resourceDomains,['https://memory.supabase.co'])
  assert.deepEqual(resource._meta.ui.csp.connectDomains,[])
  assert.ok(!resource.text.includes(owner))
}
await testPluginPlayer(player)
console.log('PASS · tools, access, anonymous handoff, card, player and resource CSP')

// Only a local, in-memory handler may receive the signed generation request.
const renderId = gen => 'cinematic-' + cinematicClaimId(owner,gen)
const claimArgs = generationId => ({ generationId, userId:owner, secret:process.env.SUPABASE_SERVICE_ROLE_KEY, db:w.db })
function finish(id, failed=false) {
  w.tables.events.push({id:'claim-'+id, user_id:owner, name:COMPOSE_CLAIM_EVENT, session_id:id,created_at:w.now(),metadata:{render_id:'v-'+id}})
  const video={id:'video-'+id,user_id:owner,render_id:'v-'+id,status:failed?'failed':'completed',
    video_url:failed?null:process.env.NEXT_PUBLIC_SUPABASE_URL+'/storage/v1/object/public/renders/'+owner+'/'+id+'.mp4',
    created_at:w.now(),duration:15,title:'Test title',engine_used:'omni'}
  w.tables.videos.push(video)
  return video
}
let refuse = false
globalThis.fetch = async (target,init) => {
  const body=JSON.parse(init.body)
  const proof=init.headers['x-kineo-plugin-quote']
  const credits=estimateCredits(body.engine,body.duration,w.profile(owner).credit_rule)
  w.posts.push({target,body,proof,credits,cookie:init.headers.cookie})
  if (refuse) return Response.json({error:'Unexpected /pricing link in a raw error',charged:false},{status:402})
  if (!matchesPluginQuote(proof,owner,body.generationId,body.duration,credits)) return Response.json({reason:'plugin_quote_changed'},{status:409})
  const intent={...claimArgs(body.generationId), fingerprint:cinematicRequestFingerprint(body), creditCost:credits,
    quality:'cinematic', engine:body.engine}
  const acquired=await acquireCinematicClaim(intent)
  assert.equal(acquired.kind,'acquired',acquired.error)
  const debit=await debitVideoCredits(w.db,{userId:owner,service:true,renderId:renderId(body.generationId),cost:credits})
  assert.equal(debit.error,null)
  const response={generationId:body.generationId,quality:intent.quality,fal_request_ids:['mock'],fal_models:['test-model']}
  const completed=await completeCinematicClaim({...intent,response,falRequestIds:response.fal_request_ids,falModels:response.fal_models})
  assert.equal(completed.ok,true,completed.error)
  const settled=await settleCinematicClaim({...intent,reason:'provider_submitted_and_debited',renderId:renderId(body.generationId)})
  assert.equal(settled.ok,true,settled.error)
  return Response.json({...response,credits_charged:credits})
}
const approve = review => ({...review._meta.kineoConfirm.args, confirmed:true,confirmation:review._meta.kineoConfirm.confirmation})
const review=await call(create,film)
const q=review.structuredContent
assert.equal(q.status,'confirmation_required')
assert.equal(q.credits,10)
assert.equal(q.duration_seconds,15)
assert.ok(!JSON.stringify([review.content,q]).includes(review._meta.kineoConfirm.confirmation))
const approved=approve(review)
for (const bad of [
  {...film,confirmed:true}, {...film,confirmed:true,confirmation:q.quote}, {...film,confirmation:approved.confirmation},
  {...approved,idea:'Different film'}, {...approved,duration:30}, {...approved,language:'pt'}, {...approved,title:'Different title'},
  {...approved,user_id:owner}, {...approved,make_another:true}, {...approved,confirmation:approved.confirmation+'x'},
  {...approved,idempotency_key:'fake-key'}, {...approved,script_mode:'ai'}, {...film,format:'other'},
]) assert.equal((await call(create,bad)).isError,true)
assert.equal((await call(create,approved,'kst_other')).isError,true)
assert.equal((await post({jsonrpc:'2.0',method:'tools/call',params:tool(create,approved).params},token)).status,202)
assert.equal(w.posts.length,0)
const second = await call(create,film)
const [a,b]=await Promise.all([call(create,approved), call(create,approve(second))])
const job=a.structuredContent.job_id
assert.ok(job,JSON.stringify(a.structuredContent))
assert.equal(b.structuredContent.job_id,job)
assert.equal(w.profile(owner).video_credits,0)
assert.equal((await call(create,approved)).structuredContent.job_id,job)
assert.equal(w.posts.length,1)
assert.equal(w.tables.mcp_studio_jobs.length,1)
assert.deepEqual(w.rpcCalls,['debit_video_credits_service'])
const {proof,cookie,target}=w.posts[0]
assert.equal(target,site+'/api/generate-video-cinematic')
assert.equal(cookie,'mock='+owner)
for(const args of [[other,job,15,10],[owner,'changed',15,10],[owner,job,30,10],[owner,job,15,15]]) {
  assert.equal(matchesPluginQuote(proof,...args),false)
}
const source=read('app/api/generate-video-cinematic/route.ts')
assert.match(source,/!matchesPluginQuote\(pluginQuote, user.id, generationId, duration, cost\)/)
assert.ok(source.indexOf('!matchesPluginQuote(')<source.indexOf('await debitVideoCredits('))
console.log('PASS · no unapproved render, immutable review, concurrent and sequential retry, debit and price change')
const zero=await call(create,{idea:'A new film'})
assert.equal(zero.isError,true)
assert.equal(zero.structuredContent.information_url,site+'/api/mcp/chatgpt/credits')
assert.doesNotMatch(JSON.stringify(zero)+await info.GET().text(),/plans_url|pricing|upgrade|subscribe|checkout|\bfree\b|\$\d/i)
assert.equal(w.posts.length,1)
const getJob=async(id,bearer=token,meta)=>call(status,{job_id:id},bearer,meta)
assert.equal((await getJob(job)).structuredContent.status,'processing')
const video=finish(job)
const { pluginFilmDelivered }=await import(file('lib/mcp/pluginEvents.ts'))
const filmed=()=>w.events.filter(e=>e.name==='chatgpt_plugin_filmed')
assert.match(job,/^gptfilm-/)
await pluginFilmDelivered(w.db,other,job)
await pluginFilmDelivered(w.db,owner,'gptfilm-unattributed')
assert.equal(filmed().length,0)
await pluginFilmDelivered(w.db,owner,job)
assert.equal(filmed().length,1)
assert.equal(filmed()[0].sessionId,job)
assert.match(read('app/api/compose/status/[renderId]/route.ts'),/await pluginFilmDelivered\(db, ownerId, pluginJob\)/)
const ready=await getJob(job)
assert.equal(ready.structuredContent.status,'completed')
assert.equal(ready._meta.kineoPlayer.video_url,video.video_url)
assert.ok(ready.content[0].text.includes('/library?v='+video.id))
assert.ok(!JSON.stringify(ready.structuredContent).includes('mp4'))
assert.equal((await getJob(job,'kst_other')).isError,true)
assert.equal((await call(list,{},'kst_other')).structuredContent.count,0)
assert.equal((await call(list)).structuredContent.count,1)
assert.equal((await call(list,{user_id:owner},'kst_other')).isError,true)
const events=name=>w.events.filter(e=>e.name==='chatgpt_plugin_'+name && e.metadata.channel==='chatgpt_plugin')
assert.equal(events('viewed').length,0)
await getJob(job,token,{'usekineo.com/played':'guessed'})
assert.equal(events('viewed').length,0)
await getJob(job,token,{'usekineo.com/played':ready._meta.kineoPlayer.receipt})
for (const step of ['listed','called','confirmed','filmed','viewed']) assert.ok(events(step).length>0,step)
assert.equal(events('confirmed').length,1)
assert.equal(events('viewed').length,1)
const firstDispatch=w.tables.mcp_studio_jobs[0].dispatch
const observed=events('filmed').length
assert.ok(observed>0)
firstDispatch.channel='claude_studio_connector'
await getJob(job)
assert.equal(events('filmed').length,observed,'a Claude request is not a new plugin film')
firstDispatch.channel='chatgpt_plugin'
assert.equal((await call(create,{...film,retry_of:job})).isError,true)
assert.ok(!JSON.stringify(w.events).includes(film.idea))
for (const bad of [video.video_url.replace(owner,other),video.video_url+'?x=1','https://vendor.test/raw.mp4']) {
  video.video_url=bad
  const result=await getJob(job)
  assert.ok(!result._meta?.kineoPlayer && !JSON.stringify(result).includes(bad))
}
console.log('PASS · balance, ownership, raw URLs, text fallback and playback receipt')
w.profile(owner).credit_rule='segundo'
w.profile(owner).video_credits=15
const retry={idea:'A green bicycle on a bridge.'}
const before=await call(create,retry)
assert.equal(before.structuredContent.credits,15)
w.profile(owner).credit_rule='filme'
assert.equal((await call(create,approve(before))).isError,true)
w.profile(owner).credit_rule='segundo'
time+=16*60_000
assert.equal((await call(create,approve(before))).isError,true)
assert.equal((await call(create,approved)).structuredContent.job_id,job)
assert.equal(w.posts.length,1)
const fallback=await call(create,retry)
const link=fallback.structuredContent.confirm_url
const confirm={...retry,confirmed:true,confirmation:fallback.structuredContent.quote}
assert.equal((await web.GET(new NextRequest(link))).status,307)
const webPost=origin=>web.POST(new NextRequest(link.split('?')[0],{method:'POST',headers:{origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({quote:confirm.confirmation}).toString()}))
w.user=w.profile(other)
assert.equal((await webPost(site)).status,403)
w.user=w.profile(owner)
const page=await web.GET(new NextRequest(link))
assert.equal(page.status,200)
assert.equal(page.headers.get('referrer-policy'),'strict-origin')
assert.match(await page.text(),/15 seconds · 15 credits/)
assert.equal((await webPost('https://example.test')).status,403)
assert.equal((await call(create,confirm)).isError,true)
assert.equal((await webPost(site)).status,200)
assert.equal(w.posts.length,1)
const id=(await call(create,confirm)).structuredContent.job_id
assert.ok(id && id!==job)
assert.equal(w.profile(owner).video_credits,0)
finish(id,true)
const failed=await getJob(id)
assert.equal(failed.structuredContent.refund_pending,true)
assert.equal((await call(create,{...retry,retry_of:id})).isError,true)
assert.equal((await call(create,confirm)).structuredContent.job_id,id)
assert.equal(w.posts.length,2)
assert.equal(await refundRenderCredits(renderId(id)),15)
assert.equal(await refundRenderCredits(renderId(id)),0)
assert.equal(w.profile(owner).video_credits,15)
assert.equal((await getJob(id)).structuredContent.status,'refunded')
assert.equal((await call(create,confirm)).structuredContent.job_id,id)
const fresh=await call(create,{...retry,retry_of:id})
assert.equal(fresh.structuredContent.status,'confirmation_required')
assert.equal((await call(create,{...confirm,retry_of:id})).isError,true)
assert.equal((await call(create,{...retry,retry_of:id},'kst_other')).isError,true)
assert.equal(w.posts.length,2)
refuse=true
const late=await call(create,{idea:'An empty road.'})
const denied=await call(create,approve(late))
assert.equal(denied.isError,true)
assert.ok(denied.structuredContent.information_url)
assert.doesNotMatch(JSON.stringify(denied),/pricing|upgrade|plans_url/)
assert.equal(w.profile(owner).video_credits,15)
assert.equal(w.posts.length,3)
assert.equal(w.rpcCalls.filter(x=>x==='debit_video_credits_service').length,2)
console.log('PASS · web approval, expiry, two account rules, failed film, pending and single refund, late 402')
// Exercise the actual product's two refund triggers with signed cinematic claims.
// Nobody calls refundRenderCredits directly for these cases.
refuse=false
const start=async idea=>{
  const reviewed=await call(create,{idea})
  const approved=approve(reviewed)
  const result=await call(create,approved)
  assert.equal(result.structuredContent.status,'processing')
  assert.equal(w.profile(owner).video_credits,0)
  return {generationId:result.structuredContent.job_id,approved}
}
const rejected=await start('A boat at sunrise.')
const claim=(await loadVerifiedCinematicClaim(claimArgs(rejected.generationId))).claim
assert.equal(claim.status,'settled')
const refusal={...claimArgs(rejected.generationId),claim,context:'compose',composeQuality:claim.quality}
assert.equal(await refundCinematicBirthOnProviderRejection(refusal),15)
assert.equal(await refundCinematicBirthOnProviderRejection(refusal),0)
assert.equal(w.profile(owner).video_credits,15)
assert.equal((await loadVerifiedCinematicClaim(claimArgs(rejected.generationId))).claim.status,'released')
assert.equal((await call(create,rejected.approved)).structuredContent.status,'refunded')
const abandoned=await start('A dawn train in the hills.')
const sweep=()=>sweepAbandonedCinematicDebits({userId:owner})
assert.equal((await sweep()).refunded,0)
time+=101*60_000
assert.deepEqual(await sweep(),{scanned:2,delivered:1,refunded:1,creditsReturned:15,ambiguous:0})
assert.equal((await sweep()).refunded,0)
assert.equal(w.profile(owner).video_credits,15)
assert.equal((await getJob(abandoned.generationId)).structuredContent.status,'refunded')
assert.equal((await call(create,abandoned.approved)).structuredContent.job_id,abandoned.generationId)
assert.equal((await getJob(job)).structuredContent.status,'completed')
assert.equal(w.tables.credit_debits.find(d=>d.render_id===renderId(job)).refunded_at,null)
assert.equal(w.posts.length,5)
console.log('PASS · signed claims, terminal provider refusal, abandoned film sweep, completed film preserved, no second refund')
const folder='docs/chatgpt-plugin/filma-2912/package/'
const plugin=JSON.parse(read(folder+'plugin.json'))
const config=plugin.extensions['com.openai']
const servers=JSON.parse(read(folder+'mcp.json')).mcpServers
const server=servers['kineo-scripts']
const auth=server.extensions['com.openai'].auth
const { pluginAuthorizationServerMetadata, PLUGIN_RESOURCE, PLUGIN_SCOPE }=await import(file('lib/mcp/pluginOauth.ts'))
const endpoints=pluginAuthorizationServerMetadata()
assert.equal(Object.keys(servers).length,1)
assert.equal(server.url,PLUGIN_RESOURCE)
assert.equal(auth.type,'mixed')
assert.equal(auth.client.mode,'dcr')
assert.equal(auth.authorizationServerBase,endpoints.issuer)
assert.equal(auth.resource,server.url)
assert.deepEqual(auth.baseScopes,[PLUGIN_SCOPE])
assert.equal(auth.authorizationUrl,endpoints.authorization_endpoint)
assert.equal(auth.registrationUrl,endpoints.registration_endpoint)
assert.equal(auth.tokenUrl,endpoints.token_endpoint)
assert.equal(plugin.version,(await send(rpc('initialize'))).serverInfo.version)
assert.equal(config.review.commerce,false)
assert.ok(config.interface.shortDescription.length<=30)
assert.doesNotMatch(JSON.stringify(config.interface),/\bfree\b|checkout|\bprice\b|\$\d/i)
assert.equal(config.review.test_cases.positive.length,5)
assert.equal(config.review.test_cases.negative.length,3)
const covered=config.review.test_cases.positive.flatMap(c=>c.tools_triggered.split(', '))
assert.deepEqual([...new Set(covered)].sort(),tools.map(t=>t.name).sort())
const { validateHandoffInput }=await import(file('lib/gptHandoff.ts'))
const script=config.review.test_cases.positive[1].prompt.split('vertical, Standard. ')[1]
assert.ok(script && validateHandoffInput({script,durationSec:15,aspect:'9:16',engineHint:'seedance'}).ok)
console.log('PASS · package metadata, OAuth wiring and review cases')
const recording = await import(file('app/api/mcp/chatgpt/review/route.ts'))
const reviewWeb = await import(file('app/api/mcp/chatgpt/review/confirm/route.ts'))
const reviewInfo = await import(file('app/api/mcp/chatgpt/review/credits/route.ts'))
const demo = 'kst_demo_review'
const reviewUrl = url+'/review'
const reviewPost = (body,bearer=demo,host=new URL(url).host) => recording.POST(new NextRequest(reviewUrl,{
  method:'POST', headers:{host,'content-type':'application/json',...(bearer?{authorization:'Bearer '+bearer}:{})},
  body:JSON.stringify(body),
}))
async function resultOf(body,bearer) {
  const response = await reviewPost(body,bearer)
  assert.equal(response.status,200)
  return (await response.json()).result
}
const reviewCall = (name,args={}) => resultOf(tool(name,args))
addToken(demo,owner,{client_id:'kineo-review_demo'})
addToken('kst_review_other',other,{client_id:'kineo-review_demo'})
assert.equal((await call(acct,{},demo)).isError,true)
process.env.PLUGIN_FILMA_2912='off'
delete globalThis.reviewDemo
for (const value of ['off','true','public','INTERNAL']) {
  globalThis.reviewOpen=value==='internal'
  assert.equal((await reviewPost(rpc('tools/list'))).status,404)
}
globalThis.reviewOpen=true
assert.equal((await reviewPost(rpc('tools/list'),demo,'www.usekineo.com')).status,404)
const challenge=await reviewPost(rpc('initialize'),null)
assert.equal(challenge.status,401)
assert.ok(challenge.headers.get('www-authenticate').includes('/.well-known/oauth-protected-resource/api/mcp/chatgpt/review"'))
assert.equal((await reviewPost(rpc('tools/list'),token)).status,401)
const authUsers=new Map([owner,other].map(id=>[id,{id,email:w.profile(id).email}]))
w.db.auth.admin.getUserById = async id => ({data:{user:authUsers.get(id)},error:null})
w.profile(other).email=INTERNAL_EXACT_EMAILS[0] // a profile alone never grants access
for(const msg of [rpc('initialize'),rpc('tools/list'),tool('create_video_handoff',{script:'Approved narration'}),tool(create,film)]) {
  const denied=await reviewPost(msg,'kst_review_other')
  assert.equal(denied.status,403)
  assert.match((await denied.json()).error,/not authorized/)
}
assert.equal((await reviewPost(tool(acct))).status,403)
authUsers.get(owner).email=INTERNAL_EXACT_EMAILS[0]
assert.equal((await resultOf(rpc('initialize'))).serverInfo.version,'1.3.0')
authUsers.get(owner).email=w.profile(owner).email
globalThis.reviewDemo=owner
const [catalog,...responses]=await Promise.all([resultOf(rpc('tools/list')),...cases.map(m=>post(m,demo))])
assert.deepEqual(catalog.tools.map(t=>t.name),tools.map(t=>t.name))
for(const t of catalog.tools) assert.deepEqual(t.securitySchemes,[{type:'oauth2',scopes:['kineo:video']}])
for(const [i,msg] of cases.entries()) {
  assert.deepEqual(await bytes(responses[i]),await bytes(await post(msg,demo,live)))
  assert.deepEqual(await bytes(await post(msg)),await bytes(await post(msg,undefined,live)))
}
for(const method of ['GET','DELETE','OPTIONS']) assert.deepEqual(await bytes(route[method]()),await bytes(live[method]()))
for(const headers of [{origin:'https://example.invalid'},{'mcp-protocol-version':'unsupported'}]) {
  assert.deepEqual(await bytes(await post(cases[0],null,route,headers)),await bytes(await post(cases[0],null,live,headers)))
}
assert.equal((await send(rpc('tools/list'))).tools.length,2)
assert.equal((await resultOf(rpc('resources/list'))).resources.length,2)
const readResource=async uri=>(await resultOf(rpc('resources/read',{uri}))).contents[0]
const reviewCard=await readResource(player.PLUGIN_CONFIRM_URI)
const reviewPlayer=await readResource(player.PLUGIN_PLAYER_URI)
await testPluginPlayer({...player,pluginConfirmContent:()=>reviewCard,pluginPlayerContent:()=>reviewPlayer},'/api/mcp/chatgpt/review')
assert.equal((await reviewCall(acct)).structuredContent.credits,15)
assert.ok((await reviewCall('kineo_facts')).structuredContent.engines)
assert.ok((await reviewCall('create_video_handoff',{script:'A short narration.'})).structuredContent.url)
const initialDebits=w.rpcCalls.length, initialPosts=w.posts.length
const idea={...film,title:'Recording'}
const card=await reviewCall(create,idea)
assert.equal(card.structuredContent.status,'confirmation_required')
const linkReview=new URL(card.structuredContent.confirm_url)
assert.equal(linkReview.pathname,'/api/mcp/chatgpt/review/confirm')
const webReq=()=>new NextRequest(linkReview,{headers:{host:linkReview.host}})
const reviewPage=await reviewWeb.GET(webReq())
assert.equal(reviewPage.status,200)
assert.match(await reviewPage.text(),/action="\/api\/mcp\/chatgpt\/review\/confirm"/)
assert.equal((await web.GET(webReq())).status,404)
process.env.PLUGIN_FILMA_2912='public'
assert.equal((await web.GET(new NextRequest(linkReview.href.replace('/review/','/')))).status,403)
assert.equal((await call(create,approve(card))).isError,true)
const publicCard=await call(create,idea)
assert.equal((await reviewCall(create,approve(publicCard))).isError,true)
process.env.PLUGIN_FILMA_2912='off'
for(const invalid of [{...idea,confirmed:true},{...idea,confirmed:true,confirmation:card.structuredContent.quote},
  {...approve(card),title:'Other film'}]) assert.equal((await reviewCall(create,invalid)).isError,true)
assert.equal(w.posts.length,initialPosts)
assert.equal(w.rpcCalls.length,initialDebits)
assert.equal(w.profile(owner).video_credits,15)
const [first,again]=await Promise.all([reviewCall(create,approve(card)),reviewCall(create,approve(card))])
const reviewJob=first.structuredContent.job_id
assert.ok(reviewJob)
assert.equal(again.structuredContent.job_id,reviewJob)
assert.equal(w.posts.length,initialPosts+1)
assert.deepEqual(w.rpcCalls.slice(initialDebits),['debit_video_credits_service'])
assert.equal(w.profile(owner).video_credits,0)
const creditUrl=new URL((await reviewCall(create,{idea:'Next episode'})).structuredContent.information_url)
assert.equal(creditUrl.pathname,'/api/mcp/chatgpt/review/credits')
assert.equal((await reviewInfo.GET(new NextRequest(creditUrl,{headers:{host:creditUrl.host}}))).status,200)
const delivered=finish(reviewJob)
const playing=await reviewCall(status,{job_id:reviewJob})
assert.equal(playing._meta.kineoPlayer.video_url,delivered.video_url)
assert.ok((await reviewCall(list)).structuredContent.count>0)
delete globalThis.reviewDemo
assert.equal((await reviewPost(tool(acct))).status,403)
console.log('PASS · 032ccee4c transport, public bytes during review, six restricted tools, denial, approval, one debit and playback')
reviewFixture.deregister()
console.log('PASS · test-plugin-filma-2912 · no database, provider or network')
