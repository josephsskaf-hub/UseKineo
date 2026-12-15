import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const reviewFile = 'lib/growth/episodeReview1212.ts'
const returnFile = 'lib/create/editorCheckoutReturn1112.ts'
const checkoutFile = 'lib/growth/episodeCheckout1212.ts'
const studioFile = 'app/(dashboard)/studio/StudioClient.tsx'
const libraryFile = 'components/library/LibraryCinema0912.tsx'
const id = '00000000-0000-4000-8000-000000000021'
const otherId = '00000000-0000-4000-8000-000000000022'
const script = 'Mara returns to Mars.\nA light shines under the door.'
const initial = { owner: 'owner-a', parent: id, previousEngine: 'Gemini Omni Flash 1.2', previousSeconds: 15, script, choice: null }
const edited = { ...initial, script: script + '\nShe picks up the key.', choice: { engine: 'hollywood', seconds: 30, scriptMode: 'verbatim' } }

function browser(replacements = {}, globals = {}) {
  const data = new Map()
  const sessionStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  }
  let now = 1000
  const Date = class extends globalThis.Date { static now() { return now } }
  const load = offlineModules({ replacements, globals: { Date, sessionStorage, ...globals } })
  return { review: load(reviewFile), routing: load(returnFile), load, advance: ms => { now += ms }, data }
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
  ['episodeDurations(choice.engine)', '[...episodeDurations(choice.engine), 90]', /true !== false/],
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

const checkoutSource = source(checkoutFile)
async function exerciseAccountSwitch(candidate) {
  const calls = []
  const { review, load, advance, data } = browser({ [checkoutFile]: candidate }, {
    crypto: { randomUUID },
    fetch: async url => { calls.push(url); return { ok: true, json: async () => ({ ok: true }) } },
  })
  const checkout = load(checkoutFile)
  const ticketKey = 'kineo:episode-attempts:1212'
  const intent = 'library_episode2_upgrade'
  const setup = { engine: 'seedance', seconds: 35, aspect: '9:16', language: 'en', scriptMode: 'verbatim' }
  function save(owner, parent) {
    assert(review.saveEpisodeReview({ ...initial, owner, parent, setup, choice: setup, confirmedEngine: 'Standard' }))
  }
  function open(owner, parent, retry = '') {
    const plans = new URLSearchParams({ intent_campaign: intent, episode_review: parent })
    const href = checkout.episodeCheckoutHref('/api/stripe/checkout?tier=starter&billing=monthly&intent_campaign=' + intent, owner, plans, retry)
    const url = new URL(href, 'https://kineo.invalid')
    assert(!url.searchParams.has('episode_review') && !url.searchParams.has('prompt'))
    return url.searchParams.get('m1_attempt')
  }
  const session = 'success=true&session_id=cs_test_abcd123456789'
  const cancel = 'tier=starter&billing=monthly&intent_campaign=' + intent
  const restore = (owner, attempt, success = true) => checkout.verifyEpisodeReturn(owner,
    new URLSearchParams(attempt ? (success ? session : cancel) + '&m1_attempt=' + attempt : session), success, new AbortController().signal)

  save('owner-a', id)
  const a = open('owner-a', id)
  assert.match(a, /^[a-f0-9-]{36}$/)
  assert.equal(open('owner-a', id), a, 'repeat click keeps the same attempt')
  save('owner-b', otherId)
  const b = open('owner-b', otherId)
  assert.notEqual(a, b)
  assert.equal((await restore('owner-a', a))?.parent, id, 'A return survives opening checkout as B')
  assert.equal((await restore('owner-b', b, false))?.parent, otherId, 'B can resume a verified cancellation')
  assert.equal(await restore('owner-b', a), null)
  assert.equal(await restore('owner-a', b), null)
  assert.equal(await restore('owner-a', null), null)
  assert.equal(calls.length, 2, 'invalid or ordinary returns never call the verifier')

  for (let n = 0; n < 63; n++) open('owner-b', otherId, String(n))
  const kept = JSON.parse(data.get(ticketKey))
  assert.equal(kept.length, 64, 'global cap stays bounded')
  assert.ok(!kept.some(t => t.id === a), 'the oldest ticket leaves once the tab reaches its cap')
  advance(review.EPISODE_REVIEW_TTL)
  save('owner-b', otherId)
  assert.equal(await restore('owner-b', b), null, 'a fresh draft cannot resurrect an expired ticket')
  open('owner-b', otherId)
  assert.equal(JSON.parse(data.get(ticketKey)).length, 1, 'a write prunes expired reservations')
}

await exerciseAccountSwitch(checkoutSource)
const mutator = 'JSON.stringify(all.slice(-64))'
assert.ok(checkoutSource.includes(mutator))
await assert.rejects(exerciseAccountSwitch(checkoutSource.replace(mutator,
  'JSON.stringify(all.filter(ticket => ticket.owner === owner).slice(-64))')), /A return survives opening checkout as B/)

console.log('M1: public release and rollback, Plans return, owner isolation, complete draft and reconfirmation, no writer on open, 4 mutations')
console.log('M1 checkout reservation: A→B→A, cross-account rejection, generic return, retry, TTL, cap and deletion-of-other-account mutant')
