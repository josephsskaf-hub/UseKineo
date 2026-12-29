import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { aba, React, read } = require('../docs/studio-na-moldura-1011/runtime.cjs')

const tab = aba()
const { firstFilmWaitOfferVisible, default: Offer } = tab.m('components/premiere/FirstFilmWaitOffer')
const free = { mode: 'cinematic_ai', filmsDelivered: 0, confirmedFree: true, activePlan: false }
const checkRelease = visible => assert.equal(visible(free), true, 'shipped first-film wait offer is open')
checkRelease(firstFilmWaitOfferVisible)
assert.equal(firstFilmWaitOfferVisible(free, 'off'), false, 'rollback hides the offer')
const componentPath = 'components/premiere/FirstFilmWaitOffer.tsx'
const releaseOn = "const RELEASE: 'on' | 'off' = 'on'"
const componentSource = read(componentPath)
assert.equal(componentSource.split(releaseOn).length, 2)
const closed = aba({ [componentPath]: componentSource.replace(releaseOn, releaseOn.replace("= 'on'", "= 'off'")) })
assert.throws(() => checkRelease(closed.m('components/premiere/FirstFilmWaitOffer').firstFilmWaitOfferVisible), {
  code: 'ERR_ASSERTION', message: /shipped first-film wait offer is open/,
})
console.log('Mutant killed: switching the shipped first-film wait offer off.')
assert.equal(firstFilmWaitOfferVisible(free, 'on'), true, 'first free film')
assert.equal(firstFilmWaitOfferVisible({ ...free, mode: 'cinematic' }, 'on'), true, 'Hollywood film')
for (const [change, scenario] of [
  [{ filmsDelivered: null }, 'history unavailable'], [{ filmsDelivered: 1 }, 'subsequent film'],
  [{ confirmedFree: false }, 'unknown or paid account'], [{ activePlan: true }, 'active plan'],
  [{ mode: 'fast' }, 'quick clip'], [{ mode: 'creator' }, 'creator short'],
]) assert.equal(firstFilmWaitOfferVisible({ ...free, ...change }, 'on'), false, scenario)

tab.mount(React.createElement(Offer, { currency: 'usd', region: 'standard' }))
const { formatCheckoutMoney, getTierPrice } = tab.m('lib/checkoutPricing')
const price = formatCheckoutMoney('usd', getTierPrice('starter', 'usd', 'standard'))
const link = tab.one(props => props.href?.startsWith('/pricing?'), 'pricing link')
assert.equal(link.props.href, '/pricing?intent_campaign=first_film_wait_2511#plans')
assert(tab.html().includes(price), 'price comes from checkoutPricing')
assert.equal(tab.log.fetches.length, 0, 'no checkout or server call on mount')
tab.click(props => props === link.props, 'See plans')
assert.deepEqual(tab.log.events, [['first_film_cta_click', { version: 'first_film_wait_2511', target: 'pricing', surface: 'film_wait' }]])
const noCurrency = aba()
noCurrency.mount(React.createElement(noCurrency.m('components/premiere/FirstFilmWaitOffer').default, { currency: null, region: 'standard' }))
assert(noCurrency.html().includes('See plans') && !noCurrency.html().includes('/month'), 'CTA persists while price is unknown')
assert(!tab.html().includes('Starts automatically'), 'checkout before delivery cannot promise an automatic extended cut')

const generate = read('app/(dashboard)/generate/GenerateClient.tsx').replace(/\r\n/g, '\n')
const wait = generate.indexOf("{(phase === 'generating' || phase === 'fal_polling' || phase === 'avatar_polling' || phase === 'clips_ready' || phase === 'composing' || escutandoNoPronto) && (")
const progress = generate.indexOf('<PremiereStage', wait)
const offer = generate.indexOf('<FirstFilmWaitOffer ', progress)
const end = generate.indexOf('</section>', progress)
assert(wait >= 0 && progress > wait && offer > progress && end > offer, 'real wait branch only, in the premiere section')
assert.equal(generate.split('<FirstFilmWaitOffer ').length, 2, 'one offer location')
// KINEO-UM-QUADRO-3011 [CEO 30/11: "a prévia é o centro; a oferta vem no clímax, quando o filme fica pronto"] — no cartão do filme (umQuadro)
// a oferta sai da espera; fora dele, segue antes das cenas
assert(generate.slice(progress, offer).includes('afterTitle={!umQuadro && firstFilmWaitOfferVisible'), 'CTA comes before the scene previews (and never in the film card wait)')

const stage = aba()
const PremiereStage = stage.m('components/premiere/Premiere').PremiereStage
const stageProps = { surface: 'film', title: 'A quiet station', items: [{ key: '1', label: 'Scene 1', status: 'waiting' }], progress: 42 }
const stageOffer = React.createElement(stage.m('components/premiere/FirstFilmWaitOffer').default, { currency: null, region: 'standard' })
stage.mount(React.createElement(PremiereStage, { ...stageProps, afterTitle: stageOffer }))
assert(stage.html().indexOf('first-film-wait-offer') < stage.html().indexOf('Scene 1'), 'real premiere renders the CTA above media')
assert(stage.html().includes('aria-valuenow="42"'), 'progress remains available')
stage.mount(React.createElement(PremiereStage, stageProps))
assert(!stage.html().includes('first-film-wait-offer'), 'existing premiere has no extra card')
assert(generate.slice(progress, end).includes("confirmedFree: activationAccountStatus === 'free' && notPaidProven"), 'real entitlement evidence gates the offer')
assert(generate.slice(progress, end).includes('filmsDelivered,'), 'uses delivery count provided by the server')
console.log('first film wait: gate, native mount, canonical price, click, pending price, single wait location')
