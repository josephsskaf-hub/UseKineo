import assert from 'node:assert/strict'
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
const require = createRequire(import.meta.url)
const ts = require('typescript')
const React = require('react')
const html = require('react-dom/server').renderToStaticMarkup
const read = path => readFileSync(path, 'utf8').replaceAll('\r\n','\n')
const code = read('lib/freeRedo/take2.ts')
const sql = read('supabase/migrations/20270102001800_take2_assinante_0201.sql')
const cinematic = read('app/api/generate-video-cinematic/route.ts')
function load(src, imports = {}) {
  const m = { exports:{} }
  const js = ts.transpileModule(src, {compilerOptions:{ target:ts.ScriptTarget.ES2020, module:ts.ModuleKind.CommonJS, jsx:ts.JsxEmit.ReactJSX }}).outputText
  new Function('module','exports','require',js)(m,m.exports,id => {
    if (id in imports) return imports[id]
    if (['node:crypto','react','react/jsx-runtime'].includes(id)) return require(id)
    throw Error('Unexpected import '+id)
  })
  return m.exports
}
const policy = load(code)
const { DAY } = policy
const original = { active:true, plan:'creator', owner:'a', viewer:'a', completed:true, ready:0, now:DAY,
  extended:false, gift:false, quarantined:false, generation:'original', debit:1, refunded:false, free:false, used:false, count:2, seconds:15 }
function verify(m) {
  assert.equal(m.TAKE2_ASSINANTE_0201,'internal')
  assert.deepEqual(m.MONTHLY, {starter:1,creator:3,studio:5,business:10})
  assert.equal(m.DAILY_CENTS,1200)
  assert.equal(m.DAY,86400000)
  assert(m.canRemake(original))
  for(const patch of [{active:false},{owner:'b'},{completed:false},{now:DAY+1},{ready:DAY+1},{gift:true},{quarantined:true},
    {generation:'take2-other'},{generation:'serie-season-other'},{free:true},{debit:0},{refunded:true},{used:true},{seconds:0},{plan:'free'}])
    assert(!m.canRemake({...original,...patch}),JSON.stringify(patch))
  for(const [plan,n] of Object.entries(m.MONTHLY)) {
    assert(m.canRemake({...original,plan,count:n-1}))
    assert(!m.canRemake({...original,plan,count:n}))
  }
  assert(m.canRemake({...original,extended:true,now:2*DAY}))
  assert(!m.canRemake({...original,extended:true,now:2*DAY+1}))
  assert.equal(m.changeText('   '),'')
  assert.equal(m.changeText('The ending: '),'')
  assert.equal(m.changeText('x'.repeat(301)),'')
  assert.equal(m.changeText('🌙'.repeat(300)),'🌙'.repeat(300))
  assert(!m.take2Enabled(true,'off') && !m.take2Enabled(false) && m.take2Enabled(true) && m.take2Enabled(false,'public'))
  assert.deepEqual([15,30,45,60].map(m.reserveCents),[390,660,930,1200])
}
verify(policy)
for(const [from,to] of [['1200','1201'],['starter: 1','starter: 2'],['!a.free','true'],['!a.gift','true'],['!a.used','true'],
  ['a.debit >','a.debit >='],['!a.refunded','true'],['a.owner ===','a.owner !=='],['!a.quarantined','true'],
  ['take2-|serie-season-','missing-'],['a.count <','a.count <='],['a.active &&',''],['18 * seconds','1 * seconds'],['? 2 : 1','? 3 : 1']]) {
  const changed = load(code.replace(from,to))
  assert.throws(()=>verify(changed),undefined,from)
}
assert.equal(policy.billingStart(Date.parse('2026-01-31T06:00Z'),Date.parse('2026-03-01T00:00Z')),Date.parse('2026-02-28T06:00Z'))
const sqlRules = ['pg_advisory_xact_lock','America/Sao_Paulo','refunded_at is null for update','>= p_limit',
  "state in ('writing','filming','ready')", 'take2_once','take2_extension','+ p_cents > p_daily','from public, anon, authenticated',
  "or state in ('writing','filming')","published_via is distinct from 'quarantine'","original=p_video", "stamp > deadline"]
