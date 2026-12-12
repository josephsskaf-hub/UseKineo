import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const reviewFile = 'lib/growth/episodeReview1212.ts'
const returnFile = 'lib/create/editorCheckoutReturn1112.ts'
const studioFile = 'app/(dashboard)/studio/StudioClient.tsx'
const libraryFile = 'components/library/LibraryCinema0912.tsx'
const id = '00000000-0000-4000-8000-000000000021'
const otherId = '00000000-0000-4000-8000-000000000022'
const script = 'Mara returns to Mars.\nA light shines under the door.'
const initial = { owner: 'owner-a', parent: id, previousEngine: 'Gemini Omni Flash 1.2', previousSeconds: 15, script, choice: null }
const edited = { ...initial, script: script + '\nShe picks up the key.', choice: { engine: 'hollywood', seconds: 30, scriptMode: 'verbatim' } }

function browser(replacements = {}) {
  const data = new Map()
  const sessionStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  }
  let now = 1000
  const Date = class extends globalThis.Date { static now() { return now } }
  const load = offlineModules({ replacements, globals: { Date, sessionStorage } })
  return { review: load(reviewFile), routing: load(returnFile), advance: ms => { now += ms }, data }
}

assert.equal(browser().review.EPISODE_REVIEW_1212, true, 'approved Library release')
const off = browser({ [reviewFile]: source(reviewFile).replace('EPISODE_REVIEW_1212 = true', 'EPISODE_REVIEW_1212 = false') })
assert.equal(off.review.EPISODE_REVIEW_1212, false, 'rollback switch')
assert.equal(off.review.saveEpisodeReview(initial), false)
assert.equal(off.review.episodeReviewBackFromPlans('owner-a', new URL(off.review.episodeReviewPlansHref(id), 'https://fixture.invalid').searchParams), null)
assert.equal(off.routing.editorCheckoutHref(), null, 'off does not register the new return')
off.routing.rememberEditorCheckout('film', id)
assert.equal(off.routing.editorCheckoutHref(), '/create/film?checkout_return=' + id, 'existing return survives off')

const on = source(reviewFile)

