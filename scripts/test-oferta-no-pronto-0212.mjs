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
const analytics = 'lib/growth/deliveryOfferAnalytics.ts'
const stylesheet = 'components/create/fluxo-filme.css'
const sources = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
function checkReadyOfferMeasurement(code) {
  const observe = code.match(/const fullVersionOfferRef = (useDeliveryOfferImpression\([^)]*\))/)?.[1]
  const mountedRef = code.match(/className="done-ready-offer" ref=\{([^}]+)\}/)?.[1]
  assert.ok(observe && mountedRef)
  const fullVersionOfferRef = { ref: 'full-version' }
  for (const [slot, fullVersionOfferEligible, showReadyOffer] of [
    ['full_version', true, true],
    ['next_film', false, true],
    ['no_new_offer with episode 2', false, true],
    ['no_new_offer', false, false],
  ]) {
    const scope = { fullVersionOfferEligible, showReadyOffer, publicVideoId: 'film', fullVersionOfferRef,
      useDeliveryOfferImpression: (...args) => args }
    const args = runInNewContext(observe, scope)
    assert.equal(args[0], fullVersionOfferEligible ? 'film' : null, slot)
    assert.equal(args[2], 'full_version', slot)
    assert.equal(runInNewContext(mountedRef, scope), fullVersionOfferEligible ? fullVersionOfferRef : undefined, slot)
  }
}
function check(over = {}) {
  const read = file => over[file] ?? sources(file)
  const load = createOfflineLoader({ env: { KINEO_REVERSE_TRIAL_ENABLED: 'true' }, source: (file, original) => over[file] ?? original })
  const { decideCleanDownloadUpsell, readConfirmedFreeOfferAccount } = load(policy)
  const { cleanLibraryFilmQuality, cleanUpsellOffer, trialCanAffordAnotherCleanFilm } = load(offer)
  const { isTrialActive, TRIAL_GRANT_CREDITS } = load('lib/reverseTrial.ts')
  const { creditCostForDuration, FILME_PADRAO_15S_CREDITOS_0212 } = load('lib/credits/engineCost.ts')
  const cost = creditCostForDuration('cinematic_ai', true, 15)
  assert.equal(cost, FILME_PADRAO_15S_CREDITOS_0212)
  assert.equal(TRIAL_GRANT_CREDITS, cost, 'o filme de 15 s público consome a concessão de hoje')
  const now = Date.parse('2026-12-03T01:20:00Z')
  const used = { trial_status: 'active', trial_ends_at: '2026-12-04T02:20:00Z', trial_credits_granted: TRIAL_GRANT_CREDITS }
  const base = { downloadClicked:false, hasWatermark:false, confirmedFree:true, hasPaid:false, fullVersionOffer:false, dismissed:false }
  for (const [credits, expectedTrialActive] of [[0, false], [1, true]]) {
    const trialActive = isTrialActive({ ...used, trial_credits_used: used.trial_credits_granted - credits }, now)
    assert.equal(trialActive, expectedTrialActive)
    const payload = { plan: 'free', hasPaid: false, entitlementsResolved: true, credits, trialActive }
    assert.equal(readConfirmedFreeOfferAccount(payload).balance, credits)
    for (const body of [null, {}, {...payload, entitlementsResolved:false}, {...payload, hasPaid:true}, {...payload, isCreator:true}, {...payload, plan:null}, {...payload, credits:null}]) {
      assert.equal(readConfirmedFreeOfferAccount(body), null)
    }
    for (const trigger of ['zero_click_ready','library']) {
      const unpaid = { ...base, trialActive, trigger, trialCanAffordAnother: trialCanAffordAnotherCleanFilm(credits, cost) }
      assert.equal(decideCleanDownloadUpsell(unpaid).visible, true)
      assert.equal(decideCleanDownloadUpsell({ ...unpaid, trialActive:true, trialCanAffordAnother: trialCanAffordAnotherCleanFilm(cost, cost) }).reason, 'trial')
      for (const blocked of [{hasPaid:true},{hasPaid:null},{confirmedFree:false},{fullVersionOffer:true},{hasWatermark:true},{dismissed:true}]) {
        assert.equal(decideCleanDownloadUpsell({...unpaid,...blocked}).visible, false)
      }
      if (trialActive) assert.equal(decideCleanDownloadUpsell({...unpaid,trialCanAffordAnother:null}).visible, false)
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
  assert.match(read(create), /cleanReadySlot && !offerAfterDownload \? anchor === 'top' : downloadUpsellClick\?\.anchor === anchor/)
  assert.match(read(create), /\!cleanReadySlot && \!cleanDownloadUpsell.visible/)
  assert.match(read(create), /data-testid="done-download-top"[\s\S]*?renderDownloadUpsell\('top'\)/)
  assert.doesNotMatch(read(stylesheet), /\.done-download-primary\{[^}]*order:4/)
  assert.match(read(history), /cleanLibraryOffer && cleanOfferVideo\?\.id === video.id && cleanOffer/)
  checkReadyOfferMeasurement(read(create))
  assert.match(read(card), /checkout\.launch\(tier, href, metadata\)/)
}
check()
for (const [file, old, changed] of [
  [offer,"case 'kling4': return quality === 'cinematic_ai' ? 'cinematic_ai' : 'cinematic_hollywood'","case 'kling4': return 'cinematic_hollywood'"],
  [policy,'account.entitlementsResolved !== true || ',''],
  [policy,'input.trialActive && input.trialCanAffordAnother !== false','input.trialActive'],
  [policy,'input.trialActive && input.trialCanAffordAnother !== false','false'],
  [create,"cleanReadySlot && !offerAfterDownload ? anchor === 'top' : downloadUpsellClick?.anchor === anchor","downloadUpsellClick?.anchor === anchor"],
  [create,'!cleanReadySlot && !cleanDownloadUpsell.visible','!cleanDownloadUpsell.visible'],
  [history,'cleanLibraryOffer && cleanOfferVideo?.id === video.id && cleanOffer','cleanLibraryOffer'],
  [create,"useDeliveryOfferImpression(fullVersionOfferEligible ? publicVideoId : null","useDeliveryOfferImpression(showReadyOffer ? publicVideoId : null"],
  [create,'ref={fullVersionOfferEligible ? fullVersionOfferRef : undefined}','ref={fullVersionOfferRef}'],
]) {
  const original = sources(file), mutant = original.replace(old, changed)
  assert.notEqual(mutant,original,old)
  assert.throws(() => check({[file]:mutant}), {name:'AssertionError'}, old)
}
console.log('Trial público com saldo 0 e trial legado ativo com saldo 1, oferta visível e exclusiva, checkout e impressão por filme; 9 mutantes.')


function libraryPriceExpression(code) {
  const price = code.match(/trigger="library"\s+copy=\{cleanDownloadUpsellCopy\(\{\s*priceLabel:\s*([\s\S]+?),\s*films:/)?.[1]
  assert.ok(price, 'the actual Library card supplies priceLabel')
  return price
}

async function checkLibraryPrice(code) {
  const owner = 'fixture-owner'
  const other = 'fixture-other'
  const matchingFailure = { id: 'attempt', name: 'checkout_payment_failed', user_id: owner, 'metadata->>card_country': 'BR', 'metadata->>currency': 'usd' }
  let row = { ...matchingFailure, user_id: other }
  let lookupError = false
  let signedIn = true
  let lookedUp = 0
  const deps = createOfflineLoader({
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline-fixture' },
    mocks: {
      'next/server': { NextResponse: { json: (body, response) => ({ body, ...response }) } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: signedIn ? { id: owner } : null } }) } }) },
      '@supabase/supabase-js': { createClient: () => ({ from(table) {
        lookedUp++
        assert.equal(table, 'events')
        const filters = []
        return {
          select(fields) { assert.equal(fields, 'id'); return this },
          eq(key, value) { filters.push([key, value]); return this },
          async limit(count) {
            assert.equal(count, 1)
            assert.deepEqual(Object.fromEntries(filters), {
              name: 'checkout_payment_failed', user_id: owner, 'metadata->>card_country': 'BR', 'metadata->>currency': 'usd',
            })
            return lookupError ? { data: null, error: { code: 'fixture' } }
              : { data: filters.every(([key,value]) => row[key] === value) ? [{ id: row.id }] : [], error: null }
          },
        }
      } }) },
    },
  })
  const checkout = deps('lib/checkoutPricing.ts')
  const settlement = deps('lib/settlementCurrency.ts')
  const route = deps('app/api/library/offer-currency/route.ts')
  const fromCountry = (country, language, query = '') => route.GET(new Request('https://fixture.invalid/api/library/offer-currency' + query, { headers: {
    'x-vercel-ip-country': country, 'accept-language': language,
  } }))
  signedIn = false
  const anonymous = await fromCountry('US', 'en-US')
  assert.equal(anonymous.status, 401)
  assert.equal(anonymous.body.settlement_currency, null)
  assert.equal(lookedUp, 0, 'no service read without a verified identity')
  signedIn = true
  const { body: br, headers } = await fromCountry('BR', 'pt-BR', '?currency=usd')
  assert.equal(lookedUp, 0, 'BRL is known without the historical USD lookup')
  assert.match(headers['Cache-Control'], /private.*no-store/)
  const { body: us } = await fromCountry('US', 'en-US')
  const { body: fr } = await fromCountry('FR', 'fr-FR')
  assert.deepEqual([br.settlement_currency, us.settlement_currency, fr.settlement_currency], ['brl', 'usd', 'usd'])
  row = matchingFailure
  const { body: brRetry } = await fromCountry('FR', 'fr-FR', '?currency=usd&user_id=' + other)
  assert.equal(brRetry.settlement_currency, 'brl', 'the owning account receives the retry currency even while abroad')
  assert.deepEqual(Object.keys(brRetry).sort(), ['region', 'settlement_currency'])
  lookupError = true
  const { body: unconfirmed } = await fromCountry('US', 'en-US')
  assert.equal(unconfirmed.settlement_currency, null)
  assert.equal((await fromCountry('US', 'pt-BR')).body.settlement_currency, 'brl')
  const paths = deps(policy)
  for (const href of [paths.DOWNLOAD_UPSELL_CLEAN_CHECKOUT_PATH, paths.DOWNLOAD_UPSELL_CLEAN_CREATOR_CHECKOUT_PATH]) {
    const query = new URL(href, 'https://fixture.invalid').searchParams
    assert.equal(query.get('billing'), 'monthly')
    assert.equal(query.has('currency'), false, 'the real CTA cannot override the quoted currency')
  }
  const effect = code.match(/useEffect\(\(\) => \{\s*if \(!cleanLibraryOffer\) return[\s\S]+?\}, \[cleanLibraryOffer\]\)/)?.[0]
  assert.ok(effect, 'execute the real Library geo effect')
  const js = ts.transpileModule(effect, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText
  const cardPrice = libraryPriceExpression(code)
  const priceIn = (tier, expectedCurrency, region) => {
    const usd = checkout.getTierPrice(tier, 'usd', checkout.coercePriceRegion(region))
    return expectedCurrency === 'brl'
      ? settlement.formatSettlementMoney('brl', settlement.planSettlementAmountMinor(tier, 'monthly', 'brl', usd))
      : expectedCurrency === 'usd' ? checkout.formatCheckoutMoney('usd', usd) : null
  }
  async function observedPrice(geoBody, tier, { ok = true, unmounted = false, eligible = true, backFromCheckout = null } = {}) {
    let cleanOfferQuote = null
    let fetches = 0
    let restore
    const deps = {
      cleanLibraryOffer: eligible, cleanOfferQuote,
      setCleanOfferQuote(value) { cleanOfferQuote = value },
      useEffect(effect) { const cleanup = effect(); if (unmounted) cleanup?.() },
      window: {
        addEventListener(event, listener) { assert.equal(event, 'pageshow'); restore = listener },
        removeEventListener(event) { assert.equal(event, 'pageshow'); restore = undefined },
      },
      async fetch(url) {
        assert.equal(url, '/api/library/offer-currency')
        fetches++
        return { ok, json: async () => fetches === 1 ? geoBody : backFromCheckout }
      },
      coercePriceRegion: checkout.coercePriceRegion,
    }
    runInNewContext(js, deps)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(fetches, eligible ? 1 : 0)
    if (backFromCheckout) {
      restore({ persisted: true })
      assert.equal(cleanOfferQuote, null, 'stale quote is immediately cleared after returning from checkout')
      await new Promise(resolve => setImmediate(resolve))
      assert.equal(fetches, 2)
    }
    return runInNewContext(cardPrice, {
      cleanOfferQuote, cleanOffer: { tier },
      formatCheckoutMoney: checkout.formatCheckoutMoney, getTierPrice: checkout.getTierPrice,
      formatSettlementMoney: settlement.formatSettlementMoney, planSettlementAmountMinor: settlement.planSettlementAmountMinor,
    })
  }
  const { cleanDownloadUpsellCopy } = deps(policy)
  for (const tier of ['starter', 'basic']) {
    for (const response of [br, us, fr, brRetry]) {
      const label = await observedPrice(response, tier)
      assert.equal(label, priceIn(tier, response.settlement_currency, response.region), tier + '/' + response.settlement_currency)
      const copy = cleanDownloadUpsellCopy({ priceLabel: label, guarantee: '', films: 1, lang: 'pt', tier })
      assert.ok(copy.button.includes(label + '/mês'), 'the figure is the monthly subscription rate')
      assert.doesNotMatch(copy.button, /hoje|primeiro pagamento/)
      assert.ok(!copy.button.includes('€'), 'no EUR tariff exists')
    }
    for (const response of [null, unconfirmed, {}, { currency: 'usd' }, { settlement_currency: 'eur' }, { settlement_currency: 'unknown' }]) {
      assert.equal(await observedPrice(response, tier), null, 'no invented or assumed currency')
    }
    assert.equal(await observedPrice(us, tier, { backFromCheckout: brRetry }), priceIn(tier, 'brl', brRetry.region))
    assert.equal(await observedPrice(us, tier, { backFromCheckout: unconfirmed }), null)
    assert.equal(await observedPrice(br, tier, { ok: false }), null)
    assert.equal(await observedPrice(br, tier, { unmounted: true }), null)
    assert.equal(await observedPrice(br, tier, { eligible: false }), null)
  }
}

