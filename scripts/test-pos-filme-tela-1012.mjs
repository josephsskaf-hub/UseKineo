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
assert.equal(POST_FILM_PLANS_1012, false)
assert.equal(showPostFilmPlans(eligible), false)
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
const mutated = guard.replace('evidence.freeAccount && ', '')
assert.notEqual(mutated, guard)
const mutant = offlineModules({ replacements: { [policy]: mutated } })(policy).showPostFilmPlans
assert.throws(() => assert.equal(mutant({ ...eligible, freeAccount: false }, true), false, 'paid account must not see the extra offer'), /paid account/)
const screen = source('app/(dashboard)/generate/GenerateClient.tsx')
assert.match(screen, /<SameFilmDownloadOffer[^]*?confirmPlan=\{postFilmPlans\}/)
assert.match(screen, /<CleanDownloadUpsellCard[^]*?confirmPlan=\{postFilmPlans\}/)
assert.match(screen, /<DownloadUpsellCard[^]*?confirmPlan=\{postFilmPlans\}/)
assert.match(screen, /data-testid="done-download-top"[^]*?done-result-preview[^]*?readyPlansBelowPlayer/)
console.log('PASS pós-filme · OFF preservado, negativas de elegibilidade e ligação aos três cartões')
