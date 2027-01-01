// Public-page contracts. No vendor, account, database or outbound HTTP calls.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from '../scripts/gpt24h-offline-support.mjs'

const stub = { __esModule: true, default: () => null }
const mocks = Object.fromEntries(['Footer', 'AgencyVolumeBridge', 'ExitIntentOffer', 'StickyFreeShortCTA',
  'Kineo1RetiredNotice', 'PaidSeedanceBridge', 'ScriptToSeedanceBridge', 'BuyCreatorCta', 'NicheHouseFilm',
  'GeoRodada3Sections', 'seo/BuyerRelatedLinks', 'SiteSettingsMenu', 'LiveStatsBadge'].map(name => ['components/' + name + '.tsx', stub]))
mocks['lib/scriptLibrary.ts'] = { SCRIPT_VERTICAL_SLUGS: [] }
mocks['lib/analytics.ts'] = { trackEvent() { throw Error('Unexpected tracking') } }
mocks['lib/supabase/client.ts'] = { createClient() { throw Error('Unexpected auth') } }
mocks['components/OrganicCtaLink.tsx'] = { __esModule: true, default: ({ href, children, className }) => React.createElement('a', {href, className}, children) }
mocks['components/seo/PaginaClara.tsx'] = { PaginaClaraTopo: stub.default, PaginaClaraCards: stub.default, PaginaClaraVitrine: stub.default }
const file = 'lib/gptHandoff.ts'
const replacements = { [file]: source(file).replace("import { createHash } from 'node:crypto'", "const createHash = () => { throw Error('Unexpected hash') }") }
const pages = {
  cartoon: ['app/free-ai-shorts/[niche]/page.tsx', {niche: 'cartoon'}],
  shorts: ['app/text-to-video-shorts/page.tsx', {}],
  script: ['app/ai-video-generator/for/[slug]/page.tsx', {slug: 'text-to-video'}],
  switch: ['app/vs/invideo-alternatives-faceless-shorts/page.tsx', {}],
  store: ['app/ads/for/[segment]/page.tsx', {segment: 'online-stores'}],
}
function render(load, [path, params]) {
  return renderToStaticMarkup(React.createElement(load(path).default, {params}))
}
const load = offlineModules({ mocks, replacements })

const html = Object.fromEntries(Object.entries(pages).map(([key, args]) => [key, render(load, args)]))
const engine = load('lib/credits/vitrine2701.ts')
const cost = seconds => engine.creditCostForDuration('cinematic_ai', true, seconds)
const { TIER_CREDITS } = engine
for (const [key, value] of Object.entries(html)) {
  assert.equal(value.match(/<h1\b/g)?.length, 1, key)
  assert.doesNotMatch(value, /\[CONFIRMAR\]/)
  for (const m of value.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1])
}
assert.ok(html.cartoon.includes('Four 35-second Standard episodes use ' + 4 * cost(35) + ' paid credits'))
assert.ok(html.cartoon.includes('Character details can vary') && html.cartoon.includes('id="niche-cartoon-idea"') && html.cartoon.includes('>Generate video<'))
// The first screen keeps one title, one line, the idea box and its button; the weekly plan comes right after it.
assert.ok(html.cartoon.indexOf('Planning a weekly') > html.cartoon.indexOf('<textarea'))
assert.ok(html.shorts.includes('Four 15-second Standard Shorts use ' + 4 * cost(15) + ' credits'))
assert.ok(html.shorts.includes('Starter includes ' + TIER_CREDITS.starter + ' credits a month.'))
assert.equal(load('lib/growth/pricingPlanChoiceAttribution.ts').pricingBillingHandoff({}).initialBilling, 'monthly')
assert.equal(html.shorts.match(/<a [^>]*data-kineo="hero-pricing-shortcut"/g)?.length, 1)
assert.ok(html.shorts.indexOf('<a href="/pricing" data-kineo="hero-pricing-shortcut"') > html.shorts.indexOf('type="submit"'))
assert.ok(html.script.includes('Use my script') && html.script.includes('Already have a ChatGPT script?'))
assert.ok(html.switch.includes('does not import InVideo project files') && html.switch.includes('faceless Shorts'))
assert.ok(html.switch.includes(load('lib/seo/buyerQuestions2111.ts').buyerBatch2('invideo').answer))
assert.ok(html.store.includes('Voiceover is optional') && html.store.includes('Make your ad'))
for (const [page, target] of [['store','cost-heading'], ['cartoon','cartoon-plans'], ['switch','comparison-heading']]) {
  assert.equal(html[page].includes('href="#'+target+'"'), page !== 'cartoon')
  assert.equal(html[page].split('id="'+target+'"').length, 2)
}
for (const enabled of ['false', 'true']) {
  const variant = offlineModules({ mocks, replacements, globals: {process: {env: {NODE_ENV:'production', KLING4_PAID_LIVE:enabled}}} })
  const store = render(variant, pages.store)
  const guide = variant('lib/growth/adsStoreGuide.ts')
  const data = guide.storeCostRows()
  assert.equal(guide.storeGuideSummary().length, 3)
  for (const line of guide.storeGuideSummary()) assert.ok(store.includes(line))
  assert.equal(store.includes('A zero means'), data.some(row => row.adsPerMonth === 0))
  for (const row of data) assert.ok(store.includes('<td>'+row.adsPerMonth+'</td><td>'+row.perAd+'</td>'))
}
assert.ok(render(load, [pages.script[0],{slug:'story-videos'}]).includes('>Use my script<'))
for (const [page, param, absent] of [['script',{slug:'instagram-reels'},'Use my script'], ['store',{segment:'restaurants'},'cost-heading'], ['cartoon',{niche:'horror'},'nc-budget']]) {
  assert.ok(!render(load, [pages[page][0],param]).includes(absent))
}
const {acquisitionSource} = load('lib/acquisitionSource.ts')
for (const args of [{referrer:'https://chatgpt.com/'}, {referrer:'https://chat.openai.com/'}, {utmSource:'chatgpt.com'}]) {
  assert.equal(acquisitionSource(args), 'chatgpt')
}
assert.equal(acquisitionSource({}), 'direct')
assert.notEqual(acquisitionSource({referrer:'https://example.com/?via=chatgpt.com'}), 'chatgpt')
console.log('PASS five public pages, anchors, both ad cost settings, three unrelated pages and five attribution cases')

