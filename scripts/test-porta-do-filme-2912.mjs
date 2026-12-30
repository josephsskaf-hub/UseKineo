// Offline. The provider, Supabase, browser and Stripe boundaries have no network or credentials.
// node scripts/test-porta-do-filme-2912.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import React from 'react'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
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
      return { ready, confirmed, currency, region:'standard', remaining:()=>discounted?60000:0 }
    }},
  }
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
const first = portaMoney('usd',monthlyFirstMonthMinor(usd))
const plain = doorUI()
checkPurchase(plain,[...scenes,'Film the rest · '+standard+' today','then '+standard+'/month','Cancel anytime. You keep your films.',prices.MONTHLY_REFUND_DAYS+' days'])
checkPurchase(doorUI({discounted:true}),[first+' today','then '+standard+'/month'])
for(const regra of ['filme','segundo']) {
  const cost = secs => creditCostForDuration('cinematic_ai',true,secs,regra)
  const enough = creditosDoPlano('starter',regra) >= cost(FILM_COMPLETE_TARGET_SECONDS)+cost(FILME_PADRAO_15S_SEGUNDOS_0212)
  assert.equal(terms.portaOferta('usd','standard',false,regra).extra,enough)
}
const withRemaining = left => createOfflineLoader({mocks:{
  '@/lib/checkoutPricing':{...prices,getTierPrice:()=>1234},
  './filmCompleteCopy':{filmCompleteStarterNumbers:()=>({credits:1+left,cost:1})},
}})('lib/growth/portaOferta2912.ts')
const override = withRemaining(0)
assert.equal(override.portaOferta('usd','standard',true,'filme').first,monthlyFirstMonthMinor(1234))
assert.equal(override.portaOferta('usd','standard',false,'filme').extra,false,'never offer a second film without credits')
// The real Starter fits both films under both rules. With only the old minimum left, the rules must diverge.
const minimum = regra => creditCostForDuration('cinematic_ai', true, FILME_PADRAO_15S_SEGUNDOS_0212, regra)
const boundary = withRemaining(minimum('filme'))
assert.equal(boundary.portaOferta('usd','standard',false,'filme').extra,true)
assert.equal(boundary.portaOferta('usd','standard',false,'segundo').extra,false)
assert.equal(withRemaining(minimum('segundo')).portaOferta('usd','standard',false,'segundo').extra,true)
assert.throws(()=>checkPurchase(plain.replace('class="pf-pay"','class="pf-pay"></button><button class="pf-pay"'),[]))
assert.throws(()=>checkPurchase(plain.replaceAll(standard,'wrong'),[standard]))
for(const loaded of [[null,null,null],[photos[0],null,photos[2]]]){
  const part=checkPurchase(doorUI({loaded}),scenes)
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
    await advance(11999)
    assert.equal(readState().state, 'writing')
  }
  await advance(mode === 'error' ? 0 : 12000)
  const failed = readState()
  const fallback = doorUI({ texto:failed, loaded:[] })
  const part = dialog(fallback)
  if (process.env.B3_SCENES && mode === 'hang') require('node:fs').writeFileSync(process.env.B3_SCENES, fallback)
  assert.match(part,/Try loading the scenes again/,mode)
  assert.doesNotMatch(part,/pf-writing/)
  assert.ok(part.includes('Film the rest · '+standard+' today'))
  assert.equal(calls.length,mode === 'writing' ? 3 : 1)
  assert.ok(calls.every(signal => signal.aborted))
  assert.equal(timers.size,0)
  retried = true
  failed.retry()
  readState()
  await advance(12001)
  late?.({ok:false})
  await advance(25000)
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
console.log('OK · card, off, cover owner, one action, server prices, credits, 17 languages, fallback and dismissal')
await fotos()
await checkout()
await painel()
console.log('OK · PORTA_DO_FILME_2912 = ' + gate.PORTA_DO_FILME_2912 + ' · offline')