const historySource = sources(history)
await checkLibraryPrice(historySource)
for (const [from, to] of [
  [libraryPriceExpression(historySource), "'$19'"],
  ['geo?.settlement_currency', 'geo?.currency'],
  ["currency === 'usd' || currency === 'brl'", "currency === 'usd'"],
]) {
  const mutant = historySource.replace(from, to)
  assert.notEqual(mutant, historySource, from)
  await assert.rejects(() => checkLibraryPrice(mutant), { name: 'AssertionError' }, from)
}
console.log('Library: preço real em BRL/USD, França em USD, EUR sem tarifa omitido; recotação na volta, MW3 e 2 mutantes de moeda.')

async function checkImpressionTransport(code) {
  const stored = new Map()
  const writes = []
  const locks = new Map()
  let accept = false
  let fireIntersection
  const document = { cookie: '', visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }
  const navigator = { globalPrivacyControl: false, locks: { request(key, callback) {
    const run = (locks.get(key) ?? Promise.resolve()).then(callback)
    locks.set(key, run.catch(() => {}))
    return run
  } } }
  const load = () => createOfflineLoader({
    source: (file, original) => file === analytics ? code : original,
    globals: {
      document, navigator,
      localStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) },
      IntersectionObserver: class {
        constructor(listener) { fireIntersection = listener }
        observe() {}
        disconnect() {}
      },
    },
    mocks: {
      react: { useRef: () => ({current:{}}), useEffect: callback => callback() },
      '@/lib/analytics': {
        trackEvent: async (event, metadata) => { writes.push({event, ...metadata}); return accept },
      },
    },
  })(analytics)
  const one = load(), two = load()
  const passive = 'delivery_offer_viewed', historical = 'download_upsell_viewed'
  const ready = {trigger:'zero_click_ready',card:'clean'}, library = {trigger:'library',card:'clean'}
  await one.saveDeliveryOfferView(passive, 'film-A', ready)
  assert.equal(stored.size, 0)
  accept = true
  await Promise.all([one.saveDeliveryOfferView(passive, 'film-A', library), two.saveDeliveryOfferView(passive, 'film-A', ready)])
  two.trackCleanOfferAfterDownload('film-A', 'done_screen_top')
  one.trackCleanOfferAfterDownload('film-A', 'done_screen_top')
  await Promise.all(locks.values())
  assert.equal(stored.size, 2)
  assert.deepEqual(writes.map(row => [row.event,row.trigger]), [[passive,'zero_click_ready'],[passive,'library'],[historical,'download_click']])
  document.cookie = 'kineo_consent=v1.denied'
  await one.saveDeliveryOfferView(passive, 'film-B', ready)
  document.cookie = 'kineo_consent=v1.granted'
  navigator.globalPrivacyControl = true
  await one.saveDeliveryOfferView(passive, 'film-C', ready)
  assert.equal(writes.length, 3)
  navigator.globalPrivacyControl = false
  one.useDeliveryOfferImpression('film-B', 'zero_click_ready', 'full_version', 'done_screen_top')
  fireIntersection([{isIntersecting:true,intersectionRatio:0.49}])
  document.visibilityState = 'hidden'
  fireIntersection([{isIntersecting:true,intersectionRatio:1}])
  await Promise.all(locks.values())
  assert.equal(writes.length, 3)
  document.visibilityState = 'visible'
  fireIntersection([{isIntersecting:true,intersectionRatio:0.5}])
  await Promise.all(locks.values())
  assert.equal(writes.length, 4)
  assert.equal(writes[3].event, passive)
  assert.equal(writes[3].card, 'full_version')
}
const currentAnalytics = sources(analytics)
await checkImpressionTransport(currentAnalytics)
for (const [before, after] of [
  ['if (!(await trackEvent(name, { ...metadata, video_id: id }))) return', 'await trackEvent(name, { ...metadata, video_id: id })'],
  ['if (locks) await locks.request(key, save)', 'if (locks) await save()'],
  ['return !gpc && parseConsentCookie(document.cookie)', 'return parseConsentCookie(document.cookie)'],
  ["parseConsentCookie(document.cookie) !== 'denied'", 'true'],
  [':${name}:${id}', ':${id}'],
  ["attempted || document.visibilityState !== 'visible' ||", 'attempted ||'],
  ['entry.intersectionRatio >= 0.5', 'true'],
]) {
  const mutant = currentAnalytics.replace(before, after)
  assert.notEqual(mutant, currentAnalytics, before)
  await assert.rejects(() => checkImpressionTransport(mutant), {name:'AssertionError'}, before)
}
console.log('Impressão: visibilidade, abas, retry, Download independente, consentimento e GPC; 7 mutantes.')

