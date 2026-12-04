import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { runInNewContext } from 'node:vm'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const policy = 'lib/growth/downloadUpsell.ts'
const checkout = 'lib/growth/checkoutEntrySurface.ts'
const read = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const source = read(policy)
const baseline = execFileSync('git', ['show', 'fabe8e7f1:' + policy], {encoding:'utf8'})
function decide(code) {
  return createOfflineLoader({source:(file, original) => file === policy ? code : original})(policy).decideCleanDownloadUpsell
}
function verify(code) {
  const evaluate = decide(code)
  const off = decide(code.replace("OFERTA_APOS_DOWNLOAD_0312: 'off' | 'on' = 'on'", "OFERTA_APOS_DOWNLOAD_0312: 'off' | 'on' = 'off'"))
  const base = decide(baseline)
  for (const hasPaid of [true, false, null]) {
    for (const confirmedFree of [true, false, null]) {
      for (const settled of [true, false]) {
        for (const downloadClicked of [true, false]) {
          for (const trialCanAffordAnother of [true, false, null]) {
            const input = {trigger:'download_click', deliveredThisFilm:settled, downloadClicked,
              hasWatermark:false, confirmedFree, hasPaid, trialActive:true, trialCanAffordAnother, fullVersionOffer:false, dismissed:false}
            assert.equal(JSON.stringify(off(input)), JSON.stringify(base(input)), 'OFF preserva decisão e motivo')
            const expected = downloadClicked && confirmedFree === true && hasPaid === false && settled
            assert.equal(evaluate(input).visible, expected)
            assert.equal(evaluate({...input, dismissed:true}).visible, false)
            assert.equal(evaluate({...input, hasWatermark:true}).visible, false)
            assert.equal(evaluate({...input, fullVersionOffer:true}).visible, false)
          }
        }
      }
    }
  }
}
verify(source)
for (const [old, changed] of [
  ['&& input.deliveredThisFilm && input.downloadClicked', '&& false'],
  ['if (waitingForFile ||', 'if (false ||'],
  ['if (input.hasPaid) return', 'if (false) return'],
  ["OFERTA_APOS_DOWNLOAD_0312 === 'on' && input.deliveredThisFilm", 'input.deliveredThisFilm'],
]) {
  const start = source.indexOf('export function decideCleanDownloadUpsell(')
  const mutant = source.slice(0, start) + source.slice(start).replace(old, changed)
  assert.notEqual(source, mutant)
  assert.throws(()=>verify(mutant), {name:'AssertionError'}, old)
}
// Serve a resposta do download separadamente do primeiro clique. Os estados vêm do consumidor real.
const consumer = read('app/(dashboard)/generate/GenerateClient.tsx')
const deliveredOutcome = consumer.match(/const delivered = ([^\n]+)/)?.[1]
const offerMoment = consumer.match(/const offerAfterDownload = ([\s\S]*?)\n  const cleanReadyTrigger/)?.[1]
assert.ok(deliveredOutcome && offerMoment)
assert.match(consumer, /if \(delivered\) \{\s*setDownloadDelivered\(true\)\s*setDownloadedShowcaseVideoId\(publicVideoId\)/)
for (const balanceCoversFilm of [true,false]) {
  for (const outcome of [null, 'popup_blocked', 'unavailable', 'blob', 'fallback_opened']) {
    const received = Boolean(runInNewContext(deliveredOutcome, {outcome}))
    const deliveredThisFilm = runInNewContext(offerMoment, {
      OFERTA_APOS_DOWNLOAD_0312:'on', phase:'done', downloadDelivered:received,
      publicVideoId:'this-film', downloadedShowcaseVideoId:received?'this-film':null,
      downloadUpsellClick:{key:'this-film'}, cleanReadyFileProven:true,
      cleanOfferAccount:{}, activationAccountStatus:'free', notPaidProven:true,
    })
    const result = decide(source)({trigger:'download_click', trialActive:true, trialCanAffordAnother:balanceCoversFilm,
      downloadClicked:true, deliveredThisFilm, hasWatermark:false, hasPaid:false, confirmedFree:true,
      fullVersionOffer:false, dismissed:false})
    assert.equal(result.visible, outcome==='blob' || outcome==='fallback_opened', String(outcome))
  }
}
const classify = createOfflineLoader()(checkout).classifyCheckoutEntrySurface
const origin = 'https://example.test'
assert.equal(classify(origin + '/studio/create', origin, 'apos_download'), 'apos_download')
assert.equal(classify(origin + '/pricing', origin, 'apos_download'), 'pricing')
assert.equal(classify('https://other.test/studio/create', origin, 'apos_download'), 'cross_origin')
assert.equal(classify(origin + '/studio/create', origin), 'studio_create')
console.log('Oferta após download: trial com saldo, entrega, controles de acesso e atribuição; quatro mutantes mortos.')
