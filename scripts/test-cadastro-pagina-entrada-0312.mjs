// Execute both authenticated signup routes and their event writer with in-memory auth and events.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { randomUUID } from 'node:crypto'
import ts from 'typescript'

const signupTime = '2026-12-03T13:00:00.000Z'
const earlier = '2026-12-03T12:00:00.000Z'
const a = 'tab-aaa-001', b = 'tab-bbb-002'
const anchor = (id, route, source, owner = null, time = earlier) => ({
  name: 'landing_session_started', session_id: id, path: route, metadata: { source }, user_id: owner, created_at: time,
})
let landings = [anchor(a, '/story-videos?discard=private', 'chatgpt'), anchor(b, '/pricing', 'bing.com')]
const inserts = [], jar = new Map()
let tab = a, user, failRead = false, session = null, hint
const cookies = { get: k => jar.has(k) ? { value: jar.get(k) } : undefined }
const doc = { set cookie(value) { const [k, v] = value.split(';')[0].split('='); jar.set(k, v) } }
const response = () => ({ cookies: { delete: k => jar.delete(k), set(k,v,options) {
  if (k === 'kineo_last_login') hint = { value: v, options }
} } })
let selects = 0
const admin = { from(table) {
  assert.equal(table, 'events')
  return { insert(row) { inserts.push(JSON.parse(JSON.stringify(row))); return { error: null } },
    select() {
      selects++
      let rows = landings.slice()
      return { eq(k,v) { rows = rows.filter(r=>r[k]===v); return this },
        lte(k,v) { rows=rows.filter(r=>r[k]<=v); return this },
        order(k, opts) { assert.equal(opts.ascending,true); rows.sort((x,y)=>x[k].localeCompare(y[k])); return this },
        limit(n) { if (failRead) throw Error('offline'); return {data:rows.slice(0,n),error:null} },
      }
    },
  }
} }
const fake = {
  'next/server': { NextResponse: { json: response, redirect: response } }, 'next/headers': { cookies: ()=>cookies },
  '@supabase/supabase-js': {createClient:()=>admin},
  '@/lib/supabase/server': {createClient:()=>({auth:{exchangeCodeForSession:async()=>({data:{user,session},error:null}),getUser:async()=>({data:{user}})}})},
  '@/lib/auth/guestAccess': {revokeGuestSessionsOnce:async()=>{}},
  '@/lib/create/homeFilmSignupReceipt': {homeFilmDraftFromPath:()=>null},
  '@/lib/authRedirect': {resolveAuthRedirect:s=>s || '/',normalizeInternalRedirect:s=>s},
  '@/lib/growth/ideiaPousaNoStudio': {destinoDaIdeia:s=>s,ideiaFoiParaOStudio:()=>false,trechoDaIdeia:()=>null},
  '@/lib/reverseTrial': {maybeActivateReverseTrial:async()=>({activated:false,reason:'fixture'})},
  '@/lib/freeFilmPolicy': {paisDoRequest:()=>null}, '@/lib/trialFingerprint': {trialFingerprintFromHeaders:()=>null},
  '@/lib/affiliateSignupFinalization': {finalizeAffiliateSignupAttribution:async()=>({clearCookies:false})},
  '@/lib/growth/checkoutOAuthFailureHandoff': {buildCheckoutOAuthFailureHandoff:()=>({telemetry:{}})},
}
const mutations = [
  ['session', 'lib/growth/signupLandingEvent.ts', ".eq('session_id', sessionId)", ".eq('session_id', 'tab-aaa-001')"],
  ['checkout', 'lib/serverEvents.ts', 'sessionId ?? landing.sessionId', 'landing.sessionId'],
  ['owner', 'lib/growth/signupLandingEvent.ts', '(first.user_id && first.user_id !== userId)', 'false'],
  ['source', 'lib/growth/signupLandingEvent.ts', 'const source = first.metadata?.source', "const source = 'other'"],
  ['pin', 'lib/growth/signupLandingSession.ts', "'kineo_signup_landing_' + pin", "'kineo_signup_landing_shared'"],
]
const mutant = mutations.find(([name]) => name === process.argv[2])
const cache = new Map()
function load(file) {
  if (cache.has(file)) return cache.get(file)
  let source = fs.readFileSync(file,'utf8')
  if (mutant && mutant[1] === file) {
    assert(source.includes(mutant[2]), 'missing mutant target')
    source = source.replace(mutant[2],mutant[3])
  }
  const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}})
  const exp={}
  const req = key => fake[key] || load((key.startsWith('@/') ? key.slice(2) : path.join(path.dirname(file),key)).replaceAll('\\','/')+'.ts')
  vm.runInNewContext(outputText,{require:req,exports:exp,URL,Date,console,document:doc,
    process:{env:{NEXT_PUBLIC_SUPABASE_URL:'fixture',SUPABASE_SERVICE_ROLE_KEY:'fixture'}},
    window:{crypto:{randomUUID},location:{protocol:'https:'},sessionStorage:{getItem:k=>k==='kineo_event_session_id'?tab:null}}})
  cache.set(file,exp)
  return exp
}
const bridge=load('lib/growth/signupLandingSession.ts')
const post=load('app/api/auth/activation-completed/route.ts').POST
const get=load('app/auth/callback/route.ts').GET
const newUser = id => ({id,created_at:signupTime,last_sign_in_at:signupTime})
const oldNow = Date.now
Date.now=()=>Date.parse(signupTime)+1000
const email = pin => post({cookies,headers:new Headers(),json:async()=>({landingPin:pin,signup_landing_path:'/forged',destination:'/studio'})})
const oauth = url => get(new Request(url))
const pinUrl = () => bridge.signupLandingCallback('https://example.test/auth/callback?code=fixture&next=%2Fstudio')
const check = (id,sid,route,src) => {
  const row=inserts.at(-1)
  assert.equal(row.user_id,id); assert.equal(row.session_id,sid)
  assert.equal(row.metadata.signup_landing_session_id,sid); assert.equal(row.metadata.signup_landing_path,route);assert.equal(row.metadata.signup_landing_source,src)
}
try {
  for(const reverse of [true,false]) {
    tab=a; const callback=pinUrl()
    tab=b; const pin=bridge.pinSignupLanding()
    jar.set('kineo_event_session_id',b)
    const google=async()=>{user=newUser('A');await oauth(callback);check('A',a,'/story-videos','chatgpt')}
    const password=async()=>{user=newUser('B');await email(pin);check('B',b,'/pricing','bing.com')}
    if(reverse){await password();await google()}else{await google();await password()}
    assert.equal(jar.has(bridge.signupLandingCookie(pin)),false)
    assert.equal(callback.includes(a),false)
    assert.equal(new URL(callback).searchParams.get('next'),'/studio')
  }
  user=newUser('A');tab=a
  jar.set('kineo_checkout_auth_session_id', b)
  const checkout = new URL(pinUrl());checkout.searchParams.set('next','/api/stripe/checkout?tier=starter')
  await oauth(checkout.toString())
  assert.equal(inserts.at(-1).session_id,b)
  assert.equal(inserts.at(-1).metadata.signup_landing_session_id,a)
  assert.equal(inserts.at(-1).metadata.signup_landing_path,'/story-videos')
  assert.equal(inserts.at(-1).metadata.signup_landing_source,'chatgpt')
  assert.equal(inserts.at(-1).metadata.is_checkout_destination,true)
  checkout.searchParams.delete('landing_pin');await oauth(checkout.toString())
  assert.equal(inserts.at(-1).session_id,b);assert.equal(inserts.at(-1).metadata.signup_landing_path,undefined)
  const unknown=()=>{const r=inserts.at(-1);assert.equal(r.metadata.signup_landing_path,undefined);assert.equal(r.metadata.signup_landing_source,undefined)}
  for(const rows of [[],[anchor(a,'/x','chatgpt','other')],[anchor(a,'/x','direct',null,'2026-12-04T00:00:00Z')],[anchor(a,'//external','x')],[anchor(a,'/a','a'),anchor(a,'/b','b')]]) {
    landings=rows;await email(bridge.pinSignupLanding());unknown()
  }
  landings=[anchor(a,'/',''),anchor(b,'/cartoon','other')]
  await email(bridge.pinSignupLanding());check('A',a,'/',null)
  failRead=true;await email(bridge.pinSignupLanding());unknown();failRead=false
  const reads=selects
  await email('bad-pin');unknown()
  user={...newUser('returning'),created_at:earlier}
  await email(bridge.pinSignupLanding());unknown()
  await oauth(pinUrl());unknown();assert.equal(selects,reads)
  const campaign = 'kineo_chatgpt_business_agent'
  const source = 'chatgpt_business_agent'
  for (const [params, expected] of [
    [{ utm_source: source, utm_campaign: campaign }, campaign],
    [{ utm_source: source }, null],
    [{ utm_campaign: campaign }, null],
    [{ utm_source: 'chatgpt_plugin', utm_campaign: campaign }, null],
  ]) {
    user = newUser('agent-fixture')
    const callback = new URL(pinUrl())
    callback.searchParams.set('next', '/studio?' + new URLSearchParams({ ...params, intent_campaign: campaign }))
    await oauth(callback.toString())
    assert.equal(inserts.at(-1).metadata.intent_campaign, expected)
  }
  assert.equal(hint, undefined, 'a user without an authenticated session must not set a hint')
  session = {}
  for (const provider of ['google','azure','apple','email']) {
    user = { ...newUser('returning'), app_metadata:{provider}, created_at:earlier }
    await oauth(pinUrl())
    assert.equal(hint.value, provider)
    assert.equal(hint.options.path, '/')
    assert.equal(hint.options.sameSite, 'lax')
    assert.equal(hint.options.secure, true)
    assert.equal(hint.options.maxAge, 30 * 86400)
  }
  user = { ...user, identities: [
    {provider:'email',last_sign_in_at:earlier}, {provider:'google',last_sign_in_at:signupTime} ] }
  await oauth(pinUrl())
  assert.equal(hint.value,'google', 'a linked identity can differ from the primary provider')
  user.identities[0].last_sign_in_at=signupTime
  await oauth(pinUrl())
  assert.equal(hint.options.maxAge,0,'ambiguous identity clears a stale hint')
  assert.equal(hint.value,'')
  session = null
  const count=inserts.length;user=null;await email(bridge.pinSignupLanding());assert.equal(inserts.length,count)
} finally { Date.now=oldNow }
const read = f=>fs.readFileSync(f,'utf8')
for(const f of ['components/GoogleSignInButton.tsx','components/AppleSignInButton.tsx','components/MicrosoftSignInButton.tsx','components/create/GoogleNoTopo.tsx','components/AuthModal.tsx','app/(auth)/signup/page.tsx']){
  const s=read(f)
  if (s.includes('redirectTo: callback')) assert.match(s, /const callback = signupLandingCallback\(/)
  for(const match of s.matchAll(/(?:emailRedirectTo|redirectTo): (`\$\{(?:window\.location\.)?origin\}\/auth\/callback)/g)) assert.fail(f+' callback sem sessão: '+match[0])
  assert.match(s,/signupLandingCallback\(/)
  if(s.includes('/api/auth/activation-completed'))assert.match(s,/const landingPin = pinSignupLanding\(\)/)
}
for(const [name] of mutations){
  if(mutant) break
  const result=spawnSync(process.execPath,[fileURLToPath(import.meta.url),name],{encoding:'utf8'})
  assert.equal(result.status,1)
  assert.match(result.stderr,/AssertionError/)
  assert.doesNotMatch(result.stderr,/assert\(source.includes|Cannot find module/)
  console.log('Mutante detectado:',name)
}
console.log('OK: OAuth e senha nas duas ordens, titular e sessão, fonte ausente, eventos futuros/empatados, login, perda de armazenamento e leitura. Nenhum serviço externo.')
