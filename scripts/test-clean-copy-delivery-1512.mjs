// Offline. Exercise the actual offer slot, Stripe cancel target and RLS
// page with account-scoped fixtures. Never open a payment session.
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import assert from 'node:assert/strict'
const read = path => readFileSync(path, 'utf8').replace(/\r/g,'')
const compile = code => ts.transpileModule(code, { fileName:'fixture.tsx',
  compilerOptions:{module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2021, jsx:ts.JsxEmit.ReactJSX} }).outputText
const jsx = (type,props,key) => ({type,props,key})
const filmId = '00000000-2222-4333-8444-555555555555'
const actor = 'fixture-owner'
const checkout = read('app/api/stripe/checkout/route.ts')
const cancel = checkout.slice(checkout.indexOf('if (copiaLimpa0712?.ok && tier'), checkout.indexOf('// Apply last: promotion/intro branches cannot discard'))
assert.ok(cancel.includes('resumeFilm'))
const back = options => {
  const sessionParams = {cancel_url:'/ordinary', success_url:'/success'}
  runInNewContext(compile(cancel), {URLSearchParams, sessionParams, tier:'starter', intentCampaign:'demo',
    isAnnual:false, wantsTrial:false, filmCompleteIntent:null, checkoutRecovery:false, rawPromo:null,
    promisedPublicPromo:null, privatePackPromo:false, appUrl:'https://fixture.invalid',
    copiaLimpa0712:{ok:true,videoId:filmId},...options})
  assert.equal(sessionParams.success_url,'/success')
  return sessionParams.cancel_url
}
const url = new URL(back())
assert.equal(url.pathname,'/studio/film-ready')
assert.deepEqual([...url.searchParams],[['v',filmId],['cancelled','wm'],['intent_campaign','demo']])
for (const opts of [{tier:'basic'},{isAnnual:true},{wantsTrial:true},{checkoutRecovery:true},{rawPromo:'promo'},
  {promisedPublicPromo:true},{privatePackPromo:true},{filmCompleteIntent:{}},{copiaLimpa0712:null},{copiaLimpa0712:{ok:false}}])
  assert.equal(back(opts),'/ordinary')
const generator = read('app/(dashboard)/generate/GenerateClient.tsx')
const slot = generator.slice(generator.indexOf('const readyOfferForFilm ='),generator.indexOf('// Aguarde a recuperação do filme em curso e o saldo do pacote.'))
assert.ok(slot.includes('ordinaryOffer') && generator.includes('followUp={<>{readyOfferForFilm('))
const offer = opts => {
  const exports = {}
  runInNewContext(compile(slot+'\nexport const render = readyOfferForFilm("old")'), {
    exports, require:()=>({jsx,jsxs:jsx}), SameFilmDownloadOffer:'same',READY_CARD_2312:'same_film',sameFilmEligible:true,
    publicVideoId:filmId, initialUserId:actor, playerFailed:false, fullVersionOfferEligible:true, capacityLocale:'pt',
    intentCampaign:'demo', sameFilmImpression:{current:null}, postFilmPlans:true,sameFilmRequested:false,readyEpisode:null, ...opts })
  return exports.render
}
assert.equal(offer().type,'same')
assert.equal(offer({READY_CARD_2312:'full_version'}),'old')
assert.equal(offer().props.fallback,'old')
assert.equal(offer({sameFilmRequested:true}).props.fallback,undefined)
for (const opts of [{playerFailed:true},{sameFilmEligible:false},{publicVideoId:null},{fullVersionOfferEligible:false}])
  assert.equal(offer(opts),'old')

const page = read('app/(dashboard)/studio/film-ready/page.tsx')
const fixture = {id:filmId,user_id:actor,status:'completed',video_url:'https://fixture.invalid/marked.mp4',duration:15}
async function render({ user={id:actor}, row=fixture, plan='free', paid=false, country='BR', query={}, release=true }={}) {
  const exports = {}
  const db = {
    auth: {getUser:async()=>({data:{user}})},
    from(table) {
      const data = table==='videos'?row:{id:actor,plan,has_paid:paid}
      const filters = []
      return {select(cols){assert.doesNotMatch(cols,/clean|private|token/);return this},
        eq(key,value){filters.push([key,value]);return this},
        async maybeSingle(){return {data:filters.every(([k,v])=>data[k]===v)?data:null}}}
    }
  }
  const libraries = new Map(Object.entries({
    'react/jsx-runtime':{jsx,jsxs:jsx},'next/navigation':{redirect:x=>{throw Error(x)}}, 'next/headers':{headers:()=>({})},
    '@/lib/freeFilmPolicy':{paisDoRequest:()=>country,paisDaListaConfirmado:c=>c==='BR'},
    '@/lib/internalAccounts':{contaDaCasaExata:()=>false}, '@/lib/growth/ofertaMesmoFilme0712':{sameFilmReleased:()=>release},
    '@/lib/supabase/server':{createClient:()=>db}, '@/lib/growth/emailFilmePronto':{videoIdValido:v=>v===filmId,emailFilmeOrigemValida:()=>null},
    '@/lib/growth/ofertaDaRevelacao0912':{ofertaDaRevelacao:()=> 'full_version'},
    '@/lib/growth/filmeProntoAviso0912':{REVELACAO_PATH:'/studio/film-ready'}, './FilmReadyReveal':{default:'ready'}
  }))
  runInNewContext(compile(page), {exports, URLSearchParams,require:id=>{assert.ok(libraries.has(id),id);return libraries.get(id)}})
  return (await exports.default({searchParams:{...Object.fromEntries(url.searchParams),...query}})).props
}
const owner=await render()
assert.equal(owner.retryOwner,actor)
assert.equal(owner.film.id,filmId)
assert.equal(owner.campaign,'demo')
assert.equal(owner.oferta,'none')
assert.equal((await render({query:{intent_campaign:'x&url=https'}})).campaign,null)
for (const opts of [{user:{id:'other'}},{row:{...fixture,status:'rendering'}},{row:{...fixture,video_url:null}},{query:{v:'bad'}}]){
  const view=await render(opts);assert.equal(view.film,null);assert.equal(view.retryOwner,null)
}
for (const opts of [{paid:true},{paid:null},{country:null},{plan:'pro'},{release:false},{query:{cancelled:'other'}}])
  assert.equal((await render(opts)).retryOwner,null)
const original=await render({query:{cancelled:undefined}})
assert.equal(original.oferta,'full_version')
await assert.rejects(render({user:null}),/\/login\?redirect=.*%2Fstudio%2Ffilm-ready.*cancelled%3Dwm/)
console.log('OK · delivery, cancel, normal fallback, campaign, login, verified owner, free plan, availability')
