import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const file = 'app/(dashboard)/generate/GenerateClient.tsx'
const code = fs.readFileSync(file, 'utf8')
const ast = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
function find(root, predicate) {
  if (predicate(root)) return root
  return ts.forEachChild(root, node => find(node, predicate))
}
const named = name => find(ast, node => ts.isFunctionDeclaration(node) && node.name?.text === name)
const upgrade = find(ast, n => ts.isJsxSelfClosingElement(n) && n.tagName.getText() === 'UpgradeModal')
const checkout = upgrade.attributes.properties.find(n => n.name?.text === 'onUpgrade').initializer.expression
const wall = named('openOutOfCreditsModal')
const jsx = find(named('UpgradeModal'), n => ts.isIfStatement(n) && n.expression.getText().includes('&& episodeOffer &&'))
const component = fs.readFileSync('components/offers/ContinuationCreditModal.tsx', 'utf8')
const choicePath = 'lib/offers/continuationEpisodeChoice.ts'
const flag = 'CONTINUATION_CREDIT_MODAL_0612'
const studioFlag = 'PAREDE_EPISODIO_0712'
const owner = 'local-owner'
const parent = 'f4c7d4da-bddd-4779-b120-0144d0552eb1'
const title = 'The fourth flash'
const script = 'Mara watches a fourth flash.\nA boat knocks against the pier.'
const prompt = 'Continue the film. ' + script
const film = { id: parent, owner, title: 'Three flashes', video: 'https://fixture.invalid/owned.mp4', poster: null }
const storage = () => {
  const data = new Map()
  return { get length() { return data.size }, key: n => [...data.keys()][n], getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) }
}
const preset = { actor: owner, parent, prompt, reason: 'trial_ended', neverPaid: true, subscriber: false, freeFilm: false, cost: 10, balance: 0, starterEngine: true }
const getters = { react: {}, '@/lib/analytics': { trackEvent() {} } }
const getOffline = (legacy, mutation, studio) => {
  const session = storage(), local = storage()
  let response
  const l = createOfflineLoader({ mocks: getters, globals: { localStorage: local, sessionStorage: session, AbortSignal,
    fetch: async () => ({ ok: true, json: async () => response }) }, source(path, source) {
    if (studio && path === choicePath) source = source.replace(studioFlag + ' = false', studioFlag + ' = true')
    if (legacy && path === choicePath) source = source.replace(flag + ' = false', flag + ' = true')
    if (mutation?.file === path) {
      assert.ok(source.includes(mutation.from), 'missing mutation site: ' + mutation.from)
      return source.replace(mutation.from, mutation.to)
    }
    return source
  } })
  return { l, session, response: r => { response = r } }
}
const fromSource = (source, args, sandbox) => {
  const js = ts.transpileModule(source, {compilerOptions: {jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022}}).outputText
  return vm.runInNewContext(js + '\n' + args, sandbox, {timeout: 1500})
}