const checkSQL = s => { for (const rule of sqlRules) assert(s.includes(rule),rule); assert(!/update (profiles|credit_debits)/i.test(s)) }
checkSQL(sql)
for (const rule of sqlRules) assert.throws(()=>checkSQL(sql.replaceAll(rule,'mutated')))
const grant = load(read('lib/freeRedo/take2Dispatch.ts'))
const req = {}
grant.authorizeTake(req,{ owner:'a', generation:'g' })
assert(!grant.consumeTake({},'a','g'))
assert(grant.consumeTake(req,'a','g'))
assert(!grant.consumeTake(req,'a','g'))
const debitCheck = source => {
  const fn = source.slice(source.indexOf('const ensureCinematicDebit ='),source.indexOf('const audioNoClique ='))
  const methods = new Function('take2','balance','paidKling4Promo','episodioPago2612','debitVideoCredits','refundRenderCredits','supabase','user','billingReference','isServiceJob','cost', ts.transpileModule(fn,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText+';return [ensureCinematicDebit,confirmCinematicRefund]')
  let changes = 0
  const [debit,refund] = methods(true,0,null,null,()=>{changes++; return { data:0 }},()=>{changes++;return 1},{},{id:'a'},'ref',false,20)
  return Promise.all([debit(20),refund()]).then(([d,r])=>{assert(d.ok && r); assert.equal(changes,0)})
}
await debitCheck(cinematic)
for(const s of ["if (take2) return { ok: true, balance","if (take2) return true"]) await assert.rejects(debitCheck(cinematic.replace(s,s.replace('take2','false'))))
console.log('OK policy, billing month, private grant, debit, refund and SQL mutations')

const changes = 'Use an amber sky'
const edit = { req:{url:'https://example.invalid/api/take2',headers:new Headers()}, change:changes, category:'The style' }
function fixture(rail='stripe',plan='starter') {
  const runs = [], events = [], bodies = [], films = [], now = Date.now()
  const stamp = delta => new Date(now+delta).toISOString()
  const test = { runs, events, bodies, films, fail:false, active:true, delivered:false, spent:0, seconds:15 }
  const db = {
    from(table) {
      const values = {}
      let owner, update, count
      const chain = {
        eq(k,v) { values[k]=v;return this }, in(k,v){ values[k]=v;return this }, order(){return this},limit(){return this},gte(){return this},
        or(v){owner=v.split(',')[0].slice('original.eq.'.length);return this},
        update(v){update=v;return this},select(k,opts){count=opts?.head;return this},
        insert(e){assert.equal(table,'events');events.push(e);return {error:null}},
        single(){return this},maybeSingle(){return this},
        then(done){
          let data
          if(table==='take2_runs') {
            if(count) return done({count:runs.filter(x=>['ready','filming','writing'].includes(x.state)).length})
            if(update) {
              const r = runs.find(r=>r.generation===values.generation && r.state===values.state)
              data=r?{...Object.assign(r,update)}:null
            } else data=runs.filter(r=>owner?r.original===owner || r.result===owner:values.state.includes(r.state)).map(r=>({...r})).reverse()
          } else if(table==='profiles') data={ plan,has_paid:true,is_pro:true,[rail+'_subscription_id']:'sub',plan_expires_at:stamp(DAY) }
          else if(table==='videos') data=values.render_id ? test.delivered?{status:'completed',video_url:'url',id:'second'}:null :
            {user_id:'a',created_at:stamp(-50000),render_id:'first',status:'completed',video_url:'url',credits_used:5,topic:'Night sky'}
          else if(table==='credit_debits') data={amount:5,created_at:stamp(-100000)}
          else if(table==='events') data=Array.isArray(values.name)?[{created_at:stamp(-200000)}]:values.name==='compose'?{metadata:{render_id:'new'}}:[]
          else throw Error(table)
          done({data})
        }
      }
      return chain
    },
    async rpc(name,p) {
      assert.equal(name,'reserve_take2_0201')
      assert.equal(p.p_daily,1200)
      await new Promise(resolve=>setImmediate(resolve))
      if(runs.some(r=>['writing','filming','ready'].includes(r.state) && r.original===p.p_video) ||
         runs.filter(r=>['writing','filming','ready'].includes(r.state)).length>=p.p_limit) return {data:'refused'}
      const over=test.spent+p.p_cents>p.p_daily
      const state=over?'extended':'writing'
      runs.push({state,owner_id:p.p_owner,generation:p.p_generation,original:p.p_video,started:stamp(0)})
      if(!over)test.spent+=p.p_cents
      return {data:over?'full':state}
    },
  }
  const mod=load(read('lib/freeRedo/take2Server.ts'),{
    'next/server':{NextRequest:Request}, './take2':policy,'./take2Dispatch':grant,
    '@/app/api/admin/_shared/mrr':{planBase:p=>p}, './core':{verifyFilmSource:()=>({ok:true,source:{width:9,height:16}})},
    '@/lib/cinematic/ideiaDoEscritor1311':{recuperarIdeiaDoEscritor:async()=>null},
    '@/lib/cinematic/claim':{cinematicClaimId:()=> 'birth',loadVerifiedCinematicClaim:async()=>({ok:true,claim:{status:test.released?'released':'settled'}}),
      loadSettledCinematicClaimForRender:async()=>({ok:true, claim:{status:'settled',creditCost:5,generationId:'original',engine:'seedance',quality:'cinematic_ai',
       response:{prompt:'A blue sky',scene_prompts:['The moon rises'],voiceover_script:'It is night.',duration:test.seconds,language:'en',narration_voice:'same'}}})},
    '@/lib/composeClaim':{COMPOSE_CLAIM_EVENT:'compose',composeClaimId:()=> 'compose'},
    '@/lib/filmComplete/server':{qualityFromStoredBirth:()=>({})}, '@/lib/filmComplete/qualityInheritance':{filmQualityWriterDirection:()=>''},
    '@/lib/library/episodeLookServer':{settingsFromDelivery:()=>({})},
    '@/lib/lifecycle/assinaturaEmDia3012':{SUBSCRIBER_COLUMNS:'',PURCHASE_EVENTS:['paid'],isSubscriptionPurchase:()=>true,
      liveAppleAccounts:async()=>new Set(rail==='apple'?['a']:[]),railsOf:(p,apple)=>apple?['apple']:p[rail+'_subscription_id']?[rail]:[],
      subscriptionMoneyHere:()=>test.active?'sim':'nao'},
    '@/app/api/generate-script/route':{POST:async req=>{assert(grant.takeWriters.has(req));bodies.push(await req.json())
      return test.fail?new Response(null,{status:422}):Response.json({script:'The new film'})}},
    '@/app/api/generate-video-cinematic/route':{POST:async req=>{const body=await req.json();const g=grant.consumeTake(req,'a',body.generationId)
      assert(g && g.voice==='same'); films.push(body);return Response.json({})}},
  })
  return Object.assign(test,{ask:(video='v')=>mod.take(db,'a',video,edit), read:(v='v')=>mod.take(db,'a',v), cron:()=>mod.reconcileTakes(db)})
}
for(const rail of ['stripe','paypal','dodo','apple']){
  const x=fixture(rail)
  assert.equal((await x.read()).state,'available')
  x.active=false
  assert.equal((await x.read()).state,'hidden')
}
for (const [file,contract] of [
  ['app/api/generate-video-cinematic/route.ts', "generationId.startsWith('take2-') && !take2"],
  ['app/api/generate-video-cinematic/route.ts', 'diferenca > 0 && !episodioPago2612 && !take2'],
  ['app/api/generate-video-cinematic/route.ts', 'take2 && duration !== take2.seconds'],
  ['app/api/compose/status/[renderId]/route.ts', 'creditsUsed: free15GateFailure || prepaidCinematicClaim?.response?.take2_0201 === true ? 0 : cost'],
  ['app/api/generate-script/route.ts', "takeWriter && body.engine === 'seedance' && alvoSegundos === 15"],
  ['lib/freeRedo/take2Server.ts', 'Date.parse(e.created_at) <= Date.parse(debit.created_at)'],
  ['lib/freeRedo/take2Server.ts', "r.freeTrial === true || !!r.kling4_trial"],
]) {
  const source=read(file), ok=s=>assert(s.includes(contract),contract)
  ok(source)
  assert.throws(()=>ok(source.replace(contract,'')))
}
const monthly=fixture('stripe','starter')
await Promise.all([monthly.ask('one'),monthly.ask('two')])
assert.equal(monthly.films.length,1)
const a=fixture()
await Promise.all([a.ask(),a.ask()])
assert.equal(a.bodies.length,1)
assert.equal(a.films.length,1)
assert.equal(a.films[0].duration,15)
assert.equal(a.films[0].prompt,'The new film')
for(const token of [changes,'Night sky','It is night.','The moon rises','ONLY','cast','place','style','language','voice','duration']) assert(a.bodies[0].topic.includes(token),token)
assert.equal((await a.read()).state,'working')
assert.equal((await a.ask('other')).state,'hidden')
a.delivered=true
await Promise.all([a.cron(),a.cron()])
assert.equal((await a.read()).state,'ready')
assert.equal((await a.read('second')).state,'version')
await a.ask()
assert.equal(a.films.length,1)
assert.equal(a.events.filter(e=>e.name==='take2_ready').length,1)
assert(!JSON.stringify(a.events).includes(changes))
const b=fixture()
b.fail=true
assert.equal((await b.ask()).state,'failed')
b.fail=false
await b.ask()
assert.equal(b.films.length,1)
b.released=true
await b.cron()
assert.equal((await b.read()).left,1)
assert.equal(b.events.filter(e=>e.name==='take2_failed').length,1)
const long=fixture('dodo','creator')
long.seconds=45
await long.ask()
assert.equal(long.bodies[0].targetSeconds,45)
assert.equal(long.films[0].duration,45)
const c=fixture('apple','business')
c.seconds=60
await Promise.all([c.ask(),c.ask('another')])
assert.equal(c.films.length,1)
assert.equal(c.spent,1200)
assert.equal((await c.read(c.runs.find(r=>r.state==='extended').original)).state,'full')
console.log('OK simulated reservation race, writer, refusal, release, reload, completion, daily cap')

const panelSrc = read('components/video/Take2.tsx')
const view = m => load(panelSrc,{'@/lib/freeRedo/take2':m})
assert.equal(html(React.createElement(view({...policy,TAKE2_ASSINANTE_0201:'off'}).default,{video:'a'})),'')
const props = { info:{state:'available',left:2,total:3}, minutes:80, input:{current:null}, draft:'', open:true }
const markup = info=>html(React.createElement(view(policy).TakePanel,{...props,info}))
assert(markup(props.info).includes('2 of 3 left this month'))
assert(markup({state:'full'}).includes('free remakes are full'))
assert(!markup({state:'version'}).includes('Not right'))
for(const file of ['app/(dashboard)/studio/film-ready/FilmReadyReveal.tsx','app/(dashboard)/history/HistoryClient.tsx','components/library/FilmShelf.tsx','app/(dashboard)/generate/GenerateClient.tsx']) {
  const source = read(file)
  assert(source.includes('<Take2 video=') && source.indexOf('ownload')<source.indexOf('<Take2 video='))
}
const dir = 'scratchpad/take2-assinante-0201'
const sizes = [320,390,1366,1920]
const stage = '<style>body{background:#141222;color:white;font:16px system-ui;margin:0;padding:16px}button,textarea{font:inherit}main{max-width:500px;margin:auto}header{display:flex;gap:16px;border-bottom:1px solid #675e83;padding-bottom:18px}header button{padding:12px 18px;border-radius:14px;border:0;background:#ded7fc;color:#24194c}</style><main><header><button>Watch</button><button>Download</button></header><div id="offer"></div></main>'
const runtime=join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
let pw
try {pw=require('playwright')}catch{if(existsSync(runtime))pw=require(runtime)}
if(!pw)console.log('SKIP browser (install Playwright to run viewport checks)')
else {
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  const browser = await pw.chromium.launch({executablePath:existsSync(edge)?edge:undefined,args:['--disable-background-networking','--disable-sync','--disable-extensions','--host-resolver-rules=MAP * ~NOTFOUND']})
  try {
    const page=await browser.newPage()
    await page.route('**/*',r=>r.abort())
    page.setDefaultTimeout(4000)
    const files = {}
    for (const [id,pkg,name] of [['react','react','react'],['scheduler','scheduler','scheduler'],['react/jsx-runtime','react','react-jsx-runtime'],['react-dom','react-dom','react-dom']]) {
      files[id]=read(join(require.resolve(pkg),'../cjs/'+name+'.production.min.js'))
    }
    for (const [id,s] of [['@/lib/freeRedo/take2',code],['component',panelSrc]]) files[id]=ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText
    mkdirSync(dir,{recursive:true})
    for (const width of sizes) {
      await page.setViewportSize({width,height:width<400?844:900})
      await page.setContent(stage)
      await page.evaluate(files=>{
        const cache={}
        function mod(id) {
          if(cache[id])return cache[id]
          const out=cache[id]={}
          new Function('exports','require',files[id])(out,mod)
          return out
        }
        window.calls=[]
        window.fetch=async (url,options)=>{
          if (options.body)window.calls.push(JSON.parse(options.body))
          return Response.json(options.body?{state:'working'}:{state:'available',left:2,total:3,until:Date.now()+7200000})
        }
        const root=mod('react-dom').createRoot(document.querySelector('#offer'))
        window.show=key=>{mod('@/lib/freeRedo/take2').TAKE2_ASSINANTE_0201=key;mod('react-dom').flushSync(()=>root.render(mod('react').createElement(mod('component').default,{video:'film'})))}
        window.show('off')
      },files)
      assert.equal(await page.locator('#offer').innerHTML(),'')
      await page.screenshot({path:dir+'/antes-'+width+'.png'})
      await page.evaluate(()=>window.show('internal'))
      await page.getByText('Not right? Take 2').click()
      await page.getByText('The style',{exact:true}).click()
      assert.equal(await page.locator('textarea').inputValue(),'The style: ')
      await page.locator('textarea').fill(changes)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
      assert(await page.evaluate(()=>Array.from(document.querySelectorAll('section button')).every(x=>x.getBoundingClientRect().height>=44)))
      await page.screenshot({path:dir+'/depois-'+width+'.png',fullPage:true})
      await page.getByText('Make Take 2 · 0 credits').click()
      assert.equal(await page.evaluate(()=>window.calls.filter(c=>c.change).length),1)
    }
    const pictures = sizes.map(w=>'<h2>'+w+' px</h2>'+['antes','depois'].map(n=>'<img alt="'+n+'" style="width:49%;vertical-align:top" src="data:image/png;base64,'+readFileSync(dir+'/'+n+'-'+w+'.png').toString('base64')+'">').join('')).join('')
    writeFileSync(dir+'/comparacao.html','<!DOCTYPE html><meta charset="utf-8"><h1>Take 2 · Antes e depois</h1>'+pictures)
    console.log('OK offline browser, off and internal, widths '+sizes)
  } finally {await browser.close()}
}
