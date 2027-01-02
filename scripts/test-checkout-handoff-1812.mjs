// Exercise the actual browser handoff and recovery hook with fake time and no external transport.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const ts = createRequire(import.meta.url)('typescript')
let checks = 0
const same = (actual, expected, note) => { assert.deepEqual(actual, expected, note); checks++ }
function load(name, deps = {}, env = {}) {
  const src = readFileSync(new URL('../lib/' + name + '.ts', import.meta.url), 'utf8')
  const code = ts.transpileModule(src, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  const exports = {}
  new Function('exports','require',...Object.keys(env),code)(exports, id => {
    if (!Object.hasOwn(deps,id)) throw Error('Not offline: '+id)
    return deps[id]
  }, ...Object.values(env))
  return exports
}
const flush = () => new Promise(resolve => setImmediate(resolve))
function later() {
  let resolve
  const promise = new Promise(r => { resolve=r })
  return {promise,resolve}
}
function browser() {
  let now=0, seq=0
  const timers=new Map(), posts=[], gets=[], heads=[]
  const win=Object.assign(new EventTarget(), {
    location:{href:'https://example.invalid/pricing',pathname:'/pricing',origin:'https://example.invalid',assign:url=>gets.push(url)},
    setTimeout(fn,ms) { timers.set(++seq,{at:now+ms,fn}); return seq },
    clearTimeout(id) { timers.delete(id) },
  })
  async function advance(ms) {
    const end=now+ms
    await flush()
    for (;;) {
      const first=[...timers].sort((a,b)=>a[1].at-b[1].at)[0]
      if (!first || first[1].at>end) break
      timers.delete(first[0])
      now=first[1].at
      first[1].fn()
      await flush()
    }
    now=end
  }
  const doc=Object.assign(new EventTarget(), {
    body:{append(){}},
    createElement(){return {append(input){this.confirm=[input.name,input.value]},submit(){posts.push([this.action,this.method,...this.confirm])},remove(){}}},
  })
  const env={window:win,document:doc,navigator:{},setTimeout:win.setTimeout,clearTimeout:win.clearTimeout,
    fetch:async (url,init)=>{ heads.push([url,init.method]); return {ok:true} }}
  function submit() {
    return load('growth/checkoutSubmit1012',{
      './checkoutPostRelease1012':{CHECKOUT_POST_IGUAL_1012:true},
      './filmReturn0101':{rememberFilmCheckout(){}},
      './voltaPagamento0201':{marcarSaida0201(){}}, // internal
    },env).submitCheckout1012
  }
  return {win,env,advance,posts,gets,heads,submit}
}
const basic='/api/stripe/checkout?tier=basic&billing=monthly&checkout_origin=pricing_page'
const next='/api/stripe/checkout?tier=pro&billing=annual&checkout_origin=history_film'
// KINEO-CREDITO-POR-SEGUNDO-2612: a plan address always says which credit numbers the page showed; this page carries no mark, so it showed the earlier ones.
const url=raw=>'https://example.invalid'+raw+'&cr=filme'
for (const address of [basic,next]) {
  for (const locks of [true,false]) {
    const b=browser()
    if (locks) b.env.navigator.locks={request:(_,opts,fn)=>{ same(opts.signal.aborted,false,'fresh lock'); return fn() }}
    const submit=b.submit()
    same(submit(address),true,'accept purchase')
    same(submit(address),true,'consume double tap')
    await b.advance(16000)
    same(b.heads,[[url(address),'HEAD']],'exact choice prepared once')
    same(b.posts,[[url(address),'post','checkout_confirm','1']],'one form, campaign intact')
    same(b.gets,[],'no secondary navigation')
  }
  // A second physical tap may arrive after HEAD resolves but before navigation.
  for (const exit of ['pagehide','expiry','switch']) {
    const b=browser(), submit=b.submit()
    submit(address)
    await b.advance(100)
    same(b.posts.length,1,'first submit returned before navigation')
    same(submit(address),true,'consume repeated tap after POST')
    await b.advance(100)
    same([b.heads.length,b.posts.length,b.gets.length],[1,1,0],'no extra request while leaving')
    if (exit==='pagehide') {
      b.win.dispatchEvent(new Event('pagehide'))
      b.win.dispatchEvent(new Event('pageshow'))
    }
    if (exit==='expiry') await b.advance(2000)
    const choice=exit==='switch'?(address===basic?next:basic):address
    submit(choice)
    await b.advance(1)
    same(b.posts.map(p=>p[0]),[url(address),url(choice)],'explicit action works on '+exit)
  }
  for (const stop of ['timeout','leave','route','switch','failed','throw']) {
    const b=browser(), gate=later()
    let late,signal
    b.env.navigator.locks={request:(_,opts,fn)=>{
      if (late) return fn()
      late=fn
      signal=opts.signal
      if (stop==='throw') throw Error('locks unavailable')
      return stop==='failed'?Promise.reject(Error('denied')):gate.promise
    }}
    const submit=b.submit()
    submit(address)
    if (stop==='leave') b.win.dispatchEvent(new Event('pagehide'))
    if (stop==='route') b.win.location.pathname='/library'
    if (stop==='switch') submit(address===basic?next:basic)
    await b.advance(5000)
    same(signal.aborted,true,'abort lock after '+stop)
    gate.resolve(await late())
    await b.advance(16000)
    const fallback = ['timeout','failed','throw'].includes(stop)
    const target = stop==='switch' ? (address===basic?next:basic) : fallback ? address : null
    same(b.gets,[], 'no GET after lock '+stop)
    same(b.posts,target ? [[url(target),'post','checkout_confirm','1']] : [],'late lock cannot submit')
    same(b.heads,stop==='switch' ? [[url(target),'HEAD']] : [],'no stale request')
  }
  // If form submission is blocked, do not lock the explicit retry.
  const blocked=browser(), retry=blocked.submit()
  const create=blocked.env.document.createElement
  blocked.env.document.createElement=()=>({...create(), submit(){throw Error('disabled form')}})
  retry(address)
  await blocked.advance(1)
  same(blocked.gets,[url(address)],'form failure goes to the safe confirmation')
  blocked.env.document.createElement=create
  retry(address)
  await blocked.advance(1)
  same(blocked.posts.map(p=>p[0]),[url(address)],'form failure clears the tap guard')
  const hang=browser(), late=later()
  hang.env.fetch=()=>late.promise
  const submit=hang.submit()
  submit(address)
  await hang.advance(4999)
  same(hang.gets,[],'wait inside deadline')
  await hang.advance(1)
  late.resolve({ok:true})
  await hang.advance(10000)
  same([hang.posts,hang.gets],[[[url(address),'post','checkout_confirm','1']],[]],'timeout submits once, late fetch cannot submit')
  submit(address)
  await hang.advance(1)
  same(hang.posts.length,2,'explicit retry available')
}
const ignore=browser().submit()
for (const bad of ['https://another.invalid'+basic,'/api/stripe/checkout/resume','/pricing','https://x:y@example.invalid'+next]) same(ignore(bad),false,'native navigation preserved')

const words=load('growth/checkoutFallbackTruth')
const locks=load('growth/checkoutLaunchLock0912')
function fixture(answer) {
  const b=browser(), hooks=[], calls=[]
  let i=0
  function cell(initial){ const pos=i++; return hooks[pos]??={current:initial} }
  const react={
    useRef:cell,useCallback:cb=>cb,useEffect:cb=>{ const ref=cell(false); if(!ref.current){ref.current=true;cb()} },
    useState(initial){ const ref=cell(initial);return [ref.current,value=>{ref.current=typeof value==='function'?value(ref.current):value}] },
  }
  b.env.fetch=async (path,init)=>{
    calls.push([path,init.method])
    return {ok:true,json:async()=>answer(calls.length)}
  }
  const h=load('checkoutTelemetry',{
    react,'@/components/InterfaceLanguage':{useInterfaceLanguage:()=> 'de'},
    '@/lib/growth/checkoutFallbackTruth':words,'@/lib/analytics':{trackEvent(){}},
    '@/lib/growth/checkoutSubmit1012':{submitCheckout1012:()=>true},
    '@/lib/growth/checkoutRobotGate':{withCheckoutClickMark:u=>u},
    '@/lib/growth/checkoutSaida3011':{marcaCheckoutAberto(){}},
    '@/lib/growth/checkoutLaunchLock0912':locks,'@/lib/growth/umaSuperficie0912':{marcarStripeAberta0912(){}},
  },b.env)
  const show=(surface='pricing_page',offset=0)=>{ i=offset;return h.useCheckoutLaunch(surface) }
  return {...b,show,calls,card:h.getStalledCheckout,dismiss:h.clearStalledCheckout}
}
const live={available:true,tier:'basic',billing:'monthly',directUrl:'https://example.invalid/confirmed',planName:'Creator'}
const paid={available:false,reason:'already_subscribed'}
const de=words.checkoutRecoveryText('de')
// Recovery cannot equate a completed checkout with an active subscription
// or offer a second payment while Stripe's state is still uncertain.
for (const reason of ['checkout_finished','billing_state_unavailable']) {
  for (const delay of ['first', 'last', 'after_direct']) {
    const pending=later()
    const reply={available:false,reason}
    const t=fixture(n=>delay==='first' ? reply : delay==='last'
      ? n===4 ? reply : {available:false}
      : n===1 ? pending.promise : live)
    t.show().launch('basic',basic)
    await t.advance(15000)
    if (delay==='after_direct') {
      same(t.card()?.kind,'stripe_direct','direct link initially offered')
      pending.resolve(reply)
      await flush()
    }
    await t.advance(5000)
    same(t.card(),null,'no retry after '+reason+' '+delay)
    assert.ok(de.verify && de.verify!==de.active && de.verify!==de.unknown)
    same(t.show().error,de.verify,'neutral guidance, no assertion of payment')
  }
}
for(const surface of ['pricing_page','history_film']) {
  for(const answer of [live,{...live,billing:'annual'},{...live,tier:'pro'},{available:false},paid]) {
    const t=fixture(()=>answer)
    same(t.show(surface).launch('basic',basic),true,'start')
    same(t.show(surface).launch('basic',basic),false,'lock double click')
    await t.advance(15000)
    same(t.card()?.kind,answer===paid?undefined:answer===live?'stripe_direct':'idempotent_retry','right rescue state')
    same(t.show(surface).error,answer===paid?de.active:answer===live?de.ready:de.unknown,'inline truthful and localized')
    same(t.calls.every(([path,m])=>path==='/api/stripe/checkout/resume'&&m==='GET'),true,'read-only confirmation')
  }
}
for(const late of [live,paid]){
  const t=fixture(n=>n===4?late:{available:false})
  t.show().launch('basic',basic)
  await t.advance(15000)
  same(t.show().error,de.unknown,'unconfirmed')
  await t.advance(5000)
  same(t.card()?.kind,late===live?'stripe_direct':undefined,'confirmed or revoked')
  same(t.show().error,late===live?de.ready:de.active,'inline follows change')
}
{
  const t=fixture(()=>live)
  t.show('same_film_download').launch('basic',basic)
  await t.advance(20000)
  same(t.calls.length,0,'never use generic session for a specific film')
  same(t.card()?.url,basic,'same film preserves requested address')
}
{
  const gate=later(), t=fixture(n=>n===1?gate.promise:live)
  t.show().launch('basic',basic)
  await t.advance(15000)
  same(t.card()?.kind,'stripe_direct','confirmed before late reply')
  gate.resolve(paid)
  await flush()
  same(t.card(),null,'late subscription blocks payment')
  same(t.show().error,de.active,'already active')
}
{
  const t=fixture(()=>live)
  t.show().launch('basic',basic)
  await t.advance(7000)
  t.show('history_film',100).launch('pro',next)
  await t.advance(8000)
  same(t.card(),null,'older surface cannot override later choice')
  await t.advance(7000)
  same(t.card()?.url,next,'fallback matches newer choice')
  t.win.dispatchEvent(new Event('pageshow'))
  same(t.card(),null,'back clears recovery')
  same(t.show('history_film',100).error,null,'back clears warning')
}
// The passive probe cannot prove the coupon, return episode or other special terms.
for (const intent of ['promo=SPRING','intro=1','video_id=first','trial=1','m1_attempt=attempt','editor_attempt=attempt','episode_return=second','film_complete=first','clean_copy_video=first','episode_review=1','return=wm','pf_video_id=first','intent_campaign=second','mrr_campaign=other','annual_offer=expired','monthly_first_month_3h=1']) {
  const href = basic+'&'+intent
  for (const reply of [live, paid]) {
    const t = fixture(() => reply)
    t.show().launch('basic',href)
    await t.advance(20000)
    same(t.card()?.url,reply===live ? href : undefined,'specific intent preserved or subscription blocked '+intent)
    same(t.show().error,reply===live ? de.unknown : de.active,'no misleading generic rescue')
  }
}
// The probe must not upgrade a card to a different tab's checkout, even
// with identical tier/cycle. Keep the original server-validated selection.
{
  const path = '/api/stripe/checkout/resume?go=1&choice='
  const saved = path + 'a'.repeat(64)
  for (const resumeUrl of [saved, path + 'b'.repeat(64), undefined]) {
    const t=fixture(()=>({...live,resumeUrl,requiresMatchingChoice:true}))
    t.show('pricing_saved_checkout').launch('resume',saved)
    await t.advance(20000)
    same(t.card()?.url,resumeUrl===saved ? live.directUrl : saved,'rescue bound to click')
  }
  for (const extra of [{requiresMatchingChoice:true},{destinationKind:'internal_retry'}]) {
    const t=fixture(()=>({...live,...extra}))
    t.show().launch('basic',basic)
    await t.advance(20000)
    same(t.card()?.url,basic,'generic probe cannot borrow a private intent or expired selection')
  }
}
for (const dismiss of [false,true]) {
  const gate=later(), t=fixture(n=>n===3 ? gate.promise : {available:false})
  t.show().launch('basic',basic)
  await t.advance(16000)
  same(t.card()?.kind,'idempotent_retry','retry at watchdog')
  if(dismiss) t.dismiss()
  gate.resolve(live)
  await flush()
  same(t.card()?.url,dismiss ? undefined : live.directUrl,'late live session before last probe')
  await t.advance(5000)
  same(t.card()?.url,dismiss ? undefined : live.directUrl,'late answer never revives dismissed card or loses direct link')
}
console.log(checks+' offline checkout checks passed')