// Drive the actual handlers and draft storage with local, per-test browser state.
const form = 'components/seo/ArrivalIdeaForm.tsx'
const cartoon = 'app/free-ai-shorts/[niche]/CartoonLandingOffer.tsx'
async function mount(path, props, geo, blocked = false) {
  const states = [], effects = [], visits = [], events = []
  let cursor = 0, ready = false
  const hooks = {
    createContext: React.createContext, useContext: context => context._currentValue,
    useState(initial) {
      const i = cursor++
      if (!(i in states)) states[i] = initial
      return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value }]
    },
    useRef: value => ({ current: value }),
    useEffect: effect => { if (!ready) effects.push(effect) },
  }
  const storage = () => {
    const map = new Map()
    return {getItem:k=>map.get(k) ?? null, setItem(k,v){ if (blocked) throw Error('storage unavailable'); map.set(k,v) }, removeItem:k=>map.delete(k)}
  }
  const modules = offlineModules({
    replacements: {...replacements, ...Object.fromEntries([path,'lib/create/useTextoPublico.ts','components/seo/ScriptEntry.tsx','lib/credits/regraNaTela2701.ts'].map(file => [file, source(file).replace("from 'react'", "from '@/test-hooks'")]))},
    mocks: { ...mocks, 'test-hooks.tsx':hooks, 'components/AccountActorContext.ts':{useAccountActor:()=>null},
      'lib/analytics.ts':{editorSignupAttribution:()=>new URLSearchParams('utm_source=chatgpt.com'),trackEvent:(name,data)=>events.push({name,data})} },
    globals: {
      AbortController, crypto, sessionStorage:storage(), localStorage:storage(),
      setTimeout, clearTimeout, window:{addEventListener(){}, removeEventListener(){}, location:{ pathname:'/test', assign:url=>visits.push(new URL(url, 'https://example.invalid')) }},
      fetch: async url => { assert.equal(url,'/api/geo'); return {ok:!!geo, json:async()=>geo} },
    },
  })
  function draw() { cursor = 0; return modules(path).default(props) }
  const ssr = renderToStaticMarkup(draw())
  ready = true
  effects.forEach(fn=>fn())
  await new Promise(resolve=>setImmediate(resolve))
  function find(test) {
    function match(node) {
      if (!React.isValidElement(node)) return
      if (test(node)) return node
      return React.Children.toArray(node.props.children).map(match).find(Boolean)
    }
    const result = match(draw())
    assert.ok(result,'Missing '+test)
    return result.props
  }
  return { modules, ssr, events, visits, find, html:()=>renderToStaticMarkup(draw()) }
}

