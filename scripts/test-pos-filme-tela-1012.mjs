import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const policy = 'lib/growth/postFilmPlans1012.ts'
const load = offlineModules()
const { showPostFilmPlans, POST_FILM_PLANS_1012 } = load(policy)
const { TRIAL_FREE_FILM_SECONDS } = load('lib/freeTierOffer.ts')
const eligible = {
  freeAccount: true,
  supportedCountry: true,
  deliveredCount: 1,
  deliveredSeconds: TRIAL_FREE_FILM_SECONDS,
  playable: true,
}
// Ligado por 7 dias por decisão do dono 11/12 06:01 (recomendado para tudo); leituras +24 h e +7 d.
function assertReleaseOn({ POST_FILM_PLANS_1012, showPostFilmPlans }) {
  assert.equal(POST_FILM_PLANS_1012, true, 'POS-FILME must default to ON for the seven-day release')
  assert.equal(showPostFilmPlans(eligible), true, 'eligible first film must get the offer by default')
}
assertReleaseOn({ POST_FILM_PLANS_1012, showPostFilmPlans })
assert.equal(showPostFilmPlans(eligible, false), false)
assert.equal(showPostFilmPlans(eligible, true), true)
for (const delta of [
  { freeAccount: false },
  { supportedCountry: false },
  { deliveredCount: null },
  { deliveredCount: 2 },
  { deliveredSeconds: null },
  { deliveredSeconds: 60 },
  { playable: false },
]) assert.equal(showPostFilmPlans({ ...eligible, ...delta }, true), false, JSON.stringify(delta))

const guard = source(policy)
const releaseOff = guard.replace('POST_FILM_PLANS_1012 = true', 'POST_FILM_PLANS_1012 = false')
assert.notEqual(releaseOff, guard, 'release OFF mutant must change the default flag')
assert.throws(
  () => assertReleaseOn(offlineModules({ replacements: { [policy]: releaseOff } })(policy)),
  /POS-FILME must default to ON/,
)
const mutated = guard.replace('evidence.freeAccount && ', '')
assert.notEqual(mutated, guard)
const mutant = offlineModules({ replacements: { [policy]: mutated } })(policy).showPostFilmPlans
assert.throws(() => assert.equal(mutant({ ...eligible, freeAccount: false }, true), false, 'paid account must not see the extra offer'), /paid account/)
const screen = source('app/(dashboard)/generate/GenerateClient.tsx')
const downloadCards = screen.slice(
  screen.indexOf('const renderDownloadUpsell ='),
  screen.indexOf('const cleanDownloadTwinButton ='),
)
const confirmationProp = 'confirmPlan={postFilmPlans}'
function assertConfirmationWiring(render) {
  for (const component of ['SameFilmDownloadOffer', 'CleanDownloadUpsellCard', 'DownloadUpsellCard']) {
    const openingTag = render.match(new RegExp(`<${component}\\s(?:(?!/>)[\\s\\S])*?/>`))?.[0]
    assert(openingTag?.includes(confirmationProp), `${component} deve receber confirmPlan do pós-filme`)
  }
}
assertConfirmationWiring(downloadCards)
for (const component of ['SameFilmDownloadOffer', 'CleanDownloadUpsellCard', 'DownloadUpsellCard']) {
  const openingTag = new RegExp(`(<${component}\\s(?:(?!/>)[\\s\\S])*?)${confirmationProp.replace(/[{}]/g, '\\$&')}`)
  const mutatedRender = downloadCards.replace(openingTag, '$1')
  assert.notEqual(mutatedRender, downloadCards, `mutante sem alvo: ${component}`)
  assert.throws(() => assertConfirmationWiring(mutatedRender), new RegExp(`${component} deve receber confirmPlan`))
}
assert.match(screen, /data-testid="done-download-top"[^]*?done-result-preview[^]*?readyPlansBelowPlayer/)
console.log('PASS pós-filme · padrão ON e mutante OFF, reversão explícita, negativas de elegibilidade e 3/3 mutantes de ligação dos cartões')
