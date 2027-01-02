// Offline. Condições da RPC em SQLite, fila de transações simulada. Não instala nem aplica a migração.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import ts from 'typescript'
import os from 'node:os'

if (process.platform === 'win32') os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL)
const require = createRequire(import.meta.url)
const read = f => readFileSync(f, 'utf8').replace(/\r/g,'')
function compile(source) {
  const t = ts.transpileModule(source, { fileName:'sample.tsx', reportDiagnostics:true, compilerOptions:{
    module:ts.ModuleKind.CommonJS, jsx:ts.JsxEmit.React, target:ts.ScriptTarget.ES2022 } })
  assert.deepEqual(t.diagnostics.map(d => d.messageText),[])
  return t.outputText
}
function load(file, mocks = {}, source = read(file)) {
  const o = {}
  new Function('exports','require',compile(source))(o, n => mocks[n] ?? {})
  return o
}
const flag = load('lib/segundoNaVolta0201.ts')
assert.equal(flag.SEGUNDO_NA_VOLTA_0201,'internal')
assert.equal(flag.segundoAberto(),true)
const server = 'lib/segundoNaVolta0201Server.ts'
const mocks = {
  './voltaStripe0201':{voltouSemPagar:async()=>true},
  './segundoNaVolta0201':{ SEGUNDO_NA_VOLTA_0201:'public' },
  '@/lib/freeFilmPolicy':load('lib/freeFilmPolicy.ts'),
  '@/lib/admin/painel/paisQueCompra':load('lib/admin/painel/paisQueCompra.ts'),
  '@/lib/internalAccounts':load('lib/internalAccounts.ts'),
  '@/lib/kling4GratisTrava':load('lib/kling4GratisTrava.ts'),
  '@/lib/kling4TrialPolicy':load('lib/kling4TrialPolicy.ts'),
  '@/lib/kling4GratisTravaServer':{ kling4GratisPassaNaTrava:async db=>!db.shared },
  '@/lib/limiteCampanha3012':{ cabemPerdas3112:async db=>!db.over },
  '@/lib/cinematic/chaveDoMotor2511':{ motorDoFilmeGratis2511:async()=>null },
}
const source = read('supabase/migrations/20270102043000_segundo_na_volta.sql')
const user = {id:'A',email:'viewer@example.org'}
const headers = code => new Headers({'x-vercel-ip-country':code})
const ok = {rpc:async()=>({data:true})}
async function policy(s) {
  const {segundoNaVolta:allow} = load(server,mocks,s)
  assert.equal(await allow(ok,user,headers('US')),true)
  const house = {...user,email:mocks['@/lib/internalAccounts'].INTERNAL_EXACT_EMAILS[0]}
  const withFlag = mode=>load(server,{...mocks,'./segundoNaVolta0201':{SEGUNDO_NA_VOLTA_0201:mode}},s).segundoNaVolta
  const internal=withFlag('internal')
  assert.equal(await internal(ok,user,headers('US')),false)
  assert.equal(await withFlag('off')(ok,house,headers('US')),false)
  for (const job of [null,'second']) {
    let args
    assert.equal(await internal({shared:true,rpc:async(_,p)=>{args=p;return {data:true}}},house,headers('BR'),job),true)
    assert.equal(args.p_internal,true)
    assert.equal(args.p_country,null)
    assert.equal(args.p_job,job)
  }
  assert.equal(await internal({...ok,over:true},house,headers('US')),false)
  for (const c of ['','BR','MX','TR']) assert.equal(await allow(ok,user,headers(c)),false)
  assert.equal(await allow(ok,{...user,email:mocks['@/lib/internalAccounts'].INTERNAL_EXACT_EMAILS[0]},headers('US')),false)
  for (const db of [{...ok,shared:true},{...ok,over:true},{rpc:async()=>({error:true,data:true})}])
    assert.equal(await allow(db,user,headers('US')),false)
}
await policy(read(server))
let mutations=0
async function kill(test,s,from,to) {
  assert.ok(s.includes(from),from)
  await assert.rejects(test(s.replace(from,to)),assert.AssertionError,from)
  mutations++
}
await kill(policy,read(server),"=== 'internal' && contaDaCasaExata(conta.email)","=== 'internal'")
await kill(policy,read(server),"=== 'internal' && contaDaCasaExata(conta.email)","!== 'off' && contaDaCasaExata(conta.email)")
await kill(policy,read(server),'!paisQueCompra(pais)','false')
await kill(policy,read(server),'!await kling4GratisPassaNaTrava','false && !await kling4GratisPassaNaTrava')
await kill(policy,read(server),'!await cabemPerdas3112','false && !await cabemPerdas3112')

