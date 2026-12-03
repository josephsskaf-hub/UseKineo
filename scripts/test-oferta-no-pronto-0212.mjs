import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const policy = 'lib/growth/downloadUpsell.ts'
const offer = 'lib/growth/funil2Pricing0112.ts'
const create = 'app/(dashboard)/generate/GenerateClient.tsx'
const history = 'app/(dashboard)/history/HistoryClient.tsx'
const card = 'components/growth/DownloadUpsell.tsx'
const stylesheet = 'components/create/fluxo-filme.css'
const sources = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
function check(over = {}) {
  const read = file => over[file] ?? sources(file)
  const load = createOfflineLoader({ env: { KINEO_REVERSE_TRIAL_ENABLED: 'true' }, source: (file, original) => over[file] ?? original })
  const { decideCleanDownloadUpsell, readConfirmedFreeOfferAccount } = load(policy)
  const { cleanLibraryFilmQuality, cleanUpsellOffer, trialCanAffordAnotherCleanFilm } = load(offer)
  const { isTrialActive, TRIAL_GRANT_CREDITS } = load('lib/reverseTrial.ts')
  const cost = load('lib/credits/engineCost.ts').creditCostForDuration('cinematic_ai', true, 15)
  const used = { trial_status: 'active', trial_ends_at: '2026-12-04T02:20:00Z', trial_credits_granted: TRIAL_GRANT_CREDITS, trial_credits_used: cost }
  const trialActive = isTrialActive(used, Date.parse('2026-12-03T01:20:00Z'))
  const credits = used.trial_credits_granted - used.trial_credits_used
  assert.equal(credits, 1)
  assert.equal(trialActive, true)
  const payload = { plan: 'free', hasPaid: false, entitlementsResolved: true, credits, trialActive }
  const account = readConfirmedFreeOfferAccount(payload)
  assert.equal(account.balance, 1)
  for (const body of [null, {}, {...payload, entitlementsResolved:false}, {...payload, hasPaid:true}, {...payload, isCreator:true}, {...payload, plan:null}, {...payload, credits:null}]) {
    assert.equal(readConfirmedFreeOfferAccount(body), null)
  }
  const base = { downloadClicked:false, hasWatermark:false, confirmedFree:true, hasPaid:false, trialActive, fullVersionOffer:false, dismissed:false }
  for (const trigger of ['zero_click_ready','library']) {
    const unpaid = { ...base, trigger, trialCanAffordAnother: trialCanAffordAnotherCleanFilm(credits, cost) }
    assert.equal(decideCleanDownloadUpsell(unpaid).visible, true)
    assert.equal(decideCleanDownloadUpsell({ ...unpaid, trialCanAffordAnother: trialCanAffordAnotherCleanFilm(cost, cost) }).reason, 'trial')
    for (const blocked of [{hasPaid:true},{hasPaid:null},{confirmedFree:false},{fullVersionOffer:true},{hasWatermark:true},{dismissed:true},{trialCanAffordAnother:null}]) {
      assert.equal(decideCleanDownloadUpsell({...unpaid,...blocked}).visible, false)
    }
  }
  assert.equal(decideCleanDownloadUpsell({...base, trigger:'download_click', trialCanAffordAnother:false}).visible, false)
  assert.equal(decideCleanDownloadUpsell({...base, trigger:'download_click', downloadClicked:true, trialCanAffordAnother:false}).visible, true)
  assert.equal(cleanLibraryFilmQuality('omni', 'cinematic_ai'), 'cinematic_ai')
  assert.equal(cleanLibraryFilmQuality('kling4', 'cinematic_ai'), 'cinematic_ai')
  assert.equal(cleanLibraryFilmQuality('kling4', 'cinematic_hollywood'), 'cinematic_hollywood')
  const studioStandard = cleanUpsellOffer({ quality:'cinematic_ai', seconds:15, kling4PaidLive:true })
  const libraryStandard = cleanUpsellOffer({ quality:cleanLibraryFilmQuality('kling4','cinematic_ai'), seconds:15, kling4PaidLive:true })
  assert.equal(studioStandard.tier, 'starter')
  assert.equal(studioStandard.films, 4)
  assert.deepEqual(libraryStandard, studioStandard)
  assert.equal(cleanLibraryFilmQuality(null,'cinematic_ai'), null)
  assert.equal(cleanLibraryFilmQuality('omni','fast'), null)
  assert.equal(cleanLibraryFilmQuality('veo','cinematic_veo'), null)
  assert.match(read(create), /!cleanReadySlot \|\| \(cleanReadyFileProven && !waitingForFullVersionTiming\)/)
  assert.equal(cleanUpsellOffer({quality:'cinematic_hollywood',seconds:15,kling4PaidLive:true}).tier, 'basic')
  assert.equal(cleanUpsellOffer({quality:'cinematic_hollywood',seconds:15,kling4PaidLive:null}).films, null)
  assert.match(read(create), /cleanReadySlot \? anchor === 'top' : downloadUpsellClick\?\.anchor === anchor/)
  assert.match(read(create), /\!cleanReadySlot && \!cleanDownloadUpsell.visible/)
  assert.match(read(create), /data-testid="done-download-top"[\s\S]*?renderDownloadUpsell\('top'\)/)
  assert.doesNotMatch(read(stylesheet), /\.done-download-primary\{[^}]*order:4/)
  assert.match(read(history), /cleanLibraryOffer && cleanOfferVideo\?\.id === video.id/)
  assert.match(read(card), /intersectionRatio >= 0\.5/)
  assert.match(read(card), /kineo_clean_offer_seen:\$\{videoId\}/)
  assert.match(read(card), /checkout\.launch\(tier, href, metadata\)/)
}
check()
for (const [file, old, changed] of [
  [offer,"case 'kling4': return quality === 'cinematic_ai' ? 'cinematic_ai' : 'cinematic_hollywood'","case 'kling4': return 'cinematic_hollywood'"],
  [policy,'account.entitlementsResolved !== true || ',''],
  [policy,'input.trialActive && input.trialCanAffordAnother !== false','input.trialActive'],
  [policy,'input.trialActive && input.trialCanAffordAnother !== false','false'],
  [create,"cleanReadySlot ? anchor === 'top' : downloadUpsellClick?.anchor === anchor","downloadUpsellClick?.anchor === anchor"],
  [create,'!cleanReadySlot && !cleanDownloadUpsell.visible','!cleanDownloadUpsell.visible'],
  [history,'cleanLibraryOffer && cleanOfferVideo?.id === video.id','cleanLibraryOffer'],
  [card,'entry.intersectionRatio >= 0.5','true'],
  [card,'kineo_clean_offer_seen:','surface_offer_seen:'],
]) {
  const original = sources(file), mutant = original.replace(old, changed)
  assert.notEqual(mutant,original,old)
  assert.throws(() => check({[file]:mutant}), {name:'AssertionError'}, old)
}
console.log('Trial ativo com 1 crédito, oferta visível e exclusiva, checkout e impressão por filme; 9 mutantes.')