async function run(legacy, mutation, studio = false) {
  const live = legacy || studio
  const offered = studio ? 'selected_episode_studio_0712' : 'selected_episode_0612'
  const world = getOffline(legacy, mutation, studio)
  const receipt = world.l('@/' + choicePath)
  const products = world.l('@/lib/offers/continuationCreditModal')
  const next = world.l('@/lib/proximoEpisodioCliente')
  const links = world.l('@/lib/proximoEpisodioLink')
  const quote = world.l('@/lib/checkoutPricing')
  const settle = world.l('@/lib/settlementCurrency')
  const preview = world.l('@/lib/retomadaDaPrevia')
  const url = '/studio?' + new URLSearchParams({ series_parent: parent, continuation_source: links.NEXT_EPISODE_SOURCE, prompt })
  const request = {surface:'done_screen_top', videoId:parent, fallbackHref:'/studio', completedParent:film,
    episodio:{title, script}, navegar: () => {}}
  const read = changes => products.selectedEpisodeOffer({...preset, ...changes})
  assert.equal(read({}), null, 'URL alone')
  for (const response of [{studioHref:url, usedEpisode:false}, {studioHref:url, usedEpisode:true, episodeOffTopic:true},
    {studioHref:url.replace('next_episode_button','other'), usedEpisode:true}]) {
    world.response(response)
    await next.abrirProximoEpisodio(request)
    assert.equal(read({}), null, 'fallback is not a selection')
  }
  world.response({studioHref:url, usedEpisode:true})
  assert.equal(await next.abrirProximoEpisodio(request), url)
  assert.equal(receipt.CONTINUATION_CREDIT_MODAL_0612, legacy, 'legacy default')
  assert.equal(receipt.PAREDE_EPISODIO_0712, studio, 'studio default')
  if (!live) { assert.equal(read({}),null,'OFF receipt'); assert.equal(world.session.length,0,'OFF writes nothing') }
  for (const reason of ['trial_ended','credits','creator','trial_stalled','trial_spent'])
    assert.equal(read({reason})?.episode.script ?? null, (legacy || (studio && reason === 'trial_ended')) ? script : null, 'verified selection: ' + reason)
  if (live) {
    for (const [label, change] of Object.entries({wrongOwner:{actor:'second'},wrongParent:{parent:'second'},changedScript:{prompt:prompt+'!'},
      free:{freeFilm:true},paid:{subscriber:true},unconfirmed:{neverPaid:false},balanceUnknown:{balance:null},
      costly:{cost:quote.TIER_CREDITS.starter+1},studio:{reason:'studio'},footage:{reason:'footage'}}))
      assert.equal(read(change),null,label)
  }
  if (studio) {
    const edited = prompt + '\n“Stay here.”'
    assert.equal(read({prompt:edited, originalText:prompt})?.episode.script, edited)
    assert.equal(read({prompt:edited, originalText:'another choice'}), null)
    assert.equal(read({prompt:edited, originalText:prompt, actor:'other'}), null)
    assert.equal(read({reason:'credits', balance:preset.cost}) !== null, legacy, 'other credit walls stay with their original flag')
    assert.equal(read({reason:'creator'}) !== null, legacy, 'other engine walls stay with their original flag')
  }
  const actions = [], events = []
  const { firstFilmRenderHoldsCreditsWall } = world.l('@/lib/growth/firstFilmReadyGate1012')
  // 22/12: a tela parada, sem filme em andamento e sem pergunta de saldo aberta; o site novo desligado, como em produção.
  const context = { phase:'idle',firstFilmRenderHoldsCreditsWall,paredePerguntaRef:{current:null},siteNovoActive:false,
    setAutoanalyzeSaldo:v=>actions.push('saldo:'+v),consumirAutoanalyze:k=>actions.push('consumido:'+k), EPISODE_CREDIT_ENABLED:live, episodeModalVariant:products.episodeModalVariant, selectedEpisodeOffer:products.selectedEpisodeOffer,
    episodeActor:owner, initialUserId:owner, selectedInThisEditor:{current:null}, searchParams:new URL(url,'https://fixture.invalid').searchParams,
    filmeDeOrigemDoLink:links.filmeDeOrigemDoLink, trialUi:null, trialActive:false, hasPaid:false,isStarter:false,isCreator:false,isStudio:false,
    notPaidProven:true,activationAccountStatus:'free',firstFilmFreeAvailable:false,filmsDelivered:1,selectedCost:preset.cost,credits:0,recentVideos:[],prompt,
    CARD_TRIAL_LIVE:false,freeFilmAvailable:false,MRR_CONVERSION_ENABLED:true,mode:'cinematic_ai',aiEngine:'seedance',
    conversionMetadata:()=>({}),planFilmLanguageMetadata:()=>({}),limitPurchaseFit:null,setUpgradeReason:()=>{},
    setShowCardEntryDoor:()=>actions.push('door'),setEpisodeWall:value=>actions.push(value),setShowUpgradeModal:()=>actions.push('modal'),
    trackEvent:(name,meta)=>events.push({name,...meta}) }
  const open = source => fromSource(wall.getText(), 'openOutOfCreditsModal("credits")', {...context,...source})
  open({})
  assert.equal(events.at(-1).name,'upgrade_modal_opened')
  assert.equal(events.at(-1).reason,'credits')
  assert.equal(events.at(-1).variant,legacy ? 'selected_episode_0612' : 'control','measured variant matches wall')
  open({trialUi:{phase:'downgraded',creditsGranted:10},trialActive:false})
  assert.equal(events.at(-1).name,'upgrade_modal_opened')
  assert.equal(events.at(-1).reason,'trial_ended','second film after the granted trial ends')
  assert.equal(events.at(-1).variant,live ? offered : 'control')
  if (studio) {
    open({trialUi:{phase:'ending',creditsGranted:10},selectedInThisEditor:{current:parent}, originalEpisodeText:{current:prompt}, prompt:prompt+' plus an edit'})
    assert.equal(actions.at(-2)?.episode.script,prompt+' plus an edit','explicit selection in this editor')
  }
  open({selectedInThisEditor:{current:''}})
  assert.equal(events.at(-1).variant,'control','new draft from a previous episode link')
  open({initialUserId:'other'}); assert.equal(events.at(-1).variant,'control','unconfirmed identity')
  open({CARD_TRIAL_LIVE:true}); assert.equal(events.at(-1).variant,'card_entry_door','existing door')
  { // filme em andamento segura a janela; a pergunta de saldo aberta termina quando a pessoa abre os planos
    const before = [actions.length, events.length]
    for (const phase of ['generating','fal_polling','avatar_polling','clips_ready','composing']) open({phase})
    assert.deepEqual([actions.length, events.length], before, 'film in progress keeps the purchase window closed')
    const pending = {current:{chave:'idea'}}
    open({paredePerguntaRef:pending})
    assert.equal(pending.current, null, 'opening the plans ends the pending question')
    assert.ok(actions.includes('saldo:null') && actions.includes('consumido:idea') && actions.at(-1) === 'modal', 'the pending trigger is spent once and the plans open')
  }
  const choose = extra => fromSource('function render(){'+jsx.getText()+';return null}', 'render()', {
    EPISODE_CREDIT_ENABLED:live,siteNovoActive:false,episodeOffer:{},notPaidProven:true,isSubscriber:false,firstFilmFree:false,trialKineo1:null,trialSeedance15:null,
    reason:'credits',refundOnFailure:true,loading:false,checkoutError:null,onClose(){},onSeePlans(){},onUpgrade:(t,b)=>[t,b],
    React:{createElement:(_type,props)=>props},ContinuationCreditModal:'wall',...extra })
  if (live) {
    assert.deepEqual(Array.from(choose({}).onPay()),['starter','monthly'],'real payment action')
    for (const extra of [{episodeOffer:null},{firstFilmFree:true},{trialSeedance15:{}},{trialKineo1:{}},{isSubscriber:true},{notPaidProven:false}])
      assert.equal(choose(extra),null,'existing upgrade retained')
  } else assert.equal(choose({}),null,'release off keeps old modal')
  const payments=[]
  const attach = world.l('@/lib/growth/wallV1').withStudioReturn
  const conv = world.l('@/lib/offers/mrrConversion')
  let storageAvailable=true
  const studioEpisodeWall=receipt.studioEpisodeWall
  const invoke = fromSource('const pay = '+checkout.getText(), 'pay', {PAREDE_EPISODIO_0712:studio,studioEpisodeWall,notPaidProven:true,isStarter:false,isCreator:false,isStudio:false,
    withIntentCampaign:v=>v, ...conv, visibleEpisodeWall:live ? {film} : null,saveStudioDraftNow:()=>{actions.push('draft');return storageAvailable},
    upgradeModalCheckout:{launch:(tier,href,meta)=>{payments.push({tier,href,meta});return true}},continuationCheckoutHref:products.continuationCheckoutHref,
    episodeModalVariant:products.episodeModalVariant, withStudioReturn:attach, upgradeReason:'trial_ended',intentCampaign:'original',trackCheckoutClick:()=>{},setUpgradeLoading:()=>{} })
  invoke('starter','monthly')
  if (studio) {
    storageAvailable=false
    assert.equal(invoke('starter','monthly'),false,'keep the editor open when its draft cannot be saved')
    assert.equal(payments.length,1,'storage failure cannot start checkout')
  }
  const destination = new URL(payments[0].href,'https://fixture.invalid')
  assert.equal(destination.pathname,'/api/stripe/checkout')
  for (const [k,v] of Object.entries({tier:'starter',billing:'monthly',intro:'1'})) assert.equal(destination.searchParams.get(k),v)
  assert.equal(destination.searchParams.get('intent_campaign'), live ? offered : 'mrr0610_v1_upgrade_starter_monthly')
  assert.equal(destination.searchParams.get('return'),live?'studio':null)
  assert.equal(destination.searchParams.get('episode_return'),studio ? parent : null)
  assert.equal(payments[0].meta.previous_intent_campaign,'original')
  assert.equal(actions.includes('draft'),live,'only chosen-wall checkout saves the draft')
  for (const currency of ['usd','brl']) for(const region of ['standard','value']) {
    const t=products.starterMonthlyTerms(currency,region)
    assert.equal(t.amount,settle.planSettlementAmountMinor('starter','monthly',currency,quote.getTierPrice('starter','usd',region)))
    assert.equal(t.renewalCredits,quote.TIER_CREDITS.starter)
  }
  if (!live) return
  const k=world.session.key(0)
  const old=JSON.parse(world.session.getItem(k))
  world.session.setItem(k,JSON.stringify({...old,at:Date.now()-3*3600_000}))
  assert.equal(read({}),null,'expired selection')
  const draft={t:Date.now(),ownerId:owner,parentVideoId:parent,previewId:parent,idea:'Literal script chosen by the creator',
    script:'An alternative narration',language:'en',script_mode:'verbatim',voice_mode:'characters'}
  preview.savePreviewDraft(draft)
  const films=[{id:parent,status:'completed',title:film.title,video_url:film.video,thumbnail_url:null}]
  assert.equal(read({prompt:draft.idea,films})?.episode.script,draft.idea,'literal preview selection')
  assert.equal(read({prompt:draft.script,films}),null,'alternate narration')
  assert.equal(read({prompt:draft.idea,films:[{...films[0],id:'second'}]}),null,'last film is insufficient')
}

