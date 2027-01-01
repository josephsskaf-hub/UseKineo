// Offline. The provider, Supabase, browser and Stripe boundaries have no network or credentials.
// node scripts/test-porta-do-filme-2912.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import React from 'react'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { USER, VIDEO, world } from './test-support/upsell-filme15-harness-2610.mjs'
import fotos from './porta-fotos-2912.cjs'
import checkout from './porta-stripe-2912.cjs'
import painel from './porta-ceo-2912.cjs'

const require = createRequire(import.meta.url)
const read = file => readFileSync(file, 'utf8').replaceAll('\r','')
const actor = '11111111-1111-4111-8111-111111111111', videoId = '22222222-2222-4222-8222-222222222222'
const src = 'components/growth/PortaDoFilme2912.tsx'
const pure = createOfflineLoader()
const gate = pure('lib/growth/portaDoFilme2912.ts')
const terms = pure('lib/growth/portaOferta2912.ts')
const prices = pure('lib/checkoutPricing.ts')
const { monthlyFirstMonthMinor } = pure('lib/billing/monthlyFirstMonthOffer.ts')
const { FILM_COMPLETE_TARGET_SECONDS } = pure('lib/growth/filmComplete.ts')
const { FILME_PADRAO_15S_SEGUNDOS_0212, creditCostForDuration } = pure('lib/credits/engineCost.ts')
const { creditosDoPlano } = pure('lib/credits/regraDoCredito2701.ts')
const { portaMoney } = pure('lib/growth/portaCheckout2912.ts')
const { portaCopy } = pure('lib/growth/portaCopy2912.ts')
const compiled = new Map()
function ui(file, mocks) {
  if (!compiled.has(file)) compiled.set(file, ts.transpileModule(read(file), {
    fileName: file, compilerOptions: { module: 1, target: 9, jsx: 4, esModuleInterop: true },
  }).outputText)
  const exports = {}
  const imports = { react: React, 'react/jsx-runtime': require('react/jsx-runtime'), ...mocks }
  new Function('exports', 'require', compiled.get(file))(exports, name => {
    if (Object.hasOwn(imports, name)) return imports[name]
    if (name.startsWith('@/lib/')) return pure(name)
    throw Error('Unexpected import ' + name)
  })
  return exports
}