function makeTracker(code, state) {
  const start = code.indexOf('const viewedKeys =')
  const end = code.indexOf('export function DownloadUpsellCard', start)
  assert.ok(start >= 0 && end > start)
  const js = ts.transpileModule(code.slice(start, end), { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText
  const parseConsentCookie = createOfflineLoader()('lib/consent.ts').parseConsentCookie
  return runInNewContext(js + '\nsaveCleanOfferView', { ...state, parseConsentCookie })
}
async function checkImpressionTransport(code) {
  const stored = new Map()
  const writes = []
  let accept = false
  let navigations = Promise.resolve()
  const document = { cookie: '' }
  const navigator = { globalPrivacyControl: false, locks: { request(key, callback) {
    assert.ok(key.startsWith('kineo_clean_offer_seen:'))
    const run = navigations.then(callback)
    navigations = run.catch(() => {})
    return run
  } } }
  const state = {
    document, navigator,
    localStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) },
    trackEvent: async (event, metadata) => { writes.push({event, ...metadata}); return accept },
  }
  const one = makeTracker(code, state), two = makeTracker(code, state)
  const key = 'kineo_clean_offer_seen:film-A'
  const ready = {trigger:'zero_click_ready'}, library = {trigger:'library'}
  await one(key, ready)
  assert.equal(stored.has(key), false)
  accept = true
  await Promise.all([one(key, library), two(key, ready)])
  await two(key, ready)
  assert.equal(stored.get(key), '1')
  assert.deepEqual(writes.map(row => [row.event,row.trigger]), [['download_upsell_viewed','zero_click_ready'],['download_upsell_viewed','library']])
  document.cookie = 'kineo_consent=v1.denied'
  await one('kineo_clean_offer_seen:film-B', ready)
  document.cookie = 'kineo_consent=v1.granted'
  navigator.globalPrivacyControl = true
  await one('kineo_clean_offer_seen:film-C', ready)
  assert.equal(stored.size, 1)
  assert.equal(writes.length, 2)
}
const currentCard = sources(card)
await checkImpressionTransport(currentCard)
for (const [before, after] of [
  ["if (!(await trackEvent('download_upsell_viewed', metadata))) return", "await trackEvent('download_upsell_viewed', metadata)"],
  ['if (locks) await locks.request(key, save)', 'if (locks) await save()'],
  ['return !gpc && parseConsentCookie(document.cookie)', 'return parseConsentCookie(document.cookie)'],
  ["parseConsentCookie(document.cookie) !== 'denied'", 'true'],
]) {
  const mutant = currentCard.replace(before, after)
  assert.notEqual(mutant, currentCard, before)
  await assert.rejects(() => checkImpressionTransport(mutant), {name:'AssertionError'}, before)
}
console.log('Impressão: retry, concorrência, recusa e GPC executados; 4 mutantes.')