const event = {preventDefault(){}}
const words = 'The lighthouse blinked twice. I blinked back.'
const props = {example:'A lighthouse', scriptExample:'Watch this light!', campaign:'intent_text-to-video', scriptShortcut:true}
for (const edited of [true,false]) {
  const tab = await mount(form, props)
  const box = () => tab.find(n=>n.type==='textarea')
  const mode = title => tab.find(n=>n.type==='button' && n.props.children===title).onClick()
  if (edited) box().onChange({target:{value:words}})
  mode('Use my script')
  assert.equal(box().value, edited ? words : '')
  if (!edited) {
    tab.find(n=>n.type==='form').onSubmit(event)
    assert.equal(tab.visits.length,0)
    mode('Use example')
    assert.equal(box().value, props.scriptExample)
    box().onChange({target:{value:words}})
  }
  mode('Story idea')
  mode('Use my script')
  assert.equal(box().value, words)
  tab.find(n=>n.type==='form').onSubmit(event)
  const url=tab.visits[0]
  assert.equal(url.pathname,'/create/film')
  assert.equal(url.searchParams.get('intent_campaign'),props.campaign)
  assert.equal(url.searchParams.get('utm_source'),'chatgpt.com')
  const draft=tab.modules('lib/create/publicEditor.ts').restoreFilm(url.searchParams.get('draft'))
  assert.equal(draft.text,words)
  assert.equal(draft.verbatim,true)
  assert.ok(!url.href.includes('lighthouse') && !JSON.stringify(tab.events).includes('lighthouse'))
}
console.log('PASS entering a script, blank input, example, edits across modes, private exact draft and source')

const cartoonProps = {ideas:['One lantern'],example:{id:'raposa-lanterna',title:'Lumi',video:'/fox.mp4',poster:'/fox.webp'}}
for (const [currency, eligible] of [['usd',true],['usd',false],['brl',true],['brl',false],[null,null]]) {
  const geo = currency && {settlement_currency:currency, first_film_country_eligible:eligible}
  const tab = await mount(cartoon,cartoonProps,geo)
  assert.ok(tab.ssr.includes('data-country-offer="unknown"'))
  assert.doesNotMatch(tab.ssr,/(USD|BRL)\/month/)
  assert.equal(tab.html().includes('Make my free cartoon-style film'),eligible===true)
  if (currency) assert.equal(tab.html().split(currency.toUpperCase()+'/month').length,3)
  else assert.doesNotMatch(tab.html(),/(USD|BRL)\/month/)
  tab.find(n=>n.type==='textarea').onChange({currentTarget:{value:words}})
  for (const [index,tier,position] of [[0,'starter','secondary'],[1,'basic','series']]) {
    const link=tab.find(n=>n.props.className==='nc-budget').children[index].props
    link.onClick(event)
    const url=tab.visits.at(-1)
    assert.equal(url.pathname,'/pricing')
    assert.equal(url.searchParams.get('tier'),currency?tier:null)
    assert.equal(new URL(link.href, url).searchParams.get('tier'),currency?tier:null)
    assert.equal(url.searchParams.get('from'),'cartoon')
    assert.equal(url.searchParams.get('billing'),'monthly')
    assert.equal(url.searchParams.get('utm_source'),'chatgpt.com')
    assert.equal(url.searchParams.get('intent_campaign'),'push63_niche_cartoon')
    assert.equal(tab.events.at(-1).data.cta_position,position)
    assert.ok(!url.href.includes('lighthouse') && !JSON.stringify(tab.events).includes('lighthouse'))
    const storage=tab.modules('lib/kidsCartoon/cartoonReturnDraft.ts')
    const id=url.searchParams.get('draft')
    const draft=storage.readCartoonReturn(id,null)
    assert.equal(draft.idea,words)
    assert.ok(TIER_CREDITS[tier] >= cost(draft.duration)*(index===0?1:4))
    assert.equal(storage.readCartoonReturn(id,'different-user'),null)
  }
}
for (const [path,settings] of [[cartoon,cartoonProps],[form,props]]) {
  const tab=await mount(path,settings,null,true)
  const box = () => tab.find(n=>n.type==='textarea')
  box().onChange({target:{value:words},currentTarget:{value:words}})
  if(path===form) tab.find(n=>n.type==='form').onSubmit(event)
  else tab.find(n=>n.props.className==='nc-budget').children[1].props.onClick(event)
  assert.equal(tab.visits.length,0)
  assert.equal(box().value,words)
  assert.match(tab.html(),/role="alert"/)
}
console.log('PASS 10 plan handoffs with simulated geography and isolated drafts, blocked storage in both editors')