assert.equal(gate.PORTA_DO_FILME_2912, 'all')
for (const house of [true,false]) {
  assert.equal(gate.portaDoFilmeAtiva(house), true)
  assert.equal(gate.portaDoFilmeAtiva(house, 'casa'), house)
  assert.equal(gate.portaDoFilmeAtiva(house, 'off'), false)
  assert.equal(gate.portaDoFilmeAtiva(house, 'all'), true)
}
for (const file of ['app/(dashboard)/layout.tsx', 'app/film-complete/layout.tsx']) {
  assert.match(read(file), /portaDoFilmeAtiva\(contaDaCasaExata\(user.email\)\) \? user.id : null/)
}
for (const path of ['components/library/LibraryCinema0912.tsx', 'app/(dashboard)/generate/GenerateClient.tsx',
  'app/(dashboard)/studio/film-ready/FilmReadyReveal.tsx','app/film-complete/page.tsx']) {
  assert.match(read(path), /<FilmReadyFullVersionUpsell [^>]+actor=\{[^>]+freeFilmSeconds=/)
}

// The poster query validates ownership even if the ID is well formed.
async function coverTest(mode) {
  const owner = { id: actor, email: pure('lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS.at(-1) }
  let user = owner, videoOwner = actor, calls = 0
  const db = { auth: { getUser: async () => ({ data: { user } }) }, from(table) {
    calls++
    const filters = {}
    assert.equal(table, 'videos')
    return {
      select() { return this }, eq(k,v) { filters[k] = v; return this },
      maybeSingle() {
        assert.deepEqual(filters, { id: videoId, user_id: actor, status: 'completed' })
        return { data: { id:videoId, user_id:videoOwner, title:'The lamp', thumbnail_url:'javascript:alert(1)', duration:15 } }
      },
    }
  } }
  const load = createOfflineLoader({mocks: { 'next/server': { NextResponse: Response }, '@/lib/supabase/server':{createClient:()=>db} } })
  load('lib/growth/portaDoFilme2912.ts').PORTA_DO_FILME_2912 = mode
  const { GET } = load('app/api/film-complete/cover/route.ts')
  const ask = (id = videoId) => GET({nextUrl:new URL('https://test.invalid/?v='+id)})
  const r = await ask()
  assert.equal(r.status,200)
  assert.equal(r.headers.get('cache-control'),'private, no-store')
  assert.deepEqual(await r.json(), { id:videoId, title:'The lamp',poster:null,src:null,seconds:15 })
  videoOwner = 'another'
  assert.equal((await ask()).status,404)
  user = {id:actor,email:'test@example.invalid'}
  assert.equal((await ask()).status,404)
  videoOwner = actor
  assert.equal((await ask()).status, mode === 'all' ? 200 : 404)
  user = null
  assert.equal((await ask()).status,404)
  assert.equal((await ask('bad')).status,404)
  assert.equal(calls, mode === 'all' ? 4 : 2)
}
await coverTest('casa')
await coverTest('all')

const time = 15
const scenes = ['The sail was gone.', 'A whistle sounded.', 'The light came back.']
const preview = { state:'ready', scenes }
// The first two are whole. The ending only begins.
const shown = [scenes[0], scenes[1], 'The light came…']
const photos = ['https://pictures.invalid/a','https://pictures.invalid/b','https://pictures.invalid/c']
const doorUI = ({lang='en', discounted=false, currency='usd', regra='filme', loaded=photos, ready=true, confirmed=true, texto=preview, enabled=true}={}) => {
  const pictureState = { cover:{title:'The lamp',seconds:time,poster:'https://pictures.invalid/first'}, loaded, photos:loaded, count:loaded.filter(Boolean).length }
  const mocks = {
    '@/components/InterfaceLanguage':{ useInterfaceLanguage:use=>lang==='he'&&!use?'en':lang },
    '@/lib/analytics': { trackEvent:()=>assert.fail('SSR cannot emit events') },
    '@/lib/growth/openFilmCheckout2312': { openFilmCheckout:()=>assert.fail('No automatic checkout') },
    './usePortaFotos2912':{usePortaFotos:()=>pictureState},
    '@/lib/credits/regraNaTela2701': {useRegraDaCompra:()=>regra},
    '@/lib/growth/useWelcome20Deadline': {useWelcome20OfferLive:()=>false},
    '@/components/pricing/StudioCheckoutPlanStep1012': {useStudioCheckoutPlanStep:()=>({panel:null})},
    '@/components/growth/useSameFilmQuote':{useSameFilmQuote:who=>{
      assert.equal(who,actor)
      return { ready, confirmed, currency, region:'standard', percentOff:discounted||0, january:discounted===50, remaining:()=>discounted?60000:0 }
    }},
  }
  mocks['@/components/billing/PayPalButton0101'] = ui('components/billing/PayPalButton0101.tsx', mocks)
  const PortaDoFilme = ui(src,mocks).default
  const real = ui('components/growth/ContinuacaoDoFilme.tsx', { './PortaDaConta2912': { usePortaDaConta: who => who === actor && enabled },
    './PortaDoFilme2912':{__esModule:true,default:PortaDoFilme} })
  const Card = ui('components/FilmReadyFullVersionUpsell.tsx', { ...mocks, '@/components/growth/ContinuacaoDoFilme':{
    __esModule:true, ...real, useContinuacao:(...args)=>({...real.useContinuacao(...args), ...texto}),
  }}).default
  return renderToStaticMarkup(React.createElement(Card,{videoId, actor, freeFilmSeconds:time,umaOferta:true}))
}
const off = doorUI({enabled:gate.portaDoFilmeAtiva(true,'off')})
assert.equal(off,doorUI({enabled:gate.portaDoFilmeAtiva(false,'casa')}))
assert.ok(off.includes('/api/film-complete/checkout?v='+videoId))
assert.match(off,/film15-continuation/)
assert.doesNotMatch(off,/pf-door|door=2912|pf-open/)
// O endereço com door=2912 digitado por um cliente não abre a porta: o servidor confere a conta antes de tudo.
assert.match((await import('node:fs')).readFileSync(new URL('../app/api/stripe/checkout/route.ts', import.meta.url), 'utf8'), /const doorFilm = filmCompleteIntent && [^\n]*'2912' && portaDoFilmeAtiva\(contaDaCasaExata\(user\.email\)\)/)
function dialog(markup) {
  assert.doesNotMatch(markup.split('<dialog')[0],/\/checkout\?/)
  const part = markup.match(/<dialog[\s\S]*?<\/dialog>/)?.[0]
  assert.ok(part)
  return part
}
function checkPurchase(markup, expected) {
  const inside = dialog(markup)
  assert.equal((inside.match(/<button /g)||[]).length,2,'close and one action')
  assert.equal((inside.match(/class="pf-pay"/g)||[]).length,1)
  assert.equal((inside.match(/<a /g)||[]).length,1)
  assert.ok(inside.includes('plans=1') && inside.includes(videoId))
  assert.ok(inside.includes('The lamp') && inside.includes('0:15'))
  assert.ok(inside.indexOf('pf-terms') < inside.indexOf('pf-pay'))
  for (const value of expected) assert.ok(inside.includes(value),value)
  return inside
}
const usd = prices.getTierPrice('starter','usd','standard')
const standard = portaMoney('usd',usd)
const first = percent => portaMoney('usd',monthlyFirstMonthMinor(usd,percent))
const plain = doorUI()
checkPurchase(plain,[...shown,'Film the rest · '+standard+' today','then '+standard+'/month','Cancel anytime. You keep your films.',prices.MONTHLY_REFUND_DAYS+' days'])
// The discount the server confirmed: thirty as usual, fifty in January 2027.
for (const percent of [30,50]) checkPurchase(doorUI({discounted:percent}),[first(percent)+' today','then '+standard+'/month'])
for(const regra of ['filme','segundo']) {
  const cost = secs => creditCostForDuration('cinematic_ai',true,secs,regra)
  const enough = creditosDoPlano('starter',regra) >= cost(FILM_COMPLETE_TARGET_SECONDS)+cost(FILME_PADRAO_15S_SEGUNDOS_0212)
  assert.ok(dialog(doorUI({regra})).includes(creditosDoPlano('starter',regra)+' credits every month. This film uses '+cost(FILM_COMPLETE_TARGET_SECONDS)+' of them.'))
  assert.equal(terms.portaOferta('usd','standard',0,regra).extra,enough)
}
const withRemaining = left => createOfflineLoader({mocks:{
  '@/lib/checkoutPricing':{...prices,getTierPrice:()=>1234},
  './filmCompleteCopy':{filmCompleteStarterNumbers:()=>({credits:1+left,cost:1})},
}})('lib/growth/portaOferta2912.ts')
const override = withRemaining(0)
assert.equal(override.portaOferta('usd','standard',30,'filme').first,monthlyFirstMonthMinor(1234,30))
assert.equal(override.portaOferta('usd','standard',0,'filme').extra,false,'never offer a second film without credits')
// The real Starter fits both films under both rules. With only the old minimum left, the rules must diverge.
const minimum = regra => creditCostForDuration('cinematic_ai', true, FILME_PADRAO_15S_SEGUNDOS_0212, regra)
const boundary = withRemaining(minimum('filme'))
assert.equal(boundary.portaOferta('usd','standard',0,'filme').extra,true)
assert.equal(boundary.portaOferta('usd','standard',0,'segundo').extra,false)
assert.equal(withRemaining(minimum('segundo')).portaOferta('usd','standard',0,'segundo').extra,true)
assert.throws(()=>checkPurchase(plain.replace('class="pf-pay"','class="pf-pay"></button><button class="pf-pay"'),[]))
assert.throws(()=>checkPurchase(plain.replaceAll(standard,'wrong'),[standard]))
for(const loaded of [[null,null,null],[photos[0],null,photos[2]]]){
  const part=checkPurchase(doorUI({loaded}),shown)
  assert.ok(!part.includes(scenes[2]), 'the ending stays for the film')
  assert.equal((part.match(/data-photo="false"/g)||[]).length,loaded.filter(p=>!p).length)
  assert.doesNotMatch(part,/src="null"|src=""/)
}
for (const options of [{ready:false,currency:null},{confirmed:false,discounted:true},{currency:null}]) {
  const part = checkPurchase(doorUI(options),['Film the rest · '+standard+'/month',portaCopy('en').final])
  assert.ok(!part.includes(first) && !part.includes('today'))
}
for(const state of ['writing','none']) {
  const part=checkPurchase(doorUI({texto:{state,scenes:[]}}),[standard])
  assert.doesNotMatch(part,/The sail was gone|pf-scenes/)
}
for (const lang of ['en','es','de','fr','it','ru','he','nl','pl','pt','ar','ur','hi','uk','id','vi','tr']) {
  const t=portaCopy(lang), html=doorUI({lang,discounted:true})
  checkPurchase(html,[t.film,t.keep,t.refund,t.pay,t.extra,'ui_lang='+lang])
  if(lang!=='en') assert.notEqual(t.pay,portaCopy('en').pay)
  assert.ok(html.includes('lang="'+lang+'" dir="'+(['he','ar','ur'].includes(lang)?'rtl':'ltr')+'"'))
}

for (const [from,to,options,expected] of [
  ['confirmed && quote.remaining()', 'quote.remaining()', {confirmed:false,discounted:true}, standard+'/month'],
  ["rtl ? 'rtl' : 'ltr'", "he ? 'rtl' : 'ltr'", {lang:'ar'}, 'dir="rtl"'],
]) {
  const original = compiled.get(src)
  const changed = read(src).replace(from,to)
  assert.notEqual(changed,read(src))
  compiled.set(src,ts.transpileModule(changed,{fileName:src,compilerOptions:{module:1,target:9,jsx:4,esModuleInterop:true}}).outputText)
  try { assert.throws(()=>assert.ok(doorUI(options).includes(expected)), {code:'ERR_ASSERTION'}) }
  finally { compiled.set(src,original) }
}

// Simulate each deadline including stalled response bodies and an old
// request that resolves after the next attempt has already succeeded.
async function previewTimeout(mode) {
  let now = 0, cursor = 0, lastDeps, cleanup, late, retried = false
  const slots = [], timers = new Map(), calls = []
  const hooks = {
    useState(initial) {
      const n = cursor++
      if (!(n in slots)) slots[n] = initial
      return [slots[n], update => { slots[n] = typeof update === 'function' ? update(slots[n]) : update }]
    },
    useEffect(fn, deps) {
      if (lastDeps && deps.every((value, i) => value === lastDeps[i])) return
      cleanup?.()
      lastDeps = deps
      cleanup = fn()
    },
  }
  const load = createOfflineLoader({
    mocks: { react: hooks, 'react/jsx-runtime': require('react/jsx-runtime'),
      './PortaDaConta2912': { usePortaDaConta: () => true }, './PortaDoFilme2912': {} },
    globals: { AbortController, Date: { now: () => now },
      setTimeout(fn, ms) { timers.set(fn, now + ms); return fn },
      clearTimeout(fn) { timers.delete(fn) },
      async fetch(url, opts) {
        assert.equal(url, '/api/film-complete/preview')
        assert.equal(JSON.parse(opts.body).videoId, videoId)
        calls.push(opts.signal)
        if (retried) return { ok:true, json:async () => preview }
        const hang = () => new Promise(resolve => { late = resolve })
        if (mode === 'hang') return hang()
        if (mode === 'error') throw Error('offline')
        if (mode === 'body') return { ok:true, json:hang }
        return { ok:true, json:async () => ({ state:'writing', retryUntilLeaseEnds:true }) }
      },
    },
  })
  const { useContinuacao } = load('components/growth/ContinuacaoDoFilme.tsx')
  function readState() { cursor = 0; return useContinuacao(videoId, 29, true, actor) }
  async function advance(end) {
    await new Promise(setImmediate)
    while (timers.size && Math.min(...timers.values()) <= end) {
      const [fn, at] = [...timers].sort((a,b) => a[1]-b[1])[0]
      now = at
      timers.delete(fn)
      fn()
      await new Promise(setImmediate)
    }
    now = end
  }
  readState()
  if (mode !== 'error') {
    await advance(129999)
    assert.equal(readState().state, 'writing')
  }
  await advance(mode === 'error' ? 0 : 130000)
  const failed = readState()
  const fallback = doorUI({ texto:failed, loaded:[] })
  const part = dialog(fallback)
  if (process.env.B3_SCENES && mode === 'hang') require('node:fs').writeFileSync(process.env.B3_SCENES, fallback)
  assert.match(part,/Try loading the scenes again/,mode)
  assert.doesNotMatch(part,/pf-writing/)
  assert.ok(part.includes('Film the rest · '+standard+' today'))
  assert.equal(calls.length,mode === 'writing' ? 26 : 1)
  assert.ok(calls.every(signal => signal.aborted))
  assert.equal(timers.size,0)
  retried = true
  failed.retry()
  readState()
  await advance(130001)
  late?.({ok:false})
  await advance(150000)
  assert.equal(readState().state,'ready')
  assert.equal(readState().retry,undefined)
  cleanup()
  assert.equal(timers.size,0)
}
for (const mode of ['hang','body','writing','error']) await previewTimeout(mode)
console.log('OK · preview deadline, fallback price, retry and late responses')

// Closing mid-request cannot send a delayed Stripe form or open the payment fallback.
for (const stage of ['save','head']) {
  const signal = new AbortController(), calls=[]
  let release
  const browser = { location:{href:'https://test.invalid/library',origin:'https://test.invalid',pathname:'/library',assign:()=>calls.push('redirect')},
    setTimeout:()=>1,clearTimeout(){},addEventListener(){},removeEventListener(){} }
  const load=createOfflineLoader({globals:{window:browser,navigator:{},AbortController,
    document:{documentElement:{dataset:{}},createElement(){calls.push('form');throw Error('after close')}},
    fetch:async (url,options)=>{
      const here=options.method==='HEAD'?'head':'save'
      calls.push(here)
      if(here===stage) await new Promise(ok=>{release=ok})
      return {ok:true,json:()=>({url:'/api/stripe/checkout?door=2912'})}
    },
  }})
  const launch=load('lib/growth/openFilmCheckout2312.ts').openFilmCheckout('/api/film-complete/checkout?v='+videoId,signal.signal)
  await new Promise(setImmediate)
  assert.ok(release)
  signal.abort()
  release()
  await launch
  await new Promise(setImmediate)
  assert.deepEqual(calls,stage==='save'?['save']:['save','head'])
}

// One length, one answer: the offer and the next scenes read 34.6 s as 35 s, on the page and on the server.
async function wholeSeconds(seconds, source) {
  let asked = 0, written = 0
  const load = createOfflineLoader({source,mocks:{
    react:{...React,useState:value=>[value,()=>{}],useEffect:fn=>{fn()}},'react/jsx-runtime':require('react/jsx-runtime'),
    './PortaDaConta2912':{usePortaDaConta:()=>true},'./PortaDoFilme2912':{},'@/lib/analytics':{},'@/lib/growth/useMrrVisible':{},'@/components/pricing/usePrimeiroMes':{},
  },globals:{AbortController,setTimeout:()=>0,clearTimeout(){},fetch:async()=>{asked++;return {ok:false}}}})
  load('components/growth/ContinuacaoDoFilme.tsx').useContinuacao(videoId,seconds,true,actor)
  const server = world()
  server.tables.videos[0].duration = seconds
  await server.load('lib/filmComplete/continuacaoServer2412.ts').continuacaoDoFilme(server.db,USER,VIDEO,
    {now:()=>server.now,write:async()=>{written++;return ''},allowed:async()=>true,record:async()=>{}})
  return [load('lib/growth/filmReady60s.ts').film60UpsellEligible({plan:'free',hasPaid:false,quality:'cinematic_ai',seconds,delivered:true}),
    load('components/premiere/FilmDeliveryPlanOffer.tsx').decideFilmDeliveryOffer({delivered:true,confirmedFree:true,activePlan:false,
      finishedSeconds:seconds,fullVersionEligible:true})==='full_version', asked===1, written>0]
}
for (const [seconds,short] of [[34,true],[34.4,true],[34.6,false],[35,false]]) assert.deepEqual(await wholeSeconds(seconds),Array(4).fill(short),String(seconds))
for (const [file,from] of [['lib/growth/filmReady60s.ts','Math.round(input.seconds)'],
  ['components/premiere/FilmDeliveryPlanOffer.tsx','Math.round(evidence.finishedSeconds ?? 0)'],
  ['components/growth/ContinuacaoDoFilme.tsx','Math.round(freeSeconds ?? 0)']]) {
  assert.ok(read(file).includes(from))
  assert.notDeepEqual(await wholeSeconds(34.6,(path,text)=>path===file?text.replace(from,from.slice(10)):text),Array(4).fill(false),file)
}
console.log('OK · card, off, cover owner, one action, server prices, credits, 17 languages, fallback and dismissal')
await fotos()
await checkout()
await painel()

// Two taps in the same instant are one checkout. Closing the door calls it off, also while the payment page is being prepared.
async function oneTap(source) {
  const dialog = {open:false,showModal(){this.open=true},focus(){},
    close(){this.open=false;t.um((_,type)=>type==='dialog','door').props.onClose()}}
  const t = abrir({comoNoNavegador:true,elemento:type=>type==='dialog'?dialog:{focus(){}},
    fontes:{'components/billing/PayPalButton0101.tsx':'export const usePayPalScreen=()=>null, PayPalNotice=()=>null',
      'components/growth/usePortaFotos2912.ts':'export const usePortaFotos = () => ({ card:{current:null}, markSeen(){}, photos:[], loaded:[], count:0 })',
      ...(source?{[src]:source}:{})}})
  const requests = [], listeners = {}
  Object.assign(window,{setTimeout:(...args)=>setTimeout(...args).unref(),clearTimeout,addEventListener:(name,fn)=>{listeners[name]=fn},
    location:{href:'https://test.invalid/library',origin:'https://test.invalid',pathname:'/library',assign:()=>assert.fail('left the page')}})
  document.createElement = () => assert.fail('sent the form')
  globalThis.fetch = (url,{method='GET',signal}) => new Promise((answer,fail)=>{
    signal.addEventListener('abort',()=>fail(Error('called off')))
    requests.push({method,signal,answer})
  })
  const part = name => t.um(p=>p.className===name,name).props
  const taps = () => t.log.events.filter(([name])=>name==='film15_door_pay_clicked').length
  async function pay() {
    if (!dialog.open) part('pf-open').onClick()
    await t.assentar()
    const {disabled,onClick} = part('pf-pay')
    assert.equal(disabled,false)
    onClick()
    onClick()
    await t.assentar()
    return requests.at(-1)
  }
  const saved = {ok:true,json:async()=>({url:'/api/stripe/checkout?door=2912'})}
  await t.montar(React.createElement(t.m(src.slice(0,-4)).default,{videoId,seconds:time,texto:preview,regra:'filme',afterCheckout:false,title:'',button:'',
    quote:{ready:true,confirmed:true,currency:'usd',region:'standard',remaining:()=>0,retry(){}}}))
  try {
    const first = await pay()
    assert.deepEqual([taps(),requests.length],[1,1],'one tap')
    part('pf-close').onClick()
    assert.ok(first.signal.aborted,'closed while saving')
    ;(await pay()).answer(saved)
    await t.assentar()
    const head = requests.at(-1)
    assert.equal(head.method,'HEAD')
    part('pf-close').onClick()
    assert.ok(head.signal.aborted,'closed while preparing')
    ;(await pay()).answer({ok:false,status:500})
    await t.assentar()
    await pay()
    assert.deepEqual([taps(),requests.length],[4,5],'a failed save can be tried again')
    listeners.pageshow({persisted:true})
    await t.assentar()
    await pay()
    assert.equal(taps(),5,'back from the payment page')
  } finally { await t.desmontar() }
}
await oneTap()
for (const [from,to] of [['request.current || opened','paying || opened'],['else reset.current =','else request.current = null, reset.current ='],
  ['        stopCheckout()\n','        setPaying(false)\n'],['if (event.persisted) stopCheckout()','setPaying(false)']]) {
  assert.equal(read(src).split(from).length,2,from)
  await assert.rejects(oneTap(read(src).replace(from,to)),{code:'ERR_ASSERTION'},from)
}
console.log('OK · one tap, one checkout, called off on close, retry after a failure and after coming back')
console.log('OK · PORTA_DO_FILME_2912 = ' + gate.PORTA_DO_FILME_2912 + ' · offline')