const proofFile = 'lib/voltaStripe0201.ts'
const proofSource = read(proofFile)
async function checkReturn(src, policySource = read(server)) {
  const created = Date.now() - 3600000
  const event = (name,path,dt) => ({name,path,user_id:user.id,session_id:'browser1',created_at:new Date(created+dt).toISOString()})
  const id='cs_test_checkout', origin='https://kineo.test', from=origin+'/generate', click=crypto.randomUUID()
  const first = {...event('checkout_started','/api/stripe/checkout',0),metadata:{stripe_session_id:id}}
  let reads=0, reservations=0, events=[], session
  const db = {
    from(table) {
      let rows = [...events]
      return {
        select(){return this},
        eq(k,v){rows=rows.filter(x=>x[k]===v);return this},
        gt(k,v){rows=rows.filter(x=>x[k]>v);return this},
        order(k,{ascending}){rows.sort((a,b)=>a[k].localeCompare(b[k])*(ascending?1:-1));return this},
        limit(n){rows=rows.slice(0,n);return this},
        maybeSingle(){return {data:rows[0]}},
        insert(row){
          if(events.some(x=>x.id===row.id)) return {error:{code:'23505'}}
          events.push({...row,created_at:new Date().toISOString()})
          return {error:null}
        },
      }
    },
    rpc:async(name,params)=>{if(params.p_job) reservations++;return {data:true}},
  }
  const stripe = {checkout:{sessions:{retrieve:async(sid,params,config)=>{
    reads++
    assert.equal(sid,id)
    assert.equal(config.maxNetworkRetries,0)
    assert.equal(config.timeout,1800)
    if(session.offline) throw Error('stripe offline')
    if(session.stalled) return new Promise(()=>{})
    return session
  }}}}
  const proof = load(proofFile,{'@/lib/stripe':{stripe},'node:crypto':require('node:crypto')},
    "const process = {env:{SUPABASE_SERVICE_ROLE_KEY:'local-fixture'}}\n"+src)
  const cancel=proof.cancelamento0201(origin+'/checkout/cancelled?tier=basic',user.id,'unique-key')
  const token=new URL(cancel).searchParams.get('volta0201')
  assert.ok(token)
  assert.equal(proof.cancelamento0201(origin+'/checkout/cancelled?tier=basic',user.id,'unique-key'),cancel)
  const signed=proof.assinaturas0201(user.id,'browser1',id,cancel,from,click)
  Object.assign(first.metadata,signed)
  const helper = load(server,{...mocks,'./voltaStripe0201':proof},policySource)
  const {GET,POST} = load('app/api/second-free/route.ts',{
    'next/server':{NextResponse:{json:(body,init)=>({status:init.status??200,body})}},
    '@/lib/supabase/server':{createClient:()=>({auth:{getUser:async()=>({data:{user}})}})},
    '@/lib/safety/accountSuspension':{accountSuspended:()=>false},
    '@/lib/filmComplete/server':{filmCompleteAdmin:()=>db},
    '@/lib/segundoNaVolta0201':{...flag,SEGUNDO_NA_VOLTA_0201:'public'},'@/lib/segundoNaVolta0201Server':helper,
    '@/lib/voltaStripe0201':proof,
  })
  const request=(referer=cancel,key=token,sid=id,tab='browser1')=>POST({
    headers:new Headers({origin,referer,'x-kineo-volta':key}),nextUrl:new URL(origin),
    cookies:{get:k=>({value:k==='kineo_checkout_session'?sid:tab})},
  }).then(r=>r.status)
  async function attempt(rows,changes,eligible,count) {
    events=[first,...rows]
    session={id,metadata:{supabase_user_id:user.id},created:Math.floor(created/1000),
      status:'open',payment_status:'unpaid',...changes}
    reads=reservations=0
    assert.deepEqual((await GET({headers:headers('US')})).body,eligible?{actor:user.id}:{})
    assert.equal(reads,count)
    const post=headers('US')
    assert.equal(await helper.segundoNaVolta(db,user,post),eligible)
    assert.equal(await helper.segundoNaVolta(db,user,post,'second0201-job'),eligible)
    assert.equal(reads,count*3,'reservation must read Stripe again')
    assert.equal(reservations,Number(eligible))
  }
  await attempt([],{},false,0)
  await attempt([event('visit_tab_hidden','/generate',1000),event('visit_page_seen','/generate',30000)],{},false,0)
  await attempt([event('checkout_cancelled','/checkout/cancelled',30000)],{},false,0)
  assert.equal(await request(cancel,token,'cs_somebody_else'),403)
  assert.equal(await request(cancel,token,id,'other-tab'),403)
  assert.equal(await request(from,crypto.randomUUID()),403)
  assert.equal(await request(origin+'/pricing',click),403)
  assert.equal(await request(cancel.replace(token,'f'.repeat(64)),'f'.repeat(64)),403)
  for (const [owner,sid] of [['B',id],[user.id,'cs_other']]) {
    Object.assign(first.metadata,proof.assinaturas0201(owner,'browser1',sid,cancel,from,click))
    assert.equal(await request(),403)
  }
  Object.assign(first.metadata,signed)
  assert.deepEqual((await Promise.all([request(),request()])).sort(),[200,403])
  assert.equal(await request(from,click),403,'back cannot reuse a cancelled session')
  const receipt=events.at(-1)
  assert.equal(receipt.metadata.via,'cancel')
  await attempt([{...receipt,created_at:first.created_at}],{},false,0)
  await attempt([{...receipt,user_id:'B'}],{},false,0)
  await attempt([receipt],{payment_status:'paid'},false,1)
  await attempt([receipt],{status:'complete'},false,1)
  await attempt([receipt],{created:Math.floor(Date.now()/1000)-10},false,1)
  await attempt([receipt],{metadata:{supabase_user_id:'other'}},false,1)
  await attempt([receipt],{offline:true},false,1)
  await attempt([receipt],{},true,1)
  for(const change of [{payment_status:'paid'},{offline:true}]){
    session.payment_status='unpaid'
    const sameRequest=headers('US')
    assert.equal(await helper.segundoNaVolta(db,user,sameRequest),true)
    Object.assign(session,change)
    assert.equal(await helper.segundoNaVolta(db,user,sameRequest,'second0201-job'),false)
    assert.equal(reservations,1,'no extra reservation after payment or outage')
  }
  events=[first]
  assert.equal(await request(from,click),200)
  await attempt([events.at(-1)],{status:'expired'},true,1)
  if(src===proofSource && policySource===read(server)) {
    session.stalled=true
    const start=Date.now()
    assert.equal(await helper.segundoNaVolta(db,user,headers('US'),'second0201-job'),false)
    assert.ok(Date.now()-start<3500)
    assert.equal(reservations,1)
  }
}
await checkReturn(proofSource)
for(const [from,to] of [
  ['if (error || !data) return false','if (error) return false'],
  ["'cancelamento', user, aba, id, destino.pathname, token","'cancelamento', user, aba, id, destino.pathname, 'wrong'"],
  ["req.cookies.get('kineo_checkout_session')?.value !== sessao.id","false"],
  ["req.cookies.get('kineo_event_session_id')?.value !== sessao.inicio.session_id","false"],
  ['!timingSafeEqual(Buffer.from(assinatura), Buffer.from(esperada))','false'],
  ['return error ? null : Math.max','return false ? null : Math.max'],
  [".gt('created_at', inicio.created_at)",''],
  ["session.payment_status === 'unpaid'",'true'],
  ["session.status === 'open'","session.status !== 'expired'"],
  ["session.status === 'expired'",'false'],
  ['session.created * 1000 <= Date.now() - 20_000','true'],
  ["session.metadata?.supabase_user_id === user",'true'],
]) await kill(checkReturn,proofSource,from,to)
await kill(s=>checkReturn(proofSource,s),read(server),'!await comprovada()', 'false')
await kill(s=>checkReturn(proofSource,s),read(server),'job !== null || await comprovada()', 'true')
assert.match(read('app/api/events/route.ts'),/SERVER_ONLY_EVENTS = new Set\(\[[^\]]*'second_free_returned_0201'/)
console.log('OK retorno firmado uma vez, troca de aba, recusa de reuso e nova consulta na reserva')

const qualityUi = 'lib/cinematic/qualityFailureUi.ts'
const panelFile = 'components/VideoQualityFailurePanel.tsx'
async function panelTest(src) {
  const ui=load(qualityUi)
  const languages=load('lib/ui/interfaceLanguage.ts')
  const React=require('react'), {renderToStaticMarkup}=require('react-dom/server')
  const input={generationId:'second0201-film',qualityCheckFailed:true,claimReleased:true,noDebit:true,
    outcome:'second_free_restored',refunded:false,refundConfirmed:false}
  const failure=ui.parseVideoQualityFailure(input)
  assert.ok(failure.secondFreeRestored)
  for(const changed of [{noDebit:false},{refunded:true},{claimReleased:false},{generationId:'ordinary-film'}])
    assert.equal(ui.parseVideoQualityFailure({...input,...changed}).secondFreeRestored,undefined)
  const translations=new Set()
  for(const language of [...languages.INTERFACE_LANGUAGE_OPTIONS.map(x=>x.code),'he']){
    const Panel=load(panelFile,{react:React,'@/lib/cinematic/qualityFailureUi':ui,
      '@/lib/ui/interfaceLanguage':languages,'@/components/InterfaceLanguage':{useInterfaceLanguage:()=>language}},
      "import * as React from 'react'\n"+src).default
    const html=renderToStaticMarkup(React.createElement(Panel,{failure}))
    const [title,detail]=ui.secondFreeCopy[language]
    assert.ok(html.includes(title)&&html.includes(detail),language)
    assert.doesNotMatch(html,/credits were returned|credits were refunded/i)
    translations.add(detail)
  }
  assert.equal(translations.size,17)
}
await panelTest(read(panelFile))
await kill(panelTest,read(panelFile),'extra ? extra[1]','extra ? copy.refunded')
console.log('OK recusa sem estorno em 17 idiomas')

async function rules(sql) {
  const d = new DatabaseSync(':memory:')
  const run = q=>d.exec(q)
  const readOne = q=>Object.values(d.prepare(q).get() ?? {})[0]
  // Extrai as expressões reais. Troca apenas o esquema e a sintaxe dos parâmetros de PL/pgSQL.
  const part = (a,b)=>sql.split(a)[1].split(b)[0].replaceAll('public.','')
    .replaceAll('p_user',"'A'").replaceAll('p_email',"'viewer@example.org'")
    .replaceAll('pessoa',"'person'").replaceAll('aparelho',"'device'").replaceAll('=dia',"='day'")
    .replaceAll('primeira',"'2027-01-01'").replaceAll('now()',"'now'")
    .replaceAll('new.user_id',"'A'").replaceAll('new.session_id',"'second'")
    .replaceAll('=any(p_countries)'," in ('US')")
  try {
    run("create table profiles(id,email,plan,has_paid,is_pro,stripe_subscription_id,trial_status);" +
      "insert into profiles values('A','viewer@example.org','free',0,0,null,'active');" +
      "create table events(user_id,name,path,metadata,created_at);" +
      "create table courtesy_grants(user_id); create table trial_signup_fingerprints(fingerprint_hash,outcome,user_id);" +
      "create table second_free_0201(user_id,job_id,person,device,day_br,released_at,delivered_at,day_released_at);" +
      "create table videos(user_id,status,created_at,render_id,quality_mode,video_url,published_via);" +
      "create table kling4_trial_films(user_id,job_id,recorded_at,country);" +
      "insert into videos values('A','completed','2027-01-01','r','cinematic_ai','url',null);" +
      "insert into kling4_trial_films values('A','first','date','US');" +
      "insert into events values('A','compose_submission_claim','/api/compose','{\"status\":\"done\",\"render_id\":\"r\",\"generation_id\":\"first\"}','2027-01-01');" +
      "insert into events values('A','checkout_started','/api/stripe/checkout','{\"stripe_session_id\":\"checkout\"}','2027-01-02');")
    const profile = 'not exists (select 1 from profiles '+part('if not exists (select 1 from public.profiles ','then return false;')
    const device = "nullif('device',"+part("if nullif(aparelho,",'then return false;')
    const first = 'select v.created_at from videos v '+part('select v.created_at into primeira from public.videos v',';')
    const checkout = "'2027-01-01' is null "+part('if primeira is null ','then return false;')
    const count = '(select count(*) from videos '+part('if (select count(*) from public.videos ','then return false;')
    const quota = 'exists (select 1 from second_free_0201 '+part('if exists (select 1 from public.second_free_0201 where released_at is null','then return false;').replace(/^/, 'where released_at is null')
    const allowed = ()=>!!readOne(first) && !readOne('select ('+[profile,device,checkout,count,quota].join(') or (')+')')
    assert.ok(allowed())
    for (const q of ["update profiles set has_paid=1","update profiles set stripe_subscription_id='sub'",
      "update profiles set trial_status='blocked'","update profiles set plan='creator'","insert into courtesy_grants values('A')",
      "insert into trial_signup_fingerprints values('device','activated','B')","delete from events where name='checkout_started'",
      "delete from kling4_trial_films","update kling4_trial_films set country='BR'","insert into videos select * from videos",
      "insert into second_free_0201 values ('A','second','person','device','yesterday',null,'done',null)",
      "insert into second_free_0201 values ('B','second','person','other','yesterday',null,null,null)",
      "insert into second_free_0201 values ('B','second','other','device','yesterday',null,null,null)"]) {
      run('savepoint before'); run(q); assert.equal(allowed(),false,q); run('rollback to before; release before')
    }
    const send = "insert into second_free_0201 values ('A','second','person','device','day',null,null,null)"
    for(let i=0;i<3;i++) {
      assert.ok(allowed())
      run("insert into second_free_0201 values ('u"+i+"','j','p"+i+"','d"+i+"','day',null,null,null)")
    }
    assert.equal(allowed(),false)
    run("update second_free_0201 set released_at='now' where user_id='u0'")
    assert.equal(allowed(),false,'devolver a vez da pessoa após envio não reabre o dia')
    run("update second_free_0201 set day_released_at='now' where user_id='u0'")
    assert.equal(allowed(),true,'sem envio a vaga do dia também volta')
    run('delete from second_free_0201')
    const undo = ()=>run('update second_free_0201 set released_at='+part('update public.second_free_0201 set released_at=now()', ';').replace(/^/, "'now'"))
    let queue=Promise.resolve()
    const rpc = async (_,args)=>{
      const reserve = async()=>{
        const data = allowed()
        await Promise.resolve()
        if(data && args.p_job) run(send)
        return {data}
      }
      if (!args.p_job || !sql.includes('perform public.second_free_expire_0201();') || !sql.includes("pg_advisory_xact_lock(hashtextextended('second-free-0201',0))")) return reserve()
      return queue=queue.then(reserve)
    }
    const submit = (job)=>load(server,mocks).segundoNaVolta({rpc},user,headers('US'),job)
    assert.equal(await submit(null),true)
    run('update profiles set has_paid=1')
    assert.equal(await submit('second'),false)
    run('update profiles set has_paid=0')
    assert.deepEqual(await Promise.all([submit('second'),submit('other')]),[true,false])
    assert.equal(await submit('again'),false)
    undo()
    assert.equal(await submit('new'),true)
    run("update second_free_0201 set delivered_at='done' where released_at is null")
    undo()
    assert.equal(allowed(),false)
    for(const guard of ["at time zone 'America/Sao_Paulo'","where id=p_user for update","reserve_kling4_trial(p_job,p_user,p_country,false,2355)",
      "coalesce(saldo,0)+2355 > 60000","new.metadata->>'status'='released'", "is distinct from 'conteudo'",
      "and e.created_at>s.delivered_at", "second_free_started", "second_free_delivered"]) assert.ok(sql.includes(guard),guard)
    assert.ok(sql.indexOf('pg_advisory_xact_lock') < sql.indexOf("plan='free'"))
    assert.doesNotMatch(sql,/video_credits|insert into public.credit_debits/)
  } finally { d.close() }
}
await rules(source)
for(const [from,to] of [["and has_paid is false",""],
  ["day_br=dia and day_released_at is null) >= 3","day_br=dia and day_released_at is null) >= 4"],
  ["day_br=dia and day_released_at is null","day_br=dia and released_at is null"],
  ["user_id=p_user or person=pessoa or device=aparelho","false"],["fingerprint_hash=aparelho","false"],
  ["pg_advisory_xact_lock","no_lock"],["and job_id=new.session_id and released_at is null","and false and released_at is null"],
  ["and released_at is null and delivered_at is null;","and released_at is null;"]]) await kill(rules,source,from,to)
const gen = read('app/api/generate-video-cinematic/route.ts')
const compose = read('app/api/compose/route.ts')
assert.match(gen,/if \(segundo0201\) \{[^}]*duration !== 15[^}]*\}[^}]*\}\s*cost = 0|costQuality !== 'cinematic_ai'[\s\S]{0,154}cost = 0/)
assert.ok(gen.indexOf('segundoNaVolta(cinematicAdmin,user,req.headers,generationId)') > gen.indexOf('const acquired = await'))
assert.match(gen,/if \(segundo0201\) \{\s*const ok = creditCost === 0 && await .*reservado0201/)
assert.match(compose,/watermarkApplied =\s*secondFreeVerified \|\|/)
assert.match(compose,/response\?\.duration !== 15 \|\|\s*!await .*reservado0201/)
for (const file of ['app/api/cinematic-clip-status/route.ts','app/api/compose/status/[renderId]/route.ts',
  'app/api/cron/finish-stranded-renders/route.ts','lib/free15GateServer.ts','lib/cinematic/sceneFailureFinalizer.ts','lib/cinematic/qualityRejection.ts']) {
  assert.match(read(file),/second-free-0201|isSecondFreeClaim/)
  assert.match(read(file),/releaseCinematicClaim\(/)
}
console.log('OK RPC simulada e cobrança, mutantes mortos:',mutations)

// Percorre o ciclo assinado real. Só a persistência é simulada.
const claims = load('lib/cinematic/claim.ts',{'node:crypto':require('node:crypto')})
let row
const table = {
  select(){return this},eq(){return this},
  insert(data){row=data;return this},update(data){Object.assign(row,data);return this},
  maybeSingle(){return {data:row}},
}
const birth = {db:{from:name=>{assert.equal(name,'events');return table}},secret:'local-test',
  userId:'A',generationId:'second0201-'+crypto.randomUUID(),fingerprint:'a'.repeat(64),
  engine:'second-free-0201',quality:'cinematic_ai',creditCost:0,secondFree:true}
for(const invalid of [{engine:'seedance'},{quality:'cinematic_hollywood'},{secondFree:false},{generationId:'another-film'}])
  assert.equal((await claims.acquireCinematicClaim({...birth,...invalid})).kind,'error')
// A rota pode falhar depois do POST mas antes do recibo do motor.
async function falhaPendente(route, posts) {
  const args = {...birth,generationId:'second0201-'+crypto.randomUUID()}
  assert.equal((await claims.acquireCinematicClaim(args)).kind,'acquired')
  const deps = {
    activeBirthClaim:{...args,debitConfirmed:true,billingReference:'cinematic-'+row.id},
    cost:0, segundo0201:true, ctxDespacho:()=>({totalPosts:posts}),
    confirmCinematicRefund:async()=>true, releaseCinematicClaim:claims.releaseCinematicClaim,
  }
  const block=route.slice(route.indexOf('    const releaseBirthClaim = async'),route.indexOf('    releaseActiveBirthClaim = releaseBirthClaim'))
  const close=Function(...Object.keys(deps),compile(block+'\nreturn releaseBirthClaim'))(...Object.values(deps))
  assert.equal(await close('provider_submit_failed'),true)
  const signed=await claims.loadVerifiedCinematicClaim(args)
  assert.equal(signed.claim?.status,'released')
  assert.equal(signed.claim.response?.second_free_posted,posts>0?true:undefined)
  return signed.claim.response
}
await falhaPendente(gen,0)
const enviadaPendente=await falhaPendente(gen,1)
await kill(s=>falhaPendente(s,1),gen,'segundo0201 && ctxDespacho().totalPosts > 0','segundo0201 && false')
const acquired=await claims.acquireCinematicClaim(birth)
assert.equal(acquired.kind,'acquired')
const response = {generationId:birth.generationId,quality:birth.quality,duration:15,fal_request_ids:['fake'],fal_models:['fake/model']}
const finish = duration=>claims.completeCinematicClaim({...birth,response:{...response,duration},falRequestIds:response.fal_request_ids,falModels:response.fal_models})
assert.equal((await finish(30)).ok,false)
assert.equal((await finish(15)).ok,true)
const reference='cinematic-'+acquired.claim.id
assert.ok((await claims.settleCinematicClaim({...birth,reason:'provider_submitted_and_debited',renderId:reference})).ok)

// Recusa imediata e tentativas esgotadas exercitam o release assinado real, sem débito.
const rejectionFile = 'lib/cinematic/refundOnRejection.ts'
const cron = read('app/api/cron/finish-stranded-renders/route.ts')
const status = read('app/api/compose/status/[renderId]/route.ts')
const settledRow = structuredClone(row)
async function rejection(code) {
  let credits = 0, changes = 0, receipt = null
  const db = {from(name){
    assert.equal(name,'events')
    return {...table,
      update(data){changes++;return table.update(data)},
      select(fields){return fields==='metadata' ? {...table,maybeSingle:()=>({data:receipt})} : table},
    }
  }}
  const handler=load(rejectionFile,{
    '@/lib/cinematic/claim':claims,'@/lib/credits/refund':{refundRenderCredits:async()=>{credits++;return 0}}
  },code)
  const args = {...birth, db}
  row=structuredClone(settledRow)
  const {claim}=await claims.loadVerifiedCinematicClaim(args)
  const refuse=()=>handler.refundCinematicBirthOnProviderRejection({...args,claim,context:'compose',composeQuality:claim.quality})
  assert.equal(await refuse(),0)
  assert.equal(row.metadata.status,'released')
  await refuse()
  assert.equal(changes,1)
  assert.equal(credits,0)
  row=structuredClone(settledRow)
  receipt={metadata:{status:'done',render_id:'ready'}}
  assert.equal(await handler.encerrarMontagem0201(args),false)
  assert.equal(row.metadata.status,'settled')
  receipt=null
  assert.equal(await handler.encerrarMontagem0201(args),true)
  assert.equal(await handler.encerrarMontagem0201(args),false)
  assert.equal(changes,2)
  assert.equal(credits,0)
  await handler.refundCinematicBirthOnProviderRejection({...args,claim:{...claim,engine:'seedance',creditCost:10}})
  assert.equal(credits,1)
  assert.equal(changes,2)
}
await rejection(read(rejectionFile))
await kill(rejection,read(rejectionFile),'!secondFree && amount <= 0','amount <= 0')
await kill(rejection,read(rejectionFile),"error || data?.metadata?.render_id || data?.metadata?.status === 'done'",'error')
async function cronGuards(s) {
  assert.match(s,/if \(attemptCount >= attemptCap && md.engine === 'second-free-0201' && !renderId\) \{[^]*?await encerrarMontagem0201\([^]*?continue\s*}\s*if \(alvo && attemptCount >= attemptCap\)/)
  assert.match(s,/admin\.rpc\('second_free_expire_0201'\)/)
}
await cronGuards(cron)
await kill(cronGuards,cron,'await encerrarMontagem0201','void encerrarMontagem0201')
await kill(cronGuards,cron,'second_free_expire_0201','unused')

// Transpõe as condições das duas transações para um banco local, sem aplicar DDL no projeto.
// Uma reserva nova nunca pode reabilitar o render da anterior.
async function exclusive(sql) {
  const block = name=>sql.split('create function public.second_free_'+name+'_0201(')[1].split('$$;')[0]
  const delivery = block('delivery'), release = block('release'), expire = block('expire')
  const lock = "perform pg_advisory_xact_lock(hashtextextended('second-free-0201',0));"
  for (const fn of [delivery,release,expire]) assert.ok(fn.includes(lock))
  assert.ok(delivery.indexOf(lock)<delivery.indexOf('select * into slot'))
  assert.match(delivery,/where user_id=new.user_id and job_id=job for update/)
  assert.match(delivery,/if not found or slot\.released_at is not null or slot\.forfeited then\s*raise exception 'second_free_closed'/)
  assert.match(delivery,/if slot\.started_at <= clock_timestamp\(\) - interval '21 hours' then raise exception 'second_free_expired'/)
  assert.match(delivery,/if slot\.video_id is distinct from new\.id::text then raise exception 'second_free_duplicate'/)
  assert.match(release,/job_id=new.session_id and delivered_at is not null\) then\s*raise exception 'second_free_already_delivered'/)
  assert.match(block('state'),/started_at <= clock_timestamp\(\) - interval '21 hours' then 'closed'/)
  assert.match(sql,/create trigger second_free_delivery after insert or update .* on public.videos/)
  assert.match(sql,/create trigger second_free_release after update of metadata on public.events/)
  assert.match(block('reserve'),/if p_internal then\s*aparelho := 'internal:' \|\| p_user::text;\s*else\s*if not exists \(select 1 from public.profiles/)
  assert.match(block('reserve'),/stripe_session_id[^;]*; end if;\s*end if;\s*if exists \(select 1 from public.second_free_0201/)
  const d=new DatabaseSync(':memory:')
  try {
    const adapt=q=>q.replaceAll('public.second_free_0201','slots').replaceAll('clock_timestamp()','stamp()')
      .replaceAll('now()','stamp()').replaceAll("interval '21 hours'",'75600')
      .replaceAll('new.user_id',"'A'").replaceAll('new.session_id',"'first'").replaceAll('new.id::text',"'v1'")
      .replaceAll('job_id=job',"job_id='first'")
    let time = 0
    d.function('stamp',()=>time)
    const update=q=>d.prepare(adapt(q.match(/update public\.second_free_0201 set [^;]+/)[0])).run().changes
    d.exec('create table slots(user_id,job_id,started_at,delivered_at,released_at,video_id,forfeited);create table videos(id)')
    const start=()=>d.exec("delete from slots; delete from videos;insert into slots values('A','first',0,null,null,null,0)")
    const save=()=>{
      d.exec("begin; insert into videos values('v1')")
      const check=adapt(delivery.match(/if not found or (slot\.released_at .*?) then/)[1].replaceAll('slot.','')+' or '+delivery.match(/if slot\.(started_at .*?) then/)[1])
      if(d.prepare("select "+check+" as denied from slots where job_id='first'").get().denied){
        d.exec('rollback')
        return false
      }
      assert.equal(update(delivery),1)
      d.exec('commit')
      return true
    }
    start()
    assert.equal(update(release),1)
    assert.equal(update(release),0)
    d.exec("insert into slots values('A','other',1,null,null,null,0)")
    assert.equal(save(),false)
    assert.equal(d.prepare('select count(*) n from videos').get().n,0)
    start()
    assert.equal(save(),true)
    assert.equal(update(release),0)
    time=75600
    assert.equal(update(expire),0)
    start()
    time=75599
    assert.equal(update(expire),0)
    time++
    assert.equal(save(),false)
    assert.equal(update(expire),1)
    assert.equal(update(expire),0)
  } finally {d.close()}
}
await exclusive(source)
for (const [from,to] of [
  ['slot.released_at is not null','false'],['second_free_already_delivered','lost'],
  ['slot.started_at <=','slot.started_at <'],['and started_at <=','and started_at <'],
  ['and job_id=job for update','for update'],['if p_internal then','if true then']
]) await kill(exclusive,source,from,to)

// Mesmo caminho do portão visual no status. O estorno da segunda tentativa
// altera o pedido assinado e nunca chama a função de saldo.
async function visualGate(code) {
  row=structuredClone(settledRow)
  let writes=0, debit=0
  const db={from(name){
    assert.equal(name,'events')
    return {...table, update(patch){ writes++; return table.update(patch) },upsert(){return {error:null}}}
  }}
  const {claim}=await claims.loadVerifiedCinematicClaim({...birth,db})
  const {refundFailedFree15Gate}=load('lib/free15GateServer.ts',{
    '@/lib/cinematic/claim':claims,
    '@/lib/freeRedo/core':{uuidFrom:x=>x},
    '@/lib/credits/refund':{refundRenderCredits(){debit++}},
  },code)
  const args={...birth,db,claim,renderId:'visual',reason:'identity_unresolved'}
  assert.equal(await refundFailedFree15Gate(args),0)
  assert.equal(await refundFailedFree15Gate(args),0)
  assert.equal(row.metadata.status,'released')
  assert.equal(writes,1)
  assert.equal(debit,0)
}
await visualGate(read('lib/free15GateServer.ts'))
await kill(visualGate,read('lib/free15GateServer.ts'),'const closed = await releaseCinematicClaim(', 'const closed = ({ ok:true }) // ')
async function paidHouse(s) {
  const who=s.match(/ensaioSegundo0201 = (SEGUNDO_NA_VOLTA_0201 .*)\n/)[1]
  const denied=s.match(/if \((.*isPaidUser.*episodioPago2612.*costQuality.*)\)\n/)[1]
  const refused=new Function('SEGUNDO_NA_VOLTA_0201','user','contaDaCasaExata2511',
    'const isPaidUser=true, episodioPago2612=null, duration=15, requestedDuration=15, costQuality="cinematic_ai";const ensaioSegundo0201='+who+';return Boolean('+denied+')')
  const {contaDaCasaExata,INTERNAL_EXACT_EMAILS}=mocks['@/lib/internalAccounts']
  const house={email:INTERNAL_EXACT_EMAILS[0]}
  assert.equal(refused('internal',house,contaDaCasaExata),false)
  assert.equal(refused('public',house,contaDaCasaExata),true)
  assert.equal(refused('internal',user,contaDaCasaExata),true)
}
await paidHouse(gen)
await kill(paidHouse,gen,'isPaidUser && !ensaioSegundo0201','isPaidUser')
async function gate(s) {
  assert.match(s,/const creditsRefunded = await refundFailedFree15Gate\([^\n]+\n\s*if \(secondJob\) return reconcileSecond\(secondJob\)/)
  assert.match(s,/!result.ok \|\| !result.id \|\| await estado0201\([^)]+\) !== 'delivered'\)\s*return reconcileSecond/)
  assert.match(s,/if \(secondJob && !persistedVideoId\) return reconcileSecond\(secondJob\)\s*\/\/ PUSH #23/)
}
await gate(status)
await kill(gate,status,'if (secondJob) return reconcileSecond(secondJob)','')
await kill(gate,status,"!== 'delivered'", "=== 'delivered'")
const {reconciliar0201}=load(server,mocks)
for(const state of ['closed','reserved','delivered',null]) {
  const result=await reconciliar0201({rpc:async()=>({data:state}),from:()=>({...table,maybeSingle:()=>({data:{id:'v',video_url:'saved'}})})},'A','first','render')
  assert.equal(result.phase,state==='closed'?'failed':state==='delivered'?'done':'processing')
  assert.equal(result.final_video_url,state==='delivered'?'saved':undefined)
}
console.log('OK recusa, esgotamento, exclusão entrega/devolução, 21 h e casa')

assert.equal((await claims.releaseCinematicClaim({...birth,reason:'client_timeout',reference})).ok,false)
assert.ok((await claims.releaseCinematicClaim({...birth,reason:'provider_failed_refunded',reference})).ok)
assert.equal(row.metadata.status,'released')
console.log('OK assinatura, duração, reserva e falha terminal')

// Na junção, as duas migrações rodam juntas no mesmo PostgreSQL descartável.
// A mesma pessoa tem um Take 2 de assinante e uma vaga interna de segundo filme.
async function coexistencia() {
  let caminho = process.env.KINEO_PGLITE_PATH
  if (!caminho) {
    try { caminho = require.resolve('@electric-sql/pglite') }
    catch { console.warn('PGlite ausente. Configure KINEO_PGLITE_PATH para testar as migrações juntas.'); return }
  }
  const { PGlite } = require(caminho)
  const db = new PGlite()
  const who='11111111-1111-4111-8111-111111111111', orig='22222222-2222-4222-8222-222222222222'
  const val=async(q,p=[])=>Object.values((await db.query(q,p)).rows[0])[0]
  try {
    const base = `
      create role anon; create role authenticated; create role service_role;
      create table profiles(id uuid,plan text,is_pro boolean,has_paid boolean);
      create table videos(id uuid primary key default gen_random_uuid(),user_id uuid,status text,video_url text,
        thumbnail_url text,render_id text unique,topic text,title text,platform text,duration int,quality_mode text,
        credits_used int,engine_used text,youtube_description text,script text,published_via text,created_at timestamptz default now());
      create table events(name text,user_id uuid,path text,metadata jsonb,session_id text);
      create table credit_debits(user_id uuid,render_id text,kind text,amount int,refunded_at timestamptz);`
    const k=read('supabase/migrations/20261117180000_kling4_trial_clip_longo.sql')
    await db.exec(base+`
    alter table events add column id uuid primary key default gen_random_uuid(),add column created_at timestamptz default now();
    alter table profiles add column email text, add column stripe_subscription_id text, add column trial_status text;
    create table courtesy_grants(user_id uuid);
    create table trial_signup_fingerprints(user_id uuid,fingerprint_hash text,outcome text,created_at timestamptz);
    insert into profiles values('${who}','starter',true,true,'someone@example.test',null,null);
    insert into videos(id,user_id,status,video_url,credits_used) values('${orig}','${who}','completed','orig',1);
    insert into credit_debits values('${who}','paid','video',1,null);
    `+read('supabase/migrations/20261029011109_kling4_trial_daily_budget.sql').split('create function public.reserve_kling4_trial')[0].split('begin;')[1]+
    'alter table kling4_trial_films add column released_at timestamptz;'+
    k.slice(k.indexOf('create function public.reserve_kling4_trial'),k.indexOf('revoke all on function public.reserve_kling4_trial'))+
    k.slice(k.indexOf('create or replace function public.record_kling4_trial_film'),k.indexOf('revoke all on function public.record_kling4_trial_film'))+
    read('supabase/migrations/20270102001800_take2_assinante_0201.sql')+
    read('supabase/migrations/20270102040000_take2_delivery.sql')+source)
    const job=i=>'second0201-'+String(i).repeat(36)
    const second=i=>val("select second_free_reserve_0201($1,'someone@example.test','someone',null,array['US'],$2,true)",[who,job(i)])
    const film=async(id,rid)=>db.query(`insert into events(user_id,name,path,metadata,session_id) values($1,'compose_submission_claim','/api/compose',jsonb_build_object('status','done','generation_id',$2::text,'render_id',$3::text),$2)`,[who,id,rid])
    const deliver=i=>db.query("insert into videos(user_id,render_id,video_url,status) values($1,$2,'second','completed')",[who,'s'+i])
    const release=i=>db.query(`update events set metadata=metadata || '{"status":"released"}' where name='cinematic_submission_claim' and session_id=$1`,[job(i)])
    const state=i=>val('select second_free_state_0201($1,$2)',[who,job(i)])
    // Três contas distintas, mesma trava da RPC de produção. Isola a simulação
    // da virada de Brasília dos cenários de entrega e Take 2 abaixo.
    await db.exec('begin')
    const pessoa=i=>'10000000-0000-4000-8000-'+String(i).padStart(12,'0')
    const vaga=(i,j)=>val("select second_free_reserve_0201($1::uuid,'local', $1::uuid::text,null,array['US'],$2,true)",[pessoa(i),j?job(j):null])
    const reservar=async(i,j)=>{
      await db.query(`insert into events(user_id,name,path,metadata,session_id)
        values($1,'cinematic_submission_claim','/api/generate-video-cinematic','{"engine":"second-free-0201","status":"pending","credit_cost":0}',$2)`,[pessoa(i),job(j)])
      return vaga(i,j)
    }
    const enviar=async(i,j)=>{
      assert.equal(await val("select record_kling4_trial_film($1,$2,'US','kling4',2355)->>'code'",[job(j),pessoa(i)]),'ok')
      await db.query(`update events set metadata=metadata || '{"status":"settled"}' where name='cinematic_submission_claim' and session_id=$1`,[job(j)])
    }
    const vagasHoje=()=>val(`select count(*)::int from second_free_0201 where day_released_at is null
      and day_br=(clock_timestamp() at time zone 'America/Sao_Paulo')::date`)
    const custo=()=>val('select sum(reserved_milliusd)::int from kling4_trial_days')
    for (const i of [1,2,3]) assert.equal(await reservar(i,i),true)
    assert.equal(await vaga(4),false)
    await release(3) // falhou na preparação
    assert.equal(await custo(),2*2355)
    assert.equal(await vagasHoje(),2)
    assert.equal(await reservar(3,4),true,'a mesma pessoa pode tentar de novo antes do envio')
    for(const [i,j] of [[1,1],[2,2],[3,4]]) await enviar(i,j)
    await release(1)
    assert.equal(await custo(),3*2355)
    assert.equal(await vagasHoje(),3)
    assert.equal(await val('select second_free_state_0201($1,$2)',[pessoa(1),job(1)]),'closed')
    assert.equal(await vaga(1),false,'a pessoa recuperou o direito mas o dia está cheio')
    assert.equal(await vaga(4),false,'a oferta também respeita o teto')
    assert.equal(await reservar(4,5),false,'o quarto envio é recusado')
    assert.equal(await custo(),3*2355)
    // Move apenas a coorte de ontem. A função continua calculando o dia pelo relógio do banco.
    await db.exec('update second_free_0201 set day_br=day_br-1')
    assert.equal(await vagasHoje(),0)
    assert.equal(await vaga(2),false,'quem não falhou segue sem uma segunda vaga pessoal')
    assert.equal(await reservar(1,6),true,'a falha devolveu o direito pessoal')
    assert.equal(await vaga(4,5),true)
    assert.equal(await reservar(5,7),true)
    // Um POST sem recibo e um custo gravado antes do acerto do pedido
    // também consomem o teto. A terceira vaga vence sem confirmação.
    await db.query("update events set metadata=metadata || jsonb_build_object('response',$1::jsonb) where session_id=$2",[enviadaPendente,job(6)])
    await release(6)
    assert.equal(await val("select record_kling4_trial_film($1,$2,'US','kling4',2355)->>'code'",[job(5),pessoa(4)]),'ok')
    await release(5)
    await enviar(5,7)
    await db.query("update second_free_0201 set started_at=now()-interval '21 hours' where job_id=$1",[job(7)])
    assert.equal(await val('select second_free_expire_0201()'),1)
    assert.equal(await vagasHoje(),3)
    assert.equal(await reservar(6,8),false,'novo dia também para em três')
    await db.exec('rollback')
    console.log('OK PGlite · falha antes libera as duas, depois libera só a pessoa, quarto recusado, novo dia com três vagas')
    for(const i of [1,2,3,4])await db.query(`insert into events(user_id,name,path,metadata,session_id) values($1,'cinematic_submission_claim','/api/generate-video-cinematic','{"engine":"second-free-0201","status":"pending","credit_cost":0}',$2)`,[who,job(i)])
    assert.equal(await second(1),true)
    assert.equal(await second(2),false)
    assert.equal(await val("select reserve_take2_0201($1,$2,'take2-original','paid',326,1200)",[who,orig]),'writing')
    await db.exec("update take2_runs set state='filming'")
    await film('take2-original','take2-r')
    assert.ok((await val("select deliver_take2_0201('take2-original',$1)",[{user_id:who,render_id:'take2-r',video_url:'ok'}])).id)
    assert.equal(await state(1),'reserved')
    await film(job(1),'s1')
    await release(1)
    assert.equal(await state(1),'closed')
    assert.equal(await second(2),true)
    await assert.rejects(deliver(1),/second_free_closed/)
    assert.equal(await state(2),'reserved')
    await db.exec("update second_free_0201 set started_at=now()-interval '21 hours' where released_at is null")
    await film(job(2),'s2')
    await assert.rejects(deliver(2),/second_free_expired/)
    assert.equal(await val('select second_free_expire_0201()'),1)
    assert.equal(await second(3),true)
    await film(job(3),'s3')
    await deliver(3)
    await assert.rejects(release(3),/second_free_already_delivered/)
    assert.equal(await state(3),'delivered')
    assert.equal(await second(4),false)
    assert.equal(await val("select count(*)::int from take2_runs where state='ready'"),1)
    assert.equal(await val("select count(*)::int from videos where render_id in ('s1','s2','s3')"),1)
    assert.equal(await val("select count(*)::int from events where name='second_free_delivered'"),1)
    console.log('OK local PGlite shared tables: independent Take 2 and Second Film, exclusive delivery/release, 21h expiry')
  } finally { await db.close() }
}
await coexistencia()

// Mesma página de cancelamento e CSS da aplicação, com dados de conta fictícios e sem rede.
const ui = 'components/checkout/SegundoNaVolta0201.tsx'
const files = {
  '@/components/checkout/VoltaDosPlanos':'components/checkout/VoltaDosPlanos.tsx',
  '@/components/checkout/SegundoNaVolta0201': ui,
  '@/components/KineoBolt':'components/KineoBolt.tsx',
  '@/components/homeZero/TamanhoDoFilme':'components/homeZero/TamanhoDoFilme.tsx',
  '@/lib/growth/voltaDosPlanos2512':'lib/growth/voltaDosPlanos2512.ts',
  '@/lib/contaDeFilmes':'lib/contaDeFilmes.ts',
  '@/lib/checkoutPricing':'lib/checkoutPricing.ts',
  '@/lib/credits/engineCost':'lib/credits/engineCost.ts',
}
const price = load(files['@/lib/checkoutPricing'], {
  '@/lib/credits/engineCost':load(files['@/lib/credits/engineCost']),
  '@/lib/autopilot/config':{AUTOPILOT_ALLOWED_ENGINES:[]},
})
const fixture = {tier:'basic',plano:'Creator',creditos:price.TIER_CREDITS.basic,anual:false,esperando:false,
  hoje:'$'+price.getTierPrice('basic','usd')/100,depois:null,oferta:'regular',dono:user.id,gratis:null,
  menor:null,ocupado:false,erro:null,planos:'/pricing'}
const css = ['components/pricing/planosEmCartas.css','components/checkout/voltaDosPlanos.css'].map(read).join('\n')
const base = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body,h1,h2{margin:0}body{font-family:Arial,sans-serif;background:#090a0d;color:white}'+css+'</style><body><div id="app"></div></body></html>'
const out = process.env.FOTOS_SEGUNDO
if (out) mkdirSync(out,{recursive:true})
let chromium
try { ({chromium}=require(process.env.PLAYWRIGHT_CORE || 'playwright-core')) }
catch(e) { if(process.env.PLAYWRIGHT_CORE || out) throw e }
if(!chromium) console.warn('Edge não executado, configure PLAYWRIGHT_CORE para a prova visual.')
else {
 const browser = await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking','--renderer-process-limit=1']})
 try {
  // Navegação real sem provedor. O formulário real leva a uma página de pagamento simulada.
  const nav=await browser.newPage()
  nav.on('pageerror', e=>console.error(e.message))
  nav.setDefaultTimeout(5500)
  const returns=[]
  let departure
  await nav.route('**/*',async route=>{
    const request=route.request(), u=new URL(request.url())
    if(u.pathname==='/api/second-free'){
      returns.push({token:request.headers()['x-kineo-volta'],ref:request.headers().referer})
      return route.fulfill({json:{waitMs:0}})
    }
    if(u.pathname==='/api/stripe/checkout'){
      if(request.method()==='HEAD') return route.fulfill({status:204})
      departure=u.searchParams.get('saida0201')
      return route.fulfill({contentType:'text/html',body:'<script>location.replace("https://stripe.test/pay")</script>'})
    }
    return route.fulfill({contentType:'text/html',body:'<button id="buy">Plan</button>'})
  })
  const client='lib/growth/voltaPagamento0201.ts'
  await nav.addInitScript(({js,submit})=>{
    if(location.hostname!=='kineo.test') return
    const mod={}, api={}
    new Function('exports','require',js)(mod,()=>({SEGUNDO_NA_VOLTA_0201:'public'}))
    new Function('exports','require',submit)(api,n=>n==='./voltaPagamento0201'?mod:{CHECKOUT_POST_IGUAL_1012:true})
    mod.observarVolta0201()
    document.addEventListener('click',()=>api.submitCheckout1012('/api/stripe/checkout?tier=basic'))
  },{js:compile(read(client)),submit:compile(read('lib/growth/checkoutSubmit1012.ts'))})
  await nav.goto('https://kineo.test/generate')
  await nav.evaluate(()=>{
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))
  })
  await nav.reload()
  await nav.goto('https://kineo.test/pricing')
  assert.equal(returns.length,0)
  await nav.goto('https://kineo.test/generate')
  await nav.click('#buy')
  await nav.waitForURL('https://stripe.test/pay')
  assert.ok(departure)
  await nav.goBack()
  await nav.waitForFunction(()=>!history.state?.saida0201)
  await nav.waitForTimeout(150)
  assert.deepEqual(returns,[{token:departure,ref:'https://kineo.test/generate'}])
  await nav.reload()
  assert.equal(returns.length,1)
  await nav.goto('https://kineo.test/checkout/cancelled?volta0201='+'a'.repeat(64))
  await nav.waitForFunction(()=>location.search==='')
  assert.equal(returns[1].token,'a'.repeat(64))
  await nav.reload()
  assert.equal(returns.length,2)
  await nav.close()
  console.log('OK Edge saída do plano, Voltar, cancelamento, reload e troca de aba')
  const p = await browser.newPage({colorScheme:'dark'})
  p.on('pageerror', e=>console.error(e.message,e.stack?.slice(0,300)))
  p.setDefaultTimeout(3500)
  await p.route('**/*',r=>r.request().isNavigationRequest() ? r.fulfill({contentType:'text/html',body:base}) : r.abort())
  const bundles = Object.entries(files).map(([id,f])=>[id,compile(read(f))])
  const offer = p.locator('[data-second-free]')
  const buy = p.locator('[data-kineo=volta-continuar]')
  async function mount({code,room=true,clear=true,open=true,surface='cancelled'}={}) {
    await p.goto('https://kineo.test/checkout/cancelled')
    for (const lib of ['react','react-dom']) await p.addScriptTag({path:join(dirname(require.resolve(lib+'/package.json')),'umd',lib+'.production.min.js')})
    await p.evaluate(({bundles,code,room,clear,open,surface,fixture})=>{
      if(clear) localStorage.clear()
      window.process={env:{NODE_ENV:'production'}}; window.sent=[]; window.events=[]; window.bought=false
      window.fetch=async (url,init)=>{
        window.sent.push([url,init.body && JSON.parse(init.body)])
        if(url==='/api/second-free')return Response.json(room?{actor:'A'}:{})
        return Response.json({reason:'second_unavailable'},{status:409})
      }
      const mods = {
        react: React,'next/link':{default:'a'},
        '@/components/InterfaceLanguage':{useInterfaceLanguage:()=> 'en'},
        '@/components/NaLingua':{useNaLingua:()=>x=>x},
        '@/lib/home/homeZeroTexto':{useTextoZero:()=>x=>x},
        '@/lib/credits/regraNaTela2701':{useRegraDaCompra:()=>undefined},
        '@/lib/segundoNaVolta0201':{segundoAberto:()=>open},
        '@/lib/autopilot/config':{AUTOPILOT_ALLOWED_ENGINES:[]},
        '@/lib/analytics':{trackEvent(){},trackClosedEvent:n=>window.events.push(n)},
      }
      for(const [id,src] of bundles.reverse()) {
        mods[id]={}
        new Function('exports','require',id.endsWith('SegundoNaVolta0201') && code || src)(mods[id],n=>mods[n] || {})
      }
      const view=surface==='cancelled'
        ? React.createElement(mods['@/components/checkout/VoltaDosPlanos'].default,{...fixture,continuar:()=>window.bought=true})
        : React.createElement(React.Fragment,null,...['checkout',surface].map(s=>React.createElement(mods['@/components/checkout/SegundoNaVolta0201'].default,{surface:s,key:s})))
      ReactDOM.createRoot(document.getElementById('app')).render(view)
    },{bundles,code,room,clear,open,surface,fixture})
    if(surface==='cancelled') await buy.waitFor()
    if(open) await p.waitForFunction(()=>window.sent.length>0)
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  }
  const snap = async (width,when)=>{
    if(!out)return
    await p.screenshot({path:join(out,when+'-'+width+'.png'),fullPage:true})
    return await p.evaluate(()=>document.getElementById('app').innerHTML)
  }
  const frames=[]
  for(const width of [390,1440,1920]){
    await p.setViewportSize({width,height:width===390?844:900})
    await mount({open:false})
    assert.equal(await p.evaluate(()=>window.sent.length),0)
    const before=await snap(width,'antes')
    await mount()
    assert.equal(await offer.count(),1)
    assert.ok((await offer.textContent()).includes('Not sure yet? Make one more film, free.'))
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
    await p.waitForFunction(()=>window.events.includes('second_free_shown'))
    const after=await snap(width,'depois')
    if(out) for(const [label,frame] of [['Antes',before],['Depois',after]]) frames.push('<h2>'+label+' '+width+'</h2><iframe width="'+width+'" height="920" srcdoc="'+base.replace('<div id="app"></div>',frame).replaceAll('&','&amp;').replaceAll('"','&quot;')+'"></iframe>')
    await offer.getByRole('button',{name:'Make another film'}).click()
    await p.locator('textarea').fill('A pigeon finds a bell in a snowy village.')
    await p.getByRole('button',{name:'Generate · 15s'}).click()
    await offer.waitFor({state:'hidden'})
    const sent=await p.evaluate(()=>window.sent.filter(s=>s[1]))
    assert.equal(sent.length,1)
    assert.equal(sent[0][0],'/api/generate-video-cinematic')
    assert.equal(sent[0][1].duration,15)
    assert.match(sent[0][1].generationId,/^second0201-/)
    await buy.click()
    assert.ok(await p.evaluate(()=>window.bought))
  }
  if(out)writeFileSync(join(out,'comparacao.html'),'<!doctype html><meta charset="utf-8"><style>body{background:#121316;color:white;font:14px system-ui}iframe{border:0}</style>'+frames.join(''))
  await mount({surface:'ready'})
  assert.equal(await offer.count(),1)
  assert.equal(await offer.getAttribute('data-second-free'),'ready')
  await mount({room:false})
  assert.equal(await offer.count(),0)
  async function close(s) {
    const code=compile(s)
    await mount({code})
    const button=offer.getByRole('button',{name:'Close'})
    assert.equal(await button.count(),1)
    const box=await button.boundingBox()
    assert.ok(box.width>=44 && box.height>=44)
    await button.click()
    assert.equal(await offer.count(),0)
    assert.equal(await buy.count(),1)
    await mount({code,clear:false,surface:'ready'})
    assert.equal(await offer.count(),0)
  }
  await close(read(ui))
  await kill(close,read(ui),'aria-label="Close"','aria-label="missing"')
  await kill(close,read(ui),"localStorage.setItem(key(actor), '1')","void 0")
  console.log('OK Edge, 390/1440/1920, plano, vaga, compra, X e reload. Total de mutantes mortos:',mutations)
 }finally{await browser.close()}
}