const eventsRoute = 'app/api/events/route.ts'
async function checkReceiver(code) {
  const owner = '00000000-0000-4000-8000-000000000021'
  const other = '00000000-0000-4000-8000-000000000022'
  const film = '00000000-0000-4000-8000-0000000000ab'
  const secondFilm = '00000000-0000-4000-8000-0000000000bc'
  let activeUser = owner
  const films = new Map([[film,owner],[secondFilm,owner]])
  const rows = new Map()
  let generic = 0
  const admin = { from(table) {
    if (table === 'videos') {
      const filters = new Map()
      const query = {
        select(fields) { assert.equal(fields, 'id'); return query },
        eq(field, value) { filters.set(field, value); return query },
        async maybeSingle() {
          const id = filters.get('id')
          return { error:null, data:films.has(id) && films.get(id)===filters.get('user_id') ? {id} : null }
        },
      }
      return query
    }
    assert.equal(table, 'events')
    return {
      async upsert(row, options) {
        assert.equal(options.onConflict, 'id')
        assert.match(row.id,/^[0-9a-f-]{36}$/)
        if (!rows.has(row.id) || !options.ignoreDuplicates) rows.set(row.id, structuredClone(row))
        return {error:null}
      },
      async insert(row) { rows.set('ordinary-'+generic++, structuredClone(row)); return {error:null} },
    }
  } }
  const load = createOfflineLoader({
    env: { NEXT_PUBLIC_SUPABASE_URL:'https://fixture.invalid', SUPABASE_SERVICE_ROLE_KEY:'fixture-only' },
    source: (file, original) => file === eventsRoute ? code : original,
    mocks: {
      'next/server': { NextResponse: { json: body => body } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({data:{user:activeUser===null?null:{id:activeUser}}}) } }) },
      '@supabase/supabase-js': { createClient: () => admin },
    },
  })
  const { POST } = load(eventsRoute)
  const metadata = { version:'download_upsell_clean_0112', clean:true, trigger:'zero_click_ready', card:'clean', video_id:film.toUpperCase(), surface:'done_screen_top' }
  const submit = (fields = {}, headers = {}, name = 'delivery_offer_viewed') =>
    POST({ nextUrl: new URL('https://fixture.invalid/api/events'), headers: new Headers(headers), json: async () => ({ name, user_id:other, metadata:{...metadata,...fields} }) })
  // First store succeeded. The client loses its receipt and sees the Library next.
  await submit()
  assert.equal((await submit({trigger:'library', video_id:film, surface:'library_card'})).stored, true)
  assert.equal(rows.size, 1)
  const first = [...rows.values()][0]
  assert.equal(first.user_id, owner)
  assert.equal(first.metadata.video_id, film)
  assert.equal(first.metadata.trigger, 'zero_click_ready')
  assert.equal((await submit({video_id:secondFilm}, {cookie:'kineo_consent=v1.denied'})).stored,false)
  assert.equal((await submit({video_id:secondFilm}, {'sec-gpc':'1'})).stored,false, 'GPC bloqueia delivery_offer_viewed')
  assert.equal(rows.size, 1, 'a recusa não deixa uma impressão gravada')
  assert.equal((await submit({video_id:'not-a-uuid'})).stored,false)
  assert.equal((await submit({trigger:'bad'})).stored,false)
  assert.equal((await submit({card:'unknown'})).stored,false)
  assert.equal((await submit({card:'full_version',trigger:'library'})).stored,false)
  assert.equal((await submit({}, {}, 'download_upsell_viewed')).stored,false)
  assert.equal((await submit({version:undefined}, {}, 'download_upsell_viewed')).stored,false)
  for (let retry = 0; retry < 2; retry++) {
    assert.equal((await submit({trigger:'download_click'}, {}, 'download_upsell_viewed')).stored,true)
  }
  assert.equal(rows.size,2)
  const historical = [...rows.values()].find(row => row.name === 'download_upsell_viewed')
  assert.equal(historical.metadata.video_id,film)
  assert.equal(historical.metadata.trigger,'download_click')
  activeUser = other
  assert.equal((await submit()).stored, false)
  activeUser = null
  assert.equal((await submit()).stored, false)
  activeUser = owner
  assert.equal(rows.size,2)
  assert.equal((await submit({video_id:secondFilm,card:'full_version'})).stored,true)
  assert.equal(rows.size,3)
  assert.equal((await submit({}, {}, 'ordinary_fixture')).stored,true)
  assert.equal(generic,1)
}
const receiver = sources(eventsRoute)
await checkReceiver(receiver)
// Only mutate the write keyed by the delivery impression. Checkout receipts also upsert events.
const offerWrite = /row\.id = deliveryImpressionId\(name, userId, normalizedVideoId\)\s*(?:\/\/[^\n]*\n\s*)*const saved = await admin\.from\('events'\)\.upsert\(row, \{ onConflict: 'id', ignoreDuplicates: true \}\)/g
const matches = receiver.match(offerWrite) ?? []
assert.equal(matches.length, 1, 'one delivery impression write')
const [deliveryWrite] = matches
const overwritesFirstOffer = receiver.replace(deliveryWrite, deliveryWrite.replace('ignoreDuplicates: true', 'ignoreDuplicates: false'))
await assert.rejects(() => checkReceiver(overwritesFirstOffer), {
  code: 'ERR_ASSERTION', actual: 'library', expected: 'zero_click_ready',
})
console.log('delivery_offer_viewed: o mutante trocou zero_click_ready por library no reenvio.')
// Break only GPC in the offer guard. Rejection by another check is not evidence.
const gpcGuard = "req.headers?.get('sec-gpc') === '1' || parseConsentCookie(consentCookie) === 'denied'"
assert.equal(receiver.split(gpcGuard).length, 2, 'uma única guarda de privacidade das ofertas')
await assert.rejects(() => checkReceiver(receiver.replace(gpcGuard, "parseConsentCookie(consentCookie) === 'denied'")), {
  code: 'ERR_ASSERTION', message: /^GPC bloqueia delivery_offer_viewed(?:\n|$)/,
  operator: 'strictEqual', actual: true, expected: false,
})
console.log('delivery_offer_viewed: sem a guarda GPC, a impressão indevida foi detectada.')
for (const [before, after] of [
  [deliveryWrite, deliveryWrite.replace("upsert(row, { onConflict: 'id', ignoreDuplicates: true })", 'insert(row)')],
  ["(card === 'clean' || (card === 'full_version' && trigger === 'zero_click_ready'))","true"],
  ["deliveryImpressionId(name, userId, normalizedVideoId)", "deliveryImpressionId('fixture', userId, normalizedVideoId)"],
  ["name === 'download_upsell_viewed' && passiveTrigger","false"],
  ["parseConsentCookie(consentCookie) === 'denied'","false"],
]) {
  const mutant=receiver.replace(before,after)
  assert.notEqual(mutant,receiver,before)
  await assert.rejects(()=>checkReceiver(mutant),{name:'AssertionError'},before)
}
console.log('Coletor: primeira origem preservada após perda do recibo, titularidade e consentimento respeitados; 7 mutantes.')