await run(false)
await run(true)
await run(false, null, true)
await run(true, null, true)
for (const [name, message] of [[flag,'legacy default'],[studioFlag,'studio default']]) {
  await assert.rejects(() => run(false, {file:choicePath,from:name+' = false',to:name+' = true'}),
    e => e instanceof assert.AssertionError && e.message.includes(message), 'default flipped: '+name)
}
const mutations=[
  [choicePath,'choice.film.owner === actor','true','wrongOwner'],
  [choicePath,'choice.film.id === parent','true','wrongParent'],
  [choicePath,'choice.editorText.trim() === prompt.trim()','true','changedScript'],
  [choicePath,'age > lifetimeMs','false','expired selection'],
  ['lib/proximoEpisodioCliente.ts','d.usedEpisode === true','true','fallback is not a selection'],
  ['lib/offers/continuationCreditModal.ts','input.cost > starterCredits','false','costly'],
]
for (const [file,from,to,why] of mutations) {
  await assert.rejects(()=>run(true,{file,from,to}),e=>e instanceof assert.AssertionError && e.message.includes(why),why)
}
assert.match(component, /href="\/pricing" onClick=\{onSeePlans\}>See all plans/)
console.log('OFF + ON; seleção, titular, filme, roteiro literal, motivo, cotação, recibo do CTA real e campanha. 6 vínculos e 2 padrões OFF derrubados; 4 combinações das chaves.')