function exercise(candidate = on) {
  const { review, routing, advance, data } = browser({ [reviewFile]: candidate })
  assert(review.saveEpisodeReview(initial))
  assert(review.saveEpisodeReview(edited))
  assert(review.saveEpisodeReview({ ...initial, parent: otherId, script: 'A different film' }))
  assert.equal(review.readEpisodeReview('owner-b', id), null, 'other account cannot see saved text')
  assert.equal(review.readEpisodeReview('', id), null, 'visitor cannot see saved text')
  const draft = review.readEpisodeReview('owner-a', id)
  assert.equal(draft.script, edited.script, 'latest edit persists')
  assert.equal(draft.choice.engine, 'hollywood', 'selected engine persists')
  assert.equal(draft.choice.seconds, 30, 'selected duration persists')
  assert.equal(draft.choice.scriptMode, 'verbatim', 'script mode persists')
  assert.equal(review.readEpisodeReview('owner-a', otherId).script, 'A different film', 'films stay separate')
  assert.equal(review.saveEpisodeReview({ ...edited, choice: { ...edited.choice, seconds: 90 } }), false)
  assert.equal(draft.setup, undefined, 'legacy draft stays readable without a full confirmation')
  const setup = { ...edited.choice, aspect: '16:9', language: 'pt' }
  const confirmed = { ...edited, setup, choice: setup, confirmedEngine: 'Standard' }
  assert(review.saveEpisodeReview(confirmed))
  assert.deepEqual(JSON.parse(JSON.stringify(review.readEpisodeReview('owner-a', id).setup)), setup)
  assert.equal(review.reviseEpisodeReview(confirmed, confirmed.script, setup), confirmed, 'no change leaves the confirmation intact')
  for (const [nextScript, nextSetup] of [
    [confirmed.script + ' Keep the key.', setup],
    [confirmed.script, { ...setup, aspect: '9:16' }],
    [confirmed.script, { ...setup, language: 'en' }],
    [confirmed.script, { ...setup, scriptMode: 'ai' }],
    [confirmed.script, { ...setup, seconds: 60 }],
  ]) {
    const update = review.reviseEpisodeReview(confirmed, nextScript, nextSetup)
    assert.equal(update.choice, null, 'changed request needs confirmation again')
    assert.equal(update.confirmedEngine, undefined)
    assert(review.saveEpisodeReview(update))
    const reopened = review.readEpisodeReview('owner-a', id)
    assert.equal(reopened.script, nextScript)
    assert.deepEqual(JSON.parse(JSON.stringify(reopened.setup)), nextSetup)
    assert.equal(reopened.choice, null)
  }
  assert.equal(review.saveEpisodeReview({ ...confirmed, setup: { ...setup, aspect: '7:8' } }), false)
  assert.equal(review.saveEpisodeReview({ ...confirmed, setup: { ...setup, language: 'xx' } }), false)
  const planQuery = parent => new URL(review.episodeReviewPlansHref(parent), 'https://fixture.invalid').searchParams
  for (const order of [[id, otherId], [otherId, id]]) {
    for (const parent of order) {
      assert.equal(review.episodeReviewBackFromPlans('owner-a', planQuery(parent)), review.episodeReviewHref(parent))
    }
  }
  assert.equal(review.episodeReviewBackFromPlans('owner-b', planQuery(id)), null)
  assert.equal(review.episodeReviewBackFromPlans('owner-a', new URLSearchParams()), null)
  assert.equal(review.episodeReviewBackFromPlans('owner-a', new URLSearchParams('intent_campaign=library_episode2_upgrade')), null)
  assert.equal(review.episodeReviewBackFromPlans('owner-a', new URLSearchParams(planQuery(id) + '&episode_review=' + otherId)), null)
  const route = new URL(review.episodeReviewBackFromPlans('owner-a', planQuery(id)), 'https://fixture.invalid')
  assert.equal(route.pathname, '/studio')
  assert.equal(route.searchParams.get('episode_review'), id)
  assert.equal(route.searchParams.get('series_parent'), id)
  assert.equal(route.searchParams.get('continuation_source'), 'next_episode_button')
  assert(!route.searchParams.has('prompt'), 'private text stays out of the return URL')
  assert.equal(routing.editorCheckoutHref(), null, 'generic success cannot pick an episode by the last Plans visit')
  advance(45 * 60_000)
  assert.equal(routing.editorCheckoutHref(), null, 'unlinked success remains generic')
  advance(75 * 60_000)
  assert.equal(review.readEpisodeReview('owner-a', id), null, 'expired draft is unavailable')
  data.clear()
}

exercise()
for (const [before, after, reason] of [
  ['draft?.owner !== owner', 'false', /other account/],
  ['[15, 30, 35, 60]', '[15, 30, 35, 60, 90]', /true !== false/],
  ['age >= lifetime', 'false', /expired draft/],
  ['a.aspect === b.aspect && a.language === b.language', 'a.aspect === b.aspect', /changed request needs confirmation again/],
]) {
  assert(on.includes(before))
  assert.throws(() => exercise(on.replace(before, after)), reason)
}

const studio = source(studioFile)
const library = source(libraryFile)
const open = library.slice(library.indexOf('function reviewSavedEpisode('), library.indexOf('window.location.assign(episodeReviewHref(parent))'))
assert.match(open, /readEpisodeReview\(actor, parent\)/)
assert.doesNotMatch(open, /abrirProximoEpisodio|fetch\(/, 'opening a saved script never starts the writer')
assert.match(studio, /if \(reviewParent && !reviewConfirmed\) return/)
assert.doesNotMatch(studio, /rememberEditorCheckout\('episode'/)
assert.match(studio, /!reviewParent && myVids\.length > 0 && <section className="composer-proposal-continuation"/, 'do not sell a different episode inside the confirmed draft')
assert.match(source('app/checkout/success/page.tsx'), /if \(editorReturn\) destination = editorReturn/)
assert.doesNotMatch(source('app/checkout/cancelled/page.tsx'), /<EpisodeReviewReturn\b/)
assert.match(source('app/pricing/PricingClient.tsx'), /<EpisodeReviewReturn \/>/)

console.log('M1: public release and rollback, Plans return, owner isolation, complete draft and reconfirmation, no writer on open, 4 mutations')
